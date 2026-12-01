const express = require('express');
const router = express.Router();
const { ApplicationModel, UserModel, CandidateModel, JobModel, CompanyModel, ItTrainingProcessModel } = require('../db');

// Helper: Strictly check if application is active and in "Processing"
// Exclude terminal / finalized statuses (Reject, Not Interested, Cancelled, Selected, Final Selected, Closed, Joined, Converted, Hired, etc.)
function isFollowUpProcessingStatus(status) {
  if (!status) return true; // Default 'Applied' is active processing
  const s = String(status).toLowerCase().trim();
  if (s === 'payment pending' || s === 'unpaid') return false;
  // Strictly exclude Rejected and Not Interested
  if (s.includes('reject') || s.includes('not interest') || s.includes('cancel')) return false;
  // Strictly exclude Selected, Joined, Converted, Hired, Closed, Enrollment
  if (s.includes('select') || s.includes('join') || s.includes('convert') || s.includes('hire') || s.includes('closed') || s.includes('enroll')) return false;
  return true;
}

// Helper to enrich application for Follow-up view
async function populateApplication(app, candMap, jobMap, compMap, hrMap) {
  const cand = candMap[app.candidateId] || app.candidateDetails || {};
  const job = jobMap[app.jobId] || {};
  const comp = compMap[job.companyId] || compMap[app.companyId] || {};
  const refCode = String(app.referredBy || '').toLowerCase().trim();
  const refUser = hrMap[refCode];
  const isAgent = refUser?.role === 'agent' || Boolean(app.isPartnerReferral || app.partnerName) || refCode.startsWith('ag-');
  const partnerName = isAgent ? (refUser?.name || app.partnerName || 'Agent Referral') : (app.partnerName || null);
  const hrName = isAgent ? (refUser?.name || 'Agent Referral') : (refUser ? refUser.name : (app.hrName || app.referredBy || 'Direct Sourced'));
  const sourceType = isAgent ? 'Agent' : 'HR';

  return {
    ...app,
    candidateName: cand.name || app.candidateDetails?.name || 'Applicant',
    candidateEmail: cand.email || app.candidateDetails?.email || '',
    candidateMobile: cand.mobile || app.candidateDetails?.mobile || '',
    candidateLocation: cand.location || app.candidateDetails?.location || '',
    candidateQualification: cand.qualification || app.candidateDetails?.qualification || '',
    candidateExperience: cand.experience || app.candidateDetails?.experience || '',
    candidateResumeUrl: cand.resumeUrl || app.resumeUrl || '',
    jobTitle: job.title || app.jobTitle || 'Job Opening',
    companyName: comp.name || job.companyName || 'Corporate Partner',
    partnerName: partnerName,
    isPartnerReferral: isAgent,
    sourceType: sourceType, // 'HR' | 'Agent'
    sourceName: hrName,
    hrName: hrName,
    hrCode: refUser ? refUser.referralCode : (app.referredBy || '')
  };
}

