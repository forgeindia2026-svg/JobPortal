const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const {
  UserModel,
  BranchItProjectModel,
  BranchItMasterProjectModel,
  ItDailyReportModel,
  invalidateDBCache
} = require('../db');
const { sendAdminPushNotification } = require('../services/fcmService');

const UPLOADS_IT_DIR = path.join(__dirname, '..', 'uploads', 'it-reports');
if (!fs.existsSync(UPLOADS_IT_DIR)) {
  fs.mkdirSync(UPLOADS_IT_DIR, { recursive: true });
}

function saveBase64Proof(base64String) {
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
    else if (mimeType.includes('pdf')) ext = '.pdf';
    const filename = `itrep_${Date.now()}_${Math.floor(Math.random() * 10000)}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_IT_DIR, filename), buffer);
    return `/uploads/it-reports/${filename}`;
  } catch (err) {
    console.error('Error saving IT report screenshot:', err);
    return '';
  }
}

function getIstDateInfo(input = new Date()) {
  const dt = input instanceof Date ? input : new Date(input);
  const valid = isNaN(dt.getTime()) ? new Date() : dt;
  const ist = new Date(valid.getTime() + 330 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, month: `${y}-${m}` };
}

function normalizeBranchName(b) {
  const raw = String(b || '').trim();
  const low = raw.toLowerCase();
  if (!low) return '';
  if (low.includes('krishnagiri')) return 'Krishnagiri';
  if (low.includes('bengaluru') || low.includes('bangalore') || low.includes('bangaluru')) return 'Bengaluru';
  if (low.includes('tirupattur') || low.includes('thirupattur')) return 'Tirupattur';
  if (low.includes('work from home') || low === 'wfh') return 'Work From Home';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function buildIdQuery(id) {
  const cleanId = String(id || '').trim();
  const conds = [{ id: cleanId }];
  if (cleanId && mongoose.Types.ObjectId.isValid(cleanId)) {
    conds.push({ _id: cleanId });
    conds.push({ _id: new mongoose.Types.ObjectId(cleanId) });
  }
  return { $or: conds };
}

// ==========================================
// 1. IT TEAM ACCOUNTS (role: 'it_team')
// ==========================================

// GET /api/it-team/members?branch=all
router.get('/members', async (req, res) => {
  try {
    const { branch } = req.query;
    const users = await UserModel.find({ role: 'it_team' }).sort({ createdAt: -1 }).lean();
    const branchNorm = branch && String(branch).toLowerCase() !== 'all'
      ? normalizeBranchName(branch).toLowerCase()
      : null;

    const list = users
      .filter((u) => !branchNorm || normalizeBranchName(u.branch).toLowerCase() === branchNorm)
      .map(({ passwordHash, ...safe }) => safe);

    res.json(list);
  } catch (err) {
    console.error('Error fetching IT team members:', err);
    res.status(500).json({ error: 'Failed to fetch IT team members.' });
  }
});

// POST /api/it-team/members
router.post('/members', async (req, res) => {
  try {
    const { name, email, mobile, password, designation, branch, baseSalary } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await UserModel.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const userId = 'usr_it_' + Date.now();
    const employeeCode = 'IT-' + Math.floor(10000 + Math.random() * 90000);

    const created = await UserModel.create({
      id: userId,
      name: String(name).trim(),
      email: cleanEmail,
      mobile: mobile ? String(mobile).trim() : '',
      passwordHash: 'dummy_hash_' + password,
      role: 'it_team',
      designation: designation || 'Software Developer',
      branch: normalizeBranchName(branch || 'Krishnagiri'),
      referralCode: employeeCode,
      baseSalary: Math.max(0, Number(baseSalary) || 0),
      approvalStatus: 'approved',
      createdAt: new Date().toISOString()
    });

    invalidateDBCache();
    const { passwordHash, ...safe } = created.toObject();
    res.status(201).json(safe);
  } catch (err) {
    console.error('Error creating IT team member:', err);
    res.status(500).json({ error: 'Failed to create IT team account.' });
  }
});

// PUT /api/it-team/members/:id
router.put('/members/:id', async (req, res) => {
  try {
    const { name, email, mobile, password, designation, branch, baseSalary } = req.body;
    const member = await UserModel.findOne({ role: 'it_team', ...buildIdQuery(req.params.id) });
    if (!member) return res.status(404).json({ error: 'IT team member not found.' });

    if (email && String(email).toLowerCase().trim() !== member.email) {
      const clash = await UserModel.findOne({ email: String(email).toLowerCase().trim(), _id: { $ne: member._id } });
      if (clash) return res.status(400).json({ error: 'Account with this email already exists.' });
      member.email = String(email).toLowerCase().trim();
    }
    if (name !== undefined) member.name = String(name).trim();
    if (mobile !== undefined) member.mobile = String(mobile).trim();
    if (designation !== undefined) member.designation = designation;
    if (branch !== undefined) member.branch = normalizeBranchName(branch);
    if (baseSalary !== undefined && baseSalary !== '') member.baseSalary = Math.max(0, Number(baseSalary) || 0);
    if (password && String(password).trim()) member.passwordHash = 'dummy_hash_' + String(password).trim();

    await member.save();
    invalidateDBCache();
    const { passwordHash, ...safe } = member.toObject();
    res.json(safe);
  } catch (err) {
    console.error('Error updating IT team member:', err);
    res.status(500).json({ error: 'Failed to update IT team member.' });
  }
});

// DELETE /api/it-team/members/:id
router.delete('/members/:id', async (req, res) => {
  try {
    const deleted = await UserModel.findOneAndDelete({ role: 'it_team', ...buildIdQuery(req.params.id) });
    if (!deleted) return res.status(404).json({ error: 'IT team member not found.' });
    invalidateDBCache();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete IT team member.' });
  }
});

// ==========================================
// 2. IT PROJECTS FOR LOGGED-IN IT MEMBER
// ==========================================

// GET /api/it-team/projects?itUserId=...&memberName=...&branch=...
router.get('/projects', async (req, res) => {
  try {
    const { itUserId, memberName, branch } = req.query;
    const [allProjects, masterProjects] = await Promise.all([
      BranchItProjectModel.find({}).sort({ createdAt: -1 }).lean(),
      BranchItMasterProjectModel.find({}).sort({ createdAt: -1 }).lean()
    ]);

    const cleanName = String(memberName || '').trim().toLowerCase();
    const myProjects = allProjects.filter((p) => {
      if (itUserId && p.assignedUserId === itUserId) return true;
      if (cleanName && String(p.memberName || '').trim().toLowerCase() === cleanName) return true;
      if (!itUserId && !cleanName) return true;
      return false;
    });

    const branchProjects = branch
      ? allProjects.filter((p) => normalizeBranchName(p.branch).toLowerCase() === normalizeBranchName(branch).toLowerCase())
      : allProjects;

    const masterNames = new Set([
      ...masterProjects.map((m) => m.name).filter(Boolean),
      ...allProjects.map((p) => p.projectName).filter(Boolean)
    ]);

    res.json({
      myProjects,
      branchProjects,
      projectOptions: Array.from(masterNames)
    });
  } catch (err) {
    console.error('Error fetching IT projects:', err);
    res.status(500).json({ error: 'Failed to fetch IT projects.' });
  }
});

// PUT /api/it-team/projects/:id/status
router.put('/projects/:id/status', async (req, res) => {
  try {
    const { status, projectLink, notes } = req.body;
    const project = await BranchItProjectModel.findOne(buildIdQuery(req.params.id));
    if (!project) return res.status(404).json({ error: 'Project assignment not found.' });

    if (status) project.status = status;
    if (projectLink !== undefined) project.projectLink = projectLink;
    if (notes !== undefined) project.notes = notes;
    project.updatedAt = new Date().toISOString();
    await project.save();

    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update project status.' });
  }
});

// ==========================================
// 3. IT DAILY WORK REPORTS
// ==========================================

// GET /api/it-team/reports?month=YYYY-MM&date=...&branch=all&itUserId=...
router.get('/reports', async (req, res) => {
  try {
    const { month, date, branch, itUserId } = req.query;
    const { date: todayDate, month: currentMonth } = getIstDateInfo();

    const query = {};
    if (month && String(month).toLowerCase() !== 'all') query.month = month;
    if (date) query.date = date;
    if (itUserId) query.itUserId = itUserId;

    const [rawReports, itMembers] = await Promise.all([
      ItDailyReportModel.find(query).sort({ date: -1, createdAt: -1 }).lean(),
      UserModel.find({ role: 'it_team' }).lean()
    ]);

    const branchNorm = branch && String(branch).toLowerCase() !== 'all'
      ? normalizeBranchName(branch).toLowerCase()
      : null;

    const filtered = rawReports.filter((r) => {
      if (branchNorm && normalizeBranchName(r.branch).toLowerCase() !== branchNorm) return false;
      return true;
    });

    const scopedMembers = itMembers.filter(
      (m) => !branchNorm || normalizeBranchName(m.branch).toLowerCase() === branchNorm
    );
    const todayReports = await ItDailyReportModel.find({ date: date || todayDate }).lean();
    const submittedTodayIds = new Set(todayReports.map((r) => r.itUserId));

    res.json({
      todayDate,
      month: month || currentMonth,
      reports: filtered,
      stats: {
        totalReports: filtered.length,
        totalItMembers: scopedMembers.length,
        submittedTodayCount: scopedMembers.filter((m) => submittedTodayIds.has(m.id)).length,
        pendingTodayCount: scopedMembers.filter((m) => !submittedTodayIds.has(m.id)).length,
        reviewedCount: filtered.filter((r) => r.reviewStatus === 'Reviewed').length
      }
    });
  } catch (err) {
    console.error('Error fetching IT daily reports:', err);
    res.status(500).json({ error: 'Failed to fetch IT daily reports.' });
  }
});

// POST /api/it-team/reports
router.post('/reports', async (req, res) => {
  try {
    const {
      itUserId,
      itUserName,
      designation,
      employeeCode,
      branch,
      date,
      projectName,
      taskStatus,
      tasksCompleted,
      tomorrowPlan,
      blockers,
      hoursWorked,
      demoOrCommitLink,
      proofImage
    } = req.body;

    if (!itUserId || !projectName || !tasksCompleted) {
      return res.status(400).json({ error: 'IT User, Project Name, and Tasks Completed are required.' });
    }

    const { date: todayDate } = getIstDateInfo();
    const finalDate = date || todayDate;
    const finalMonth = String(finalDate).slice(0, 7);
    const proofImageUrl = proofImage ? saveBase64Proof(proofImage) : '';
    const nowIso = new Date().toISOString();

    const member = await UserModel.findOne(buildIdQuery(itUserId)).lean();
    const canonicalUserId = member?.id || itUserId;

    const report = await ItDailyReportModel.create({
      id: `itrep_${canonicalUserId}_${Date.now()}`,
      itUserId: canonicalUserId,
      itUserName: itUserName || member?.name || 'IT Member',
      designation: designation || member?.designation || 'Developer',
      employeeCode: employeeCode || member?.referralCode || '',
      branch: normalizeBranchName(branch || member?.branch || 'Krishnagiri'),
      date: finalDate,
      month: finalMonth,
      projectName: String(projectName).trim(),
      taskStatus: taskStatus || 'In Progress',
      tasksCompleted: String(tasksCompleted).trim(),
      tomorrowPlan: tomorrowPlan ? String(tomorrowPlan).trim() : '',
      blockers: blockers ? String(blockers).trim() : '',
      hoursWorked: Math.max(0, Number(hoursWorked) || 8),
      demoOrCommitLink: demoOrCommitLink ? String(demoOrCommitLink).trim() : '',
      proofImageUrl,
      reviewStatus: 'Submitted',
      createdAt: nowIso,
      updatedAt: nowIso
    });

    const snippet = report.tasksCompleted.length > 90
      ? report.tasksCompleted.slice(0, 90) + '...'
      : report.tasksCompleted;
    sendAdminPushNotification({
      title: `💻 IT Daily Report: ${report.itUserName}`,
      body: `${report.projectName} [${report.taskStatus}] • ${snippet}`,
      data: {
        type: 'it_daily_report',
        reportId: String(report.id),
        date: finalDate,
        branch: report.branch || ''
      }
    }).catch((err) => console.error('FCM notify IT report error:', err));

    res.status(201).json({ success: true, report });
  } catch (err) {
    console.error('Error submitting IT daily report:', err);
    res.status(500).json({ error: 'Failed to submit daily report.' });
  }
});

// PUT /api/it-team/reports/:id
router.put('/reports/:id', async (req, res) => {
  try {
    const report = await ItDailyReportModel.findOne(buildIdQuery(req.params.id));
    if (!report) return res.status(404).json({ error: 'IT report not found.' });

    const {
      projectName,
      taskStatus,
      tasksCompleted,
      tomorrowPlan,
      blockers,
      hoursWorked,
      demoOrCommitLink,
      proofImage,
      reviewStatus,
      adminFeedback,
      reviewedBy
    } = req.body;

    if (projectName !== undefined) report.projectName = String(projectName).trim();
    if (taskStatus !== undefined) report.taskStatus = taskStatus;
    if (tasksCompleted !== undefined) report.tasksCompleted = String(tasksCompleted).trim();
    if (tomorrowPlan !== undefined) report.tomorrowPlan = String(tomorrowPlan).trim();
    if (blockers !== undefined) report.blockers = String(blockers).trim();
    if (hoursWorked !== undefined) report.hoursWorked = Math.max(0, Number(hoursWorked) || 0);
    if (demoOrCommitLink !== undefined) report.demoOrCommitLink = String(demoOrCommitLink).trim();
    if (proofImage) report.proofImageUrl = saveBase64Proof(proofImage);
    if (reviewStatus !== undefined) {
      report.reviewStatus = reviewStatus;
      report.reviewedBy = reviewedBy || 'Admin';
      report.reviewedAt = new Date().toISOString();
    }
    if (adminFeedback !== undefined) report.adminFeedback = adminFeedback;
    report.updatedAt = new Date().toISOString();

    await report.save();
    res.json({ success: true, report });
  } catch (err) {
    console.error('Error updating IT daily report:', err);
    res.status(500).json({ error: 'Failed to update IT daily report.' });
  }
});

// DELETE /api/it-team/reports/:id
router.delete('/reports/:id', async (req, res) => {
  try {
    const deleted = await ItDailyReportModel.findOneAndDelete(buildIdQuery(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'IT report not found.' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete IT daily report.' });
  }
});

module.exports = router;
