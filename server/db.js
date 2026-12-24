const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://JobPortal:vmjpDTY7R3TPSmPA@cluster0.wkptyao.mongodb.net/recruitment_db?retryWrites=true&w=majority&appName=Cluster0';

let isMongoConnected = false;

// Define Mongoose Schemas & Models
const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  email: String,
  passwordHash: String,
  role: String,
  mobile: String,
  location: String,
  qualification: String,
  experience: String,
  skills: [String],
  resumeUrl: String,
  profilePhoto: String,
  referralCode: { type: String, unique: true, sparse: true },
  linkClicks: { type: Number, default: 0 },
  incentives: { type: Number, default: 0 },
  parentHrId: String, // for role 'agent' — the HR who owns this agent's network
  parentAgentId: String, // for role 'agent' — the immediate Partner who referred them (for MLM)
  branch: String, // Branch name / location
  processType: { type: String, default: 'regular' }, // 'regular' | 'training'
  branchManagerId: String, // for TL: which Branch Manager added them
  teamLeaderId: String, // for HR: which Team Leader they are assigned to
  tlAssignedAt: String, // when the current TL was assigned
  tlHistory: [mongoose.Schema.Types.Mixed], // past weekly TL history [{ teamLeaderId, teamLeaderName, branch, fromDate, toDate, weekRange }]
  tlStreakWeeks: { type: Number, default: 1 },
  tlStreakUpdatedAt: String,
  showTlBadge: { type: Boolean, default: true },
  showTopPerformerBadge: { type: Boolean, default: false },
  approvalStatus: { type: String, default: 'approved' }, // 'pending' | 'approved' | 'rejected'
  approvedBy: String,
  approvedAt: String,
  bankAccountNumber: String,
  bankIfscCode: String,
  upiId: String,
  walletBalance: { type: Number, default: 0 },
  totalEarned: { type: Number, default: 0 },
  totalWithdrawn: { type: Number, default: 0 },
  canAccessManipalPayout: { type: Boolean, default: false },
  canAccessQrCode: { type: Boolean, default: false },
  canAccessEnquiryLink: { type: Boolean, default: false },
  canAccessAttendance: { type: Boolean, default: false },
  allowedBanks: [String],
  allowedJobs: [String],
  baseSalary: { type: Number, default: 0 },
  hrPayType: { type: String, default: 'training' }, // 'training' | 'salary'
  salaryModeChangedAt: { type: String, default: null },
  monthlyWorkingDays: { type: Number, default: 26 },
  designation: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

const categorySchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  description: String,
  icon: String,
  status: { type: String, default: 'Active' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
});

const companySchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  categoryId: String,
  name: String,
  logo: String,
  description: String,
  website: String,
  galleryPhotos: [{
    url: String,
    caption: String
  }],
  status: { type: String, default: 'Active' },
  displayOrder: { type: Number, default: 99 },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
}, { strict: false });

const jobSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  companyId: String,
  categoryId: String,
  title: String,
  programName: String,
  jobType: String,
  location: String,
  experience: String,
  qualification: String,
  salary: String,
  trainingPeriod: String,
  trainingFee: String,
  feeRefundType: String,
  feeRefundDetails: String,
  trainingTitle: String,
  trainingSubtext: String,
  stipendTitle: String,
  stipendSubtext: String,
  salarySubtext: String,
  locationSubtext: String,
  bondPeriod: String,
  originalsRequired: String,
  interviewCrackFee: String,
  ficTrainingOfferEnabled: { type: Boolean, default: false },
  ficTrainingOfferFee: { type: String, default: '' },
  ficTrainingOfferLabel: { type: String, default: '' },
  ficTrainingOfferEndDate: { type: String, default: '' },
  interviewFeeStage: String,
  interviewFeeDetails: String,
  ficTrainingPeriod: String,
  trainingDetails: mongoose.Schema.Types.Mixed,
  trainingPhases: [{
    duration: String,
    mode: String,
    stipend: String
  }],
  openings: Number,
  adminProcessTag: { type: String, default: '' }, // Admin-only internal tag: '' | 'Manipal' | 'Cracket'
  hrIncentiveAmount: { type: Number, default: 0 },
  hrIncentiveFree: { type: Number, default: 0 },
  hrIncentivePaid: { type: Number, default: 0 },
  incentiveUpdatedAt: String,
  description: String,
  responsibilities: [String],
  requirements: [String],
  skills: [String],
  interviewSteps: [{
    stepNumber: Number,
    title: String,
    description: String
  }],
  documentsRequired: [String],
  lastDate: String,
  status: { type: String, default: 'Active' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
}, { strict: false });

const candidateSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: String,
  name: String,
  email: String,
  mobile: String,
  location: String,
  qualification: String,
  experience: String,
  skills: [String],
  resumeUrl: String,
  createdAt: { type: String, default: () => new Date().toISOString() }
});

const applicationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  applicationNumber: String,
  candidateId: String,
  jobId: String,
  companyId: String,
  categoryId: String,
  candidateDetails: mongoose.Schema.Types.Mixed,
  resumeUrl: String,
  coverNotes: String,
  status: String,
  referredBy: String,
  paymentId: String,
  paymentAmount: Number,
  appliedAt: { type: String, default: () => new Date().toISOString() },
  adminNotes: String,
  adminProcessTag: { type: String, default: '' }, // Admin-only candidate-level override: '' | 'Manipal' | 'Cracket'
  incentiveAmount: { type: Number, default: 0 },
  agentIncentiveAmount: { type: Number, default: 0 },
  incentiveStatus: { type: String, default: 'Pending' },
  incentiveUpdatedAt: String,
  incentiveLocked: { type: Boolean, default: false },
  incentiveLockedAt: String,
  manipalPayoutStatus: { type: String, default: 'Pending' },
  manipalPayoutAmount: { type: Number, default: 0 },
  manipalPayoutDate: String,
  manipalPayoutNotes: String,
  manipalPayoutUpdatedAt: String,
  offerLetterUrl: String,
  offerLetterUploadedAt: String,
  offerLetterUploadedBy: String,
  offerLetterUploaderName: String,
  offerJoiningDate: String,
  offeredCtc: String,
  offerNotes: String,
  // Follow-up Central fields
  followUpAssignedTo: { type: String, default: null, index: true },
  followUpAssignedName: { type: String, default: null },
  followUpAssignedAt: { type: String, default: null },
  followUpStatus: { type: String, default: 'Unclaimed', index: true },
  followUpNotes: { type: [mongoose.Schema.Types.Mixed], default: [] },
  followUpLastUpdated: { type: String, default: null },
  nextFollowUpDate: { type: String, default: null },
  selectedAt: String,
  closedAt: String,
  statusUpdatedAt: String,
  updatedAt: String
}, { strict: false });

const interviewSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  applicationId: String,
  candidateId: String,
  jobId: String,
  companyId: String,
  round: String,
  date: String,
  time: String,
  mode: String,
  location: String,
  meetingLink: String,
  interviewer: String,
  status: { type: String, default: 'Scheduled' },
  notes: String,
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
});

const itTrainingProcessSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  processName: { type: String, required: true }, // e.g. "PROCESS 1", "PROCESS 2"
  itCategory: { type: String, default: 'Placement' }, // e.g., "Placement", "Course", "Internship"
  programTitle: { type: String, default: 'FIC IT Training & Placement Programme' },
  role: { type: String, default: 'Software Engineer Trainee' },
  salary: { type: String, default: '3.5 - 5.0 LPA' },
  location: { type: String, default: 'PAN INDIA / Chennai / Bangalore' },
  hrIncentiveAmount: { type: Number, default: 0 },
  trainingPeriod: { type: String, default: '6 Months' },
  trainingSubtext: { type: String, default: '3 Months Classroom Training | 3 Months Project Training' },
  stipend: { type: String, default: '12,000' },
  stipendSubtext: { type: String, default: 'Stipend ₹12,000 per month during training' },
  trainingFee: { type: String, default: '1.6 LPA' },
  feeSubtext: { type: String, default: 'Training Program Cost' },
  bondPeriod: { type: String, default: '1 Year Bond' },
  originalsRequired: { type: String, default: 'Originals Need to Submit' },
  trainingPhases: [{
    title: String,
    duration: String,
    mode: String,
    stipend: String
  }],
  selectionSteps: [{
    stepNumber: Number,
    title: String,
    description: String
  }],
  order: { type: Number, default: 1 },
  status: { type: String, default: 'Active' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
}, { strict: false });

