const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { AdvertisementModel } = require('../db');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'advertisements');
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
    else if (mimeType.includes('gif')) ext = '.gif';

    const filename = `hr_ad_${Date.now()}_${Math.floor(Math.random() * 10000)}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
    return `/uploads/advertisements/${filename}`;
  } catch (err) {
    console.error('Error saving advertisement image:', err);
    return '';
  }
}

function normalizeBranchName(b) {
  const raw = String(b || '').trim();
  const low = raw.toLowerCase();
  if (!low) return '';
  if (low === 'all' || low === 'all branches') return 'All Branches';
  if (low.includes('krishnagiri')) return 'Krishnagiri';
  if (low.includes('bengaluru') || low.includes('bangalore') || low.includes('bangaluru')) return 'Bengaluru';
  if (low.includes('tirupattur') || low.includes('thirupattur')) return 'Tirupattur';
  if (low.includes('work from home') || low === 'wfh' || low === 'wfh_hr') return 'Work From Home';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function normalizeTargetBranches(val) {
  if (!Array.isArray(val)) return [];
  const cleaned = val.map((v) => normalizeBranchName(v)).filter(Boolean);
  if (cleaned.includes('All Branches')) return [];
  return Array.from(new Set(cleaned));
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

// GET /api/advertisements - Admin list all advertisements
router.get('/', async (req, res) => {
  try {
    const list = await AdvertisementModel.find({}).sort({ priority: 1, createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    console.error('Error fetching advertisements:', err);
    res.status(500).json({ error: 'Failed to fetch advertisements.' });
  }
});

// GET /api/advertisements/active - HR Portal & HR Mobile App active ads (branch-targeted)
router.get('/active', async (req, res) => {
  try {
    const { branch, role } = req.query;
    const userBranchNorm = normalizeBranchName(branch || '').toLowerCase();
    const isWfh = String(role || '').toLowerCase() === 'wfh_hr';

    const now = new Date();
    const ist = new Date(now.getTime() + 330 * 60 * 1000);
    const todayYmd = `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${String(ist.getUTCDate()).padStart(2, '0')}`;
    const list = await AdvertisementModel.find({ isActive: true }).sort({ priority: 1, createdAt: -1 }).lean();
    const filtered = (list || []).filter((ad) => {
      if (ad.startDate && ad.startDate > todayYmd) return false;
      if (ad.endDate && ad.endDate < todayYmd) return false;

      const targets = Array.isArray(ad.targetBranches)
        ? ad.targetBranches.map((t) => normalizeBranchName(t).toLowerCase()).filter(Boolean)
        : [];
      // No specific targetBranches -> show to all branches
      if (targets.length === 0 || targets.includes('all branches')) return true;

      if (isWfh && targets.includes('work from home')) return true;
      if (userBranchNorm && targets.includes(userBranchNorm)) return true;
      return false;
    });
    res.json(filtered);
  } catch (err) {
    console.error('Error fetching active advertisements:', err);
    res.status(500).json({ error: 'Failed to fetch active advertisements.' });
  }
});

// POST /api/advertisements - Create new advertisement
router.post('/', async (req, res) => {
  try {
    const {
      title,
      description,
      badgeText,
      mediaType,
      imageUrl,
      imageBase64,
      videoUrl,
      ctaText,
      ctaLink,
      isActive,
      startDate,
      endDate,
      targetBranches,
      priority,
      createdBy
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Advertisement title is required.' });
    }

    const finalImage = imageBase64 ? saveBase64Image(imageBase64) : (imageUrl ? saveBase64Image(imageUrl) : '');
    const finalVideo = String(videoUrl || '').trim();
    const resolvedMediaType = mediaType === 'video' || (!finalImage && finalVideo) ? 'video' : (finalVideo ? 'video' : 'image');
    const nowIso = new Date().toISOString();
    const created = await AdvertisementModel.create({
      id: `adv_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title: String(title).trim(),
      description: String(description || '').trim(),
      badgeText: String(badgeText || 'ANNOUNCEMENT').trim(),
      mediaType: resolvedMediaType,
      imageUrl: finalImage,
      videoUrl: finalVideo,
      ctaText: String(ctaText || '').trim(),
      ctaLink: String(ctaLink || '').trim(),
      isActive: isActive !== false,
      startDate: String(startDate || '').trim(),
      endDate: String(endDate || '').trim(),
      targetBranches: normalizeTargetBranches(targetBranches),
      priority: Number(priority) || 1,
      createdBy: createdBy || 'Admin',
      createdAt: nowIso,
      updatedAt: nowIso
    });

    res.status(201).json(created.toObject());
  } catch (err) {
    console.error('Error creating advertisement:', err);
    res.status(500).json({ error: 'Failed to create advertisement.' });
  }
});

// PUT /api/advertisements/:id - Update advertisement
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body, updatedAt: new Date().toISOString() };
    delete updateData._id;
    delete updateData.id;

    if (updateData.imageBase64) {
      updateData.imageUrl = saveBase64Image(updateData.imageBase64);
      delete updateData.imageBase64;
    } else if (updateData.imageUrl && String(updateData.imageUrl).startsWith('data:')) {
      updateData.imageUrl = saveBase64Image(updateData.imageUrl);
    }
    if (updateData.videoUrl !== undefined) {
      updateData.videoUrl = String(updateData.videoUrl || '').trim();
    }
    if (updateData.mediaType === 'image') {
      updateData.videoUrl = '';
    }
    if (updateData.priority !== undefined) {
      updateData.priority = Number(updateData.priority) || 1;
    }
    if (updateData.targetBranches !== undefined) {
      updateData.targetBranches = normalizeTargetBranches(updateData.targetBranches);
    }

    const updated = await AdvertisementModel.findOneAndUpdate(
      buildIdQuery(id),
      { $set: updateData },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Advertisement not found.' });
    }
    res.json(updated);
  } catch (err) {
    console.error('Error updating advertisement:', err);
    res.status(500).json({ error: 'Failed to update advertisement.' });
  }
});

// DELETE /api/advertisements/:id - Delete advertisement
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await AdvertisementModel.findOneAndDelete(buildIdQuery(id));
    if (!deleted) {
      return res.status(404).json({ error: 'Advertisement not found.' });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting advertisement:', err);
    res.status(500).json({ error: 'Failed to delete advertisement.' });
  }
});

module.exports = router;
