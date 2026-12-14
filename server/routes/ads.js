const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { AdCampaignModel, AdSuggestionModel } = require('../db');
const { sendAdminPushNotification } = require('../services/fcmService');

function buildIdQuery(id) {
  const cleanId = String(id || '').trim();
  const conditions = [{ id: cleanId }];
  if (cleanId && mongoose.Types.ObjectId.isValid(cleanId)) {
    conditions.push({ _id: cleanId });
    conditions.push({ _id: new mongoose.Types.ObjectId(cleanId) });
  }
  return { $or: conditions };
}

/**
 * Helper to compute date range strings in 'YYYY-MM-DD'
 */
function getDateRange(period = 'today', customDate = '', monthYear = '', startDateParam = '', endDateParam = '') {
  const now = new Date();
  const formatYMD = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  if (startDateParam && endDateParam) {
    return { startDate: startDateParam, endDate: endDateParam };
  }

  if (customDate) {
    return { startDate: customDate, endDate: customDate };
  }

  const todayStr = formatYMD(now);

  if (period === 'today') {
    return { startDate: todayStr, endDate: todayStr };
  }

  if (period === 'yesterday') {
    const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yStr = formatYMD(y);
    return { startDate: yStr, endDate: yStr };
  }

  if (period === 'last_7_days') {
    const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    return { startDate: formatYMD(sevenDaysAgo), endDate: todayStr };
  }

  if (period === 'this_month') {
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { startDate: formatYMD(firstDay), endDate: formatYMD(lastDay) };
  }

  if (period === 'month_wise' && monthYear) {
    const [y, m] = monthYear.split('-').map(Number);
    if (y && m) {
      const firstDay = new Date(y, m - 1, 1);
      const lastDay = new Date(y, m, 0);
      return { startDate: formatYMD(firstDay), endDate: formatYMD(lastDay) };
    }
  }

  return { startDate: null, endDate: null };
}

/**
 * GET /api/ads
 * List all ad campaigns with optional filters:
 * ?period=today|yesterday|last_7_days|this_month|month_wise|all
 * ?date=YYYY-MM-DD
 * ?monthYear=YYYY-MM
 * ?branch=Krishnagiri|Bengaluru
 * ?bankId=xxx
 * ?status=Active|Paused|Completed
 */
