const express = require('express');
const router = express.Router();
const { UserModel, CandidateModel } = require('../db');

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role = 'candidate', mobile, location, qualification, experience, skills } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return res.status(400).json({ error: 'Account with this email already exists.' });
    }

    const userId = 'usr_' + Date.now();
    const newUser = {
      id: userId,
      name,
      email: email.toLowerCase(),
      passwordHash: 'dummy_hash_' + password,
      role: role === 'admin' ? 'admin' : 'candidate',
      mobile: mobile || '',
      location: location || '',
      qualification: qualification || '',
      experience: experience || '',
      skills: Array.isArray(skills) ? skills : (skills ? skills.split(',').map(s => s.trim()) : []),
      createdAt: new Date().toISOString()
    };

    const savedUser = await UserModel.create(newUser);

    // If candidate, also create candidate profile entry in MongoDB Atlas
    if (newUser.role === 'candidate') {
      const candId = 'cand_' + Date.now();
      await CandidateModel.create({
        id: candId,
        userId: newUser.id,
        name: newUser.name,
        email: newUser.email,
        mobile: newUser.mobile,
        location: newUser.location,
        qualification: newUser.qualification,
        experience: newUser.experience,
        skills: newUser.skills,
        resumeUrl: '',
        createdAt: new Date().toISOString()
      });
    }

    res.status(201).json({
      message: 'Registration successful',
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        mobile: newUser.mobile,
        location: newUser.location,
        qualification: newUser.qualification,
        experience: newUser.experience,
        skills: newUser.skills
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register user in MongoDB Atlas.' });
  }
});

const buildAuthUserPayload = (user, candProfile) => ({
  id: user.id,
  candidateId: candProfile ? candProfile.id : null,
  name: user.name,
  email: user.email,
  role: user.role,
  mobile: user.mobile || (candProfile ? candProfile.mobile : ''),
  location: user.location || (candProfile ? candProfile.location : ''),
  qualification: user.qualification || (candProfile ? candProfile.qualification : ''),
  experience: user.experience || (candProfile ? candProfile.experience : ''),
  skills: user.skills || (candProfile ? candProfile.skills : []),
  resumeUrl: candProfile ? candProfile.resumeUrl : '',
  referralCode: user.referralCode || '',
  parentHrId: user.parentHrId || null,
  branch: user.branch || '',
  branchManagerId: user.branchManagerId || null,
  teamLeaderId: user.teamLeaderId || null,
  tlAssignedAt: user.tlAssignedAt || null,
  tlHistory: Array.isArray(user.tlHistory) ? user.tlHistory : [],
  canAccessManipalPayout: Boolean(user.canAccessManipalPayout || false),
  canAccessQrCode: Boolean(user.canAccessQrCode || false),
  canAccessEnquiryLink: Boolean(user.canAccessEnquiryLink || false),
  canAccessAttendance: Boolean(user.canAccessAttendance || false),
  allowedBanks: Array.isArray(user.allowedBanks) ? user.allowedBanks : [],
  allowedJobs: Array.isArray(user.allowedJobs) ? user.allowedJobs : [],
  isFollowUpHr: Boolean(user.isFollowUpHr || false),
  followUpAssignedSources: Array.isArray(user.followUpAssignedSources) ? user.followUpAssignedSources : [],
  designation: user.designation || '',
  baseSalary: Number(user.baseSalary) || 0,
  hrPayType: user.hrPayType === 'salary' ? 'salary' : 'training',
  salaryModeChangedAt: user.salaryModeChangedAt || null,
  approvalStatus: user.approvalStatus || 'approved'
});

// GET /api/auth/me/:id (Sync logged-in staff/user profile on refresh without re-login)
router.get('/me/:id', async (req, res) => {
  try {
    const rawId = String(req.params.id || '').trim();
    if (!rawId) return res.status(400).json({ error: 'User ID is required.' });
    if (rawId === 'admin_fixed') {
      return res.json({
        user: {
          id: 'admin_fixed',
          candidateId: null,
          name: 'Super Admin',
          email: 'admin@forgeindiaconnect.in',
          role: 'admin',
          mobile: '6369406416',
          referralCode: 'ADMIN'
        }
      });
    }
    const mongoose = require('mongoose');
    const query = {
      $or: [
        { id: rawId },
        ...(mongoose.Types.ObjectId.isValid(rawId) ? [{ _id: new mongoose.Types.ObjectId(rawId) }] : [])
      ]
    };
    const user = await UserModel.findOne(query).lean();
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const candProfile = await CandidateModel.findOne({
      $or: [{ userId: user.id }, { email: user.email }]
    }).lean();
    res.json({ user: buildAuthUserPayload(user, candProfile) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load user profile.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, mobile, identifier, password } = req.body;
    const loginInput = String(identifier || email || mobile || '').trim();

    if (!loginInput || !password) {
      return res.status(400).json({ error: 'Email or Mobile number and password are required.' });
    }

    // Fixed Admin Credentials
    const cleanedDigits = loginInput.replace(/[^0-9]/g, '');
    const isAdminMobile = cleanedDigits === '6369406416';
    const isAdminEmail = (loginInput.toLowerCase() === 'admin@forgeindiaconnect.in' || loginInput.toLowerCase() === 'admin');

    if (
      (isAdminEmail || isAdminMobile) &&
      (password === '6369406416' || password === 'Admin@123')
    ) {
      return res.json({
        message: 'Login successful',
        user: {
          id: 'admin_fixed',
          candidateId: null,
          name: 'Super Admin',
          email: 'admin@forgeindiaconnect.in',
          role: 'admin',
          mobile: '6369406416',
          location: '',
          qualification: '',
          experience: '',
          skills: [],
          resumeUrl: '',
          referralCode: 'ADMIN'
        }
      });
    }

    const searchConditions = [
      { email: loginInput.toLowerCase() },
      { mobile: loginInput }
    ];

    if (cleanedDigits.length >= 10) {
      const last10 = cleanedDigits.slice(-10);
      searchConditions.push({ mobile: { $regex: last10 + '$' } });
    }

    const user = await UserModel.findOne({
      $or: searchConditions
    }).lean();

    // Check if user exists and password matches
    if (!user || user.passwordHash !== 'dummy_hash_' + password) {
      return res.status(401).json({ error: 'Invalid email, mobile number or password.' });
    }

    // If Team Leader, verify Admin approval
    if (user.role === 'team_leader') {
      if (user.approvalStatus === 'pending') {
        return res.status(403).json({ error: 'Your Team Leader account is pending Admin approval. Please contact administrator.' });
      }
      if (user.approvalStatus === 'rejected') {
        return res.status(403).json({ error: 'Your Team Leader account has been rejected by Admin.' });
      }
      if (user.approvalStatus === 'deactivated' || user.isActive === false) {
        return res.status(403).json({ error: 'Your Team Leader account has been deactivated by Admin.' });
      }
    }

    const candProfile = await CandidateModel.findOne({
      $or: [{ userId: user.id }, { email: user.email }]
    }).lean();

    res.json({
      message: 'Login successful',
      user: buildAuthUserPayload(user, candProfile)
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to authenticate user.' });
  }
});

module.exports = router;

