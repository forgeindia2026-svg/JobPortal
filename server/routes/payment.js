const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const { ApplicationModel } = require('../db');
const { notifyAdminNewApplication } = require('../services/fcmService');

const getRazorpayInstance = () => {
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_live_SlbQBi57McKtUc',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'IgfxpfmQCMxSPaU0T4EyhcLU',
  });
};

// 1. Create Razorpay Order (used by website checkout modal)
router.post('/create-order', async (req, res) => {
  try {
    const { amount } = req.body;
    
    if (!amount) {
      return res.status(400).json({ success: false, error: 'Amount is required' });
    }

    const razorpay = getRazorpayInstance();

    const options = {
      amount: Math.round(Number(amount) * 100), // amount in paise
      currency: "INR",
      receipt: "receipt_order_" + Date.now(),
    };

    const order = await razorpay.orders.create(options);
    res.json({ success: true, order, key_id: process.env.RAZORPAY_KEY_ID || 'rzp_live_SlbQBi57McKtUc' });
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    res.status(500).json({ success: false, error: 'Failed to create payment order' });
  }
});

// 2. Verify Razorpay Order
router.get('/verify-order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const razorpay = getRazorpayInstance();

    const order = await razorpay.orders.fetch(orderId);
    let payments = { items: [] };
    try {
      payments = await razorpay.orders.fetchPayments(orderId);
    } catch (e) {
      console.warn('Could not fetch order payments:', e.message);
    }

    const capturedPayment = payments.items && payments.items.find(p => p.status === 'captured');
    const isPaid = order.status === 'paid' || !!capturedPayment;

    res.json({
      success: true,
      paid: isPaid,
      paymentId: capturedPayment ? capturedPayment.id : (isPaid ? `pay_${orderId.replace('order_', '')}` : null),
      status: order.status,
    });
  } catch (error) {
    console.error('Error verifying order:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to verify order' });
  }
});

// 3. Create Razorpay Hosted Payment Link & Direct UPI / GPay Intent (used by mobile apps)
router.post('/create-link', async (req, res) => {
  try {
    const { amount, name, email, contact, jobTitle, companyName } = req.body;
    
    if (!amount) {
      return res.status(400).json({ success: false, error: 'Amount is required' });
    }

    const razorpay = getRazorpayInstance();

    // Clean phone number: 10 valid digits
    let cleanPhone = (contact || '').replace(/[^0-9]/g, '');
    if (cleanPhone.length > 10) {
      cleanPhone = cleanPhone.slice(-10);
    }
    if (cleanPhone.length < 10 || /^(\d)\1{9}$/.test(cleanPhone)) {
      cleanPhone = '9876543210';
    }

    const linkPayload = {
      amount: Math.round(Number(amount) * 100),
      currency: 'INR',
      accept_partial: false,
      description: `Application Fee - ${jobTitle || 'Job Role'}${companyName ? ' at ' + companyName : ''}`.slice(0, 100),
      customer: {
        name: (name || 'Candidate').trim().slice(0, 50),
        email: (email && email.includes('@') ? email : 'candidate@example.com').trim(),
        contact: '+91' + cleanPhone,
      },
      notify: {
        sms: false,
        email: false,
      },
      reminder_enable: false,
      callback_method: 'get',
    };

    const paymentLink = await razorpay.paymentLink.create(linkPayload);

    // Direct Google Pay (tez://) and UPI intent URIs pointing to merchant VPA
    const merchantVpa = 'forgeindiaconne267463.rzp@rxairtel';
    const merchantName = 'FORGEINDIACONNECTPRIVATELIMITED';
    const refId = paymentLink.id.replace('plink_', '');
    const upiUri = `upi://pay?am=${Number(amount).toFixed(2)}&cu=INR&mc=7392&mode=22&pa=${merchantVpa}&pn=${merchantName}&tn=${encodeURIComponent('Application Fee ' + (jobTitle || ''))}&tr=${refId}`;
    const gpayUri = `tez://upi/pay?am=${Number(amount).toFixed(2)}&cu=INR&mc=7392&mode=22&pa=${merchantVpa}&pn=${merchantName}&tn=${encodeURIComponent('Application Fee ' + (jobTitle || ''))}&tr=${refId}`;

    res.json({
      success: true,
      linkId: paymentLink.id,
      paymentUrl: paymentLink.short_url,
      upiUri,
      gpayUri,
      orderId: paymentLink.order_id || null,
      amount: amount,
    });
  } catch (error) {
    console.error('Error creating Razorpay payment link:', error);
    res.status(500).json({
      success: false,
      error: error?.error?.description || error.message || 'Failed to create payment link',
    });
  }
});

