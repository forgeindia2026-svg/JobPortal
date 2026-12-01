const express = require('express');
const router = express.Router();
const { readDBAsync, InterviewModel, ApplicationModel, UserModel, CandidateModel, JobModel, CompanyModel } = require('../db');

let interviewsCache = { data: null, timestamp: 0 };
const INT_CACHE_TTL_MS = 20000;

router.use((req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => {
      if (res.statusCode < 400) interviewsCache = { data: null, timestamp: 0 };
    });
  }
  next();
});

// GET /api/interviews (supports ?candidateId=xxx or ?applicationId=xxx or ?role=xxx&referralCode=xxx)
router.get('/', async (req, res) => {
  try {
    const { candidateId, applicationId, role, referralCode, userId } = req.query;

    const isUnfiltered = !candidateId && !applicationId && !role && !referralCode && !userId;
    if (isUnfiltered && interviewsCache.data && (Date.now() - interviewsCache.timestamp < INT_CACHE_TTL_MS)) {
      return res.json(interviewsCache.data);
    }

    const filter = {};
    if (candidateId) filter.candidateId = candidateId;
    if (applicationId) filter.applicationId = applicationId;

    let interviews = await InterviewModel.find(filter).sort({ createdAt: -1 }).lean();

    if (role === 'agent' || role === 'partner') {
      const code = String(referralCode || '').toLowerCase().trim();
      const apps = code ? await ApplicationModel.find(
        { $or: [{ referredBy: new RegExp(`^${code}$`, 'i') }, { 'candidateDetails.referredBy': new RegExp(`^${code}$`, 'i') }] },
        'id _id candidateId'
      ).lean() : [];
      const matchedAppIds = new Set();
      const matchedCandIds = new Set();
      apps.forEach(a => {
        if (a.id) matchedAppIds.add(String(a.id));
        if (a._id) matchedAppIds.add(String(a._id));
        if (a.candidateId) matchedCandIds.add(String(a.candidateId));
      });
      interviews = interviews.filter(i =>
        (i.applicationId && matchedAppIds.has(String(i.applicationId))) ||
        (i.candidateId && matchedCandIds.has(String(i.candidateId)))
      );
    } else if (role === 'hr' || role === 'wfh_hr') {
      const code = String(referralCode || '').toLowerCase().trim();
      const allUsers = await UserModel.find({ role: { $in: ['hr', 'wfh_hr', 'agent'] } }, 'id role referralCode parentHrId assignedHrId').lean();
      const hrUser = allUsers.find(u => ['hr', 'wfh_hr'].includes(u.role) && (String(u.referralCode || '').toLowerCase().trim() === code || String(u.id) === String(userId)));
      const agentCodes = allUsers
        .filter(u => u.role === 'agent' && hrUser && (String(u.parentHrId) === String(hrUser.id) || String(u.assignedHrId) === String(hrUser.id)))
        .map(u => String(u.referralCode || '').toLowerCase().trim());
      const matchCodes = new Set([code, ...agentCodes].filter(Boolean));
      const regexList = [...matchCodes].map(c => new RegExp(`^${c}$`, 'i'));

      const apps = regexList.length > 0 ? await ApplicationModel.find(
        { $or: [{ referredBy: { $in: regexList } }, { hrCode: { $in: regexList } }, { referringHrCode: { $in: regexList } }] },
        'id _id candidateId'
      ).lean() : [];
      const matchedAppIds = new Set();
      const matchedCandIds = new Set();
      apps.forEach(a => {
        if (a.id) matchedAppIds.add(String(a.id));
        if (a._id) matchedAppIds.add(String(a._id));
        if (a.candidateId) matchedCandIds.add(String(a.candidateId));
      });
      interviews = interviews.filter(i =>
        (i.applicationId && matchedAppIds.has(String(i.applicationId))) ||
        (i.candidateId && matchedCandIds.has(String(i.candidateId)))
      );
    }

    // Deduplicate in response list as safety net
    const uniqueMap = new Map();
    for (const item of interviews) {
      const key = `${item.applicationId || item.candidateId}_${item.round || 'HR Screening'}`;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, item);
      }
    }
    interviews = Array.from(uniqueMap.values());

    // Slim batch lookup for only referenced IDs
    const candIds = [...new Set(interviews.map(i => i.candidateId).filter(Boolean))];
    const jobIds = [...new Set(interviews.map(i => i.jobId).filter(Boolean))];
    const [cands, jobs, companies] = await Promise.all([
      candIds.length > 0 ? CandidateModel.find({ id: { $in: candIds } }, 'id name email mobile').lean() : Promise.resolve([]),
      jobIds.length > 0 ? JobModel.find({ id: { $in: jobIds } }, 'id title companyId').lean() : Promise.resolve([]),
      CompanyModel.find({}, 'id name logo').lean()
    ]);

    const candMap = new Map(cands.map(c => [c.id, c]));
    const jobMap = new Map(jobs.map(j => [j.id, j]));
    const compMap = new Map(companies.map(c => [c.id, c]));

    const populated = interviews.map(int => {
      const candidate = candMap.get(int.candidateId) || {};
      const job = jobMap.get(int.jobId) || {};
      const company = compMap.get(int.companyId) || compMap.get(job.companyId) || {};

      return {
        ...int,
        candidateName: candidate.name || 'Candidate',
        candidateEmail: candidate.email || '',
        candidateMobile: candidate.mobile || '',
        jobTitle: job.title || 'Job Role',
        companyName: company.name || 'Company',
        companyLogo: company.logo || ''
      };
    });

    if (isUnfiltered) {
      interviewsCache = { data: populated, timestamp: Date.now() };
    }
    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch interviews from MongoDB Atlas.' });
  }
});

