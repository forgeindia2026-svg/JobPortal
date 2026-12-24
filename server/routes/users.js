const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { UserModel, ApplicationModel, PartnerIncentiveModel, GlobalSettingsModel, readDBAsync, invalidateDBCache, JobModel, CandidateModel, CompanyModel, InterviewModel, BranchItProjectModel, ItTrainingProcessModel } = require('../db');
const { isClosedAppStatus, isSalaryModeActiveForDate, normalizeHrPayType, resolveHrIncentiveForApp } = require('../utils/hrPayHelper');
const { enrichApplicationsWithCandidateOwnership } = require('../utils/candidateOwnershipHelper');

const formatItProcessAsJob = (itProc) => {
  if (!itProc) return null;
  const compName = itProc.itCategory === 'Course'
    ? 'FIC IT Courses'
    : itProc.itCategory === 'Internship'
      ? 'FIC Free IT Internship'
      : itProc.itCategory === 'Fast Track'
        ? 'FIC Fast Track IT Training'
        : 'FIC IT Training & Placement';
  const procTag = itProc.processName ? ` (${itProc.processName.toUpperCase()})` : '';
  return {
    id: itProc.id,
    title: `${itProc.role || itProc.programTitle || 'IT Trainee'}${procTag}`,
    processName: itProc.processName,
    role: itProc.role,
    programTitle: itProc.programTitle,
    itCategory: itProc.itCategory,
    isFicFlow: itProc.itCategory !== 'Internship',
    location: itProc.location || 'PAN INDIA',
    companyId: 'comp_fic_it',
    companyName: compName
  };
};

// GET all HRs / Employees (supports optional ?role=wfh_hr or ?role=hr filter)
router.get('/hr', async (req, res) => {
  try {
    const requestedRole = req.query.role;
    const hrRoleFilter = requestedRole === 'wfh_hr'
      ? 'wfh_hr'
      : requestedRole === 'hr'
        ? 'hr'
        : { $in: ['hr', 'wfh_hr'] };
    const hrs = await UserModel.find({ role: hrRoleFilter }).lean();
    const agents = await UserModel.find({ role: 'agent' }).lean();
    const tls = await UserModel.find({ role: 'team_leader' }).lean();

    const tlMap = {};
    tls.forEach(tl => {
      tlMap[tl.id] = tl;
    });

    // Map HR ID -> Array of agent referral codes
    const hrAgentsMap = {};
    agents.forEach(agent => {
      if (!hrAgentsMap[agent.parentHrId]) hrAgentsMap[agent.parentHrId] = [];
      if (agent.referralCode) {
        hrAgentsMap[agent.parentHrId].push(agent.referralCode.toLowerCase());
      }
    });

    const populatedHrs = hrs.map(hr => ({
      ...hr,
      processType: hr.processType === 'training' ? 'training' : 'regular',
      hrPayType: normalizeHrPayType(hr.hrPayType),
      salaryModeChangedAt: hr.salaryModeChangedAt || null,
      agentCodes: hrAgentsMap[hr.id] || [],
      teamLeaderName: tlMap[hr.teamLeaderId]?.name || '',
      teamLeaderBranch: tlMap[hr.teamLeaderId]?.branch || '',
      teamLeaderProcessType: tlMap[hr.teamLeaderId]?.processType === 'training' ? 'training' : (hr.processType === 'training' ? 'training' : 'regular'),
      teamLeaderMobile: tlMap[hr.teamLeaderId]?.mobile || '',
      teamLeaderPhoto: tlMap[hr.teamLeaderId]?.profilePhoto || '',
      teamLeaderStreak: Number(tlMap[hr.teamLeaderId]?.tlStreakWeeks) || 1,
      teamLeaderShowBadge: tlMap[hr.teamLeaderId]?.showTlBadge !== false,
      teamLeaderTopPerformer: Boolean(tlMap[hr.teamLeaderId]?.showTopPerformerBadge),
      tlAssignedAt: hr.tlAssignedAt || hr.updatedAt || hr.createdAt || null,
      tlHistory: Array.isArray(hr.tlHistory) ? hr.tlHistory : []
    }));

    res.json(populatedHrs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch HR users' });
  }
});

// POST to create HR or WFH HR
router.post('/hr', async (req, res) => {
  try {
    const { name, email, password, mobile, profilePhoto, teamLeaderId, branchManagerId, branch, role } = req.body;
    const targetRole = role === 'wfh_hr' ? 'wfh_hr' : 'hr';

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Account with this email already exists.' });
    }

    const userId = 'usr_' + Date.now();
    const referralCode = 'HR-' + Math.floor(10000 + Math.random() * 90000);

    let assignedTlId = teamLeaderId || null;
    let assignedBmId = branchManagerId || null;
    let assignedBranch = branch || '';

    // If teamLeaderId is provided, lookup the TL to automatically inherit BM and Branch
    if (assignedTlId) {
      const tl = await UserModel.findOne({ id: assignedTlId, role: 'team_leader' }).lean();
      if (tl) {
        if (!assignedBmId && tl.branchManagerId) assignedBmId = tl.branchManagerId;
        if (!assignedBranch && tl.branch) assignedBranch = tl.branch;
      }
    }

    // If branchManagerId is provided without branch, inherit BM's branch
    if (assignedBmId && !assignedBranch) {
      const bm = await UserModel.findOne({ id: assignedBmId, role: 'branch_manager' }).lean();
      if (bm && bm.branch) assignedBranch = bm.branch;
    }

    const newUser = {
      id: userId,
      name,
      email: email.toLowerCase(),
      mobile: mobile || '',
      profilePhoto: profilePhoto || '',
      passwordHash: 'dummy_hash_' + password,
      role: targetRole,
      teamLeaderId: assignedTlId,
      branchManagerId: assignedBmId,
      branch: assignedBranch,
      processType: req.body.processType === 'training' ? 'training' : 'regular',
      hrPayType: normalizeHrPayType(req.body.hrPayType),
      salaryModeChangedAt: normalizeHrPayType(req.body.hrPayType) === 'salary' ? new Date().toISOString() : null,
      referralCode,
      linkClicks: 0,
      canAccessQrCode: Boolean(req.body.canAccessQrCode || false),
      canAccessEnquiryLink: Boolean(req.body.canAccessEnquiryLink || false),
      canAccessAttendance: Boolean(req.body.canAccessAttendance || false),
      baseSalary: Number(req.body.baseSalary) || 0,
      monthlyWorkingDays: Number(req.body.monthlyWorkingDays) || 26,
      approvalStatus: 'approved',
      createdAt: new Date().toISOString()
    };

    const savedUser = await UserModel.create(newUser);
    try {
      const appsRouter = require('./applications');
      if (typeof appsRouter.invalidateAppsCache === 'function') appsRouter.invalidateAppsCache();
    } catch (_) { }
    const { passwordHash, ...safe } = savedUser.toObject();
    res.status(201).json(safe);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create HR user.' });
  }
});

// PUT to update an HR user (Admin edit)
router.put('/hr/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, mobile, profilePhoto, branch } = req.body;

    const mongoose = require('mongoose');
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = {
      role: { $in: ['hr', 'wfh_hr'] },
      $or: [
        { id: id },
        { referralCode: id }
      ]
    };
    if (isObjectId) {
      query.$or.push({ _id: new mongoose.Types.ObjectId(id) });
    }

    let hrUser = await UserModel.findOne(query);
    if (!hrUser && email) {
      hrUser = await UserModel.findOne({ email: email.toLowerCase(), role: { $in: ['hr', 'wfh_hr'] } });
    }

    if (!hrUser) {
      return res.status(404).json({ error: 'HR user not found.' });
    }

    if (email && email.toLowerCase() !== hrUser.email) {
      const clash = await UserModel.findOne({ email: email.toLowerCase(), _id: { $ne: hrUser._id } });
      if (clash) {
        return res.status(400).json({ error: 'Account with this email already exists.' });
      }
      hrUser.email = email.toLowerCase();
    }

    if (name) hrUser.name = name;
    if (mobile !== undefined) hrUser.mobile = mobile;
    if (profilePhoto !== undefined) hrUser.profilePhoto = profilePhoto;
    if (branch !== undefined) hrUser.branch = branch;
    if (req.body.processType !== undefined) hrUser.processType = req.body.processType === 'training' ? 'training' : 'regular';
    if (req.body.hrPayType !== undefined) {
      const nextPayType = normalizeHrPayType(req.body.hrPayType);
      if (nextPayType === 'salary') {
        if (hrUser.hrPayType !== 'salary' || !hrUser.salaryModeChangedAt) {
          hrUser.salaryModeChangedAt = req.body.salaryModeChangedAt || new Date().toISOString();
        }
      } else {
        hrUser.salaryModeChangedAt = null;
      }
      hrUser.hrPayType = nextPayType;
    }
    if (req.body.isFollowUpHr !== undefined) hrUser.isFollowUpHr = Boolean(req.body.isFollowUpHr);
    if (req.body.followUpAssignedSources !== undefined) hrUser.followUpAssignedSources = req.body.followUpAssignedSources;
    if (req.body.canAccessQrCode !== undefined) hrUser.canAccessQrCode = Boolean(req.body.canAccessQrCode);
    if (req.body.canAccessEnquiryLink !== undefined) hrUser.canAccessEnquiryLink = Boolean(req.body.canAccessEnquiryLink);
    if (req.body.canAccessAttendance !== undefined) hrUser.canAccessAttendance = Boolean(req.body.canAccessAttendance);
    if (req.body.baseSalary !== undefined && req.body.baseSalary !== '') hrUser.baseSalary = Math.max(0, Number(req.body.baseSalary) || 0);
    if (req.body.monthlyWorkingDays !== undefined && req.body.monthlyWorkingDays !== '') hrUser.monthlyWorkingDays = Math.max(1, Number(req.body.monthlyWorkingDays) || 26);
    if (password && password.trim()) {
      hrUser.passwordHash = 'dummy_hash_' + password;
    }

    await hrUser.save();
    try {
      const appsRouter = require('./applications');
      if (typeof appsRouter.invalidateAppsCache === 'function') appsRouter.invalidateAppsCache();
    } catch (_) { }
    const { passwordHash, ...safe } = hrUser.toObject();
    res.json(safe);
  } catch (error) {
    console.error('Error updating HR user:', error);
    res.status(500).json({ error: 'Failed to update HR user.' });
  }
});

// PUT to toggle follow-up access for an HR user
router.put('/hr/:id/follow-up', async (req, res) => {
  try {
    const { id } = req.params;
    const { isFollowUpHr, followUpAssignedSources } = req.body;
    const updateSet = {};
    if (isFollowUpHr !== undefined) updateSet.isFollowUpHr = Boolean(isFollowUpHr);
    if (followUpAssignedSources !== undefined) updateSet.followUpAssignedSources = followUpAssignedSources;

    const mongoose = require('mongoose');
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = {
      role: { $in: ['hr', 'wfh_hr'] },
      $or: [
        { id: id },
        { referralCode: id }
      ]
    };
    if (isObjectId) {
      query.$or.push({ _id: new mongoose.Types.ObjectId(id) });
    }

    const hrUser = await UserModel.findOneAndUpdate(
      query,
      { $set: updateSet },
      { returnDocument: 'after' }
    );
    if (!hrUser) return res.status(404).json({ error: 'HR user not found.' });
    const { passwordHash, ...safe } = hrUser.toObject ? hrUser.toObject() : hrUser;
    res.json(safe);
  } catch (error) {
    console.error('Error updating HR follow-up status:', error);
    res.status(500).json({ error: 'Failed to update HR follow-up status.' });
  }
});

// DELETE an HR user
router.delete('/hr/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const mongoose = require('mongoose');
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = {
      role: { $in: ['hr', 'wfh_hr'] },
      $or: [
        { id: id },
        ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
        { referralCode: id }
      ]
    };
    const result = await UserModel.deleteOne(query);
    if (result.deletedCount === 0) {
      // Fallback matching without role constraint in case user document was modified
      const fallbackQuery = {
        $or: [
          { id: id },
          ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(id) }] : []),
          { referralCode: id }
        ]
      };
      const fbResult = await UserModel.deleteOne(fallbackQuery);
      if (fbResult.deletedCount === 0) {
        return res.status(404).json({ error: 'HR user not found.' });
      }
    }
    res.json({ message: 'HR User deleted successfully.' });
  } catch (error) {
    console.error('Error deleting HR user:', error);
    res.status(500).json({ error: 'Failed to delete HR user.' });
  }
});

// GET all Client users
router.get('/clients', async (req, res) => {
  try {
    const clientUsers = await UserModel.find({ role: 'client' }).lean();
    const safeUsers = clientUsers.map(({ passwordHash, ...user }) => user);
    res.json(safeUsers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch Client users' });
  }
});

// POST to create Client
router.post('/client', async (req, res) => {
  try {
    const { name, email, password, mobile, allowedBanks, allowedJobs } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existingUser = await UserModel.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ error: 'Account with this email already exists.' });
    }

    const userId = 'usr_client_' + Date.now();

    const newUser = {
      id: userId,
      name: name.trim(),
      email: cleanEmail,
      mobile: (mobile || '').trim(),
      passwordHash: 'dummy_hash_' + password,
      role: 'client',
      allowedBanks: Array.isArray(allowedBanks) ? allowedBanks : [],
      allowedJobs: Array.isArray(allowedJobs) ? allowedJobs : [],
      approvalStatus: 'approved',
      createdAt: new Date().toISOString()
    };

    const savedUser = await UserModel.create(newUser);
    try {
      const appsRouter = require('./applications');
      if (typeof appsRouter.invalidateAppsCache === 'function') appsRouter.invalidateAppsCache();
    } catch (_) { }
    const { passwordHash, ...safe } = savedUser.toObject();
    res.status(201).json(safe);
  } catch (error) {
    console.error('Error creating client user:', error);
    res.status(500).json({ error: 'Failed to create Client user.' });
  }
});