// 4. Verify Razorpay Payment Link status
router.get('/verify-link/:linkId', async (req, res) => {
  try {
    const { linkId } = req.params;
    if (!linkId) {
      return res.status(400).json({ success: false, error: 'Payment Link ID is required' });
    }

    const razorpay = getRazorpayInstance();
    const paymentLink = await razorpay.paymentLink.fetch(linkId);

    let isPaid = paymentLink.status === 'paid' || (paymentLink.amount_paid && paymentLink.amount_paid > 0);
    
    let paymentId = null;
    if (paymentLink.payments && paymentLink.payments.length > 0) {
      const captured = paymentLink.payments.find(p => p.status === 'captured') || paymentLink.payments[0];
      paymentId = captured.payment_id;
    }
    if (!paymentId && isPaid) {
      paymentId = 'pay_' + linkId.replace('plink_', '');
    }

    res.json({
      success: true,
      paid: Boolean(isPaid),
      status: isPaid ? 'paid' : paymentLink.status,
      paymentId: paymentId || (isPaid ? ('pay_' + linkId.replace('plink_', '')) : null),
      amount: paymentLink.amount / 100,
      amountPaid: (paymentLink.amount_paid || 0) / 100,
    });
  } catch (error) {
    console.error('Error verifying payment link:', error);
    res.status(500).json({
      success: false,
      error: error?.error?.description || error.message || 'Failed to verify payment link',
    });
  }
});

// 5. Core Razorpay Payment Reconciliation Logic
async function syncRazorpayPayments() {
  try {
    const razorpay = getRazorpayInstance();
    const paymentsRes = await razorpay.payments.all({ count: 100 });
    const capturedPayments = (paymentsRes.items || []).filter(p => p.status === 'captured');

    if (capturedPayments.length === 0) {
      return { success: true, count: 0, synced: [] };
    }

    // Sort newest first so latest pending application is always prioritized
    const pendingApps = await ApplicationModel.find({
      status: { $regex: /^payment pending$/i }
    }).sort({ appliedAt: -1, createdAt: -1 });

    if (!pendingApps || pendingApps.length === 0) {
      return { success: true, count: 0, synced: [] };
    }

    // Guard against reusing the same payment for multiple applications
    const existingPaidApps = await ApplicationModel.find({
      paymentId: { $exists: true, $ne: null }
    }, 'paymentId').lean();
    const usedPaymentIds = new Set(existingPaidApps.map(a => a.paymentId).filter(Boolean));

    const synced = [];
    const promotedAppIds = new Set();
    const nowMs = Date.now();
    const GRACE_PERIOD_MS = 2 * 60 * 1000; // Wait 2 minutes before phone/email fallback so browser redirect finishes first

    const promoteApp = async (app, matchedPayment) => {
      usedPaymentIds.add(matchedPayment.id);
      promotedAppIds.add(String(app.id || app._id));
      const paidAt = new Date(matchedPayment.created_at * 1000).toISOString();
      app.status = 'Applied';
      app.paymentId = matchedPayment.id;
      app.paymentAmount = matchedPayment.amount ? (matchedPayment.amount / 100) : (app.paymentAmount || 49);
      app.appliedAt = paidAt;
      app.updatedAt = new Date().toISOString();
      await app.save();
      notifyAdminNewApplication(app.toObject ? app.toObject() : app).catch(() => {});

      synced.push({
        id: app.id,
        applicationNumber: app.applicationNumber,
        candidateName: app.candidateName || app.candidateDetails?.name,
        paymentId: matchedPayment.id,
        amount: matchedPayment.amount / 100,
        paidAt
      });
      console.log(`✅ [Razorpay Auto-Sync] Promoted ${app.applicationNumber || app.id} (${app.candidateName || app.candidateDetails?.name}) to 'Applied' with ${matchedPayment.id}`);
    };

    // PASS 1: Exact Order ID / Payment Link ID match (safe at any time)
    for (const app of pendingApps) {
      const matchedPayment = capturedPayments.find(p => {
        if (usedPaymentIds.has(p.id)) return false;
        const orderMatch = Boolean(app.razorpayOrderId && p.order_id && app.razorpayOrderId === p.order_id);
        const linkMatch = Boolean(app.paymentLinkId && p.notes && Object.values(p.notes).includes(app.paymentLinkId));
        return orderMatch || linkMatch;
      });
      if (matchedPayment) {
        await promoteApp(app, matchedPayment);
      }
    }

    // PASS 2: Fallback Phone / Email match (ONLY for payments older than 2 minutes so live browser redirect isn't stolen)
    for (const app of pendingApps) {
      if (promotedAppIds.has(String(app.id || app._id))) continue;
      const rawMob = app.candidateMobile || app.candidateDetails?.mobile || '';
      const cleanMob = String(rawMob).replace(/\D/g, '').slice(-10);
      const email = (app.candidateEmail || app.candidateDetails?.email || '').trim().toLowerCase();

      const matchedPayment = capturedPayments.find(p => {
        if (usedPaymentIds.has(p.id)) return false;
        const payTimeMs = (p.created_at || 0) * 1000;
        if (nowMs - payTimeMs < GRACE_PERIOD_MS) return false;

        const pContact = String(p.contact || '').replace(/\D/g, '').slice(-10);
        const pEmail = String(p.email || '').trim().toLowerCase();

        const phoneMatch = Boolean(cleanMob && cleanMob.length === 10 && pContact && pContact.length === 10 && pContact === cleanMob);
        const emailMatch = Boolean(email && email.includes('@') && !email.includes('example.com') && pEmail === email);
        return phoneMatch || emailMatch;
      });

      if (matchedPayment) {
        await promoteApp(app, matchedPayment);
      }
    }

    return { success: true, count: synced.length, synced };
  } catch (err) {
    console.error('Error syncing Razorpay payments:', err);
    return { success: false, error: err.message };
  }
}