// Database indexes for high performance queries
userSchema.index({ role: 1 });
userSchema.index({ parentHrId: 1 });
userSchema.index({ parentAgentId: 1 });
userSchema.index({ teamLeaderId: 1 });
userSchema.index({ branchManagerId: 1 });
userSchema.index({ email: 1 });
userSchema.index({ mobile: 1 });

jobSchema.index({ status: 1 });
jobSchema.index({ categoryId: 1 });
jobSchema.index({ companyId: 1 });
jobSchema.index({ createdAt: -1 });

candidateSchema.index({ email: 1 });
candidateSchema.index({ mobile: 1 });
candidateSchema.index({ createdAt: -1 });

applicationSchema.index({ candidateId: 1 });
applicationSchema.index({ jobId: 1 });
applicationSchema.index({ status: 1 });
applicationSchema.index({ referredBy: 1 });
applicationSchema.index({ appliedAt: -1 });
applicationSchema.index({ createdAt: -1 });
applicationSchema.index({ manipalPayoutStatus: 1 });
applicationSchema.index({ candidateId: 1, jobId: 1 });

interviewSchema.index({ applicationId: 1 });
interviewSchema.index({ candidateId: 1 });
interviewSchema.index({ status: 1 });
interviewSchema.index({ date: -1 });

const UserModel = mongoose.model('User', userSchema);
const CategoryModel = mongoose.model('Category', categorySchema);
const CompanyModel = mongoose.model('Company', companySchema);
const JobModel = mongoose.model('Job', jobSchema);
const CandidateModel = mongoose.model('Candidate', candidateSchema);
const ApplicationModel = mongoose.model('Application', applicationSchema);
const ItTrainingProcessModel = mongoose.model('ItTrainingProcess', itTrainingProcessSchema);
const InterviewModel = mongoose.model('Interview', interviewSchema);

const withdrawalRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  userName: String,
  userRole: String,
  userEmail: String,
  userMobile: String,
  amount: { type: Number, required: true },
  status: { type: String, default: 'Pending' }, // Pending, Paid, Rejected
  payoutMethod: { type: String, default: 'upi' }, // 'upi' | 'bank'
  upiId: String,
  bankDetails: {
    accountHolder: String,
    accountNumber: String,
    ifscCode: String,
    bankName: String
  },
  adminNotes: String,
  transactionRef: String,
  processedBy: String,
  requestedAt: { type: String, default: () => new Date().toISOString() },
  processedAt: String
}, { timestamps: true });
const WithdrawalRequestModel = mongoose.model('WithdrawalRequest', withdrawalRequestSchema);

const walletTransactionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  userName: String,
  userRole: String, // 'agent' | 'hr'
  type: { type: String, required: true }, // 'credit_direct' | 'credit_upline' | 'credit_hr_override' | 'debit_withdrawal' | 'adjustment'
  amount: { type: Number, required: true },
  balanceAfter: { type: Number, default: 0 },
  description: String,
  applicationId: String,
  candidateName: String,
  jobTitle: String,
  closerUserId: String,
  closerUserName: String,
  levelDepth: { type: Number, default: 0 },
  withdrawalRequestId: String,
  createdAt: { type: String, default: () => new Date().toISOString() }
}, { timestamps: true });
const WalletTransactionModel = mongoose.model('WalletTransaction', walletTransactionSchema);

const globalSettingsSchema = new mongoose.Schema({
  type: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true });
const GlobalSettingsModel = mongoose.model('GlobalSettings', globalSettingsSchema);

const partnerIncentiveSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  hrId: { type: String, required: true },
  jobId: { type: String, required: true }, // For IT Training, it can be 'it_training_master'
  freeJobIncentive: { type: Number, default: 0 },
  paidJobIncentive: { type: Number, default: 0 },
  processIncentives: { type: mongoose.Schema.Types.Mixed, default: {} }, // map of processName -> amount
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
});
const PartnerIncentiveModel = mongoose.model('PartnerIncentive', partnerIncentiveSchema);

const branchItProjectSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  branchManagerId: { type: String, required: true },
  branch: { type: String, required: true },
  memberName: { type: String, required: true },
  memberRole: { type: String, default: 'Developer' },
  projectName: { type: String, required: true },
  description: String,
  deadline: { type: String, required: true }, // 'YYYY-MM-DD'
  emailProofUrl: { type: String, default: '' },
  status: { type: String, default: 'In Progress' }, // 'In Progress' | 'Completed' | 'Delayed'
  createdByName: String,
  createdByRole: String,
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
}, { strict: false });
const branchItMasterProjectSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  branch: { type: String, default: '' },
  branchManagerId: { type: String, default: '' },
  status: { type: String, default: 'Active' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
}, { strict: false });
const BranchItMasterProjectModel = mongoose.model('BranchItMasterProject', branchItMasterProjectSchema);

const offerTargetSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  processType: { type: String, default: 'free' }, // 'free' | 'paid'
  targetScope: { type: String, default: 'team' }, // 'team' | 'individual'
  companyOrProgram: { type: String, default: 'All' }, // e.g. 'Bandhan Bank', 'All Free Processes', etc.
  targetCount: { type: Number, required: true }, // e.g. 20, 5, 10
  rewardAmount: { type: Number, required: true }, // e.g. 30000, 5000, 10000
  rewardTitle: { type: String, default: '' }, // e.g. '₹30,000 Team Reward', 'Incentive + ₹5,000 Bonus'
  description: { type: String, default: '' },
  validityText: { type: String, default: 'Ongoing' }, // e.g. 'This Month', 'Special Drive'
  status: { type: String, default: 'active' }, // 'active' | 'inactive'
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: String
}, { strict: false });
const OfferTargetModel = mongoose.model('OfferTarget', offerTargetSchema);

