const express = require('express');
const router = express.Router();
const { TlDailyReportModel, UserModel, ApplicationModel, InterviewModel } = require('../db');
const { sendAdminPushNotification } = require('../services/fcmService');

const CLOSED_STATUSES = ['selected', 'closed', 'joined', 'joined manipal', 'converted', 'hired'];

function normalizeBranch(raw = '') {
  return /(bengaluru|bangalore)/i.test(String(raw)) ? 'Bengaluru' : 'Krishnagiri';
}

function getTodayYMD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toYMD(val) {
  if (!val) return '';
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const dt = new Date(str);
  if (isNaN(dt.getTime())) return '';
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

// GET /api/tl-reports/auto-draft?teamLeaderId=...&branch=...&date=YYYY-MM-DD
router.get('/auto-draft', async (req, res) => {
  try {
    const { teamLeaderId, branch, date } = req.query;
    const targetDate = date || getTodayYMD();
    const normBranch = normalizeBranch(branch || '');

    // Check if a report already exists for this TL & date
    const existingFilter = teamLeaderId
      ? { teamLeaderId, date: targetDate }
      : { branch: normBranch, date: targetDate };
    const existingReport = await TlDailyReportModel.findOne(existingFilter).lean();

    // Find HRs under this TL (or matching branch)
    let hrs = [];
    if (teamLeaderId) {
      hrs = await UserModel.find({ role: { $in: ['hr', 'wfh_hr'] }, teamLeaderId }).lean();
    }
    if (hrs.length === 0) {
      const allHrs = await UserModel.find({ role: { $in: ['hr', 'wfh_hr'] } }).lean();
      hrs = allHrs.filter(h => normalizeBranch(h.branch) === normBranch);
    }

    const hrIds = new Set(hrs.map(h => h.id));
    const hrCodeMap = new Map();
    hrs.forEach(h => {
      if (h.referralCode) hrCodeMap.set(h.referralCode, h.id);
    });

    // Fetch applications & interviews
    const [apps, interviews] = await Promise.all([
      ApplicationModel.find({}).lean(),
      InterviewModel.find({}).lean()
    ]);

    const appliedByHr = {};
    let totalClosers = 0;

    apps.forEach(app => {
      if ((app.status || '').toLowerCase() === 'payment pending') return;
      const appHrId = app.hrId || hrCodeMap.get(app.referralCode);
      if (!hrIds.has(appHrId)) return;

      const appDate = toYMD(app.appliedAt || app.createdAt);
      if (appDate === targetDate) {
        appliedByHr[appHrId] = (appliedByHr[appHrId] || 0) + 1;
      }

      const st = (app.status || '').toLowerCase();
      if (CLOSED_STATUSES.includes(st)) {
        const closedDate = toYMD(app.updatedAt || app.appliedAt || app.createdAt);
        if (closedDate === targetDate) {
          totalClosers += 1;
        }
      }
    });

    const members = hrs.map(h => ({
      hrId: h.id,
      name: h.name,
      appliedCount: appliedByHr[h.id] || 0,
      status: 'Present'
    }));

    const totalApplied = members.reduce((sum, m) => sum + (m.appliedCount || 0), 0);

    // Upcoming interviews scheduled (> targetDate)
    const interviewByHrName = {};
    const hrById = new Map(hrs.map(h => [h.id, h.name]));
    interviews.forEach(iv => {
      const ivDate = toYMD(iv.scheduledDate || iv.date);
      if (!ivDate || ivDate <= targetDate) return;
      const hrName = iv.hrName || hrById.get(iv.hrId) || '';
      if (!hrName) return;
      if (iv.hrId && !hrIds.has(iv.hrId)) return;
      interviewByHrName[hrName] = (interviewByHrName[hrName] || 0) + 1;
    });

    const interviewSchedules = Object.entries(interviewByHrName).map(([name, count]) => ({
      name,
      count
    }));

    const tomorrow = new Date(targetDate + 'T00:00:00');
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayName = tomorrow.toLocaleDateString('en-US', { weekday: 'long' });

    res.json({
      existingReport: existingReport || null,
      draft: {
        date: targetDate,
        branch: normBranch,
        totalApplied,
        totalClosers,
        members,
        interviewScheduleLabel: `Interview Scheduled ${dayName}`,
        interviewSchedules,
        notes: ''
      }
    });
  } catch (err) {
    console.error('Error building TL daily report draft:', err);
    res.status(500).json({ error: 'Failed to generate daily report draft.' });
  }
});

// GET /api/tl-reports?date=YYYY-MM-DD&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&month=YYYY-MM&branch=...&teamLeaderId=...
router.get('/', async (req, res) => {
  try {
    const { date, startDate, endDate, month, branch, teamLeaderId } = req.query;
    const filter = {};
    if (startDate && endDate) {
      const s = toYMD(startDate);
      const e = toYMD(endDate);
      filter.date = { $gte: s <= e ? s : e, $lte: s <= e ? e : s };
    } else if (startDate) {
      filter.date = toYMD(startDate);
    } else if (date) {
      filter.date = toYMD(date);
    } else if (month && month !== 'all') {
      filter.date = { $regex: new RegExp(`^${String(month).slice(0, 7).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) };
    }
    if (branch && branch !== 'all') filter.branch = normalizeBranch(branch);
    if (teamLeaderId) filter.teamLeaderId = teamLeaderId;

    const reports = await TlDailyReportModel.find(filter)
      .sort({ date: -1, submittedAt: -1 })
      .lean();
    res.json(reports);
  } catch (err) {
    console.error('Error fetching TL daily reports:', err);
    res.status(500).json({ error: 'Failed to fetch TL daily reports.' });
  }
});

// POST /api/tl-reports
router.post('/', async (req, res) => {
  try {
    const {
      date,
      branch,
      teamLeaderId,
      teamLeaderName,
      totalApplied,
      totalClosers,
      members,
      interviewScheduleLabel,
      interviewSchedules,
      notes
    } = req.body;

    if (!teamLeaderName || !branch) {
      return res.status(400).json({ error: 'teamLeaderName and branch are required.' });
    }

    const targetDate = date || getTodayYMD();
    const normBranch = normalizeBranch(branch);
    const cleanMembers = Array.isArray(members)
      ? members
          .filter(m => m && String(m.name || '').trim())
          .map(m => ({
            hrId: m.hrId || '',
            name: String(m.name).trim(),
            appliedCount: m.status === 'Absent' ? 0 : Number(m.appliedCount || 0),
            status: m.status === 'Absent' ? 'Absent' : 'Present'
          }))
      : [];

    const computedApplied =
      totalApplied !== undefined
        ? Number(totalApplied)
        : cleanMembers.reduce((s, m) => s + (m.appliedCount || 0), 0);

    const cleanSchedules = Array.isArray(interviewSchedules)
      ? interviewSchedules
          .filter(s => s && String(s.name || '').trim())
          .map(s => ({
            name: String(s.name).trim(),
            count: Number(s.count || 0)
          }))
      : [];

    const existing = await TlDailyReportModel.findOne({
      teamLeaderId: teamLeaderId || teamLeaderName,
      date: targetDate
    });

    const nowIso = new Date().toISOString();
    let saved;
    if (existing) {
      existing.branch = normBranch;
      existing.teamLeaderName = teamLeaderName.trim();
      existing.totalApplied = computedApplied;
      existing.totalClosers = Number(totalClosers || 0);
      existing.members = cleanMembers;
      existing.interviewScheduleLabel = interviewScheduleLabel || 'Interview Scheduled';
      existing.interviewSchedules = cleanSchedules;
      existing.notes = notes || '';
      existing.updatedAt = nowIso;
      saved = await existing.save();
    } else {
      saved = await TlDailyReportModel.create({
        id: `tlr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        date: targetDate,
        branch: normBranch,
        teamLeaderId: teamLeaderId || teamLeaderName,
        teamLeaderName: teamLeaderName.trim(),
        totalApplied: computedApplied,
        totalClosers: Number(totalClosers || 0),
        members: cleanMembers,
        interviewScheduleLabel: interviewScheduleLabel || 'Interview Scheduled',
        interviewSchedules: cleanSchedules,
        notes: notes || '',
        submittedAt: nowIso,
        updatedAt: nowIso
      });
    }

    const absentCount = cleanMembers.filter(m => m.status === 'Absent').length;
    sendAdminPushNotification({
      title: `📋 ${normBranch} TL Daily Report`,
      body: `${teamLeaderName.trim()}: ${computedApplied} Applied, ${Number(totalClosers || 0)} Closers${absentCount ? `, ${absentCount} Absent` : ''} (${targetDate})`,
      data: {
        type: 'tl_daily_report',
        reportId: String(saved.id),
        branch: normBranch,
        date: targetDate
      }
    }).catch(err => console.error('FCM notify error for TL report:', err));

    res.status(201).json(saved.toObject ? saved.toObject() : saved);
  } catch (err) {
    console.error('Error saving TL daily report:', err);
    res.status(500).json({ error: 'Failed to save TL daily report.' });
  }
});

// DELETE /api/tl-reports/:id
router.delete('/:id', async (req, res) => {
  try {
    await TlDailyReportModel.deleteOne({ id: req.params.id });
    res.json({ message: 'Report deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete report.' });
  }
});

module.exports = router;
