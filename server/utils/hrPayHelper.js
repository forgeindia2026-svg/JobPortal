/**
 * Helpers for HR pay compensation mode ('training' vs 'salary').
 * When an HR is switched to 'salary', closures on or after salaryModeChangedAt
 * do not earn closer incentives.
 */

function normalizeHrPayType(val) {
  return String(val || '').toLowerCase().trim() === 'salary' ? 'salary' : 'training';
}

const WALLET_APPROVER_ROLES = ['admin', 'branch_manager', 'team_leader', 'tl'];

function isWalletApprovalStatus(status) {
  const s = String(status || '').toLowerCase().trim();
  return (
    s === 'joined in manipal training' ||
    s === 'joined in cracket training' ||
    s === 'joined in cracked training' ||
    s === 'loan process finished'
  );
}

function isSelectedAppStatus(status) {
  const s = String(status || '').toLowerCase().trim();
  if (!s || s.includes('l1') || s.includes('l2') || s.includes('drop') || s.includes('reject') || s.includes('cancel') || s.includes('not interested')) {
    return false;
  }
  return ['selected', 'final selected', 'loan process finished'].includes(s) || s.includes('select');
}

function isClosedAppStatus(status) {
  const s = String(status || '').toLowerCase().trim();
  if (
    !s ||
    isSelectedAppStatus(s) ||
    s.includes('l1') ||
    s.includes('l2') ||
    s.includes('drop') ||
    s.includes('reject') ||
    s.includes('cancel') ||
    s.includes('not interested')
  ) {
    return false;
  }
  return (
    s === 'joined in manipal training' ||
    s === 'joined in cracket training' ||
    s === 'joined in cracked training'
  );
}

function isSalaryModeActiveForDate(hrUser, dateStr = null) {
  if (!hrUser || normalizeHrPayType(hrUser.hrPayType) !== 'salary') return false;
  const changedAt = hrUser.salaryModeChangedAt ? new Date(hrUser.salaryModeChangedAt).getTime() : 0;
  if (!changedAt || isNaN(changedAt)) return true;
  const checkTime = dateStr ? new Date(dateStr).getTime() : Date.now();
  if (!checkTime || isNaN(checkTime)) return true;
  return checkTime >= changedAt;
}

/**
 * Computes the current Job rate (Paid >=1499 / isFicFlow vs Free <1499) for an application.
 */
function resolveJobBaseIncentive(app, job, computedPaymentAmount = null) {
  const payAmt = Number(
    computedPaymentAmount !== undefined && computedPaymentAmount !== null
      ? computedPaymentAmount
      : (app?.paymentAmount || app?.feeAmount || 0)
  ) || 0;
  const isPaidFlow = payAmt >= 1499 || Boolean(job?.isFicFlow);
  const fallback = isPaidFlow
    ? (Number(job?.hrIncentivePaid) || 0)
    : (job?.hrIncentiveFree !== undefined ? (Number(job.hrIncentiveFree) || 0) : (Number(job?.hrIncentiveAmount) || 0));
  return { isPaidFlow, fallback };
}

/**
 * Resolves the effective HR incentive for an application, preserving locked/historical rates
 * applied before any job incentive edit while honoring Salary mode & manual confirms.
 */
function resolveHrIncentiveForApp(app, job, effectiveHr, computedPaymentAmount, fallbackOverride = null) {
  const { isPaidFlow, fallback: jobFallback } = resolveJobBaseIncentive(app, job, computedPaymentAmount);
  let fallback = jobFallback;

  if (fallbackOverride !== null && fallbackOverride !== undefined && Number(fallbackOverride) > 0) {
    fallback = Number(fallbackOverride);
  }

  let actual = Number(app?.incentiveAmount);
  if (isNaN(actual)) actual = 0;

  const isIncentiveLocked = Boolean(app?.incentiveLocked || app?.incentiveConfirmed);
  const jobChangedMs = job?.incentiveUpdatedAt ? new Date(job.incentiveUpdatedAt).getTime() : NaN;
  const appAppliedMs = app?.appliedAt ? new Date(app.appliedAt).getTime() : NaN;
  const isBeforeJobRateChange = Boolean(
    Number.isFinite(jobChangedMs) &&
    Number.isFinite(appAppliedMs) &&
    appAppliedMs < jobChangedMs
  );

  // Only fix legacy Paid-rate-on-Free-app mismatch on unlocked apps created at/after the latest job rate change
  if (actual > 0 && !isPaidFlow && !isIncentiveLocked && !isBeforeJobRateChange) {
    const jobPaidAmt = Number(job?.hrIncentivePaid) || 0;
    if (jobPaidAmt > 0 && actual === jobPaidAmt && jobPaidAmt > fallback) {
      actual = fallback;
    }
  }

  let baseIncentive = actual;
  if (!isIncentiveLocked) {
    if (actual <= 0) {
      baseIncentive = fallback;
    } else if (!isBeforeJobRateChange && isPaidFlow && fallback > actual && actual === (Number(job?.hrIncentiveFree) || 0)) {
      baseIncentive = fallback;
    }
  }

  const isAppClosed = isClosedAppStatus(app?.status);
  const appCheckDate = app?.closedAt || app?.joinedAt || app?.selectedAt || (isAppClosed ? app?.updatedAt : null) || null;
  const salaryBlocked = Boolean(
    effectiveHr &&
    ['hr', 'wfh_hr'].includes(effectiveHr.role) &&
    isSalaryModeActiveForDate(effectiveHr, isAppClosed ? appCheckDate : null)
  );
  return {
    resolvedHrIncentive: salaryBlocked ? 0 : baseIncentive,
    fallbackHrIncentive: fallback,
  };
}

module.exports = {
  WALLET_APPROVER_ROLES,
  normalizeHrPayType,
  isWalletApprovalStatus,
  isSelectedAppStatus,
  isClosedAppStatus,
  isSalaryModeActiveForDate,
  resolveJobBaseIncentive,
  resolveHrIncentiveForApp,
};