const offerProgramSchema = new mongoose.Schema({
  id: { type: String, default: 'active_program', unique: true },
  badgeText: { type: String, default: 'SPECIAL RECRUITMENT EVENT' },
  programName: { type: String, default: 'Special Banking Placement Drive 2026' },
  subtitle: { type: String, default: 'All 10 Partner Banks Common Drive: Team Target (20 Hires = ₹30k Team Bonus) + Individual Cash Bonuses up to ₹25,000!' },
  startDate: { type: String, default: '2026-10-29' },
  endDate: { type: String, default: '2026-11-10' },
  status: { type: String, default: 'active' }, // 'active' | 'inactive' | 'completed'
  banks: {
    type: [String],
    default: [
      'Bandhan Bank',
      'Axis Bank',
      'Suryoday Small Finance Bank',
      'Kotak Mahindra Bank',
      'IDFC First Bank',
      'YES Bank',
      'HDFC Bank',
      'ICICI Bank',
      'Aditya Birla Capital',
      'Mahindra Finance'
    ]
  },
  freeTeamTarget: {
    targetCount: { type: Number, default: 20 },
    rewardAmount: { type: Number, default: 30000 },
    rewardTitle: { type: String, default: '₹30,000 Team Cash Reward' },
    description: { type: String, default: 'Complete 20 candidates across any of our 10 partner banks to win ₹30,000 Team Cash Bonus!' }
  },
  freeIndividualSlabs: {
    type: Array,
    default: [
      {
        count: 5,
        rewardAmount: 5000,
        rewardTitle: 'Incentive + ₹5,000 Cash Bonus',
        description: 'Close 5 candidates across any partner bank to unlock ₹5,000 bonus!'
      },
      {
        count: 10,
        rewardAmount: 10000,
        rewardTitle: 'Incentive + ₹10,000 Mega Bonus',
        description: 'Close 10 candidates across any partner bank to unlock ₹10,000 bonus!'
      },
      {
        count: 15,
        rewardAmount: 15000,
        rewardTitle: 'Incentive + ₹15,000 Super Bonus',
        description: 'Close 15 candidates across any partner bank to unlock ₹15,000 bonus!'
      },
      {
        count: 20,
        rewardAmount: 25000,
        rewardTitle: 'Incentive + ₹25,000 Bumper Bonus',
        description: 'Close 20 candidates across any partner bank to unlock ₹25,000 bonus!'
      }
    ]
  },
  paidTeamTarget: {
    targetCount: { type: Number, default: 15 },
    rewardAmount: { type: Number, default: 25000 },
    rewardTitle: { type: String, default: '₹25,000 Team Reward' },
    description: { type: String, default: 'Enroll 15 candidates into Paid IT Training Programs for ₹25,000 team reward!' }
  },
  paidIndividualSlabs: {
    type: Array,
    default: [
      {
        count: 5,
        rewardAmount: 7500,
        rewardTitle: 'Incentive + ₹7,500 Bonus',
        description: 'Enroll 5 candidates into paid IT training tracks to win ₹7,500 bonus!'
      },
      {
        count: 10,
        rewardAmount: 15000,
        rewardTitle: 'Incentive + ₹15,000 Mega Bonus',
        description: 'Enroll 10 candidates into paid IT training tracks to win ₹15,000 bonus!'
      }
    ]
  },
  paidComboSets: {
    type: Array,
    default: [
      {
        id: 'combo_1',
        title: 'Set 1: Premium Banking Trio',
        roles: ['Aditya Birla', 'Tata Capital', 'HDFC Bank'],
        targetCount: 3,
        rewardType: 'both',
        rewardAmount: 25000,
        rewardTitle: 'Brand New TAB or ₹25,000 Cash',
        extraIncentiveText: '+ Full Candidate Placement Incentives',
        description: 'Enroll candidates across Aditya Birla, Tata, and HDFC to claim a Brand New TAB or ₹25,000 Cash!'
      },
      {
        id: 'combo_2',
        title: 'Set 2: Hybrid Banking & IT Combo',
        roles: ['Any 2 Banking Candidates', '1 IT Training Candidate'],
        targetCount: 3,
        rewardType: 'both',
        rewardAmount: 25000,
        rewardTitle: 'Brand New TAB or ₹25,000 Cash',
        extraIncentiveText: '+ Full Candidate Placement Incentives',
        description: 'Enroll any 2 Banking candidates + 1 IT Training candidate to unlock a Brand New TAB or ₹25,000 Cash!'
      },
      {
        id: 'combo_3',
        title: 'Set 3: Gold Academy Power Trio',
        roles: ['Axis Gold Academy', 'Kotak Gold Academy', 'Suryoday Small Finance Bank'],
        targetCount: 3,
        rewardType: 'both',
        rewardAmount: 25000,
        rewardTitle: 'Brand New TAB or ₹25,000 Cash',
        extraIncentiveText: '+ Full Candidate Placement Incentives',
        description: 'Enroll candidates across Axis Gold, Kotak Gold, and Suryoday Bank to win the Mega Reward!'
      },
      {
        id: 'combo_4',
        title: 'Set 4: Master Placement Quad Combo',
        roles: ['Axis Gold', 'Kotak Gold', 'Aditya Birla', 'Any IT Track'],
        targetCount: 4,
        rewardType: 'both',
        rewardAmount: 30000,
        rewardTitle: 'Premium TAB + ₹10,000 Cash Bonus',
        extraIncentiveText: '+ Full Candidate Placement Incentives',
        description: 'Achieve 4 closures across premium gold banks and IT training to claim the ultimate Bumper Reward!'
      }
    ]
  },
  bankConfigs: { type: mongoose.Schema.Types.Mixed, default: {} },
  jobConfigs: { type: mongoose.Schema.Types.Mixed, default: {} },
  updatedAt: String
}, { strict: false });
const OfferProgramModel = mongoose.model('OfferProgram', offerProgramSchema);

const BranchItProjectModel = mongoose.model('BranchItProject', branchItProjectSchema);

// Ad Campaign Schema (for tracking digital ads run per bank, job, branch, manager)
const adCampaignSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  date: { type: String, required: true }, // 'YYYY-MM-DD'
  branch: { type: String, required: true }, // 'Krishnagiri' | 'Bengaluru'
  bankId: { type: String, required: true },
  bankName: { type: String, required: true },
  jobId: { type: String, required: true },
  jobTitle: { type: String, required: true },
  accountName: { type: String, required: true }, // Run by name / Ad Account
  platform: {
    type: String,
    default: 'Meta (FB/Insta)',
    enum: ['Meta (FB/Insta)', 'Google Ads', 'Instagram', 'WhatsApp Ads', 'LinkedIn', 'Other']
  },
  adSpend: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  balanceAmount: { type: Number, default: 0 },
  leadsCount: { type: Number, default: 0 },
  applicationsCount: { type: Number, default: 0 },
  conversionsCount: { type: Number, default: 0 },
  status: {
    type: String,
    default: 'Active',
    enum: ['Active', 'Paused', 'Completed']
  },
  createdBy: { type: String },
  createdByName: { type: String },
  createdByRole: { type: String, enum: ['admin', 'branch_manager', 'hr', 'wfh_hr'] },
  notes: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

adCampaignSchema.index({ date: -1 });
adCampaignSchema.index({ branch: 1 });
adCampaignSchema.index({ bankId: 1 });
adCampaignSchema.index({ jobId: 1 });
adCampaignSchema.index({ status: 1 });

const AdCampaignModel = mongoose.model('AdCampaign', adCampaignSchema);

// Ad Suggestion Schema (Admin recommendations to Branch Managers)
const adSuggestionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  targetBranch: { type: String, default: 'All' }, // 'All' | 'Krishnagiri' | 'Bengaluru'
  bankId: { type: String, required: true },
  bankName: { type: String, required: true },
  jobId: { type: String, required: true },
  jobTitle: { type: String, required: true },
  recommendedBudget: { type: Number, default: 1000 },
  targetLeads: { type: Number, default: 50 },
  priority: { type: String, default: 'High', enum: ['Urgent', 'High', 'Medium', 'Normal'] },
  reason: { type: String, default: '' },
  status: { type: String, default: 'Pending', enum: ['Pending', 'Accepted', 'Running', 'Completed', 'Dismissed'] },
  suggestedBy: { type: String, default: 'Admin' },
  acceptedBy: { type: String },
  acceptedAt: { type: String },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

adSuggestionSchema.index({ targetBranch: 1 });
adSuggestionSchema.index({ status: 1 });

const AdSuggestionModel = mongoose.model('AdSuggestion', adSuggestionSchema);

// TL Daily Report Schema (WhatsApp-style daily team report submitted by TLs for Admin)
const tlDailyReportSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  date: { type: String, required: true }, // 'YYYY-MM-DD'
  branch: { type: String, required: true }, // 'Krishnagiri' | 'Bengaluru'
  teamLeaderId: { type: String, required: true },
  teamLeaderName: { type: String, required: true },
  totalApplied: { type: Number, default: 0 },
  totalClosers: { type: Number, default: 0 },
  members: [
    {
      hrId: String,
      name: String,
      appliedCount: { type: Number, default: 0 },
      status: { type: String, default: 'Present' } // 'Present' | 'Absent'
    }
  ],
  interviewScheduleLabel: { type: String, default: 'Interview Scheduled Tomorrow' },
  interviewSchedules: [
    {
      name: String,
      count: { type: Number, default: 0 }
    }
  ],
  notes: { type: String, default: '' },
  submittedAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });
tlDailyReportSchema.index({ date: -1, branch: 1 });
tlDailyReportSchema.index({ teamLeaderId: 1, date: -1 });
const TlDailyReportModel = mongoose.model('TlDailyReport', tlDailyReportSchema);

