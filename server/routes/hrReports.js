const express = require('express');
const router = express.Router();
const { HrDailyReportModel, UserModel, ApplicationModel, InterviewModel } = require('../db');
const { sendAdminPushNotification } = require('../services/fcmService');

const CLOSED_STATUSES = ['selected', 'closed', 'joined', 'joined manipal', 'converted', 'hired', 'final selected'];

const REPORT_METRIC_KEYS = [
  'leadsAssigned',
  'callsDone',
  'linkShared',
  'appliedCount',
  'notResponseCount',
  'rejectedCount',
  'todayCloserCount',
  'todayDocCloserCount',
  'interviewSchedulesCount',
];

function getTodayYMD() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function toYMD(val) {
  if (!val) return '';
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dt = new Date(str);
  if (isNaN(dt.getTime())) {
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
    return '';
  }
  const ist = new Date(dt.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function toNonNegInt(val) {
  const n = Math.floor(Number(val) || 0);
  return n < 0 ? 0 : n;
}

function normalizeBranch(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return 'Unassigned';
  if (/(bengaluru|bangalore)/i.test(s)) return 'Bengaluru';
  if (/krishnagiri/i.test(s)) return 'Krishnagiri';
  if (/tirupattur|tirupathur/i.test(s)) return 'Tirupattur';
  if (/wfh|work\s*from\s*home/i.test(s)) return 'Work From Home';
  return s;
}

function computeTotalsAndSummary(reports = []) {
  const totals = { reportCount: reports.length };
  REPORT_METRIC_KEYS.forEach((k) => {
    totals[k] = 0;
  });

  const byHr = {};
  reports.forEach((r) => {
    const key = r.hrId || r.hrName || 'unknown';
    if (!byHr[key]) {
      byHr[key] = {
        hrId: r.hrId || key,
        hrName: r.hrName || 'HR',
        referralCode: r.referralCode || '',
        branch: r.branch || 'Unassigned',
        teamLeaderName: r.teamLeaderName || '',
        daysSubmitted: 0,
      };
      REPORT_METRIC_KEYS.forEach((k) => {
        byHr[key][k] = 0;
      });
    }
    byHr[key].daysSubmitted += 1;
    if (!byHr[key].referralCode && r.referralCode) byHr[key].referralCode = r.referralCode;
    if (!byHr[key].teamLeaderName && r.teamLeaderName) byHr[key].teamLeaderName = r.teamLeaderName;

    REPORT_METRIC_KEYS.forEach((k) => {
      const val = toNonNegInt(r[k]);
      totals[k] += val;
      byHr[key][k] += val;
    });
  });

  const hrSummary = Object.values(byHr).sort(
    (a, b) => b.todayCloserCount - a.todayCloserCount || b.appliedCount - a.appliedCount || b.callsDone - a.callsDone
  );

  return { totals, hrSummary };
}

// GET /api/hr-reports/auto-draft?hrId=...&date=YYYY-MM-DD
router.get('/auto-draft', async (req, res) => {
  try {
    const { hrId, date } = req.query;
    if (!hrId) {
      return res.status(400).json({ error: 'hrId is required.' });
    }
    const targetDate = toYMD(date) || getTodayYMD();

    const hrUser = await UserModel.findOne({
      $or: [{ id: String(hrId) }, { referralCode: String(hrId) }],
    }).lean();

    const resolvedHrId = hrUser?.id || String(hrId);
    const existingReport = await HrDailyReportModel.findOne({
      hrId: resolvedHrId,
      date: targetDate,
    }).lean();

    // Collect referral codes owned by this HR (HR code + child partner/agent codes)
    const agents = await UserModel.find({ role: 'agent', parentHrId: resolvedHrId }).lean();
    const myCodes = new Set();
    if (hrUser?.referralCode) myCodes.add(String(hrUser.referralCode).toLowerCase().trim());
    agents.forEach((ag) => {
      if (ag.referralCode) myCodes.add(String(ag.referralCode).toLowerCase().trim());
    });

    const [apps, interviews] = await Promise.all([
      ApplicationModel.find({}).lean(),
      InterviewModel.find({}).lean(),
    ]);

    const myAppIds = new Set();
    let appliedCount = 0;
    let todayCloserCount = 0;
    let rejectedCount = 0;

    apps.forEach((app) => {
      const refCode = String(app.referredBy || app.referralCode || '').toLowerCase().trim();
      const belongsToHr =
        String(app.hrId || '') === resolvedHrId || (refCode && myCodes.has(refCode));
      if (!belongsToHr) return;

      myAppIds.add(app.id);

      const stLower = String(app.status || '').toLowerCase().trim();
      if (stLower === 'payment pending' || stLower === 'unpaid' || stLower === 'enquiry' || app.isEnquiry) {
        return;
      }

      const appDate = toYMD(app.appliedAt || app.createdAt);
      if (appDate === targetDate) {
        appliedCount += 1;
      }

      if (CLOSED_STATUSES.includes(stLower)) {
        const closedDate = toYMD(app.closedAt || app.selectedAt || app.updatedAt || app.appliedAt);
        if (closedDate === targetDate) {
          todayCloserCount += 1;
        }
      }

      if (stLower.includes('reject') || stLower.includes('not interest')) {
        const rejDate = toYMD(app.statusUpdatedAt || app.updatedAt || app.appliedAt);
        if (rejDate === targetDate) {
          rejectedCount += 1;
        }
      }
    });

    let interviewSchedulesCount = 0;
    interviews.forEach((iv) => {
      const ivBelongsToHr =
        String(iv.hrId || '') === resolvedHrId || (iv.applicationId && myAppIds.has(iv.applicationId));
      if (!ivBelongsToHr) return;
      const schedYmd = toYMD(iv.scheduledDate || iv.date);
      const createdYmd = toYMD(iv.createdAt);
      if (createdYmd === targetDate || schedYmd === targetDate) {
        interviewSchedulesCount += 1;
      }
    });

    res.json({
      existingReport: existingReport || null,
      draft: {
        date: targetDate,
        month: targetDate.slice(0, 7),
        hrId: resolvedHrId,
        hrName: hrUser?.name || '',
        referralCode: hrUser?.referralCode || '',
        branch: normalizeBranch(hrUser?.branch),
        leadsAssigned: 0,
        callsDone: 0,
        linkShared: 0,
        appliedCount,
        notResponseCount: 0,
        rejectedCount,
        todayCloserCount,
        todayDocCloserCount: 0,
        interviewSchedulesCount,
        notes: '',
      },
    });
  } catch (err) {
    console.error('Error building HR daily report draft:', err);
    res.status(500).json({ error: 'Failed to load HR daily report auto-draft.' });
  }
});

// GET /api/hr-reports?date=YYYY-MM-DD&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&month=YYYY-MM&branch=...&hrId=...&teamLeaderId=...
router.get('/', async (req, res) => {
  try {
    const { date, startDate, endDate, month, branch, hrId, teamLeaderId } = req.query;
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
      filter.month = String(month).slice(0, 7);
    }
    if (hrId && hrId !== 'all') filter.hrId = String(hrId);
    if (teamLeaderId && teamLeaderId !== 'all') filter.teamLeaderId = String(teamLeaderId);
    if (branch && branch !== 'all') {
      const norm = normalizeBranch(branch);
      if (norm === 'Bengaluru') {
        filter.branch = { $regex: /(bengaluru|bangalore)/i };
      } else {
        filter.branch = { $regex: new RegExp(norm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
      }
    }

    const reports = await HrDailyReportModel.find(filter).sort({ date: -1, submittedAt: -1 }).lean();
    const { totals, hrSummary } = computeTotalsAndSummary(reports);
    res.json({ reports, totals, hrSummary });
  } catch (err) {
    console.error('Error fetching HR daily reports:', err);
    res.status(500).json({ error: 'Failed to fetch HR daily reports.' });
  }
});

// POST /api/hr-reports (Submit or Update an HR's daily report for a date)
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    const hrId = String(body.hrId || '').trim();
    const date = toYMD(body.date) || getTodayYMD();

    if (!hrId) {
      return res.status(400).json({ error: 'hrId is required.' });
    }

    const hrUser = await UserModel.findOne({ id: hrId }).lean();
    let tlName = body.teamLeaderName || '';
    const tlId = body.teamLeaderId || hrUser?.teamLeaderId || '';
    if (tlId && !tlName) {
      const tlDoc = await UserModel.findOne({ id: tlId }).lean();
      if (tlDoc?.name) tlName = tlDoc.name;
    }

    const hrName = body.hrName || hrUser?.name || 'HR';
    const branch = normalizeBranch(body.branch || hrUser?.branch || '');
    const month = date.slice(0, 7);

    const metricFields = {};
    REPORT_METRIC_KEYS.forEach((k) => {
      metricFields[k] = toNonNegInt(body[k]);
    });

    const payload = {
      date,
      month,
      hrId,
      hrName,
      referralCode: body.referralCode || hrUser?.referralCode || '',
      branch,
      teamLeaderId: tlId,
      teamLeaderName: tlName,
      ...metricFields,
      notes: String(body.notes || '').trim(),
      updatedAt: new Date().toISOString(),
    };

    const existing = await HrDailyReportModel.findOne({ hrId, date });
    let saved;
    if (existing) {
      Object.assign(existing, payload);
      await existing.save();
      saved = existing.toObject();
    } else {
      saved = (
        await HrDailyReportModel.create({
          id: `hrrep_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          ...payload,
          submittedAt: new Date().toISOString(),
        })
      ).toObject();
    }

    sendAdminPushNotification({
      title: `📋 ${hrName} HR Daily Report`,
      body: `Leads: ${saved.leadsAssigned} | Calls: ${saved.callsDone} | Applied: ${saved.appliedCount} | Closer: ${saved.todayCloserCount} | Doc Submitted: ${saved.todayDocCloserCount}`,
      data: {
        type: 'hr_daily_report',
        reportId: String(saved.id),
        hrId: String(saved.hrId),
        branch,
        date,
      },
    }).catch((err) => console.error('FCM notify error for HR report:', err));

    res.status(existing ? 200 : 201).json({
      message: existing ? 'HR Daily Report updated.' : 'HR Daily Report submitted.',
      report: saved,
    });
  } catch (err) {
    console.error('Error saving HR daily report:', err);
    res.status(500).json({ error: 'Failed to save HR daily report.' });
  }
});

// DELETE /api/hr-reports/:id
router.delete('/:id', async (req, res) => {
  try {
    await HrDailyReportModel.deleteOne({ id: req.params.id });
    res.json({ message: 'HR Daily Report deleted.' });
  } catch (err) {
    console.error('Error deleting HR daily report:', err);
    res.status(500).json({ error: 'Failed to delete HR daily report.' });
  }
});

module.exports = router;
