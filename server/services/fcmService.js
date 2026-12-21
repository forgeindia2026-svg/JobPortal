const path = require('path');
const fs = require('fs');
const { GlobalSettingsModel, JobModel, CompanyModel, UserModel, CandidateModel } = require('../db');

let messagingInstance = null;

function getFirebaseMessaging() {
  if (messagingInstance) return messagingInstance;
  try {
    const { initializeApp, getApps, cert } = require('firebase-admin/app');
    const { getMessaging } = require('firebase-admin/messaging');
    const keyPath = path.join(__dirname, '..', 'firebase-service-account.json');
    if (!fs.existsSync(keyPath)) {
      console.warn('firebase-service-account.json not found at', keyPath);
      return null;
    }
    if (getApps().length === 0) {
      const serviceAccount = require(keyPath);
      initializeApp({
        credential: cert(serviceAccount),
      });
    }
    messagingInstance = getMessaging();
    return messagingInstance;
  } catch (err) {
    console.error('Firebase Admin init error:', err.message);
    return null;
  }
}

async function saveAdminFcmToken(token) {
  if (!token || typeof token !== 'string') return;
  const clean = token.trim();
  if (!clean) return;
  const existing = await GlobalSettingsModel.findOne({ type: 'admin-fcm-tokens' }).lean();
  const list = Array.isArray(existing?.data) ? existing.data : [];
  if (!list.includes(clean)) {
    const updated = [clean, ...list].slice(0, 30);
    await GlobalSettingsModel.findOneAndUpdate(
      { type: 'admin-fcm-tokens' },
      { $set: { data: updated } },
      { upsert: true }
    );
  }
}

async function saveHrFcmToken(userId, token) {
  if (!userId || !token || typeof token !== 'string') return;
  const uid = String(userId).trim();
  const clean = token.trim();
  if (!uid || !clean) return;
  const existing = await GlobalSettingsModel.findOne({ type: 'hr-fcm-tokens' }).lean();
  const tokenMap = (existing?.data && typeof existing.data === 'object' && !Array.isArray(existing.data))
    ? { ...existing.data }
    : {};
  const list = Array.isArray(tokenMap[uid]) ? tokenMap[uid] : [];
  if (!list.includes(clean)) {
    tokenMap[uid] = [clean, ...list].slice(0, 10);
    await GlobalSettingsModel.findOneAndUpdate(
      { type: 'hr-fcm-tokens' },
      { $set: { data: tokenMap } },
      { upsert: true }
    );
  }
}

async function sendHrPushNotification({ hrId, title, body, data = {} }) {
  try {
    if (!hrId) return { sent: 0, reason: 'Missing hrId' };
    const messaging = getFirebaseMessaging();
    if (!messaging) {
      return { sent: 0, reason: 'firebase-admin not initialized' };
    }
    const record = await GlobalSettingsModel.findOne({ type: 'hr-fcm-tokens' }).lean();
    const tokenMap = (record?.data && typeof record.data === 'object') ? record.data : {};
    const uid = String(hrId).trim();
    const tokens = Array.isArray(tokenMap[uid]) ? tokenMap[uid].filter(Boolean) : [];
    if (tokens.length === 0) {
      return { sent: 0, reason: 'No registered device tokens for HR' };
    }
    const stringData = {};
    Object.entries(data || {}).forEach(([k, v]) => {
      stringData[k] = String(v ?? '');
    });
    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: stringData,
      android: {
        priority: 'high',
        notification: {
          channelId: 'ad_updates',
          sound: 'default',
          defaultSound: true,
          notificationCount: 1,
        },
      },
    });
    const invalidTokens = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success && resp.error?.code && /registration-token-not-registered|invalid-argument/i.test(resp.error.code)) {
        invalidTokens.push(tokens[idx]);
      }
    });
    if (invalidTokens.length > 0) {
      tokenMap[uid] = tokens.filter(t => !invalidTokens.includes(t));
      await GlobalSettingsModel.findOneAndUpdate(
        { type: 'hr-fcm-tokens' },
        { $set: { data: tokenMap } },
        { upsert: true }
      );
    }
    return { sent: response.successCount, failed: response.failureCount };
  } catch (err) {
    console.error('Error sending HR FCM push notification:', err.message);
    return { sent: 0, error: err.message };
  }
}