// Bank Proof Schema (Candidates transferring fee directly to FIC Bank Account)
const bankProofSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  hrId: { type: String, required: true, index: true },
  hrName: { type: String, default: '' },
  hrCode: { type: String, default: '', index: true },
  candidateId: { type: String, default: '' },
  candidateName: { type: String, required: true, index: true },
  candidatePhone: { type: String, default: '' },
  jobTitle: { type: String, default: '' },
  bankName: { type: String, default: '' },
  accountHolderName: { type: String, required: true, index: true }, // Name of the person whose bank account made the payment
  amount: { type: Number, required: true, index: true }, // e.g., 5000, 6000
  utrNumber: { type: String, required: true, index: true }, // UTR / Transaction Ref No
  paymentDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
  paymentMode: { type: String, default: 'UPI/GPay' },
  screenshotUrl: { type: String, default: '' },
  screenshotUrls: { type: [String], default: [] },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    index: true
  },
  adminNote: { type: String, default: '' },
  branch: { type: String, default: '', index: true }, // 'Krishnagiri' | 'Bengaluru'
  branchManagerId: { type: String, default: '' },
  branchManagerName: { type: String, default: '' },
  verifiedBy: { type: String, default: '' },
  verifiedByName: { type: String, default: '' },
  verifiedByRole: { type: String, default: '' }, // 'branch_manager' | 'admin'
  verifiedAt: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

bankProofSchema.index({ createdAt: -1 });
bankProofSchema.index({ amount: 1 });
bankProofSchema.index({ utrNumber: 1 });

const BankProofModel = mongoose.model('BankProof', bankProofSchema);

const videoSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: String,
  description: String,
  videoUrl: String,
  isActive: { type: Boolean, default: true },
  createdAt: { type: String, default: () => new Date().toISOString() }
});
const VideoModel = mongoose.model('Video', videoSchema);

// HR Portal Advertisement Banner & Daily Morning Popup Schema
const advertisementSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  badgeText: { type: String, default: 'ANNOUNCEMENT' },
  mediaType: { type: String, default: 'image' }, // 'image' | 'video'
  imageUrl: { type: String, default: '' },
  videoUrl: { type: String, default: '' },
  ctaText: { type: String, default: '' },
  ctaLink: { type: String, default: '' },
  isActive: { type: Boolean, default: true, index: true },
  startDate: { type: String, default: '' }, // optional 'YYYY-MM-DD'
  endDate: { type: String, default: '' },   // optional 'YYYY-MM-DD'
  targetBranches: { type: [String], default: [] }, // empty = All Branches; e.g. ['Krishnagiri', 'Bengaluru']
  priority: { type: Number, default: 1 },
  createdBy: { type: String, default: 'Admin' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

const AdvertisementModel = mongoose.model('Advertisement', advertisementSchema);

// Company & Branch Assets Management Schema
const assetSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  assetName: { type: String, required: true },
  assetCode: { type: String, default: '' },
  category: { type: String, default: 'Laptop' },
  serialNumber: { type: String, default: '' },
  branch: { type: String, default: 'Krishnagiri', index: true },
  assignedToName: { type: String, default: '' },
  assignedToRole: { type: String, default: 'Office / Common' },
  quantity: { type: Number, default: 1 },
  purchaseDate: { type: String, default: '' },
  purchaseValue: { type: Number, default: 0 },
  condition: { type: String, default: 'Good' },
  status: { type: String, default: 'In Use', index: true },
  notes: { type: String, default: '' },
  photoUrl: { type: String, default: '' },
  createdBy: { type: String, default: '' },
  createdByName: { type: String, default: '' },
  createdByRole: { type: String, default: 'admin' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

const AssetModel = mongoose.model('Asset', assetSchema);

// HR Daily Login / Logout Attendance Schema
const attendanceSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  hrId: { type: String, required: true, index: true },
  hrName: { type: String, default: '' },
  hrRole: { type: String, default: 'hr' },
  referralCode: { type: String, default: '' },
  branch: { type: String, default: '' },
  date: { type: String, required: true, index: true }, // YYYY-MM-DD (IST)
  month: { type: String, required: true, index: true }, // YYYY-MM
  checkInAt: { type: String, default: '' },
  checkInPhotoUrl: { type: String, default: '' },
  checkInLat: { type: Number, default: null },
  checkInLng: { type: Number, default: null },
  checkInAddress: { type: String, default: '' },
  checkOutAt: { type: String, default: '' },
  checkOutPhotoUrl: { type: String, default: '' },
  checkOutLat: { type: Number, default: null },
  checkOutLng: { type: Number, default: null },
  checkOutAddress: { type: String, default: '' },
  totalMinutes: { type: Number, default: 0 },
  totalBreakMinutes: { type: Number, default: 0 },
  activeBreak: {
    type: { type: String, default: '' }, // 'Break' | 'Lunch'
    startAt: { type: String, default: '' }
  },
  breaks: [{
    type: { type: String, default: 'Break' }, // 'Break' | 'Lunch'
    startAt: String,
    endAt: String,
    durationMinutes: Number
  }],
  status: { type: String, default: 'Present' }, // 'Present' | 'Half Day' | 'Absent' | 'Leave'
  workMode: { type: String, default: 'Office' }, // 'Office' | 'Work From Home'
  note: { type: String, default: '' },
  sessions: [{
    checkInAt: String,
    checkOutAt: String,
    durationMinutes: Number,
    workMode: String,
    note: String,
    photoUrl: String,
    lat: Number,
    lng: Number,
    address: String,
    checkOutPhotoUrl: String,
    checkOutLat: Number,
    checkOutLng: Number,
    checkOutAddress: String
  }],
  updatedBy: { type: String, default: '' },
  autoLoggedOut: { type: Boolean, default: false },
  autoLoggedOutAt: { type: String, default: '' },
  autoLogoutReportSubmitted: { type: Boolean, default: false },
  autoLogoutNotified: { type: Boolean, default: false },
  penaltyCleared: { type: Boolean, default: false },
  penaltyAppliedDate: { type: String, default: '' },
  isHalfDayPenalty: { type: Boolean, default: false },
  unlockRequestId: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

const AttendanceModel = mongoose.model('Attendance', attendanceSchema);

// Half-Day Unlock Request Schema (after 9:00 PM Auto-Logout)
const attendanceUnlockRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  hrId: { type: String, required: true, index: true },
  hrName: { type: String, default: '' },
  hrRole: { type: String, default: 'hr' },
  referralCode: { type: String, default: '' },
  branch: { type: String, default: '' },
  autoLogoutAttendanceId: { type: String, required: true, index: true },
  autoLogoutDate: { type: String, required: true, index: true },
  autoLogoutReportSubmitted: { type: Boolean, default: null },
  letterPhotoUrl: { type: String, default: '' },
  emailProofUrl: { type: String, default: '' },
  emailNote: { type: String, default: '' },
  reason: { type: String, default: '' },
  // 'pending_bm' | 'pending_admin' | 'approved' | 'rejected' | 'consumed'
  status: { type: String, default: 'pending_bm', index: true },
  bmApprovedBy: { type: String, default: '' },
  bmApprovedAt: { type: String, default: '' },
  bmNote: { type: String, default: '' },
  adminApprovedBy: { type: String, default: '' },
  adminApprovedAt: { type: String, default: '' },
  adminNote: { type: String, default: '' },
  rejectedBy: { type: String, default: '' },
  rejectedAt: { type: String, default: '' },
  rejectionReason: { type: String, default: '' },
  consumedDate: { type: String, default: '' },
  consumedAt: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

const AttendanceUnlockRequestModel = mongoose.model('AttendanceUnlockRequest', attendanceUnlockRequestSchema);

// Monthly HR Salary Record Schema
const salaryRecordSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  hrId: { type: String, required: true, index: true },
  hrName: { type: String, default: '' },
  hrRole: { type: String, default: 'hr' },
  referralCode: { type: String, default: '' },
  branch: { type: String, default: '' },
  month: { type: String, required: true, index: true }, // YYYY-MM
  baseSalary: { type: Number, default: 0 },
  workingDays: { type: Number, default: 26 },
  presentDays: { type: Number, default: 0 },
  halfDays: { type: Number, default: 0 },
  earnedIncentives: { type: Number, default: 0 },
  bonus: { type: Number, default: 0 },
  deductions: { type: Number, default: 0 },
  deductionReason: { type: String, default: '' },
  proratedBaseSalary: { type: Number, default: 0 },
  netSalary: { type: Number, default: 0 },
  status: { type: String, default: 'Pending', index: true }, // 'Pending' | 'Approved' | 'Paid'
  paidAt: { type: String, default: '' },
  paymentMode: { type: String, default: '' },
  paymentRef: { type: String, default: '' },
  notes: { type: String, default: '' },
  updatedBy: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

const SalaryRecordModel = mongoose.model('SalaryRecord', salaryRecordSchema);

// Office & HR Expenses Schema
const expenseSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  entryType: { type: String, default: 'expense', index: true }, // 'expense' | 'income'
  title: { type: String, required: true },
  category: { type: String, default: 'Office Supplies' },
  amount: { type: Number, required: true, default: 0 },
  expenseDate: { type: String, required: true, index: true }, // YYYY-MM-DD
  month: { type: String, required: true, index: true }, // YYYY-MM
  branch: { type: String, default: 'Krishnagiri', index: true },
  paymentMode: { type: String, default: 'Cash' },
  description: { type: String, default: '' },
  receiptUrl: { type: String, default: '' },
  addedById: { type: String, default: '', index: true },
  addedByName: { type: String, default: '' },
  addedByRole: { type: String, default: 'hr' },
  status: { type: String, default: 'Pending', index: true }, // 'Pending' | 'Approved' | 'Rejected' | 'Paid'
  reviewedBy: { type: String, default: '' },
  reviewedAt: { type: String, default: '' },
  rejectionReason: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

const ExpenseModel = mongoose.model('Expense', expenseSchema);

// IT Team Daily Work Report Schema
const itDailyReportSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  itUserId: { type: String, required: true, index: true },
  itUserName: { type: String, default: '' },
  designation: { type: String, default: '' },
  employeeCode: { type: String, default: '' },
  branch: { type: String, default: 'Krishnagiri', index: true },
  date: { type: String, required: true, index: true }, // YYYY-MM-DD (IST)
  month: { type: String, required: true, index: true }, // YYYY-MM
  projectName: { type: String, required: true },
  taskStatus: { type: String, default: 'In Progress' }, // 'In Progress' | 'Testing' | 'Completed' | 'Blocked'
  tasksCompleted: { type: String, required: true },
  tomorrowPlan: { type: String, default: '' },
  blockers: { type: String, default: '' },
  hoursWorked: { type: Number, default: 8 },
  demoOrCommitLink: { type: String, default: '' },
  proofImageUrl: { type: String, default: '' },
  reviewStatus: { type: String, default: 'Submitted', index: true }, // 'Submitted' | 'Reviewed' | 'Needs Changes'
  adminFeedback: { type: String, default: '' },
  reviewedBy: { type: String, default: '' },
  reviewedAt: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });

