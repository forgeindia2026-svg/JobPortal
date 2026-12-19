const mongoose = require('mongoose');
const {
  AttendanceModel,
  UserModel,
  HrDailyReportModel,
  ItDailyReportModel
} = require('../db');
const { sendAdminPushNotification } = require('./fcmService');

// Only apply 9:00 PM auto-logout & next-day lock on records from this launch date onward
const AUTO_LOGOUT_EFFECTIVE_DATE = '2026-12-19';
const AUTO_LOGOUT_IST_HOUR = 21; // 9:00 PM IST

let schedulerTimer = null;
let sweepRunning = false;

function getIstNowInfo(dateInput = Date.now()) {
  const ms = typeof dateInput === 'number' ? dateInput : new Date(dateInput).getTime();
  const safeMs = isNaN(ms) ? Date.now() : ms;
  const ist = new Date(safeMs + 330 * 60 * 1000);
  const year = ist.getUTCFullYear();
  const month = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const day = String(ist.getUTCDate()).padStart(2, '0');
  const hour = ist.getUTCHours();
  const minute = ist.getUTCMinutes();
  return {
    date: `${year}-${month}-${day}`,
    month: `${year}-${month}`,
    hour,
    minute,
    minutesSinceMidnight: hour * 60 + minute
  };
}

function formatStaffRoleLabel(role) {
  if (role === 'it_team') return 'IT Team';
  if (role === 'wfh_hr') return 'WFH HR';
  if (role === 'team_leader') return 'Team Leader';
  if (role === 'branch_manager') return 'Branch Manager';
  if (role === 'hr_manager') return 'HR Manager';
  if (role === 'branch_operation_manager') return 'Branch Operation Manager';
  if (role === 'branch_admin') return 'Branch Admin';
  if (role === 'security') return 'Security';
  return 'HR';
}

async function resolveStaffUser(hrId) {
  if (!hrId) return null;
  const clean = String(hrId).trim();
  const conds = [{ id: clean }, { referralCode: clean }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    conds.push({ _id: new mongoose.Types.ObjectId(clean) });
  }
  return UserModel.findOne({ $or: conds }).lean();
}

async function checkDailyReportSubmissionStatus(staffUser, rawHrId, idCandidates, targetDate) {
  const role = String(staffUser?.role || '').toLowerCase();
  const isHrRole = ['hr', 'wfh_hr'].includes(role);
  const isItRole = role === 'it_team';

  if (!isHrRole && !isItRole) {
    return { reportRequired: false, todayReportSubmitted: true, requiredReportType: null };
  }

  const candidates = Array.from(new Set([...(idCandidates || []), String(rawHrId || '')].filter(Boolean)));
  if (isItRole) {
    const itRec = await ItDailyReportModel.findOne({
      itUserId: { $in: candidates },
      date: targetDate
    }).select('id').lean();
    return {
      reportRequired: true,
      todayReportSubmitted: Boolean(itRec),
      requiredReportType: 'IT Daily Report'
    };
  }

  const hrRec = await HrDailyReportModel.findOne({
    hrId: { $in: candidates },
    date: targetDate
  }).select('id').lean();
  return {
    reportRequired: true,
    todayReportSubmitted: Boolean(hrRec),
    requiredReportType: 'HR Daily Report'
  };
}

