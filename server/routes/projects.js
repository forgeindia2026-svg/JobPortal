const express = require('express');
const router = express.Router();
const { ProjectPortfolioModel } = require('../db');

function normalizeDevelopers(rawDevs) {
  if (Array.isArray(rawDevs)) {
    return rawDevs.map((d) => String(d || '').trim()).filter(Boolean);
  }
  if (typeof rawDevs === 'string') {
    return rawDevs.split(',').map((d) => d.trim()).filter(Boolean);
  }
  return [];
}

function normalizeLinkType(rawType) {
  const low = String(rawType || '').toLowerCase().trim();
  if (low === 'app' || low === 'app link' || low === 'mobile') return 'app';
  if (low === 'apk' || low === 'apk link') return 'apk';
  return 'website';
}

function normalizeLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return [];
  return rawLinks
    .map((item, idx) => {
      const url = String(item?.url || '').trim();
      if (!url) return null;
      return {
        id: String(item?.id || `lnk_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`),
        linkType: normalizeLinkType(item?.linkType),
        label: String(item?.label || '').trim(),
        url,
        loginId: String(item?.loginId || '').trim(),
        password: String(item?.password || '').trim(),
      };
    })
    .filter(Boolean);
}

// GET /api/projects?branch=...&status=...&bmApprovalStatus=...
router.get('/', async (req, res) => {
  try {
    const { branch, status, bmApprovalStatus } = req.query;
    const filter = {};
    if (branch && branch !== 'all' && branch !== 'All Branches') {
      const escaped = String(branch).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { branch: new RegExp(`^${escaped}$`, 'i') },
        { branch: 'All Branches' },
        { branch: '' },
      ];
    }
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (bmApprovalStatus && bmApprovalStatus !== 'all') {
      filter.bmApprovalStatus = bmApprovalStatus;
    }

    const projects = await ProjectPortfolioModel.find(filter)
      .sort({ createdAt: -1 })
      .lean();
    res.json(Array.isArray(projects) ? projects : []);
  } catch (err) {
    console.error('Error fetching projects:', err);
    res.status(500).json({ error: 'Failed to load projects' });
  }
});

