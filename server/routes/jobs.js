const express = require('express');
const router = express.Router();
const { JobModel, CompanyModel, CategoryModel, ApplicationModel, invalidateDBCache, getDBCacheVersion } = require('../db');
const { resolveJobBaseIncentive } = require('../utils/hrPayHelper');

const normalizeAdminProcessTag = (val) => {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'manipal') return 'Manipal';
  if (s === 'cracket' || s === 'crackit') return 'Cracket';
  return '';
};

const resolveAssetUrl = (rawUrl, baseUrl) => {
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
};

const mapCompanyGallery = (galleryPhotos, baseUrl) => {
  if (!Array.isArray(galleryPhotos)) return [];
  return galleryPhotos
    .filter(p => p && p.url)
    .map(p => ({ url: resolveAssetUrl(p.url, baseUrl), caption: String(p.caption || '').trim() }));
};

// In-memory cache for companies & categories (rarely change)
let metaCache = { companies: null, categories: null, timestamp: 0, version: -1 };
const META_TTL = 30000; // 30s cache

async function getJobMeta() {
  const now = Date.now();
  const ver = getDBCacheVersion();
  if (metaCache.companies && metaCache.categories && metaCache.version === ver && (now - metaCache.timestamp < META_TTL)) {
    return metaCache;
  }
  const [companies, categories] = await Promise.all([
    CompanyModel.find({}).lean(),
    CategoryModel.find({}).lean()
  ]);
  metaCache = { companies: companies || [], categories: categories || [], timestamp: now, version: ver };
  return metaCache;
}

// GET /api/jobs (supports query: categoryId, companyId, status, search, location)
router.get('/', async (req, res) => {
  try {
    const { categoryId, companyId, status, search, location } = req.query;
    const filter = {};
    if (categoryId) filter.categoryId = categoryId;
    if (companyId) filter.companyId = companyId;
    if (status) filter.status = new RegExp(`^${status}$`, 'i');
    if (location) filter.location = new RegExp(location, 'i');
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { skills: searchRegex }
      ];
    }

    const [jobs, { companies, categories }] = await Promise.all([
      JobModel.find(filter).lean(),
      getJobMeta()
    ]);

    // Populate company and category details for easy UI rendering
    const isPublicScope = String(req.query.scope || '').toLowerCase() === 'public';
    const proto = req.get('x-forwarded-proto') || req.protocol;
    const baseUrl = process.env.API_BASE_URL || `${proto}://${req.get('host')}`;
    const populated = (jobs || []).map(job => {
      const company = companies.find(c => c.id === job.companyId);
      const category = categories.find(cat => cat.id === job.categoryId);
      const companyLogo = company ? resolveAssetUrl(company.logo || '', baseUrl) : '';
      const companyGallery = company ? mapCompanyGallery(company.galleryPhotos, baseUrl) : [];
      const mapped = {
        ...job,
        companyName: company ? company.name : 'Unknown Company',
        companyLogo,
        companyDescription: company ? (company.description || '') : '',
        companyWebsite: company ? (company.website || '') : '',
        companyGallery,
        categoryName: category ? category.name : 'Uncategorized'
      };
      if (isPublicScope) {
        delete mapped.adminProcessTag;
      }
      return mapped;
    });

    populated.sort((a, b) => {
      if (a.order !== undefined && b.order !== undefined && a.order !== b.order) {
        return Number(a.order) - Number(b.order);
      }
      return 0;
    });

    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch jobs from MongoDB Atlas.' });
  }
});

