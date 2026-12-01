const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { ApplicationModel, UserModel, CandidateModel, JobModel, ItTrainingProcessModel, CompanyModel } = require('../db');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Helper: Resolve offer letter URL/data for persistent storage.
// - If it's already an HTTP URL, return as-is (Cloudinary/external URL)
// - If it's a base64 Data URL, return as-is (stored directly in MongoDB)
// - Otherwise return the string as-is
function saveOfferLetterBase64(dataString) {
  if (!dataString || typeof dataString !== 'string') return '';
  // Already a persistent URL (Cloudinary, etc.)
  if (dataString.startsWith('http://') || dataString.startsWith('https://')) return dataString;
  // Legacy local uploads path - return as-is
  if (dataString.startsWith('/uploads/')) return dataString;
  // Base64 Data URL - store directly in MongoDB (works on ephemeral servers like Render)
  if (dataString.startsWith('data:')) return dataString;
  // Any other string (e.g. plain URL without protocol)
  return dataString;
}

// GET /api/offer-letters (Role-filtered)
// Supports ?role=xxx&userId=xxx&branch=xxx&teamLeaderId=xxx&referralCode=xxx
router.get('/', async (req, res) => {
  try {
    const { role, userId, branch, teamLeaderId, referralCode } = req.query;

    const [allApps, candidates, jobs, itProcesses, companies, allUsers] = await Promise.all([
      ApplicationModel.find({ offerLetterUrl: { $exists: true, $ne: '' } }).sort({ offerLetterUploadedAt: -1 }).lean(),
      CandidateModel.find({}).lean(),
      JobModel.find({}).lean(),
      ItTrainingProcessModel.find({}).lean(),
      CompanyModel.find({}).lean(),
      UserModel.find({}).lean()
    ]);

    const candMap = Object.fromEntries(candidates.map(c => [String(c.id), c]));
    const jobMap = Object.fromEntries(jobs.map(j => [String(j.id), j]));
    (itProcesses || []).forEach(p => {
      if (!jobMap[String(p.id)]) {
        jobMap[String(p.id)] = {
          id: p.id,
          title: `${p.role || 'IT Trainee'} (${(p.processName || '').toUpperCase()})`,
          companyName: p.itCategory === 'Course' ? 'FIC IT Courses' : p.itCategory === 'Internship' ? 'FIC Free IT Internship' : 'FIC IT Training & Placement'
        };
      }
    });
    const compMap = Object.fromEntries(companies.map(c => [String(c.id), c]));
    const userMap = Object.fromEntries(allUsers.map(u => [String(u.id), u]));
    const refCodeMap = Object.fromEntries(allUsers.map(u => [String(u.referralCode || '').toLowerCase(), u]));

    // Populate apps
    const populated = allApps.map(app => {
      const cand = candMap[String(app.candidateId)] || app.candidateDetails || {};
      const job = jobMap[String(app.jobId)] || {};
      const comp = compMap[String(job.companyId)] || {};
      const refUser = refCodeMap[String(app.referredBy || '').toLowerCase()] || {};
      const uploader = userMap[String(app.offerLetterUploadedBy || '')] || {};

      return {
        ...app,
        candidateName: cand.name || app.candidateName || 'Candidate',
        candidateEmail: cand.email || app.candidateEmail || '',
        candidateMobile: cand.mobile || app.candidateMobile || '',
        candidateLocation: cand.location || '',
        jobTitle: job.title || app.jobTitle || 'Designation',
        companyName: comp.name || job.companyName || app.companyName || 'Company',
        hrName: refUser.name || app.hrName || app.referringHrName || 'Direct HR',
        hrCode: refUser.referralCode || app.referredBy || '',
        hrId: refUser.id || '',
        branch: refUser.branch || app.branch || 'General',
        teamLeaderId: refUser.teamLeaderId || '',
        branchManagerId: refUser.branchManagerId || '',
        uploaderName: uploader.name || app.offerLetterUploaderName || refUser.name || 'HR Executive'
      };
    });

    // Role filtering:
    let filtered = populated;

    if (role === 'agent' || role === 'partner') {
      const code = String(referralCode || '').toLowerCase().trim();
      filtered = populated.filter(a => {
        const ref = String(a.referredBy || '').toLowerCase().trim();
        const candRef = String(a.candidateDetails?.referredBy || '').toLowerCase().trim();
        const candUserId = String(a.candidateDetails?.userId || '');
        const matchCode = code && (ref === code || candRef === code);
        const matchUser = userId && (String(a.agentId) === String(userId) || String(a.partnerId) === String(userId) || candUserId === String(userId));
        return matchCode || matchUser;
      });
    } else if (role === 'hr' || role === 'wfh_hr') {
      const code = String(referralCode || '').toLowerCase();
      filtered = populated.filter(a => 
        (code && String(a.referredBy || '').toLowerCase() === code) ||
        (userId && String(a.hrId) === String(userId)) ||
        (userId && String(a.offerLetterUploadedBy) === String(userId))
      );
    } else if (role === 'team_leader') {
      const tlId = teamLeaderId || userId;
      // Get all HR IDs under this TL
      const teamHrCodes = allUsers
        .filter(u => ['hr', 'wfh_hr'].includes(u.role) && String(u.teamLeaderId) === String(tlId))
        .map(u => String(u.referralCode || '').toLowerCase());
      
      filtered = populated.filter(a => 
        String(a.teamLeaderId) === String(tlId) ||
        teamHrCodes.includes(String(a.referredBy || '').toLowerCase())
      );
    } else if (role === 'branch_manager') {
      const isBlr = /(bengaluru|bangalore)/i.test(branch || '');
      const bmBranch = (branch || '').toLowerCase();
      const bmId = userId;
      // TLs under BM
      const branchTlIds = allUsers
        .filter(u => u.role === 'team_leader' && (String(u.branchManagerId) === String(bmId) || (isBlr && /(bengaluru|bangalore)/i.test(u.branch || ''))))
        .map(u => String(u.id));
      const branchHrCodes = allUsers
        .filter(u => ['hr', 'wfh_hr'].includes(u.role) && (
          String(u.branchManagerId) === String(bmId) ||
          branchTlIds.includes(String(u.teamLeaderId)) ||
          (isBlr ? /(bengaluru|bangalore)/i.test(u.branch || '') : (branch && String(u.branch || '').toLowerCase() === bmBranch))
        ))
        .map(u => String(u.referralCode || '').toLowerCase());

      filtered = populated.filter(a => 
        (branch && (isBlr ? /(bengaluru|bangalore)/i.test(a.branch || '') : String(a.branch || '').toLowerCase() === bmBranch)) ||
        String(a.branchManagerId) === String(bmId) ||
        branchHrCodes.includes(String(a.referredBy || '').toLowerCase())
      );
    }
    // 'admin' and 'hr_manager' see all

    res.json(filtered);
  } catch (err) {
    console.error('Error fetching offer letters:', err);
    res.status(500).json({ error: 'Failed to fetch offer letters' });
  }
});

