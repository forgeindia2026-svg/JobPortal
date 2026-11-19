const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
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
      screenshotBase64
    } = req.body;

    if (!hrId) return res.status(400).json({ error: 'HR ID is required.' });
    if (!candidateName || !candidateName.trim()) return res.status(400).json({ error: 'Candidate Name is required.' });
    if (!accountHolderName || !accountHolderName.trim()) return res.status(400).json({ error: 'Account Holder Name (Payer Name) is required.' });
    if (!amount || Number(amount) <= 0) return res.status(400).json({ error: 'Valid payment amount is required.' });
    if (!utrNumber || !utrNumber.trim()) return res.status(400).json({ error: 'UTR / Transaction Reference Number is required.' });

    // Look up HR user if name/code not provided
    let finalHrName = hrName;
    let finalHrCode = hrCode;
    if (!finalHrName || !finalHrCode) {
      const hrUser = await UserModel.findOne({ id: hrId }).lean();
      if (hrUser) {
        finalHrName = finalHrName || hrUser.name;
        finalHrCode = finalHrCode || hrUser.referralCode || hrUser.employeeId || hrUser.id;
      }
    }

    // Process screenshot
    let finalScreenshot = '';
    if (screenshotBase64) {
      finalScreenshot = saveBase64Image(screenshotBase64);
    } else if (screenshotUrl) {
      finalScreenshot = saveBase64Image(screenshotUrl);
    }

    const newProof = new BankProofModel({
      id: `bp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      hrId,
      hrName: finalHrName || 'HR Team Member',
      hrCode: finalHrCode || '',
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
// 3. GET /admin/all - Admin retrieves all payment proofs with search
// ==============================================================
router.get('/admin/all', async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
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
        { jobTitle: searchRegex }
      ];
      if (!isNaN(numQuery)) {
        orConditions.push({ amount: numQuery });
      }
      filter.$or = orConditions;
    }

    const [proofs, allProofs] = await Promise.all([
      BankProofModel.find(filter).sort({ createdAt: -1 }).lean(),
      BankProofModel.find({}).lean()
    ]);

    const stats = {
      total: allProofs.length,
      pending: allProofs.filter(p => p.status === 'pending').length,
      approved: allProofs.filter(p => p.status === 'approved').length,
      rejected: allProofs.filter(p => p.status === 'rejected').length,
      approvedAmount: allProofs.filter(p => p.status === 'approved').reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      pendingAmount: allProofs.filter(p => p.status === 'pending').reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    };

    res.json({ proofs, stats });
  } catch (err) {
    console.error('Error fetching admin bank proofs:', err);
    res.status(500).json({ error: 'Failed to fetch bank proofs.' });
  }
});

// ==============================================================
// 4. PUT /verify/:id - Admin Approves or Rejects Payment Proof
// ==============================================================
router.put('/verify/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNote, verifiedBy, verifiedByName } = req.body;

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be approved, rejected, or pending.' });
    }

    const updated = await BankProofModel.findOneAndUpdate(
      { id },
      {
        $set: {
          status,
          adminNote: adminNote !== undefined ? adminNote : '',
          verifiedBy: verifiedBy || 'Admin',
          verifiedByName: verifiedByName || 'Admin Management',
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