router.get('/', async (req, res) => {
  try {
    const { period, date, monthYear, branch, bankId, status, startDate: qStart, endDate: qEnd } = req.query;

    const filter = {};

    const { startDate, endDate } = getDateRange(period || ((date || qStart) ? '' : 'all'), date, monthYear, qStart, qEnd);
    if (startDate && endDate) {
      if (startDate === endDate) {
        filter.date = startDate;
      } else {
        filter.date = { $gte: startDate, $lte: endDate };
      }
    }

    if (branch && branch.toLowerCase() !== 'all') {
      const isBlr = /(bengaluru|bangalore)/i.test(branch);
      filter.branch = isBlr ? /(bengaluru|bangalore)/i : /krishnagiri/i;
    }

    if (bankId && bankId !== 'all') {
      filter.bankId = bankId;
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    const campaigns = await AdCampaignModel.find(filter).sort({ date: -1, createdAt: -1 }).lean();

    const formatted = (campaigns || []).map(c => {
      const spend = Number(c.adSpend || 0);
      const leads = Number(c.leadsCount || 0);
      const apps = Number(c.applicationsCount || 0);
      const conv = Number(c.conversionsCount || 0);

      const cpl = leads > 0 ? Number((spend / leads).toFixed(2)) : 0;
      const cpa = apps > 0 ? Number((spend / apps).toFixed(2)) : 0;
      const convRate = leads > 0 ? Number(((conv / leads) * 100).toFixed(1)) : 0;
      const appRate = leads > 0 ? Number(((apps / leads) * 100).toFixed(1)) : 0;

      return {
        ...c,
        adSpend: spend,
        totalAmount: Number(c.totalAmount || 0),
        balanceAmount: Number(c.balanceAmount || 0),
        leadsCount: leads,
        applicationsCount: apps,
        conversionsCount: conv,
        cpl,
        cpa,
        conversionRate: convRate,
        appRate
      };
    });

    res.json(formatted);
  } catch (err) {
    console.error('Error fetching ad campaigns:', err);
    res.status(500).json({ error: 'Failed to fetch ad campaigns.' });
  }
});

/**
 * GET /api/ads/summary
 * Aggregate KPIs (Total Spend, Total Leads, Apps, Conversions, CPL, CPA)
 */
router.get('/summary', async (req, res) => {
  try {
    const { period, date, monthYear, branch, bankId, startDate: qStart, endDate: qEnd } = req.query;

    const filter = {};
    const { startDate, endDate } = getDateRange(period || ((date || qStart) ? '' : 'today'), date, monthYear, qStart, qEnd);
    if (startDate && endDate) {
      if (startDate === endDate) {
        filter.date = startDate;
      } else {
        filter.date = { $gte: startDate, $lte: endDate };
      }
    }

    if (branch && branch.toLowerCase() !== 'all') {
      const isBlr = /(bengaluru|bangalore)/i.test(branch);
      filter.branch = isBlr ? /(bengaluru|bangalore)/i : /krishnagiri/i;
    }
    if (bankId && bankId !== 'all') {
      filter.bankId = bankId;
    }

    const campaigns = await AdCampaignModel.find(filter).lean();

    let totalSpend = 0;
    let totalLeads = 0;
    let totalApplications = 0;
    let totalConversions = 0;

    const branchMap = {
      Krishnagiri: { spend: 0, leads: 0, apps: 0, conversions: 0 },
      Bengaluru: { spend: 0, leads: 0, apps: 0, conversions: 0 }
    };

    const bankMap = {};

    campaigns.forEach(c => {
      const s = Number(c.adSpend || 0);
      const l = Number(c.leadsCount || 0);
      const a = Number(c.applicationsCount || 0);
      const cv = Number(c.conversionsCount || 0);

      totalSpend += s;
      totalLeads += l;
      totalApplications += a;
      totalConversions += cv;

      const br = String(c.branch || '').toLowerCase().includes('bengaluru') ? 'Bengaluru' : 'Krishnagiri';
      branchMap[br].spend += s;
      branchMap[br].leads += l;
      branchMap[br].apps += a;
      branchMap[br].conversions += cv;

      const bk = c.bankName || 'Other';
      if (!bankMap[bk]) {
        bankMap[bk] = { bankName: bk, spend: 0, leads: 0, apps: 0, conversions: 0 };
      }
      bankMap[bk].spend += s;
      bankMap[bk].leads += l;
      bankMap[bk].apps += a;
      bankMap[bk].conversions += cv;
    });

    const avgCpl = totalLeads > 0 ? Number((totalSpend / totalLeads).toFixed(2)) : 0;
    const avgCpa = totalApplications > 0 ? Number((totalSpend / totalApplications).toFixed(2)) : 0;
    const overallConversionRate = totalLeads > 0 ? Number(((totalConversions / totalLeads) * 100).toFixed(1)) : 0;

    res.json({
      totalCampaigns: campaigns.length,
      totalSpend,
      totalLeads,
      totalApplications,
      totalConversions,
      avgCpl,
      avgCpa,
      overallConversionRate,
      branchBreakdown: branchMap,
      bankBreakdown: Object.values(bankMap)
    });
  } catch (err) {
    console.error('Error fetching ads summary:', err);
    res.status(500).json({ error: 'Failed to fetch ads summary.' });
  }
});

/**
 * GET /api/ads/date-counts
 * Returns object mapping 'YYYY-MM-DD' -> count of ad campaigns
 */
router.get('/date-counts', async (req, res) => {
  try {
    const { branch } = req.query;
    const filter = {};
    if (branch && branch.toLowerCase() !== 'all') {
      const isBlr = /(bengaluru|bangalore)/i.test(branch);
      filter.branch = isBlr ? /(bengaluru|bangalore)/i : /krishnagiri/i;
    }
    const campaigns = await AdCampaignModel.find(filter, { date: 1 }).lean();
    const counts = {};
    campaigns.forEach(c => {
      if (c && c.date) {
        counts[c.date] = (counts[c.date] || 0) + 1;
      }
    });
    res.json(counts);
  } catch (err) {
    console.error('Error fetching ads date counts:', err);
    res.status(500).json({ error: 'Failed to fetch ads date counts.' });
  }
});

/**
 * POST /api/ads
 * Log a new ad campaign run
 */
router.post('/', async (req, res) => {
  try {
    const {
      date,
      branch,
      bankId,
      bankName,
      jobId,
      jobTitle,
      accountName,
      platform,
      adSpend,
      totalAmount,
      balanceAmount,
      leadsCount,
      applicationsCount,
      conversionsCount,
      status,
      notes,
      createdBy,
      createdByName,
      createdByRole
    } = req.body;

    if (!branch || !bankName || !jobTitle || !accountName) {
      return res.status(400).json({ error: 'Branch, Bank Name, Job Title, and Run By Account Name are required.' });
    }

    const now = new Date();
    const defaultDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const newAd = {
      id: 'ad_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      date: date || defaultDate,
      branch: branch.includes('Bengaluru') ? 'Bengaluru' : 'Krishnagiri',
      bankId: bankId || 'comp_custom',
      bankName: bankName.trim(),
      jobId: jobId || 'job_custom',
      jobTitle: jobTitle.trim(),
      accountName: accountName.trim(),
      platform: platform || 'Meta (FB/Insta)',
      adSpend: Number(adSpend || 0),
      totalAmount: Number(totalAmount || 0),
      balanceAmount: Number(balanceAmount || 0),
      leadsCount: Number(leadsCount || 0),
      applicationsCount: Number(applicationsCount || 0),
      conversionsCount: Number(conversionsCount || 0),
      status: status || 'Active',
      notes: notes || '',
      createdBy: createdBy || '',
      createdByName: createdByName || '',
      createdByRole: createdByRole || 'admin',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    const created = await AdCampaignModel.create(newAd);

    if (createdByRole === 'hr' || createdByRole === 'wfh_hr') {
      const hrLabel = createdByName || 'HR';
      const bankJob = `${newAd.bankName} - ${newAd.jobTitle}`;
      sendAdminPushNotification({
        title: '📢 HR Added New Ad / Leads',
        body: `${hrLabel} logged ${newAd.leadsCount} leads (₹${newAd.adSpend} spend) for ${bankJob} (${newAd.branch})`,
        data: {
          type: 'ad_status_update',
          adId: String(created.id || created._id),
          status: String(newAd.status || 'Active'),
          updatedByName: String(hrLabel)
        }
      }).catch(err => console.error('FCM notify error on create:', err));
    }

    res.status(201).json(created.toObject());
  } catch (err) {
    console.error('Error creating ad campaign:', err);
    res.status(500).json({ error: 'Failed to create ad campaign.' });
  }
});

/**
 * PUT /api/ads/:id
 * Update an existing ad campaign
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updatedByRole = req.body.updatedByRole;
    const updatedByName = req.body.updatedByName;
    const updateData = { ...req.body, updatedAt: new Date().toISOString() };

    delete updateData._id;
    delete updateData.id;
    delete updateData.updatedByRole;
    delete updateData.updatedByName;

    if (updateData.adSpend !== undefined) updateData.adSpend = Number(updateData.adSpend);
    if (updateData.totalAmount !== undefined) updateData.totalAmount = Number(updateData.totalAmount);
    if (updateData.balanceAmount !== undefined) updateData.balanceAmount = Number(updateData.balanceAmount);
    if (updateData.leadsCount !== undefined) updateData.leadsCount = Number(updateData.leadsCount);
    if (updateData.applicationsCount !== undefined) updateData.applicationsCount = Number(updateData.applicationsCount);
    if (updateData.conversionsCount !== undefined) updateData.conversionsCount = Number(updateData.conversionsCount);

    let existingAd = await AdCampaignModel.findOne(buildIdQuery(id)).lean();

    let updated = await AdCampaignModel.findOneAndUpdate(
      buildIdQuery(id),
      { $set: updateData },
      { new: true }
    ).lean();

    // Fallback: if stale id was sent, match by date + accountName + bankName + jobTitle
    if (!updated && updateData.date && updateData.accountName && updateData.bankName) {
      const fallbackFilter = {
        date: updateData.date,
        accountName: updateData.accountName,
        bankName: updateData.bankName,
        ...(updateData.jobTitle ? { jobTitle: updateData.jobTitle } : {})
      };
      existingAd = await AdCampaignModel.findOne(fallbackFilter).sort({ createdAt: -1 }).lean();
      if (existingAd) {
        updated = await AdCampaignModel.findOneAndUpdate(
          { _id: existingAd._id },
          { $set: updateData },
          { new: true }
        ).lean();
      }
    }

    if (!updated) {
      return res.status(404).json({ error: 'Ad campaign not found.' });
    }

    if (updatedByRole === 'hr' || updatedByRole === 'wfh_hr') {
      const prevStatus = existingAd?.status || 'Unknown';
      const statusChanged = updated.status && (!existingAd || existingAd.status !== updated.status);
      const adLabel = `${updated.bankName || ''} ${updated.jobTitle || updated.adName || 'Ad Campaign'}`.trim();
      const platformLabel = updated.platform ? ` (${updated.platform})` : '';
      const bodyText = statusChanged
        ? `${updatedByName || 'HR'} changed "${adLabel}"${platformLabel} status: ${prevStatus} → ${updated.status}`
        : `${updatedByName || 'HR'} updated "${adLabel}"${platformLabel} — Leads: ${updated.leadsCount || 0}, Spend: ₹${updated.adSpend || 0}`;
      sendAdminPushNotification({
        title: statusChanged ? '📢 HR Ad Status Updated' : '📢 HR Updated Ad / Leads',
        body: bodyText,
        data: {
          type: 'ad_status_update',
          adId: String(updated.id || updated._id),
          status: String(updated.status || 'Active'),
          prevStatus: String(prevStatus),
          updatedByName: String(updatedByName || 'HR')
        }
      }).catch(err => console.error('FCM notify error:', err));
    }

    res.json(updated);
  } catch (err) {
    console.error('Error updating ad campaign:', err);
    res.status(500).json({ error: 'Failed to update ad campaign.' });
  }
});

/**
 * DELETE /api/ads/:id
 * Delete an ad campaign
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await AdCampaignModel.findOneAndDelete(buildIdQuery(id));
    if (!deleted) {
      return res.status(404).json({ error: 'Ad campaign not found.' });
    }
    res.json({ success: true, message: 'Ad campaign deleted successfully.' });
  } catch (err) {
    console.error('Error deleting ad campaign:', err);
    res.status(500).json({ error: 'Failed to delete ad campaign.' });
  }
});

// ==========================================
// ADMIN AD SUGGESTIONS TO MANAGERS
// ==========================================

/**
 * GET /api/ads/suggestions
 * Fetch suggestions, optionally filtered by branch
 */
router.get('/suggestions', async (req, res) => {
  try {
    const { branch, status } = req.query;
    const filter = {};

    if (branch && branch.toLowerCase() !== 'all') {
      const isBlr = /(bengaluru|bangalore)/i.test(branch);
      const isKg = /krishnagiri/i.test(branch);

      const orConditions = [
        { targetBranch: { $regex: /^all/i } },
        { targetBranch: null },
        { targetBranch: '' }
      ];

      if (isBlr) {
        orConditions.push({ targetBranch: { $regex: /(bengaluru|bangalore)/i } });
      }
      if (isKg) {
        orConditions.push({ targetBranch: { $regex: /krishnagiri/i } });
      }

      filter.$or = orConditions;
    }

    if (status && status !== 'all') {
      filter.status = status;
    } else {
      filter.status = { $ne: 'Dismissed' };
    }

    const suggestions = await AdSuggestionModel.find(filter).sort({ createdAt: -1 }).lean();
    res.json(suggestions || []);
  } catch (err) {
    console.error('Error fetching ad suggestions:', err);
    res.status(500).json({ error: 'Failed to fetch ad suggestions.' });
  }
});

/**
 * POST /api/ads/suggestions
 * Admin suggests Bank / Job Role / Branch / Budget to Branch Managers
 */
router.post('/suggestions', async (req, res) => {
  try {
    const {
      targetBranch,
      bankId,
      bankName,
      jobId,
      jobTitle,
      recommendedBudget,
      targetLeads,
      priority,
      reason,
      suggestedBy
    } = req.body;

    if (!bankName || !jobTitle) {
      return res.status(400).json({ error: 'Bank Name and Job Title are required for suggestions.' });
    }

    const newSuggestion = {
      id: 'sug_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      targetBranch: targetBranch || 'All',
      bankId: bankId || 'comp_custom',
      bankName: bankName.trim(),
      jobId: jobId || 'job_custom',
      jobTitle: jobTitle.trim(),
      recommendedBudget: Number(recommendedBudget || 1000),
      targetLeads: Number(targetLeads || 50),
      priority: priority || 'High',
      reason: reason || '',
      status: 'Pending',
      suggestedBy: suggestedBy || 'Admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await AdSuggestionModel.create(newSuggestion);
    res.status(201).json(created.toObject());
  } catch (err) {
    console.error('Error creating ad suggestion:', err);
    res.status(500).json({ error: 'Failed to create ad suggestion.' });
  }
});

/**
 * PUT /api/ads/suggestions/:id/status
 * Branch Manager accepts / updates suggestion status
 */
router.put('/suggestions/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, acceptedBy } = req.body;

    const update = {
      status,
      updatedAt: new Date().toISOString()
    };
    if (acceptedBy) {
      update.acceptedBy = acceptedBy;
      update.acceptedAt = new Date().toISOString();
    }

    const updated = await AdSuggestionModel.findOneAndUpdate(
      buildIdQuery(id),
      { $set: update },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Suggestion not found.' });
    }

    res.json(updated);
  } catch (err) {
    console.error('Error updating suggestion status:', err);
    res.status(500).json({ error: 'Failed to update suggestion status.' });
  }
});

/**
 * DELETE /api/ads/suggestions/:id
 * Admin deletes a suggestion
 */
router.delete('/suggestions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await AdSuggestionModel.findOneAndDelete(buildIdQuery(id));
    if (!deleted) {
      return res.status(404).json({ error: 'Suggestion not found.' });
    }
    res.json({ success: true, message: 'Suggestion deleted.' });
  } catch (err) {
    console.error('Error deleting suggestion:', err);
    res.status(500).json({ error: 'Failed to delete suggestion.' });
  }
});

module.exports = router;
