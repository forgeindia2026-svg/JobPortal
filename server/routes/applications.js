const express = require('express');
const router = express.Router();
const { readDBAsync, ApplicationModel, CandidateModel, JobModel, UserModel, CompanyModel, ItTrainingProcessModel, InterviewModel, CallRequestModel } = require('../db');
const { notifyAdminNewApplication, notifyAdminApplicationStatusChange, sendHrPushNotification, sendAdminPushNotification } = require('../services/fcmService');
const { WALLET_APPROVER_ROLES, isWalletApprovalStatus, isSelectedAppStatus, isClosedAppStatus, isSalaryModeActiveForDate, resolveHrIncentiveForApp } = require('../utils/hrPayHelper');
const { enrichApplicationsWithCandidateOwnership } = require('../utils/candidateOwnershipHelper');

// In-memory cache for reference metadata to avoid querying 8 collections on every request
let metaCache = {
  data: null,
  timestamp: 0,
};
const CACHE_TTL_MS = 60000; // 60s cache

// In-memory cache for full GET /api/applications list (stale-while-revalidate + auto-warmed)
let appsListCache = {
  data: null,
  timestamp: 0,
  refreshing: false,
};
const APPS_CACHE_TTL_MS = 120000; // 2 min fresh
const APPS_STALE_TTL_MS = 600000; // 10 min stale-while-revalidate

function invalidateAppsCache() {
  appsListCache.timestamp = 0;
  metaCache.timestamp = 0;
  // Re-warm in background so next user never waits
  setTimeout(() => warmAppsCache().catch(() => { }), 50);
}

router.use((req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => {
      if (res.statusCode < 400) invalidateAppsCache();
    });
  }
  next();
});

async function getCachedMeta() {
  const now = Date.now();
  if (metaCache.data && (now - metaCache.timestamp < CACHE_TTL_MS)) {
    return metaCache.data;
  }
  const [users, jobs, companies, itProcesses] = await Promise.all([
    UserModel.find({}, 'id name referralCode role parentHrId hrPayType salaryModeChangedAt').lean(),
    JobModel.find({}).lean(),
    CompanyModel.find({}).lean(),
    ItTrainingProcessModel.find({}).lean().catch(() => []),
  ]);

  const hrUsersMap = Object.fromEntries((users || []).map(u => [String(u.referralCode || '').toLowerCase(), u]));
  const jobsMap = new Map((jobs || []).map(j => [j.id, j]));
  const companiesMap = new Map((companies || []).map(c => [c.id, c]));
  const itProcessesMap = new Map((itProcesses || []).map(p => [p.id, p]));

  metaCache = {
    data: { users, jobs, companies, itProcesses, hrUsersMap, jobsMap, companiesMap, itProcessesMap },
    timestamp: now,
  };
  return metaCache.data;
}