// PUT to update a Client user
router.put('/client/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, mobile, allowedBanks, allowedJobs } = req.body;

    const clientUser = await UserModel.findOne({ id, role: 'client' });
    if (!clientUser) {
      return res.status(404).json({ error: 'Client user not found.' });
    }

    if (email && email.toLowerCase().trim() !== clientUser.email) {
      const cleanEmail = email.toLowerCase().trim();
      const clash = await UserModel.findOne({ email: cleanEmail, id: { $ne: id } });
      if (clash) {
        return res.status(400).json({ error: 'Account with this email already exists.' });
      }
      clientUser.email = cleanEmail;
    }

    if (name) clientUser.name = name.trim();
    if (mobile !== undefined) clientUser.mobile = (mobile || '').trim();
    if (password && password.trim()) {
      clientUser.passwordHash = 'dummy_hash_' + password.trim();
    }
    if (allowedBanks !== undefined) {
      clientUser.allowedBanks = Array.isArray(allowedBanks) ? allowedBanks : [];
    }
    if (allowedJobs !== undefined) {
      clientUser.allowedJobs = Array.isArray(allowedJobs) ? allowedJobs : [];
    }

    await clientUser.save();
    const { passwordHash, ...safe } = clientUser.toObject();
    res.json(safe);
  } catch (error) {
    console.error('Error updating Client user:', error);
    res.status(500).json({ error: 'Failed to update Client user.' });
  }
});

// PUT to update allowed banks and jobs for a client
router.put('/client/:id/banks', async (req, res) => {
  try {
    const { id } = req.params;
    const { allowedBanks, allowedJobs } = req.body;

    const clientUser = await UserModel.findOne({ id, role: 'client' });
    if (!clientUser) {
      return res.status(404).json({ error: 'Client user not found.' });
    }

    if (allowedBanks !== undefined) {
      clientUser.allowedBanks = Array.isArray(allowedBanks) ? allowedBanks : [];
    }
    if (allowedJobs !== undefined) {
      clientUser.allowedJobs = Array.isArray(allowedJobs) ? allowedJobs : [];
    }
    await clientUser.save();
    const { passwordHash, ...safe } = clientUser.toObject();
    res.json(safe);
  } catch (error) {
    console.error('Error updating Client banks/jobs:', error);
    res.status(500).json({ error: 'Failed to update Client banks and jobs.' });
  }
});

// DELETE a Client user
router.delete('/client/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await UserModel.deleteOne({ id, role: 'client' });
    res.json({ message: 'Client user deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Client user.' });
  }
});

// PUT update user password
router.put('/:id/password', async (req, res) => {
  try {
    const { id } = req.params;
    const { oldPassword, newPassword } = req.body;

    const user = await UserModel.findOne({ id });
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Validate old password (using the dummy hash matching pattern from auth)
    if (user.passwordHash !== 'dummy_hash_' + oldPassword) {
      return res.status(401).json({ error: 'Incorrect old password' });
    }

    // Update with new password
    await UserModel.updateOne(
      { id },
      { $set: { passwordHash: 'dummy_hash_' + newPassword } }
    );

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update password' });
  }
});

// POST track link click - candidate referral link open panna auto call aagum (renamed to visit to avoid adblockers)
router.post('/hr/:referralCode/visit', async (req, res) => {
  try {
    const { referralCode } = req.params;
    await UserModel.updateOne(
      { referralCode: new RegExp('^' + referralCode + '$', 'i'), role: { $in: ['hr', 'wfh_hr', 'agent'] } },
      { $inc: { linkClicks: 1 } }
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to record visit.' });
  }
});

// POST track direct visitor (no referral code)
router.post('/visit/direct', async (req, res) => {
  try {
    const updated = await GlobalSettingsModel.findOneAndUpdate(
      { type: 'platform_stats' },
      { $inc: { 'data.directLinkClicks': 1 } },
      { new: true, upsert: true }
    );
    res.json({ success: true, directLinkClicks: updated?.data?.directLinkClicks || 1 });
  } catch (error) {
    res.status(500).json({ error: 'Failed to record direct visit.' });
  }
});

// GET aggregated link click statistics (direct + all HRs + agents)
router.get('/stats/clicks', async (req, res) => {
  try {
    const platformStats = await GlobalSettingsModel.findOne({ type: 'platform_stats' }).lean();
    const directClicks = platformStats?.data?.directLinkClicks || 0;

    const hrs = await UserModel.find({ role: { $in: ['hr', 'wfh_hr'] } }, 'id name referralCode linkClicks branch').lean();
    const agents = await UserModel.find({ role: 'agent' }, 'id name referralCode linkClicks parentHrId').lean();

    const hrClicksTotal = hrs.reduce((s, h) => s + (Number(h.linkClicks) || 0), 0);
    const agentClicksTotal = agents.reduce((s, a) => s + (Number(a.linkClicks) || 0), 0);

    res.json({
      directClicks,
      hrClicksTotal,
      agentClicksTotal,
      totalClicks: directClicks + hrClicksTotal + agentClicksTotal,
      hrs: hrs.map(h => ({
        id: h.id,
        name: h.name,
        referralCode: h.referralCode,
        branch: h.branch,
        linkClicks: Number(h.linkClicks) || 0
      })).sort((a, b) => b.linkClicks - a.linkClicks),
      agents: agents.map(a => ({
        id: a.id,
        name: a.name,
        referralCode: a.referralCode,
        linkClicks: Number(a.linkClicks) || 0,
        parentHrId: a.parentHrId
      })).sort((a, b) => b.linkClicks - a.linkClicks)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch click stats.' });
  }
});

// ================= AGENTS (owned by an HR) =================

// GET all agents / partners
router.get('/agents', async (req, res) => {
  try {
    const { hrId } = req.query;
    const filter = {
      role: 'agent',
      name: { $ne: '__FOLLOW_UP_HR_MARKER__' },
      email: { $not: /^fu_/ }
    };
    if (hrId) filter.parentHrId = hrId;
    const agents = await UserModel.find(filter).sort({ createdAt: -1 }).lean();
    res.json(agents.map(a => {
      const { passwordHash, ...rest } = a;
      return rest;
    }));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch agents.' });
  }
});

// GET all agents (for admin)
router.get('/agents/all', async (req, res) => {
  try {
    const agents = await UserModel.find({
      role: 'agent',
      name: { $ne: '__FOLLOW_UP_HR_MARKER__' },
      email: { $not: /^fu_/ }
    }).sort({ createdAt: -1 }).lean();
    res.json(agents.map(a => {
      const { passwordHash, ...rest } = a;
      return rest;
    }));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch all agents.' });
  }
});

// GET all agents of an HR (with applied count)
router.get('/hr/:hrId/agents', async (req, res) => {
  try {
    const { hrId } = req.params;
    const agents = await UserModel.find({
      role: 'agent',
      parentHrId: hrId,
      name: { $ne: '__FOLLOW_UP_HR_MARKER__' },
      email: { $not: /^fu_/ }
    }).sort({ createdAt: -1 }).lean();
    const codes = agents.map(a => a.referralCode).filter(Boolean);
    const counts = codes.length
      ? await ApplicationModel.aggregate([
        { $match: { referredBy: { $in: codes } } },
        { $group: { _id: '$referredBy', count: { $sum: 1 } } }
      ])
      : [];
    const countMap = Object.fromEntries(counts.map(c => [String(c._id).toUpperCase(), c.count]));
    res.json(agents.map(a => {
      const { passwordHash, ...rest } = a;
      return { ...rest, candidatesApplied: countMap[String(a.referralCode).toUpperCase()] || 0 };
    }));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch agents.' });
  }
});

// POST create agent under an HR
router.post('/hr/:hrId/agents', async (req, res) => {
  try {
    const { hrId } = req.params;
    const { name, email, mobile, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const hrUser = await UserModel.findOne({ id: hrId, role: { $in: ['hr', 'wfh_hr'] } }).lean();
    if (!hrUser) {
      return res.status(404).json({ error: 'HR user not found.' });
    }

    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Account with this email already exists.' });
    }

    // Generate unique agent referral code
    let referralCode;
    for (let i = 0; i < 5; i++) {
      referralCode = 'AG-' + Math.floor(10000 + Math.random() * 90000);
      const clash = await UserModel.findOne({ referralCode }).lean();
      if (!clash) break;
    }

    const newAgent = await UserModel.create({
      id: 'agt_' + Date.now(),
      name,
      email: email.toLowerCase(),
      mobile: mobile || '',
      passwordHash: 'dummy_hash_' + password,
      role: 'agent',
      parentHrId: hrId,
      referralCode,
      linkClicks: 0,
      createdAt: new Date().toISOString()
    });

    const { passwordHash, ...safe } = newAgent.toObject();
    res.status(201).json(safe);
  } catch (error) {
    console.error('Error creating agent:', error);
    res.status(500).json({ error: 'Failed to create agent.' });
  }
});

// DELETE an agent (only by its owner HR)
router.delete('/hr/:hrId/agents/:agentId', async (req, res) => {
  try {
    const { hrId, agentId } = req.params;
    const result = await UserModel.deleteOne({ id: agentId, role: 'agent', parentHrId: hrId });
    if (!result.deletedCount) {
      return res.status(404).json({ error: 'Agent not found.' });
    }
    res.json({ message: 'Agent deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete agent.' });
  }
});

// PUT to update an Agent/Partner (Admin or HR edit)
router.put('/agents/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { name, email, password, mobile, profilePhoto, parentHrId } = req.body;

    const agent = await UserModel.findOne({ id: agentId, role: 'agent' });
    if (!agent) {
      return res.status(404).json({ error: 'Partner not found.' });
    }

    if (email && email.toLowerCase() !== agent.email) {
      const clash = await UserModel.findOne({ email: email.toLowerCase(), id: { $ne: agentId } });
      if (clash) {
        return res.status(400).json({ error: 'Account with this email already exists.' });
      }
      agent.email = email.toLowerCase();
    }

    if (name) agent.name = name;
    if (mobile !== undefined) agent.mobile = mobile;
    if (profilePhoto !== undefined) agent.profilePhoto = profilePhoto;
    if (parentHrId) agent.parentHrId = parentHrId;
    if (password && password.trim()) {
      agent.passwordHash = 'dummy_hash_' + password;
    }

    await agent.save();
    const { passwordHash, ...safe } = agent.toObject();
    res.json(safe);
  } catch (error) {
    console.error('Error updating partner:', error);
    res.status(500).json({ error: 'Failed to update partner.' });
  }
});

// DELETE an agent/partner (by Admin)
router.delete('/agents/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const result = await UserModel.deleteOne({ id: agentId, role: 'agent' });
    if (!result.deletedCount) {
      return res.status(404).json({ error: 'Partner not found.' });
    }
    res.json({ message: 'Partner deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete partner.' });
  }
});
// ================= SUB-AGENTS (MLM) =================

// GET all sub-agents of an Agent (with applied count)
router.get('/agents/:agentId/subagents', async (req, res) => {
  try {
    const { agentId } = req.params;
    const subagents = await UserModel.find({ role: 'agent', parentAgentId: agentId }).sort({ createdAt: -1 }).lean();
    const codes = subagents.map(a => a.referralCode).filter(Boolean);
    const counts = codes.length
      ? await ApplicationModel.aggregate([
        { $match: { referredBy: { $in: codes } } },
        { $group: { _id: '$referredBy', count: { $sum: 1 } } }
      ])
      : [];
    const countMap = Object.fromEntries(counts.map(c => [String(c._id).toUpperCase(), c.count]));
    res.json(subagents.map(a => {
      const { passwordHash, ...rest } = a;
      return { ...rest, candidatesApplied: countMap[String(a.referralCode).toUpperCase()] || 0 };
    }));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch sub-agents.' });
  }
});

// POST create sub-agent under an Agent
router.post('/agents/:agentId/subagents', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { name, email, mobile, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const parentAgent = await UserModel.findOne({ id: agentId, role: 'agent' }).lean();
    if (!parentAgent) {
      return res.status(404).json({ error: 'Parent Agent not found.' });
    }

    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Account with this email already exists.' });
    }

    // Generate unique sub-agent referral code
    let referralCode;
    for (let i = 0; i < 5; i++) {
      referralCode = 'AG-' + Math.floor(10000 + Math.random() * 90000);
      const clash = await UserModel.findOne({ referralCode }).lean();
      if (!clash) break;
    }

    const newSubAgent = await UserModel.create({
      id: 'agt_' + Date.now(),
      name,
      email: email.toLowerCase(),
      mobile: mobile || '',
      passwordHash: 'dummy_hash_' + password,
      role: 'agent',
      parentHrId: parentAgent.parentHrId, // inherit the top HR owner
      parentAgentId: agentId, // the immediate parent
      referralCode,
      linkClicks: 0,
      createdAt: new Date().toISOString()
    });

    const { passwordHash, ...safe } = newSubAgent.toObject();
    res.status(201).json(safe);
  } catch (error) {
    console.error('Error creating sub-agent:', error);
    res.status(500).json({ error: 'Failed to create sub-agent.' });
  }
});

// DELETE a sub-agent
router.delete('/agents/:agentId/subagents/:subAgentId', async (req, res) => {
  try {
    const { agentId, subAgentId } = req.params;
    const result = await UserModel.deleteOne({ id: subAgentId, role: 'agent', parentAgentId: agentId });
    if (!result.deletedCount) {
      return res.status(404).json({ error: 'Sub-agent not found.' });
    }
    res.json({ message: 'Sub-agent deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete sub-agent.' });
  }
});

