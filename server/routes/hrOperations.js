const express = require('express');
const router = express.Router();
const { isSalaryModeActiveForDate } = require('../utils/hrPayHelper');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const {
  UserModel,
  JobModel,
  ApplicationModel,
  AttendanceModel,
  AttendanceUnlockRequestModel,
  SalaryRecordModel,
  ExpenseModel,
  HrDailyReportModel,
  ItDailyReportModel,
  invalidateDBCache
} = require('../db');
const { sendAdminPushNotification } = require('../services/fcmService');
const {
  AUTO_LOGOUT_EFFECTIVE_DATE,
  getIstNowInfo,
  formatStaffRoleLabel: formatAutoLogoutRoleLabel,
  checkDailyReportSubmissionStatus: sharedCheckDailyReportSubmissionStatus,
  runAutoLogoutSweep
} = require('../services/attendanceAutoLogoutService');

const HALF_DAY_UNLOCK_IST_HOUR = 13; // 1:00 PM IST

function formatIstPushTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return '';
  }
}

function formatBreakDurLabel(mins) {
  const m = Math.max(0, Number(mins) || 0);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r > 0 ? `${h}h ${r}m` : `${h}h`;
  }
  return `${m}m`;
}

function summarizeRecordBreaks(record) {
  const breaks = Array.isArray(record?.breaks) ? record.breaks : [];
  let breakMinutes = 0;
  let lunchMinutes = 0;
  breaks.forEach((b) => {
    const dur = Number(b.durationMinutes) || 0;
    if (String(b.type || '').toLowerCase() === 'lunch') lunchMinutes += dur;
    else breakMinutes += dur;
  });
  return {
    breakMinutes,
    lunchMinutes,
    totalBreakMinutes: breakMinutes + lunchMinutes,
    breaks
  };
}

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'expenses');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const UPLOADS_ATT_DIR = path.join(__dirname, '..', 'uploads', 'attendance');
if (!fs.existsSync(UPLOADS_ATT_DIR)) {
  fs.mkdirSync(UPLOADS_ATT_DIR, { recursive: true });
}

function saveBase64ImageToDir(base64String, dir, prefix, urlSubpath) {
  if (!base64String || typeof base64String !== 'string') return '';
  if (!base64String.startsWith('data:')) return base64String;
  try {
    const matches = base64String.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) return '';
    const mimeType = matches[1];
    const buffer = Buffer.from(matches[2], 'base64');
    let ext = '.jpg';
    if (mimeType.includes('png')) ext = '.png';
    else if (mimeType.includes('webp')) ext = '.webp';
    else if (mimeType.includes('pdf')) ext = '.pdf';
    const filename = `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}${ext}`;
    fs.writeFileSync(path.join(dir, filename), buffer);
    return `/uploads/${urlSubpath}/${filename}`;
  } catch (err) {
    console.error(`Error saving ${prefix} image:`, err);
    return '';
  }
}

function saveBase64Receipt(base64String) {
  return saveBase64ImageToDir(base64String, UPLOADS_DIR, 'exp', 'expenses');
}

function saveBase64AttendancePhoto(base64String) {
  if (!base64String || typeof base64String !== 'string') return '';
  // Accept raw base64 without data: prefix (from native Android module) or standard data URI
  const normalized = base64String.startsWith('data:')
    ? base64String
    : `data:image/jpeg;base64,${base64String}`;
  return saveBase64ImageToDir(normalized, UPLOADS_ATT_DIR, 'att', 'attendance');
}

const geoCache = new Map();
async function reverseGeocodeCoords(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (isNaN(nLat) || isNaN(nLng)) return null;
  const cacheKey = `${nLat.toFixed(4)},${nLng.toFixed(4)}`;
  if (geoCache.has(cacheKey)) return geoCache.get(cacheKey);
  try {
    const https = require('https');
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${nLat}&lon=${nLng}&addressdetails=1`;
    const data = await new Promise((resolve, reject) => {
      const req = https.get(url, { headers: { 'User-Agent': 'FICRecruitPro/1.0 (attendance-gps)' }, timeout: 6000 }, (resp) => {
        let raw = '';
        resp.on('data', (chunk) => { raw += chunk; });
        resp.on('end', () => {
          try { resolve(JSON.parse(raw)); } catch (e) { reject(e); }
        });
      });
      req.on('error', reject);
      req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    });
    const addr = data?.address || {};
    const city = addr.city || addr.town || addr.village || addr.county || addr.state_district || '';
    const state = addr.state || '';
    const country = addr.country || 'India';
    const headline = [city, state, country].filter(Boolean).join(', ') || `Lat ${nLat.toFixed(4)}, Long ${nLng.toFixed(4)}`;
    const fullAddress = data?.display_name || headline;
    const result = { lat: nLat, lng: nLng, headline, fullAddress };
    geoCache.set(cacheKey, result);
    return result;
  } catch (err) {
    return {
      lat: nLat,
      lng: nLng,
      headline: `GPS Location (${nLat.toFixed(4)}, ${nLng.toFixed(4)})`,
      fullAddress: `Lat ${nLat.toFixed(6)}° Long ${nLng.toFixed(6)}°`
    };
  }
}

function getCalendarDaysInMonth(monthStr) {
  const [y, m] = String(monthStr || '').split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return 30;
  return new Date(y, m, 0).getDate();
}

function computeMonthlyAbsentDays(hr, hrRecs, targetMonth, todayDate) {
  const [y, m] = String(targetMonth || '').split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return 0;

  const monthStart = `${targetMonth}-01`;
  const daysInMonth = getCalendarDaysInMonth(targetMonth);
  const todayMonth = String(todayDate || '').slice(0, 7);
  if (targetMonth > todayMonth) return 0;

  const recByDate = new Map();
  let earliestRecDate = '';
  (hrRecs || []).forEach((r) => {
    if (!r?.date) return;
    recByDate.set(r.date, r);
    if (!earliestRecDate || r.date < earliestRecDate) earliestRecDate = r.date;
  });

  let hrCreatedDate = '';
  if (hr?.createdAt) {
    const dt = new Date(hr.createdAt);
    if (!isNaN(dt.getTime())) {
      hrCreatedDate = getIstDateInfo(dt).date;
    }
  }

  let effectiveStart = monthStart;
  const candidateStart = (hrCreatedDate && earliestRecDate)
    ? (hrCreatedDate < earliestRecDate ? hrCreatedDate : earliestRecDate)
    : (hrCreatedDate || earliestRecDate);
  if (candidateStart && candidateStart > monthStart) {
    effectiveStart = candidateStart;
  }

  let absentDays = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${targetMonth}-${String(d).padStart(2, '0')}`;
    if (dStr > todayDate) break;
    const rec = recByDate.get(dStr);
    if (dStr < effectiveStart) {
      if (rec && String(rec.status || '').toLowerCase() === 'absent') {
        absentDays += 1;
      }
      continue;
    }
    if (dStr === todayDate) {
      if (rec && String(rec.status || '').toLowerCase() === 'absent') {
        absentDays += 1;
      }
      continue;
    }
    if (rec) {
      if (String(rec.status || '').toLowerCase() === 'absent') {
        absentDays += 1;
      }
    } else {
      const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      if (dayOfWeek !== 0) {
        absentDays += 1;
      }
    }
  }
  return absentDays;
}

function getIstDateInfo(input = new Date()) {
  const dt = input instanceof Date ? input : new Date(input);
  const valid = isNaN(dt.getTime()) ? new Date() : dt;
  const ist = new Date(valid.getTime() + 330 * 60 * 1000);
  const year = ist.getUTCFullYear();
  const monthNum = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dayNum = String(ist.getUTCDate()).padStart(2, '0');
  return {
    date: `${year}-${monthNum}-${dayNum}`,
    month: `${year}-${monthNum}`
  };
}

