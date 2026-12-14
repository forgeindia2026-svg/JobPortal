const express = require('express');
const router = express.Router();
const {
  GlobalSettingsModel,
  JobModel,
  CompanyModel,
  UserModel,
  ApplicationModel,
} = require('../db');

function getCurrentIstMonth() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function normalizeMonth(monthStr) {
  const clean = String(monthStr || '').trim();
  if (/^\d{4}-\d{2}$/.test(clean)) return clean;
  return getCurrentIstMonth();
}

function getMonthIstRange(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  const startMs = new Date(`${y}-${mm}-01T00:00:00.000+05:30`).getTime();
  const endMs = new Date(`${y}-${mm}-${String(lastDay).padStart(2, '0')}T23:59:59.999+05:30`).getTime();
  return { startMs, endMs };
}

function isSelectedApp(status) {
  const s = String(status || '').toLowerCase().trim();
  if (['rejected', 'not interested', 'cancelled', 'payment pending', 'unpaid'].includes(s)) return false;
  if (s.includes('l1') || s.includes('l2')) return false;
  return (
    s.includes('select') ||
    s.includes('closed') ||
    s.includes('joined') ||
    s.includes('converted') ||
    s.includes('hired')
  );
}

function getAppAppliedMs(app) {
  const raw = app.appliedAt || app.createdAt;
  if (!raw) return 0;
  const t = new Date(raw).getTime();
  return isNaN(t) ? 0 : t;
}

function getAppClosedMs(app) {
  const raw = app.selectedAt || app.closedAt || app.mlmDistributedAt || app.statusUpdatedAt || app.appliedAt || app.createdAt;
  if (!raw) return 0;
  const t = new Date(raw).getTime();
  return isNaN(t) ? 0 : t;
}

function resolveCompanyName(job, companyMap) {
  const comp = job?.companyId ? companyMap.get(job.companyId) : null;
  return String(job?.companyName || comp?.name || 'Other Bank / Company').trim() || 'Other Bank / Company';
}

function appMatchesJob(app, job) {
  if (!app || !job) return false;
  if (app.jobId && String(app.jobId) === String(job.id)) return true;
  const appTitle = String(app.jobTitle || '').toLowerCase().trim();
  const jobTitle = String(job.title || '').toLowerCase().trim();
  return Boolean(appTitle && jobTitle && appTitle === jobTitle);
}

function getDefaultDeadlineLabel(monthStr) {
  const [y, m] = String(monthStr || '').split('-').map(Number);
  if (!y || !m) return '31 DEC';
  const lastDay = new Date(y, m, 0).getDate();
  const monShort = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return `${lastDay} ${monShort}`;
}

async function loadMonthlyDoc(month) {
  const key = `monthly-targets-${month}`;
  const doc = await GlobalSettingsModel.findOne({ type: key }).lean();
  const data = doc?.data && typeof doc.data === 'object' ? doc.data : {};
  return {
    key,
    data: {
      month,
      title: data.title || 'THIS MONTH TARGET',
      subtitle: data.subtitle || "Let's Hit Our Goal Together!",
      posterDeadline: data.posterDeadline || getDefaultDeadlineLabel(month),
      posterRewardTitle: data.posterRewardTitle || 'Goa Trip!',
      posterRewardSubtitle: data.posterRewardSubtitle || 'for Our Winning Team',
      posterFooterText: data.posterFooterText || "Let's Rock This Month!",
      minTargetClosers: data.minTargetClosers !== undefined && Number(data.minTargetClosers) > 0 ? Number(data.minTargetClosers) : 24,
      jobTargets: data.jobTargets && typeof data.jobTargets === 'object' ? data.jobTargets : {},
      hrTargets: data.hrTargets && typeof data.hrTargets === 'object' ? data.hrTargets : {},
      updatedAt: data.updatedAt || '',
    },
  };
}

async function saveMonthlyDoc(month, updater) {
  const { key, data } = await loadMonthlyDoc(month);
  const next = updater(data);
  next.month = month;
  next.updatedAt = new Date().toISOString();
  await GlobalSettingsModel.findOneAndUpdate(
    { type: key },
    { $set: { data: next } },
    { upsert: true }
  );
  return next;
}