// POST /api/interviews (Schedule interview - prevents duplicates by updating existing interview)
router.post('/', async (req, res) => {
  try {
    const {
      applicationId,
      candidateId,
      jobId,
      companyId,
      round = 'HR Screening',
      date,
      time,
      mode = 'Online',
      location = '',
      meetingLink = '',
      interviewer = '',
      notes = ''
    } = req.body;

    if (!applicationId || !date || !time) {
      return res.status(400).json({ error: 'Application ID, Date, and Time are required.' });
    }

    const app = await ApplicationModel.findOne({ id: applicationId });
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Check if an interview schedule already exists for this applicationId & round
    let existingInt = await InterviewModel.findOne({ applicationId, round });
    if (!existingInt) {
      existingInt = await InterviewModel.findOne({ applicationId });
    }

    let savedInterview;
    if (existingInt) {
      // Update existing interview schedule instead of creating a duplicate row
      existingInt.candidateId = candidateId || app.candidateId;
      existingInt.jobId = jobId || app.jobId;
      existingInt.companyId = companyId || app.companyId;
      existingInt.round = round;
      existingInt.date = date;
      existingInt.time = time;
      existingInt.mode = mode;
      existingInt.location = location;
      existingInt.meetingLink = meetingLink;
      existingInt.interviewer = interviewer;
      existingInt.notes = notes;
      existingInt.status = 'Scheduled';
      existingInt.updatedAt = new Date().toISOString();

      savedInterview = await existingInt.save();
    } else {
      const newInterview = {
        id: 'int_' + Date.now(),
        applicationId,
        candidateId: candidateId || app.candidateId,
        jobId: jobId || app.jobId,
        companyId: companyId || app.companyId,
        round,
        date,
        time,
        mode,
        location,
        meetingLink,
        interviewer,
        status: 'Scheduled',
        notes,
        createdAt: new Date().toISOString()
      };
      savedInterview = await InterviewModel.create(newInterview);
    }

    // Automatically update Application status to 'Interview Scheduled'
    await ApplicationModel.findOneAndUpdate(
      { id: applicationId },
      { $set: { status: 'Interview Scheduled', updatedAt: new Date().toISOString() } }
    );

    res.status(201).json(savedInterview.toObject ? savedInterview.toObject() : savedInterview);
  } catch (err) {
    console.error('Error scheduling interview:', err);
    res.status(500).json({ error: 'Failed to schedule interview in MongoDB Atlas.' });
  }
});

// PUT /api/interviews/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateObj = { ...req.body, updatedAt: new Date().toISOString() };
    const updated = await InterviewModel.findOneAndUpdate({ id }, { $set: updateObj }, { new: true }).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Interview schedule not found.' });
    }

    // Automatically sync application status if interview status was changed
    if (updated.applicationId && req.body.status) {
      await ApplicationModel.findOneAndUpdate(
        { id: updated.applicationId },
        { $set: { status: req.body.status, updatedAt: new Date().toISOString() } }
      );
      console.log(`🔄 Synced application ${updated.applicationId} status to '${req.body.status}' from interview.`);
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update interview schedule in MongoDB Atlas.' });
  }
});

// DELETE /api/interviews/:id (Delete/Cancel interview schedule)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const mongoose = require('mongoose');

    const conditions = [{ id: id }, { applicationId: id }];
    if (mongoose.Types.ObjectId.isValid(id)) {
      conditions.push({ _id: new mongoose.Types.ObjectId(id) });
    }

    const result = await InterviewModel.deleteMany({ $or: conditions });
    res.json({ message: 'Interview deleted successfully.', deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete interview schedule.' });
  }
});

module.exports = router;