const ItDailyReportModel = mongoose.model('ItDailyReport', itDailyReportSchema);

// HR Daily Report Schema (Daily funnel & closure tracking submitted by HRs for Admin/TL/Month-end download)
const hrDailyReportSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  date: { type: String, required: true, index: true }, // 'YYYY-MM-DD'
  month: { type: String, required: true, index: true }, // 'YYYY-MM'
  hrId: { type: String, required: true, index: true },
  hrName: { type: String, default: '' },
  referralCode: { type: String, default: '' },
  branch: { type: String, default: 'Krishnagiri', index: true },
  teamLeaderId: { type: String, default: '' },
  teamLeaderName: { type: String, default: '' },
  leadsAssigned: { type: Number, default: 0 },
  callsDone: { type: Number, default: 0 },
  linkShared: { type: Number, default: 0 },
  appliedCount: { type: Number, default: 0 },
  notResponseCount: { type: Number, default: 0 },
  rejectedCount: { type: Number, default: 0 },
  todayCloserCount: { type: Number, default: 0 },
  todayDocCloserCount: { type: Number, default: 0 },
  interviewSchedulesCount: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  submittedAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { strict: false });
hrDailyReportSchema.index({ hrId: 1, date: -1 }, { unique: true });
hrDailyReportSchema.index({ month: -1, branch: 1 });
const HrDailyReportModel = mongoose.model('HrDailyReport', hrDailyReportSchema);

const callRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  applicationId: { type: String, required: true },
  applicationNumber: { type: String, default: '' },
  candidateId: { type: String, default: '' },
  candidateName: { type: String, default: 'Candidate' },
  candidateMobile: { type: String, default: '' },
  jobId: { type: String, default: '' },
  jobTitle: { type: String, default: '' },
  companyName: { type: String, default: '' },
  referralCode: { type: String, default: '' },
  hrId: { type: String, default: '' },
  parentHrId: { type: String, default: '' },
  hrName: { type: String, default: 'HR' },
  hrRole: { type: String, default: 'hr' },
  note: { type: String, default: 'Requested a callback from Candidate Portal' },
  status: { type: String, default: 'Pending' }, // 'Pending' | 'Called'
  resolvedAt: { type: String, default: null },
  resolvedBy: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() }
}, { timestamps: true });
callRequestSchema.index({ hrId: 1, status: 1, createdAt: -1 });
callRequestSchema.index({ parentHrId: 1, status: 1, createdAt: -1 });
callRequestSchema.index({ referralCode: 1, status: 1, createdAt: -1 });
callRequestSchema.index({ applicationId: 1, status: 1, createdAt: -1 });
const CallRequestModel = mongoose.model('CallRequest', callRequestSchema);

const projectLinkSchema = new mongoose.Schema({
  id: { type: String, default: () => `lnk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` },
  linkType: { type: String, default: 'website' }, // 'website' | 'app' | 'apk'
  label: { type: String, default: '' },
  url: { type: String, required: true },
  loginId: { type: String, default: '' },
  password: { type: String, default: '' }
}, { _id: false });

const projectUpdateLogSchema = new mongoose.Schema({
  id: { type: String, default: () => `upd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` },
  updatedByName: { type: String, default: '' },
  updatedByRole: { type: String, default: '' },
  status: { type: String, default: '' },
  level: { type: String, default: '' },
  bmApprovalStatus: { type: String, default: '' },
  note: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() }
}, { _id: false });

const projectPortfolioSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  projectName: { type: String, required: true },
  description: { type: String, default: '' },
  branch: { type: String, default: 'All Branches' },
  developers: { type: [String], default: [] },
  links: { type: [projectLinkSchema], default: [] },
  apkLink: { type: String, default: '' },
  status: { type: String, default: 'In Progress' },
  level: { type: String, default: 'Level 1 - Development' },
  bmApprovalStatus: { type: String, default: 'Pending' }, // 'Pending' | 'Approved' | 'Rejected'
  bmApprovalNote: { type: String, default: '' },
  bmApprovedBy: { type: String, default: '' },
  bmApprovedAt: { type: String, default: null },
  createdByName: { type: String, default: '' },
  createdByRole: { type: String, default: '' },
  updateLogs: { type: [projectUpdateLogSchema], default: [] },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { timestamps: true });
projectPortfolioSchema.index({ branch: 1, createdAt: -1 });
projectPortfolioSchema.index({ bmApprovalStatus: 1, status: 1 });
const ProjectPortfolioModel = mongoose.model('ProjectPortfolio', projectPortfolioSchema);