// PUT update HR incentives (Admin update)
router.put('/hr/:id/incentives', async (req, res) => {
  try {
    const { id } = req.params;
    const { incentives } = req.body;
    const amount = Number(incentives) || 0;

    const updatedUser = await UserModel.findOneAndUpdate(
      { id, role: { $in: ['hr', 'wfh_hr'] } },
      { $set: { incentives: amount } },
      { returnDocument: 'after' }
    );

    if (!updatedUser) {
      return res.status(404).json({ error: 'HR user not found' });
    }

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update HR incentives.' });
  }
});

// PUT update user profile (Name, Email, Mobile, Bank Details, Profile Photo)
router.put('/:id/profile', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, mobile, bankAccountNumber, bankIfscCode, bankName, bankBranch, accountHolderName, profilePhoto } = req.body;

    const updateObj = {};
    if (name !== undefined) updateObj.name = name;
    if (mobile !== undefined) updateObj.mobile = mobile;
    if (profilePhoto !== undefined) updateObj.profilePhoto = profilePhoto;
    if (req.body.branch !== undefined) updateObj.branch = req.body.branch;
    if (bankAccountNumber !== undefined) updateObj.bankAccountNumber = bankAccountNumber;
    if (bankIfscCode !== undefined) updateObj.bankIfscCode = bankIfscCode;
    if (bankName !== undefined) updateObj.bankName = bankName;
    if (bankBranch !== undefined) updateObj.bankBranch = bankBranch;
    if (accountHolderName !== undefined) updateObj.accountHolderName = accountHolderName;

    if (email && email.trim()) {
      const trimmedEmail = email.trim().toLowerCase();
      const existing = await UserModel.findOne({ email: trimmedEmail, id: { $ne: id } });
      if (existing) {
        return res.status(400).json({ error: 'Account with this email already exists.' });
      }
      updateObj.email = trimmedEmail;
    }

    const updatedUser = await UserModel.findOneAndUpdate(
      { id },
      { $set: updateObj },
      { returnDocument: 'after' }
    ).lean();

    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const { passwordHash, ...safeUser } = updatedUser;
    res.json(safeUser);
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});


// PUT per-candidate incentives for an HR (Admin only)
// body: { items: [{ applicationId, amount }] }
// HR total incentives = sum of incentiveAmount across all applications referred by that HR
router.put('/hr/:id/candidate-incentives', async (req, res) => {
  try {
    const { id } = req.params;
    const { items } = req.body;

    const user = await UserModel.findOne({ id, role: { $in: ['hr', 'wfh_hr', 'agent'] } }).lean();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'items array is required.' });
    }

    let codes = [user.referralCode];
    if (['hr', 'wfh_hr'].includes(user.role)) {
      const agents = await UserModel.find({ parentHrId: id, role: 'agent' }).lean();
      codes = [...codes, ...agents.map(a => a.referralCode)];
    }
    codes = codes.filter(Boolean);
    const codesRegex = codes.map(c => new RegExp('^' + c + '$', 'i'));

    const now = new Date().toISOString();

    for (const item of items) {
      const amount = Math.max(0, Number(item.amount) || 0);
      await ApplicationModel.updateOne(
        { id: item.applicationId, referredBy: { $in: codesRegex } },
        { $set: { incentiveAmount: amount, incentiveUpdatedAt: now, incentiveConfirmed: true } }
      );
    }

    const apps = await ApplicationModel.find({ referredBy: { $in: codesRegex }, status: { $ne: 'Payment Pending' } }, { incentiveAmount: 1 }).lean();
    const total = apps.reduce((sum, a) => sum + (Number(a.incentiveAmount) || 0), 0);

    const updatedUser = await UserModel.findOneAndUpdate(
      { id, role: { $in: ['hr', 'wfh_hr', 'agent'] } },
      { $set: { incentives: total } },
      { returnDocument: 'after' }
    );

    res.json({ total, user: updatedUser });
  } catch (error) {
    console.error('Error updating candidate incentives:', error);
    res.status(500).json({ error: 'Failed to update candidate incentives.' });
  }
});

// PUT per-candidate incentives for an Agent (Set by HR)
// body: { items: [{ applicationId, amount }], referralCode }
router.put('/hr/:hrId/agent-incentives', async (req, res) => {
  try {
    const { hrId } = req.params;
    const { items, referralCode } = req.body;

    const agentUser = await UserModel.findOne({ referralCode: new RegExp('^' + referralCode + '$', 'i'), parentHrId: hrId, role: 'agent' }).lean();
    if (!agentUser) {
      return res.status(404).json({ error: 'Agent not found or does not belong to you.' });
    }
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'items array is required.' });
    }

    const refRegex = new RegExp('^' + agentUser.referralCode + '$', 'i');

    for (const item of items) {
      const amount = Math.max(0, Number(item.amount) || 0);
      await ApplicationModel.updateOne(
        { id: item.applicationId, referredBy: refRegex },
        { $set: { agentIncentiveAmount: amount } }
      );
    }

    const apps = await ApplicationModel.find({ referredBy: refRegex, status: { $ne: 'Payment Pending' } }, { agentIncentiveAmount: 1 }).lean();
    const total = apps.reduce((sum, a) => sum + (Number(a.agentIncentiveAmount) || 0), 0);

    const updatedAgent = await UserModel.findOneAndUpdate(
      { id: agentUser.id, role: 'agent' },
      { $set: { incentives: total } },
      { returnDocument: 'after' }
    );

    res.json({ total, user: updatedAgent });
  } catch (error) {
    console.error('Error updating agent incentives:', error);
    res.status(500).json({ error: 'Failed to update agent incentives.' });
  }
});

