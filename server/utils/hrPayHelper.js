/**
 * Helpers for HR pay compensation mode ('training' vs 'salary').
 * When an HR is switched to 'salary', closures on or after salaryModeChangedAt
 * do not earn closer incentives.
 */

function normalizeHrPayType(val) {
  return String(val || '').toLowerCase().trim() === 'salary' ? 'salary' : 'training';
}

function isClosedAppStatus(status) {
  const s = String(status || '').toLowerCase().trim();
  return (
    s.includes('select') ||
    s.includes('closed') ||
    s.includes('join') ||
    s.includes('hired') ||
    s.includes('convert') ||
    s.includes('enroll')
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

module.exports = {
  normalizeHrPayType,
  isClosedAppStatus,
  isSalaryModeActiveForDate,
};