async function runAutoLogoutSweep({ forceNow = false } = {}) {
  if (sweepRunning) return { skipped: true, processed: 0 };
  if (mongoose.connection.readyState !== 1) return { skipped: true, processed: 0 };

  sweepRunning = true;
  let processed = 0;

  try {
    const istNow = getIstNowInfo();
    const todayDate = istNow.date;
    const pastCutoffAllowed = istNow.hour >= AUTO_LOGOUT_IST_HOUR;

    const dateFilter = (pastCutoffAllowed || forceNow)
      ? { $gte: AUTO_LOGOUT_EFFECTIVE_DATE, $lte: todayDate }
      : { $gte: AUTO_LOGOUT_EFFECTIVE_DATE, $lt: todayDate };

    const candidates = await AttendanceModel.find({
      date: dateFilter,
      checkInAt: { $nin: ['', null] },
      autoLoggedOut: { $ne: true },
      $or: [
        { checkOutAt: '' },
        { checkOutAt: null },
        { checkOutAt: { $exists: false } },
        { 'sessions.checkOutAt': '' }
      ]
    });

    for (const rec of candidates) {
      const sessions = Array.isArray(rec.sessions) ? [...rec.sessions] : [];
      const hasOpenSession = sessions.some((s) => s.checkInAt && !s.checkOutAt);
      const isCurrentlyOpen = Boolean((rec.checkInAt && !rec.checkOutAt) || hasOpenSession);
      if (!isCurrentlyOpen) continue;

      const scheduledCutoffMs = new Date(`${rec.date}T21:00:00.000+05:30`).getTime();
      const nowMs = Date.now();
      const checkInMs = rec.checkInAt ? new Date(rec.checkInAt).getTime() : scheduledCutoffMs;
      const effectiveEndMs = (!isNaN(scheduledCutoffMs) && scheduledCutoffMs > checkInMs)
        ? Math.min(scheduledCutoffMs, nowMs)
        : Math.max(checkInMs + 60000, nowMs);
      const cutoffIso = new Date(effectiveEndMs).toISOString();
      const nowIso = new Date(nowMs).toISOString();

      let closedAny = false;
      for (let i = sessions.length - 1; i >= 0; i--) {
        if (sessions[i].checkInAt && !sessions[i].checkOutAt) {
          const sStart = new Date(sessions[i].checkInAt).getTime();
          const mins = isNaN(sStart) ? 0 : Math.max(1, Math.round((effectiveEndMs - sStart) / 60000));
          sessions[i].checkOutAt = cutoffIso;
          sessions[i].durationMinutes = mins;
          sessions[i].note = sessions[i].note
            ? `${sessions[i].note} (Auto-Logout 9 PM)`
            : 'Auto-Logout 9:00 PM IST';
          closedAny = true;
        }
      }
      if (!closedAny && sessions.length === 0 && rec.checkInAt) {
        const sStart = new Date(rec.checkInAt).getTime();
        const mins = isNaN(sStart) ? 0 : Math.max(1, Math.round((effectiveEndMs - sStart) / 60000));
        sessions.push({
          checkInAt: rec.checkInAt,
          checkOutAt: cutoffIso,
          durationMinutes: mins,
          workMode: rec.workMode || 'Office',
          note: 'Auto-Logout 9:00 PM IST'
        });
      }

      const breaks = Array.isArray(rec.breaks) ? [...rec.breaks] : [];
      breaks.forEach((b) => {
        if (b.startAt && !b.endAt) {
          const bStart = new Date(b.startAt).getTime();
          b.endAt = cutoffIso;
          b.durationMinutes = isNaN(bStart) ? 0 : Math.max(1, Math.round((effectiveEndMs - bStart) / 60000));
        }
      });

      const totalBreakMinutes = breaks.reduce((sum, b) => sum + (Number(b.durationMinutes) || 0), 0);
      const totalMinutes = sessions.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);

      const staffUser = await resolveStaffUser(rec.hrId);
      const idCandidates = Array.from(new Set([
        String(rec.hrId || ''),
        staffUser?.id,
        staffUser?._id ? String(staffUser._id) : '',
        staffUser?.referralCode,
        rec.referralCode
      ].filter(Boolean)));
      const reportCheck = await checkDailyReportSubmissionStatus(
        staffUser || { role: rec.hrRole || '' },
        rec.hrId,
        idCandidates,
        rec.date
      );

      rec.sessions = sessions;
      rec.breaks = breaks;
      rec.totalBreakMinutes = totalBreakMinutes;
      rec.activeBreak = { type: '', startAt: '' };
      rec.totalMinutes = totalMinutes;
      rec.checkOutAt = cutoffIso;
      rec.status = 'Absent';
      rec.autoLoggedOut = true;
      rec.autoLoggedOutAt = nowIso;
      rec.autoLogoutReportSubmitted = reportCheck.reportRequired
        ? Boolean(reportCheck.todayReportSubmitted)
        : true;
      rec.penaltyCleared = false;
      rec.note = rec.note
        ? `${rec.note} | Auto-logged out at 9:00 PM IST`
        : 'Auto-logged out at 9:00 PM IST (forgot check-out)';
      rec.updatedAt = nowIso;

      const shouldNotify = !rec.autoLogoutNotified;
      if (shouldNotify) {
        rec.autoLogoutNotified = true;
      }
      await rec.save();
      processed += 1;

      if (shouldNotify) {
        const roleLabel = formatStaffRoleLabel(rec.hrRole || staffUser?.role);
        const branchLabel = rec.branch ? ` • ${rec.branch}` : '';
        const reportSummary = reportCheck.reportRequired
          ? (reportCheck.todayReportSubmitted
            ? `${reportCheck.requiredReportType}: Submitted ✓ (Forgot Logout)`
            : `${reportCheck.requiredReportType}: NOT Submitted ✕ & No Logout`)
          : 'Forgot Check-Out before 9:00 PM';

        await sendAdminPushNotification({
          title: `⏰ 9 PM Auto-Logout: ${rec.hrName || 'Employee'}`,
          body: `${roleLabel}${branchLabel} (${rec.date}) • ${reportSummary}. System auto-logged out (Marked Absent).`,
          data: {
            type: 'attendance_auto_logout',
            hrId: String(rec.hrId),
            hrName: String(rec.hrName || ''),
            branch: String(rec.branch || ''),
            date: rec.date,
            reportSubmitted: String(Boolean(reportCheck.todayReportSubmitted)),
            reportRequired: String(Boolean(reportCheck.reportRequired))
          }
        }).catch((err) => console.error('Auto-logout push notify error:', err.message));
      }
    }

    return { skipped: false, processed };
  } catch (err) {
    console.error('runAutoLogoutSweep error:', err);
    return { skipped: false, processed, error: err.message };
  } finally {
    sweepRunning = false;
  }
}

function startAutoLogoutScheduler() {
  if (schedulerTimer) return;
  // Initial catch-up sweep 8s after startup, then every 60s
  setTimeout(() => {
    runAutoLogoutSweep().catch((err) => console.error('Initial auto-logout sweep error:', err));
  }, 8000);

  schedulerTimer = setInterval(() => {
    runAutoLogoutSweep().catch((err) => console.error('Scheduled auto-logout sweep error:', err));
  }, 60 * 1000);

  console.log('⏰ 9:00 PM IST Attendance Auto-Logout scheduler started.');
}

module.exports = {
  AUTO_LOGOUT_EFFECTIVE_DATE,
  getIstNowInfo,
  formatStaffRoleLabel,
  resolveStaffUser,
  checkDailyReportSubmissionStatus,
  runAutoLogoutSweep,
  startAutoLogoutScheduler
};
