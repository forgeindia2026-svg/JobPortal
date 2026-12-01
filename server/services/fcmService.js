const path = require('path');
const fs = require('fs');
const { GlobalSettingsModel } = require('../db');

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

async function sendAdminPushNotification({ title, body, data = {} }) {
  try {
    const messaging = getFirebaseMessaging();
    if (!messaging) return { sent: 0, reason: 'firebase-admin not initialized' };

    const record = await GlobalSettingsModel.findOne({ type: 'admin-fcm-tokens' }).lean();
    const tokens = Array.isArray(record?.data) ? record.data.filter(Boolean) : [];
    if (tokens.length === 0) {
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
          sound: 'default',
          defaultSound: true,
          notificationCount: 1,
        },
      },
    });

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

module.exports = { saveAdminFcmToken, sendAdminPushNotification };