// GET HR Dashboard Stats
router.get('/hr/:referralCode/dashboard', async (req, res) => {
  try {
    const { referralCode } = req.params;
    const { CandidateModel, JobModel, CompanyModel, ItTrainingProcessModel } = require('../db');

    // Get HR user for click count
    const hrUser = await UserModel.findOne({ referralCode: new RegExp('^' + referralCode + '$', 'i'), role: { $in: ['hr', 'wfh_hr', 'agent'] } }).lean();

    let codesRegex = [new RegExp('^' + referralCode + '$', 'i')];
    let agents = [];
    if (hrUser) {
      if (['hr', 'wfh_hr'].includes(hrUser.role)) {
        agents = await UserModel.find({ parentHrId: hrUser.id, role: 'agent' }).lean();
      } else if (hrUser.role === 'agent') {
        agents = await UserModel.find({ parentAgentId: hrUser.id, role: 'agent' }).lean();
      }
      const agentCodes = (agents || []).map(a => a.referralCode).filter(Boolean);
      agentCodes.forEach(c => codesRegex.push(new RegExp('^' + c + '$', 'i')));
    }

    // Find applications referred by this HR or their agents (without loading all DB collections!)
    const applications = await ApplicationModel.find({ referredBy: { $in: codesRegex }, status: { $ne: 'Payment Pending' } })
      .sort({ appliedAt: -1, createdAt: -1 })
      .lean();
    const candIds = [...new Set((applications || []).map(a => a.candidateId).filter(Boolean))];
    const jobIds = [...new Set((applications || []).map(a => a.jobId).filter(Boolean))];

    const [candidates, jobs, companies, itTrainingProcesses, partnerIncentives, incSetting, teamLeaderDoc, allRefApps, allCandidatesMeta, allStaffHrsAndAgents] = await Promise.all([
      candIds.length ? CandidateModel.find({ id: { $in: candIds } }, 'id name email mobile location qualification experience').lean() : Promise.resolve([]),
      jobIds.length ? JobModel.find({ id: { $in: jobIds } }).lean() : Promise.resolve([]),
      CompanyModel.find({}, 'id name logo').lean(),
      ItTrainingProcessModel.find({}).lean().catch(() => []),
      hrUser?.id ? PartnerIncentiveModel.find({ hrId: hrUser.id }).lean() : Promise.resolve([]),
      GlobalSettingsModel.findOne({ type: 'incentives' }).lean(),
      (hrUser && hrUser.teamLeaderId) ? UserModel.findOne({ id: hrUser.teamLeaderId, role: 'team_leader' }).lean() : Promise.resolve(null),
      ApplicationModel.find(
        { status: { $ne: 'Payment Pending' } },
        'id candidateId referredBy appliedAt createdAt status isEnquiry candidateDetails.mobile candidateDetails.phone candidateDetails.email'
      ).lean(),
      CandidateModel.find({}, 'id email mobile').lean(),
      UserModel.find({ role: { $in: ['hr', 'wfh_hr', 'agent'] } }, 'id name referralCode role parentHrId').lean(),
    ]);

    const candMap = new Map((candidates || []).map(c => [c.id, c]));
    const jobMap = new Map((jobs || []).map(j => [j.id, j]));
    const compMap = new Map((companies || []).map(c => [c.id, c]));
    const itProcMap = new Map((itTrainingProcesses || []).map(p => [p.id, p]));
    const agentCut = incSetting?.data?.agentCutPercentage || 50;

    const populated = applications.map(app => {
      const candidate = candMap.get(app.candidateId) || {};
      const cDet = app.candidateDetails || {};
      let job = jobMap.get(app.jobId);
      if (!job) {
        const itProc = itProcMap.get(app.jobId);
        if (itProc) {
          job = formatItProcessAsJob(itProc);
        }
      }
      const company = compMap.get(app.companyId) || (job ? compMap.get(job.companyId) : null) || {};

      const override = partnerIncentives.find(p => p.jobId === app.jobId);
      const refAgent = (agents || []).find(a => a.referralCode && String(a.referralCode).toLowerCase() === String(app.referredBy).toLowerCase());
      const partnerDisplayName = refAgent ? refAgent.name : null;
      const { resolvedHrIncentive: finalHrIncentive, fallbackHrIncentive } = resolveHrIncentiveForApp(
        app,
        job,
        hrUser,
        app.paymentAmount || app.feeAmount,
        override?.incentiveAmount || null
      );

      return {
        ...app,
        partnerName: partnerDisplayName,
        referringHrName: partnerDisplayName || hrUser?.name || 'Assigned HR',
        hrName: partnerDisplayName || hrUser?.name || 'Assigned HR',
        incentiveAmount: finalHrIncentive,
        agentIncentiveAmount: app.agentIncentiveAmount || (fallbackHrIncentive * agentCut / 100),
        candidateName: candidate.name || cDet.name || 'Anonymous',
        candidateEmail: candidate.email || cDet.email || '',
        candidateMobile: candidate.mobile || cDet.mobile || cDet.phone || '',
        candidateLocation: candidate.location || cDet.location || cDet.city || '',
        candidateDOB: candidate.qualification || cDet.dob || cDet.qualification || '',
        candidateExperience: candidate.experience || cDet.experience || '',
        jobTitle: job ? (job.title || job.companyName) : 'Untitled Job',
        processName: job?.processName || '',
        itCategory: job?.itCategory || '',
        programTitle: job?.programTitle || '',
        companyName: (job && job.companyName) ? job.companyName : (company.name || 'Unknown Company'),
        companyLogo: company.logo || ''
      };
    });

    // Guarantee strict newest-first chronological sort (newest appliedAt / createdAt at top)
    populated.sort((a, b) => {
      const tb = new Date(b.appliedAt || b.createdAt || 0).getTime() || 0;
      const ta = new Date(a.appliedAt || a.createdAt || 0).getTime() || 0;
      return tb - ta;
    });

    const allCandMetaMap = new Map((allCandidatesMeta || []).map(c => [c.id, c]));
    const ownershipHrMap = {};
    const ownershipUsersById = new Map();
    (allStaffHrsAndAgents || []).forEach((u) => {
      ownershipUsersById.set(String(u.id || u._id), u);
      if (u.referralCode) {
        ownershipHrMap[String(u.referralCode).toLowerCase()] = u;
      }
    });
    const viewerHrId = hrUser
      ? (hrUser.role === 'agent' ? (hrUser.parentHrId || hrUser.id) : hrUser.id)
      : null;

    const enrichedPopulated = enrichApplicationsWithCandidateOwnership({
      targetApps: populated,
      allReferenceApps: allRefApps || [],
      candidatesMap: allCandMetaMap,
      hrUsersMap: ownershipHrMap,
      usersById: ownershipUsersById,
      viewerHrId,
    });

    let teamLeaderInfo = null;
    if (teamLeaderDoc) {
      teamLeaderInfo = {
        id: teamLeaderDoc.id,
        name: teamLeaderDoc.name,
        mobile: teamLeaderDoc.mobile || '',
        email: teamLeaderDoc.email || '',
        branch: teamLeaderDoc.branch || hrUser.branch || '',
        profilePhoto: teamLeaderDoc.profilePhoto || '',
        assignedAt: hrUser.tlAssignedAt || hrUser.updatedAt || hrUser.createdAt || null
      };
    }

    const stats = {
      totalApplications: applications.length,
      linkClicks: hrUser ? (hrUser.linkClicks || 0) : 0,
      totalIncentives: hrUser ? (hrUser.incentives || 0) : 0,
      hrPayType: normalizeHrPayType(hrUser?.hrPayType),
      salaryModeChangedAt: hrUser?.salaryModeChangedAt || null,
      branch: hrUser?.branch || '',
      teamLeader: teamLeaderInfo,
      tlHistory: Array.isArray(hrUser?.tlHistory) ? hrUser.tlHistory : [],
      canAccessQrCode: Boolean(hrUser?.canAccessQrCode || false),
      canAccessEnquiryLink: Boolean(hrUser?.canAccessEnquiryLink || false),
      applications: enrichedPopulated
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch HR dashboard stats.' });
  }
});

// ================= BRANCH MANAGERS (BM) =================

// GET all Branch Managers (Admin view)
router.get('/branch-managers', async (req, res) => {
  try {
    const bms = await UserModel.find({ role: 'branch_manager' }).sort({ createdAt: -1 }).lean();
    const tls = await UserModel.find({ role: 'team_leader' }).lean();
    const hrs = await UserModel.find({ role: { $in: ['hr', 'wfh_hr'] } }).lean();
    const itProjects = await BranchItProjectModel.find({}).lean();

    const tlMap = {};
    tls.forEach(tl => {
      if (!tlMap[tl.branchManagerId]) tlMap[tl.branchManagerId] = [];
      tlMap[tl.branchManagerId].push(tl);
    });

    const populated = bms.map(bm => {
      const { passwordHash, ...safe } = bm;
      const myTls = tlMap[bm.id] || [];
      const approvedTls = myTls.filter(t => t.approvalStatus === 'approved');
      const myTlIds = myTls.map(t => t.id);
      const myHrs = hrs.filter(h => myTlIds.includes(h.teamLeaderId));
      const myItProjects = itProjects.filter(p => (
        (p.branchManagerId && p.branchManagerId === bm.id) ||
        (p.branch && bm.branch && p.branch.toLowerCase() === bm.branch.toLowerCase())
      ));

      return {
        ...safe,
        tlsCount: myTls.length,
        approvedTlsCount: approvedTls.length,
        pendingTlsCount: myTls.length - approvedTls.length,
        hrsCount: myHrs.length,
        itProjectsCount: myItProjects.length
      };
    });

    res.json(populated);
  } catch (error) {
    console.error('Error fetching branch managers:', error);
    res.status(500).json({ error: 'Failed to fetch branch managers.' });
  }
});

// GET comprehensive overview for a Branch Manager (KPIs, TLs, Branch HRs, Branch Applications)
router.get('/branch-managers/:id/overview', async (req, res) => {
  try {
    const { id } = req.params;
    const bm = await UserModel.findOne({ id, role: 'branch_manager' }).lean();
    if (!bm) {
      return res.status(404).json({ error: 'Branch Manager not found.' });
    }

    // 1. All TLs under this BM
    const tls = await UserModel.find({ role: 'team_leader', branchManagerId: id }).sort({ createdAt: -1 }).lean();
    const tlIds = tls.map(t => t.id);
    const tlMap = Object.fromEntries(tls.map(t => [t.id, t]));

    // 2. All HRs under these TLs or direct under this BM
    const hrs = await UserModel.find({
      role: { $in: ['hr', 'wfh_hr'] },
      $or: [
        { teamLeaderId: { $in: tlIds } },
        { branchManagerId: id }
      ]
    }).sort({ createdAt: -1 }).lean();
    const hrCodes = hrs.map(h => (h.referralCode || '').toLowerCase()).filter(Boolean);

    // Also get agents owned by these HRs (if any)
    const hrIds = hrs.map(h => h.id);
    const agents = await UserModel.find({ role: 'agent', parentHrId: { $in: hrIds } }).lean();
    const allHrAndAgents = [...hrs, ...agents];
    const hrMap = Object.fromEntries(allHrAndAgents.map(h => [(h.referralCode || '').toLowerCase(), h]));
    const agentCodes = agents.map(a => (a.referralCode || '').toLowerCase()).filter(Boolean);
    const allBranchCodes = [...new Set([...hrCodes, ...agentCodes])];

    // 3. Applications referred by any of this branch's HRs or their agents (exclude Payment Pending)
    const applications = allBranchCodes.length
      ? await ApplicationModel.find({
        referredBy: { $in: allBranchCodes.map(c => new RegExp('^' + c + '$', 'i')) },
        status: { $ne: 'Payment Pending' }
      })
        .sort({ appliedAt: -1 })
        .lean()
      : [];

    // Populate candidate and job info for applications
    const candidateIds = applications.map(a => a.candidateId).filter(Boolean);
    const jobIds = applications.map(a => a.jobId).filter(Boolean);

    const [candidates, jobs, itProcesses, companies, allRefUsers, allAppsForOwnership] = await Promise.all([
      CandidateModel.find({ id: { $in: candidateIds } }).lean(),
      JobModel.find({ id: { $in: jobIds } }).lean(),
      ItTrainingProcessModel.find({ id: { $in: jobIds } }).lean(),
      CompanyModel.find({}).lean(),
      UserModel.find({ role: { $in: ['hr', 'wfh_hr', 'agent'] } }, 'id name referralCode role parentHrId teamLeaderId').lean(),
      ApplicationModel.find({ status: { $nin: ['Payment Pending', 'Unpaid'] } }, 'id candidateId candidateDetails referredBy status isEnquiry appliedAt createdAt').lean()
    ]);

    const candMap = Object.fromEntries(candidates.map(c => [c.id, c]));
    const jobMap = Object.fromEntries(jobs.map(j => [j.id, j]));
    (itProcesses || []).forEach(p => {
      if (!jobMap[p.id]) jobMap[p.id] = formatItProcessAsJob(p);
    });
    const compMap = Object.fromEntries(companies.map(c => [c.id, c]));

    const allHrUsersMap = Object.fromEntries(
      (allRefUsers || [])
        .filter(u => u.referralCode)
        .map(u => [String(u.referralCode).trim().toLowerCase(), u])
    );
    const allUsersById = new Map((allRefUsers || []).map(u => [String(u.id || u._id), u]));

    const rawPopulatedApps = applications.map(app => {
      const cand = candMap[app.candidateId] || {};
      const cDet = app.candidateDetails || {};
      const job = jobMap[app.jobId] || {};
      const comp = compMap[job.companyId] || {};
      const refCodeLower = String(app.referredBy || '').trim().toLowerCase();
      const refHr = hrMap[refCodeLower] || allHrUsersMap[refCodeLower];
      const isAgent = Boolean(refHr && refHr.role === 'agent');
      const parentHr = isAgent && refHr.parentHrId ? (allUsersById.get(String(refHr.parentHrId)) || null) : null;
      const effectiveHr = isAgent ? parentHr : (refHr && ['hr', 'wfh_hr'].includes(refHr.role) ? refHr : null);
      const { resolvedHrIncentive } = resolveHrIncentiveForApp(app, job, effectiveHr, app.paymentAmount || app.feeAmount);
      const computedIncentive = resolvedHrIncentive;

      const resolvedHrName = effectiveHr
        ? effectiveHr.name
        : (refHr ? refHr.name : (app.referredBy || 'Direct'));
      const resolvedTlId = (effectiveHr && effectiveHr.teamLeaderId) || (refHr && refHr.teamLeaderId) || '';

      return {
        ...app,
        incentiveAmount: computedIncentive,
        candidateName: cand.name || cDet.name || app.candidateName || 'Anonymous',
        candidateEmail: cand.email || cDet.email || app.candidateEmail || '',
        candidateMobile: cand.mobile || cDet.mobile || app.candidateMobile || '',
        candidateLocation: cand.location || cDet.location || app.candidateLocation || '',
        candidateQualification: cand.qualification || cDet.qualification || app.candidateQualification || '',
        candidateExperience: cand.experience || cDet.experience || app.candidateExperience || '',
        candidateResumeUrl: cand.resumeUrl || cDet.resumeUrl || app.resumeUrl || app.candidateResumeUrl || '',
        jobTitle: job.title || app.jobTitle || 'Job Role',
        companyName: comp.name || job.companyName || app.companyName || 'Company',
        paymentAmount: app.paymentAmount !== undefined ? Number(app.paymentAmount) : (app.feeAmount !== undefined ? Number(app.feeAmount) : undefined),
        hrName: resolvedHrName,
        referringHrName: resolvedHrName,
        partnerName: isAgent ? refHr.name : (app.partnerName || null),
        isPartnerReferral: isAgent || Boolean(app.isPartnerReferral),
        referringTlName: resolvedTlId && tlMap[resolvedTlId] ? tlMap[resolvedTlId].name : '',
        referringTlId: resolvedTlId
      };
    });

    const ownershipCandMap = new Map(candidates.map(c => [c.id, c]));
    const populatedApps = enrichApplicationsWithCandidateOwnership({
      targetApps: rawPopulatedApps,
      allReferenceApps: allAppsForOwnership,
      candidatesMap: ownershipCandMap,
      hrUsersMap: allHrUsersMap,
      usersById: allUsersById,
    });

    // Populate HRs with candidate counts (excluding Payment Pending)
    const appCountByCode = {};
    applications.forEach(a => {
      if (a.status !== 'Payment Pending') {
        const c = String(a.referredBy || '').toLowerCase();
        appCountByCode[c] = (appCountByCode[c] || 0) + 1;
      }
    });

    const populatedHrs = hrs.map(h => {
      const { passwordHash, ...safe } = h;
      const code = (h.referralCode || '').toLowerCase();
      const myTl = tlMap[h.teamLeaderId];
      return {
        ...safe,
        teamLeaderName: myTl ? myTl.name : (h.branchManagerId ? 'Direct Branch HR' : 'Unassigned'),
        candidatesApplied: appCountByCode[code] || 0
      };
    });

    // Populate TLs with HR count
    const hrCountByTl = {};
    hrs.forEach(h => {
      if (h.teamLeaderId) {
        hrCountByTl[h.teamLeaderId] = (hrCountByTl[h.teamLeaderId] || 0) + 1;
      }
    });

    const populatedTls = tls.map(t => {
      const { passwordHash, ...safe } = t;
      return {
        ...safe,
        assignedHrsCount: hrCountByTl[t.id] || 0
      };
    });

    // Calculate branch KPIs
    const approvedTlsCount = tls.filter(t => t.approvalStatus === 'approved').length;
    const pendingTlsCount = tls.filter(t => t.approvalStatus === 'pending').length;
    const selectedCount = applications.filter(a => ['selected', 'joined', 'converted'].includes(String(a.status || '').toLowerCase())).length;
    const interviewCount = applications.filter(a => String(a.status || '').toLowerCase().includes('interview')).length;

    const { passwordHash, ...safeBm } = bm;

    res.json({
      branchManager: safeBm,
      kpis: {
        totalTls: tls.length,
        approvedTls: approvedTlsCount,
        pendingTls: pendingTlsCount,
        totalHrs: hrs.length,
        totalApplications: applications.filter(a => a.status !== 'Payment Pending').length,
        selectedCandidates: selectedCount,
        interviewCandidates: interviewCount
      },
      teamLeaders: populatedTls,
      hrs: populatedHrs,
      applications: populatedApps
    });
  } catch (error) {
    console.error('Error fetching BM overview:', error);
    res.status(500).json({ error: 'Failed to fetch Branch Manager overview.' });
  }
});

// POST create Branch Manager (Admin only)
router.post('/branch-managers', async (req, res) => {
  try {
    const { name, email, password, mobile, branch, location, canAccessManipalPayout } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Account with this email already exists.' });
    }

    const newBm = await UserModel.create({
      id: 'bm_' + Date.now(),
      name,
      email: email.toLowerCase(),
      mobile: mobile || '',
      branch: branch || location || 'Main Branch',
      location: location || branch || '',
      passwordHash: 'dummy_hash_' + password,
      role: 'branch_manager',
      approvalStatus: 'approved',
      canAccessManipalPayout: Boolean(canAccessManipalPayout || false),
      createdAt: new Date().toISOString()
    });

    const { passwordHash, ...safe } = newBm.toObject();
    res.status(201).json(safe);
  } catch (error) {
    console.error('Error creating branch manager:', error);
    res.status(500).json({ error: 'Failed to create branch manager.' });
  }
});

// PUT update Branch Manager
router.put('/branch-managers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, mobile, branch, location, canAccessManipalPayout } = req.body;

    const bm = await UserModel.findOne({ id, role: 'branch_manager' });
    if (!bm) {
      return res.status(404).json({ error: 'Branch Manager not found.' });
    }

    if (email && email.toLowerCase() !== bm.email) {
      const clash = await UserModel.findOne({ email: email.toLowerCase(), id: { $ne: id } });
      if (clash) {
        return res.status(400).json({ error: 'Account with this email already exists.' });
      }
      bm.email = email.toLowerCase();
    }

    if (name) bm.name = name;
    if (mobile !== undefined) bm.mobile = mobile;
    if (branch !== undefined) bm.branch = branch;
    if (location !== undefined) bm.location = location;
    if (canAccessManipalPayout !== undefined) {
      bm.canAccessManipalPayout = Boolean(canAccessManipalPayout);
    }
    if (password && password.trim()) {
      bm.passwordHash = 'dummy_hash_' + password;
    }

    await bm.save();
    const { passwordHash, ...safe } = bm.toObject();
    res.json(safe);
  } catch (error) {
    console.error('Error updating branch manager:', error);
    res.status(500).json({ error: 'Failed to update branch manager.' });
  }
});

// DELETE Branch Manager
router.delete('/branch-managers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await UserModel.deleteOne({ id, role: 'branch_manager' });
    res.json({ message: 'Branch Manager deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete branch manager.' });
  }
});

// ================= TEAM LEADERS (TL) =================