// GET /api/jobs/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [job, { companies, categories }] = await Promise.all([
      JobModel.findOne({ id }).lean(),
      getJobMeta()
    ]);

    if (!job) {
      return res.status(404).json({ error: 'Job not found.' });
    }

    const company = companies.find(c => c.id === job.companyId);
    const category = categories.find(cat => cat.id === job.categoryId);
    const proto = req.get('x-forwarded-proto') || req.protocol;
    const baseUrl = `${proto}://${req.get('host')}`;
    const companyLogo = company ? resolveAssetUrl(company.logo || '', baseUrl) : '';
    const companyGallery = company ? mapCompanyGallery(company.galleryPhotos, baseUrl) : [];

    const responseObj = {
      ...job,
      companyName: company ? company.name : 'Unknown Company',
      companyLogo,
      companyDescription: company ? company.description : '',
      companyWebsite: company ? company.website : '',
      companyGallery,
      categoryName: category ? category.name : 'Uncategorized'
    };
    if (String(req.query.scope || '').toLowerCase() === 'public') {
      delete responseObj.adminProcessTag;
    }
    res.json(responseObj);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch job from MongoDB Atlas.' });
  }
});

// POST /api/jobs
router.post('/', async (req, res) => {
  try {
    const {
      companyId,
      categoryId,
      title,
      jobType = 'Full Time',
      location,
      experience,
      qualification,
      salary,
      trainingPeriod,
      trainingFee,
      feeRefundType,
      feeRefundDetails,
      interviewCrackFee,
      ficTrainingOfferEnabled = false,
      ficTrainingOfferFee = '',
      ficTrainingOfferLabel = '',
      ficTrainingOfferEndDate = '',
      interviewFeeStage,
      interviewFeeDetails,
      ficTrainingPeriod,
      trainingDetails,
      trainingTitle,
      trainingSubtext,
      stipendTitle,
      stipendSubtext,
      salarySubtext,
      locationSubtext,
      bondPeriod,
      originalsRequired,
      trainingPhases = [],
      openings = 1,
      description,
      responsibilities = [],
      requirements = [],
      skills = [],
      interviewSteps = [],
      documentsRequired = [],
      lastDate,
      hrIncentiveFree = 0,
      hrIncentivePaid = 0,
      adminProcessTag = '',
      status = 'Active'
    } = req.body;

    if (!companyId || !categoryId || !title) {
      return res.status(400).json({ error: 'Company ID, Category ID, and Job Title are required.' });
    }

    const newJob = {
      id: 'job_' + Date.now(),
      companyId,
      categoryId,
      title,
      jobType,
      location: location || 'Flexible',
      experience: experience || '0 - 1 Years',
      qualification: qualification || 'Any Degree',
      salary: salary || 'As per industry standards',
      trainingPeriod: trainingPeriod || '',
      trainingFee: trainingFee || '',
      feeRefundType: feeRefundType || '',
      feeRefundDetails: feeRefundDetails || '',
      interviewCrackFee: interviewCrackFee || '',
      ficTrainingOfferEnabled: Boolean(ficTrainingOfferEnabled),
      ficTrainingOfferFee: String(ficTrainingOfferFee || '').trim(),
      ficTrainingOfferLabel: String(ficTrainingOfferLabel || '').trim(),
      ficTrainingOfferEndDate: String(ficTrainingOfferEndDate || '').trim(),
      interviewFeeStage: interviewFeeStage || '',
      interviewFeeDetails: interviewFeeDetails || '',
      ficTrainingPeriod: ficTrainingPeriod || '',
      trainingDetails: trainingDetails || null,
      trainingTitle: trainingTitle || '',
      trainingSubtext: trainingSubtext || '',
      stipendTitle: stipendTitle || '',
      stipendSubtext: stipendSubtext || '',
      salarySubtext: salarySubtext || '',
      locationSubtext: locationSubtext || '',
      bondPeriod: bondPeriod || '',
      originalsRequired: originalsRequired || '',
      trainingPhases: Array.isArray(trainingPhases) ? trainingPhases : [],
      openings: Number(openings) || 1,
      description: description || '',
      responsibilities: Array.isArray(responsibilities) ? responsibilities : [],
      requirements: Array.isArray(requirements) ? requirements : [],
      skills: Array.isArray(skills) ? skills : [],
      interviewSteps: Array.isArray(interviewSteps) ? interviewSteps : [],
      documentsRequired: Array.isArray(documentsRequired) ? documentsRequired : [],
      lastDate: lastDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      hrIncentiveFree: Number(hrIncentiveFree) || 0,
      hrIncentivePaid: Number(hrIncentivePaid) || 0,
      adminProcessTag: normalizeAdminProcessTag(adminProcessTag),
      status,
      createdAt: new Date().toISOString()
    };

    const savedJob = await JobModel.create(newJob);
    invalidateDBCache();
    console.log('✅ New Job saved directly into MongoDB Atlas Cloud:', savedJob.id);
    res.status(201).json(savedJob.toObject());
  } catch (err) {
    console.error('Error creating job in MongoDB Atlas:', err);
    res.status(500).json({ error: 'Failed to save job into MongoDB Atlas.' });
  }
});

