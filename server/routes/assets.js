const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { AssetModel } = require('../db');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'assets');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function saveBase64Image(base64String) {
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
    const filename = `asset_${Date.now()}_${Math.floor(Math.random() * 10000)}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
    return `/uploads/assets/${filename}`;
  } catch (err) {
    console.error('Error saving asset image:', err);
    return '';
  }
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

function normalizeBranchName(b) {
  const raw = String(b || '').trim();
  const low = raw.toLowerCase();
  if (!low || low.includes('krishnagiri')) return 'Krishnagiri';
  if (low.includes('bengaluru') || low.includes('bangalore') || low.includes('bangaluru')) return 'Bengaluru';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

// GET /api/assets - List assets (optional ?branch=, ?category=, ?status=)
router.get('/', async (req, res) => {
  try {
    const { branch, category, status } = req.query;
    const allAssets = await AssetModel.find({}).sort({ createdAt: -1 }).lean();

    let filtered = allAssets;
    if (branch && String(branch).toLowerCase() !== 'all') {
      const targetNorm = normalizeBranchName(branch).toLowerCase();
      filtered = filtered.filter((a) => normalizeBranchName(a.branch).toLowerCase() === targetNorm);
    }
    if (category && String(category).toLowerCase() !== 'all') {
      filtered = filtered.filter((a) => String(a.category || '').toLowerCase() === String(category).toLowerCase());
    }
    if (status && String(status).toLowerCase() !== 'all') {
      filtered = filtered.filter((a) => String(a.status || '').toLowerCase() === String(status).toLowerCase());
    }

    const stats = {
      totalItems: filtered.length,
      totalQty: filtered.reduce((s, a) => s + (Number(a.quantity) || 1), 0),
      inUse: filtered.filter((a) => String(a.status || '').toLowerCase() === 'in use').length,
      available: filtered.filter((a) => String(a.status || '').toLowerCase() === 'available').length,
      underRepair: filtered.filter((a) => ['under repair', 'damaged'].includes(String(a.status || '').toLowerCase()) || String(a.condition || '').toLowerCase() === 'needs repair').length,
      totalValue: filtered.reduce((s, a) => s + ((Number(a.purchaseValue) || 0) * (Number(a.quantity) || 1)), 0)
    };

    res.json({ assets: filtered, stats });
  } catch (err) {
    console.error('Error fetching assets:', err);
    res.status(500).json({ error: 'Failed to fetch assets.' });
  }
});

// POST /api/assets - Add new asset
router.post('/', async (req, res) => {
  try {
    const {
      assetName,
      assetCode,
      category,
      serialNumber,
      branch,
      assignedToName,
      assignedToRole,
      quantity,
      purchaseDate,
      purchaseValue,
      condition,
      status,
      notes,
      photoBase64,
      photoUrl,
      createdBy,
      createdByName,
      createdByRole
    } = req.body;

    if (!assetName || !String(assetName).trim()) {
      return res.status(400).json({ error: 'Asset name is required.' });
    }

    const savedPhoto = photoBase64 ? saveBase64Image(photoBase64) : (photoUrl ? saveBase64Image(photoUrl) : '');
    const nowIso = new Date().toISOString();

    const created = await AssetModel.create({
      id: `ast_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      assetName: String(assetName).trim(),
      assetCode: String(assetCode || '').trim(),
      category: String(category || 'Laptop').trim(),
      serialNumber: String(serialNumber || '').trim(),
      branch: normalizeBranchName(branch || 'Krishnagiri'),
      assignedToName: String(assignedToName || '').trim(),
      assignedToRole: String(assignedToRole || 'Office / Common').trim(),
      quantity: Math.max(1, Number(quantity) || 1),
      purchaseDate: String(purchaseDate || '').trim(),
      purchaseValue: Math.max(0, Number(purchaseValue) || 0),
      condition: String(condition || 'Good').trim(),
      status: String(status || 'In Use').trim(),
      notes: String(notes || '').trim(),
      photoUrl: savedPhoto,
      createdBy: String(createdBy || ''),
      createdByName: String(createdByName || 'Admin'),
      createdByRole: String(createdByRole || 'admin'),
      createdAt: nowIso,
      updatedAt: nowIso
    });

    res.status(201).json(created.toObject());
  } catch (err) {
    console.error('Error creating asset:', err);
    res.status(500).json({ error: 'Failed to create asset.' });
  }
});

// PUT /api/assets/:id - Update asset
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body, updatedAt: new Date().toISOString() };
    delete updateData._id;
    delete updateData.id;

    if (updateData.branch !== undefined) {
      updateData.branch = normalizeBranchName(updateData.branch);
    }
    if (updateData.quantity !== undefined) {
      updateData.quantity = Math.max(1, Number(updateData.quantity) || 1);
    }
    if (updateData.purchaseValue !== undefined) {
      updateData.purchaseValue = Math.max(0, Number(updateData.purchaseValue) || 0);
    }
    if (updateData.photoBase64) {
      updateData.photoUrl = saveBase64Image(updateData.photoBase64);
      delete updateData.photoBase64;
    } else if (updateData.photoUrl && String(updateData.photoUrl).startsWith('data:')) {
      updateData.photoUrl = saveBase64Image(updateData.photoUrl);
    }

    const updated = await AssetModel.findOneAndUpdate(
      buildIdQuery(id),
      { $set: updateData },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Asset not found.' });
    }
    res.json(updated);
  } catch (err) {
    console.error('Error updating asset:', err);
    res.status(500).json({ error: 'Failed to update asset.' });
  }
});

// DELETE /api/assets/:id - Delete asset
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await AssetModel.findOneAndDelete(buildIdQuery(id));
    if (!deleted) {
      return res.status(404).json({ error: 'Asset not found.' });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting asset:', err);
    res.status(500).json({ error: 'Failed to delete asset.' });
  }
});

module.exports = router;