// POST /api/projects
router.post('/', async (req, res) => {
  try {
    const {
      projectName,
      description,
      branch,
      developers,
      links,
      apkLink,
      status,
      level,
      createdByName,
      createdByRole,
    } = req.body || {};

    if (!projectName || !String(projectName).trim()) {
      return res.status(400).json({ error: 'Project Name is required.' });
    }

    const cleanLinks = normalizeLinks(links);
    const cleanApk = String(apkLink || '').trim();
    const cleanDevs = normalizeDevelopers(developers);
    const initStatus = String(status || 'In Progress').trim() || 'In Progress';
    const initLevel = String(level || 'Development').trim().replace(/^Level\s*\d+\s*[-:]\s*/i, '') || 'Development';
    const nowIso = new Date().toISOString();

    const doc = await ProjectPortfolioModel.create({
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      projectName: String(projectName).trim(),
      description: String(description || '').trim(),
      branch: String(branch || 'All Branches').trim() || 'All Branches',
      developers: cleanDevs,
      links: cleanLinks,
      apkLink: cleanApk,
      status: initStatus,
      level: initLevel,
      bmApprovalStatus: 'Pending',
      bmApprovalNote: '',
      bmApprovedBy: '',
      bmApprovedAt: null,
      createdByName: String(createdByName || 'Admin').trim(),
      createdByRole: String(createdByRole || 'admin').trim(),
      updateLogs: [
        {
          id: `upd_${Date.now()}`,
          updatedByName: String(createdByName || 'Admin').trim(),
          updatedByRole: String(createdByRole || 'admin').trim(),
          status: initStatus,
          level: initLevel,
          bmApprovalStatus: 'Pending',
          note: 'Project created',
          createdAt: nowIso,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    res.status(201).json(doc.toObject());
  } catch (err) {
    console.error('Error creating project:', err);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// PUT /api/projects/:id (Full Edit by Admin / BM)
router.put('/:id', async (req, res) => {
  try {
    const project = await ProjectPortfolioModel.findOne({ id: req.params.id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const {
      projectName,
      description,
      branch,
      developers,
      links,
      apkLink,
      status,
      level,
      updateNote,
      updatedByName,
      updatedByRole,
    } = req.body || {};

    if (projectName !== undefined && String(projectName).trim()) {
      project.projectName = String(projectName).trim();
    }
    if (description !== undefined) project.description = String(description || '').trim();
    if (branch !== undefined) project.branch = String(branch || 'All Branches').trim() || 'All Branches';
    if (developers !== undefined) project.developers = normalizeDevelopers(developers);
    if (links !== undefined) project.links = normalizeLinks(links);
    if (apkLink !== undefined) project.apkLink = String(apkLink || '').trim();

    const prevStatus = project.status;
    const prevLevel = project.level;
    if (status !== undefined && String(status).trim()) project.status = String(status).trim();
    if (level !== undefined && String(level).trim()) project.level = String(level).trim();

    const nowIso = new Date().toISOString();
    project.updatedAt = nowIso;

    if (
      prevStatus !== project.status ||
      prevLevel !== project.level ||
      (updateNote && String(updateNote).trim())
    ) {
      project.updateLogs.unshift({
        id: `upd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        updatedByName: String(updatedByName || 'Admin').trim(),
        updatedByRole: String(updatedByRole || 'admin').trim(),
        status: project.status,
        level: project.level,
        bmApprovalStatus: project.bmApprovalStatus,
        note: String(updateNote || 'Project details updated').trim(),
        createdAt: nowIso,
      });
      project.updateLogs = project.updateLogs.slice(0, 50);
    }

    await project.save();
    res.json(project.toObject());
  } catch (err) {
    console.error('Error updating project:', err);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// PUT /api/projects/:id/status-level (Admin or Branch Manager updates Status & Level + Update Note)
router.put('/:id/status-level', async (req, res) => {
  try {
    const project = await ProjectPortfolioModel.findOne({ id: req.params.id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const { status, level, note, updatedByName, updatedByRole } = req.body || {};
    if (status !== undefined && String(status).trim()) project.status = String(status).trim();
    if (level !== undefined && String(level).trim()) project.level = String(level).trim();

    const nowIso = new Date().toISOString();
    project.updatedAt = nowIso;
    project.updateLogs.unshift({
      id: `upd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      updatedByName: String(updatedByName || 'Manager').trim(),
      updatedByRole: String(updatedByRole || 'branch_manager').trim(),
      status: project.status,
      level: project.level,
      bmApprovalStatus: project.bmApprovalStatus,
      note: String(note || `Updated status/level`).trim(),
      createdAt: nowIso,
    });
    project.updateLogs = project.updateLogs.slice(0, 50);

    await project.save();
    res.json(project.toObject());
  } catch (err) {
    console.error('Error updating project status/level:', err);
    res.status(500).json({ error: 'Failed to update project status/level' });
  }
});

// PUT /api/projects/:id/bm-approval (Branch Manager approval / rejection + level/status update)
router.put('/:id/bm-approval', async (req, res) => {
  try {
    const project = await ProjectPortfolioModel.findOne({ id: req.params.id });
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const {
      bmApprovalStatus,
      bmApprovalNote,
      approvedByName,
      approvedByRole,
      status,
      level,
    } = req.body || {};

    const nextApproval = ['Approved', 'Rejected', 'Pending'].includes(bmApprovalStatus)
      ? bmApprovalStatus
      : 'Approved';

    const nowIso = new Date().toISOString();
    project.bmApprovalStatus = nextApproval;
    project.bmApprovalNote = String(bmApprovalNote || '').trim();
    project.bmApprovedBy = String(approvedByName || 'Branch Manager').trim();
    project.bmApprovedAt = nextApproval === 'Pending' ? null : nowIso;
    if (status !== undefined && String(status).trim()) project.status = String(status).trim();
    if (level !== undefined && String(level).trim()) project.level = String(level).trim();
    project.updatedAt = nowIso;

    project.updateLogs.unshift({
      id: `upd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      updatedByName: project.bmApprovedBy,
      updatedByRole: String(approvedByRole || 'branch_manager').trim(),
      status: project.status,
      level: project.level,
      bmApprovalStatus: nextApproval,
      note: project.bmApprovalNote || `Branch Manager marked ${nextApproval}`,
      createdAt: nowIso,
    });
    project.updateLogs = project.updateLogs.slice(0, 50);

    await project.save();
    res.json(project.toObject());
  } catch (err) {
    console.error('Error updating BM approval:', err);
    res.status(500).json({ error: 'Failed to update branch manager approval' });
  }
});

// DELETE /api/projects/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await ProjectPortfolioModel.deleteOne({ id: req.params.id });
    if (!deleted.deletedCount) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json({ success: true, message: 'Project deleted successfully' });
  } catch (err) {
    console.error('Error deleting project:', err);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

module.exports = router;