// POST /api/offer-letters (Upload / attach offer letter to application)
router.post('/', async (req, res) => {
  try {
    const { applicationId, offerLetterBase64, joiningDate, offeredCtc, notes, uploadedBy, uploaderName } = req.body;

    if (!applicationId) {
      return res.status(400).json({ error: 'Application ID is required' });
    }

    if (!offerLetterBase64) {
      return res.status(400).json({ error: 'Offer letter file is required' });
    }

    const savedFileUrl = saveOfferLetterBase64(offerLetterBase64);

    const updateFields = {
      offerLetterUrl: savedFileUrl,
      offerLetterUploadedAt: new Date().toISOString(),
      offerLetterUploadedBy: uploadedBy || '',
      offerLetterUploaderName: uploaderName || '',
      offerJoiningDate: joiningDate || '',
      offeredCtc: offeredCtc || '',
      offerNotes: notes || ''
    };

    const query = {
      $or: [
        { id: applicationId },
        ...(applicationId && applicationId.length === 24 ? [{ _id: applicationId }] : [])
      ]
    };

    const app = await ApplicationModel.findOneAndUpdate(
      query,
      { $set: updateFields },
      { new: true }
    );

    if (!app) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json({ message: 'Offer letter uploaded and attached successfully', application: app });
  } catch (err) {
    console.error('Error uploading offer letter:', err);
    res.status(500).json({ error: 'Failed to upload offer letter' });
  }
});