// GET /api/monthly-targets?month=YYYY-MM&hrId=...
router.get('/', async (req, res) => {
  try {
    const month = normalizeMonth(req.query.month);
    const hrIdQuery = String(req.query.hrId || '').trim();
    const { startMs, endMs } = getMonthIstRange(month);

    const [{ data: config }, allJobs, allCompanies, hrUsers, allApps] = await Promise.all([
      loadMonthlyDoc(month),
      JobModel.find({}).lean(),
      CompanyModel.find({}).lean(),
      UserModel.find({ role: { $in: ['hr', 'wfh_hr'] } })
        .select('id name email mobile role branch processType referralCode profilePhoto isActive')
        .lean(),
      ApplicationModel.find({})
        .select('id jobId jobTitle companyId companyName status referredBy appliedAt createdAt selectedAt closedAt mlmDistributedAt statusUpdatedAt')
        .lean(),
    ]);

    const companyMap = new Map((allCompanies || []).map((c) => [c.id, c]));

    // Active HR user if hrId passed
    let currentHr = null;
    if (hrIdQuery) {
      currentHr = (hrUsers || []).find(
        (u) => String(u.id) === hrIdQuery || String(u.referralCode || '').toLowerCase() === hrIdQuery.toLowerCase()
      ) || null;
    }
    const currentHrRef = String(currentHr?.referralCode || '').toLowerCase().trim();
    const currentHrConfig = (currentHr && config.hrTargets[currentHr.id]) || {};
    const currentHrOverrides = currentHrConfig.jobOverrides || {};
    const currentHrVisOverrides = currentHrConfig.jobVisibilityOverrides || {};

    // Filter applications in target month
    const monthAppliedApps = [];
    const monthClosedApps = [];
    (allApps || []).forEach((app) => {
      const s = String(app.status || '').toLowerCase().trim();
      if (s === 'payment pending') return;
      const appMs = getAppAppliedMs(app);
      if (appMs >= startMs && appMs <= endMs) {
        monthAppliedApps.push(app);
      }
      if (isSelectedApp(app.status)) {
        const closedMs = getAppClosedMs(app);
        if (closedMs >= startMs && closedMs <= endMs) {
          monthClosedApps.push(app);
        }
      }
    });

    // Sort jobs consistently by order then createdAt
    const sortedJobs = [...(allJobs || [])].sort((a, b) => {
      if (a.order !== undefined && b.order !== undefined && Number(a.order) !== Number(b.order)) {
        return Number(a.order) - Number(b.order);
      }
      return String(a.title || '').localeCompare(String(b.title || ''));
    });

    // Build per-job rows (all 24 job openings)
    const jobsList = sortedJobs.map((job) => {
      const bankName = resolveCompanyName(job, companyMap);
      const saved = config.jobTargets[job.id] || {};
      const targetCount = Number(saved.targetCount || 0);
      const myOverride = currentHrOverrides[job.id];
      const myTargetCount = myOverride !== undefined && myOverride !== null && myOverride !== ''
        ? Number(myOverride)
        : targetCount;

      let teamAppliedCount = 0;
      let myAppliedCount = 0;
      monthAppliedApps.forEach((app) => {
        if (appMatchesJob(app, job)) {
          teamAppliedCount += 1;
          if (currentHrRef && String(app.referredBy || '').toLowerCase().trim() === currentHrRef) {
            myAppliedCount += 1;
          }
        }
      });

      let teamClosedCount = 0;
      let myClosedCount = 0;
      monthClosedApps.forEach((app) => {
        if (appMatchesJob(app, job)) {
          teamClosedCount += 1;
          if (currentHrRef && String(app.referredBy || '').toLowerCase().trim() === currentHrRef) {
            myClosedCount += 1;
          }
        }
      });

      const comp = job.companyId ? companyMap.get(job.companyId) : null;
      const showInPoster = saved.showInPoster !== false;
      const myShowInPoster = currentHrVisOverrides[job.id] !== undefined
        ? Boolean(currentHrVisOverrides[job.id])
        : showInPoster;
      const displayLabel = String(saved.displayLabel || '').trim();
      return {
        jobId: job.id,
        jobTitle: job.title || 'Untitled Job',
        displayLabel: displayLabel || `${bankName} (${job.title || 'Role'})`,
        showInPoster,
        myShowInPoster,
        companyId: job.companyId || '',
        bankName,
        companyLogo: comp?.logo || '',
        status: job.status || 'Active',
        location: job.location || '',
        salary: job.salary || '',
        jobType: job.jobType || '',
        targetCount,
        myTargetCount,
        rewardText: String(saved.rewardText || ''),
        note: String(saved.note || ''),
        teamAppliedCount,
        teamClosedCount,
        myAppliedCount,
        myClosedCount,
        teamProgressPct: targetCount > 0 ? Math.min(100, Math.round((teamClosedCount / targetCount) * 100)) : 0,
        myProgressPct: myTargetCount > 0 ? Math.min(100, Math.round((myClosedCount / myTargetCount) * 100)) : 0,
      };
    });

    // Group jobs by Bank / Company
    const bankGroupsMap = new Map();
    jobsList.forEach((j) => {
      if (!bankGroupsMap.has(j.bankName)) {
        bankGroupsMap.set(j.bankName, {
          bankName: j.bankName,
          companyLogo: j.companyLogo || '',
          totalJobs: 0,
          totalTarget: 0,
          myTotalTarget: 0,
          totalApplied: 0,
          totalClosed: 0,
          myApplied: 0,
          myClosed: 0,
          jobs: [],
        });
      }
      const grp = bankGroupsMap.get(j.bankName);
      grp.totalJobs += 1;
      grp.totalTarget += j.targetCount;
      grp.myTotalTarget += j.myTargetCount;
      grp.totalApplied += j.teamAppliedCount;
      grp.totalClosed += j.teamClosedCount;
      grp.myApplied += j.myAppliedCount;
      grp.myClosed += j.myClosedCount;
      grp.jobs.push(j);
    });
    const banks = Array.from(bankGroupsMap.values());

    // Build per-HR monthly targets & live progress
    const hrs = (hrUsers || [])
      .filter((u) => u.isActive !== false)
      .map((u) => {
        const ref = String(u.referralCode || '').toLowerCase().trim();
        const savedHr = config.hrTargets[u.id] || {};
        const appliedThisMonth = ref
          ? monthAppliedApps.filter((a) => String(a.referredBy || '').toLowerCase().trim() === ref).length
          : 0;
        const closedThisMonth = ref
          ? monthClosedApps.filter((a) => String(a.referredBy || '').toLowerCase().trim() === ref).length
          : 0;
        const minClosers = Number(config.minTargetClosers || 24);
        const overallTarget = Math.max(minClosers, Number(savedHr.overallTarget || 0));
        const candidateTarget = Number(savedHr.candidateTarget || 0);
        const jobOverrides = savedHr.jobOverrides && typeof savedHr.jobOverrides === 'object' ? savedHr.jobOverrides : {};
        return {
          hrId: u.id,
          name: u.name || 'HR Executive',
          role: u.role || 'hr',
          branch: u.branch || (u.role === 'wfh_hr' ? 'Work From Home' : ''),
          processType: u.processType || 'regular',
          referralCode: u.referralCode || '',
          profilePhoto: u.profilePhoto || '',
          overallTarget,
          candidateTarget,
          note: String(savedHr.note || ''),
          jobOverrides,
          appliedThisMonth,
          closedThisMonth,
          progressPct: overallTarget > 0 ? Math.min(100, Math.round((closedThisMonth / overallTarget) * 100)) : 0,
          candidateProgressPct: candidateTarget > 0 ? Math.min(100, Math.round((appliedThisMonth / candidateTarget) * 100)) : 0,
        };
      })
      .sort((a, b) => b.closedThisMonth - a.closedThisMonth || b.appliedThisMonth - a.appliedThisMonth || a.name.localeCompare(b.name));

    const myTarget = currentHr
      ? hrs.find((h) => String(h.hrId) === String(currentHr.id)) || null
      : null;

    const posterRows = jobsList.filter((j) => j.showInPoster !== false);
    const totalPosterTarget = posterRows.reduce((sum, j) => sum + Number(j.targetCount || 0), 0);
    const myPosterRows = jobsList.filter((j) => j.myShowInPoster !== false);
    const totalMyPosterTarget = myPosterRows.reduce((sum, j) => sum + Number(j.myTargetCount || 0), 0);
    const selectedHrHasCustomPoster = Boolean(
      currentHr &&
        (Object.keys(currentHrOverrides).length > 0 || Object.keys(currentHrVisOverrides).length > 0)
    );

    res.json({
      month,
      title: config.title,
      subtitle: config.subtitle,
      posterDeadline: config.posterDeadline,
      posterRewardTitle: config.posterRewardTitle,
      posterRewardSubtitle: config.posterRewardSubtitle,
      posterFooterText: config.posterFooterText,
      minTargetClosers: Number(config.minTargetClosers || 24),
      updatedAt: config.updatedAt,
      totalJobsCount: jobsList.length,
      totalConfiguredJobTargets: jobsList.reduce((sum, j) => sum + j.targetCount, 0),
      totalPosterTarget,
      totalMyPosterTarget,
      selectedHrHasCustomPoster,
      totalMonthApplied: monthAppliedApps.length,
      totalMonthClosed: monthClosedApps.length,
      banks,
      jobs: jobsList,
      posterRows,
      myPosterRows,
      hrs,
      myTarget,
    });
  } catch (err) {
    console.error('Error loading monthly targets:', err);
    res.status(500).json({ error: 'Failed to load monthly targets.' });
  }
});