// GET all Team Leaders (Admin or BM filtered)
router.get('/team-leaders', async (req, res) => {
  try {
    const { branchManagerId } = req.query;
    const filter = { role: 'team_leader' };
    if (branchManagerId) filter.branchManagerId = branchManagerId;

    const tls = await UserModel.find(filter).sort({ createdAt: -1 }).lean();
    const bms = await UserModel.find({ role: 'branch_manager' }).lean();
    const hrs = await UserModel.find({ role: { $in: ['hr', 'wfh_hr'] } }).lean();

    const bmMap = Object.fromEntries(bms.map(b => [b.id, b]));

    const populated = tls.map(tl => {
      const { passwordHash, ...safe } = tl;
      const assignedHrs = hrs.filter(h => h.teamLeaderId === tl.id);
      const bm = bmMap[tl.branchManagerId];

      return {
        ...safe,
        processType: tl.processType === 'training' ? 'training' : 'regular',
        tlStreakWeeks: Number(tl.tlStreakWeeks) || 1,
        showTlBadge: tl.showTlBadge !== false,
        showTopPerformerBadge: Boolean(tl.showTopPerformerBadge),
        branchManagerName: bm ? bm.name : (tl.branch || 'Unassigned'),
        branchManagerEmail: bm ? bm.email : '',
        branch: tl.branch || (bm ? bm.branch : ''),
        assignedHrsCount: assignedHrs.length
      };
    });

    res.json(populated);
  } catch (error) {
    console.error('Error fetching team leaders:', error);
    res.status(500).json({ error: 'Failed to fetch team leaders.' });
  }
});

// POST create Team Leader (Branch Manager creates TL, pending Admin approval)
router.post('/team-leaders', async (req, res) => {
  try {
    const { name, email, password, mobile, branchManagerId, branch } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Account with this email already exists.' });
    }

    let bmBranch = branch || '';
    if (branchManagerId) {
      const bm = await UserModel.findOne({ id: branchManagerId, role: 'branch_manager' }).lean();
      if (bm && !bmBranch) bmBranch = bm.branch;
    }

    const newTl = await UserModel.create({
      id: 'tl_' + Date.now(),
      name,
      email: email.toLowerCase(),
      mobile: mobile || '',
      branch: bmBranch || 'Main Branch',
      processType: req.body.processType === 'training' ? 'training' : 'regular',
      branchManagerId: branchManagerId || null,
      passwordHash: 'dummy_hash_' + password,
      role: 'team_leader',
      approvalStatus: 'pending', // Requires Admin Approval
      createdAt: new Date().toISOString()
    });

    const { passwordHash, ...safe } = newTl.toObject();
    res.status(201).json(safe);
  } catch (error) {
    console.error('Error creating team leader:', error);
    res.status(500).json({ error: 'Failed to create team leader.' });
  }
});

// PUT Admin increment/decrement/reset Team Leader continuous weeks streak
router.put('/team-leaders/:id/streak', async (req, res) => {
  try {
    const { id } = req.params;
    const { action = 'increment', weeks } = req.body || {};
    const tl = await UserModel.findOne({ id, role: 'team_leader' }).lean();
    if (!tl) {
      return res.status(404).json({ error: 'Team Leader not found.' });
    }
    const current = Number(tl.tlStreakWeeks) || 1;
    let nextWeeks = current;
    if (action === 'reset') {
      nextWeeks = 1;
    } else if (action === 'decrement') {
      nextWeeks = Math.max(1, current - 1);
    } else if (action === 'set' && Number(weeks) >= 1) {
      nextWeeks = Math.max(1, Math.round(Number(weeks)));
    } else {
      nextWeeks = current + 1;
    }
    const updatedTl = await UserModel.findOneAndUpdate(
      { id, role: 'team_leader' },
      { $set: { tlStreakWeeks: nextWeeks, tlStreakUpdatedAt: new Date().toISOString() } },
      { returnDocument: 'after' }
    ).lean();
    const { passwordHash, ...safe } = updatedTl;
    res.json({ message: `TL streak updated to ${nextWeeks} week(s).`, teamLeader: safe });
  } catch (error) {
    console.error('Error updating TL streak:', error);
    res.status(500).json({ error: 'Failed to update TL streak.' });
  }
});

// PUT Admin toggle whether Team Leader displays the TL badge and/or Top Performer badge (Admin Approval)
router.put('/team-leaders/:id/badge', async (req, res) => {
  try {
    const { id } = req.params;
    const { showTlBadge, showTopPerformerBadge } = req.body || {};
    const tl = await UserModel.findOne({ id, role: 'team_leader' }).lean();
    if (!tl) {
      return res.status(404).json({ error: 'Team Leader not found.' });
    }
    const updates = { updatedAt: new Date().toISOString() };
    let nextShow = tl.showTlBadge !== false;
    let nextTopPerformer = Boolean(tl.showTopPerformerBadge);

    if (showTlBadge !== undefined) {
      nextShow = Boolean(showTlBadge);
      updates.showTlBadge = nextShow;
    }
    if (showTopPerformerBadge !== undefined) {
      nextTopPerformer = Boolean(showTopPerformerBadge);
      updates.showTopPerformerBadge = nextTopPerformer;
    }
    if (showTlBadge === undefined && showTopPerformerBadge === undefined) {
      nextShow = !(tl.showTlBadge !== false);
      updates.showTlBadge = nextShow;
    }

    const updatedTl = await UserModel.findOneAndUpdate(
      { id, role: 'team_leader' },
      { $set: updates },
      { returnDocument: 'after' }
    ).lean();
    const { passwordHash, ...safe } = updatedTl;
    res.json({
      message: `Team Leader badges updated for ${safe.name}.`,
      showTlBadge: safe.showTlBadge !== false,
      showTopPerformerBadge: Boolean(safe.showTopPerformerBadge),
      teamLeader: safe
    });
  } catch (error) {
    console.error('Error toggling TL badge:', error);
    res.status(500).json({ error: 'Failed to toggle TL badge.' });
  }
});

// PUT Admin Approve, Reject, or Deactivate Team Leader
router.put('/team-leaders/:id/approval', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved' | 'rejected' | 'deactivated'

    if (!['approved', 'rejected', 'deactivated'].includes(status)) {
      return res.status(400).json({ error: 'Status must be approved, rejected, or deactivated.' });
    }

    const tl = await UserModel.findOne({ id, role: 'team_leader' });
    if (!tl) {
      return res.status(404).json({ error: 'Team Leader not found.' });
    }

    tl.approvalStatus = status;
    tl.isActive = status === 'approved';
    tl.approvedBy = 'admin';
    tl.approvedAt = new Date().toISOString();
    await tl.save();

    if (status === 'deactivated') {
      // Unassign current HRs so they can be assigned to the new TL cleanly (past tlHistory remains preserved)
      await UserModel.updateMany({ role: { $in: ['hr', 'wfh_hr'] }, teamLeaderId: id }, { $set: { teamLeaderId: null } });
    }

    const { passwordHash, ...safe } = tl.toObject();
    res.json({ message: `Team Leader ${status} successfully.`, teamLeader: safe });
  } catch (error) {
    console.error('Error updating TL approval:', error);
    res.status(500).json({ error: 'Failed to update approval status.' });
  }
});

// PUT update Team Leader
router.put('/team-leaders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, mobile, branch, branchManagerId } = req.body;

    const tl = await UserModel.findOne({ id, role: 'team_leader' });
    if (!tl) {
      return res.status(404).json({ error: 'Team Leader not found.' });
    }

    if (email && email.toLowerCase() !== tl.email) {
      const clash = await UserModel.findOne({ email: email.toLowerCase(), id: { $ne: id } });
      if (clash) {
        return res.status(400).json({ error: 'Account with this email already exists.' });
      }
      tl.email = email.toLowerCase();
    }

    if (name) tl.name = name;
    if (mobile !== undefined) tl.mobile = mobile;
    if (branch !== undefined) tl.branch = branch;
    if (req.body.processType !== undefined) tl.processType = req.body.processType === 'training' ? 'training' : 'regular';
    if (branchManagerId !== undefined) tl.branchManagerId = branchManagerId;
    if (password && password.trim()) {
      tl.passwordHash = 'dummy_hash_' + password;
    }

    await tl.save();
    const { passwordHash, ...safe } = tl.toObject();
    res.json(safe);
  } catch (error) {
    console.error('Error updating team leader:', error);
    res.status(500).json({ error: 'Failed to update team leader.' });
  }
});

// DELETE Team Leader
router.delete('/team-leaders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Unassign HRs who were under this TL
    await UserModel.updateMany({ role: 'hr', teamLeaderId: id }, { $set: { teamLeaderId: null } });
    await UserModel.deleteOne({ id, role: 'team_leader' });
    res.json({ message: 'Team Leader deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete team leader.' });
  }
});

// ================= HR TO TL ASSIGNMENT (Admin Approval) =================

// PUT Admin Assigns / Approves HR under a Team Leader
router.put('/hr/:id/assign-tl', async (req, res) => {
  try {
    const { id } = req.params;
    const { teamLeaderId } = req.body;

    const hrUser = await UserModel.findOne({ id, role: { $in: ['hr', 'wfh_hr'] } });
    if (!hrUser) {
      return res.status(404).json({ error: 'HR user not found.' });
    }

    let tlName = '';
    if (teamLeaderId) {
      const tl = await UserModel.findOne({ id: teamLeaderId, role: 'team_leader' }).lean();
      if (!tl) {
        return res.status(404).json({ error: 'Team Leader not found.' });
      }
      if (tl.approvalStatus !== 'approved') {
        return res.status(400).json({ error: 'Cannot assign HR to a Team Leader that is not yet approved by Admin.' });
      }
      tlName = tl.name;
    }

    const prevTlId = hrUser.teamLeaderId || null;
    if (prevTlId && prevTlId !== (teamLeaderId || null)) {
      const prevTl = await UserModel.findOne({ id: prevTlId, role: 'team_leader' }).lean();
      const historyList = Array.isArray(hrUser.tlHistory) ? [...hrUser.tlHistory] : [];
      const fromDate = hrUser.tlAssignedAt || hrUser.updatedAt || hrUser.createdAt || new Date().toISOString();
      const d = new Date(fromDate);
      const day = d.getDay();
      const diffToMon = day === 0 ? -6 : 1 - day;
      const mon = new Date(d);
      mon.setDate(d.getDate() + diffToMon);
      const sat = new Date(mon);
      sat.setDate(mon.getDate() + 5);
      const fmt = (dt) => dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const weekRangeStr = `${fmt(mon)} - ${fmt(sat)} ${sat.getFullYear()}`;
      const prevEntry = {
        teamLeaderId: prevTlId,
        teamLeaderName: prevTl?.name || 'Previous TL',
        branch: /(bengaluru|bangalore)/i.test(prevTl?.branch || hrUser.branch || '') ? 'Bengaluru' : 'Krishnagiri',
        photo: prevTl?.profilePhoto || '',
        fromDate,
        toDate: new Date().toISOString(),
        weekRange: weekRangeStr
      };
      historyList.unshift(prevEntry);
      hrUser.tlHistory = historyList;

      // Also upsert into global WEEKLY_TL_HISTORY so all portals can browse past weekly TLs
      try {
        const setting = await GlobalSettingsModel.findOne({ type: 'WEEKLY_TL_HISTORY' });
        const existingArr = Array.isArray(setting?.data) ? [...setting.data] : [];
        const dup = existingArr.find(x => x.weekRange === weekRangeStr && x.teamLeaderName === prevEntry.teamLeaderName && x.branch === prevEntry.branch);
        if (!dup) {
          existingArr.unshift({ id: `tlh_${Date.now()}`, ...prevEntry });
          await GlobalSettingsModel.findOneAndUpdate(
            { type: 'WEEKLY_TL_HISTORY' },
            { data: existingArr },
            { upsert: true, new: true }
          );
        }
      } catch (e) {
        console.warn('Could not update global WEEKLY_TL_HISTORY:', e.message);
      }
    }

    hrUser.teamLeaderId = teamLeaderId || null;
    hrUser.tlAssignedAt = teamLeaderId ? new Date().toISOString() : null;
    await hrUser.save();

    res.json({
      message: teamLeaderId ? `HR successfully assigned to Team Leader ${tlName}.` : 'HR unassigned from Team Leader.',
      hr: hrUser
    });
  } catch (error) {
    console.error('Error assigning HR to TL:', error);
    res.status(500).json({ error: 'Failed to assign HR to Team Leader.' });
  }
});

// GET all HRs assigned under a Team Leader (For TL Dashboard)
router.get('/team-leaders/:tlId/hrs', async (req, res) => {
  try {
    const { tlId } = req.params;
    const hrs = await UserModel.find({ role: { $in: ['hr', 'wfh_hr'] }, teamLeaderId: tlId }).lean();
    const codes = hrs.map(h => h.referralCode).filter(Boolean);

    // Get applications counts referred by these HRs
    const counts = codes.length
      ? await ApplicationModel.aggregate([
        { $match: { referredBy: { $in: codes } } },
        { $group: { _id: '$referredBy', count: { $sum: 1 } } }
      ])
      : [];
    const countMap = Object.fromEntries(counts.map(c => [String(c._id).toUpperCase(), c.count]));

    res.json(hrs.map(h => {
      const { passwordHash, ...safe } = h;
      return {
        ...safe,
        candidatesApplied: countMap[String(h.referralCode).toUpperCase()] || 0
      };
    }));
  } catch (error) {
    console.error('Error fetching HRs for TL:', error);
    res.status(500).json({ error: 'Failed to fetch HRs for this Team Leader.' });
  }
});