// DELETE /api/offer-letters/:id (Remove offer letter attachment)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = {
      $or: [
        { id: id },
        ...(id && id.length === 24 ? [{ _id: id }] : [])
      ]
    };

    const app = await ApplicationModel.findOne(query);
    if (!app) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (app.offerLetterUrl && app.offerLetterUrl.startsWith('/uploads/')) {
      const filePath = path.join(__dirname, '..', app.offerLetterUrl);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) {}
      }
    }

    app.offerLetterUrl = '';
    app.offerLetterUploadedAt = '';
    app.offerLetterUploadedBy = '';
    app.offerLetterUploaderName = '';
    app.offerJoiningDate = '';
    app.offeredCtc = '';
    app.offerNotes = '';

    // Strip [OFFER:...] and Cloudinary URLs from adminNotes, notes, and coverNotes
    if (app.adminNotes) {
      app.adminNotes = app.adminNotes.replace(/\[OFFER:.*?\]/g, '').replace(/https:\/\/res\.cloudinary\.com[^\s"'>]+/g, '').trim();
    }
    if (app.notes) {
      app.notes = app.notes.replace(/\[OFFER:.*?\]/g, '').replace(/https:\/\/res\.cloudinary\.com[^\s"'>]+/g, '').trim();
    }
    if (app.coverNotes) {
      app.coverNotes = app.coverNotes.replace(/\[OFFER:.*?\]/g, '').replace(/https:\/\/res\.cloudinary\.com[^\s"'>]+/g, '').trim();
    }

    await app.save();

    res.json({ message: 'Offer letter removed successfully' });
  } catch (err) {
    console.error('Error removing offer letter:', err);
    res.status(500).json({ error: 'Failed to remove offer letter' });
  }
});

// GET /api/offer-letters/view or /api/offer-letters/view/:id
// Renders high-definition multi-page document viewer with print/save as PDF and all pages scrollable
router.get(['/view', '/view/:id'], async (req, res) => {
  try {
    const appId = req.params.id || req.query.id || req.query.applicationId;
    let fileUrl = req.query.url || '';
    let candidateName = req.query.name || 'Candidate Document';
    let jobTitle = req.query.role || req.query.jobTitle || '';
    let companyName = req.query.company || req.query.companyName || '';
    const shouldDownload = req.query.download === '1';

    if (appId) {
      const query = {
        $or: [
          { id: appId },
          ...(appId.length === 24 ? [{ _id: appId }] : [])
        ]
      };
      const app = await ApplicationModel.findOne(query).lean();
      if (app) {
        if (!fileUrl) fileUrl = app.offerLetterUrl || '';
        if (candidateName === 'Candidate Document') candidateName = app.candidateName || candidateName;
        if (!jobTitle) jobTitle = app.jobTitle || '';
        if (!companyName) companyName = app.companyName || '';
      }
    }

    if (!fileUrl) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html>
        <head><title>Document Not Found</title><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="font-family: system-ui, sans-serif; text-align: center; padding: 50px; background: #f8fafc; color: #334155;">
          <h2>⚠️ Document Not Found</h2>
          <p>No offer letter or document attachment found for this candidate.</p>
        </body>
        </html>
      `);
    }

    // Resolve all pages
    let pages = [];
    if (fileUrl.includes('res.cloudinary.com') && fileUrl.includes('/image/upload/')) {
      const cleanBase = fileUrl.replace(/\/pg_\d+\//, '/').replace('/raw/upload/', '/image/upload/');
      // Probe pages
      for (let p = 1; p <= 15; p++) {
        const pageUrl = cleanBase.replace('/image/upload/', `/image/upload/pg_${p}/`);
        try {
          const resp = await fetch(pageUrl, { method: 'HEAD' });
          if (resp.status === 200) {
            pages.push({ page: p, url: pageUrl });
          } else {
            break;
          }
        } catch (e) {
          break;
        }
      }
    }

    if (pages.length === 0) {
      pages = [{ page: 1, url: fileUrl }];
    }

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0">
  <title>${candidateName} - Offer Letter & Document</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #0f172a;
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 100;
      background: rgba(15, 23, 42, 0.95);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid #1e293b;
      padding: 12px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .doc-info { display: flex; flex-direction: column; }
    .doc-title { font-size: 1.15rem; font-weight: 800; color: #ffffff; display: flex; align-items: center; gap: 8px; }
    .doc-sub { font-size: 0.82rem; color: #94a3b8; margin-top: 2px; }
    .page-pill {
      background: #0284c7;
      color: #ffffff;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 12px;
    }
    .actions { display: flex; gap: 8px; align-items: center; }
    .btn {
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s;
    }
    .btn-primary {
      background: #2563eb;
      color: #ffffff;
      border: 1px solid #3b82f6;
    }
    .btn-primary:hover { background: #1d4ed8; }
    .btn-success {
      background: #16a34a;
      color: #ffffff;
      border: 1px solid #22c55e;
    }
    .btn-success:hover { background: #15803d; }
    .pages-container {
      flex: 1;
      max-width: 900px;
      width: 100%;
      margin: 20px auto;
      padding: 0 16px 40px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .page-card {
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 25px rgba(0,0,0,0.4);
      border: 1px solid #334155;
    }
    .page-card-header {
      background: #f1f5f9;
      color: #334155;
      padding: 10px 16px;
      font-size: 0.85rem;
      font-weight: 700;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
    }
    .page-card-header a {
      color: #0284c7;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.8rem;
    }
    .page-card img {
      width: 100%;
      height: auto;
      display: block;
    }
    @media print {
      body { background: #ffffff !important; color: #000000 !important; }
      .topbar, .page-card-header { display: none !important; }
      .pages-container { max-width: 100% !important; margin: 0 !important; padding: 0 !important; gap: 0 !important; }
      .page-card { border: none !important; box-shadow: none !important; margin: 0 !important; page-break-after: always; }
      .page-card img { width: 100% !important; }
    }
  </style>
</head>
<body>
  <div class="topbar no-print">
    <div class="doc-info">
      <div class="doc-title">
        📄 ${candidateName}
        <span class="page-pill">${pages.length} ${pages.length === 1 ? 'Page' : 'Pages'}</span>
      </div>
      <div class="doc-sub">${companyName ? companyName + (jobTitle ? ' • ' + jobTitle : '') : (jobTitle || 'Offer Document')}</div>
    </div>
    <div class="actions">
      <button class="btn btn-primary" onclick="window.print()">
        🖨️ / ⬇️ Save as PDF
      </button>
      <a class="btn btn-success" href="${pages[0].url}" target="_blank" download>
        ⬇️ Download Page 1
      </a>
    </div>
  </div>

  <div class="pages-container">
    ${pages.map(p => `
      <div class="page-card">
        <div class="page-card-header no-print">
          <span>Page ${p.page} of ${pages.length}</span>
          <a href="${p.url}" target="_blank" rel="noopener">HD Resolution ↗</a>
        </div>
        <img src="${p.url}" alt="Page ${p.page}" loading="lazy" />
      </div>
    `).join('')}
  </div>

  <script>
    ${shouldDownload ? 'window.addEventListener("load", () => { setTimeout(() => window.print(), 500); });' : ''}
  </script>
</body>
</html>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (err) {
    console.error('Error rendering document view:', err);
    res.status(500).send('Error rendering document.');
  }
});

module.exports = router;