// PUT /api/monthly-targets/jobs
router.put('/jobs', async (req, res) => {
  try {
    const month = normalizeMonth(req.body?.month);
    const updates = Array.isArray(req.body?.updates) ? req.body.updates : [];
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No job target updates provided.' });
    }

    const updated = await saveMonthlyDoc(month, (data) => {
      const nextJobTargets = { ...(data.jobTargets || {}) };
      updates.forEach((item) => {
        if (!item?.jobId) return;
        const prev = nextJobTargets[String(item.jobId)] || {};
        nextJobTargets[String(item.jobId)] = {
          targetCount: Math.max(0, Number(item.targetCount ?? prev.targetCount ?? 0)),
          displayLabel: item.displayLabel !== undefined ? String(item.displayLabel || '').trim() : (prev.displayLabel || ''),
          showInPoster: item.showInPoster !== undefined ? Boolean(item.showInPoster) : (prev.showInPoster !== false),
          rewardText: item.rewardText !== undefined ? String(item.rewardText || '').trim() : (prev.rewardText || ''),
          note: item.note !== undefined ? String(item.note || '').trim() : (prev.note || ''),
        };
      });
      return { ...data, jobTargets: nextJobTargets };
    });

    res.json({ success: true, month, updatedAt: updated.updatedAt });
  } catch (err) {
    console.error('Error saving monthly job targets:', err);
    res.status(500).json({ error: 'Failed to save job targets.' });
  }
});