const initialData = {
  users: [
    {
      id: 'usr_admin',
      name: 'System Admin',
      email: 'admin@recruitment.com',
      passwordHash: '$2a$10$wE47x1KkS4eQ6bH5k6d8u.kZ7z8zY0X1Y2Z3A4B5C6D7E8F9G0H1I',
      role: 'admin',
      createdAt: new Date().toISOString()
    }
  ],
  categories: [
    {
      id: 'cat_banking',
      name: 'Banking & Financial Services',
      description: 'Jobs in retail banking, NBFCs, investment, and financial services.',
      icon: 'Building2',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'cat_it',
      name: 'IT & Software',
      description: 'Software engineering, web development, cloud computing, and IT support.',
      icon: 'Code',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'cat_sales',
      name: 'Sales & Marketing',
      description: 'Business development, direct sales, field marketing, and digital marketing.',
      icon: 'TrendingUp',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'cat_bpo',
      name: 'BPO & Customer Support',
      description: 'Inbound/outbound customer support, telesales, and technical desk operations.',
      icon: 'Headphones',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'cat_nonit',
      name: 'Non-IT & Operations',
      description: 'Back-office administration, logistics, HR operations, and store management.',
      icon: 'Briefcase',
      status: 'Active',
      createdAt: new Date().toISOString()
    }
  ],
  companies: [
    {
      id: 'comp_axis',
      categoryId: 'cat_banking',
      name: 'Axis Bank',
      logo: '/logos/axis_bank.svg',
      description: 'Leading private sector bank in India offering retail, corporate, and international banking services.',
      website: 'https://www.axisbank.com',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'comp_idfc',
      categoryId: 'cat_banking',
      name: 'IDFC First Bank',
      logo: '/logos/idfc_first_bank.svg',
      description: 'Leading Indian private sector bank offering personal, NRI, and business banking products.',
      website: 'https://www.idfcfirstbank.com',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'comp_kotak',
      categoryId: 'cat_banking',
      name: 'Kotak Mahindra Bank',
      logo: '/logos/kotak_bank.png',
      description: 'Premier Indian financial institution providing commercial banking, wealth management, and insurance.',
      website: 'https://www.kotak.com',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'comp_bandhan',
      categoryId: 'cat_banking',
      name: 'Bandhan Bank',
      logo: '/logos/bandhan_bank.png',
      description: 'Indian banking and financial services company headquartered in Kolkata.',
      website: 'https://www.bandhanbank.com',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'comp_aditya',
      categoryId: 'cat_banking',
      name: 'Aditya Birla Capital',
      logo: '/logos/aditya_birla.jpg',
      description: 'Financial services umbrella brand for Aditya Birla Group businesses.',
      website: 'https://www.adityabirlacapital.com',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'comp_mahindra_fin',
      categoryId: 'cat_banking',
      name: 'Mahindra Finance',
      logo: '/logos/mahindra_finance.svg',
      description: 'Leading Non-Banking Financial Company (NBFC) in India specializing in rural and semi-urban financial services.',
      website: 'https://www.mahindrafinance.com',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'comp_yes_bank',
      categoryId: 'cat_banking',
      name: 'YES Bank',
      logo: '/logos/Yes_Bank_Logo.jpg',
      description: 'Full-service commercial bank offering retail, MSME, and corporate banking with a strong digital focus across India.',
      website: 'https://www.yesbank.in',
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'comp_suryoday',
      categoryId: 'cat_banking',
      name: 'Suryoday Small Finance Bank',
      logo: '/logos/suryoday.webp',
      description: 'Scheduled commercial bank providing inclusive retail and microfinance banking products across India.',
      website: 'https://www.suryodaybank.com',
      status: 'Active',
      displayOrder: 10,
      createdAt: new Date().toISOString()
    },
    {
      id: 'comp_techm',
      categoryId: 'cat_it',
      name: 'Tech Mahindra',
      logo: '/logos/tech_mahindra.svg',
      description: 'Global IT services provider offering digital transformation and consulting.',
      website: 'https://www.techmahindra.com',
      status: 'Active',
      createdAt: new Date().toISOString()
    }
  ],
  itTrainingProcesses: [
    {
      id: 'it_proc_1',
      processName: 'PROCESS 1',
      programTitle: 'FIC IT Training & 100% Placement Programme',
      role: 'Software Engineer Trainee',
      salary: '3.5 - 4.5 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Classroom Training | 3 Months Real Project Training',
      stipend: '12,000',
      stipendSubtext: 'Stipend ₹12,000 per month during training',
      trainingFee: '1.6 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '1 Year Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Comprehensive software development track covering Full Stack technologies, live customer projects, and guaranteed placement.',
      selectionSteps: [
        { stepNumber: 1, title: 'Screening & Registration', description: 'Application review and initial profile shortlisting' },
        { stepNumber: 2, title: 'Technical Assessment', description: 'Basic coding, problem solving and aptitude round' },
        { stepNumber: 3, title: 'Technical & HR Interview', description: 'Discussion with hiring manager & interview clearance' },
        { stepNumber: 4, title: 'Batch Onboarding', description: 'Offer letter issuance, document submission, and training commencement' }
      ],
      order: 1,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_2',
      processName: 'PROCESS 2',
      programTitle: 'FIC IT Training & Placement - Advanced Track',
      role: 'Software Developer Trainee',
      salary: '4.5 - 6.0 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Classroom Training | 3 Months Enterprise Project OJT',
      stipend: '12,000',
      stipendSubtext: 'Stipend ₹12,000 per month during training',
      trainingFee: '2.0 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Advanced engineering track focusing on Cloud, Full Stack, and Enterprise solutions with high-tier placement.',
      selectionSteps: [
        { stepNumber: 1, title: 'Screening & Registration', description: 'Application review and initial profile shortlisting' },
        { stepNumber: 2, title: 'Technical Assessment', description: 'Coding & core concepts evaluation' },
        { stepNumber: 3, title: 'Technical & HR Interview', description: 'Technical panel interview and HR discussion' },
        { stepNumber: 4, title: 'Batch Onboarding', description: 'Offer issuance, original documents handover, and training start' }
      ],
      order: 2,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_3',
      processName: 'PROCESS 1',
      programTitle: 'FIC IT Full Stack Development Track',
      role: 'Full Stack Developer',
      salary: '4.5 - 6.5 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Frontend & Backend Training | 3 Months Enterprise Live Projects',
      stipend: '12,000',
      stipendSubtext: 'Stipend ₹12,000 per month during training',
      trainingFee: '1.6 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '1 Year Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Full Stack engineering program covering React, Node.js, databases, microservices and enterprise application development.',
      selectionSteps: [
        { stepNumber: 1, title: 'Online Application & Screening', description: 'Resume review and initial candidate evaluation' },
        { stepNumber: 2, title: 'Full Stack Coding Challenge', description: 'Practical coding & problem solving assessment' },
        { stepNumber: 3, title: 'Technical Discussion', description: 'One-on-one interview with lead architect' },
        { stepNumber: 4, title: 'Offer & Onboarding', description: 'Admission clearance and training batch assignment' }
      ],
      order: 3,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_4',
      processName: 'PROCESS 2',
      programTitle: 'FIC IT Full Stack Advanced Placement',
      role: 'Full Stack Developer',
      salary: '5.5 - 7.5 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Cloud & Architecture Specialization | 3 Months Client Deployment',
      stipend: '15,000',
      stipendSubtext: 'Stipend ₹15,000 per month during training',
      trainingFee: '2.0 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Specialized enterprise full stack track with cloud architecture, DevOps, and tier-1 product firm placement.',
      selectionSteps: [
        { stepNumber: 1, title: 'Profile Shortlisting', description: 'Education & project review' },
        { stepNumber: 2, title: 'Advanced Coding Assessment', description: 'Full stack live implementation test' },
        { stepNumber: 3, title: 'Architecture Interview', description: 'System design and team fit round' },
        { stepNumber: 4, title: 'Onboarding & Deployment', description: 'Contract sign-off, document submission & training' }
      ],
      order: 4,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_5',
      processName: 'PROCESS 1',
      programTitle: 'FIC IT MERN Stack Development Program',
      role: 'MERN Stack Developer',
      salary: '4.0 - 6.0 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months MongoDB, Express, React, Node.js Intensive | 3 Months Industry Projects',
      stipend: '12,000',
      stipendSubtext: 'Stipend ₹12,000 per month during training',
      trainingFee: '1.6 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '1 Year Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Modern JavaScript stack specialization building single page applications, RESTful APIs, and scalable web apps.',
      selectionSteps: [
        { stepNumber: 1, title: 'Screening & Registration', description: 'Profile and degree verification' },
        { stepNumber: 2, title: 'JavaScript & React Assessment', description: 'Modern JS fundamentals and logic test' },
        { stepNumber: 3, title: 'Technical Evaluation', description: 'Discussion on web architecture and portfolio' },
        { stepNumber: 4, title: 'Batch Allocation', description: 'Documentation and training commencement' }
      ],
      order: 5,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_6',
      processName: 'PROCESS 2',
      programTitle: 'FIC IT MERN Stack Enterprise Track',
      role: 'MERN Stack Developer',
      salary: '5.0 - 7.0 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Enterprise React, Next.js & Node Microservices | 3 Months Live Production App',
      stipend: '14,000',
      stipendSubtext: 'Stipend ₹14,000 per month during training',
      trainingFee: '1.9 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Advanced MERN stack with Next.js, GraphQL, Redis, and high-performance cloud deployment.',
      selectionSteps: [
        { stepNumber: 1, title: 'Screening', description: 'Profile review' },
        { stepNumber: 2, title: 'Hands-on Coding Round', description: 'React & API integration task' },
        { stepNumber: 3, title: 'Tech Panel Interview', description: 'In-depth frontend and backend evaluation' },
        { stepNumber: 4, title: 'Batch Onboarding', description: 'Final onboarding and training start' }
      ],
      order: 6,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_7',
      processName: 'PROCESS 1',
      programTitle: 'FIC IT Java Enterprise Training Track',
      role: 'Java Developer',
      salary: '4.2 - 6.2 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Core & Advanced Java, Spring Boot | 3 Months Enterprise Banking/Fintech Project',
      stipend: '12,000',
      stipendSubtext: 'Stipend ₹12,000 per month during training',
      trainingFee: '1.6 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '1 Year Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Enterprise backend development with Java, Spring Boot, Hibernate, microservices architecture, and SQL.',
      selectionSteps: [
        { stepNumber: 1, title: 'Registration & Screening', description: 'Academic review and eligibility check' },
        { stepNumber: 2, title: 'Core Java Assessment', description: 'OOPs concepts, data structures and algorithms' },
        { stepNumber: 3, title: 'Technical Interview', description: 'Interview with Java technical lead' },
        { stepNumber: 4, title: 'Offer Issuance & Training', description: 'Agreement sign-off and batch induction' }
      ],
      order: 7,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_8',
      processName: 'PROCESS 2',
      programTitle: 'FIC IT Java Microservices & Cloud Track',
      role: 'Java Developer',
      salary: '5.2 - 7.2 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Spring Cloud, Kafka, Docker & Kubernetes | 3 Months Production FinTech App',
      stipend: '15,000',
      stipendSubtext: 'Stipend ₹15,000 per month during training',
      trainingFee: '2.0 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'High-scale distributed systems in Java with Spring Cloud, Kafka event streams, and cloud-native Kubernetes deployment.',
      selectionSteps: [
        { stepNumber: 1, title: 'Candidate Profile Screening', description: 'Qualification verification' },
        { stepNumber: 2, title: 'System Logic & Java Coding', description: 'Backend service coding assessment' },
        { stepNumber: 3, title: 'Senior Architect Interview', description: 'Microservices and database concepts discussion' },
        { stepNumber: 4, title: 'Batch Onboarding', description: 'Document handover & training commencement' }
      ],
      order: 8,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_9',
      processName: 'PROCESS 1',
      programTitle: 'FIC IT Python & Backend Development Track',
      role: 'Python Developer',
      salary: '4.0 - 6.0 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Python, Django & FastAPI | 3 Months Live Data & Web Services Project',
      stipend: '12,000',
      stipendSubtext: 'Stipend ₹12,000 per month during training',
      trainingFee: '1.6 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '1 Year Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Robust Python backend development with Django, FastAPI, PostgreSQL, asynchronous workflows, and API design.',
      selectionSteps: [
        { stepNumber: 1, title: 'Profile Shortlisting', description: 'Resume and credentials check' },
        { stepNumber: 2, title: 'Python Fundamentals Assessment', description: 'Scripting, logic, and data handling test' },
        { stepNumber: 3, title: 'Technical Interview', description: 'Backend interview with engineering lead' },
        { stepNumber: 4, title: 'Induction & Training Start', description: 'Offer release and program orientation' }
      ],
      order: 9,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_10',
      processName: 'PROCESS 2',
      programTitle: 'FIC IT Python Data & AI/ML Engineering Track',
      role: 'Python Developer',
      salary: '5.0 - 7.0 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Advanced Python, Pandas, Machine Learning & Cloud APIs | 3 Months Industry ML Pipeline',
      stipend: '14,000',
      stipendSubtext: 'Stipend ₹14,000 per month during training',
      trainingFee: '1.9 LPA',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Data-intensive Python development with automated data pipelines, ML model deployment, and cloud integration.',
      selectionSteps: [
        { stepNumber: 1, title: 'Screening Round', description: 'Academic and background assessment' },
        { stepNumber: 2, title: 'Python & Data Structures Test', description: 'Practical coding challenge' },
        { stepNumber: 3, title: 'Lead Panel Discussion', description: 'Architecture, APIs and project discussion' },
        { stepNumber: 4, title: 'Onboarding & Batch Start', description: 'Final onboarding and session launch' }
      ],
      order: 10,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_fs_3',
      processName: 'PROCESS 3',
      programTitle: 'FIC IT Full Stack - Global Placement & Cloud Track',
      role: 'Full Stack Developer',
      salary: '6.5 - 9.0 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Advanced Architecture & Microservices | 3 Months US/Client Live Production OJT',
      stipend: '18,000',
      stipendSubtext: 'Stipend ₹18,000 per month during training',
      trainingFee: '2.4 LPA (100% Placement Guarantee)',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Elite Full Stack engineering track specializing in Distributed Cloud Architecture, DevOps, and tier-1 product firm placement.',
      trainingPhases: [
        { title: 'Phase 1: Full Stack Architecture & Microservices', duration: '3 Months', mode: 'Classroom & System Design Labs', stipend: 'STIPEND ₹18,000' },
        { title: 'Phase 2: Global Client Live Production Deployment', duration: '3 Months', mode: 'Enterprise Live Project (OJT)', stipend: 'STIPEND ₹18,000' }
      ],
      selectionSteps: [
        { stepNumber: 1, title: 'Profile & Code Review', description: 'GitHub / portfolio and credentials screening' },
        { stepNumber: 2, title: 'Live Architecture Assessment', description: 'System design and algorithmic challenge' },
        { stepNumber: 3, title: 'Executive Panel Interview', description: 'Director & technical architect interview' },
        { stepNumber: 4, title: 'Offer Letter & Onboarding', description: 'Contract sign-off, document submission & training' }
      ],
      order: 11,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_mern_3',
      processName: 'PROCESS 3',
      programTitle: 'FIC IT MERN Stack - Next.js & Cloud Native Track',
      role: 'MERN Stack Developer',
      salary: '6.0 - 8.5 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Full Stack JS & Cloud Architecture | 3 Months Enterprise Product Deployment',
      stipend: '16,000',
      stipendSubtext: 'Stipend ₹16,000 per month during training',
      trainingFee: '2.2 LPA (100% Placement Guarantee)',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Advanced MERN Stack development with Next.js, GraphQL, Redis caching, CI/CD, and high-performance cloud deployment.',
      trainingPhases: [
        { title: 'Phase 1: Advanced MERN & TypeScript', duration: '3 Months', mode: 'Classroom & Coding Labs', stipend: 'STIPEND ₹16,000' },
        { title: 'Phase 2: Cloud Native Microservices OJT', duration: '3 Months', mode: 'Real Project Training (OJT)', stipend: 'STIPEND ₹16,000' }
      ],
      selectionSteps: [
        { stepNumber: 1, title: 'Screening & Registration', description: 'Application review and portfolio verification' },
        { stepNumber: 2, title: 'MERN Hands-on Coding Challenge', description: 'React, Node.js and API building test' },
        { stepNumber: 3, title: 'Technical & Architecture Interview', description: 'Discussion on scalability and full stack patterns' },
        { stepNumber: 4, title: 'Batch Onboarding', description: 'Offer issuance, original documents handover, and training start' }
      ],
      order: 12,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_java_3',
      processName: 'PROCESS 3',
      programTitle: 'FIC IT Java - Distributed Banking & FinTech Track',
      role: 'Java Developer',
      salary: '6.5 - 9.0 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Spring Cloud, Kafka & Kubernetes | 3 Months Tier-1 FinTech Implementation OJT',
      stipend: '18,000',
      stipendSubtext: 'Stipend ₹18,000 per month during training',
      trainingFee: '2.4 LPA (100% Placement Guarantee)',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'High-scale distributed systems in Java with Spring Cloud, Kafka event streaming, and cloud-native Kubernetes deployment.',
      trainingPhases: [
        { title: 'Phase 1: Enterprise Java & Microservices', duration: '3 Months', mode: 'Classroom & System Design', stipend: 'STIPEND ₹18,000' },
        { title: 'Phase 2: Banking & FinTech Systems OJT', duration: '3 Months', mode: 'Live Production OJT', stipend: 'STIPEND ₹18,000' }
      ],
      selectionSteps: [
        { stepNumber: 1, title: 'Academic & Profile Screening', description: 'Degree & basic concepts verification' },
        { stepNumber: 2, title: 'Core Java & Data Structures Round', description: 'Practical coding challenge' },
        { stepNumber: 3, title: 'System Architecture Interview', description: 'Senior technical panel interview' },
        { stepNumber: 4, title: 'Batch Onboarding & Induction', description: 'Offer issuance and training batch start' }
      ],
      order: 13,
      status: 'Active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'it_proc_py_3',
      processName: 'PROCESS 3',
      programTitle: 'FIC IT Python - Generative AI & Data Systems Track',
      role: 'Python Developer',
      salary: '6.0 - 8.5 LPA',
      location: 'PAN INDIA / Chennai / Bangalore',
      trainingPeriod: '6 Months',
      trainingSubtext: '3 Months Python, FastAPI, LLM & Data Pipelines | 3 Months Enterprise AI Pipeline OJT',
      stipend: '16,000',
      stipendSubtext: 'Stipend ₹16,000 per month during training',
      trainingFee: '2.2 LPA (100% Placement Guarantee)',
      feeSubtext: 'Training Program Cost',
      bondPeriod: '2 Years Bond',
      originalsRequired: 'Originals Need to Submit',
      description: 'Data-intensive Python development with automated data pipelines, LLM fine-tuning, ML model deployment, and cloud integration.',
      trainingPhases: [
        { title: 'Phase 1: Advanced Python & AI Engineering', duration: '3 Months', mode: 'Classroom & AI Labs', stipend: 'STIPEND ₹16,000' },
        { title: 'Phase 2: Live AI/ML Cloud Pipeline OJT', duration: '3 Months', mode: 'Enterprise Project OJT', stipend: 'STIPEND ₹16,000' }
      ],
      selectionSteps: [
        { stepNumber: 1, title: 'Profile & Resume Screening', description: 'Background and credentials evaluation' },
        { stepNumber: 2, title: 'Python & Problem Solving Test', description: 'Hands-on coding and algorithmic round' },
        { stepNumber: 3, title: 'AI Engineering Panel Interview', description: 'Technical lead discussion on models and APIs' },
        { stepNumber: 4, title: 'Batch Onboarding & Launch', description: 'Final onboarding and batch induction' }
      ],
      order: 14,
      status: 'Active',
      createdAt: new Date().toISOString()
    }
  ]
};