// GET complete Team Leader drilldown overview (TL details, assigned HRs, candidates, incentives)
router.get('/team-leaders/:tlId/overview', async (req, res) => {
  try {
    const { tlId } = req.params;
    let tl = await UserModel.findOne({ id: tlId, role: 'team_leader' }).lean();
    if (!tl && mongoose.Types.ObjectId.isValid(tlId)) {
      tl = await UserModel.findOne({ _id: tlId, role: 'team_leader' }).lean();
    }
    if (!tl) {
      tl = await UserModel.findOne({
        $or: [{ id: tlId }, { email: tlId }, { name: new RegExp('^' + tlId + '$', 'i') }],
        role: 'team_leader'
      }).lean();
    }
    if (!tl) {
      return res.status(404).json({ error: 'Team Leader not found.' });
    }

    const bm = tl.branchManagerId ? await UserModel.findOne({ id: tl.branchManagerId }).lean() : null;
    const tlBranch = tl.branch ? String(tl.branch).toLowerCase().trim() : '';
    const hrs = await UserModel.find({
      role: { $in: ['hr', 'wfh_hr'] },
      $or: [
        { teamLeaderId: tl.id },
        { teamLeaderId: String(tl._id) },
        { teamLeaderId: tlId },
        ...(tlBranch ? [{ branch: new RegExp('^' + tlBranch + '$', 'i') }] : [])
      ]
    }).lean();
    const codes = hrs.map(h => h.referralCode).filter(Boolean);

    const applications = codes.length
      ? await ApplicationModel.find({
        referredBy: { $in: codes },
        status: { $ne: 'Payment Pending' }
      }).sort({ appliedAt: -1 }).lean()
      : [];

    const candidateIds = applications.map(a => a.candidateId).filter(Boolean);
    const jobIds = applications.map(a => a.jobId).filter(Boolean);
    const [candidates, jobs, itProcesses] = await Promise.all([
      CandidateModel.find({ id: { $in: candidateIds } }).lean(),
      JobModel.find({ id: { $in: jobIds } }).lean(),
      ItTrainingProcessModel.find({ id: { $in: jobIds } }).lean()
    ]);

    const candMap = Object.fromEntries(candidates.map(c => [c.id, c]));
    const jobMap = Object.fromEntries(jobs.map(j => [j.id, j]));
    (itProcesses || []).forEach(p => {
      if (!jobMap[p.id]) jobMap[p.id] = formatItProcessAsJob(p);
    });
    const tlAgents = await UserModel.find({ role: 'agent', parentHrId: { $in: hrs.map(h => h.id) } }).lean();
    const hrByIdMap = Object.fromEntries(hrs.map(h => [h.id, h]));
    const hrCodeMap = Object.fromEntries([...hrs, ...tlAgents].map(h => [String(h.referralCode).toUpperCase(), h]));

    const enrichedApps = applications.map(app => {
      const cand = candMap[app.candidateId];
      const job = jobMap[app.jobId];
      const referringHr = hrCodeMap[String(app.referredBy).toUpperCase()];
      const effectiveHr = referringHr?.role === 'agent' && referringHr.parentHrId
        ? (hrByIdMap[referringHr.parentHrId] || referringHr)
        : referringHr;
      const { resolvedHrIncentive: computedIncentive } = resolveHrIncentiveForApp(
        app,
        job,
        effectiveHr,
        app.paymentAmount || app.feeAmount
      );

      return {
        ...app,
        incentiveAmount: computedIncentive,
        candidateName: app.candidateName || cand?.name || 'Applicant',
        candidateEmail: app.candidateEmail || cand?.email || '',
        candidateMobile: app.candidateMobile || cand?.mobile || '',
        candidateResumeUrl: app.resumeUrl || app.candidateResumeUrl || cand?.resumeUrl || '',
        jobTitle: app.jobTitle || job?.title || 'Job Opening',
        companyName: app.companyName || job?.companyName || 'Company',
        referringHrName: referringHr?.name || 'Assigned HR',
        referringHrEmail: referringHr?.email || '',
        referringHrCode: app.referredBy || ''
      };
    });

    const isUpcomingApp = (a) => {
      const s = String(a.status || '').toLowerCase().trim();
      return a.status !== 'Payment Pending' && !['selected', 'hired', 'converted', 'closed', 'rejected', 'not interested'].includes(s);
    };

    const populatedHrs = hrs.map(h => {
      const { passwordHash, ...safe } = h;
      const hrApps = enrichedApps.filter(a => String(a.referredBy).toUpperCase() === String(h.referralCode).toUpperCase());
      const upcomingApps = hrApps.filter(isUpcomingApp);
      const totalAmount = upcomingApps.reduce((sum, a) => sum + (Number(a.incentiveAmount) || 0), 0);
      const cnt = upcomingApps.length;
      return {
        ...safe,
        id: h.id,
        hrId: h.id,
        name: h.name,
        hrName: h.name,
        candidateCount: cnt,
        candidatesCount: cnt,
        totalAmount,
        applications: hrApps
      };
    });

    const activeUpcomingApps = enrichedApps.filter(isUpcomingApp);
    const totalTeamAmount = activeUpcomingApps.reduce((sum, a) => sum + (Number(a.incentiveAmount) || 0), 0);
    const { passwordHash, ...safeTl } = tl;

    res.json({
      teamLeader: {
        ...safeTl,
        branchManagerName: bm ? bm.name : (tl.branch || 'Unassigned'),
        branchManagerEmail: bm ? bm.email : ''
      },
      kpis: {
        totalHrs: hrs.length,
        totalCandidates: activeUpcomingApps.length,
        totalAmount: totalTeamAmount,
        selectedCount: enrichedApps.filter(a => ['selected', 'hired', 'closed'].includes(String(a.status).toLowerCase())).length
      },
      hrs: populatedHrs,
      applications: enrichedApps
    });
  } catch (error) {
    console.error('Error fetching team leader overview:', error);
    res.status(500).json({ error: 'Failed to fetch team leader overview.' });
  }
});

// ==========================================
// HR MANAGER MANAGEMENT (Centralized All-Branches)
// ==========================================

// GET all HR Managers
router.get('/hr-managers', async (req, res) => {
  try {
    const managers = await UserModel.find({ role: 'hr_manager' })
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .lean();
    res.json(managers);
  } catch (err) {
    console.error('Error fetching HR managers:', err);
    res.status(500).json({ error: 'Failed to fetch HR managers.' });
  }
});

// POST create HR Manager
router.post('/hr-managers', async (req, res) => {
  try {
    const { name, email, password, mobile } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existing = await UserModel.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists.' });
    }

    const id = 'hrm_' + Date.now();
    const newManager = {
      id,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash: 'dummy_hash_' + password,
      role: 'hr_manager',
      mobile: mobile ? mobile.trim() : '',
      createdAt: new Date().toISOString()
    };

    const saved = await UserModel.create(newManager);
    const { passwordHash, ...safe } = saved.toObject();
    res.status(201).json({ message: 'HR Manager created successfully', hrManager: safe });
  } catch (err) {
    console.error('Error creating HR manager:', err);
    res.status(500).json({ error: 'Failed to create HR manager.' });
  }
});

// PUT update HR Manager
router.put('/hr-managers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, mobile } = req.body;
    const update = {};
    if (name) update.name = name.trim();
    if (email) update.email = email.toLowerCase().trim();
    if (mobile !== undefined) update.mobile = mobile.trim();
    if (password) update.passwordHash = 'dummy_hash_' + password;

    const updated = await UserModel.findOneAndUpdate(
      { id, role: 'hr_manager' },
      { $set: update },
      { new: true }
    ).select('-passwordHash').lean();

    if (!updated) {
      return res.status(404).json({ error: 'HR Manager not found.' });
    }

    res.json({ message: 'HR Manager updated successfully', hrManager: updated });
  } catch (err) {
    console.error('Error updating HR manager:', err);
    res.status(500).json({ error: 'Failed to update HR manager.' });
  }
});

// DELETE HR Manager
router.delete('/hr-managers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await UserModel.deleteOne({ id, role: 'hr_manager' });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'HR Manager not found.' });
    }
    res.json({ message: 'HR Manager deleted successfully.' });
  } catch (err) {
    console.error('Error deleting HR manager:', err);
    res.status(500).json({ error: 'Failed to delete HR manager.' });
  }
});