async function saveAdminNotificationLog({ title, body, data = {} }) {
  try {
    const cleanData = {};
    Object.entries(data || {}).forEach(([k, v]) => {
      cleanData[k] = String(v ?? '');
    });
    const entry = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: String(title || 'Admin Alert'),
      body: String(body || ''),
      type: cleanData.type || 'general',
      data: cleanData,
      read: false,
      createdAt: new Date().toISOString(),
    };
    const existing = await GlobalSettingsModel.findOne({ type: 'admin-notifications-log' }).lean();
    const list = Array.isArray(existing?.data) ? existing.data : [];
    const updated = [entry, ...list].slice(0, 100);
    await GlobalSettingsModel.findOneAndUpdate(
      { type: 'admin-notifications-log' },
      { $set: { data: updated } },
      { upsert: true }
    );
    return entry;
  } catch (err) {
    console.error('Error saving admin notification log:', err.message);
    return null;
  }
}

async function getAdminNotificationsLog() {
  const existing = await GlobalSettingsModel.findOne({ type: 'admin-notifications-log' }).lean();
  const list = Array.isArray(existing?.data) ? existing.data : [];
  const unreadCount = list.filter((n) => !n.read).length;
  return { notifications: list, unreadCount };
}

async function markAdminNotificationsRead(id = null) {
  const existing = await GlobalSettingsModel.findOne({ type: 'admin-notifications-log' }).lean();
  const list = Array.isArray(existing?.data) ? existing.data : [];
  const updated = list.map((n) => {
    if (!id || n.id === id) {
      return { ...n, read: true };
    }
    return n;
  });
  await GlobalSettingsModel.findOneAndUpdate(
    { type: 'admin-notifications-log' },
    { $set: { data: updated } },
    { upsert: true }
  );
  const unreadCount = updated.filter((n) => !n.read).length;
  return { notifications: updated, unreadCount };
}

async function sendAdminPushNotification({ title, body, data = {} }) {
  try {
    await saveAdminNotificationLog({ title, body, data });

    const messaging = getFirebaseMessaging();
    if (!messaging) {
      console.warn('[FCM] firebase-admin not initialized; saved to notification log only:', title);
      return { sent: 0, reason: 'firebase-admin not initialized' };
    }

    const record = await GlobalSettingsModel.findOne({ type: 'admin-fcm-tokens' }).lean();
    const tokens = Array.isArray(record?.data) ? record.data.filter(Boolean) : [];
    if (tokens.length === 0) {
      console.log('[FCM] No registered admin device tokens yet; saved to notification log:', title);
      return { sent: 0, reason: 'No registered admin device tokens yet' };
    }

    const stringData = {};
    Object.entries(data).forEach(([k, v]) => {
      stringData[k] = String(v ?? '');
    });

    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: stringData,
      android: {
        priority: 'high',
        notification: {
          channelId: 'ad_updates',
          sound: 'default',
          defaultSound: true,
          notificationCount: 1,
        },
      },
    });

    if (response.failureCount > 0) {
      const errs = response.responses
        .map((r, i) => (!r.success ? `#${i}:${r.error?.code || r.error?.message}` : null))
        .filter(Boolean);
      console.warn('[FCM] Push partial/failed for', title, '-> sent:', response.successCount, 'errors:', errs.join(', '));
    } else {
      console.log('[FCM] Push sent:', title, '-> tokens:', response.successCount);
    }

    // Prune invalid/unregistered tokens
    const invalidTokens = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success && resp.error?.code && /registration-token-not-registered|invalid-argument/i.test(resp.error.code)) {
        invalidTokens.push(tokens[idx]);
      }
    });
    if (invalidTokens.length > 0) {
      const remaining = tokens.filter(t => !invalidTokens.includes(t));
      await GlobalSettingsModel.findOneAndUpdate(
        { type: 'admin-fcm-tokens' },
        { $set: { data: remaining } }
      );
    }

    return { sent: response.successCount, failed: response.failureCount };
  } catch (err) {
    console.error('Error sending FCM push notification:', err.message);
    return { sent: 0, error: err.message };
  }
}