// Seed MongoDB & Ensure Categories and Companies default exist in Atlas
async function seedMongoIfEmpty() {
  try {
    console.log('✨ Synchronizing MongoDB Atlas Cloud Database state...');

    // Seed admin if not present
    const adminExists = await UserModel.findOne({ id: 'usr_admin' });
    if (!adminExists) {
      await UserModel.create(initialData.users[0]);
    }

    // Seed categories if 0 exist
    const categoryCount = await CategoryModel.countDocuments();
    if (categoryCount === 0) {
      await CategoryModel.insertMany(initialData.categories);
      console.log('✅ Seeded default 5 job categories into MongoDB Atlas Cloud');
    }

    // Seed companies if 0 exist, or update logos for existing default companies
    const companyCount = await CompanyModel.countDocuments();
    if (companyCount === 0) {
      await CompanyModel.insertMany(initialData.companies);
      console.log('✅ Seeded default 6 hiring companies with official bank logos into MongoDB Atlas Cloud');
    } else {
      for (const comp of initialData.companies) {
        await CompanyModel.updateOne({ id: comp.id }, { $set: { logo: comp.logo } });
      }
    }

    // Seed or synchronize IT Training Processes
    for (const itProc of initialData.itTrainingProcesses) {
      const exists = await ItTrainingProcessModel.findOne({ id: itProc.id });
      if (!exists) {
        await ItTrainingProcessModel.create(itProc);
        console.log(`✅ Seeded IT Process: ${itProc.role} - ${itProc.processName}`);
      }
    }

    console.log('✨ MongoDB Atlas Cloud Database connected and ready!');
  } catch (err) {
    console.error('Error maintaining MongoDB Atlas state:', err.message);
  }
}

