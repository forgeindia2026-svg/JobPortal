const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const { BankProofModel, UserModel, ApplicationModel } = require('../db');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Helper to save base64 screenshot
function saveBase64Image(dataString) {
  if (!dataString || typeof dataString !== 'string') return '';
  if (dataString.startsWith('/uploads/') || dataString.startsWith('http://') || dataString.startsWith('https://')) {
    return dataString;
  }

  const matches = dataString.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return dataString;
  }

  const mimeType = matches[1];
  let extension = 'png';
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) extension = 'jpg';
  else if (mimeType.includes('pdf')) extension = 'pdf';
  else if (mimeType.includes('webp')) extension = 'webp';

  const filename = `proof_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${extension}`;
  const filePath = path.join(uploadsDir, filename);
  const buffer = Buffer.from(matches[2], 'base64');
  fs.writeFileSync(filePath, buffer);

  return `/uploads/${filename}`;
}

// ==============================================================
// 1. POST /submit - HR Submits Payment Proof
// ==============================================================
router.post('/submit', async (req, res) => {
  try {
    const {
      hrId,
      hrName,
      hrCode,
      candidateId,
      candidateName,
      candidatePhone,
      jobTitle,
      bankName,
      accountHolderName,
      amount,
      utrNumber,
      paymentDate,
      paymentMode,
      screenshotUrl,
      screenshotBase64,
      screenshotUrls,
      screenshotBase64List
    } = req.body;

    if (!hrId) return res.status(400).json({ error: 'HR ID is required.' });
    if (!candidateName || !candidateName.trim()) return res.status(400).json({ error: 'Candidate Name is required.' });
    if (!accountHolderName || !accountHolderName.trim()) return res.status(400).json({ error: 'Account Holder Name (Payer Name) is required.' });
    if (!amount || Number(amount) <= 0) return res.status(400).json({ error: 'Valid payment amount is required.' });
    if (!utrNumber || !utrNumber.trim()) return res.status(400).json({ error: 'UTR / Transaction Reference Number is required.' });

    // Look up HR user to resolve HR details and Branch
    let finalHrName = hrName;
    let finalHrCode = hrCode;
    let finalBranch = req.body.branch || '';
    let finalBmId = req.body.branchManagerId || '';
    let finalBmName = req.body.branchManagerName || '';

    const hrOrConditions = [];
    if (hrId) {
      hrOrConditions.push({ id: hrId });
      if (mongoose.Types.ObjectId.isValid(hrId)) hrOrConditions.push({ _id: hrId });
    }
    if (hrCode) {
      hrOrConditions.push({ referralCode: new RegExp(`^${hrCode.trim()}$`, 'i') });
    }
    const hrUser = hrOrConditions.length > 0 ? await UserModel.findOne({ $or: hrOrConditions }).lean() : null;
    if (hrUser) {
      finalHrName = finalHrName || hrUser.name;
      finalHrCode = finalHrCode || hrUser.referralCode || hrUser.employeeId || hrUser.id;
      if (!finalBranch && hrUser.branch) finalBranch = hrUser.branch;
      if (!finalBranch && hrUser.teamLeaderId) {
        const tl = await UserModel.findOne({ id: hrUser.teamLeaderId }).lean();
        if (tl && tl.branch) finalBranch = tl.branch;
        if (tl && tl.branchManagerId) finalBmId = finalBmId || tl.branchManagerId;
      }
      if (hrUser.branchManagerId) finalBmId = finalBmId || hrUser.branchManagerId;
    }

    finalBranch = finalBranch && /(bengaluru|bangalore)/i.test(finalBranch) ? 'Bengaluru' : 'Krishnagiri';
    if (finalBmId && !finalBmName) {
      const bm = await UserModel.findOne({ id: finalBmId }).lean();
      if (bm) finalBmName = bm.name;
    }

    // Process screenshot
    const rawImages = [];
    if (Array.isArray(screenshotBase64List)) rawImages.push(...screenshotBase64List);
    if (Array.isArray(screenshotUrls)) rawImages.push(...screenshotUrls);
    if (screenshotBase64) rawImages.push(screenshotBase64);
    if (screenshotUrl) rawImages.push(screenshotUrl);

    const seenInputs = new Set();
    const finalScreenshots = [];
    for (const item of rawImages) {
      if (!item || typeof item !== 'string') continue;
      if (seenInputs.has(item)) continue;
      seenInputs.add(item);
      const saved = item.startsWith('data:') ? saveBase64Image(item) : item;
      if (saved && !finalScreenshots.includes(saved)) {
        finalScreenshots.push(saved);
      }
      if (finalScreenshots.length >= 10) break;
    }
    const finalScreenshot = finalScreenshots[0] || '';

    const newProof = new BankProofModel({
      id: `bp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      hrId,
      hrName: finalHrName || 'HR Team Member',
      hrCode: finalHrCode || '',
      branch: finalBranch,
      branchManagerId: finalBmId,
      branchManagerName: finalBmName,
      candidateId: candidateId || '',
      candidateName: candidateName.trim(),
      candidatePhone: (candidatePhone || '').trim(),
      jobTitle: (jobTitle || '').trim(),
      bankName: (bankName || '').trim(),
      accountHolderName: accountHolderName.trim(),
      amount: Number(amount),
      utrNumber: utrNumber.trim(),
      paymentDate: paymentDate || new Date().toISOString().split('T')[0],
      paymentMode: paymentMode || 'UPI/GPay',
      screenshotUrl: finalScreenshot,
      screenshotUrls: finalScreenshots,
      status: 'pending',
      adminNote: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    await newProof.save();

    res.status(201).json({
      message: 'Bank payment proof submitted successfully. Pending Admin verification.',
      proof: newProof
    });
  } catch (err) {
    console.error('Error submitting bank proof:', err);
    res.status(500).json({ error: 'Failed to submit bank proof.' });
  }
});

// ==============================================================
// 2. GET /hr/:hrId - HR retrieves their submitted payment proofs
// ==============================================================
router.get('/hr/:hrId', async (req, res) => {
  try {
    const { hrId } = req.params;
    const proofs = await BankProofModel.find({ hrId }).sort({ createdAt: -1 }).lean();

    const stats = {
      total: proofs.length,
      pending: proofs.filter(p => p.status === 'pending').length,
      approved: proofs.filter(p => p.status === 'approved').length,
      rejected: proofs.filter(p => p.status === 'rejected').length,
      approvedAmount: proofs.filter(p => p.status === 'approved').reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    };

    res.json({ proofs, stats });
  } catch (err) {
    console.error('Error fetching HR bank proofs:', err);
    res.status(500).json({ error: 'Failed to fetch bank proofs.' });
  }
});

// ==============================================================
// 3. GET /admin/all - Admin & Branch Manager retrieve payment proofs
// ==============================================================
router.get('/admin/all', async (req, res) => {
  try {
    const { q, status, branch } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (branch && branch !== 'all') {
      const cleanBranch = /(bengaluru|bangalore)/i.test(branch) ? 'Bengaluru' : 'Krishnagiri';
      filter.branch = cleanBranch;
    }

    if (q && q.trim()) {
      const searchRegex = new RegExp(q.trim(), 'i');
      const numQuery = Number(q.trim());
      const orConditions = [
        { utrNumber: searchRegex },
        { candidateName: searchRegex },
        { candidatePhone: searchRegex },
        { accountHolderName: searchRegex },
        { hrName: searchRegex },
        { hrCode: searchRegex },
        { bankName: searchRegex },
        { jobTitle: searchRegex },
        { branch: searchRegex },
        { verifiedByName: searchRegex }
      ];
      if (!isNaN(numQuery)) {
        orConditions.push({ amount: numQuery });
      }
      filter.$or = orConditions;
    }

    const [rawProofs, rawAllProofs, hrUsers] = await Promise.all([
      BankProofModel.find(filter).sort({ createdAt: -1 }).lean(),
      BankProofModel.find({}).lean(),
      UserModel.find({ role: { $in: ['hr', 'wfh_hr', 'team_leader', 'agent'] } }, { id: 1, referralCode: 1, branch: 1, teamLeaderId: 1 }).lean()
    ]);

    const userById = {};
    const userByCode = {};
    (hrUsers || []).forEach(u => {
      if (u.id) userById[u.id] = u;
      if (u.referralCode) userByCode[String(u.referralCode).toLowerCase()] = u;
    });

    const enrichBranch = (p) => {
      if (p.branch) return p;
      const hr = (p.hrId && userById[p.hrId]) || (p.hrCode && userByCode[String(p.hrCode).toLowerCase()]);
      let rawB = hr?.branch || '';
      if (!rawB && hr?.teamLeaderId && userById[hr.teamLeaderId]) {
        rawB = userById[hr.teamLeaderId].branch || '';
      }
      if (!rawB) return p;
      return {
        ...p,
        branch: /(bengaluru|bangalore)/i.test(rawB) ? 'Bengaluru' : 'Krishnagiri'
      };
    };

    const proofs = (rawProofs || []).map(enrichBranch);
    const allProofs = (rawAllProofs || []).map(enrichBranch);

    // Calculate Today's Date in IST (Asia/Kolkata)
    const now = new Date();
    const istDateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);

    const isToday = (dateVal) => {
      if (!dateVal) return false;
      try {
        const dStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(dateVal));
        return dStr === istDateStr;
      } catch (e) {
        return String(dateVal).startsWith(istDateStr);
      }
    };

    // Filter proofs for stats
    const branchProofs = branch && branch !== 'all' 
      ? allProofs.filter(p => p.branch === (/(bengaluru|bangalore)/i.test(branch) ? 'Bengaluru' : 'Krishnagiri'))
      : allProofs;

    const isKgBmApproved = (p) => {
      if (p.status !== 'approved') return false;
      const isBm = p.verifiedByRole === 'branch_manager' || /branch manager/i.test(p.verifiedByName || '');
      if (!isBm) return false;
      const vb = `${p.verifiedBranch || ''} ${p.verifiedByName || ''} ${p.branch || ''}`.toLowerCase();
      return !vb.includes('bengaluru') && !vb.includes('bangalore');
    };

    const isBlrBmApproved = (p) => {
      if (p.status !== 'approved') return false;
      const isBm = p.verifiedByRole === 'branch_manager' || /branch manager/i.test(p.verifiedByName || '');
      if (!isBm) return false;
      const vb = `${p.verifiedBranch || ''} ${p.verifiedByName || ''} ${p.branch || ''}`.toLowerCase();
      return vb.includes('bengaluru') || vb.includes('bangalore');
    };

    const isAdminApproved = (p) => {
      if (p.status !== 'approved') return false;
      return !isKgBmApproved(p) && !isBlrBmApproved(p);
    };

    const kgBmApprovedList = branchProofs.filter(isKgBmApproved);
    const blrBmApprovedList = branchProofs.filter(isBlrBmApproved);
    const adminApprovedList = branchProofs.filter(isAdminApproved);

    const stats = {
      total: branchProofs.length,
      pending: branchProofs.filter(p => p.status === 'pending').length,
      approved: branchProofs.filter(p => p.status === 'approved').length,
      rejected: branchProofs.filter(p => p.status === 'rejected').length,
      approvedAmount: branchProofs.filter(p => p.status === 'approved').reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      pendingAmount: branchProofs.filter(p => p.status === 'pending').reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      krishnagiriBmApproved: kgBmApprovedList.length,
      krishnagiriBmApprovedAmount: kgBmApprovedList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      bengaluruBmApproved: blrBmApprovedList.length,
      bengaluruBmApprovedAmount: blrBmApprovedList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      adminApproved: adminApprovedList.length,
      adminApprovedAmount: adminApprovedList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    };

    // Today's Branch Approvals Breakdown for Admin
    const kgTodayApproved = allProofs.filter(p => 
      p.branch === 'Krishnagiri' && 
      p.status === 'approved' && 
      isToday(p.verifiedAt || p.updatedAt)
    );
    const blrTodayApproved = allProofs.filter(p => 
      p.branch === 'Bengaluru' && 
      p.status === 'approved' && 
      isToday(p.verifiedAt || p.updatedAt)
    );

    const kgPending = allProofs.filter(p => p.branch === 'Krishnagiri' && p.status === 'pending');
    const blrPending = allProofs.filter(p => p.branch === 'Bengaluru' && p.status === 'pending');

    const todayBranchStats = {
      todayDate: istDateStr,
      krishnagiri: {
        todayApprovedCount: kgTodayApproved.length,
        todayApprovedAmount: kgTodayApproved.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
        pendingCount: kgPending.length,
        pendingAmount: kgPending.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
        totalApprovedAmount: allProofs.filter(p => p.branch === 'Krishnagiri' && p.status === 'approved').reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      },
      bengaluru: {
        todayApprovedCount: blrTodayApproved.length,
        todayApprovedAmount: blrTodayApproved.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
        pendingCount: blrPending.length,
        pendingAmount: blrPending.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
        totalApprovedAmount: allProofs.filter(p => p.branch === 'Bengaluru' && p.status === 'approved').reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      },
      todayTotalApprovedCount: kgTodayApproved.length + blrTodayApproved.length,
      todayTotalApprovedAmount: kgTodayApproved.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) + blrTodayApproved.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    };

    res.json({ proofs, stats, todayBranchStats });
  } catch (err) {
    console.error('Error fetching admin bank proofs:', err);
    res.status(500).json({ error: 'Failed to fetch bank proofs.' });
  }
});

// ==============================================================
// 4. PUT /verify/:id - Admin or Branch Manager Approves or Rejects Payment Proof
// ==============================================================
router.put('/verify/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNote, verifiedBy, verifiedByName, verifiedByRole, verifiedBranch } = req.body;

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be approved, rejected, or pending.' });
    }

    const proof = await BankProofModel.findOne({ id }).lean();
    if (!proof) {
      return res.status(404).json({ error: 'Payment proof not found.' });
    }

    let finalVerifiedBranch = verifiedBranch || '';
    if (!finalVerifiedBranch && verifiedByName) {
      if (/bengaluru|bangalore/i.test(verifiedByName)) finalVerifiedBranch = 'Bengaluru';
      else if (/krishnagiri/i.test(verifiedByName)) finalVerifiedBranch = 'Krishnagiri';
    }
    if (!finalVerifiedBranch && verifiedByRole === 'branch_manager') {
      finalVerifiedBranch = proof.branch || '';
    }

    const updated = await BankProofModel.findOneAndUpdate(
      { id },
      {
        $set: {
          status,
          adminNote: adminNote !== undefined ? adminNote : '',
          verifiedBy: verifiedBy || 'Admin',
          verifiedByName: verifiedByName || 'Admin Management',
          verifiedByRole: verifiedByRole || 'admin',
          verifiedBranch: finalVerifiedBranch,
          verifiedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Bank proof not found.' });
    }

    res.json({
      message: `Bank payment proof ${status === 'approved' ? 'Approved' : (status === 'rejected' ? 'Rejected' : 'Updated')} successfully.`,
      proof: updated
    });
  } catch (err) {
    console.error('Error verifying bank proof:', err);
    res.status(500).json({ error: 'Failed to verify bank proof.' });
  }
});

// ==============================================================
// 5. DELETE /:id - Admin or HR deletes payment proof
// ==============================================================
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await BankProofModel.findOneAndDelete({ id });
    if (!deleted) {
      return res.status(404).json({ error: 'Bank proof not found.' });
    }
    res.json({ message: 'Bank payment proof deleted successfully.' });
  } catch (err) {
    console.error('Error deleting bank proof:', err);
    res.status(500).json({ error: 'Failed to delete bank proof.' });
  }
});

module.exports = router;