async function resolveApplicationMeta(app) {
  let candidateName = app?.candidateDetails?.name || app?.candidateName || '';
  if (!candidateName && app?.candidateId) {
    try {
      const cand = await CandidateModel.findOne({ id: app.candidateId }).select('name').lean();
      if (cand?.name) candidateName = cand.name;
    } catch {}
  }
  if (!candidateName) candidateName = app?.applicationNumber || 'Candidate';

  let jobTitle = app?.jobTitle || '';
  let companyName = app?.companyName || '';
  if (!jobTitle && app?.jobId) {
    try {
      const job = await JobModel.findOne({ id: app.jobId }).select('title companyId').lean();
      if (job?.title) jobTitle = job.title;
      if (!companyName && (job?.companyId || app?.companyId)) {
        const comp = await CompanyModel.findOne({ id: job?.companyId || app?.companyId }).select('name').lean();
        if (comp?.name) companyName = comp.name;
      }
    } catch {}
  } else if (!companyName && app?.companyId) {
    try {
      const comp = await CompanyModel.findOne({ id: app.companyId }).select('name').lean();
      if (comp?.name) companyName = comp.name;
    } catch {}
  }

  let hrName = '';
  if (app?.referredBy) {
    try {
      const refCode = String(app.referredBy).trim();
      const hr = await UserModel.findOne({
        $or: [{ referralCode: refCode }, { id: refCode }]
      }).select('name').lean();
      if (hr?.name) hrName = hr.name;
      else hrName = refCode;
    } catch {
      hrName = String(app.referredBy);
    }
  }

  return { candidateName, jobTitle, companyName, hrName };
}

async function notifyAdminNewApplication(app) {
  try {
    if (!app) return;
    const statusLower = String(app.status || '').toLowerCase().trim();
    if (statusLower === 'payment pending') return;

    const { candidateName, jobTitle, companyName, hrName } = await resolveApplicationMeta(app);
    const isEnquiry = Boolean(app.isEnquiry) || statusLower === 'enquiry';
    const title = isEnquiry ? '📩 New Enquiry Received!' : '🆕 New Application Received!';
    const roleLabel = jobTitle
      ? `${jobTitle}${companyName ? ` (${companyName})` : ''}`
      : (companyName || app.applicationNumber || 'Job Application');
    const hrSuffix = hrName ? ` • HR: ${hrName}` : '';
    const body = `${candidateName} applied for ${roleLabel}${hrSuffix}`;

    await sendAdminPushNotification({
      title,
      body,
      data: {
        type: 'new_application',
        applicationId: app.id || '',
        applicationNumber: app.applicationNumber || '',
        status: app.status || 'Applied',
      },
    });
  } catch (err) {
    console.error('notifyAdminNewApplication error:', err.message);
  }
}

async function notifyAdminApplicationStatusChange(app, previousStatus, newStatus, updatedByName = '', rejectionReason = '') {
  try {
    if (!app || !newStatus) return;
    const prevLower = String(previousStatus || '').toLowerCase().trim();
    const nextLower = String(newStatus || '').toLowerCase().trim();
    if (prevLower === nextLower) return;

    // If transitioning from Payment Pending -> Applied, treat as a New Application alert
    if (prevLower === 'payment pending' && nextLower === 'applied') {
      return notifyAdminNewApplication(app);
    }

    const { candidateName, jobTitle, companyName, hrName } = await resolveApplicationMeta(app);
    let emoji = '🔔';
    if (nextLower.includes('select') || nextLower.includes('join') || nextLower.includes('hired') || nextLower.includes('closed') || nextLower.includes('convert')) {
      emoji = '🎉';
    } else if (nextLower.includes('reject') || nextLower.includes('cancel') || nextLower.includes('not interested')) {
      emoji = '❌';
    } else if (nextLower.includes('enroll')) {
      emoji = '🎓';
    } else if (nextLower.includes('interview')) {
      emoji = '📅';
    } else if (nextLower.includes('document')) {
      emoji = '📄';
    } else if (nextLower.includes('shortlist')) {
      emoji = '⭐';
    }

    const title = `${emoji} Status Updated: ${newStatus}`;
    const roleLabel = jobTitle || companyName || app.applicationNumber || 'Application';
    const hrPart = hrName ? ` • HR: ${hrName}` : '';
    const byPart = updatedByName ? ` (by ${updatedByName})` : '';
    const cleanReason = String(rejectionReason || app?.rejectionReason || '').trim();
    const reasonLine = (nextLower.includes('reject') || cleanReason) && cleanReason
      ? `\nReason: ${cleanReason}`
      : '';
    const body = `${candidateName} (${roleLabel}) → ${newStatus}${hrPart}${byPart}${reasonLine}`;

    await sendAdminPushNotification({
      title,
      body,
      data: {
        type: 'application_status_update',
        applicationId: app.id || '',
        applicationNumber: app.applicationNumber || '',
        status: newStatus,
        rejectionReason: cleanReason,
      },
    });
  } catch (err) {
    console.error('notifyAdminApplicationStatusChange error:', err.message);
  }
}

module.exports = {
  saveAdminFcmToken,
  saveHrFcmToken,
  sendAdminPushNotification,
  sendHrPushNotification,
  getAdminNotificationsLog,
  markAdminNotificationsRead,
  notifyAdminNewApplication,
  notifyAdminApplicationStatusChange,
};