// Connect to MongoDB Atlas
async function connectMongoDB() {
  try {
    mongoose.set('strictQuery', false);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000
    });
    isMongoConnected = true;
    console.log(`🍃 Connected to MongoDB Atlas Cloud Database successfully at ${MONGODB_URI}`);
    await seedMongoIfEmpty();
  } catch (err) {
    isMongoConnected = false;
    console.error(`❌ MongoDB Atlas connection error (${err.message})`);
  }
}

// In-memory cache for readDBAsync with 15s TTL (collapses concurrent dashboard requests)
let readDBCache = null;
let readDBCacheTime = 0;
let dbCacheVersion = 0;
const READ_DB_CACHE_TTL = 15000;

function invalidateDBCache() {
  readDBCache = null;
  readDBCacheTime = 0;
  dbCacheVersion += 1;
}

function getDBCacheVersion() {
  return dbCacheVersion;
}

// Read database directly from MongoDB Atlas Cloud collections
async function readDBAsync(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && readDBCache && (now - readDBCacheTime < READ_DB_CACHE_TTL)) {
    return readDBCache;
  }
  try {
    const [users, categories, companies, jobs, candidates, applications, interviews, itTrainingProcesses] = await Promise.all([
      UserModel.find({}).lean(),
      CategoryModel.find({}).lean(),
      CompanyModel.find({}).lean(),
      JobModel.find({}).lean(),
      CandidateModel.find({}).lean(),
      ApplicationModel.find({}).lean(),
      InterviewModel.find({}).lean(),
      ItTrainingProcessModel.find({}).lean()
    ]);
    readDBCache = {
      users: users || [],
      categories: categories || [],
      companies: companies || [],
      jobs: jobs || [],
      candidates: candidates || [],
      applications: applications || [],
      interviews: interviews || [],
      itTrainingProcesses: (itTrainingProcesses && itTrainingProcesses.length > 0) ? itTrainingProcesses : initialData.itTrainingProcesses
    };
    readDBCacheTime = now;
    return readDBCache;
  } catch (err) {
    console.error('Error reading from MongoDB Atlas Cloud:', err.message);
    return {
      users: [],
      categories: initialData.categories,
      companies: initialData.companies,
      jobs: [],
      candidates: [],
      applications: [],
      interviews: [],
      itTrainingProcesses: initialData.itTrainingProcesses
    };
  }
}

function readDB() {
  throw new Error('Sync readDB() deprecated. Use async readDBAsync() or Mongoose models directly.');
}

function writeDB() {
  throw new Error('Sync writeDB() deprecated. Use Mongoose models directly.');
}

module.exports = {
  connectMongoDB,
  readDBAsync,
  invalidateDBCache,
  getDBCacheVersion,
  readDB,
  writeDB,
  UserModel,
  CategoryModel,
  CompanyModel,
  JobModel,
  CandidateModel,
  ApplicationModel,
  ItTrainingProcessModel,
  GlobalSettingsModel,
  PartnerIncentiveModel,
  WithdrawalRequestModel,
  WalletTransactionModel,
  InterviewModel,
  BranchItProjectModel,
  BranchItMasterProjectModel,
  OfferTargetModel,
  OfferProgramModel,
  AdCampaignModel,
  AdSuggestionModel,
  TlDailyReportModel,
  BankProofModel,
  VideoModel,
  AdvertisementModel,
  AssetModel,
  AttendanceModel,
  AttendanceUnlockRequestModel,
  SalaryRecordModel,
  ExpenseModel,
  ItDailyReportModel,
  HrDailyReportModel,
  CallRequestModel,
  ProjectPortfolioModel
};