// GET /api/applications/track?mobile=9876543210 (Public Candidate Status Lookup by Phone)
router.get('/track', async (req, res) => {
  try {
    const rawDigits = String(req.query.mobile || '').replace(/\D/g, '');
    if (rawDigits.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    const last10 = rawDigits.slice(-10);
    const fuzzyPhoneRegex = new RegExp(`${last10.split('').join('[\\s\\-]*')}$`);

    const matchedCandidates = await CandidateModel.find(
      { mobile: fuzzyPhoneRegex },
      'id name mobile location'
    ).lean();
    const candIds = [...new Set((matchedCandidates || []).map(c => c.id).filter(Boolean))];

    const appOrClauses = [{ 'candidateDetails.mobile': fuzzyPhoneRegex }];
    if (candIds.length > 0) {
      appOrClauses.push({ candidateId: { $in: candIds } });
    }

    const rawApps = await ApplicationModel.find({
      $or: appOrClauses,
      status: { $nin: ['Payment Pending', 'unpaid'] }
    })
      .sort({ appliedAt: -1, createdAt: -1 })
      .lean();

    if (!rawApps || rawApps.length === 0) {
      return res.json({ mobile: last10, applications: [] });
    }

    const appIds = rawApps.map(a => String(a.id || a._id)).filter(Boolean);
    const appCandIds = [...new Set(rawApps.map(a => a.candidateId).filter(Boolean))];
    const [meta, rawInterviews, rawCallRequests] = await Promise.all([
      getCachedMeta(),
      InterviewModel.find({
        $or: [
          { applicationId: { $in: appIds } },
          ...(appCandIds.length > 0 ? [{ candidateId: { $in: appCandIds } }] : [])
        ]
      })
        .sort({ createdAt: -1 })
        .lean(),
      CallRequestModel.find({ applicationId: { $in: appIds } })
        .sort({ createdAt: -1 })
        .lean()
    ]);

    const { hrUsersMap, jobsMap, companiesMap, itProcessesMap } = meta;
    const candidatesMap = new Map((matchedCandidates || []).map(c => [c.id, c]));

    const applications = rawApps.map(app => {
      const refUser = hrUsersMap[String(app.referredBy || '').toLowerCase()];
      const cand = candidatesMap.get(app.candidateId) || {};
      const cDet = app.candidateDetails || {};
      let job = jobsMap.get(app.jobId);
      if (!job) {
        const itProc = itProcessesMap.get(app.jobId);
        if (itProc) {
          const compName =
            itProc.itCategory === 'Course'
              ? 'FIC IT Courses'
              : itProc.itCategory === 'Internship'
              ? 'FIC Free IT Internship'
              : itProc.itCategory === 'Fast Track'
              ? 'FIC Fast Track IT Training'
              : 'FIC IT Training & Placement';
          const procTag = itProc.processName ? ` (${itProc.processName.toUpperCase()})` : '';
          job = {
            id: itProc.id,
            title: `${itProc.role || 'IT Trainee'}${procTag}`,
            location: itProc.location || 'PAN INDIA',
            companyId: 'comp_fic_it',
            companyName: compName
          };
        }
      }
      const company = companiesMap.get(app.companyId) || (job ? companiesMap.get(job.companyId) : null) || {};

      let offerLetterUrl = app.offerLetterUrl || '';
      let offeredCtc = app.offeredCtc || '';
      let offerJoiningDate = app.offerJoiningDate || '';
      let cleanNotes = String(app.adminNotes || '').trim();
      const offerMatch = cleanNotes.match(/\[OFFER:(\{.*?\})\]/);
      if (offerMatch) {
        try {
          const parsed = JSON.parse(offerMatch[1]);
          if (!offerLetterUrl && parsed.url) offerLetterUrl = parsed.url;
          if (!offeredCtc && parsed.ctc) offeredCtc = parsed.ctc;
          if (!offerJoiningDate && parsed.date) offerJoiningDate = parsed.date;
        } catch {
          // ignore malformed tag
        }
        cleanNotes = cleanNotes.replace(/\[OFFER:\{.*?\}\]/g, '').trim();
      }

      const appIdStr = String(app.id || app._id);
      const matchingInterviews = (rawInterviews || [])
        .filter(int =>
          (int.applicationId && String(int.applicationId) === appIdStr) ||
          (!int.applicationId && app.candidateId && String(int.candidateId) === String(app.candidateId))
        )
        .map(int => ({
          id: int.id || String(int._id),
          round: int.round || 'Interview',
          date: int.date || '',
          time: int.time || '',
          mode: int.mode || 'In-Person / Call',
          interviewer: int.interviewer || 'HR Team',
          meetingLink: int.meetingLink || '',
          location: int.location || '',
          status: int.status || 'Scheduled'
        }));

      return {
        id: appIdStr,
        applicationNumber: app.applicationNumber || '',
        candidateName: cand.name || cDet.name || 'Candidate',
        candidateMobile: cand.mobile || cDet.mobile || last10,
        jobTitle: job ? (job.title || job.companyName || 'Job Role') : 'Job Role',
        jobLocation: job ? (job.location || '') : '',
        companyName: (job && job.companyName) ? job.companyName : (company.name || 'Partner Company'),
        companyLogo: company.logo || '/logo.png',
        status: app.status || 'Applied',
        appliedAt: app.appliedAt || app.createdAt,
        statusUpdatedAt: app.statusUpdatedAt || app.updatedAt || null,
        selectedAt: app.selectedAt || null,
        closedAt: app.closedAt || null,
        rejectionReason: app.rejectionReason || '',
        adminNotes: cleanNotes,
        offerLetterUrl,
        offeredCtc,
        offerJoiningDate,
        referredHrName: refUser?.name || app.referringHrName || 'Direct',
        interviews: matchingInterviews,
        callRequest: (() => {
          const latest = (rawCallRequests || []).find(cr => String(cr.applicationId) === appIdStr);
          if (!latest) return null;
          return {
            id: latest.id,
            status: latest.status || 'Pending',
            note: latest.note || '',
            createdAt: latest.createdAt,
            resolvedAt: latest.resolvedAt || null
          };
        })()
      };
    });

    res.json({ mobile: last10, applications });
  } catch (err) {
    console.error('Error tracking applications by mobile:', err);
    res.status(500).json({ error: 'Unable to track application status right now.' });
  }
});

// GET /api/applications/call-requests?hrId=...&referralCode=...
router.get('/call-requests', async (req, res) => {
  try {
    const { hrId, referralCode, status, limit } = req.query;
    const mongoFilter = {};

    const orConditions = [];
    if (hrId) {
      orConditions.push({ hrId: String(hrId).trim() });
      orConditions.push({ parentHrId: String(hrId).trim() });
    }
    if (referralCode) {
      const escapedCode = String(referralCode).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      orConditions.push({ referralCode: new RegExp(`^${escapedCode}$`, 'i') });
    }
    if (orConditions.length > 0) {
      mongoFilter.$or = orConditions;
    }
    if (status) {
      mongoFilter.status = status;
    }

    const limitNum = Math.min(parseInt(limit, 10) || 80, 200);
    const list = await CallRequestModel.find(mongoFilter)
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .lean();

    // Sort Pending first, then Called newest first
    const sorted = [...(list || [])].sort((a, b) => {
      const pa = a.status === 'Pending' ? 0 : 1;
      const pb = b.status === 'Pending' ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    const pendingCount = sorted.filter(item => item.status === 'Pending').length;
    res.json({ callRequests: sorted, pendingCount });
  } catch (err) {
    console.error('Error fetching call requests:', err);
    res.status(500).json({ error: 'Failed to fetch call requests' });
  }
});

// POST /api/applications/:id/call-request (Candidate requests callback from their HR)
router.post('/:id/call-request', async (req, res) => {
  try {
    const appKey = String(req.params.id || '').trim();
    const note = String(req.body?.note || 'Candidate requested a callback').trim().slice(0, 200);

    const app = await ApplicationModel.findOne({ id: appKey }).lean()
      || (/^[a-f0-9]{24}$/i.test(appKey) ? await ApplicationModel.findById(appKey).lean() : null);

    if (!app) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const appIdStr = String(app.id || app._id);

    // Avoid duplicate spam if a Pending request already exists
    const existingPending = await CallRequestModel.findOne({
      applicationId: appIdStr,
      status: 'Pending'
    }).sort({ createdAt: -1 }).lean();

    if (existingPending) {
      return res.json({
        success: true,
        alreadyPending: true,
        message: 'Call request already sent to your HR.',
        callRequest: existingPending
      });
    }

    const [candidate, meta] = await Promise.all([
      app.candidateId ? CandidateModel.findOne({ id: app.candidateId }, 'id name mobile').lean() : null,
      getCachedMeta()
    ]);

    const { users, hrUsersMap, jobsMap, companiesMap, itProcessesMap } = meta;
    const usersById = new Map((users || []).map(u => [String(u.id || u._id), u]));

    let job = jobsMap.get(app.jobId);
    if (!job) {
      const itProc = itProcessesMap.get(app.jobId);
      if (itProc) {
        const compName =
          itProc.itCategory === 'Course' ? 'FIC IT Courses'
            : itProc.itCategory === 'Internship' ? 'FIC Free IT Internship'
              : itProc.itCategory === 'Fast Track' ? 'FIC Fast Track IT Training'
                : 'FIC IT Training & Placement';
        job = {
          id: itProc.id,
          title: `${itProc.role || 'IT Trainee'}${itProc.processName ? ` (${itProc.processName.toUpperCase()})` : ''}`,
          companyName: compName,
          companyId: 'comp_fic_it'
        };
      }
    }
    const company = companiesMap.get(app.companyId) || (job ? companiesMap.get(job.companyId) : null) || {};

    const refCodeRaw = String(app.referredBy || '').trim();
    const refUser = hrUsersMap[refCodeRaw.toLowerCase()] || null;
    const isAgent = Boolean(refUser && refUser.role === 'agent');
    const parentHr = isAgent && refUser.parentHrId ? usersById.get(String(refUser.parentHrId)) : null;

    const targetHrId = refUser ? String(refUser.id || refUser._id) : 'admin';
    const targetParentHrId = parentHr ? String(parentHr.id || parentHr._id) : '';
    const targetHrName = refUser ? refUser.name : (app.referringHrName || 'Support Team');

    const candidateName = candidate?.name || app.candidateDetails?.name || 'Candidate';
    const candidateMobile = candidate?.mobile || app.candidateDetails?.mobile || '';
    const jobTitle = job?.title || app.jobTitle || 'Job Application';
    const companyName = company?.name || job?.companyName || '';
    const applicationNumber = app.applicationNumber || '';

    const newReq = await CallRequestModel.create({
      id: `cr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      applicationId: appIdStr,
      applicationNumber,
      candidateId: app.candidateId || '',
      candidateName,
      candidateMobile,
      jobId: app.jobId || '',
      jobTitle,
      companyName,
      referralCode: refUser?.referralCode || refCodeRaw,
      hrId: targetHrId,
      parentHrId: targetParentHrId,
      hrName: targetHrName,
      hrRole: refUser?.role || 'admin',
      note,
      status: 'Pending',
      createdAt: new Date().toISOString()
    });

    // Trigger real-time push notification to referring HR (+ parent HR if Agent, or Admin if Direct)
    const notifTitle = '📞 Candidate Call Request!';
    const notifBody = `${candidateName} (${candidateMobile || 'No Phone'})${applicationNumber ? ` • ${applicationNumber}` : ''} wants a callback for ${jobTitle}`;
    const notifData = {
      type: 'call_request',
      callRequestId: newReq.id,
      applicationId: appIdStr,
      applicationNumber,
      candidateName,
      candidateMobile
    };

    if (targetHrId && targetHrId !== 'admin') {
      sendHrPushNotification({ hrId: targetHrId, title: notifTitle, body: notifBody, data: notifData }).catch(() => {});
      if (targetParentHrId && targetParentHrId !== targetHrId) {
        sendHrPushNotification({ hrId: targetParentHrId, title: notifTitle, body: notifBody, data: notifData }).catch(() => {});
      }
    } else {
      sendAdminPushNotification({ title: notifTitle, body: notifBody, data: notifData }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Call request sent to your HR.',
      callRequest: newReq.toObject()
    });
  } catch (err) {
    console.error('Error creating call request:', err);
    res.status(500).json({ error: 'Failed to submit call request' });
  }
});

// PUT /api/applications/call-requests/:reqId/resolve (HR marks call request as Called)
router.put('/call-requests/:reqId/resolve', async (req, res) => {
  try {
    const reqId = String(req.params.reqId || '').trim();
    const resolvedBy = String(req.body?.resolvedBy || '').trim();

    const updated = await CallRequestModel.findOneAndUpdate(
      { id: reqId },
      {
        $set: {
          status: 'Called',
          resolvedAt: new Date().toISOString(),
          resolvedBy
        }
      },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Call request not found' });
    }

    res.json({ success: true, callRequest: updated });
  } catch (err) {
    console.error('Error resolving call request:', err);
    res.status(500).json({ error: 'Failed to update call request' });
  }
});

// GET /api/applications (supports ?candidateId=xxx & ?status=xxx & ?jobId=xxx & ?mobile=xxx & ?email=xxx & ?limit=xxx)
router.get('/', async (req, res) => {
  try {
    const { candidateId, status, jobId, mobile, email, limit } = req.query;

    const isUnfiltered = !candidateId && !status && !jobId && !mobile && !email && !limit;
    if (isUnfiltered && appsListCache.data) {
      const age = Date.now() - appsListCache.timestamp;
      if (age < APPS_CACHE_TTL_MS) {
        return res.json(appsListCache.data);
      }
      if (age < APPS_STALE_TTL_MS) {
        if (!appsListCache.refreshing) {
          warmAppsCache().catch(() => { });
        }
        return res.json(appsListCache.data);
      }
    }

    const mongoFilter = {};
    if (candidateId) mongoFilter.candidateId = candidateId;
    if (jobId) mongoFilter.jobId = jobId;
    if (status) mongoFilter.status = new RegExp(`^${status}$`, 'i');

    const limitNum = parseInt(limit, 10);
    let appQuery = ApplicationModel.find(mongoFilter).lean().sort({ appliedAt: -1, createdAt: -1 });
    if (!isNaN(limitNum) && limitNum > 0) {
      appQuery = appQuery.limit(limitNum);
    }

    const rawApps = await appQuery;
    const candIds = [...new Set((rawApps || []).map(a => a.candidateId).filter(Boolean))];

    const [candidates, meta] = await Promise.all([
      (mobile || email)
        ? CandidateModel.find({}, 'id name email mobile location qualification experience resumeUrl').lean()
        : CandidateModel.find({ id: { $in: candIds } }, 'id name email mobile location qualification experience resumeUrl').lean(),
      getCachedMeta(),
    ]);

    let apps = rawApps || [];
    const candidatesMap = new Map((candidates || []).map(c => [c.id, c]));

    if (mobile) {
      const cleanMobile = String(mobile).replace(/\D/g, '');
      if (cleanMobile) {
        apps = apps.filter(a => {
          const m = String(a.candidateDetails?.mobile || '').replace(/\D/g, '');
          const cand = candidatesMap.get(a.candidateId);
          const cm = String(cand?.mobile || '').replace(/\D/g, '');
          return m === cleanMobile || cm === cleanMobile;
        });
      }
    }
    if (email) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (cleanEmail) {
        apps = apps.filter(a => {
          const e = String(a.candidateDetails?.email || '').trim().toLowerCase();
          const cand = candidatesMap.get(a.candidateId);
          const ce = String(cand?.email || '').trim().toLowerCase();
          return e === cleanEmail || ce === cleanEmail;
        });
      }
    }

    const { users, hrUsersMap, jobsMap, companiesMap, itProcessesMap } = meta;
    const usersById = new Map((users || []).map(u => [String(u.id || u._id), u]));

    const populated = apps.map(app => {
      const refUser = hrUsersMap[String(app.referredBy || '').toLowerCase()];
      const isAgent = Boolean(refUser && refUser.role === 'agent');
      const parentHr = isAgent && refUser.parentHrId ? usersById.get(String(refUser.parentHrId)) : null;
      const refHrName = isAgent
        ? (parentHr ? parentHr.name : (app.referringHrName || 'Unknown HR'))
        : (refUser ? refUser.name : (app.referredBy || 'Direct'));
      const candidate = candidatesMap.get(app.candidateId) || app.candidateDetails || {};
      let job = jobsMap.get(app.jobId);
      if (!job) {
        const itProc = itProcessesMap.get(app.jobId);
        if (itProc) {
          const compName = itProc.itCategory === 'Course' ? 'FIC IT Courses' : itProc.itCategory === 'Internship' ? 'FIC Free IT Internship' : itProc.itCategory === 'Fast Track' ? 'FIC Fast Track IT Training' : 'FIC IT Training & Placement';
          const procTag = itProc.processName ? ` (${itProc.processName.toUpperCase()})` : '';
          job = {
            id: itProc.id,
            title: `${itProc.role || 'IT Trainee'}${procTag}`,
            processName: itProc.processName,
            role: itProc.role,
            itCategory: itProc.itCategory,
            isFicFlow: itProc.itCategory !== 'Internship',
            location: itProc.location || 'PAN INDIA',
            companyId: 'comp_fic_it',
            companyName: compName
          };
        }
      }
      const company = companiesMap.get(app.companyId) || (job ? companiesMap.get(job.companyId) : null) || {};

      let computedPaymentAmount = app.paymentAmount;
      const ficHrTitle = (job && job.title) ? String(job.title).toLowerCase() : '';
      const ficHrComp = String(company?.name || job?.companyName || '').toLowerCase();
      const isFicHrHiring = job?.id === 'job_fic_hr_wfo' || job?.id === 'job_fic_hr_wfh' || /fic\s*hr\s*hiring/i.test(ficHrComp) || /fic\s*hr\s*executive/i.test(ficHrTitle);
      if (isFicHrHiring) {
        computedPaymentAmount = 0;
      } else if (computedPaymentAmount === undefined || computedPaymentAmount === null) {
        const title = ficHrTitle;
        const companyName = ficHrComp;
        if (companyName.includes('suryoday')) {
          computedPaymentAmount = 49;
        } else if (title.includes('casa')) {
          computedPaymentAmount = 149;
        } else if ((job && job.isFicFlow) || companyName.includes('fic') || companyName.includes('it training')) {
          computedPaymentAmount = 1499;
        } else {
          computedPaymentAmount = 49;
        }
      }
      const cDet = app.candidateDetails || {};

      const effectiveHr = isAgent ? parentHr : (refUser && ['hr', 'wfh_hr'].includes(refUser.role) ? refUser : null);
      const { resolvedHrIncentive } = resolveHrIncentiveForApp(app, job, effectiveHr, computedPaymentAmount);

      return {
        ...app,
        incentiveAmount: resolvedHrIncentive,
        candidateName: candidate.name || cDet.name || 'Anonymous',
        candidateEmail: candidate.email || cDet.email || '',
        candidateMobile: candidate.mobile || cDet.mobile || '',
        candidateLocation: candidate.location || cDet.location || '',
        candidateQualification: candidate.qualification || cDet.qualification || '',
        candidateExperience: candidate.experience || cDet.experience || '',
        candidateResumeUrl: candidate.resumeUrl || cDet.resumeUrl || '',
        jobTitle: job ? (job.title || job.companyName || 'IT Training Enquiry') : 'Untitled Job',
        jobLocation: job ? (job.location || '') : '',
        companyName: (job && job.companyName) ? job.companyName : (company.name || 'Unknown Company'),
        companyLogo: company.logo || '/logo.png',
        companyId: company?.id || job?.companyId || app.companyId || null,
        categoryId: job?.categoryId || company?.categoryId || null,
        paymentAmount: Number(computedPaymentAmount),
        hrName: refHrName,
        referringHrName: refHrName,
        partnerName: isAgent ? refUser.name : null,
        isPartnerReferral: isAgent
      };
    });

    const enriched = enrichApplicationsWithCandidateOwnership({
      targetApps: populated,
      candidatesMap,
      hrUsersMap,
      usersById,
    });

    if (isUnfiltered) {
      appsListCache = { data: enriched, timestamp: Date.now() };
    }
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch applications from MongoDB Atlas.' });
  }
});

// POST /api/applications (Candidate applies for job or Admin manually adds application)
router.post('/', async (req, res) => {
  try {
    const { candidateId, jobId, resumeUrl, coverNotes, referredBy, paymentId, paymentAmount, status, appliedAt, adminNotes, isAdminManual, isEnquiry, enquiryCategory } = req.body;
    const isEnquirySubmission = Boolean(isEnquiry) || String(status || '').toLowerCase() === 'enquiry';

    if (!jobId) {
      return res.status(400).json({ error: 'Job ID is required.' });
    }

    const db = await readDBAsync();
    let job = db.jobs.find(j => j.id === jobId);

    if (!job) {
      const itProc = (db.itTrainingProcesses || []).find(p => p.id === jobId);
      if (itProc) {
        const compName = itProc.itCategory === 'Course' ? 'FIC IT Courses' : itProc.itCategory === 'Internship' ? 'FIC Free IT Internship' : itProc.itCategory === 'Fast Track' ? 'FIC Fast Track IT Training' : 'FIC IT Training & Placement';
        const procTag = itProc.processName ? ` (${itProc.processName.toUpperCase()})` : '';
        job = {
          id: itProc.id,
          title: `${itProc.role || 'IT Trainee'}${procTag}`,
          processName: itProc.processName,
          itCategory: itProc.itCategory,
          isFicFlow: itProc.itCategory !== 'Internship',
          companyId: 'comp_fic_it',
          companyName: compName,
          categoryId: 'cat_it'
        };
      }
    }

    if (!job) {
      return res.status(404).json({ error: 'Job post not found.' });
    }

    if (!isAdminManual && job.status && job.status.toLowerCase() === 'hold on') {
      return res.status(400).json({ error: 'This job is currently hold on. Applications are temporarily paused.' });
    }

    // Check if paymentId is already claimed by another application
    if (paymentId && !String(paymentId).startsWith('PENDING_') && !String(paymentId).startsWith('MANUAL_ADMIN_')) {
      const existingWithPayment = await ApplicationModel.findOne({ paymentId }).lean();
      if (existingWithPayment) {
        return res.status(400).json({ error: `Payment ID ${paymentId} has already been claimed by application ${existingWithPayment.applicationNumber || existingWithPayment.id}.` });
      }
    }

    let cand = candidateId ? db.candidates.find(c => c.id === candidateId) : null;
    const cDet = req.body.candidateDetails || {};

    if (!cand && (cDet.mobile || cDet.email)) {
      cand = db.candidates.find(c => (cDet.mobile && c.mobile === cDet.mobile) || (cDet.email && c.email === cDet.email));
    }

    if (!cand && req.body.candidateDetails) {
      const newCandData = {
        id: 'cand_' + Date.now(),
        userId: cDet.userId || 'usr_guest',
        name: cDet.name || 'Guest Candidate',
        email: cDet.email || '',
        mobile: cDet.mobile || '',
        location: cDet.location || '',
        qualification: cDet.qualification || '',
        experience: cDet.experience || '',
        skills: Array.isArray(cDet.skills) ? cDet.skills : [],
        resumeUrl: resumeUrl || cDet.resumeUrl || '',
        createdAt: new Date().toISOString()
      };
      cand = await CandidateModel.create(newCandData);
    } else if (cand && req.body.candidateDetails) {
      // Update any empty or newly provided fields for the candidate
      const updateData = {};
      if (cDet.name && !cand.name) updateData.name = cDet.name;
      if (cDet.location) updateData.location = cDet.location;
      if (cDet.qualification) updateData.qualification = cDet.qualification;
      if (cDet.experience) updateData.experience = cDet.experience;
      if (resumeUrl || cDet.resumeUrl) updateData.resumeUrl = resumeUrl || cDet.resumeUrl;
      if (Object.keys(updateData).length > 0) {
        await CandidateModel.updateOne({ id: cand.id }, { $set: updateData });
      }
    }

    const effectiveCandId = cand ? cand.id : (candidateId || 'cand_' + Date.now());

    let finalPaymentAmount = isEnquirySubmission ? 0 : paymentAmount;
    const jobTitleLower = (job && job.title) ? String(job.title).toLowerCase() : '';
    let resolvedCompanyName = (job && job.companyName) ? String(job.companyName) : '';
    if (!resolvedCompanyName && job?.companyId) {
      const compDoc = await CompanyModel.findOne({ id: job.companyId }).lean().catch(() => null);
      if (compDoc?.name) resolvedCompanyName = compDoc.name;
    }
    const jobCompLower = resolvedCompanyName.toLowerCase();
    const isFicHrHiringJob = Boolean(
      job?.id === 'job_fic_hr_wfo' ||
      job?.id === 'job_fic_hr_wfh' ||
      /fic\s*hr\s*hiring/i.test(jobCompLower) ||
      /fic\s*hr\s*executive/i.test(jobTitleLower)
    );
    const isItFreeInternship = jobTitleLower.includes('free') || jobTitleLower.includes('internship') || jobCompLower.includes('free') || jobCompLower.includes('internship') || job?.itCategory === 'Internship';
    const isItPaidProgram = !isFicHrHiringJob && !isItFreeInternship && ((job && job.isFicFlow) || job?.categoryId === 'cat_it' || jobCompLower.includes('fic') || jobCompLower.includes('it training'));
    if (isEnquirySubmission || isFicHrHiringJob) {
      finalPaymentAmount = 0;
    } else if (isItPaidProgram) {
      finalPaymentAmount = 1499;
    } else if (finalPaymentAmount === undefined || finalPaymentAmount === null) {
      if (jobCompLower.includes('suryoday')) {
        finalPaymentAmount = 49;
      } else if (jobTitleLower.includes('casa')) {
        finalPaymentAmount = 149;
      } else {
        finalPaymentAmount = 49;
      }
    }

    let hrIncentive = 0;
    let agentIncentive = 0;

    if (referredBy) {
      const { UserModel, PartnerIncentiveModel, GlobalSettingsModel } = require('../db');
      const referrer = await UserModel.findOne({ referralCode: referredBy }).lean();

      if (referrer) {
        let hrId = ['hr', 'wfh_hr'].includes(referrer.role) ? referrer.id : referrer.parentHrId;

        // 1. Calculate HR Incentive (0 if referring HR is in Salary mode)
        const targetHrForPay = ['hr', 'wfh_hr'].includes(referrer.role)
          ? referrer
          : (hrId ? await UserModel.findOne({ id: hrId }).lean() : null);
        if (targetHrForPay && isSalaryModeActiveForDate(targetHrForPay)) {
          hrIncentive = 0;
        } else {
          const itProc = db.itTrainingProcesses?.find(p => p.id === jobId);
          if (itProc && itProc.itCategory === 'Placement') {
            // IT Training Placement process
            const globalIncentives = await GlobalSettingsModel.findOne({ type: 'it-training-incentives' }).lean();
            const gData = globalIncentives ? globalIncentives.data : {};
            hrIncentive = Number(gData[itProc.processName?.toUpperCase().trim()]) || 0;
          } else {
            // Regular job
            hrIncentive = (Number(finalPaymentAmount) >= 1499 || job?.isFicFlow) ? (Number(job.hrIncentivePaid) || 0) : (job?.hrIncentiveFree !== undefined ? Number(job.hrIncentiveFree) : (Number(job?.hrIncentiveAmount) || 0));
          }
        }

        // 2. Calculate Agent Incentive if referred by Agent
        if (referrer.role === 'agent') {
          const pi = await PartnerIncentiveModel.findOne({ hrId, jobId: itProc ? 'combined-it-training' : jobId }).lean();
          if (pi) {
            if (itProc && itProc.itCategory === 'Placement') {
              agentIncentive = Number(pi.processIncentives?.[itProc.processName?.toUpperCase().trim()]) || 0;
            } else {
              agentIncentive = (Number(finalPaymentAmount) >= 1499 || job?.isFicFlow) ? (Number(pi.paidJobIncentive) || 0) : (Number(pi.freeJobIncentive) || 0);
            }
          }
        }
      }
    }

    // Check if candidate already applied to this job (only block if not manual admin override)
    if (!isAdminManual) {
      const cleanMobile = cDet.mobile ? String(cDet.mobile).replace(/\D/g, '') : null;
      const cleanEmail = cDet.email ? String(cDet.email).trim().toLowerCase() : null;

      const queryOr = [{ candidateId: effectiveCandId }];
      if (cleanMobile && cleanMobile.length >= 10) {
        queryOr.push({ 'candidateDetails.mobile': cDet.mobile });
        queryOr.push({ 'candidateDetails.mobile': cleanMobile });
      }
      if (cleanEmail) {
        queryOr.push({ 'candidateDetails.email': cDet.email });
        queryOr.push({ 'candidateDetails.email': cleanEmail });
      }

      const existingApp = await ApplicationModel.findOne({
        jobId,
        $or: queryOr
      });

      if (existingApp) {
        const isPending = existingApp.status && existingApp.status.toLowerCase() === 'payment pending';
        if (isPending) {
          // Re-use and update the existing Payment Pending application so candidate can retry payment seamlessly
          existingApp.candidateId = effectiveCandId;
          if (cDet && Object.keys(cDet).length > 0) {
            existingApp.candidateDetails = { ...(existingApp.candidateDetails || {}), ...cDet };
          }
          if (resumeUrl) existingApp.resumeUrl = resumeUrl;
          if (coverNotes) existingApp.coverNotes = coverNotes;
          if (status) existingApp.status = status;
          if (paymentId) existingApp.paymentId = paymentId;
          // When an application completes payment (status becomes Applied or receives paymentId), update appliedAt to payment time
          if (paymentId || (status && String(status).toLowerCase() === 'applied')) {
            existingApp.appliedAt = new Date().toISOString();
          }
          existingApp.paymentAmount = Number(finalPaymentAmount);
          if (referredBy) existingApp.referredBy = referredBy;
          existingApp.incentiveAmount = hrIncentive;
          if (agentIncentive) existingApp.agentIncentiveAmount = agentIncentive;
          existingApp.updatedAt = new Date().toISOString();

          await existingApp.save();
          console.log(`🔄 Reused existing Payment Pending application ${existingApp.id} for retry.`);
          if (String(existingApp.status || '').toLowerCase() !== 'payment pending') {
            notifyAdminNewApplication(existingApp.toObject()).catch(() => { });
          }
          return res.status(200).json(existingApp.toObject());
        }
        // If already applied previously, do not block! Allow applying as many times as candidate wants.
      }
    }

    const appNumber = 'JOB-' + Math.floor(100000 + Math.random() * 900000);
    const newApp = {
      id: 'app_' + Date.now(),
      applicationNumber: appNumber,
      candidateId: effectiveCandId,
      jobId,
      companyId: job.companyId,
      categoryId: job.categoryId,
      candidateDetails: cDet,
      status: isEnquirySubmission ? 'Enquiry' : (status || 'Applied'),
      isEnquiry: isEnquirySubmission,
      enquiryCategory: enquiryCategory || '',
      statusUpdatedAt: new Date().toISOString(),
      ...(status && (String(status).toLowerCase().includes('select') || String(status).toLowerCase().includes('closed') || String(status).toLowerCase().includes('join') || String(status).toLowerCase().includes('hired') || String(status).toLowerCase().includes('convert')) ? { selectedAt: new Date().toISOString(), closedAt: new Date().toISOString() } : {}),
      appliedAt: appliedAt || new Date().toISOString(),
      adminNotes: adminNotes || (coverNotes ? `Candidate Notes: ${coverNotes}` : (isAdminManual ? 'Manually added by Admin' : '')),
      referredBy: referredBy || null,
      paymentId: paymentId || (isAdminManual ? `MANUAL_ADMIN_${Date.now()}` : null),
      paymentAmount: Number(finalPaymentAmount),
      incentiveAmount: hrIncentive,
      agentIncentiveAmount: agentIncentive,
      updatedAt: new Date().toISOString()
    };

    const savedApp = await ApplicationModel.create(newApp);
    console.log('✅ Application saved directly to MongoDB Atlas Cloud:', savedApp.id);
    if (String(savedApp.status || '').toLowerCase() !== 'payment pending') {
      notifyAdminNewApplication(savedApp.toObject()).catch(() => { });
    }
    res.status(201).json(savedApp.toObject());
  } catch (err) {
    console.error('Error applying in MongoDB Atlas:', err);
    res.status(500).json({ error: 'Failed to save application to MongoDB Atlas.' });
  }
});

// PUT /api/applications/:id/status (Admin / BM / TL / HR updates candidate application status)
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes, rejectionReason, referredBy, paymentId, offerLetterUrl, offeredCtc, joiningDate, offerNotes, uploadedBy, uploaderName, updatedBy, updatedByRole, updatedByName, razorpayOrderId, paymentLinkId, selectedDate } = req.body;

    const mongoose = require('mongoose');
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = {
      $or: [
        { id: id },
        ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { applicationNumber: id }
      ]
    };

    const [previousDoc, actorUser] = await Promise.all([
      ApplicationModel.findOne(query).lean(),
      updatedBy
        ? UserModel.findOne({
          $or: [
            { id: String(updatedBy) },
            ...(mongoose.Types.ObjectId.isValid(String(updatedBy)) ? [{ _id: new mongoose.Types.ObjectId(String(updatedBy)) }] : [])
          ]
        }).select('id name role').lean()
        : Promise.resolve(null),
    ]);
    const previousStatus = previousDoc?.status || '';
    const resolvedActorRole = String(actorUser?.role || updatedByRole || '').toLowerCase().trim();
    const isWalletApproval = status ? isWalletApprovalStatus(status) : false;

    if (isWalletApproval && !WALLET_APPROVER_ROLES.includes(resolvedActorRole)) {
      return res.status(403).json({
        error: 'Only Admin, Branch Manager, or Team Leader can approve Joined in Manipal Training, Joined in Cracket Training, or Loan Process Finished.'
      });
    }

    const updateObj = { updatedAt: new Date().toISOString() };
    let resolvedRejectionReason = '';
    if (status) {
      updateObj.status = status;
      updateObj.statusUpdatedAt = new Date().toISOString();
      const sLower = String(status).toLowerCase().trim();
      if (sLower === 'rejected') {
        const rawReason = String(rejectionReason || adminNotes || '').trim();
        if (rawReason.length < 2) {
          return res.status(400).json({ error: 'Rejection reason is required before marking status as Rejected.' });
        }
        resolvedRejectionReason = rawReason;
        updateObj.rejectionReason = rawReason;
        if (!adminNotes || !String(adminNotes).trim()) {
          updateObj.adminNotes = `Rejected: ${rawReason}`;
        }
      }
      const parseSelectedDateIso = (raw) => {
        const clean = String(raw || '').trim();
        if (!clean) return null;
        if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
          const d = new Date(`${clean}T12:00:00.000Z`);
          return isNaN(d.getTime()) ? null : d.toISOString();
        }
        const d = new Date(clean);
        return isNaN(d.getTime()) ? null : d.toISOString();
      };
      const overrideSelectedIso = parseSelectedDateIso(selectedDate);

      if (isSelectedAppStatus(status)) {
        const nowIso = new Date().toISOString();
        const fallbackSelIso = isSelectedAppStatus(previousStatus) ? (previousDoc?.statusUpdatedAt || null) : null;
        updateObj.selectedAt = overrideSelectedIso || previousDoc?.selectedAt || fallbackSelIso || nowIso;
      } else if (isClosedAppStatus(status) || isWalletApproval) {
        const nowIso = new Date().toISOString();
        const fallbackClosedIso = (isClosedAppStatus(previousStatus) || isWalletApprovalStatus(previousStatus)) ? (previousDoc?.statusUpdatedAt || null) : null;
        const effectiveClosedAt = overrideSelectedIso || previousDoc?.closedAt || previousDoc?.selectedAt || fallbackClosedIso || nowIso;
        const effectiveSelectedAt = overrideSelectedIso || previousDoc?.selectedAt || effectiveClosedAt;
        updateObj.selectedAt = effectiveSelectedAt;
        if (isClosedAppStatus(status)) {
          updateObj.closedAt = effectiveClosedAt;
        }
      }

      if (isClosedAppStatus(status) || isWalletApproval) {
        const nowIso = new Date().toISOString();
        const effectiveCheckAt = updateObj.closedAt || updateObj.selectedAt || nowIso;
        if (isWalletApproval) {
          updateObj.walletApprovedBy = actorUser?.id || updatedBy || '';
          updateObj.walletApprovedByName = actorUser?.name || updatedByName || '';
          updateObj.walletApprovedByRole = resolvedActorRole;
          updateObj.walletApprovedAt = previousDoc?.walletApprovedAt || nowIso;
        }
        const effectiveRef = String(referredBy !== undefined ? (referredBy || '') : (previousDoc?.referredBy || '')).trim();
        if (effectiveRef && effectiveRef.toLowerCase() !== 'direct') {
          const escapedRef = effectiveRef.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const refUser = await UserModel.findOne({ referralCode: new RegExp(`^${escapedRef}$`, 'i') }).lean();
          const hrOwner = refUser && ['hr', 'wfh_hr'].includes(refUser.role)
            ? refUser
            : (refUser?.parentHrId ? await UserModel.findOne({ id: refUser.parentHrId }).lean() : null);
          if (hrOwner && isSalaryModeActiveForDate(hrOwner, effectiveCheckAt)) {
            updateObj.incentiveAmount = 0;
          }
        }
      }
    }
    if (adminNotes !== undefined) updateObj.adminNotes = adminNotes;
    if (referredBy !== undefined) updateObj.referredBy = referredBy || null;
    if (paymentId) {
      if (!String(paymentId).startsWith('PENDING_') && !String(paymentId).startsWith('MANUAL_ADMIN_')) {
        const duplicateClaim = await ApplicationModel.findOne({
          paymentId,
          $nor: [
            { id: id },
            ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
            { applicationNumber: id }
          ]
        }).lean();
        if (duplicateClaim) {
          return res.status(400).json({ error: `Payment ID ${paymentId} has already been claimed by application ${duplicateClaim.applicationNumber || duplicateClaim.id}.` });
        }
      }
      updateObj.paymentId = paymentId;
    }
    if (razorpayOrderId !== undefined) updateObj.razorpayOrderId = razorpayOrderId;
    if (paymentLinkId !== undefined) updateObj.paymentLinkId = paymentLinkId;
    if (paymentId || (status && String(status).toLowerCase() === 'applied')) {
      const existing = await ApplicationModel.findOne(query).lean();
      if (existing && String(existing.status).toLowerCase() === 'payment pending') {
        updateObj.appliedAt = new Date().toISOString();
      }
    }
    if (offerLetterUrl !== undefined) updateObj.offerLetterUrl = offerLetterUrl;
    if (offeredCtc !== undefined) updateObj.offeredCtc = offeredCtc;
    if (joiningDate !== undefined) updateObj.offerJoiningDate = joiningDate;
    if (offerNotes !== undefined) updateObj.offerNotes = offerNotes;
    if (uploadedBy !== undefined) updateObj.offerLetterUploadedBy = uploadedBy;
    if (uploaderName !== undefined) updateObj.offerLetterUploaderName = uploaderName;
    if (offerLetterUrl) updateObj.offerLetterUploadedAt = new Date().toISOString();

    const updated = await ApplicationModel.findOneAndUpdate(query, { $set: updateObj }, { new: true }).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    if (status) {
      const s = String(status).toLowerCase().trim();
      if (isWalletApproval && WALLET_APPROVER_ROLES.includes(resolvedActorRole) && !updated.mlmCommissionDistributed) {
        const { distributeMlmCommission } = require('../services/mlmService');
        distributeMlmCommission(updated, { actorRole: resolvedActorRole }).catch(err => console.error('Error distributing MLM commission:', err));
      }

      if (String(previousStatus).toLowerCase().trim() !== s) {
        notifyAdminApplicationStatusChange(
          updated,
          previousStatus,
          status,
          updatedByName || updatedBy || uploaderName || '',
          resolvedRejectionReason || rejectionReason || ''
        ).catch(() => { });
      }
    }

    res.json(updated);
  } catch (err) {
    console.error('Error updating application status:', err);
    res.status(500).json({ error: err.message || 'Failed to update application status in MongoDB Atlas.' });
  }
});

// PUT /api/applications/:id/reference (Admin updates HR reference for an application)
router.put('/:id/reference', async (req, res) => {
  try {
    const { id } = req.params;
    const { referredBy } = req.body;

    const updated = await ApplicationModel.findOneAndUpdate(
      { id },
      { $set: { referredBy: referredBy || null, updatedAt: new Date().toISOString() } },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update HR reference in MongoDB Atlas.' });
  }
});

// PUT /api/applications/:id/job (Admin updates applied job for an application)
router.put('/:id/job', async (req, res) => {
  try {
    const { id } = req.params;
    const { jobId, jobTitle, companyId, companyName, categoryId } = req.body;

    if (!jobId || !jobTitle) {
      return res.status(400).json({ error: 'Job ID and Job Title are required.' });
    }

    const query = {
      $or: [
        { id: id },
        ...(id && id.length === 24 ? [{ _id: id }] : [])
      ]
    };

    const updateFields = {
      jobId,
      jobTitle,
      updatedAt: new Date().toISOString()
    };
    if (companyId !== undefined) updateFields.companyId = companyId;
    if (companyName !== undefined) updateFields.companyName = companyName;
    if (categoryId !== undefined) updateFields.categoryId = categoryId;

    const updated = await ApplicationModel.findOneAndUpdate(
      query,
      { $set: updateFields },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    console.log(`✅ [ADMIN] Updated applied job for application ${id} -> ${jobTitle} (${companyName})`);
    res.json(updated);
  } catch (err) {
    console.error('Error updating applied job:', err);
    res.status(500).json({ error: 'Failed to update applied job in MongoDB Atlas.' });
  }
});

// PUT /api/applications/:id/process-tag (Admin sets candidate-level Manipal/Cracket override)
router.put('/:id/process-tag', async (req, res) => {
  try {
    const { id } = req.params;
    const rawTag = String(req.body?.adminProcessTag || '').trim().toLowerCase();
    const adminProcessTag = rawTag === 'manipal' ? 'Manipal' : (rawTag === 'cracket' || rawTag === 'crackit') ? 'Cracket' : '';

    const query = {
      $or: [
        { id: id },
        ...(id && id.length === 24 ? [{ _id: id }] : [])
      ]
    };

    const updated = await ApplicationModel.findOneAndUpdate(
      query,
      { $set: { adminProcessTag, updatedAt: new Date().toISOString() } },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    res.json(updated);
  } catch (err) {
    console.error('Error updating application process tag:', err);
    res.status(500).json({ error: 'Failed to update application process tag in MongoDB Atlas.' });
  }
});

// DELETE /api/applications/:id (Admin deletes application)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await ApplicationModel.findOneAndDelete({ id });
    if (!deleted) {
      return res.status(404).json({ error: 'Application not found.' });
    }
    res.json({ message: 'Application deleted successfully.' });
  } catch (err) {
    console.error('Error deleting application:', err);
    res.status(500).json({ error: 'Failed to delete application.' });
  }
});

// PUT /api/applications/:id/incentive-status (Update incentive payout status)
router.put('/:id/incentive-status', async (req, res) => {
  try {
    const { status } = req.body;

    const app = await ApplicationModel.findOneAndUpdate(
      { id: req.params.id },
      {
        $set: {
          incentiveStatus: status,
          incentiveUpdatedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      },
      { new: true }
    );

    if (!app) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json({ message: 'Incentive status updated successfully', application: app });
  } catch (err) {
    console.error('Error updating incentive status:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/applications/:id/manipal-payout (Update Manipal payout status)
router.put('/:id/manipal-payout', async (req, res) => {
  try {
    const { status, amount, date, notes } = req.body;
    const { id } = req.params;

    const updateFields = {
      manipalPayoutStatus: status || 'Pending',
      manipalPayoutUpdatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (amount !== undefined) updateFields.manipalPayoutAmount = Number(amount) || 0;
    if (date !== undefined) updateFields.manipalPayoutDate = date;
    if (notes !== undefined) updateFields.manipalPayoutNotes = notes;

    const query = {
      $or: [
        { id: id },
        ...(id && id.length === 24 ? [{ _id: id }] : [])
      ]
    };

    const app = await ApplicationModel.findOneAndUpdate(
      query,
      { $set: updateFields },
      { new: true }
    );

    if (!app) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json({ message: 'Manipal payout status updated successfully', application: app });
  } catch (err) {
    console.error('Error updating Manipal payout status:', err);
    res.status(500).json({ error: 'Server error updating Manipal payout' });
  }
});

async function warmAppsCache() {
  if (appsListCache.refreshing) return;
  appsListCache.refreshing = true;
  try {
    const [rawApps, meta] = await Promise.all([
      ApplicationModel.find({}).lean().sort({ appliedAt: -1, createdAt: -1 }),
      getCachedMeta(),
    ]);
    const candIds = [...new Set((rawApps || []).map(a => a.candidateId).filter(Boolean))];
    const candidates = candIds.length
      ? await CandidateModel.find({ id: { $in: candIds } }, 'id name email mobile location qualification experience resumeUrl').lean()
      : [];
    const candidatesMap = new Map((candidates || []).map(c => [c.id, c]));
    const { users, hrUsersMap, jobsMap, companiesMap, itProcessesMap } = meta;
    const usersById = new Map((users || []).map(u => [String(u.id || u._id), u]));

    const populated = (rawApps || []).map(app => {
      const refUser = hrUsersMap[String(app.referredBy || '').toLowerCase()];
      const isAgent = Boolean(refUser && refUser.role === 'agent');
      const parentHr = isAgent && refUser.parentHrId ? usersById.get(String(refUser.parentHrId)) : null;
      const refHrName = isAgent
        ? (parentHr ? parentHr.name : (app.referringHrName || 'Unknown HR'))
        : (refUser ? refUser.name : (app.referredBy || 'Direct'));
      const candidate = candidatesMap.get(app.candidateId) || app.candidateDetails || {};
      let job = jobsMap.get(app.jobId);
      if (!job) {
        const itProc = itProcessesMap.get(app.jobId);
        if (itProc) {
          const compName = itProc.itCategory === 'Course' ? 'FIC IT Courses' : itProc.itCategory === 'Internship' ? 'FIC Free IT Internship' : itProc.itCategory === 'Fast Track' ? 'FIC Fast Track IT Training' : 'FIC IT Training & Placement';
          const procTag = itProc.processName ? ` (${itProc.processName.toUpperCase()})` : '';
          job = {
            id: itProc.id,
            title: `${itProc.role || 'IT Trainee'}${procTag}`,
            processName: itProc.processName,
            role: itProc.role,
            itCategory: itProc.itCategory,
            isFicFlow: itProc.itCategory !== 'Internship',
            location: itProc.location || 'PAN INDIA',
            companyId: 'comp_fic_it',
            companyName: compName
          };
        }
      }
      const company = companiesMap.get(app.companyId) || (job ? companiesMap.get(job.companyId) : null) || {};
      let computedPaymentAmount = app.paymentAmount;
      const jTitle = (job?.title || '').toLowerCase();
      const jComp = (company?.name || job?.companyName || '').toLowerCase();
      const isFicHrHiring = job?.id === 'job_fic_hr_wfo' || job?.id === 'job_fic_hr_wfh' || /fic\s*hr\s*hiring/i.test(jComp) || /fic\s*hr\s*executive/i.test(jTitle);
      if (isFicHrHiring) {
        computedPaymentAmount = 0;
      } else if (computedPaymentAmount === undefined || computedPaymentAmount === null) {
        if (jComp.includes('suryoday')) computedPaymentAmount = 49;
        else if (jTitle.includes('casa')) computedPaymentAmount = 149;
        else if (job?.isFicFlow || job?.categoryId === 'cat_it' || jComp.includes('fic') || jComp.includes('it training')) computedPaymentAmount = 1499;
        else computedPaymentAmount = 49;
      }
      const effectiveHr = isAgent ? parentHr : (refUser && ['hr', 'wfh_hr'].includes(refUser.role) ? refUser : null);
      const { resolvedHrIncentive } = resolveHrIncentiveForApp(app, job, effectiveHr, computedPaymentAmount);
      return {
        ...app,
        candidateName: candidate.name || app.candidateDetails?.name || 'Unknown Candidate',
        candidateEmail: candidate.email || app.candidateDetails?.email || '',
        candidateMobile: candidate.mobile || app.candidateDetails?.mobile || '',
        candidateLocation: candidate.location || app.candidateDetails?.location || '',
        candidateQualification: candidate.qualification || app.candidateDetails?.qualification || '',
        candidateExperience: candidate.experience || app.candidateDetails?.experience || '',
        resumeUrl: app.resumeUrl || candidate.resumeUrl || '',
        incentiveAmount: resolvedHrIncentive,
        referringHrName: refHrName,
        isPartnerApplication: isAgent,
        partnerName: isAgent ? refUser.name : null,
        jobTitle: job ? job.title : (app.jobTitle || 'Untitled Job'),
        processName: app.processName || job?.processName || '',
        itCategory: job?.itCategory || '',
        jobLocation: job ? job.location : '',
        companyName: company.name || (job ? job.companyName : 'Unknown Company'),
        companyLogo: company.logo || '',
        paymentAmount: Number(computedPaymentAmount),
      };
    });
    appsListCache.data = enrichApplicationsWithCandidateOwnership({
      targetApps: populated,
      candidatesMap,
      hrUsersMap,
      usersById,
    });
    appsListCache.timestamp = Date.now();
  } catch (err) {
    console.warn('Background apps cache warm failed:', err.message);
  } finally {
    appsListCache.refreshing = false;
  }
}

setTimeout(() => warmAppsCache().catch(() => { }), 2500);

router.invalidateAppsCache = invalidateAppsCache;

module.exports = router;