// PUT /api/jobs/fic-training-offers/bulk (Apply or remove Training Fee Offer on selected jobs)
router.put('/fic-training-offers/bulk', async (req, res) => {
  try {
    const {
      jobIds = [],
      offerEnabled = true,
      offerFee = '',
      offerLabel = '',
      offerEndDate = '',
      discountPercent = null
    } = req.body || {};

    if (!Array.isArray(jobIds) || jobIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one job to update.' });
    }
    const cleanIds = jobIds.map((x) => String(x || '').trim()).filter(Boolean);
    const enabled = Boolean(offerEnabled);
    const cleanFee = String(offerFee || '').trim();
    const cleanLabel = String(offerLabel || '').trim();
    const cleanEndDate = String(offerEndDate || '').trim();
    const parsedPct = Number(discountPercent);
    const hasValidPct = Number.isFinite(parsedPct) && parsedPct > 0 && parsedPct < 100;

    if (enabled && !cleanFee && !hasValidPct) {
      return res.status(400).json({ error: 'Offer Training Fee or valid Discount % is required when enabling offer.' });
    }

    if (enabled && !cleanFee && hasValidPct) {
      const targetJobs = await JobModel.find({ id: { $in: cleanIds } }).lean();
      const nowIso = new Date().toISOString();
      const ops = [];
      targetJobs.forEach((job) => {
        const baseStr = String(job.interviewCrackFee || job.trainingFee || '').trim();
        if (!baseStr || /^\s*no\s*fee/i.test(baseStr) || /\bfree\b/i.test(baseStr)) return;
        const m = baseStr.match(/[\d,]+(?:\.\d+)?/);
        const baseNum = m ? Number(m[0].replace(/,/g, '')) : 0;
        if (!Number.isFinite(baseNum) || baseNum < 100) return;
        const roundedOffer = Math.round(baseNum * (1 - parsedPct / 100));
        if (roundedOffer <= 0) return;
        const formattedNum = roundedOffer.toLocaleString('en-IN');
        const computedFeeStr = /rs\.?$/i.test(baseStr)
          ? `${formattedNum} Rs`
          : (/^₹/.test(baseStr) ? `₹${formattedNum}` : formattedNum);
        ops.push({
          updateOne: {
            filter: { id: job.id },
            update: {
              $set: {
                ficTrainingOfferEnabled: true,
                ficTrainingOfferFee: computedFeeStr,
                ficTrainingOfferLabel: cleanLabel || `${parsedPct}% OFF`,
                ficTrainingOfferEndDate: cleanEndDate,
                updatedAt: nowIso
              }
            }
          }
        });
      });

      if (ops.length === 0) {
        return res.status(400).json({ error: 'Selected roles do not have a valid numeric base training fee to calculate discount.' });
      }
      const bulkResult = await JobModel.bulkWrite(ops);
      invalidateDBCache();
      return res.json({
        success: true,
        matchedCount: bulkResult.matchedCount || ops.length,
        modifiedCount: bulkResult.modifiedCount || ops.length
      });
    }

    const updateSet = enabled
      ? {
        ficTrainingOfferEnabled: true,
        ficTrainingOfferFee: cleanFee,
        ficTrainingOfferLabel: cleanLabel || 'Special Offer',
        ficTrainingOfferEndDate: cleanEndDate,
        updatedAt: new Date().toISOString()
      }
      : {
        ficTrainingOfferEnabled: false,
        ficTrainingOfferFee: '',
        ficTrainingOfferLabel: '',
        ficTrainingOfferEndDate: '',
        updatedAt: new Date().toISOString()
      };

    const result = await JobModel.updateMany(
      { id: { $in: cleanIds } },
      { $set: updateSet }
    );
    invalidateDBCache();

    res.json({
      success: true,
      matchedCount: result.matchedCount || 0,
      modifiedCount: result.modifiedCount || 0
    });
  } catch (err) {
    console.error('Error bulk updating FIC training offers:', err);
    res.status(500).json({ error: 'Failed to update training fee offers.' });
  }
});