// 6. Manual or triggerable endpoint to sync pending payments
router.post('/sync-pending', async (req, res) => {
  const result = await syncRazorpayPayments();
  res.json(result);
});

router.get('/sync-pending', async (req, res) => {
  const result = await syncRazorpayPayments();
  res.json(result);
});

// 7. Razorpay Server Webhook Endpoint
router.post('/webhook', async (req, res) => {
  try {
    const event = req.body?.event;
    console.log(`🔔 [Razorpay Webhook] Received event: ${event}`);

    if (event === 'payment.captured' || event === 'order.paid') {
      const payment = req.body?.payload?.payment?.entity;
      if (payment && payment.status === 'captured') {
        const pContact = String(payment.contact || '').replace(/\D/g, '').slice(-10);
        const pEmail = String(payment.email || '').trim().toLowerCase();
        const orderId = payment.order_id;

        const orConditions = [];
        if (orderId) orConditions.push({ razorpayOrderId: orderId });
        if (pContact && pContact.length === 10) {
          orConditions.push({ candidateMobile: new RegExp(pContact) });
          orConditions.push({ 'candidateDetails.mobile': new RegExp(pContact) });
        }
        if (pEmail && pEmail.includes('@') && !pEmail.includes('example.com')) {
          orConditions.push({ candidateEmail: new RegExp(`^${pEmail}$`, 'i') });
          orConditions.push({ 'candidateDetails.email': new RegExp(`^${pEmail}$`, 'i') });
        }

        if (orConditions.length > 0) {
          // Check if this payment ID is already claimed by any application
          const alreadyClaimed = await ApplicationModel.findOne({ paymentId: payment.id });
          if (alreadyClaimed) {
            console.log(`⚠️ [Razorpay Webhook] Payment ${payment.id} already claimed by ${alreadyClaimed.applicationNumber || alreadyClaimed.id}. Skipping duplicate.`);
            return res.json({ status: 'ok', message: 'Payment already claimed' });
          }

          const app = await ApplicationModel.findOne({
            status: { $regex: /^payment pending$/i },
            $or: orConditions
          });

          if (app) {
            app.status = 'Applied';
            app.paymentId = payment.id;
            app.paymentAmount = payment.amount ? (payment.amount / 100) : (app.paymentAmount || 49);
            app.appliedAt = new Date(payment.created_at * 1000).toISOString();
            app.updatedAt = new Date().toISOString();
            await app.save();
            notifyAdminNewApplication(app.toObject ? app.toObject() : app).catch(() => {});
            console.log(`⚡ [Razorpay Webhook] Auto-promoted ${app.applicationNumber || app.id} to 'Applied'!`);
          }
        }
      }
    }

    res.json({ status: 'ok' });
  } catch (err) {
    console.error('Error in Razorpay Webhook:', err);
    res.status(200).json({ status: 'error', error: err.message });
  }
});

// 8. Automated periodic background synchronization (every 2 minutes)
setInterval(() => {
  syncRazorpayPayments().catch(e => console.warn('[Background Sync] warning:', e.message));
}, 2 * 60 * 1000);

// Initial run 5 seconds after server start
setTimeout(() => {
  syncRazorpayPayments().catch(e => console.warn('[Initial Sync] warning:', e.message));
}, 5000);

module.exports = router;
module.exports.syncRazorpayPayments = syncRazorpayPayments;