// GET HR Manager Overview across ALL BRANCHES
router.get('/hr-managers/:id/overview', async (req, res) => {
  try {
    const { id } = req.params;
    const hrm = await UserModel.findOne({ id, role: 'hr_manager' }).select('-passwordHash').lean();
    if (!hrm) {
      return res.status(404).json({ error: 'HR Manager not found.' });
    }

    // 1. All Branches (Branch Managers)
    const bms = await UserModel.find({ role: 'branch_manager' }).sort({ createdAt: -1 }).lean();
    const bmMap = Object.fromEntries(bms.map(b => [b.id, b]));

    // 2. All Team Leaders
    const tls = await UserModel.find({ role: 'team_leader' }).sort({ createdAt: -1 }).lean();
    const tlMap = Object.fromEntries(tls.map(t => [t.id, t]));

    // 3. All HRs & Agents/Partners
    const hrs = await UserModel.find({ role: { $in: ['hr', 'wfh_hr'] } }).sort({ createdAt: -1 }).lean();
    const hrById = Object.fromEntries(hrs.map(h => [h.id, h]));
    const allAgentsList = await UserModel.find({ role: 'agent' }).lean();
    const hrMap = Object.fromEntries([...hrs, ...allAgentsList].map(h => [(h.referralCode || '').toLowerCase(), h]));

    // 4. All Applications & Interviews & Jobs & Candidates
    const [allApps, allCandidates, allJobs, allItProcesses, companies, rawInterviews] = await Promise.all([
      ApplicationModel.find({}).sort({ appliedAt: -1 }).lean(),
      CandidateModel.find({}).lean(),
      JobModel.find({}).lean(),
      ItTrainingProcessModel.find({}).lean(),
      CompanyModel.find({}).lean(),
      InterviewModel.find({}).sort({ createdAt: -1 }).lean()
    ]);

    const applications = allApps.filter(a => a.status !== 'Payment Pending');

    // Calculate unique totalCandidates matching /api/reports/dashboard
    const candidateIdsWithValidApps = new Set(applications.map(a => String(a.candidateId)));
    const candidateIdsWithPendingApps = new Set(allApps.filter(a => a.status === 'Payment Pending').map(a => String(a.candidateId)));
    const activeCandidates = allCandidates.filter(c => {
      const hasValid = candidateIdsWithValidApps.has(String(c.id));
      const hasPending = candidateIdsWithPendingApps.has(String(c.id));
      if (hasPending && !hasValid) return false;
      return true;
    });
    const seenIdentifiers = new Set();
    let totalCandidates = 0;
    activeCandidates.forEach(c => {
      const email = c.email ? c.email.toLowerCase().trim() : null;
      const mobile = c.mobile ? c.mobile.trim() : null;
      const emailKey = email ? `email:${email}` : null;
      const mobileKey = mobile ? `mobile:${mobile}` : null;
      let isDuplicate = false;
      if (emailKey && seenIdentifiers.has(emailKey)) isDuplicate = true;
      if (mobileKey && seenIdentifiers.has(mobileKey)) isDuplicate = true;
      if (!isDuplicate) totalCandidates++;
      if (emailKey) seenIdentifiers.add(emailKey);
      if (mobileKey) seenIdentifiers.add(mobileKey);
    });

    const candMap = Object.fromEntries(allCandidates.map(c => [c.id, c]));
    const jobMap = Object.fromEntries(allJobs.map(j => [j.id, j]));
    (allItProcesses || []).forEach(p => {
      if (!jobMap[p.id]) jobMap[p.id] = formatItProcessAsJob(p);
    });
    const compMap = Object.fromEntries(companies.map(c => [c.id, c]));

    const populatedApps = applications.map(app => {
      const cand = candMap[app.candidateId] || {};
      const job = jobMap[app.jobId] || {};
      const comp = compMap[job.companyId] || {};
      const refUser = hrMap[String(app.referredBy || '').toLowerCase()];
      const isAgent = refUser?.role === 'agent';
      const partnerName = isAgent ? refUser.name : (app.partnerName || null);
      const parentHr = isAgent && refUser.parentHrId ? hrById[refUser.parentHrId] : null;
      const effectiveHr = isAgent ? (parentHr || refUser) : refUser;
      const refTl = effectiveHr && tlMap[effectiveHr.teamLeaderId];
      const refBm = (refTl && bmMap[refTl.branchManagerId]) || (effectiveHr && bmMap[effectiveHr.branchManagerId]);

      const hrDisplayName = effectiveHr ? effectiveHr.name : (app.hrName || app.referringHrName || (isAgent ? '' : app.referredBy) || 'Direct');
      const branchDisplayName = refBm ? (refBm.branch || refBm.location) : (refTl?.branch || effectiveHr?.branch || app.branch || 'General');

      return {
        ...app,
        candidateName: cand.name || app.candidateName || 'Applicant',
        candidateEmail: cand.email || app.candidateEmail || '',
        candidateMobile: cand.mobile || app.candidateMobile || '',
        candidateLocation: cand.location || '',
        jobTitle: job.title || app.jobTitle || 'Job Role',
        companyName: comp.name || job.companyName || 'Corporate Partner',
        partnerName: partnerName,
        isPartnerReferral: isAgent || Boolean(app.isPartnerReferral || app.partnerName),
        referringAgentCode: isAgent ? refUser.referralCode : null,
        hrName: hrDisplayName,
        hrCode: effectiveHr?.referralCode || app.referredBy || '',
        referringHrName: hrDisplayName,
        referringHrCode: effectiveHr?.referralCode || app.referredBy || '',
        tlName: refTl ? refTl.name : 'Unassigned',
        referringTlName: refTl ? refTl.name : '',
        referringTlId: effectiveHr ? effectiveHr.teamLeaderId : '',
        branchName: branchDisplayName,
        branch: branchDisplayName
      };
    });

    const appById = Object.fromEntries(populatedApps.map(a => [String(a.id), a]));
    const appByCandId = Object.fromEntries(populatedApps.map(a => [String(a.candidateId), a]));

    const populatedInterviews = (rawInterviews || []).map(int => {
      const app = (int.applicationId && appById[String(int.applicationId)]) || (int.candidateId && appByCandId[String(int.candidateId)]) || {};
      const cand = candMap[int.candidateId] || {};
      const job = jobMap[int.jobId || app.jobId] || {};
      const comp = compMap[job.companyId] || {};
      return {
        ...int,
        candidateName: int.candidateName || cand.name || app.candidateName || 'Candidate',
        candidateMobile: int.candidateMobile || cand.mobile || app.candidateMobile || '',
        candidateEmail: int.candidateEmail || cand.email || app.candidateEmail || '',
        jobTitle: int.jobTitle || job.title || app.jobTitle || 'Job Role',
        companyName: int.companyName || comp.name || app.companyName || 'Corporate Partner',
        hrName: app.hrName || 'Direct',
        hrCode: app.hrCode || '',
        tlName: app.tlName || 'Unassigned',
        branchName: app.branchName || 'General'
      };
    });

    // Populate HR counts
    const appCountByCode = {};
    const selCountByCode = {};
    applications.forEach(a => {
      const c = String(a.referredBy || '').toLowerCase();
      appCountByCode[c] = (appCountByCode[c] || 0) + 1;
      if (['Selected', 'Converted', 'Hired', 'Joined'].includes(a.status)) {
        selCountByCode[c] = (selCountByCode[c] || 0) + 1;
      }
    });

    const populatedHrs = hrs.map(h => {
      const { passwordHash, ...safe } = h;
      const code = (h.referralCode || '').toLowerCase();
      const myTl = tlMap[h.teamLeaderId];
      const myBm = bmMap[h.branchManagerId] || (myTl ? bmMap[myTl.branchManagerId] : null);
      return {
        ...safe,
        tlName: myTl ? myTl.name : (h.branchManagerId ? 'Direct Branch HR' : 'Unassigned'),
        teamLeaderName: myTl ? myTl.name : (h.branchManagerId ? 'Direct Branch HR' : 'Unassigned'),
        branchName: myBm ? myBm.branch : (h.branch || 'General'),
        applicationsCount: appCountByCode[code] || 0,
        selectedCount: selCountByCode[code] || 0,
        candidatesApplied: appCountByCode[code] || 0
      };
    });

    // Populate TL counts
    const hrCountByTl = {};
    hrs.forEach(h => {
      if (h.teamLeaderId) {
        hrCountByTl[h.teamLeaderId] = (hrCountByTl[h.teamLeaderId] || 0) + 1;
      }
    });

    const populatedTls = tls.map(t => {
      const { passwordHash, ...safe } = t;
      const myBm = bmMap[t.branchManagerId];
      return {
        ...safe,
        branchName: myBm ? myBm.branch : (t.branch || 'General'),
        assignedHrsCount: hrCountByTl[t.id] || 0
      };
    });

    // Branch Summaries
    const branchSummaries = bms.map(b => {
      const bTls = populatedTls.filter(t => t.branchManagerId === b.id || t.branchName.toLowerCase() === b.branch.toLowerCase());
      const bHrs = populatedHrs.filter(h => h.branchManagerId === b.id || h.branchName.toLowerCase() === b.branch.toLowerCase());
      const bApps = populatedApps.filter(a => a.branchName.toLowerCase() === b.branch.toLowerCase());
      return {
        branchId: b.id,
        branchName: b.branch,
        managerName: b.name,
        managerEmail: b.email,
        managerMobile: b.mobile,
        location: b.location || '',
        totalTls: bTls.length,
        totalHrs: bHrs.length,
        totalApplications: bApps.length,
        selectedCandidates: bApps.filter(a => ['Selected', 'Converted'].includes(a.status)).length,
        interviewCandidates: bApps.filter(a => String(a.status || '').toLowerCase().includes('interview')).length
      };
    });

    // Overall KPIs matching AdminDashboard exactly
    const DOC_SUB_STATUSES = [
      'document submission', 'document submitted', 'documents submitted', 'documents submission', 'document verification',
      'crm applied', 'crm not applied', 'l1 finished', 'l1 fininshed', 'l1 result waiting', 'l1 reject', 'l1 rejected',
      'l2 finished', 'l2 fininshed', 'l2 result waiting', 'l2 reject', 'l2 rejected', 'enrollment waiting', 'enrollement waiting'
    ];
    const docIds = new Set();
    applications.forEach(a => {
      const s = String(a.status || '').toLowerCase().trim();
      if (DOC_SUB_STATUSES.includes(s) || s.includes('document')) {
        docIds.add(a.id);
      }
    });
    populatedInterviews.forEach(int => {
      const s = String(int.status || '').toLowerCase().trim();
      if (DOC_SUB_STATUSES.includes(s) || s.includes('document')) {
        if (int.applicationId) docIds.add(int.applicationId);
      }
    });
    const documentSubmissionCount = docIds.size;

    const activeInterviews = populatedInterviews.filter(int => {
      const intStatus = String(int.status || '').toLowerCase().trim();
      if (['rejected', 'not interested', 'cancelled'].includes(intStatus)) return false;
      if (['selected', 'hired', 'converted'].includes(intStatus)) return false;
      if (DOC_SUB_STATUSES.includes(intStatus) || intStatus.includes('document')) return false;

      const app = allApps.find(a =>
        (int.applicationId && String(a.id) === String(int.applicationId)) ||
        (int.candidateId && String(a.candidateId) === String(int.candidateId))
      );
      if (app) {
        const appStatus = String(app.status || '').toLowerCase().trim();
        if (appStatus === 'payment pending' || appStatus === 'unpaid') return false;
        if (['rejected', 'not interested'].includes(appStatus)) return false;
        if (DOC_SUB_STATUSES.includes(appStatus) || appStatus.includes('document')) return false;
        if (['selected', 'converted', 'hired'].includes(appStatus)) return false;
      }
      return true;
    });

    const selectedCount = applications.filter(a => ['Selected', 'Converted'].includes(a.status)).length;
    const rejectedCount = applications.filter(a => ['Rejected', 'Not Interested'].includes(a.status)).length;
    const processingCount = applications.filter(a => {
      const s = String(a.status || '').toLowerCase();
      return !['selected', 'converted', 'rejected', 'not interested', 'interview scheduled'].includes(s) && !s.includes('interview') && !s.includes('document');
    }).length;
    const totalJobs = allJobs.length;
    const activeJobs = allJobs.filter(j => j.status === 'Active').length;

    res.json({
      hrManager: hrm,
      kpis: {
        totalBranches: bms.length,
        totalTls: tls.length,
        approvedTls: tls.filter(t => t.approvalStatus === 'approved').length,
        totalHrs: hrs.length,
        totalApplications: applications.length,
        totalCandidates,
        processingCandidates: processingCount,
        interviewCandidates: activeInterviews.length,
        documentSubmissionCount,
        selectedCandidates: selectedCount,
        rejectedCandidates: rejectedCount,
        totalJobs,
        activeJobs
      },
      branches: branchSummaries,
      teamLeaders: populatedTls,
      hrs: populatedHrs,
      applications: populatedApps,
      interviews: populatedInterviews
    });
  } catch (err) {
    console.error('Error fetching HR manager overview:', err);
    res.status(500).json({ error: 'Failed to fetch HR manager overview.' });
  }
});

// GET Weekly TL History (Past & Last Week Team Leaders across branches)
router.get('/tl-history', async (req, res) => {
  try {
    const [setting, hrs] = await Promise.all([
      GlobalSettingsModel.findOne({ type: 'WEEKLY_TL_HISTORY' }).lean(),
      UserModel.find({ role: { $in: ['hr', 'wfh_hr'] } }, { tlHistory: 1 }).lean()
    ]);

    const list = Array.isArray(setting?.data) ? [...setting.data] : [];
    const seen = new Set(list.map(x => `${x.weekRange}|${x.teamLeaderName}|${x.branch}`));

    (hrs || []).forEach(hr => {
      if (Array.isArray(hr.tlHistory)) {
        hr.tlHistory.forEach(item => {
          const normB = /(bengaluru|bangalore)/i.test(item.branch || '') ? 'Bengaluru' : 'Krishnagiri';
          const key = `${item.weekRange}|${item.teamLeaderName}|${normB}`;
          if (!seen.has(key)) {
            seen.add(key);
            list.push({ ...item, branch: normB });
          }
        });
      }
    });

    res.json(list);
  } catch (err) {
    console.error('Error fetching TL history:', err);
    res.status(500).json({ error: 'Failed to fetch TL history.' });
  }
});

// POST Add / Log Weekly TL History entry
router.post('/tl-history', async (req, res) => {
  try {
    const { teamLeaderName, teamLeaderId, branch, weekRange, photo, fromDate, toDate } = req.body;
    if (!teamLeaderName || !weekRange) {
      return res.status(400).json({ error: 'teamLeaderName and weekRange are required.' });
    }
    const normB = /(bengaluru|bangalore)/i.test(branch || '') ? 'Bengaluru' : 'Krishnagiri';
    const setting = await GlobalSettingsModel.findOne({ type: 'WEEKLY_TL_HISTORY' });
    const existing = Array.isArray(setting?.data) ? [...setting.data] : [];
    const newEntry = {
      id: `tlh_${Date.now()}`,
      teamLeaderId: teamLeaderId || '',
      teamLeaderName: teamLeaderName.trim(),
      branch: normB,
      photo: photo || '',
      weekRange: weekRange.trim(),
      fromDate: fromDate || new Date().toISOString(),
      toDate: toDate || new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    existing.unshift(newEntry);
    await GlobalSettingsModel.findOneAndUpdate(
      { type: 'WEEKLY_TL_HISTORY' },
      { data: existing },
      { upsert: true, new: true }
    );
    res.json({ message: 'TL history entry added.', entry: newEntry, history: existing });
  } catch (err) {
    console.error('Error adding TL history:', err);
    res.status(500).json({ error: 'Failed to add TL history.' });
  }
});

// POST Register / Update FCM Push Token (Admin & HR mobile app)
router.post('/fcm-token', async (req, res) => {
  try {
    const { token, role, userId } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'FCM token is required.' });
    }
    const { saveAdminFcmToken, saveHrFcmToken } = require('../services/fcmService');
    if (role === 'admin') {
      await saveAdminFcmToken(token);
      console.log('[FCM] Registered admin token:', String(token).slice(0, 18) + '...');
    } else if (['hr', 'wfh_hr', 'agent'].includes(role) && userId) {
      await saveHrFcmToken(userId, token);
      console.log('[FCM] Registered HR token for', userId, ':', String(token).slice(0, 18) + '...');
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Error saving FCM token:', err);
    res.status(500).json({ error: 'Failed to save FCM token.' });
  }
});

// GET Admin Notification Feed (Web + Mobile Notification Bell)
router.get('/admin-notifications', async (req, res) => {
  try {
    const { getAdminNotificationsLog } = require('../services/fcmService');
    const result = await getAdminNotificationsLog();
    res.json(result);
  } catch (err) {
    console.error('Error fetching admin notifications:', err);
    res.status(500).json({ error: 'Failed to fetch admin notifications.' });
  }
});

// POST Mark Admin Notification(s) as Read
router.post('/admin-notifications/read', async (req, res) => {
  try {
    const { id } = req.body || {};
    const { markAdminNotificationsRead } = require('../services/fcmService');
    const result = await markAdminNotificationsRead(id || null);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Error marking admin notifications read:', err);
    res.status(500).json({ error: 'Failed to mark notifications read.' });
  }
});

function getLastWeekKeyAndLabel() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  const day = ist.getUTCDay();
  const diffToCurrMon = day === 0 ? -6 : 1 - day;
  const lastMon = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + diffToCurrMon - 7));
  const lastSat = new Date(Date.UTC(lastMon.getUTCFullYear(), lastMon.getUTCMonth(), lastMon.getUTCDate() + 5));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = (d) => `${String(d.getUTCDate()).padStart(2, '0')} ${months[d.getUTCMonth()]}`;
  const shortLabel = `${fmt(lastMon)} - ${fmt(lastSat)}`;
  const key = lastMon.toISOString().slice(0, 10);
  return { weekKey: key, weekLabel: shortLabel, fullWeekLabel: `${shortLabel} ${lastSat.getUTCFullYear()}` };
}

// GET Admin-chosen Last Week Top Performers (1 per branch) + History
router.get('/top-performers', async (req, res) => {
  try {
    const fallbackWeek = getLastWeekKeyAndLabel();
    const record = await GlobalSettingsModel.findOne({ type: 'LAST_WEEK_TOP_PERFORMERS' }).lean();
    const saved = record?.data && typeof record.data === 'object' ? record.data : {};
    const rawWinners = Array.isArray(saved.winners) ? saved.winners : [];
    const hrIds = rawWinners.map((w) => w.hrId).filter(Boolean);
    const hrDocs = hrIds.length > 0
      ? await UserModel.find({ id: { $in: hrIds } }).select('id name profilePhoto branch role processType referralCode').lean()
      : [];
    const hrMap = new Map(hrDocs.map((h) => [String(h.id), h]));

    const winners = rawWinners.map((w) => {
      const live = w.hrId ? hrMap.get(String(w.hrId)) : null;
      return {
        ...w,
        name: live?.name || w.name || 'Top Performer',
        profilePhoto: live?.profilePhoto || w.profilePhoto || '',
        referralCode: live?.referralCode || w.referralCode || '',
        processType: live?.processType || w.processType || 'regular',
      };
    });

    res.json({
      weekKey: saved.weekKey || fallbackWeek.weekKey,
      weekLabel: saved.weekLabel || fallbackWeek.weekLabel,
      fullWeekLabel: saved.fullWeekLabel || fallbackWeek.fullWeekLabel,
      winners,
      history: Array.isArray(saved.history) ? saved.history : [],
      updatedAt: saved.updatedAt || '',
    });
  } catch (err) {
    console.error('Error fetching top performers:', err);
    res.status(500).json({ error: 'Failed to fetch top performers.' });
  }
});