// PUT /api/monthly-targets/hrs
router.put('/hrs', async (req, res) => {
  try {
    const month = normalizeMonth(req.body?.month);
    const updates = Array.isArray(req.body?.updates) ? req.body.updates : [];
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No HR target updates provided.' });
    }

    const updated = await saveMonthlyDoc(month, (data) => {
      const nextHrTargets = { ...(data.hrTargets || {}) };
      updates.forEach((item) => {
        if (!item?.hrId) return;
        const prev = nextHrTargets[String(item.hrId)] || {};
        nextHrTargets[String(item.hrId)] = {
          overallTarget: Math.max(0, Number(item.overallTarget ?? prev.overallTarget ?? 0)),
          candidateTarget: Math.max(0, Number(item.candidateTarget ?? prev.candidateTarget ?? 0)),
          note: item.note !== undefined ? String(item.note || '').trim() : (prev.note || ''),
          jobOverrides: item.jobOverrides && typeof item.jobOverrides === 'object'
            ? item.jobOverrides
            : (prev.jobOverrides || {}),
          jobVisibilityOverrides: item.jobVisibilityOverrides && typeof item.jobVisibilityOverrides === 'object'
            ? item.jobVisibilityOverrides
            : (prev.jobVisibilityOverrides || {}),
        };
      });
      return { ...data, hrTargets: nextHrTargets };
    });

    res.json({ success: true, month, updatedAt: updated.updatedAt });
  } catch (err) {
    console.error('Error saving monthly HR targets:', err);
    res.status(500).json({ error: 'Failed to save HR targets.' });
  }
});

// PUT /api/monthly-targets/meta
router.put('/meta', async (req, res) => {
  try {
    const month = normalizeMonth(req.body?.month);
    const {
      title,
      subtitle,
      posterDeadline,
      posterRewardTitle,
      posterRewardSubtitle,
      posterFooterText,
      minTargetClosers,
    } = req.body || {};
    const updated = await saveMonthlyDoc(month, (data) => ({
      ...data,
      title: title !== undefined ? String(title).trim() : data.title,
      subtitle: subtitle !== undefined ? String(subtitle).trim() : data.subtitle,
      posterDeadline: posterDeadline !== undefined ? String(posterDeadline).trim() : data.posterDeadline,
      posterRewardTitle: posterRewardTitle !== undefined ? String(posterRewardTitle).trim() : data.posterRewardTitle,
      posterRewardSubtitle: posterRewardSubtitle !== undefined ? String(posterRewardSubtitle).trim() : data.posterRewardSubtitle,
      posterFooterText: posterFooterText !== undefined ? String(posterFooterText).trim() : data.posterFooterText,
      minTargetClosers: minTargetClosers !== undefined && Number(minTargetClosers) > 0 ? Number(minTargetClosers) : (data.minTargetClosers || 24),
    }));
    res.json({ success: true, month, updatedAt: updated.updatedAt });
  } catch (err) {
    console.error('Error saving monthly meta:', err);
    res.status(500).json({ error: 'Failed to update target metadata.' });
  }
});

module.exports = router;
