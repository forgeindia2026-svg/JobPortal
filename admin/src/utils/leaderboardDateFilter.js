// Utility for dynamic date filtering across Web & Mobile Leaderboards

export const CANONICAL_CLOSED_STATUSES = [
  'selected',
  'closed',
  'joined',
  'joined manipal',
  'converted',
  'hired',
  'enrollment'
];

export function isApplicationClosed(app) {
  if (!app) return false;
  const s = String(app.status || '').toLowerCase().trim();
  if (['payment pending', 'unpaid', 'rejected', 'not interested', 'cancelled', 'dropped'].includes(s)) {
    return false;
  }
  if (s.includes('l1') || s.includes('l2')) return false;
  return (
    CANONICAL_CLOSED_STATUSES.includes(s) ||
    s.includes('select') ||
    s.includes('closed') ||
    s.includes('joined') ||
    s.includes('hired') ||
    s.includes('convert') ||
    s.includes('enroll')
  );
}

/**
 * Compute Branch Leaderboard Stats (Sourced & Closed) grouped by Branch
 */
export function computeBranchLeaderboardStats(hrs = [], applications = [], branchManagers = []) {
  const validApps = (applications || []).filter(a => {
    const s = String(a.status || '').toLowerCase().trim();
    return s !== 'payment pending' && s !== 'unpaid';
  });

  const hrBranchMap = {};
  (hrs || []).forEach(h => {
    const code = String(h.referralCode || '').toLowerCase().trim();
    const branch = String(h.branch || h.teamLeaderBranch || '').trim();
    if (code && branch) {
      hrBranchMap[code] = branch;
    }
  });

  const branchMap = {};
  const knownBranches = new Set([
    'Krishnagiri',
    'Bengaluru',
    ...((branchManagers || []).map(bm => bm.branch).filter(Boolean)),
    ...((hrs || []).map(h => h.branch).filter(Boolean))
  ]);

  knownBranches.forEach(b => {
    const cleanB = String(b).trim();
    if (cleanB && cleanB.toLowerCase() !== 'all' && cleanB.toLowerCase() !== 'other' && cleanB.toLowerCase() !== 'unknown') {
      const canonical = cleanB.charAt(0).toUpperCase() + cleanB.slice(1);
      if (!branchMap[canonical]) {
        branchMap[canonical] = {
          branch: canonical,
          totalSourced: 0,
          totalClosed: 0,
          hrCount: 0,
          applications: []
        };
      }
    }
  });

  (hrs || []).forEach(h => {
    const b = String(h.branch || h.teamLeaderBranch || '').trim();
    if (b) {
      let canonical = b.charAt(0).toUpperCase() + b.slice(1);
      if (canonical.toLowerCase() === 'other' || canonical.toLowerCase() === 'unknown') {
        canonical = 'Krishnagiri';
      }
      if (branchMap[canonical]) {
        branchMap[canonical].hrCount += 1;
      }
    }
  });

  validApps.forEach(app => {
    const ref = String(app.referredBy || '').toLowerCase().trim();
    const candidateLoc = String(app.candidateLocation || app.candidateDetails?.location || '').trim();
    let branchName = hrBranchMap[ref];

    if (!branchName && candidateLoc) {
      const locLower = candidateLoc.toLowerCase();
      if (locLower.includes('bengaluru') || locLower.includes('bangalore')) {
        branchName = 'Bengaluru';
      } else if (locLower.includes('krishna')) {
        branchName = 'Krishnagiri';
      }
    }

    // All partners, agents, direct applications, or unassigned leads belong to Krishnagiri (HQ)
    if (!branchName || branchName.toLowerCase() === 'other' || branchName.toLowerCase() === 'unknown') {
      branchName = 'Krishnagiri';
    }

    const canonical = branchName.charAt(0).toUpperCase() + branchName.slice(1);
    if (!branchMap[canonical]) {
      branchMap[canonical] = {
        branch: canonical,
        totalSourced: 0,
        totalClosed: 0,
        hrCount: 0,
        applications: []
      };
    }

    branchMap[canonical].totalSourced += 1;
    branchMap[canonical].applications.push(app);
    if (isApplicationClosed(app)) {
      branchMap[canonical].totalClosed += 1;
    }
  });

  return Object.values(branchMap)
    .filter(b => b.branch.toLowerCase() !== 'other' && b.branch.toLowerCase() !== 'unknown')
    .sort((a, b) => b.totalSourced - a.totalSourced);
}