// 1. GET /api/follow-ups/pool
// Query params: hrId (optional), scope: 'all' | 'unclaimed' | 'my', hrFilter (optional)
router.get('/pool', async (req, res) => {
  try {
    const { hrId, scope, hrFilter } = req.query;

    // Resolve all possible identifiers for this HR (id, referralCode, _id)
    let myIds = [];
    let requestingUser = null;
    if (hrId) {
      const qId = String(hrId).trim();
      myIds.push(qId);
      const mongoose = require('mongoose');
      const isHex = mongoose.Types.ObjectId.isValid(qId);
      const orClauses = [
        { id: qId },
        { referralCode: qId },
        { email: qId.toLowerCase() },
        { name: new RegExp(`^${qId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
      ];
      if (isHex) {
        orClauses.push({ _id: new mongoose.Types.ObjectId(qId) });
      }
      requestingUser = await UserModel.findOne({ $or: orClauses }).lean();
      if (requestingUser) {
        if (requestingUser.id && !myIds.includes(requestingUser.id)) myIds.push(requestingUser.id);
        if (requestingUser.referralCode && !myIds.includes(requestingUser.referralCode)) myIds.push(requestingUser.referralCode);
        if (requestingUser._id && !myIds.includes(String(requestingUser._id))) myIds.push(String(requestingUser._id));
      }
    }

    // Fetch valid non-pending applications (fetch entire candidate pool so counts and sources are always accurate)
    const query = {
      status: { $ne: 'Payment Pending' }
    };

    const [apps, candidates, jobs, companies, itProcesses, users] = await Promise.all([
      ApplicationModel.find(query).sort({ appliedAt: -1 }).lean(),
      CandidateModel.find({}).lean(),
      JobModel.find({}).lean(),
      CompanyModel.find({}).lean(),
      ItTrainingProcessModel.find({}).lean(),
      UserModel.find({}).lean()
    ]);

    const candMap = Object.fromEntries(candidates.map(c => [c.id, c]));
    const jobMap = Object.fromEntries(jobs.map(j => [j.id, j]));
    (itProcesses || []).forEach(p => {
      if (!jobMap[p.id]) {
        jobMap[p.id] = {
          id: p.id,
          title: `${p.role || 'IT Trainee'} (${(p.processName || 'FIC').toUpperCase()})`,
          companyName: p.itCategory === 'Course' ? 'FIC IT Courses' : 'FIC Free IT Internship'
        };
      }
    });
    const compMap = Object.fromEntries(companies.map(c => [c.id, c]));
    const hrMap = Object.fromEntries(users.map(u => [String(u.referralCode || '').toLowerCase().trim(), u]));

    let populated = await Promise.all(
      apps.map(a => populateApplication(a, candMap, jobMap, compMap, hrMap))
    );

    // STRICT USER REQUIREMENT:
    // Only candidates currently in "Processing" are shown in Follow-up pipeline!
    // Reject and Select must NOT be shown in Follow-up!
    populated = populated.filter(a => isFollowUpProcessingStatus(a.status));

    // If requesting HR has specific assigned HRs/Agents from Admin, scope candidate pool accordingly
    const assignedSources = Array.isArray(requestingUser?.followUpAssignedSources) ? requestingUser.followUpAssignedSources : [];
    const validAssignedSources = assignedSources.map(s => String(s).toLowerCase().trim()).filter(s => s && s !== 'all');
    if (validAssignedSources.length > 0) {
      populated = populated.filter(a => {
        const hName = String(a.hrName || '').toLowerCase().trim();
        const sName = String(a.sourceName || '').toLowerCase().trim();
        const pName = String(a.partnerName || '').toLowerCase().trim();
        const hCode = String(a.hrCode || '').toLowerCase().trim();
        const refBy = String(a.referredBy || '').toLowerCase().trim();
        return validAssignedSources.some(target =>
          hName === target || sName === target || pName === target || hCode === target || refBy === target
        );
      });
    }

    // Build distinct sources list (HRs and Agents) with active processing candidate counts across entire assigned pool
    const sourceMap = {};
    populated.forEach(a => {
      const name = (a.sourceName || a.hrName || 'Direct Sourced').trim();
      const type = a.sourceType || (a.isPartnerReferral ? 'Agent' : 'HR');
      const code = a.hrCode || a.referredBy || '';
      const key = `${type}:::${name.toLowerCase()}`;
      if (!sourceMap[key]) {
        sourceMap[key] = {
          name,
          type,
          code,
          count: 0
        };
      }
      sourceMap[key].count += 1;
    });

    // If restricted to specific sources, ensure all assigned sources exist in sourceMap even if count is 0
    if (validAssignedSources.length > 0) {
      validAssignedSources.forEach(target => {
        const exists = Object.keys(sourceMap).some(k => k.split(':::')[1] === target);
        if (!exists) {
          const matchedUser = users.find(u =>
            (u.name && u.name.toLowerCase().trim() === target) ||
            (u.referralCode && u.referralCode.toLowerCase().trim() === target)
          );
          sourceMap[`HR:::${target}`] = {
            name: matchedUser?.name || (target.charAt(0).toUpperCase() + target.slice(1)),
            type: matchedUser?.role === 'agent' ? 'Agent' : 'HR',
            code: matchedUser?.referralCode || '',
            count: 0
          };
        }
      });
    }

    const sourcesList = Object.values(sourceMap).sort((a, b) => b.count - a.count);

    // Summary counts for tabs (accurately computed from the complete assigned processing pool)
    const totalCount = populated.length;
    const unclaimedCount = populated.filter(a => !a.followUpAssignedTo).length;
    const myCount = myIds.length > 0 ? populated.filter(a => myIds.includes(a.followUpAssignedTo)).length : 0;

    // Filter displayed applications by scope tab ('my' | 'unclaimed' | 'all')
    let displayList = populated;
    if (scope === 'my' && myIds.length > 0) {
      displayList = populated.filter(a => myIds.includes(a.followUpAssignedTo));
    } else if (scope === 'unclaimed') {
      displayList = populated.filter(a => !a.followUpAssignedTo);
    }

    // Optional server-side HR / Agent filter if passed (e.g., clicking Nandhini)
    if (hrFilter && hrFilter !== 'all') {
      const qLower = String(hrFilter).toLowerCase().trim();
      displayList = displayList.filter(a =>
        String(a.hrName || '').toLowerCase().trim() === qLower ||
        String(a.sourceName || '').toLowerCase().trim() === qLower ||
        String(a.partnerName || '').toLowerCase().trim() === qLower ||
        String(a.hrCode || '').toLowerCase().trim() === qLower ||
        String(a.referredBy || '').toLowerCase().trim() === qLower ||
        String(a.followUpAssignedName || '').toLowerCase().trim() === qLower
      );
    }

    res.json({
      applications: displayList,
      sourcesList: sourcesList,
      assignedSources: assignedSources,
      counts: {
        total: totalCount,
        unclaimed: unclaimedCount,
        myFollowUps: myCount
      }
    });
  } catch (error) {
    console.error('Error fetching follow-up pool:', error);
    res.status(500).json({ error: 'Failed to fetch follow-up pool.' });
  }
});

// 2. POST /api/follow-ups/:appId/claim
// Body: { hrId, hrName }
router.post('/:appId/claim', async (req, res) => {
  try {
    const { appId } = req.params;
    const { hrId, hrName } = req.body;

    if (!hrId || !hrName) {
      return res.status(400).json({ error: 'hrId and hrName are required to claim application.' });
    }

    const appQuery = {
      $or: [
        { id: appId },
        ...(typeof appId === 'string' && appId.length === 24 && /^[0-9a-fA-F]{24}$/.test(appId) ? [{ _id: appId }] : [])
      ]
    };

    const app = await ApplicationModel.findOne(appQuery).lean();
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Check if already claimed by another HR
    if (app.followUpAssignedTo && app.followUpAssignedTo !== hrId) {
      return res.status(409).json({
        error: `Application already claimed by ${app.followUpAssignedName || 'another HR'}.`,
        claimedBy: app.followUpAssignedName
      });
    }

    const assignedStatus = (!app.followUpStatus || app.followUpStatus === 'Pending Call' || app.followUpStatus === 'Unclaimed')
      ? 'In Follow-up'
      : app.followUpStatus;

    const history = Array.isArray(app.followUpNotes) ? [...app.followUpNotes] : [];
    history.unshift({
      note: `Claimed by ${hrName} for follow-up`,
      updatedBy: hrName,
      updatedById: hrId,
      updatedAt: new Date().toISOString()
    });

    const updated = await ApplicationModel.findOneAndUpdate(
      appQuery,
      {
        $set: {
          followUpAssignedTo: hrId,
          followUpAssignedName: hrName,
          followUpAssignedAt: new Date().toISOString(),
          followUpStatus: assignedStatus,
          followUpNotes: history,
          followUpLastUpdated: new Date().toISOString()
        }
      },
      { new: true }
    ).lean();

    res.json({
      message: 'Application claimed successfully!',
      application: updated
    });
  } catch (error) {
    console.error('Error claiming application:', error);
    res.status(500).json({ error: 'Failed to claim application.' });
  }
});

// 3. POST /api/follow-ups/:appId/release
// Body: { hrId, hrName, reason }
router.post('/:appId/release', async (req, res) => {
  try {
    const { appId } = req.params;
    const { hrId, hrName, reason } = req.body;

    const appQuery = {
      $or: [
        { id: appId },
        ...(typeof appId === 'string' && appId.length === 24 && /^[0-9a-fA-F]{24}$/.test(appId) ? [{ _id: appId }] : [])
      ]
    };

    const app = await ApplicationModel.findOne(appQuery).lean();
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const prevOwner = app.followUpAssignedName || 'HR';
    const history = Array.isArray(app.followUpNotes) ? [...app.followUpNotes] : [];
    history.unshift({
      note: `Released back to central pool by ${hrName || prevOwner}${reason ? ': ' + reason : ''}`,
      updatedBy: hrName || prevOwner,
      updatedById: hrId,
      updatedAt: new Date().toISOString()
    });

    const updated = await ApplicationModel.findOneAndUpdate(
      appQuery,
      {
        $set: {
          followUpAssignedTo: null,
          followUpAssignedName: null,
          followUpAssignedAt: null,
          followUpStatus: 'Unclaimed',
          followUpNotes: history,
          followUpLastUpdated: new Date().toISOString()
        }
      },
      { new: true }
    ).lean();

    res.json({
      message: 'Application released to pool successfully!',
      application: updated
    });
  } catch (error) {
    console.error('Error releasing application:', error);
    res.status(500).json({ error: 'Failed to release application.' });
  }
});

// 4. POST /api/follow-ups/:appId/status
// Body: { hrId, hrName, followUpStatus, note, nextFollowUpDate }
router.post('/:appId/status', async (req, res) => {
  try {
    const { appId } = req.params;
    const { hrId, hrName, followUpStatus, note, nextFollowUpDate } = req.body;

    const appQuery = {
      $or: [
        { id: appId },
        ...(typeof appId === 'string' && appId.length === 24 && /^[0-9a-fA-F]{24}$/.test(appId) ? [{ _id: appId }] : [])
      ]
    };

    const app = await ApplicationModel.findOne(appQuery).lean();
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const updateFields = {
      followUpLastUpdated: new Date().toISOString()
    };
    if (followUpStatus) {
      updateFields.followUpStatus = followUpStatus;
    }
    if (nextFollowUpDate !== undefined) {
      updateFields.nextFollowUpDate = nextFollowUpDate;
    }

    // Auto assign to this HR if not already assigned
    if (!app.followUpAssignedTo && hrId) {
      updateFields.followUpAssignedTo = hrId;
      updateFields.followUpAssignedName = hrName || 'Follow-up HR';
      updateFields.followUpAssignedAt = new Date().toISOString();
    }

    const history = Array.isArray(app.followUpNotes) ? [...app.followUpNotes] : [];
    if (note && note.trim()) {
      history.unshift({
        note: note.trim(),
        status: followUpStatus || app.followUpStatus,
        nextDate: nextFollowUpDate,
        updatedBy: hrName || 'Follow-up HR',
        updatedById: hrId,
        updatedAt: new Date().toISOString()
      });
      updateFields.followUpNotes = history;
    }

    const updated = await ApplicationModel.findOneAndUpdate(
      appQuery,
      { $set: updateFields },
      { new: true }
    ).lean();

    res.json({
      message: 'Follow-up status updated successfully!',
      application: updated
    });
  } catch (error) {
    console.error('Error updating follow-up status:', error);
    res.status(500).json({ error: 'Failed to update follow-up status.' });
  }
});

// 5. POST /api/follow-ups/toggle-hr/:hrId
// Body: { isFollowUpHr: boolean, followUpAssignedSources?: string[] }
router.post('/toggle-hr/:hrId', async (req, res) => {
  try {
    const { hrId } = req.params;
    const { isFollowUpHr, followUpAssignedSources } = req.body;

    const mongoose = require('mongoose');
    const isObjectId = mongoose.Types.ObjectId.isValid(hrId);
    const query = {
      role: { $in: ['hr', 'wfh_hr'] },
      $or: [
        { id: hrId },
        { referralCode: hrId }
      ]
    };
    if (isObjectId) {
      query.$or.push({ _id: new mongoose.Types.ObjectId(hrId) });
    }

    const hr = await UserModel.findOne(query);
    if (!hr) {
      return res.status(404).json({ error: 'HR user not found.' });
    }

    if (isFollowUpHr !== undefined) hr.isFollowUpHr = Boolean(isFollowUpHr);
    if (followUpAssignedSources !== undefined) hr.followUpAssignedSources = followUpAssignedSources;
    await hr.save();

    res.json({
      message: `HR ${hr.name} follow-up access updated successfully!`,
      hr: {
        id: hr.id,
        name: hr.name,
        isFollowUpHr: hr.isFollowUpHr,
        followUpAssignedSources: hr.followUpAssignedSources || []
      }
    });
  } catch (error) {
    console.error('Error toggling Follow-up HR:', error);
    res.status(500).json({ error: 'Failed to toggle Follow-up HR.' });
  }
});

module.exports = router;
