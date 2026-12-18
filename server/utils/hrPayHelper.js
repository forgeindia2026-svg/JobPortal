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
 * Resolves the effective HR incentive for an application, falling back to the job's
 * Paid (>=1499 / isFicFlow) or Free rate whenever incentiveAmount is still at its
 * schema default (0) or mismatched on a Paid flow, while honoring Salary mode & manual confirms.
 */
function resolveHrIncentiveForApp(app, job, effectiveHr, computedPaymentAmount, fallbackOverride = null) {
  const payAmt = Number(
    computedPaymentAmount !== undefined && computedPaymentAmount !== null
      ? computedPaymentAmount
      : (app?.paymentAmount || app?.feeAmount || 0)
  ) || 0;
  const isPaidFlow = payAmt >= 1499 || Boolean(job?.isFicFlow);
  let fallback = isPaidFlow
    ? (Number(job?.hrIncentivePaid) || 0)
    : (job?.hrIncentiveFree !== undefined ? (Number(job.hrIncentiveFree) || 0) : (Number(job?.hrIncentiveAmount) || 0));

  if (fallbackOverride !== null && fallbackOverride !== undefined && Number(fallbackOverride) > 0) {
    fallback = Number(fallbackOverride);
  }

  let actual = Number(app?.incentiveAmount);
  if (isNaN(actual)) actual = 0;

  if (actual > 0 && !isPaidFlow) {
    if (actual === Number(job?.hrIncentivePaid) || actual > fallback) {
      actual = fallback;
    }
  }

  let baseIncentive = actual;
  if (!app?.incentiveConfirmed) {
    if (actual <= 0) {
      baseIncentive = fallback;
    } else if (isPaidFlow && fallback > actual && actual === (Number(job?.hrIncentiveFree) || 0)) {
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
  resolveHrIncentiveForApp,
};
