const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { CompanyModel, invalidateDBCache } = require('../db');

const GALLERY_UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'company_gallery');
if (!fs.existsSync(GALLERY_UPLOADS_DIR)) {
  fs.mkdirSync(GALLERY_UPLOADS_DIR, { recursive: true });
}

function saveCompanyGalleryImage(base64String) {
  if (!base64String || typeof base64String !== 'string') return '';
  const trimmed = base64String.trim();
  if (!trimmed.startsWith('data:')) return trimmed;
  try {
    const matches = trimmed.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) return '';
    const mimeType = matches[1];
    const buffer = Buffer.from(matches[2], 'base64');
    let ext = '.jpg';
    if (mimeType.includes('png')) ext = '.png';
    else if (mimeType.includes('webp')) ext = '.webp';
    else if (mimeType.includes('gif')) ext = '.gif';

    const filename = `comp_photo_${Date.now()}_${Math.floor(Math.random() * 10000)}${ext}`;
    fs.writeFileSync(path.join(GALLERY_UPLOADS_DIR, filename), buffer);
    return `/uploads/company_gallery/${filename}`;
  } catch (err) {
    console.error('Error saving company gallery image:', err);
    return '';
  }
}

function resolveMediaUrl(rawUrl, baseUrl) {
  let u = String(rawUrl || '').trim();
  if (!u) return '';
  if (u.match(/^https?:\/\/localhost(:\d+)?/)) {
    u = u.replace(/^https?:\/\/localhost(:\d+)?/, baseUrl);
  } else if (u.startsWith('http://api.jobs.forgeindiaconnect.in')) {
    u = u.replace('http://api.jobs.forgeindiaconnect.in', 'https://api.jobs.forgeindiaconnect.in');
  } else if (u.startsWith('/') && baseUrl) {
    u = `${baseUrl}${u}`;
  }
  return u;
}

function processIncomingGalleryPhotos(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map(item => {
      if (!item || typeof item !== 'object') return null;
      const savedUrl = saveCompanyGalleryImage(item.url || '');
      if (!savedUrl) return null;
      return {
        url: savedUrl,
        caption: String(item.caption || '').trim()
      };
    })
    .filter(Boolean);
}

// Fallback priority map for companies if displayOrder not explicitly stored yet
const defaultCompanyPriorityMap = {
  'YES Bank': 1,
  'IDFC First Bank': 2,
  'Bandhan Bank': 3,
  'HDFC Life': 4,
  'Aditya Birla Capital': 5,
  'Kotak Mahindra Bank': 6,
  'Mahindra Finance': 7,
  'Axis Bank': 8,
  'TATA AIG': 9,
  'Suryoday Small Finance Bank': 10
};

// GET /api/companies (optional query ?categoryId=xxx)
router.get('/', async (req, res) => {
  try {
    const { categoryId } = req.query;
    const filter = categoryId ? { categoryId } : {};
    const companies = await CompanyModel.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
    const proto = req.get('x-forwarded-proto') || req.protocol;
    const baseUrl = `${proto}://${req.get('host')}`;
    const formatted = (companies || []).map(c => {
      const logo = resolveMediaUrl(c.logo || '', baseUrl);
      const galleryPhotos = Array.isArray(c.galleryPhotos)
        ? c.galleryPhotos
            .filter(p => p && p.url)
            .map(p => ({ url: resolveMediaUrl(p.url, baseUrl), caption: String(p.caption || '').trim() }))
        : [];
      const order = c.displayOrder !== undefined && c.displayOrder !== null && c.displayOrder !== ''
        ? Number(c.displayOrder)
        : (defaultCompanyPriorityMap[c.name] ?? 99);
      return { ...c, logo, galleryPhotos, displayOrder: order };
    });

    formatted.sort((a, b) => (a.displayOrder - b.displayOrder) || (a.name || '').localeCompare(b.name || ''));

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch companies from MongoDB Atlas.' });
  }
});

// PUT /api/companies/reorder (Batch reorder)
router.put('/reorder', async (req, res) => {
  try {
    const { orders } = req.body; // array of { id, displayOrder }
    if (!Array.isArray(orders)) {
      return res.status(400).json({ error: 'orders array is required' });
    }

    const updates = orders.map(({ id, displayOrder }) =>
      CompanyModel.updateOne(
        { id },
        { $set: { displayOrder: Number(displayOrder), updatedAt: new Date().toISOString() } }
      )
    );
    await Promise.all(updates);

    res.json({ message: 'Companies reordered successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reorder companies.' });
  }
});

// POST /api/companies
router.post('/', async (req, res) => {
  try {
    const { categoryId, name, logo, description, website, status = 'Active', displayOrder, galleryPhotos } = req.body;
    if (!name || !categoryId) {
      return res.status(400).json({ error: 'Company name and category ID are required.' });
    }

    const orderNum = displayOrder !== undefined && displayOrder !== null && displayOrder !== ''
      ? Number(displayOrder)
      : (defaultCompanyPriorityMap[name] ?? 99);

    const newCompany = {
      id: 'comp_' + Date.now(),
      categoryId,
      name,
      logo: logo || '/logos/axis_bank.svg',
      description: description || '',
      website: website || '',
      galleryPhotos: processIncomingGalleryPhotos(galleryPhotos),
      status,
      displayOrder: orderNum,
      createdAt: new Date().toISOString()
    };

    const saved = await CompanyModel.create(newCompany);
    invalidateDBCache();
    res.status(201).json(saved.toObject());
  } catch (err) {
    res.status(500).json({ error: 'Failed to save company into MongoDB Atlas.' });
  }
});

// PUT /api/companies/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body, updatedAt: new Date().toISOString() };
    if (updateData.displayOrder !== undefined && updateData.displayOrder !== null && updateData.displayOrder !== '') {
      updateData.displayOrder = Number(updateData.displayOrder);
    }
    if (req.body.galleryPhotos !== undefined) {
      updateData.galleryPhotos = processIncomingGalleryPhotos(req.body.galleryPhotos);
    }
    const updated = await CompanyModel.findOneAndUpdate({ id }, { $set: updateData }, { new: true }).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Company not found.' });
    }

    invalidateDBCache();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update company in MongoDB Atlas.' });
  }
});

// DELETE /api/companies/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await CompanyModel.deleteOne({ id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Company not found.' });
    }
    invalidateDBCache();
    res.json({ message: 'Company deleted successfully from MongoDB Atlas.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete company from MongoDB Atlas.' });
  }
});

module.exports = router;