export const LEADERBOARD_DATE_FILTERS = [
  { id: 'today', label: 'Today', icon: '📅' },
  { id: 'yesterday', label: 'Yesterday', icon: '📅' },
  { id: 'last_7_days', label: 'Last 7 Days', icon: '⚡' },
  { id: 'this_month', label: 'This Month', icon: '🗓️' },
  { id: 'last_month', label: 'Last Month', icon: '📆' },
  { id: 'month_wise', label: 'Month-wise', icon: '📊' },
  { id: 'overall', label: 'Overall', icon: '🌐' }
];

/**
 * Extract a valid JavaScript Date from an application object
 */
export function getApplicationDate(app) {
  if (!app) return null;
  const raw = app.appliedAt || app.createdAt || app.date || app.updatedAt;
  if (!raw) return null;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Filter an array of applications by the selected date range
 * @param {Array} applications - Raw or valid applications
 * @param {string} filterId - 'today' | 'yesterday' | 'last_7_days' | 'this_month' | 'last_month' | 'month_wise' | 'overall'
 * @param {string} selectedMonthYear - 'YYYY-MM' format for 'month_wise' (e.g. '2026-11')
 */
export function filterApplicationsByDate(applications = [], filterId = 'overall', selectedMonthYear = '') {
  if (!Array.isArray(applications) || applications.length === 0) return [];
  if (!filterId || filterId === 'overall') return applications;

  const now = new Date();

  // Start & end of today (Local Time)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  // Start & end of yesterday
  const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
  const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);

  // Last 7 days (7 days ago midnight to end of today)
  const startOf7Days = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);

  // This month
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const endOfThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  // Last month
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  return applications.filter(app => {
    const appDate = getApplicationDate(app);
    if (!appDate) return filterId === 'overall';

    switch (filterId) {
      case 'today':
        return appDate >= startOfToday && appDate <= endOfToday;

      case 'yesterday':
        return appDate >= startOfYesterday && appDate <= endOfYesterday;

      case 'last_7_days':
        return appDate >= startOf7Days && appDate <= endOfToday;

      case 'this_month':
        return appDate >= startOfThisMonth && appDate <= endOfThisMonth;

      case 'last_month':
        return appDate >= startOfLastMonth && appDate <= endOfLastMonth;

      case 'month_wise': {
        if (!selectedMonthYear) return true;
        const [targetYear, targetMonth] = selectedMonthYear.split('-').map(Number);
        if (!targetYear || !targetMonth) return true;
        return appDate.getFullYear() === targetYear && (appDate.getMonth() + 1) === targetMonth;
      }

      default:
        return true;
    }
  });
}

/**
 * Generate a list of recent months for the 'month_wise' dropdown
 * Returns [{ value: '2026-11', label: 'November 2026' }, ...]
 */
export function getRecentMonthOptions(count = 12) {
  const options = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const label = d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    options.push({ value: `${year}-${month}`, label });
  }
  return options;
}

/**
 * Get human-readable subtext describing the active date range
 */
export function getActiveDateRangeSubtext(filterId = 'overall', selectedMonthYear = '') {
  switch (filterId) {
    case 'today':
      return 'Showing Today';
    case 'yesterday':
      return 'Showing Yesterday';
    case 'last_7_days':
      return 'Showing Past 7 Days';
    case 'this_month':
      return 'Showing This Month';
    case 'last_month':
      return 'Showing Last Month';
    case 'month_wise': {
      if (!selectedMonthYear) return 'Showing Selected Month';
      const [y, m] = selectedMonthYear.split('-').map(Number);
      const d = new Date(y, m - 1, 1);
      return `Showing ${d.toLocaleString('en-US', { month: 'long', year: 'numeric' })}`;
    }
    default:
      return 'Overall (All-Time)';
  }
}