// PUT /api/jobs/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const nowIso = new Date().toISOString();
    const updateObj = { ...req.body, updatedAt: nowIso };
    if (req.body.adminProcessTag !== undefined) {
      updateObj.adminProcessTag = normalizeAdminProcessTag(req.body.adminProcessTag);
    }

    const existingJob = await JobModel.findOne({ id }).lean();
    if (!existingJob) {
      return res.status(404).json({ error: 'Job opening not found.' });
    }

    const prevFree = Number(existingJob.hrIncentiveFree) || 0;
    const prevPaid = Number(existingJob.hrIncentivePaid) || 0;
    const prevAmt = Number(existingJob.hrIncentiveAmount) || 0;
    const nextFree = req.body.hrIncentiveFree !== undefined ? (Number(req.body.hrIncentiveFree) || 0) : prevFree;
    const nextPaid = req.body.hrIncentivePaid !== undefined ? (Number(req.body.hrIncentivePaid) || 0) : prevPaid;
    const nextAmt = req.body.hrIncentiveAmount !== undefined ? (Number(req.body.hrIncentiveAmount) || 0) : prevAmt;
    const incentiveChanged = nextFree !== prevFree || nextPaid !== prevPaid || nextAmt !== prevAmt;

    if (incentiveChanged) {
      updateObj.incentiveUpdatedAt = nowIso;
      // Snapshot & lock the previous job incentive onto all existing unlocked applications before updating the job
      const unlockedApps = await ApplicationModel.find({
        jobId: id,
        incentiveLocked: { $ne: true }
      }).lean();

      if (unlockedApps.length > 0) {
        const bulkOps = unlockedApps.map((app) => {
          const { isPaidFlow, fallback: oldRate } = resolveJobBaseIncentive(app, existingJob);
          let currentAmt = Number(app.incentiveAmount);
          if (isNaN(currentAmt) || currentAmt <= 0) {
            currentAmt = oldRate;
          } else if (!isPaidFlow && prevPaid > 0 && currentAmt === prevPaid && prevPaid > prevFree) {
            currentAmt = oldRate;
          }
          return {
            updateOne: {
              filter: { id: app.id },
              update: {
                $set: {
                  incentiveAmount: currentAmt,
                  incentiveLocked: true,
                  incentiveLockedAt: nowIso
                }
              }
            }
          };
        });
        await ApplicationModel.bulkWrite(bulkOps);
      }
    }

    const updated = await JobModel.findOneAndUpdate({ id }, { $set: updateObj }, { new: true }).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Job opening not found.' });
    }

    invalidateDBCache();
    res.json(updated);
  } catch (err) {
    console.error('Error updating job in MongoDB Atlas:', err);
    res.status(500).json({ error: 'Failed to update job in MongoDB Atlas.' });
  }
});

// DELETE /api/jobs/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await JobModel.deleteOne({ id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Job opening not found.' });
    }
    invalidateDBCache();
    res.json({ message: 'Job opening deleted successfully from MongoDB Atlas.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete job from MongoDB Atlas.' });
  }
});

module.exports = router;