// PUT Save Admin-chosen Last Week Top Performers (supports multiple HRs per branch)
router.put('/top-performers', async (req, res) => {
  try {
    const fallbackWeek = getLastWeekKeyAndLabel();
    const { weekKey, weekLabel, fullWeekLabel, winners = [] } = req.body || {};
    const finalWeekKey = String(weekKey || fallbackWeek.weekKey).trim();
    const finalWeekLabel = String(weekLabel || fallbackWeek.weekLabel).trim();
    const finalFullWeekLabel = String(fullWeekLabel || fallbackWeek.fullWeekLabel).trim();

    const cleanInput = Array.isArray(winners) ? winners.filter((w) => w && w.branch && (w.hrId || w.name)) : [];
    const hrIds = cleanInput.map((w) => w.hrId).filter(Boolean);
    const hrDocs = hrIds.length > 0
      ? await UserModel.find({ id: { $in: hrIds } }).select('id name profilePhoto branch role processType referralCode').lean()
      : [];
    const hrMap = new Map(hrDocs.map((h) => [String(h.id), h]));

    // Allow multiple winners per branch while preventing duplicate entries of the same HR in the same branch
    const seenKeys = new Set();
    const enrichedWinners = [];
    cleanInput.forEach((w) => {
      const bKey = String(w.branch || '').trim();
      const bLower = bKey.toLowerCase();
      if (!bKey) return;
      const live = w.hrId ? hrMap.get(String(w.hrId)) : null;
      const resolvedId = live?.id || String(w.hrId || '');
      const resolvedName = live?.name || String(w.name || '').trim();
      const dedupeKey = `${bLower}::${(resolvedId || resolvedName).toLowerCase()}`;
      if (seenKeys.has(dedupeKey)) return;
      seenKeys.add(dedupeKey);
      enrichedWinners.push({
        branch: bKey,
        hrId: resolvedId,
        name: resolvedName,
        referralCode: live?.referralCode || String(w.referralCode || ''),
        profilePhoto: live?.profilePhoto || String(w.profilePhoto || ''),
        processType: live?.processType || w.processType || 'regular',
        badgeTitle: String(w.badgeTitle || '🌟 Top Performer').trim() || '🌟 Top Performer',
      });
    });

    const nowIso = new Date().toISOString();
    const existing = await GlobalSettingsModel.findOne({ type: 'LAST_WEEK_TOP_PERFORMERS' }).lean();
    const prevHistory = Array.isArray(existing?.data?.history) ? existing.data.history : [];
    const filteredHistory = prevHistory.filter((h) => String(h.weekKey) !== finalWeekKey);
    const nextHistory = enrichedWinners.length > 0
      ? [{ weekKey: finalWeekKey, weekLabel: finalWeekLabel, fullWeekLabel: finalFullWeekLabel, winners: enrichedWinners, savedAt: nowIso }, ...filteredHistory].slice(0, 20)
      : prevHistory;

    const payload = {
      weekKey: finalWeekKey,
      weekLabel: finalWeekLabel,
      fullWeekLabel: finalFullWeekLabel,
      winners: enrichedWinners,
      history: nextHistory,
      updatedAt: nowIso,
    };

    await GlobalSettingsModel.findOneAndUpdate(
      { type: 'LAST_WEEK_TOP_PERFORMERS' },
      { $set: { data: payload } },
      { upsert: true }
    );

    res.json({ success: true, ...payload });
  } catch (err) {
    console.error('Error saving top performers:', err);
    res.status(500).json({ error: 'Failed to save top performers.' });
  }
});

// ==========================================
// UNIFIED EMPLOYEES DIRECTORY (ALL ROLES)
// ==========================================
const EMPLOYEE_ROLES = [
  'hr',
  'wfh_hr',
  'it_team',
  'branch_manager',
  'team_leader',
  'hr_manager',
  'branch_operation_manager',
  'branch_admin',
  'security',
];

const ROLE_CODE_PREFIX = {
  hr: 'HR',
  wfh_hr: 'HR',
  it_team: 'IT',
  branch_manager: 'BM',
  team_leader: 'TL',
  hr_manager: 'HM',
  branch_operation_manager: 'BOM',
  branch_admin: 'BA',
  security: 'SEC',
};

const ROLE_DEFAULT_DESIGNATION = {
  hr: 'HR Executive',
  wfh_hr: 'WFH HR Executive',
  it_team: 'Software Developer',
  branch_manager: 'Branch Manager',
  team_leader: 'Team Leader',
  hr_manager: 'HR Manager',
  branch_operation_manager: 'Branch Operation Manager',
  branch_admin: 'Branch Admin',
  security: 'Security Officer',
};

const normalizeEmployeeBranch = (raw = '', role = '') => {
  const s = String(raw || '').trim();
  const low = s.toLowerCase();
  if (!s) {
    return role === 'wfh_hr' ? 'Work From Home' : 'Krishnagiri';
  }
  if (low === 'bangalore' || low === 'bangaluru' || low.includes('bengaluru')) return 'Bengaluru';
  if (low.includes('krishnagiri') || low === 'head office' || low === 'main') return 'Krishnagiri';
  if (low.includes('tirupattur') || low.includes('tirupathur')) return 'Tirupattur';
  if (low.includes('work from home') || low === 'wfh') return 'Work From Home';
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const buildEmployeeIdFilter = (rawId) => {
  const clean = String(rawId || '').trim();
  const conds = [{ id: clean }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    conds.push({ _id: new mongoose.Types.ObjectId(clean) });
  }
  return { $or: conds };
};

const invalidateAllUserCaches = () => {
  try {
    if (typeof invalidateDBCache === 'function') invalidateDBCache();
  } catch (_) { }
  try {
    const appsRouter = require('./applications');
    if (typeof appsRouter.invalidateAppsCache === 'function') appsRouter.invalidateAppsCache();
  } catch (_) { }
};

// GET /api/users/employees?branch=all&role=all
router.get('/employees', async (req, res) => {
  try {
    const { branch, role } = req.query;
    const rawUsers = await UserModel.find({ role: { $in: EMPLOYEE_ROLES } })
      .sort({ createdAt: -1 })
      .lean();

    const validEmployees = rawUsers
      .filter((u) => u && u.name !== '__FOLLOW_UP_HR_MARKER__' && !String(u.email || '').startsWith('fu_'))
      .map(({ passwordHash, ...safe }) => ({
        ...safe,
        canAccessAttendance: Boolean(safe.canAccessAttendance),
        branch: normalizeEmployeeBranch(safe.branch, safe.role),
        designation: safe.designation || ROLE_DEFAULT_DESIGNATION[safe.role] || safe.role,
      }));

    const byBranch = {};
    const byRole = {};
    validEmployees.forEach((emp) => {
      const b = emp.branch || 'Krishnagiri';
      byBranch[b] = (byBranch[b] || 0) + 1;
      byRole[emp.role] = (byRole[emp.role] || 0) + 1;
    });

    let filtered = validEmployees;
    if (branch && String(branch).toLowerCase() !== 'all') {
      const targetBranch = normalizeEmployeeBranch(branch).toLowerCase();
      filtered = filtered.filter((e) => String(e.branch || '').toLowerCase() === targetBranch);
    }
    if (role && String(role).toLowerCase() !== 'all') {
      const targetRole = String(role).toLowerCase().trim();
      filtered = filtered.filter((e) => String(e.role || '').toLowerCase() === targetRole);
    }

    res.json({
      employees: filtered,
      summary: {
        total: validEmployees.length,
        byBranch,
        byRole,
      },
    });
  } catch (err) {
    console.error('Error fetching employees directory:', err);
    res.status(500).json({ error: 'Failed to fetch employees directory.' });
  }
});

// POST /api/users/employees
router.post('/employees', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      mobile,
      branch,
      role,
      designation,
      baseSalary,
      hrPayType,
      processType,
      monthlyWorkingDays,
      teamLeaderId,
      branchManagerId,
      approvalStatus,
      canAccessAttendance,
    } = req.body || {};

    const targetRole = String(role || 'hr').toLowerCase().trim();
    if (!EMPLOYEE_ROLES.includes(targetRole)) {
      return res.status(400).json({ error: `Invalid employee role "${role}".` });
    }
    if (!name || !String(name).trim() || !email || !String(email).trim() || !password || !String(password).trim()) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await UserModel.findOne({ email: cleanEmail }).lean();
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const prefix = ROLE_CODE_PREFIX[targetRole] || 'EMP';
    const userId = `usr_${prefix.toLowerCase()}_${Date.now()}`;
    const employeeCode = `${prefix}-${Math.floor(10000 + Math.random() * 90000)}`;
    const resolvedBranch = normalizeEmployeeBranch(branch, targetRole);
    const resolvedPayType = ['hr', 'wfh_hr'].includes(targetRole)
      ? normalizeHrPayType(hrPayType)
      : 'salary';

    const newEmployee = await UserModel.create({
      id: userId,
      name: String(name).trim(),
      email: cleanEmail,
      mobile: mobile ? String(mobile).trim() : '',
      passwordHash: 'dummy_hash_' + String(password).trim(),
      role: targetRole,
      branch: resolvedBranch,
      designation: String(designation || ROLE_DEFAULT_DESIGNATION[targetRole] || targetRole).trim(),
      referralCode: employeeCode,
      baseSalary: Math.max(0, Number(baseSalary) || 0),
      monthlyWorkingDays: Math.max(1, Number(monthlyWorkingDays) || 26),
      hrPayType: resolvedPayType,
      salaryModeChangedAt: resolvedPayType === 'salary' ? new Date().toISOString() : null,
      processType: processType === 'training' ? 'training' : 'regular',
      teamLeaderId: teamLeaderId || null,
      branchManagerId: branchManagerId || null,
      approvalStatus: approvalStatus || 'approved',
      canAccessAttendance: Boolean(canAccessAttendance || false),
      createdAt: new Date().toISOString(),
    });

    invalidateAllUserCaches();
    const { passwordHash, ...safe } = newEmployee.toObject();
    res.status(201).json(safe);
  } catch (err) {
    console.error('Error creating employee:', err);
    res.status(500).json({ error: 'Failed to create employee.' });
  }
});

// PUT /api/users/employees/:id
router.put('/employees/:id', async (req, res) => {
  try {
    const emp = await UserModel.findOne({
      role: { $in: EMPLOYEE_ROLES },
      ...buildEmployeeIdFilter(req.params.id),
    });
    if (!emp) {
      return res.status(404).json({ error: 'Employee not found.' });
    }

    const {
      name,
      email,
      password,
      mobile,
      branch,
      role,
      designation,
      baseSalary,
      hrPayType,
      processType,
      monthlyWorkingDays,
      teamLeaderId,
      branchManagerId,
      approvalStatus,
      canAccessAttendance,
    } = req.body || {};

    if (email && String(email).toLowerCase().trim() !== String(emp.email || '').toLowerCase()) {
      const cleanEmail = String(email).toLowerCase().trim();
      const clash = await UserModel.findOne({ email: cleanEmail, _id: { $ne: emp._id } }).lean();
      if (clash) {
        return res.status(400).json({ error: 'Another account with this email already exists.' });
      }
      emp.email = cleanEmail;
    }

    if (role !== undefined) {
      const targetRole = String(role).toLowerCase().trim();
      if (!EMPLOYEE_ROLES.includes(targetRole)) {
        return res.status(400).json({ error: `Invalid employee role "${role}".` });
      }
      emp.role = targetRole;
    }
    if (name !== undefined && String(name).trim()) emp.name = String(name).trim();
    if (mobile !== undefined) emp.mobile = String(mobile).trim();
    if (branch !== undefined) emp.branch = normalizeEmployeeBranch(branch, emp.role);
    if (designation !== undefined) {
      emp.designation = String(designation || ROLE_DEFAULT_DESIGNATION[emp.role] || emp.role).trim();
    }
    if (baseSalary !== undefined && baseSalary !== '') {
      emp.baseSalary = Math.max(0, Number(baseSalary) || 0);
    }
    if (monthlyWorkingDays !== undefined && monthlyWorkingDays !== '') {
      emp.monthlyWorkingDays = Math.max(1, Number(monthlyWorkingDays) || 26);
    }
    if (hrPayType !== undefined) {
      const nextPay = normalizeHrPayType(hrPayType);
      if (nextPay === 'salary' && emp.hrPayType !== 'salary' && !emp.salaryModeChangedAt) {
        emp.salaryModeChangedAt = new Date().toISOString();
      }
      emp.hrPayType = nextPay;
    }
    if (processType !== undefined) emp.processType = processType === 'training' ? 'training' : 'regular';
    if (teamLeaderId !== undefined) emp.teamLeaderId = teamLeaderId || null;
    if (branchManagerId !== undefined) emp.branchManagerId = branchManagerId || null;
    if (approvalStatus !== undefined) emp.approvalStatus = approvalStatus;
    if (canAccessAttendance !== undefined) emp.canAccessAttendance = Boolean(canAccessAttendance);
    if (password && String(password).trim()) {
      emp.passwordHash = 'dummy_hash_' + String(password).trim();
    }

    await emp.save();
    invalidateAllUserCaches();
    const { passwordHash, ...safe } = emp.toObject();
    res.json(safe);
  } catch (err) {
    console.error('Error updating employee:', err);
    res.status(500).json({ error: 'Failed to update employee.' });
  }
});

// DELETE /api/users/employees/:id
router.delete('/employees/:id', async (req, res) => {
  try {
    const deleted = await UserModel.findOneAndDelete({
      role: { $in: EMPLOYEE_ROLES },
      ...buildEmployeeIdFilter(req.params.id),
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Employee not found.' });
    }
    invalidateAllUserCaches();
    res.json({ success: true, id: deleted.id });
  } catch (err) {
    console.error('Error deleting employee:', err);
    res.status(500).json({ error: 'Failed to delete employee.' });
  }
});

module.exports = router;