function normalizeBranchName(b) {
  const raw = String(b || '').trim();
  const low = raw.toLowerCase();
  if (!low) return '';
  if (low.includes('krishnagiri')) return 'Krishnagiri';
  if (low.includes('bengaluru') || low.includes('bangalore') || low.includes('bangaluru')) return 'Bengaluru';
  if (low.includes('tirupattur') || low.includes('thirupattur')) return 'Tirupattur';
  if (low.includes('work from home') || low === 'wfh') return 'Work From Home';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function buildIdQuery(id) {
  const cleanId = String(id || '').trim();
  const conditions = [{ id: cleanId }];
  if (cleanId && mongoose.Types.ObjectId.isValid(cleanId)) {
    conditions.push({ _id: cleanId });
    conditions.push({ _id: new mongoose.Types.ObjectId(cleanId) });
  }
  return { $or: conditions };
}

function isClosedAppForIncentive(app) {
  if (!app) return false;
  const s = String(app.status || '').toLowerCase().trim();
  if (['payment pending', 'unpaid', 'rejected', 'not interested', 'cancelled', 'selected', 'l1 selected', 'l2 selected'].includes(s) || s.includes('select')) {
    return false;
  }
  return ['closed', 'joined', 'joined manipal', 'converted', 'hired'].includes(s) ||
    s.includes('closed') || s.includes('joined') || s.includes('hired');
}

function getAppIncentiveAmount(app, jobsList) {
  let amt = Number(app?.incentiveAmount) || 0;
  if (!amt && Array.isArray(jobsList) && jobsList.length > 0) {
    let job = jobsList.find((j) => j.id === app.jobId);
    if (!job) {
      job = jobsList.find((j) =>
        String(j.title || '').trim().toLowerCase() === String(app.jobTitle || '').trim().toLowerCase() &&
        String(j.companyName || '').trim().toLowerCase() === String(app.companyName || '').trim().toLowerCase()
      );
    }
    if (job) {
      const isPaid = Number(app.paymentAmount) >= 1499 || Boolean(job.isFicFlow);
      amt = isPaid ? (Number(job.hrIncentivePaid) || 0) : (Number(job.hrIncentiveFree) || 0);
    }
  }
  return amt;
}

async function resolveHrUser(hrId) {
  if (!hrId) return null;
  const clean = String(hrId).trim();
  const conds = [{ id: clean }, { referralCode: clean }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    conds.push({ _id: new mongoose.Types.ObjectId(clean) });
  }
  return UserModel.findOne({ $or: conds }).lean();
}

const checkDailyReportSubmissionStatus = sharedCheckDailyReportSubmissionStatus;

async function clearPriorAutoLogoutPenalties(idCandidates, upToDate, nowIso = new Date().toISOString()) {
  if (!Array.isArray(idCandidates) || idCandidates.length === 0 || !upToDate) return;
  await Promise.all([
    AttendanceModel.updateMany(
      {
        hrId: { $in: idCandidates },
        autoLoggedOut: true,
        date: { $gte: AUTO_LOGOUT_EFFECTIVE_DATE, $lte: upToDate },
        penaltyCleared: { $ne: true }
      },
      { $set: { penaltyCleared: true, penaltyAppliedDate: upToDate, updatedAt: nowIso } }
    ),
    AttendanceUnlockRequestModel.updateMany(
      {
        hrId: { $in: idCandidates },
        autoLogoutDate: { $lte: upToDate },
        status: { $in: ['approved', 'pending_bm', 'pending_admin'] }
      },
      { $set: { status: 'consumed', consumedDate: upToDate, consumedAt: nowIso, updatedAt: nowIso } }
    )
  ]);
}

async function getEmployeeAutoLogoutLockState(idCandidates, todayDate) {
  const istNow = getIstNowInfo();
  const isAfter1PmIst = istNow.hour >= HALF_DAY_UNLOCK_IST_HOUR;

  const unresolvedAutoLogout = await AttendanceModel.findOne({
    hrId: { $in: idCandidates },
    autoLoggedOut: true,
    date: { $gte: AUTO_LOGOUT_EFFECTIVE_DATE, $lt: todayDate },
    penaltyCleared: { $ne: true }
  }).sort({ date: -1 }).lean();

  if (!unresolvedAutoLogout) {
    return {
      isLocked: false,
      canCheckInNow: true,
      isAfter1PmIst,
      halfDayStartTimeLabel: '1:00 PM IST',
      autoLogoutDate: '',
      autoLogoutAttendanceId: '',
      autoLogoutReportSubmitted: null,
      unlockRequest: null,
      lockReason: ''
    };
  }

  // If the employee already completed a clean working day AFTER that auto-logout date, auto-clear stale lock
  const laterCleanDay = await AttendanceModel.findOne({
    hrId: { $in: idCandidates },
    date: { $gt: unresolvedAutoLogout.date, $lt: todayDate },
    autoLoggedOut: { $ne: true },
    status: { $in: ['Present', 'Half Day', 'Work From Home'] }
  }).select('id date').lean();

  if (laterCleanDay) {
    await clearPriorAutoLogoutPenalties(idCandidates, laterCleanDay.date, new Date().toISOString());
    return {
      isLocked: false,
      canCheckInNow: true,
      isAfter1PmIst,
      halfDayStartTimeLabel: '1:00 PM IST',
      autoLogoutDate: '',
      autoLogoutAttendanceId: '',
      autoLogoutReportSubmitted: null,
      unlockRequest: null,
      lockReason: ''
    };
  }

  const unlockRequest = await AttendanceUnlockRequestModel.findOne({
    hrId: { $in: idCandidates },
    autoLogoutDate: unresolvedAutoLogout.date
  }).sort({ createdAt: -1 }).lean();

  const reqStatus = unlockRequest?.status || '';
  const isAdminApproved = reqStatus === 'approved';
  const canCheckInNow = Boolean(isAdminApproved && isAfter1PmIst);

  let lockReason = `Auto-logged out at 9:00 PM IST on ${unresolvedAutoLogout.date} (Absent). Upload BM-signed letter & email proof to unlock Half-Day Check-In (1:00 PM+ IST).`;
  if (reqStatus === 'pending_bm') {
    lockReason = `Letter & email proof submitted for ${unresolvedAutoLogout.date}. Waiting for Branch Manager approval.`;
  } else if (reqStatus === 'pending_admin') {
    lockReason = `Branch Manager approved your request for ${unresolvedAutoLogout.date}. Waiting for Super Admin Check-In approval.`;
  } else if (reqStatus === 'rejected') {
    lockReason = `Unlock request rejected${unlockRequest.rejectionReason ? `: ${unlockRequest.rejectionReason}` : ''}. Please re-upload signed letter & email proof.`;
  } else if (isAdminApproved && !isAfter1PmIst) {
    lockReason = `Approved for Half-Day! Attendance Check-In opens at 1:00 PM IST today.`;
  } else if (canCheckInNow) {
    lockReason = `Half-Day Check-In unlocked by Admin (After 1:00 PM IST). Check-In will be recorded as Half Day.`;
  }

  return {
    isLocked: true,
    canCheckInNow,
    isAfter1PmIst,
    halfDayStartTimeLabel: '1:00 PM IST',
    autoLogoutDate: unresolvedAutoLogout.date,
    autoLogoutAttendanceId: unresolvedAutoLogout.id,
    autoLogoutReportSubmitted: unresolvedAutoLogout.autoLogoutReportSubmitted ?? null,
    unlockRequest: unlockRequest || null,
    lockReason
  };
}

const ALL_EMPLOYEE_ROLES = [
  'hr',
  'wfh_hr',
  'it_team',
  'team_leader',
  'branch_manager',
  'hr_manager',
  'branch_operation_manager',
  'branch_admin',
  'security',
];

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

function getRolesListByGroup(roleGroup, forSingleStaffId = false) {
  if (forSingleStaffId) return ALL_EMPLOYEE_ROLES;
  if (roleGroup === 'it') return ['it_team'];
  if (roleGroup === 'hr') return ['hr', 'wfh_hr'];
  if (roleGroup === 'tl') return ['team_leader'];
  if (roleGroup === 'managers') return ['branch_manager', 'hr_manager', 'branch_operation_manager', 'branch_admin'];
  if (roleGroup === 'ops') return ['branch_operation_manager', 'branch_admin', 'security'];
  return ALL_EMPLOYEE_ROLES;
}

// ==========================================
// 1. HR LOGIN / LOGOUT (ATTENDANCE) ROUTES
// ==========================================

// GET /api/hr-ops/reverse-geocode?lat=...&lng=...
router.get('/reverse-geocode', async (req, res) => {
  try {
    const { lat, lng } = req.query;
    const result = await reverseGeocodeCoords(lat, lng);
    if (!result) return res.status(400).json({ error: 'Valid lat and lng are required' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Reverse geocode failed' });
  }
});

// GET /api/hr-ops/attendance/status?hrId=...&month=YYYY-MM
router.get('/attendance/status', async (req, res) => {
  try {
    const { hrId, month } = req.query;
    if (!hrId) return res.status(400).json({ error: 'hrId is required' });

    const { date: todayDate, month: currentMonth } = getIstDateInfo();
    const targetMonth = month || currentMonth;

    const hrUser = await resolveHrUser(hrId);
    const idCandidates = Array.from(new Set([
      String(hrId),
      hrUser?.id,
      hrUser?._id ? String(hrUser._id) : ''
    ].filter(Boolean)));

    const [todayRecord, monthRecords] = await Promise.all([
      AttendanceModel.findOne({ hrId: { $in: idCandidates }, date: todayDate }).lean(),
      AttendanceModel.find({ hrId: { $in: idCandidates }, month: targetMonth }).sort({ date: -1 }).lean()
    ]);

    const sessions = Array.isArray(todayRecord?.sessions) ? todayRecord.sessions : [];
    const activeSession = sessions.find((s) => s.checkInAt && !s.checkOutAt) || null;
    const checkedIn = Boolean(activeSession || (todayRecord?.checkInAt && !todayRecord?.checkOutAt));
    const checkedOut = Boolean(!checkedIn && todayRecord?.checkOutAt);
    const breaksSummary = summarizeRecordBreaks(todayRecord);
    const openBreak = breaksSummary.breaks.find((b) => b.startAt && !b.endAt) || null;
    const activeBreak = (checkedIn && (todayRecord?.activeBreak?.startAt || openBreak))
      ? (todayRecord?.activeBreak?.startAt ? todayRecord.activeBreak : { type: openBreak.type, startAt: openBreak.startAt })
      : null;

    const presentDays = monthRecords.filter((r) => String(r.status || '').toLowerCase() === 'present').length;
    const halfDays = monthRecords.filter((r) => String(r.status || '').toLowerCase() === 'half day').length;
    const absentDays = computeMonthlyAbsentDays(hrUser, monthRecords, targetMonth, todayDate);
    const totalMinutesMonth = monthRecords.reduce((sum, r) => sum + (Number(r.totalMinutes) || 0), 0);
    const reportCheckIds = Array.from(new Set([...idCandidates, hrUser?.referralCode].filter(Boolean)));
    const [reportCheck, autoLogoutLock] = await Promise.all([
      checkDailyReportSubmissionStatus(hrUser, hrId, reportCheckIds, todayDate),
      checkedIn || checkedOut
        ? Promise.resolve({
          isLocked: false,
          canCheckInNow: true,
          isAfter1PmIst: getIstNowInfo().hour >= HALF_DAY_UNLOCK_IST_HOUR,
          halfDayStartTimeLabel: '1:00 PM IST',
          autoLogoutDate: '',
          autoLogoutAttendanceId: '',
          autoLogoutReportSubmitted: null,
          unlockRequest: null,
          lockReason: ''
        })
        : getEmployeeAutoLogoutLockState(reportCheckIds, todayDate)
    ]);

    res.json({
      todayDate,
      month: targetMonth,
      checkedIn,
      checkedOut,
      activeBreak,
      breakMinutes: breaksSummary.breakMinutes,
      lunchMinutes: breaksSummary.lunchMinutes,
      totalBreakMinutes: breaksSummary.totalBreakMinutes,
      reportRequired: reportCheck.reportRequired,
      todayReportSubmitted: reportCheck.todayReportSubmitted,
      requiredReportType: reportCheck.requiredReportType,
      canAccessAttendance: Boolean(hrUser?.canAccessAttendance),
      autoLogoutLock,
      todayRecord: todayRecord || null,
      summary: {
        presentDays,
        halfDays,
        absentDays,
        effectiveDays: presentDays + halfDays * 0.5,
        totalMinutesMonth
      },
      records: monthRecords
    });
  } catch (err) {
    console.error('Error getting attendance status:', err);
    res.status(500).json({ error: 'Failed to fetch attendance status.' });
  }
});

// POST /api/hr-ops/attendance/check-in
router.post('/attendance/check-in', async (req, res) => {
  try {
    const { hrId, hrName, hrRole, branch, referralCode, workMode, note, photoBase64, lat, lng, address } = req.body;
    if (!hrId) return res.status(400).json({ error: 'hrId is required.' });

    const hrUser = await resolveHrUser(hrId);
    if (hrUser && !hrUser.canAccessAttendance) {
      return res.status(403).json({
        error: 'Attendance access is not enabled for your account. Contact Admin.',
        code: 'ATTENDANCE_ACCESS_DENIED'
      });
    }
    const canonicalHrId = hrUser?.id || String(hrId);
    const nowIso = new Date().toISOString();
    const { date: todayDate, month: currentMonth } = getIstDateInfo();

    const lockCandidates = Array.from(new Set([
      canonicalHrId,
      String(hrId),
      hrUser?._id ? String(hrUser._id) : '',
      hrUser?.referralCode
    ].filter(Boolean)));
    const lockState = await getEmployeeAutoLogoutLockState(lockCandidates, todayDate);
    if (lockState.isLocked && !lockState.canCheckInNow) {
      const st = lockState.unlockRequest?.status || '';
      const code = st === 'pending_bm'
        ? 'PENDING_BM_APPROVAL'
        : st === 'pending_admin'
          ? 'PENDING_ADMIN_APPROVAL'
          : (st === 'approved' && !lockState.isAfter1PmIst)
            ? 'HALF_DAY_BEFORE_1PM'
            : 'AUTO_LOGOUT_LOCKED';
      return res.status(403).json({
        error: lockState.lockReason,
        code,
        autoLogoutLock: lockState
      });
    }

    const appliedHalfDayPenalty = Boolean(lockState.isLocked && lockState.canCheckInNow);
    const penaltySuffix = appliedHalfDayPenalty
      ? `Half-Day Check-In unlocked after ${lockState.autoLogoutDate} auto-logout`
      : '';
    const mergedNote = [note, penaltySuffix].filter(Boolean).join(' | ');

    let resolvedAddress = address || '';
    const parsedLat = lat !== undefined && lat !== null && lat !== '' ? Number(lat) : null;
    const parsedLng = lng !== undefined && lng !== null && lng !== '' ? Number(lng) : null;
    if (!resolvedAddress && parsedLat !== null && parsedLng !== null) {
      const geo = await reverseGeocodeCoords(parsedLat, parsedLng);
      resolvedAddress = geo?.fullAddress || '';
    }
    const photoUrl = photoBase64 ? saveBase64AttendancePhoto(photoBase64) : '';

    let record = await AttendanceModel.findOne({
      hrId: { $in: [canonicalHrId, String(hrId)] },
      date: todayDate
    });

    const resolvedWorkMode = workMode || (hrUser?.role === 'wfh_hr' ? 'Work From Home' : 'Office');

    if (record) {
      const sessions = Array.isArray(record.sessions) ? record.sessions : [];
      const alreadyActive = sessions.some((s) => s.checkInAt && !s.checkOutAt) || (record.checkInAt && !record.checkOutAt);
      if (alreadyActive) {
        return res.status(400).json({ error: 'Already logged in (checked in) for today.', record });
      }
      if (record.checkOutAt || sessions.some((s) => Boolean(s.checkOutAt))) {
        return res.status(400).json({ error: 'Already checked out for today. Re-check-in is not allowed.', record });
      }
      sessions.push({
        checkInAt: nowIso,
        checkOutAt: '',
        durationMinutes: 0,
        workMode: resolvedWorkMode,
        note: note || '',
        photoUrl,
        lat: parsedLat,
        lng: parsedLng,
        address: resolvedAddress
      });
      record.sessions = sessions;
      if (!record.checkInAt) record.checkInAt = nowIso;
      if (!record.checkInPhotoUrl && photoUrl) record.checkInPhotoUrl = photoUrl;
      if (record.checkInLat === null && parsedLat !== null) record.checkInLat = parsedLat;
      if (record.checkInLng === null && parsedLng !== null) record.checkInLng = parsedLng;
      if (!record.checkInAddress && resolvedAddress) record.checkInAddress = resolvedAddress;
      record.checkOutAt = '';
      if (appliedHalfDayPenalty) {
        record.status = 'Half Day';
        record.isHalfDayPenalty = true;
        record.unlockRequestId = lockState.unlockRequest?.id || '';
      } else if (record.status === 'Absent') {
        record.status = 'Present';
      }
      record.workMode = resolvedWorkMode;
      if (mergedNote) record.note = mergedNote;
      record.updatedAt = nowIso;
      await record.save();
    } else {
      record = await AttendanceModel.create({
        id: `att_${canonicalHrId}_${todayDate}`,
        hrId: canonicalHrId,
        hrName: hrName || hrUser?.name || 'HR Executive',
        hrRole: hrRole || hrUser?.role || 'hr',
        referralCode: referralCode || hrUser?.referralCode || '',
        branch: normalizeBranchName(branch || hrUser?.branch || (hrUser?.role === 'wfh_hr' ? 'Work From Home' : '')),
        date: todayDate,
        month: currentMonth,
        checkInAt: nowIso,
        checkInPhotoUrl: photoUrl,
        checkInLat: parsedLat,
        checkInLng: parsedLng,
        checkInAddress: resolvedAddress,
        checkOutAt: '',
        totalMinutes: 0,
        status: appliedHalfDayPenalty ? 'Half Day' : 'Present',
        isHalfDayPenalty: appliedHalfDayPenalty,
        unlockRequestId: appliedHalfDayPenalty ? (lockState.unlockRequest?.id || '') : '',
        workMode: resolvedWorkMode,
        note: mergedNote,
        sessions: [{
          checkInAt: nowIso,
          checkOutAt: '',
          durationMinutes: 0,
          workMode: resolvedWorkMode,
          note: mergedNote,
          photoUrl,
          lat: parsedLat,
          lng: parsedLng,
          address: resolvedAddress
        }],
        createdAt: nowIso,
        updatedAt: nowIso
      });
    }

    if (appliedHalfDayPenalty && lockState.autoLogoutAttendanceId) {
      await Promise.all([
        AttendanceModel.updateOne(
          { id: lockState.autoLogoutAttendanceId },
          { $set: { penaltyCleared: true, penaltyAppliedDate: todayDate, updatedAt: nowIso } }
        ),
        lockState.unlockRequest?.id
          ? AttendanceUnlockRequestModel.updateOne(
            { id: lockState.unlockRequest.id },
            { $set: { status: 'consumed', consumedDate: todayDate, consumedAt: nowIso, updatedAt: nowIso } }
          )
          : Promise.resolve()
      ]);
    }

    sendAdminPushNotification({
      title: appliedHalfDayPenalty
        ? `🟡 Half-Day Attendance Login: ${record.hrName}`
        : `🟢 Attendance Login: ${record.hrName}`,
      body: `${formatAutoLogoutRoleLabel(record.hrRole)} • ${formatIstPushTime(nowIso)}${appliedHalfDayPenalty ? ' • Half-Day Penalty Unlock' : ''}${record.branch ? ` • ${record.branch}` : ''}${resolvedAddress ? ` • 📍 ${resolvedAddress.slice(0, 80)}` : ''}`,
      data: {
        type: 'attendance_login',
        hrId: String(canonicalHrId),
        date: todayDate
      }
    }).catch((err) => console.error('FCM notify login error:', err));

    res.json({ success: true, message: appliedHalfDayPenalty ? 'Checked in as Half Day successfully.' : 'Checked in successfully.', record });
  } catch (err) {
    console.error('Check-in error:', err);
    res.status(500).json({ error: 'Failed to check in.' });
  }
});

// POST /api/hr-ops/attendance/check-out
router.post('/attendance/check-out', async (req, res) => {
  try {
    const { hrId, note, photoBase64, lat, lng, address } = req.body;
    if (!hrId) return res.status(400).json({ error: 'hrId is required.' });

    const hrUser = await resolveHrUser(hrId);
    const idCandidates = Array.from(new Set([String(hrId), hrUser?.id].filter(Boolean)));
    const { date: todayDate } = getIstDateInfo();

    const record = await AttendanceModel.findOne({ hrId: { $in: idCandidates }, date: todayDate });
    if (!record || !record.checkInAt) {
      return res.status(400).json({ error: 'Please login (Check-In) before logging out.' });
    }

    const reportCheckIds = Array.from(new Set([
      ...idCandidates,
      hrUser?._id ? String(hrUser._id) : '',
      hrUser?.referralCode,
      record.hrId
    ].filter(Boolean)));
    const reportCheck = await checkDailyReportSubmissionStatus(
      hrUser || { role: req.body?.hrRole || record.hrRole || '' },
      hrId,
      reportCheckIds,
      todayDate
    );
    if (reportCheck.reportRequired && !reportCheck.todayReportSubmitted) {
      return res.status(400).json({
        error: `Please submit today's ${reportCheck.requiredReportType} before checking out.`,
        code: 'DAILY_REPORT_REQUIRED',
        requiredReportType: reportCheck.requiredReportType
      });
    }

    let resolvedAddress = address || '';
    const parsedLat = lat !== undefined && lat !== null && lat !== '' ? Number(lat) : null;
    const parsedLng = lng !== undefined && lng !== null && lng !== '' ? Number(lng) : null;
    if (!resolvedAddress && parsedLat !== null && parsedLng !== null) {
      const geo = await reverseGeocodeCoords(parsedLat, parsedLng);
      resolvedAddress = geo?.fullAddress || '';
    }
    const photoUrl = photoBase64 ? saveBase64AttendancePhoto(photoBase64) : '';

    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const sessions = Array.isArray(record.sessions) ? [...record.sessions] : [];

    let closedSession = false;
    for (let i = sessions.length - 1; i >= 0; i--) {
      if (sessions[i].checkInAt && !sessions[i].checkOutAt) {
        const startMs = new Date(sessions[i].checkInAt).getTime();
        const mins = isNaN(startMs) ? 0 : Math.max(1, Math.round((nowMs - startMs) / 60000));
        sessions[i].checkOutAt = nowIso;
        sessions[i].durationMinutes = mins;
        if (photoUrl) sessions[i].checkOutPhotoUrl = photoUrl;
        if (parsedLat !== null) sessions[i].checkOutLat = parsedLat;
        if (parsedLng !== null) sessions[i].checkOutLng = parsedLng;
        if (resolvedAddress) sessions[i].checkOutAddress = resolvedAddress;
        if (note) sessions[i].note = note;
        closedSession = true;
        break;
      }
    }

    if (!closedSession && record.checkOutAt) {
      return res.status(400).json({ error: 'Already logged out for this session.' });
    }

    if (!closedSession && sessions.length === 0) {
      const startMs = new Date(record.checkInAt).getTime();
      const mins = isNaN(startMs) ? 0 : Math.max(1, Math.round((nowMs - startMs) / 60000));
      sessions.push({
        checkInAt: record.checkInAt,
        checkOutAt: nowIso,
        durationMinutes: mins,
        workMode: record.workMode || 'Office',
        note: note || '',
        checkOutPhotoUrl: photoUrl,
        checkOutLat: parsedLat,
        checkOutLng: parsedLng,
        checkOutAddress: resolvedAddress
      });
    }

    // Auto-close any open break/lunch when checking out
    const breaks = Array.isArray(record.breaks) ? [...record.breaks] : [];
    breaks.forEach((b) => {
      if (b.startAt && !b.endAt) {
        const bStart = new Date(b.startAt).getTime();
        b.endAt = nowIso;
        b.durationMinutes = isNaN(bStart) ? 0 : Math.max(1, Math.round((nowMs - bStart) / 60000));
      }
    });
    const totalBreakMinutes = breaks.reduce((sum, b) => sum + (Number(b.durationMinutes) || 0), 0);
    record.breaks = breaks;
    record.totalBreakMinutes = totalBreakMinutes;
    record.activeBreak = { type: '', startAt: '' };

    const totalMinutes = sessions.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
    record.sessions = sessions;
    record.checkOutAt = nowIso;
    if (photoUrl) record.checkOutPhotoUrl = photoUrl;
    if (parsedLat !== null) record.checkOutLat = parsedLat;
    if (parsedLng !== null) record.checkOutLng = parsedLng;
    if (resolvedAddress) record.checkOutAddress = resolvedAddress;
    record.totalMinutes = totalMinutes;
    if (!record.isHalfDayPenalty && (!record.status || record.status === 'Absent')) {
      record.status = 'Present';
    }
    if (note) record.note = note;
    record.updatedAt = nowIso;
    await record.save();

    const hrsStr = totalMinutes >= 60 ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m` : `${totalMinutes}m`;
    sendAdminPushNotification({
      title: `🔴 Attendance Logout: ${record.hrName}`,
      body: `${formatStaffRoleLabel(record.hrRole)} • ${formatIstPushTime(nowIso)} (Worked ${hrsStr})${record.branch ? ` • ${record.branch}` : ''}`,
      data: {
        type: 'attendance_logout',
        hrId: String(record.hrId),
        date: todayDate
      }
    }).catch((err) => console.error('FCM notify logout error:', err));

    res.json({ success: true, message: 'Checked out successfully.', record });
  } catch (err) {
    console.error('Check-out error:', err);
    res.status(500).json({ error: 'Failed to check out.' });
  }
});

// POST /api/hr-ops/attendance/break-toggle
router.post('/attendance/break-toggle', async (req, res) => {
  try {
    const { hrId, type = 'Break' } = req.body;
    if (!hrId) return res.status(400).json({ error: 'hrId is required.' });
    const breakType = String(type).toLowerCase() === 'lunch' ? 'Lunch' : 'Break';

    const hrUser = await resolveHrUser(hrId);
    const idCandidates = Array.from(new Set([String(hrId), hrUser?.id].filter(Boolean)));
    const { date: todayDate } = getIstDateInfo();

    const record = await AttendanceModel.findOne({ hrId: { $in: idCandidates }, date: todayDate });
    const sessions = Array.isArray(record?.sessions) ? record.sessions : [];
    const isCheckedIn = Boolean(sessions.some((s) => s.checkInAt && !s.checkOutAt) || (record?.checkInAt && !record?.checkOutAt));
    if (!record || !isCheckedIn) {
      return res.status(400).json({ error: 'Please Check In before taking a Break or Lunch.' });
    }

    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const breaks = Array.isArray(record.breaks) ? [...record.breaks] : [];

    let closedSameType = false;
    const closedItems = [];
    for (let i = breaks.length - 1; i >= 0; i--) {
      if (breaks[i].startAt && !breaks[i].endAt) {
        const bStart = new Date(breaks[i].startAt).getTime();
        const mins = isNaN(bStart) ? 0 : Math.max(1, Math.round((nowMs - bStart) / 60000));
        breaks[i].endAt = nowIso;
        breaks[i].durationMinutes = mins;
        closedItems.push({
          type: String(breaks[i].type).toLowerCase() === 'lunch' ? 'Lunch' : 'Break',
          startAt: breaks[i].startAt,
          endAt: nowIso,
          durationMinutes: mins
        });
        if (String(breaks[i].type).toLowerCase() === breakType.toLowerCase()) {
          closedSameType = true;
        }
      }
    }

    if (closedSameType) {
      record.activeBreak = { type: '', startAt: '' };
    } else {
      breaks.push({
        type: breakType,
        startAt: nowIso,
        endAt: '',
        durationMinutes: 0
      });
      record.activeBreak = { type: breakType, startAt: nowIso };
    }

    record.breaks = breaks;
    const summary = summarizeRecordBreaks(record);
    record.totalBreakMinutes = summary.totalBreakMinutes;
    record.updatedAt = nowIso;
    await record.save();

    const roleLabel = formatStaffRoleLabel(record.hrRole);
    const branchLabel = record.branch ? ` • ${record.branch}` : '';

    // Send Admin Push + Bell Notifications for any OFF events & new ON event
    for (const closed of closedItems) {
      const emoji = closed.type === 'Lunch' ? '✅' : '✅';
      sendAdminPushNotification({
        title: `${emoji} ${closed.type} OFF: ${record.hrName}`,
        body: `${roleLabel} • Took ${formatBreakDurLabel(closed.durationMinutes)} (${formatIstPushTime(closed.startAt)} – ${formatIstPushTime(closed.endAt)})${branchLabel}`,
        data: {
          type: 'attendance_break',
          action: 'off',
          breakType: closed.type,
          durationMinutes: String(closed.durationMinutes),
          hrId: String(record.hrId),
          date: todayDate
        }
      }).catch((err) => console.error('FCM notify break OFF error:', err));
    }

    if (!closedSameType) {
      const emoji = breakType === 'Lunch' ? '🍽️' : '☕';
      sendAdminPushNotification({
        title: `${emoji} ${breakType} ON: ${record.hrName}`,
        body: `${roleLabel} • Started at ${formatIstPushTime(nowIso)}${branchLabel}`,
        data: {
          type: 'attendance_break',
          action: 'on',
          breakType,
          hrId: String(record.hrId),
          date: todayDate
        }
      }).catch((err) => console.error('FCM notify break ON error:', err));
    }

    res.json({
      success: true,
      activeBreak: record.activeBreak?.startAt ? record.activeBreak : null,
      breakMinutes: summary.breakMinutes,
      lunchMinutes: summary.lunchMinutes,
      totalBreakMinutes: summary.totalBreakMinutes,
      breaks: summary.breaks,
      record
    });
  } catch (err) {
    console.error('Break toggle error:', err);
    res.status(500).json({ error: 'Failed to update break status.' });
  }
});

// GET /api/hr-ops/attendance/list?month=YYYY-MM&branch=all&hrId=...&roleGroup=all|hr|it
router.get('/attendance/list', async (req, res) => {
  try {
    const { month, branch, hrId, date, roleGroup } = req.query;
    const { date: todayDate, month: currentMonth } = getIstDateInfo();
    const targetMonth = month || currentMonth;

    const rolesList = getRolesListByGroup(roleGroup, false);
    const userFilter = { role: { $in: rolesList }, approvalStatus: { $ne: 'rejected' } };
    const [allHrs, records] = await Promise.all([
      UserModel.find(userFilter).lean(),
      AttendanceModel.find({ month: targetMonth }).sort({ date: -1, checkInAt: -1 }).lean()
    ]);

    const cleanHrs = allHrs.filter(
      (h) => h.name !== '__FOLLOW_UP_HR_MARKER__' && !String(h.email || '').startsWith('fu_')
    );

    const branchNorm = branch && String(branch).toLowerCase() !== 'all'
      ? normalizeBranchName(branch).toLowerCase()
      : null;

    const scopedHrs = cleanHrs.filter((h) => {
      if (!hrId && !h.canAccessAttendance) return false;
      if (hrId && h.id !== hrId && String(h._id) !== hrId) return false;
      if (branchNorm && normalizeBranchName(h.branch).toLowerCase() !== branchNorm) return false;
      return true;
    });

    const hrIdsSet = new Set(scopedHrs.map((h) => h.id));
    let filteredRecords = records.filter((r) => {
      if (hrId) return hrIdsSet.has(r.hrId) || r.hrId === hrId;
      return hrIdsSet.has(r.hrId);
    });

    if (date) {
      filteredRecords = filteredRecords.filter((r) => r.date === date);
    }

    const targetDay = (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date).trim()))
      ? String(date).trim()
      : todayDate;
    const isViewingToday = targetDay === todayDate;
    const dayRecords = records.filter((r) => r.date === targetDay);
    const hrSummaries = scopedHrs.map((hr) => {
      const hrRecs = records.filter((r) => r.hrId === hr.id);
      const dayRec = dayRecords.find((r) => r.hrId === hr.id) || null;
      const isCheckedInNow = Boolean(dayRec && dayRec.checkInAt && !dayRec.checkOutAt);
      const isCheckedOutNow = Boolean(dayRec && dayRec.checkOutAt);
      const presentDays = hrRecs.filter((r) => r.status === 'Present').length;
      const halfDays = hrRecs.filter((r) => r.status === 'Half Day').length;
      const absentDays = computeMonthlyAbsentDays(hr, hrRecs, targetMonth, todayDate);
      const totalMinutes = hrRecs.reduce((s, r) => s + (Number(r.totalMinutes) || 0), 0);
      const todayBreakInfo = summarizeRecordBreaks(dayRec);
      const openTodayBreak = todayBreakInfo.breaks.find((b) => b.startAt && !b.endAt) || null;
      const todayActiveBreak = (isCheckedInNow && (dayRec?.activeBreak?.startAt || openTodayBreak))
        ? (dayRec?.activeBreak?.startAt ? dayRec.activeBreak : { type: openTodayBreak.type, startAt: openTodayBreak.startAt })
        : null;
      let resolvedDayStatus = 'Not Logged In';
      if (isCheckedInNow) resolvedDayStatus = 'Checked In';
      else if (isCheckedOutNow) {
        if (!isViewingToday && dayRec?.status && ['Absent', 'Half Day', 'Leave'].includes(dayRec.status)) {
          resolvedDayStatus = dayRec.status;
        } else if (dayRec?.autoLoggedOut || dayRec?.status === 'Absent') {
          resolvedDayStatus = 'Absent';
        } else if (dayRec?.status === 'Half Day') {
          resolvedDayStatus = 'Half Day';
        } else {
          resolvedDayStatus = 'Checked Out';
        }
      } else if (dayRec?.status) {
        resolvedDayStatus = dayRec.status;
      }

      return {
        hrId: hr.id,
        name: hr.name,
        role: hr.role,
        branch: hr.branch || (hr.role === 'wfh_hr' ? 'Work From Home' : ''),
        referralCode: hr.referralCode || '',
        profilePhoto: hr.profilePhoto || '',
        todayStatus: resolvedDayStatus,
        autoLoggedOut: Boolean(dayRec?.autoLoggedOut),
        todayCheckInAt: dayRec?.checkInAt || '',
        todayCheckInPhotoUrl: dayRec?.checkInPhotoUrl || '',
        todayCheckInLat: dayRec?.checkInLat ?? null,
        todayCheckInLng: dayRec?.checkInLng ?? null,
        todayCheckInAddress: dayRec?.checkInAddress || '',
        todayCheckOutAt: dayRec?.checkOutAt || '',
        todayCheckOutPhotoUrl: dayRec?.checkOutPhotoUrl || '',
        todayCheckOutLat: dayRec?.checkOutLat ?? null,
        todayCheckOutLng: dayRec?.checkOutLng ?? null,
        todayCheckOutAddress: dayRec?.checkOutAddress || '',
        todayMinutes: dayRec?.totalMinutes || 0,
        todayActiveBreak,
        todayBreakMinutes: todayBreakInfo.breakMinutes,
        todayLunchMinutes: todayBreakInfo.lunchMinutes,
        todayTotalBreakMinutes: todayBreakInfo.totalBreakMinutes,
        todayBreaks: todayBreakInfo.breaks,
        presentDays,
        halfDays,
        absentDays,
        effectiveDays: presentDays + halfDays * 0.5,
        totalMinutes
      };
    });

    res.json({
      todayDate,
      activeDay: targetDay,
      selectedDate: date ? String(date).trim() : '',
      month: targetMonth,
      records: filteredRecords,
      hrSummaries,
      stats: {
        totalHrs: scopedHrs.length,
        checkedInToday: hrSummaries.filter((h) => h.todayStatus === 'Checked In').length,
        onBreakToday: hrSummaries.filter((h) => Boolean(h.todayActiveBreak)).length,
        checkedOutToday: hrSummaries.filter((h) => h.todayStatus === 'Checked Out').length,
        notLoggedInToday: hrSummaries.filter((h) => h.todayStatus === 'Not Logged In').length
      }
    });
  } catch (err) {
    console.error('Error listing attendance:', err);
    res.status(500).json({ error: 'Failed to list attendance records.' });
  }
});

// GET /api/hr-ops/attendance/access-list - Admin list of all employees + Attendance Access toggle state
router.get('/attendance/access-list', async (req, res) => {
  try {
    const { branch, roleGroup } = req.query;
    const rolesList = getRolesListByGroup(roleGroup, false);
    const [allHrs, attAgg] = await Promise.all([
      UserModel.find({ role: { $in: rolesList }, approvalStatus: { $ne: 'rejected' } })
        .select('id name role branch referralCode designation canAccessAttendance hrPayType email')
        .lean(),
      AttendanceModel.aggregate([
        { $group: { _id: '$hrId', logsCount: { $sum: 1 }, lastLogDate: { $max: '$date' } } }
      ])
    ]);

    const logMap = new Map();
    (attAgg || []).forEach((item) => {
      if (item?._id) {
        logMap.set(String(item._id), {
          logsCount: item.logsCount || 0,
          lastLogDate: item.lastLogDate || ''
        });
      }
    });

    const branchNorm = branch && String(branch).toLowerCase() !== 'all'
      ? normalizeBranchName(branch).toLowerCase()
      : null;

    const employees = allHrs
      .filter((h) => h.name !== '__FOLLOW_UP_HR_MARKER__' && !String(h.email || '').startsWith('fu_'))
      .filter((h) => !branchNorm || normalizeBranchName(h.branch).toLowerCase() === branchNorm)
      .map((h) => {
        const stats = logMap.get(String(h.id)) || { logsCount: 0, lastLogDate: '' };
        return {
          hrId: h.id,
          name: h.name,
          role: h.role,
          branch: normalizeBranchName(h.branch) || (h.role === 'wfh_hr' ? 'Work From Home' : ''),
          referralCode: h.referralCode || '',
          designation: h.designation || formatAutoLogoutRoleLabel(h.role),
          hrPayType: h.hrPayType === 'salary' ? 'salary' : 'training',
          canAccessAttendance: Boolean(h.canAccessAttendance),
          logsCount: stats.logsCount,
          lastLogDate: stats.lastLogDate
        };
      })
      .sort((a, b) => {
        if (a.canAccessAttendance !== b.canAccessAttendance) return a.canAccessAttendance ? -1 : 1;
        return String(a.name || '').localeCompare(String(b.name || ''));
      });

    res.json({
      employees,
      enabledCount: employees.filter((e) => e.canAccessAttendance).length,
      totalCount: employees.length
    });
  } catch (err) {
    console.error('Error loading attendance access list:', err);
    res.status(500).json({ error: 'Failed to load attendance access list.' });
  }
});

// PUT /api/hr-ops/attendance/access - Admin toggle/bulk-update canAccessAttendance
router.put('/attendance/access', async (req, res) => {
  try {
    const { hrId, canAccessAttendance, updates } = req.body || {};
    const list = Array.isArray(updates)
      ? updates
      : (hrId !== undefined ? [{ hrId, canAccessAttendance }] : []);

    if (list.length === 0) {
      return res.status(400).json({ error: 'No attendance access updates provided.' });
    }

    const bulkOps = list
      .filter((item) => item && item.hrId)
      .map((item) => ({
        updateOne: {
          filter: { $or: [{ id: String(item.hrId) }, { referralCode: String(item.hrId) }] },
          update: { $set: { canAccessAttendance: Boolean(item.canAccessAttendance) } }
        }
      }));

    if (bulkOps.length > 0) {
      await UserModel.bulkWrite(bulkOps);
      invalidateDBCache();
    }

    res.json({ success: true, updatedCount: bulkOps.length });
  } catch (err) {
    console.error('Error updating attendance access:', err);
    res.status(500).json({ error: 'Failed to update attendance access.' });
  }
});

// POST /api/hr-ops/attendance/manual - Admin / BM mark or update attendance for a date
router.post('/attendance/manual', async (req, res) => {
  try {
    const { hrId, date, status, checkInAt, checkOutAt, note, workMode, updatedBy } = req.body;
    if (!hrId || !date) return res.status(400).json({ error: 'hrId and date are required.' });

    const hrUser = await resolveHrUser(hrId);
    if (hrUser && !hrUser.canAccessAttendance) {
      return res.status(403).json({
        error: 'Attendance access is not enabled for your account. Contact Admin.',
        code: 'ATTENDANCE_ACCESS_DENIED'
      });
    }
    const canonicalHrId = hrUser?.id || String(hrId);
    const month = String(date).slice(0, 7);
    const nowIso = new Date().toISOString();

    let totalMinutes = 0;
    if (checkInAt && checkOutAt) {
      const diff = Math.round((new Date(checkOutAt).getTime() - new Date(checkInAt).getTime()) / 60000);
      if (diff > 0) totalMinutes = diff;
    }

    const resolvedManualStatus = status || 'Present';
    const clearAutoFlag = ['Present', 'Half Day', 'Work From Home'].includes(resolvedManualStatus);
    const updated = await AttendanceModel.findOneAndUpdate(
      { hrId: canonicalHrId, date },
      {
        $set: {
          hrId: canonicalHrId,
          hrName: hrUser?.name || req.body.hrName || 'HR Executive',
          hrRole: hrUser?.role || 'hr',
          referralCode: hrUser?.referralCode || '',
          branch: normalizeBranchName(hrUser?.branch || ''),
          date,
          month,
          status: resolvedManualStatus,
          ...(clearAutoFlag ? { autoLoggedOut: false, penaltyCleared: true } : {}),
          checkInAt: checkInAt !== undefined ? checkInAt : nowIso,
          checkOutAt: checkOutAt !== undefined ? checkOutAt : '',
          ...(totalMinutes > 0 ? { totalMinutes } : {}),
          workMode: workMode || (hrUser?.role === 'wfh_hr' ? 'Work From Home' : 'Office'),
          note: note || '',
          updatedBy: updatedBy || 'Admin',
          updatedAt: nowIso
        },
        $setOnInsert: {
          id: `att_${canonicalHrId}_${date}`,
          createdAt: nowIso
        }
      },
      { upsert: true, new: true }
    );

    if (clearAutoFlag) {
      const clearIds = Array.from(new Set([canonicalHrId, String(hrId), hrUser?._id ? String(hrUser._id) : '', hrUser?.referralCode].filter(Boolean)));
      await clearPriorAutoLogoutPenalties(clearIds, date, nowIso);
    }

    res.json({ success: true, record: updated });
  } catch (err) {
    console.error('Manual attendance error:', err);
    res.status(500).json({ error: 'Failed to save attendance record.' });
  }
});

// PUT /api/hr-ops/attendance/:id
router.put('/attendance/:id', async (req, res) => {
  try {
    const { status, note, checkInAt, checkOutAt, updatedBy } = req.body;
    const record = await AttendanceModel.findOne(buildIdQuery(req.params.id));
    if (!record) return res.status(404).json({ error: 'Attendance record not found.' });

    if (status) {
      record.status = status;
      if (['Present', 'Half Day', 'Work From Home'].includes(status)) {
        record.autoLoggedOut = false;
        record.penaltyCleared = true;
      }
    }
    if (note !== undefined) record.note = note;
    if (checkInAt !== undefined) record.checkInAt = checkInAt;
    if (checkOutAt !== undefined) record.checkOutAt = checkOutAt;
    if (record.checkInAt && record.checkOutAt) {
      const diff = Math.round((new Date(record.checkOutAt).getTime() - new Date(record.checkInAt).getTime()) / 60000);
      if (!isNaN(diff) && diff >= 0) record.totalMinutes = diff;
    }
    const nowIso = new Date().toISOString();
    record.updatedBy = updatedBy || 'Admin';
    record.updatedAt = nowIso;
    await record.save();
    if (['Present', 'Half Day', 'Work From Home'].includes(record.status)) {
      const hrUser = await resolveHrUser(record.hrId);
      const clearIds = Array.from(new Set([record.hrId, hrUser?.id, hrUser?._id ? String(hrUser._id) : '', hrUser?.referralCode].filter(Boolean)));
      await clearPriorAutoLogoutPenalties(clearIds, record.date, nowIso);
    }
    res.json({ success: true, record });
  } catch (err) {
    console.error('Error updating attendance:', err);
    res.status(500).json({ error: 'Failed to update attendance.' });
  }
});

// ==========================================
// 2. HR SALARY CALCULATION ROUTES
// ==========================================

// PUT /api/hr-ops/salary/base-salary/:hrId
router.put('/salary/base-salary/:hrId', async (req, res) => {
  try {
    const { baseSalary, monthlyWorkingDays } = req.body;
    const hrUser = await resolveHrUser(req.params.hrId);
    if (!hrUser) return res.status(404).json({ error: 'HR user not found.' });

    const updateSet = {};
    if (baseSalary !== undefined) updateSet.baseSalary = Math.max(0, Number(baseSalary) || 0);
    if (monthlyWorkingDays !== undefined) updateSet.monthlyWorkingDays = Math.max(1, Number(monthlyWorkingDays) || 26);

    const updated = await UserModel.findOneAndUpdate(
      { id: hrUser.id },
      { $set: updateSet },
      { new: true }
    ).lean();
    invalidateDBCache();
    res.json({ success: true, user: updated });
  } catch (err) {
    console.error('Error updating base salary:', err);
    res.status(500).json({ error: 'Failed to update base salary.' });
  }
});

// GET /api/hr-ops/salary/calculate?month=YYYY-MM&branch=all&hrId=...
router.get('/salary/calculate', async (req, res) => {
  try {
    const { month, branch, hrId, roleGroup } = req.query;
    const { month: currentMonth } = getIstDateInfo();
    const targetMonth = month || currentMonth;

    const rolesList = getRolesListByGroup(roleGroup, Boolean(hrId));
    const userFilter = { role: { $in: rolesList }, approvalStatus: { $ne: 'rejected' } };
    const allHrs = await UserModel.find(userFilter).lean();

    const cleanHrs = allHrs.filter(
      (h) => h.name !== '__FOLLOW_UP_HR_MARKER__' && !String(h.email || '').startsWith('fu_')
    );
    const branchNorm = branch && String(branch).toLowerCase() !== 'all'
      ? normalizeBranchName(branch).toLowerCase()
      : null;

    const scopedHrs = cleanHrs.filter((h) => {
      if (hrId && h.id !== hrId && String(h._id) !== hrId && String(h.referralCode || '') !== hrId) return false;
      if (branchNorm && normalizeBranchName(h.branch).toLowerCase() !== branchNorm) return false;
      return true;
    });

    const scopedHrIds = scopedHrs.map((h) => h.id);
    const scopedRefCodes = scopedHrs.map((h) => String(h.referralCode || '').trim()).filter(Boolean);
    const attQuery = hrId
      ? { month: targetMonth, hrId: { $in: Array.from(new Set([...scopedHrIds, String(hrId)])) } }
      : { month: targetMonth };
    const salQuery = hrId
      ? { month: targetMonth, hrId: { $in: Array.from(new Set([...scopedHrIds, String(hrId)])) } }
      : { month: targetMonth };
    const appQuery = {
      status: { $regex: /closed|joined|hired|convert/i },
      ...(hrId && scopedRefCodes.length > 0
        ? { referredBy: { $in: scopedRefCodes.map((c) => new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')) } }
        : hrId
          ? { _id: null }
          : {})
    };

    const [monthAttendances, savedSalaries, allApps, jobsList] = await Promise.all([
      AttendanceModel.find(attQuery).select('hrId status totalMinutes').lean(),
      SalaryRecordModel.find(salQuery).lean(),
      ApplicationModel.find(appQuery).select('referredBy status incentiveAmount paymentAmount jobId jobTitle companyName closedAt joinedAt selectedAt updatedAt appliedAt createdAt').lean(),
      JobModel.find({}).select('id title companyName isFicFlow hrIncentivePaid hrIncentiveFree').lean()
    ]);

    const calendarDays = getCalendarDaysInMonth(targetMonth);
    const records = scopedHrs.map((hr) => {
      const saved = savedSalaries.find((s) => s.hrId === hr.id) || null;
      const hrAtt = monthAttendances.filter((a) => a.hrId === hr.id);
      const presentDays = hrAtt.filter((a) => a.status === 'Present').length;
      const halfDays = hrAtt.filter((a) => a.status === 'Half Day').length;
      const absentDays = hrAtt.filter((a) => a.status === 'Absent').length;
      const totalMinutes = hrAtt.reduce((s, a) => s + (Number(a.totalMinutes) || 0), 0);
      const effectiveDays = presentDays + halfDays * 0.5;

      const baseSalary = saved?.baseSalary !== undefined && saved.baseSalary !== null
        ? Number(saved.baseSalary) || 0
        : (Number(hr.baseSalary) || 0);
      const workingDays = Math.max(1, Number(saved?.workingDays || calendarDays));
      const perDayRate = baseSalary > 0 ? baseSalary / workingDays : 0;
      const proratedBaseSalary = Math.round(perDayRate * effectiveDays);

      // Compute closed applications & earned incentives in targetMonth
      const refCode = String(hr.referralCode || '').toLowerCase().trim();
      let earnedIncentives = 0;
      let closedAppsCount = 0;

      if (refCode) {
        allApps.forEach((app) => {
          if (String(app.referredBy || '').toLowerCase().trim() !== refCode) return;
          if (!isClosedAppForIncentive(app)) return;
          const dateStr = app.closedAt || app.joinedAt || app.selectedAt || app.updatedAt || app.appliedAt || app.createdAt;
          if (!dateStr) return;
          const appMonth = getIstDateInfo(dateStr).month;
          if (appMonth !== targetMonth) return;
          closedAppsCount += 1;
          if (!isSalaryModeActiveForDate(hr, dateStr)) {
            earnedIncentives += getAppIncentiveAmount(app, jobsList);
          }
        });
      }

      const finalIncentives = saved?.earnedIncentivesOverride !== undefined && saved?.earnedIncentivesOverride !== null
        ? Number(saved.earnedIncentivesOverride) || 0
        : earnedIncentives;
      const bonus = Number(saved?.bonus) || 0;
      const deductions = Number(saved?.deductions) || 0;
      const netSalary = Math.max(0, Math.round(proratedBaseSalary + finalIncentives + bonus - deductions));

      return {
        id: saved?.id || `sal_${hr.id}_${targetMonth}`,
        hrId: hr.id,
        hrName: hr.name,
        hrRole: hr.role,
        branch: hr.branch || (hr.role === 'wfh_hr' ? 'Work From Home' : ''),
        referralCode: hr.referralCode || '',
        profilePhoto: hr.profilePhoto || '',
        hrPayType: hr.hrPayType === 'salary' ? 'salary' : 'training',
        salaryModeChangedAt: hr.salaryModeChangedAt || null,
        month: targetMonth,
        baseSalary,
        workingDays,
        presentDays,
        halfDays,
        absentDays,
        effectiveDays,
        totalMinutes,
        perDayRate: Math.round(perDayRate),
        proratedBaseSalary,
        closedAppsCount,
        earnedIncentives: finalIncentives,
        autoCalculatedIncentives: earnedIncentives,
        bonus,
        deductions,
        deductionReason: saved?.deductionReason || '',
        netSalary,
        status: saved?.status || 'Pending',
        paidAt: saved?.paidAt || '',
        paymentMode: saved?.paymentMode || '',
        paymentRef: saved?.paymentRef || '',
        notes: saved?.notes || '',
        updatedBy: saved?.updatedBy || ''
      };
    });

    const summary = {
      hrCount: records.length,
      totalBaseSalary: records.reduce((s, r) => s + r.baseSalary, 0),
      totalProratedBase: records.reduce((s, r) => s + r.proratedBaseSalary, 0),
      totalIncentives: records.reduce((s, r) => s + r.earnedIncentives, 0),
      totalBonus: records.reduce((s, r) => s + r.bonus, 0),
      totalDeductions: records.reduce((s, r) => s + r.deductions, 0),
      totalNetSalary: records.reduce((s, r) => s + r.netSalary, 0),
      paidCount: records.filter((r) => r.status === 'Paid').length,
      pendingCount: records.filter((r) => r.status !== 'Paid').length
    };

    res.json({ month: targetMonth, summary, records });
  } catch (err) {
    console.error('Error calculating salary:', err);
    res.status(500).json({ error: 'Failed to calculate HR salaries.' });
  }
});

// POST /api/hr-ops/salary/save
router.post('/salary/save', async (req, res) => {
  try {
    const {
      hrId,
      month,
      baseSalary,
      workingDays,
      presentDays,
      halfDays,
      earnedIncentives,
      bonus,
      deductions,
      deductionReason,
      proratedBaseSalary,
      netSalary,
      status,
      paymentMode,
      paymentRef,
      notes,
      updatedBy,
      updateUserBaseSalary
    } = req.body;

    if (!hrId || !month) {
      return res.status(400).json({ error: 'hrId and month are required.' });
    }

    const hrUser = await resolveHrUser(hrId);
    if (hrUser && !hrUser.canAccessAttendance) {
      return res.status(403).json({
        error: 'Attendance access is not enabled for your account. Contact Admin.',
        code: 'ATTENDANCE_ACCESS_DENIED'
      });
    }
    const canonicalHrId = hrUser?.id || String(hrId);

    if (updateUserBaseSalary !== false && baseSalary !== undefined) {
      await UserModel.updateOne(
        { id: canonicalHrId },
        {
          $set: {
            baseSalary: Math.max(0, Number(baseSalary) || 0)
          }
        }
      );
      invalidateDBCache();
    }

    const nowIso = new Date().toISOString();
    const effDays = (Number(presentDays) || 0) + (Number(halfDays) || 0) * 0.5;
    const cleanBase = Math.max(0, Number(baseSalary) || 0);
    const cleanWorkDays = Math.max(1, Number(workingDays) || getCalendarDaysInMonth(month));
    const calcProrated = proratedBaseSalary !== undefined
      ? Number(proratedBaseSalary) || 0
      : Math.round((cleanBase / cleanWorkDays) * effDays);
    const cleanIncentives = Math.max(0, Number(earnedIncentives) || 0);
    const cleanBonus = Math.max(0, Number(bonus) || 0);
    const cleanDeductions = Math.max(0, Number(deductions) || 0);
    const calcNet = netSalary !== undefined
      ? Math.max(0, Number(netSalary) || 0)
      : Math.max(0, Math.round(calcProrated + cleanIncentives + cleanBonus - cleanDeductions));

    const recordId = `sal_${canonicalHrId}_${month}`;
    const saved = await SalaryRecordModel.findOneAndUpdate(
      { hrId: canonicalHrId, month },
      {
        $set: {
          hrId: canonicalHrId,
          hrName: hrUser?.name || req.body.hrName || '',
          hrRole: hrUser?.role || 'hr',
          referralCode: hrUser?.referralCode || '',
          branch: hrUser?.branch || '',
          month,
          baseSalary: cleanBase,
          workingDays: cleanWorkDays,
          presentDays: Number(presentDays) || 0,
          halfDays: Number(halfDays) || 0,
          earnedIncentives: cleanIncentives,
          bonus: cleanBonus,
          deductions: cleanDeductions,
          deductionReason: deductionReason || '',
          proratedBaseSalary: calcProrated,
          netSalary: calcNet,
          status: status || 'Pending',
          paidAt: status === 'Paid' ? (req.body.paidAt || nowIso) : '',
          paymentMode: paymentMode || '',
          paymentRef: paymentRef || '',
          notes: notes || '',
          updatedBy: updatedBy || 'Admin',
          updatedAt: nowIso
        },
        $setOnInsert: {
          id: recordId,
          createdAt: nowIso
        }
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, record: saved });
  } catch (err) {
    console.error('Error saving salary record:', err);
    res.status(500).json({ error: 'Failed to save salary record.' });
  }
});

// ==========================================
// 3. OFFICE EXPENSES ROUTES
// ==========================================

// GET /api/hr-ops/expenses?month=YYYY-MM&branch=all&status=all&entryType=all&addedById=...
router.get('/expenses', async (req, res) => {
  try {
    const { month, branch, status, addedById, category, entryType } = req.query;
    const allExpenses = await ExpenseModel.find({}).sort({ expenseDate: -1, createdAt: -1 }).lean();

    let filtered = allExpenses.map((e) => ({
      ...e,
      entryType: String(e.entryType || 'expense').toLowerCase() === 'income' ? 'income' : 'expense'
    }));
    if (month && String(month).toLowerCase() !== 'all') {
      filtered = filtered.filter((e) => e.month === month || String(e.expenseDate || '').startsWith(month));
    }
    if (branch && String(branch).toLowerCase() !== 'all') {
      const targetNorm = normalizeBranchName(branch).toLowerCase();
      filtered = filtered.filter((e) => normalizeBranchName(e.branch).toLowerCase() === targetNorm);
    }
    if (status && String(status).toLowerCase() !== 'all') {
      filtered = filtered.filter((e) => String(e.status || '').toLowerCase() === String(status).toLowerCase());
    }
    if (category && String(category).toLowerCase() !== 'all') {
      filtered = filtered.filter((e) => String(e.category || '').toLowerCase() === String(category).toLowerCase());
    }
    if (entryType && String(entryType).toLowerCase() !== 'all') {
      const wantedType = String(entryType).toLowerCase() === 'income' ? 'income' : 'expense';
      filtered = filtered.filter((e) => e.entryType === wantedType);
    }
    if (addedById) {
      filtered = filtered.filter((e) => e.addedById === addedById);
    }

    const incomeEntries = filtered.filter((e) => e.entryType === 'income' && e.status !== 'Rejected');
    const expenseEntries = filtered.filter((e) => e.entryType !== 'income' && e.status !== 'Rejected');

    const totalIncome = incomeEntries.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const totalExpense = expenseEntries.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const netBalance = totalIncome - totalExpense;

    const totalAmount = totalExpense;
    const approvedAmount = filtered
      .filter((e) => ['Approved', 'Paid'].includes(e.status))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const pendingAmount = filtered
      .filter((e) => e.status === 'Pending')
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const paidAmount = filtered
      .filter((e) => e.status === 'Paid')
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);

    res.json({
      expenses: filtered,
      stats: {
        count: filtered.length,
        incomeCount: incomeEntries.length,
        expenseCount: expenseEntries.length,
        totalIncome,
        totalExpense,
        netBalance,
        totalAmount,
        approvedAmount,
        pendingAmount,
        paidAmount,
        pendingCount: filtered.filter((e) => e.status === 'Pending').length
      }
    });
  } catch (err) {
    console.error('Error fetching expenses:', err);
    res.status(500).json({ error: 'Failed to fetch expenses.' });
  }
});

// POST /api/hr-ops/expenses
router.post('/expenses', async (req, res) => {
  try {
    const {
      entryType,
      title,
      category,
      amount,
      expenseDate,
      branch,
      paymentMode,
      description,
      receiptImage,
      addedById,
      addedByName,
      addedByRole,
      status
    } = req.body;

    if (!title || !amount) {
      return res.status(400).json({ error: 'Title and amount are required.' });
    }

    const normalizedType = String(entryType || 'expense').toLowerCase() === 'income' ? 'income' : 'expense';
    const { date: todayDate } = getIstDateInfo();
    const finalDate = expenseDate || todayDate;
    const finalMonth = String(finalDate).slice(0, 7);
    const receiptUrl = receiptImage ? saveBase64Receipt(receiptImage) : '';
    const isAdminOrBm = ['admin', 'branch_manager'].includes(String(addedByRole || '').toLowerCase());
    const nowIso = new Date().toISOString();

    const doc = await ExpenseModel.create({
      id: `exp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      entryType: normalizedType,
      title: String(title).trim(),
      category: category || (normalizedType === 'income' ? 'Candidate Fee' : 'Office Supplies'),
      amount: Math.max(0, Number(amount) || 0),
      expenseDate: finalDate,
      month: finalMonth,
      branch: normalizeBranchName(branch || (addedByRole === 'wfh_hr' ? 'Work From Home' : 'Krishnagiri')),
      paymentMode: paymentMode || 'Cash',
      description: description || '',
      receiptUrl,
      addedById: addedById || '',
      addedByName: addedByName || 'Staff',
      addedByRole: addedByRole || 'hr',
      status: status || (isAdminOrBm ? 'Approved' : 'Pending'),
      reviewedBy: isAdminOrBm ? (addedByName || 'Admin') : '',
      reviewedAt: isAdminOrBm ? nowIso : '',
      createdAt: nowIso,
      updatedAt: nowIso
    });

    if (!isAdminOrBm) {
      const emoji = normalizedType === 'income' ? '💰' : '🧾';
      const label = normalizedType === 'income' ? 'Office Income' : 'Office Expense';
      sendAdminPushNotification({
        title: `${emoji} New ${label}: ₹${doc.amount}`,
        body: `${doc.title} (${doc.category}) by ${doc.addedByName}${doc.branch ? ` • ${doc.branch}` : ''}`,
        data: {
          type: 'office_expense',
          expenseId: String(doc.id),
          branch: doc.branch || ''
        }
      }).catch((err) => console.error('FCM notify expense error:', err));
    }

    res.status(201).json({ success: true, expense: doc });
  } catch (err) {
    console.error('Error creating expense:', err);
    res.status(500).json({ error: 'Failed to add entry.' });
  }
});

// PUT /api/hr-ops/expenses/:id
router.put('/expenses/:id', async (req, res) => {
  try {
    const expense = await ExpenseModel.findOne(buildIdQuery(req.params.id));
    if (!expense) return res.status(404).json({ error: 'Entry not found.' });

    const {
      entryType,
      title,
      category,
      amount,
      expenseDate,
      branch,
      paymentMode,
      description,
      receiptImage,
      status,
      reviewedBy,
      rejectionReason
    } = req.body;

    if (entryType !== undefined) {
      expense.entryType = String(entryType).toLowerCase() === 'income' ? 'income' : 'expense';
    }
    if (title !== undefined) expense.title = String(title).trim();
    if (category !== undefined) expense.category = category;
    if (amount !== undefined) expense.amount = Math.max(0, Number(amount) || 0);
    if (expenseDate !== undefined) {
      expense.expenseDate = expenseDate;
      expense.month = String(expenseDate).slice(0, 7);
    }
    if (branch !== undefined) expense.branch = normalizeBranchName(branch);
    if (paymentMode !== undefined) expense.paymentMode = paymentMode;
    if (description !== undefined) expense.description = description;
    if (receiptImage) expense.receiptUrl = saveBase64Receipt(receiptImage);
    if (status !== undefined) {
      expense.status = status;
      expense.reviewedBy = reviewedBy || 'Admin';
      expense.reviewedAt = new Date().toISOString();
    }
    if (rejectionReason !== undefined) expense.rejectionReason = rejectionReason;
    expense.updatedAt = new Date().toISOString();

    await expense.save();
    res.json({ success: true, expense });
  } catch (err) {
    console.error('Error updating expense:', err);
    res.status(500).json({ error: 'Failed to update expense.' });
  }
});

// DELETE /api/hr-ops/expenses/:id
router.delete('/expenses/:id', async (req, res) => {
  try {
    const deleted = await ExpenseModel.findOneAndDelete(buildIdQuery(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'Expense not found.' });
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting expense:', err);
    res.status(500).json({ error: 'Failed to delete expense.' });
  }
});

// ==========================================
// 4. AUTO-LOGOUT UNLOCK REQUESTS (HALF-DAY 1 PM+ APPROVAL)
// ==========================================

// POST /api/hr-ops/attendance/unlock-request
router.post('/attendance/unlock-request', async (req, res) => {
  try {
    const {
      hrId,
      hrName,
      hrRole,
      branch,
      referralCode,
      letterPhotoBase64,
      emailProofBase64,
      emailNote,
      reason
    } = req.body;
    if (!hrId) return res.status(400).json({ error: 'hrId is required.' });
    if (!letterPhotoBase64) return res.status(400).json({ error: 'Branch Manager signed letter photo is required.' });
    if (!emailProofBase64) return res.status(400).json({ error: 'Email sent proof photo/screenshot is required.' });

    const hrUser = await resolveHrUser(hrId);
    if (hrUser && !hrUser.canAccessAttendance) {
      return res.status(403).json({
        error: 'Attendance access is not enabled for your account. Contact Admin.',
        code: 'ATTENDANCE_ACCESS_DENIED'
      });
    }
    const canonicalHrId = hrUser?.id || String(hrId);
    const { date: todayDate } = getIstDateInfo();
    const idCandidates = Array.from(new Set([
      canonicalHrId,
      String(hrId),
      hrUser?._id ? String(hrUser._id) : '',
      hrUser?.referralCode
    ].filter(Boolean)));

    const lockState = await getEmployeeAutoLogoutLockState(idCandidates, todayDate);
    if (!lockState.isLocked || !lockState.autoLogoutAttendanceId) {
      return res.status(400).json({ error: 'No pending auto-logout penalty lock found for your account.' });
    }

    const existing = lockState.unlockRequest;
    if (existing && ['pending_bm', 'pending_admin', 'approved'].includes(existing.status)) {
      return res.status(400).json({
        error: existing.status === 'approved'
          ? 'Your unlock request is already approved! Check-In opens at 1:00 PM IST.'
          : 'An unlock request is already pending review.',
        request: existing
      });
    }

    const letterPhotoUrl = saveBase64AttendancePhoto(letterPhotoBase64);
    const emailProofUrl = saveBase64AttendancePhoto(emailProofBase64);
    const resolvedRole = hrUser?.role || hrRole || 'hr';
    const resolvedName = hrUser?.name || hrName || 'Employee';
    const resolvedBranch = normalizeBranchName(
      hrUser?.branch || branch || (resolvedRole === 'wfh_hr' ? 'Work From Home' : '')
    );
    const initialStatus = resolvedRole === 'branch_manager' ? 'pending_admin' : 'pending_bm';
    const nowIso = new Date().toISOString();

    const doc = await AttendanceUnlockRequestModel.create({
      id: `unlock_${canonicalHrId}_${lockState.autoLogoutDate}_${Date.now()}`,
      hrId: canonicalHrId,
      hrName: resolvedName,
      hrRole: resolvedRole,
      referralCode: hrUser?.referralCode || referralCode || '',
      branch: resolvedBranch,
      autoLogoutAttendanceId: lockState.autoLogoutAttendanceId,
      autoLogoutDate: lockState.autoLogoutDate,
      autoLogoutReportSubmitted: lockState.autoLogoutReportSubmitted,
      letterPhotoUrl,
      emailProofUrl,
      emailNote: String(emailNote || '').trim(),
      reason: String(reason || '').trim(),
      status: initialStatus,
      createdAt: nowIso,
      updatedAt: nowIso
    });

    const roleLabel = formatAutoLogoutRoleLabel(resolvedRole);
    if (initialStatus === 'pending_admin') {
      sendAdminPushNotification({
        title: `🔓 Check-In Access Request: ${resolvedName}`,
        body: `${roleLabel}${resolvedBranch ? ` • ${resolvedBranch}` : ''} uploaded signed letter & email proof (${lockState.autoLogoutDate} auto-logout). Grant Half-Day Check-In access?`,
        data: {
          type: 'attendance_unlock_admin_request',
          requestId: doc.id,
          hrId: canonicalHrId,
          date: lockState.autoLogoutDate
        }
      }).catch((err) => console.error('FCM unlock notify error:', err));
    } else {
      sendAdminPushNotification({
        title: `📄 Auto-Logout Letter Submitted: ${resolvedName}`,
        body: `${roleLabel}${resolvedBranch ? ` • ${resolvedBranch}` : ''} uploaded BM-signed letter & email proof for ${lockState.autoLogoutDate}. Pending Branch Manager approval.`,
        data: {
          type: 'attendance_unlock_submitted',
          requestId: doc.id,
          hrId: canonicalHrId,
          date: lockState.autoLogoutDate
        }
      }).catch((err) => console.error('FCM unlock submit notify error:', err));
    }

    res.json({ success: true, request: doc });
  } catch (err) {
    console.error('Error submitting attendance unlock request:', err);
    res.status(500).json({ error: 'Failed to submit unlock request.' });
  }
});

// GET /api/hr-ops/attendance/unlock-requests?branch=...&status=...&hrId=...
router.get('/attendance/unlock-requests', async (req, res) => {
  try {
    const { branch, status, hrId } = req.query;
    const query = {};
    if (hrId) query.hrId = String(hrId);
    if (status && status !== 'all') query.status = String(status);

    let list = await AttendanceUnlockRequestModel.find(query).sort({ createdAt: -1 }).limit(100).lean();
    if (branch && String(branch).toLowerCase() !== 'all') {
      const targetBranch = normalizeBranchName(branch).toLowerCase();
      list = list.filter((r) => normalizeBranchName(r.branch).toLowerCase() === targetBranch);
    }

    const pendingBmCount = list.filter((r) => r.status === 'pending_bm').length;
    const pendingAdminCount = list.filter((r) => r.status === 'pending_admin').length;
    const approvedCount = list.filter((r) => r.status === 'approved').length;

    res.json({
      requests: list,
      counts: {
        pendingBm: pendingBmCount,
        pendingAdmin: pendingAdminCount,
        approved: approvedCount,
        totalPending: pendingBmCount + pendingAdminCount
      }
    });
  } catch (err) {
    console.error('Error listing attendance unlock requests:', err);
    res.status(500).json({ error: 'Failed to load unlock requests.' });
  }
});

// PUT /api/hr-ops/attendance/unlock-requests/:id/bm-approve
router.put('/attendance/unlock-requests/:id/bm-approve', async (req, res) => {
  try {
    const { approvedBy, note } = req.body;
    const doc = await AttendanceUnlockRequestModel.findOne(buildIdQuery(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Unlock request not found.' });
    if (doc.status !== 'pending_bm') {
      return res.status(400).json({ error: `Cannot BM-approve request in status "${doc.status}".` });
    }

    const nowIso = new Date().toISOString();
    const bmName = approvedBy || 'Branch Manager';
    doc.status = 'pending_admin';
    doc.bmApprovedBy = bmName;
    doc.bmApprovedAt = nowIso;
    if (note !== undefined) doc.bmNote = String(note).trim();
    doc.updatedAt = nowIso;
    await doc.save();

    const roleLabel = formatAutoLogoutRoleLabel(doc.hrRole);
    sendAdminPushNotification({
      title: `🔓 Approve Check-In Access? ${doc.hrName}`,
      body: `${doc.hrName} (${roleLabel}${doc.branch ? ` • ${doc.branch}` : ''}) sent email & signed letter. Branch Manager (${bmName}) approved! Grant Half-Day (1 PM) attendance access.`,
      data: {
        type: 'attendance_unlock_admin_request',
        requestId: doc.id,
        hrId: doc.hrId,
        date: doc.autoLogoutDate
      }
    }).catch((err) => console.error('FCM BM-approve notify error:', err));

    res.json({ success: true, message: 'Approved by Branch Manager & sent to Super Admin.', request: doc });
  } catch (err) {
    console.error('Error BM approving unlock request:', err);
    res.status(500).json({ error: 'Failed to approve unlock request.' });
  }
});

// PUT /api/hr-ops/attendance/unlock-requests/:id/admin-approve
router.put('/attendance/unlock-requests/:id/admin-approve', async (req, res) => {
  try {
    const { approvedBy, note } = req.body;
    const doc = await AttendanceUnlockRequestModel.findOne(buildIdQuery(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Unlock request not found.' });
    if (!['pending_bm', 'pending_admin'].includes(doc.status)) {
      return res.status(400).json({ error: `Request is already "${doc.status}".` });
    }

    const nowIso = new Date().toISOString();
    const adminName = approvedBy || 'Super Admin';
    if (!doc.bmApprovedBy) {
      doc.bmApprovedBy = `${adminName} (Admin Override)`;
      doc.bmApprovedAt = nowIso;
    }
    doc.status = 'approved';
    doc.adminApprovedBy = adminName;
    doc.adminApprovedAt = nowIso;
    if (note !== undefined) doc.adminNote = String(note).trim();
    doc.updatedAt = nowIso;
    await doc.save();

    res.json({ success: true, message: 'Half-Day Check-In Access granted (opens at 1:00 PM IST).', request: doc });
  } catch (err) {
    console.error('Error Admin approving unlock request:', err);
    res.status(500).json({ error: 'Failed to approve unlock request.' });
  }
});

// PUT /api/hr-ops/attendance/unlock-requests/:id/reject
router.put('/attendance/unlock-requests/:id/reject', async (req, res) => {
  try {
    const { rejectedBy, rejectionReason } = req.body;
    const doc = await AttendanceUnlockRequestModel.findOne(buildIdQuery(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Unlock request not found.' });

    const nowIso = new Date().toISOString();
    doc.status = 'rejected';
    doc.rejectedBy = rejectedBy || 'Reviewer';
    doc.rejectedAt = nowIso;
    doc.rejectionReason = String(rejectionReason || 'Letter or email proof incomplete').trim();
    doc.updatedAt = nowIso;
    await doc.save();

    res.json({ success: true, request: doc });
  } catch (err) {
    console.error('Error rejecting unlock request:', err);
    res.status(500).json({ error: 'Failed to reject unlock request.' });
  }
});

// POST /api/hr-ops/attendance/run-auto-logout (Admin manual sweep / verification trigger)
router.post('/attendance/run-auto-logout', async (req, res) => {
  try {
    const forceNow = Boolean(req.body?.forceNow);
    const result = await runAutoLogoutSweep({ forceNow });
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Manual auto-logout sweep error:', err);
    res.status(500).json({ error: 'Failed to run auto-logout sweep.' });
  }
});

module.exports = router;
