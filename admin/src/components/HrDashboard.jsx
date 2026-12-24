import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  CreditCard, Headphones, Share2, Users, MousePointerClick, Copy, ChevronDown, ChevronUp, Phone, Mail, MapPin, Calendar, Briefcase, LayoutDashboard, Gift, CalendarDays, Settings, Search, Download, Bell, X, FileText, CheckCircle, UserCog, GraduationCap, Zap, TrendingUp, FileCheck, Check, Send, ExternalLink, Award, Sparkles, LogOut, Target, Wallet, Crown, Megaphone, Clock, DollarSign, Receipt
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import ScheduleInterviewModal from './ScheduleInterviewModal';
import AgentsManager from './AgentsManager';
import SubAgentsManager from './SubAgentsManager';
import PartnerWalletManager from './PartnerWalletManager';
import OffersAndTargetsModal from './OffersAndTargetsModal';
import OffersAndTargetsView from './OffersAndTargetsView';
import BankProofHrView from './BankProofHrView';
import OfferLettersManager, { extractOffer } from './OfferLettersManager';
import FollowUpCentralManager from './FollowUpCentralManager';
import TeamLeaderBenefitView from './TeamLeaderBenefitView';
import AdsManager from './AdsManager';
import HrAttendanceSalaryManager from './HrAttendanceSalaryManager';
import OfficeExpensesManager from './OfficeExpensesManager';
import HrDailyReportManager from './HrDailyReportManager';
import FicClosedSeal, { isCandidateSelected } from './FicClosedSeal';
import HrProfileSpotlightCarousel from './HrProfileSpotlightCarousel';
import HrAdvertisementBanner from './HrAdvertisementBanner';
import HrMonthlyTargetView from './HrMonthlyTargetView';
import LastWeekTopPerformersCard from './LastWeekTopPerformersCard';
import QuickAttendanceBar from './QuickAttendanceBar';
import {
  LEADERBOARD_DATE_FILTERS,
  filterApplicationsByDate,
  filterSelectedApplicationsByDate,
  filterClosedApplicationsByDate,
  getRecentMonthOptions,
  getActiveDateRangeSubtext,
  computeBranchLeaderboardStats,
  filterApplicationsByProcess,
  isTrainingProcessApp,
  isApplicationSelected,
  isApplicationClosed,
  DOCUMENT_STAGE_STATUSES,
  matchesDocumentStage,
  isApplicationDocumentSubmitted
} from '../utils/leaderboardDateFilter';
import { uploadToCloudinary, fileToBase64 } from '../utils/cloudinary';

const getMonToSatWeekRange = (dateInput = new Date()) => {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return { label: '', shortLabel: '' };
  const day = d.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);
  const sat = new Date(mon);
  sat.setDate(mon.getDate() + 5);
  const fmt = (dt) => dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  const shortLabel = `${fmt(mon)} - ${fmt(sat)}`;
  return { label: `${shortLabel} ${sat.getFullYear()}`, shortLabel };
};

const getCompanyColor = (name) => {
  const lowerName = (name || '').toLowerCase();
  if (lowerName.includes('idfc')) return '#991b1b';
  if (lowerName.includes('bandhan')) return '#0369a1';
  if (lowerName.includes('hdfc')) return '#1d4ed8';
  if (lowerName.includes('aditya birla')) return '#b91c1c';
  if (lowerName.includes('kotak')) return '#003366';
  if (lowerName.includes('mahindra finance')) return '#e11d48';
  if (lowerName.includes('axis')) return '#831843';
  if (lowerName.includes('icici')) return '#ea580c';
  if (lowerName.includes('yes bank')) return '#0284c7';
  if (lowerName.includes('tata aig')) return '#1e3a8a';
  if (lowerName.includes('fic') || lowerName.includes('pan india')) return '#d97706';
  return '#475569';
};

const MOTIVATIONAL_QUOTES = [
  "Close it now and get the incentive amount in your account! 💸",
  "Seal the deal to claim your reward! 🚀",
  "Fast-track this profile for a quick payout! ⚡",
  "Convert this candidate and bank your earnings! 🏦",
  "Secure the hire and grab your cash bonus! 💰",
  "Your bonus is waiting—finish the process! 🔥",
  "Drive this to closure and watch your wallet grow! 📈",
  "Help them get hired to unlock your reward! 🎯"
];

export default function HrDashboard({ API_URL, currentUser, sidebarOpen, setSidebarOpen, isAgent = false, isWfh = false, onLogout }) {
  const isWfhUser = isWfh || currentUser?.role === 'wfh_hr';
  const roleLabel = isAgent ? 'Partner' : isWfhUser ? 'Work From HR' : 'HR';
  const [stats, setStats] = useState(null);
  const hrPayType = (stats?.hrPayType || currentUser?.hrPayType) === 'salary' ? 'salary' : 'training';
  const isSalaryHr = !isAgent && hrPayType === 'salary';
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [expandedApp, setExpandedApp] = useState(null);
  const [toast, setToast] = useState(null);
  const [offersModalOpen, setOffersModalOpen] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const [activeTab, setActiveTab] = useState(() => {
    const hash = window.location.hash.replace('#', '');
    return (hash === 'job_openings' || hash === 'it_programs' || hash === 'jobs' || hash === 'applied' || hash === 'paid_applied' || hash === 'interviews' || hash === 'agents' || hash === 'incentives' || hash === 'settings' || hash === 'offers_targets' || hash === 'tl_benefit' || hash === 'team_leader_benefit') ? (hash === 'team_leader_benefit' ? 'tl_benefit' : hash) : 'overview';
  });

  const [directJobs, setDirectJobs] = useState([]);
  const [directJobSearch, setDirectJobSearch] = useState('');
  const [directJobCompanyFilter, setDirectJobCompanyFilter] = useState('all');

  const [itProcesses, setItProcesses] = useState([]);
  const [itProgramSearch, setItProgramSearch] = useState('');
  const [itCategoryFilter, setItCategoryFilter] = useState('all');
  const [copiedItId, setCopiedItId] = useState(null);

  useEffect(() => {
    if (isSalaryHr && ['jobs', 'incentives', 'wallet'].includes(activeTab)) {
      setActiveTab('overview');
    }
  }, [isSalaryHr, activeTab]);

  useEffect(() => {
    if (activeTab) {
      const currentHash = window.location.hash.replace('#', '');
      const currentRoot = currentHash.split('/')[0];
      if (currentRoot !== activeTab) {
        window.history.pushState(null, '', `#${activeTab}`);
      }
    }
  }, [activeTab]);

  useEffect(() => {
    const handlePopState = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash) {
        const rootTab = hash.split('/')[0];
        setActiveTab(rootTab);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All');
  const [leaderboardDateFilter, setLeaderboardDateFilter] = useState('today');
  const [leaderboardProcessFilter, setLeaderboardProcessFilter] = useState('all'); // 'all' | 'regular' | 'training'
  const [leaderboardCustomMonth, setLeaderboardCustomMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [showNotifications, setShowNotifications] = useState(false);
  const [visibleAlertsCount, setVisibleAlertsCount] = useState(5);
  const [showTlHistory, setShowTlHistory] = useState(false);
  const [showTlHistoryModal, setShowTlHistoryModal] = useState(false);
  const [tlHistoryBranchFilter, setTlHistoryBranchFilter] = useState('all');
  const [globalTlHistory, setGlobalTlHistory] = useState([]);

  const [interviews, setInterviews] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [ficBankingCompanies, setFicBankingCompanies] = useState([
    { id: 'b1', name: 'Axis Bank' },
    { id: 'b2', name: 'IDFC First Bank' },
    { id: 'b3', name: 'Kotak Mahindra Bank' },
    { id: 'b4', name: 'Bandhan Bank' },
    { id: 'b5', name: 'Aditya Birla Capital' }
  ]);
  const [showFicBankLinks, setShowFicBankLinks] = useState(true);
  const [copiedFicBankKey, setCopiedFicBankKey] = useState(null);
  const [hrs, setHrs] = useState([]);
  const [branchManagers, setBranchManagers] = useState([]);
  const [allApplications, setAllApplications] = useState([]);
  const [isFollowUpAssigned, setIsFollowUpAssigned] = useState(() => {
    try {
      const local = JSON.parse(localStorage.getItem('fic_follow_up_hrs') || '{}');
      return Boolean(currentUser?.isFollowUpHr || (currentUser?.id && local[currentUser.id]));
    } catch {
      return Boolean(currentUser?.isFollowUpHr);
    }
  });

  const filteredDirectJobs = useMemo(() => {
    return directJobs.filter(job => {
      const q = directJobSearch.toLowerCase().trim();
      const matchSearch = !q ||
        (job.title && job.title.toLowerCase().includes(q)) ||
        (job.companyName && job.companyName.toLowerCase().includes(q)) ||
        (job.location && job.location.toLowerCase().includes(q)) ||
        (job.categoryName && job.categoryName.toLowerCase().includes(q));

      const matchCompany = directJobCompanyFilter === 'all' || job.companyName === directJobCompanyFilter;

      return matchSearch && matchCompany;
    });
  }, [directJobs, directJobSearch, directJobCompanyFilter]);

  const filteredItPrograms = useMemo(() => {
    return itProcesses.filter(proc => {
      const q = itProgramSearch.toLowerCase().trim();
      const matchSearch = !q ||
        (proc.role && proc.role.toLowerCase().includes(q)) ||
        (proc.programTitle && proc.programTitle.toLowerCase().includes(q)) ||
        (proc.processName && proc.processName.toLowerCase().includes(q)) ||
        (proc.itCategory && proc.itCategory.toLowerCase().includes(q)) ||
        (proc.salary && proc.salary.toLowerCase().includes(q));

      const matchCategory = itCategoryFilter === 'all' || proc.itCategory === itCategoryFilter;

      return matchSearch && matchCategory;
    });
  }, [itProcesses, itProgramSearch, itCategoryFilter]);
  // Closed condition: candidate is closed only when joined, converted, hired, or closed (Selected is NOT closed)
  const isCandidateClosedForIncentive = (app) => {
    if (!app) return false;
    const s = String(app.status || '').toLowerCase().trim();
    if (['payment pending', 'unpaid', 'rejected', 'not interested', 'cancelled', 'loan process dropped', 'training dropped', 'selected', 'l1 selected', 'l2 selected'].includes(s) || s.includes('select') || s.includes('drop')) return false;

    return [
      'closed',
      'joined',
      'joined manipal',
      'joined in manipal training',
      'joined in cracket training',
      'joined in cracked training',
      'loan process finished',
      'converted',
      'hired'
    ].includes(s) ||
      s.includes('closed') || s.includes('joined') || s.includes('hired') || s.includes('process finished');
  };

  const CLOSED_STATUSES = [
    'closed',
    'joined',
    'joined manipal',
    'joined in manipal training',
    'joined in cracket training',
    'loan process finished',
    'converted',
    'hired'
  ];

  const [showPartnerIncentiveModal, setShowPartnerIncentiveModal] = useState(false);
  const [selectedJobForIncentive, setSelectedJobForIncentive] = useState(null);
  const [partnerIncentiveForm, setPartnerIncentiveForm] = useState({ freeJobIncentive: '', paidJobIncentive: '', processIncentives: {} });

  // Modals for HR Actions
  const [statusModalApp, setStatusModalApp] = useState(null);
  const [newAppStatus, setNewAppStatus] = useState('');
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [offerLetterFile, setOfferLetterFile] = useState(null);
  const [offeredCtcInput, setOfferedCtcInput] = useState('');
  const [joiningDateInput, setJoiningDateInput] = useState('');
  const [uploadingOffer, setUploadingOffer] = useState(false);

  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [appToSchedule, setAppToSchedule] = useState(null);

  const [agentIncentiveModalApp, setAgentIncentiveModalApp] = useState(null);
  const [agentIncentiveInput, setAgentIncentiveInput] = useState('');
  const [savingAgentIncentive, setSavingAgentIncentive] = useState(false);

  const [callRequests, setCallRequests] = useState([]);
  const [resolvingCallReqId, setResolvingCallReqId] = useState('');
  const seenCallReqIdsRef = React.useRef(null);

  const pendingCallRequests = useMemo(
    () => (callRequests || []).filter((r) => r.status === 'Pending'),
    [callRequests]
  );

  const fetchCallRequests = (isPoll = false) => {
    if (!currentUser?.id && !currentUser?.referralCode) return;
    const qs = new URLSearchParams();
    if (currentUser?.id) qs.set('hrId', currentUser.id);
    if (currentUser?.referralCode) qs.set('referralCode', currentUser.referralCode);
    fetch(`${API_URL}/api/applications/call-requests?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : { callRequests: [] }))
      .then((data) => {
        const list = Array.isArray(data?.callRequests) ? data.callRequests : [];
        setCallRequests(list);
        const pending = list.filter((r) => r.status === 'Pending');
        if (seenCallReqIdsRef.current === null) {
          seenCallReqIdsRef.current = new Set(pending.map((r) => r.id));
        } else {
          const newlyArrived = pending.filter((r) => !seenCallReqIdsRef.current.has(r.id));
          if (isPoll && newlyArrived.length > 0) {
            const top = newlyArrived[0];
            showToast(
              `📞 New Call Request from ${top.candidateName}${top.candidateMobile ? ` (${top.candidateMobile})` : ''}!`,
              'info'
            );
          }
          newlyArrived.forEach((r) => seenCallReqIdsRef.current.add(r.id));
        }
      })
      .catch(() => null);
  };

  const handleResolveCallRequest = async (reqId) => {
    if (!reqId) return;
    setResolvingCallReqId(reqId);
    try {
      const res = await fetch(`${API_URL}/api/applications/call-requests/${encodeURIComponent(reqId)}/resolve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolvedBy: currentUser?.name || currentUser?.referralCode || 'HR' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update');
      setCallRequests((prev) =>
        prev.map((item) => (item.id === reqId ? { ...item, ...(data.callRequest || { status: 'Called' }) } : item))
      );
      showToast('Call Request marked as Called!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update call request', 'error');
    } finally {
      setResolvingCallReqId('');
    }
  };

  const [profileData, setProfileData] = useState({
    name: currentUser.name || '',
    bankAccountNumber: currentUser.bankAccountNumber || '',
    bankIfscCode: currentUser.bankIfscCode || '',
    bankName: currentUser.bankName || '',
    bankBranch: currentUser.bankBranch || '',
    accountHolderName: currentUser.accountHolderName || ''
  });
  const hasBankDetails = Boolean(currentUser.bankAccountNumber && currentUser.bankIfscCode);
  const [isEditingBankDetails, setIsEditingBankDetails] = useState(!hasBankDetails);
  const [profileSaving, setProfileSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);

  const handleProfileSave = async () => {
    setProfileSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/users/${currentUser.id}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData)
      });
      if (!res.ok) throw new Error('Failed to update profile');
      const data = await res.json();
      localStorage.setItem('admin_user', JSON.stringify(data.user));
      setIsEditingBankDetails(false);
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to update profile', 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '' });
  const [passwordSaving, setPasswordSaving] = useState(false);

  const handlePasswordChange = async () => {
    if (!passwordData.oldPassword || !passwordData.newPassword) {
      showToast('Please enter both old and new passwords', 'error');
      return;
    }
    setPasswordSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/users/${currentUser.id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passwordData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update password');
      showToast('Password updated successfully!', 'success');
      setPasswordData({ oldPassword: '', newPassword: '' });
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Failed to update password', 'error');
    } finally {
      setPasswordSaving(false);
    }
  };


  const candidatePortalBaseUrl = window.location.hostname === 'localhost'
    ? 'http://localhost:5173'
    : 'https://jobs.forgeindiaconnect.in';

  const referralLink = `${candidatePortalBaseUrl}?ref=${currentUser.referralCode}`;
  const bankingReferralLink = `${candidatePortalBaseUrl}?category=banking&ref=${currentUser.referralCode}`;

  const fetchStats = () => {
    fetch(`${API_URL}/api/users/hr/${currentUser.referralCode}/dashboard`)
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.applications)) {
          data.applications = [...data.applications].sort((a, b) => {
            const tb = new Date(b.appliedAt || b.createdAt || 0).getTime() || 0;
            const ta = new Date(a.appliedAt || a.createdAt || 0).getTime() || 0;
            return tb - ta;
          });
        }
        setStats(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  const fetchInterviews = () => {
    fetch(`${API_URL}/api/interviews`)
      .then(res => res.json())
      .then(data => {
        // Only keep interviews related to candidates mapped to this HR
        if (stats?.applications) {
          const hrCandidateIds = stats.applications.map(a => a.candidateId);
          const hrInterviews = data.filter(i => hrCandidateIds.includes(i.candidateId));
          setInterviews(hrInterviews);
        }
      })
      .catch(err => console.error(err));
  };

  const fetchLeaderboardData = () => {
    const usersEndpoint = isAgent
      ? `${API_URL}/api/users/agents/all`
      : isWfhUser
        ? `${API_URL}/api/users/hr?role=wfh_hr`
        : `${API_URL}/api/users/hr`;
    Promise.all([
      fetch(usersEndpoint).then(res => res.json()).catch(() => []),
      fetch(`${API_URL}/api/applications`).then(res => res.json()).catch(() => []),
      isWfhUser ? Promise.resolve([]) : fetch(`${API_URL}/api/users/tl-history`).then(res => res.ok ? res.json() : []).catch(() => []),
      isWfhUser ? Promise.resolve([]) : fetch(`${API_URL}/api/users/branch-managers`).then(res => res.ok ? res.json() : []).catch(() => [])
    ])
      .then(([userData, appsData, tlHistData, bmData]) => {
        if (isWfhUser) {
          setBranchManagers([]);
        } else if (Array.isArray(bmData)) {
          setBranchManagers(bmData);
        }
        if (!isWfhUser && Array.isArray(tlHistData) && tlHistData.length > 0) {
          setGlobalTlHistory(tlHistData);
        }
        const storedPhotos = (() => {
          try { return JSON.parse(localStorage.getItem('hr_profile_photos') || '{}'); } catch { return {}; }
        })();
        const rawUsers = Array.isArray(userData) ? userData : [];
        const scopedUsers = isWfhUser
          ? rawUsers.filter(u => u.role === 'wfh_hr')
          : rawUsers;
        const mergedUsers = scopedUsers.map(u => ({
          ...u,
          profilePhoto: u.profilePhoto || storedPhotos[u.id] || ''
        }));
        setHrs(mergedUsers);
        const rawApps = Array.isArray(appsData) ? appsData : [];
        if (isWfhUser) {
          const wfhCodes = new Set(
            [...mergedUsers, currentUser]
              .map(u => String(u?.referralCode || '').toLowerCase().trim())
              .filter(Boolean)
          );
          setAllApplications(rawApps.filter(app => wfhCodes.has(String(app?.referredBy || '').toLowerCase().trim())));
        } else {
          setAllApplications(rawApps);
        }
      })
      .catch(err => console.error('Error fetching leaderboard data:', err));
  };

  useEffect(() => {
    fetchStats();
    fetchLeaderboardData();
    fetchCallRequests(false);
    // Live check if current HR has follow-up assignment directly on HR profile
    if (currentUser?.isFollowUpHr) {
      setIsFollowUpAssigned(true);
    } else if (currentUser?.id) {
      fetch(`${API_URL}/api/users/hr`)
        .then(res => res.json())
        .then(hrs => {
          if (Array.isArray(hrs)) {
            const myHr = hrs.find(h => String(h.id || h._id) === String(currentUser.id || currentUser._id));
            if (myHr?.isFollowUpHr) {
              setIsFollowUpAssigned(true);
              try {
                const local = JSON.parse(localStorage.getItem('fic_follow_up_hrs') || '{}');
                local[currentUser.id] = true;
                localStorage.setItem('fic_follow_up_hrs', JSON.stringify(local));
              } catch (e) { }
            }
          }
        })
        .catch(() => null);
    }
    const interval = setInterval(() => {
      fetchStats();
      fetchLeaderboardData();
    }, 30000);
    const callReqInterval = setInterval(() => {
      fetchCallRequests(true);
    }, 12000);
    return () => {
      clearInterval(interval);
      clearInterval(callReqInterval);
    };
  }, [API_URL, currentUser]);

  useEffect(() => {
    if (stats) {
      fetchInterviews();
    }
  }, [activeTab, stats]);

  useEffect(() => {
    Promise.all([
      fetch(`${API_URL}/api/jobs`).then(res => res.json()),
      fetch(`${API_URL}/api/it-training-processes`).then(res => res.json()),
      fetch(`${API_URL}/api/settings/it-training-incentives`).then(res => res.json()).catch(() => ({})),
      fetch(`${API_URL}/api/partner-incentives?hrId=${isAgent ? currentUser.parentHrId : currentUser.id}`).then(res => res.json()).catch(() => ([])),
      fetch(`${API_URL}/api/companies`).then(res => res.ok ? res.json() : []).catch(() => [])
    ])
      .then(([jobsData, itData, globalIncentives, partnerIncentives, companiesData]) => {
        if (Array.isArray(companiesData) && companiesData.length > 0) {
          const priorityMap = {
            'Axis Bank': 1, 'IDFC First Bank': 2, 'Kotak Mahindra Bank': 3,
            'Bandhan Bank': 4, 'Aditya Birla Capital': 5, 'HDFC Bank': 6,
            'Mahindra Finance': 7, 'Tata AIG': 8, 'Yes Bank': 9,
            'Suryoday Bank': 10, 'Hero Housing Finance': 11
          };
          const sortedComps = [...companiesData].sort((a, b) => {
            const oa = a.displayOrder !== undefined && a.displayOrder !== null && a.displayOrder !== '' ? Number(a.displayOrder) : (priorityMap[a.name] ?? 99);
            const ob = b.displayOrder !== undefined && b.displayOrder !== null && b.displayOrder !== '' ? Number(b.displayOrder) : (priorityMap[b.name] ?? 99);
            if (oa !== ob) return oa - ob;
            return String(a.name || '').localeCompare(String(b.name || ''));
          });
          setFicBankingCompanies(sortedComps);
        }
        const standardJobs = Array.isArray(jobsData) ? jobsData : [];
        setDirectJobs(standardJobs);
        let combinedItJob = null;
        if (Array.isArray(itData)) {
          setItProcesses(itData);
          const placementProcesses = itData.filter(it => it.itCategory === 'Placement');
          if (placementProcesses.length > 0) {
            const uniqueProcesses = [];
            const seen = new Set();
            placementProcesses.forEach(p => {
              const pName = p.processName?.toUpperCase().trim();
              if (pName && !seen.has(pName)) {
                seen.add(pName);
                p.hrIncentiveAmount = globalIncentives?.[pName] || 0;
                uniqueProcesses.push(p);
              }
            });
            uniqueProcesses.sort((a, b) => a.processName.localeCompare(b.processName));

            combinedItJob = {
              id: 'combined-it-training',
              isCombinedItTraining: true,
              title: 'FIC IT Training & 100% Placement Programme',
              companyName: 'PAN India Opportunities',
              processes: uniqueProcesses
            };
          }
        }

        const allJobs = combinedItJob ? [combinedItJob, ...standardJobs] : standardJobs;

        // Attach partner incentives to jobs
        const mappedJobs = allJobs.map(job => {
          const pi = partnerIncentives.find(p => p.jobId === job.id) || {};
          if (job.isCombinedItTraining) {
            job.partnerProcessIncentives = pi.processIncentives || {};
          } else {
            job.partnerIncentiveFree = pi.freeJobIncentive || 0;
            job.partnerIncentivePaid = pi.paidJobIncentive || 0;
          }
          return job;
        });

        setJobs(mappedJobs);
      })
      .catch(err => console.error('Error fetching jobs:', err));
  }, [API_URL, currentUser.id, currentUser.parentHrId, isAgent]);

  const [copiedBanking, setCopiedBanking] = useState(false);
  const ficBankingTrainingLink = `${candidatePortalBaseUrl}?category=fic_banking_training&ref=${currentUser.referralCode}`;
  const getFicBankingBankLink = (comp) => `${candidatePortalBaseUrl}?category=fic_banking_training&bank=${encodeURIComponent(comp.id || comp.name)}&ref=${currentUser.referralCode}`;
  const getFicRoleLink = (job) => `${candidatePortalBaseUrl}?category=fic_banking_training&job=${encodeURIComponent(job.id || job._id)}&ref=${currentUser.referralCode}`;
  const getFicBankRoles = (comp) => {
    const compId = String(comp?.id || '').trim();
    const cn = String(comp?.name || '').toLowerCase().trim();
    const matchKey = cn.includes('mahindra finance')
      ? 'mahindra finance'
      : cn.includes('kotak')
        ? 'kotak'
        : cn.includes('aditya')
          ? 'aditya'
          : cn.includes('idfc')
            ? 'idfc'
            : cn.includes('fic hr')
              ? 'fic hr'
              : cn.split(' ')[0];
    return (directJobs || []).filter((j) => {
      if (compId && String(j.companyId || '') === compId) return true;
      const jc = String(j.companyName || '').toLowerCase();
      if (!jc || !matchKey) return false;
      if (cn.includes('mahindra finance')) return jc.includes('mahindra') && !jc.includes('kotak');
      if (cn.includes('kotak')) return jc.includes('kotak');
      if (cn.includes('hdfc life')) return jc.includes('hdfc') && jc.includes('life');
      if (cn.includes('hdfc bank')) return jc.includes('hdfc') && !jc.includes('life');
      return jc.includes(matchKey);
    });
  };
  const copyFicBankingLink = (comp = null) => {
    const url = comp ? getFicBankingBankLink(comp) : ficBankingTrainingLink;
    const key = comp ? `bank_${comp.id || comp.name}` : 'main';
    navigator.clipboard.writeText(url);
    setCopiedFicBankKey(key);
    showToast(comp ? `${comp.name} FIC Training link copied!` : 'FIC Banking Training referral link copied!');
    setTimeout(() => setCopiedFicBankKey(null), 2500);
  };
  const copyFicRoleLink = (job, comp) => {
    const url = getFicRoleLink(job);
    const key = `role_${job.id || job._id}`;
    navigator.clipboard.writeText(url);
    setCopiedFicBankKey(key);
    showToast(`${comp?.name || ''} — ${job.title} link copied!`);
    setTimeout(() => setCopiedFicBankKey(null), 2500);
  };
  const shareFicBankingOnWhatsApp = (comp = null) => {
    const url = comp ? getFicBankingBankLink(comp) : ficBankingTrainingLink;
    const text = comp
      ? `🏦 *FIC Banking Training — 100% Placement or Refund (${comp.name})*\n\n👉 *View ${comp.name} Program Roadmap & Apply:* ${url}`
      : `🏦 *FIC Banking Training — 100% Placement or Refund*\n\nExplore partner banks & apply directly:\n👉 ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };
  const shareFicRoleOnWhatsApp = (job, comp) => {
    const url = getFicRoleLink(job);
    const text = `🏦 *${comp?.name || job.companyName} — ${job.title}*\n\n👉 *View Paid Process & Apply Directly:* ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };
  const copyBankingLink = () => {
    navigator.clipboard.writeText(bankingReferralLink);
    setCopiedBanking(true);
    showToast('Banking Jobs referral link copied!');
    setTimeout(() => setCopiedBanking(false), 2500);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const [copiedEnqKey, setCopiedEnqKey] = useState(null);
  const [downloadingAllQrPdf, setDownloadingAllQrPdf] = useState(false);

  const downloadAllQrPdf = async () => {
    setDownloadingAllQrPdf(true);
    try {
      const { jsPDF } = await import('jspdf');
      const items = [
        { key: 'banking', title: 'Banking Job' },
        { key: 'fic_it', title: 'FIC IT Job' },
        { key: 'internship', title: 'Internship' },
        { key: 'it_course', title: 'IT Course' },
        { key: 'fic_hr', title: 'FIC HR Hiring' },
        { key: 'videos', title: 'Videos' }
      ];

      const fetchDataUrl = async (url) => {
        const res = await fetch(url);
        const blob = await res.blob();
        return await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      };

      const qrImages = await Promise.all(
        items.map(async (item) => {
          const targetUrl = `${candidatePortalBaseUrl}?category=${item.key}&mode=enquiry&ref=${currentUser.referralCode}`;
          const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&data=${encodeURIComponent(targetUrl)}`;
          const dataUrl = await fetchDataUrl(qrUrl);
          return { ...item, dataUrl };
        })
      );

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      doc.setFontSize(18);
      doc.setTextColor(15, 23, 42);
      doc.text('FIC RecruitPro - Enquiry QR Codes', 105, 16, { align: 'center' });

      doc.setFontSize(10.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`HR: ${currentUser?.name || ''}  |  Referral Code: ${currentUser?.referralCode || ''}`, 105, 23, { align: 'center' });

      const cardW = 84;
      const cardH = 78;
      const qrSize = 54;
      const startX = 16;
      const gapX = 10;
      const startY = 30;
      const gapY = 8;

      qrImages.forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = startX + col * (cardW + gapX);
        const y = startY + row * (cardH + gapY);

        doc.setDrawColor(203, 213, 225);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(x, y, cardW, cardH, 3, 3, 'FD');

        const qrX = x + (cardW - qrSize) / 2;
        const qrY = y + 5;
        doc.addImage(item.dataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

        doc.setFontSize(13);
        doc.setTextColor(15, 23, 42);
        doc.text(item.title, x + cardW / 2, qrY + qrSize + 8, { align: 'center' });

        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text('Scan to Enquire (No Registration Fee)', x + cardW / 2, qrY + qrSize + 14, { align: 'center' });
      });

      doc.save(`FIC-Enquiry-QR-Codes-${currentUser?.referralCode || 'HR'}.pdf`);
      if (typeof showToast === 'function') showToast('All QR Codes PDF downloaded!');
    } catch (err) {
      console.error('Error generating QR PDF:', err);
      if (typeof showToast === 'function') showToast('Failed to generate QR PDF', 'error');
    } finally {
      setDownloadingAllQrPdf(false);
    }
  };

  const downloadSingleLabeledQr = async (qrUrl, item) => {
    try {
      const res = await fetch(qrUrl);
      const blob = await res.blob();
      const imgUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 440;
        canvas.height = 510;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

        ctx.drawImage(img, 50, 36, 340, 340);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.title, canvas.width / 2, 425);

        ctx.fillStyle = '#64748b';
        ctx.font = '16px sans-serif';
        ctx.fillText(`Scan to Enquire  •  ${currentUser?.referralCode || ''}`, canvas.width / 2, 462);

        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `${item.key}-${currentUser?.referralCode || 'HR'}-qr.png`;
        a.click();
        URL.revokeObjectURL(imgUrl);
      };
      img.src = imgUrl;
    } catch {
      window.open(qrUrl, '_blank');
    }
  };

  const copyText = (text, label = 'Link', key = null) => {
    const fallbackCopy = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    if (key) {
      setCopiedEnqKey(key);
      setTimeout(() => setCopiedEnqKey(null), 2500);
    }
    if (typeof showToast === 'function') showToast(`${label} copied!`);
  };

  const shareOnWhatsApp = () => {
    const text = `Hey! Check out these amazing job openings at Forge India Connect: ${referralLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const [copiedJobId, setCopiedJobId] = useState(null);

  const copyJobReferralLink = (jobId) => {
    const url = `${candidatePortalBaseUrl}?job=${jobId}&ref=${currentUser.referralCode}`;
    navigator.clipboard.writeText(url);
    setCopiedJobId(jobId);
    showToast('Job referral link copied!');
    setTimeout(() => setCopiedJobId(null), 2500);
  };

  const shareJobOnWhatsApp = (job, procName = null) => {
    const jobId = job.id;
    const title = procName ? `${job.title} (${procName})` : job.title;
    const url = `${candidatePortalBaseUrl}?job=${jobId}&ref=${currentUser.referralCode}`;
    const text = `🔥 *Job Opening: ${title}*\n🏢 *Company:* ${job.companyName || 'Forge India Connect'}\n\n👉 *Apply here directly:* ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const copyItReferralLink = (itId) => {
    const url = `${candidatePortalBaseUrl}/?job=${itId}&ref=${currentUser.referralCode}`;
    navigator.clipboard.writeText(url);
    setCopiedItId(itId);
    showToast('IT Program referral link copied!');
    setTimeout(() => setCopiedItId(null), 2500);
  };

  const shareItOnWhatsApp = (proc) => {
    const url = `${candidatePortalBaseUrl}/?job=${proc.id}&ref=${currentUser.referralCode}`;
    const categoryLabel = proc.itCategory === 'Course' ? 'IT Course Certification' : proc.itCategory === 'Internship' ? 'Free IT Internship' : 'IT Training & 100% Placement Programme';
    const roleTitle = proc.role || 'Software Engineer Trainee';
    const track = proc.programTitle || proc.processName || '';
    const duration = proc.trainingPeriod || '6 Months';
    const stipend = (proc.stipend && proc.stipend !== '0') ? `\n💰 *Stipend:* ₹${proc.stipend}/month` : '';
    const salary = (proc.salary && proc.salary !== 'Not Applicable') ? `\n💼 *Salary Package:* ${proc.salary}` : '';

    const text = `🔥 *${categoryLabel}*\n🚀 *Role:* ${roleTitle}\n📚 *Track:* ${track}\n⏱️ *Duration:* ${duration}${stipend}${salary}\n\n👉 *View Details & Apply Here:* ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const toggleExpand = (appId) => {
    setExpandedApp(expandedApp === appId ? null : appId);
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (String(newAppStatus || '').toLowerCase().trim() === 'rejected') {
      const cleanRej = (rejectionReasonInput || adminNoteInput || '').trim();
      if (cleanRej.length < 2) {
        alert('Please enter a Rejection Reason before marking as Rejected.');
        return;
      }
    }
    try {
      setUploadingOffer(true);
      let uploadedOfferUrl = statusModalApp.offerLetterUrl || '';

      // Step 1: Upload PDF/image to Cloudinary → get permanent URL
      // MongoDB stores ONLY the URL, never the file content
      if (offerLetterFile) {
        try {
          const cldUrl = await uploadToCloudinary(offerLetterFile);
          if (typeof cldUrl === 'string' && cldUrl.trim()) {
            uploadedOfferUrl = cldUrl;
          }
        } catch (cldErr) {
          console.warn('Cloudinary upload failed, using base64 fallback:', cldErr.message);
          // Fallback: store as Data URL in MongoDB (not ideal, but always works)
          try {
            uploadedOfferUrl = await fileToBase64(offerLetterFile);
          } catch (b64Err) {
            console.error('File read failed:', b64Err);
          }
        }
      }

      // Prepare notes with [OFFER:...] metadata tag so EC2 MongoDB Atlas always retains it
      let finalAdminNotes = (adminNoteInput || '').trim();
      if (uploadedOfferUrl) {
        const offerTag = `[OFFER:${JSON.stringify({
          url: uploadedOfferUrl,
          ctc: offeredCtcInput || '',
          date: joiningDateInput || ''
        })}]`;
        if (finalAdminNotes.includes('[OFFER:')) {
          finalAdminNotes = finalAdminNotes.replace(/\[OFFER:.*?\]/, offerTag).trim();
        } else {
          finalAdminNotes = finalAdminNotes ? `${finalAdminNotes} ${offerTag}` : offerTag;
        }
      }

      const targetId = statusModalApp.id || statusModalApp._id;
      const cleanRejReason = String(newAppStatus || '').toLowerCase().trim() === 'rejected'
        ? (rejectionReasonInput || finalAdminNotes || '').trim()
        : '';
      const payload = {
        status: newAppStatus,
        adminNotes: finalAdminNotes || (cleanRejReason ? `Rejected: ${cleanRejReason}` : ''),
        rejectionReason: cleanRejReason,
        offerLetterUrl: uploadedOfferUrl,
        offeredCtc: offeredCtcInput,
        joiningDate: joiningDateInput,
        offerNotes: finalAdminNotes,
        uploadedBy: currentUser?.id || currentUser?._id || '',
        uploaderName: currentUser?.name || 'HR Executive',
        updatedBy: currentUser?.id || currentUser?._id || '',
        updatedByRole: currentUser?.role || 'hr',
        updatedByName: currentUser?.name || 'HR Executive'
      };

      // Step 2: Save URL to MongoDB via status update
      const res = await fetch(`${API_URL}/api/applications/${targetId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        // Step 3: Write to /api/offer-letters for repository sync
        if (offerLetterFile && uploadedOfferUrl) {
          try {
            await fetch(`${API_URL}/api/offer-letters`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                applicationId: targetId,
                offerLetterBase64: uploadedOfferUrl,
                joiningDate: joiningDateInput,
                offeredCtc: offeredCtcInput,
                notes: adminNoteInput,
                uploadedBy: currentUser?.id || currentUser?._id || '',
                uploaderName: currentUser?.name || 'HR Executive'
              })
            });
          } catch (postErr) {
            console.warn('Sync to /api/offer-letters:', postErr);
          }
        }

        // Optimistically update local application so button shows immediately
        setStats(prev => {
          if (!prev || !prev.applications) return prev;
          return {
            ...prev,
            applications: prev.applications.map(a => {
              if (String(a.id) === String(targetId) || String(a._id) === String(targetId)) {
                return {
                  ...a,
                  status: newAppStatus,
                  adminNotes: finalAdminNotes,
                  offerLetterUrl: uploadedOfferUrl,
                  offeredCtc: offeredCtcInput,
                  offerJoiningDate: joiningDateInput
                };
              }
              return a;
            })
          };
        });

        showToast('Status & Offer Letter updated successfully');
        setStatusModalApp(null);
        fetchStats();
      } else {
        showToast('Failed to update status', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error updating status', 'error');
    } finally {
      setUploadingOffer(false);
    }
  };

  const handleInterviewStatusChange = async (interviewId, newStatus) => {
    try {
      const res = await fetch(`${API_URL}/api/interviews/${interviewId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchInterviews();
        if (typeof fetchStats === 'function') fetchStats();
        showToast('Interview status updated');
      } else {
        showToast('Failed to update interview status', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error updating interview status', 'error');
    }
  };

  const handleSavePartnerIncentive = async () => {
    try {
      const sanitizedProcesses = {};
      Object.entries(partnerIncentiveForm.processIncentives || {}).forEach(([k, v]) => {
        sanitizedProcesses[k] = Number(v) || 0;
      });

      const payload = {
        hrId: currentUser.id,
        jobId: selectedJobForIncentive.id,
        freeJobIncentive: Number(partnerIncentiveForm.freeJobIncentive) || 0,
        paidJobIncentive: Number(partnerIncentiveForm.paidJobIncentive) || 0,
        processIncentives: sanitizedProcesses
      };
      const res = await fetch(`${API_URL}/api/partner-incentives`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showToast('Partner incentive saved successfully!');
        setShowPartnerIncentiveModal(false);
        // Refresh jobs to show updated partner incentives locally
        setJobs(prevJobs => prevJobs.map(j => {
          if (j.id === selectedJobForIncentive.id) {
            if (j.isCombinedItTraining) {
              return { ...j, partnerProcessIncentives: sanitizedProcesses };
            } else {
              return { ...j, partnerIncentiveFree: payload.freeJobIncentive, partnerIncentivePaid: payload.paidJobIncentive };
            }
          }
          return j;
        }));
      } else {
        showToast('Failed to save partner incentive', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error saving partner incentive', 'error');
    }
  };

  const handleAssignAgentIncentive = async (e) => {
    e.preventDefault();
    if (!agentIncentiveModalApp) return;
    setSavingAgentIncentive(true);
    try {
      // HR assigns incentive for an agent's application
      const res = await fetch(`${API_URL}/api/users/hr/${currentUser.id}/agent-incentives`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ applicationId: agentIncentiveModalApp.id, amount: Number(agentIncentiveInput) || 0 }],
          referralCode: agentIncentiveModalApp.referredBy
        })
      });
      if (res.ok) {
        showToast('Agent incentive assigned');
        setAgentIncentiveModalApp(null);
        setAgentIncentiveInput('');
        fetchStats();
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Failed to assign incentive', 'error');
      }
    } catch (err) {
      showToast('Error assigning incentive', 'error');
    } finally {
      setSavingAgentIncentive(false);
    }
  };

  const docSubmissionCount = useMemo(() => {
    if (!stats?.applications) return 0;
    return stats.applications.filter(a => isApplicationDocumentSubmitted(a, interviews)).length;
  }, [stats?.applications, interviews]);

  const docStageCounts = useMemo(() => {
    const counts = {};
    DOCUMENT_STAGE_STATUSES.forEach(st => { counts[st] = 0; });
    (stats?.applications || []).forEach(a => {
      DOCUMENT_STAGE_STATUSES.forEach(st => {
        if (matchesDocumentStage(a.status, st)) counts[st] += 1;
      });
    });
    return counts;
  }, [stats?.applications]);

  const enquiryApps = useMemo(() => {
    if (!stats?.applications) return [];
    return stats.applications.filter(app => String(app.status || '').toLowerCase() === 'enquiry' || app.isEnquiry);
  }, [stats?.applications]);

  const isPaid1499App = (app) => {
    if (!app) return false;
    if (Number(app.paymentAmount || 0) >= 1499) return true;
    if (app.isFicFlow === true) return true;
    const comp = String(app.companyName || '').toLowerCase();
    const title = String(app.jobTitle || '').toLowerCase();
    if (comp.includes('fic it') || comp.includes('fic training') || comp.includes('fic banking') || title.includes('fic training') || title.includes('100% placement')) {
      return true;
    }
    return false;
  };

  const paidAppliedCount = useMemo(() => {
    if (!stats?.applications) return 0;
    return stats.applications.filter(
      (app) => app.status !== 'Payment Pending' && String(app.status || '').toLowerCase() !== 'enquiry' && !app.isEnquiry && isPaid1499App(app)
    ).length;
  }, [stats?.applications]);

  // Filter Data
  const filteredApps = useMemo(() => {
    if (!stats?.applications) return [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    return stats.applications.filter(app => {
      // Exclude Payment Pending and Enquiry from Applied / Paid Applied tabs
      if (app.status === 'Payment Pending' || String(app.status || '').toLowerCase() === 'enquiry' || app.isEnquiry) return false;

      if (activeTab === 'paid_applied' && !isPaid1499App(app)) return false;
      if (activeTab === 'applied' && isPaid1499App(app)) return false;

      const matchesSearch = app.candidateName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (app.candidateMobile && app.candidateMobile.includes(searchTerm));
      let matchesStatus = true;
      if (statusFilter === 'Processing') {
        matchesStatus = !app.status || ['Applied', 'Shortlisted', 'Follow up'].includes(app.status);
      } else if (statusFilter === 'Document Submission' || statusFilter === 'Document Submitted') {
        matchesStatus = isApplicationDocumentSubmitted(app, interviews);
      } else if (DOCUMENT_STAGE_STATUSES.some(st => st.toLowerCase() === String(statusFilter || '').toLowerCase().trim())) {
        matchesStatus = matchesDocumentStage(app.status, statusFilter);
      } else if (statusFilter === 'Selected') {
        matchesStatus = isApplicationSelected(app);
      } else if (statusFilter === 'Closed') {
        matchesStatus = isApplicationClosed(app);
      } else if (statusFilter !== 'All') {
        const sLow = String(app.status || '').toLowerCase().trim();
        const fLow = String(statusFilter || '').toLowerCase().trim();
        matchesStatus = fLow === 'joined in cracket training'
          ? (sLow === 'joined in cracket training' || sLow === 'joined in cracked training')
          : sLow === fLow;
      }

      let matchesDate = true;
      if (dateFilter !== 'All' && app.appliedAt) {
        const appDate = new Date(app.appliedAt);
        const appDateMidnight = new Date(appDate.getFullYear(), appDate.getMonth(), appDate.getDate()).getTime();

        if (dateFilter === 'Today') {
          matchesDate = appDateMidnight === today;
        } else if (dateFilter === 'Yesterday') {
          const yesterday = today - 86400000;
          matchesDate = appDateMidnight === yesterday;
        } else if (dateFilter === 'Last 7 Days') {
          const sevenDaysAgo = today - (7 * 86400000);
          matchesDate = appDateMidnight >= sevenDaysAgo;
        } else if (dateFilter === 'This Month') {
          matchesDate = appDate.getMonth() === now.getMonth() && appDate.getFullYear() === now.getFullYear();
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    }).sort((a, b) => {
      const tb = new Date(b.appliedAt || b.createdAt || 0).getTime() || 0;
      const ta = new Date(a.appliedAt || a.createdAt || 0).getTime() || 0;
      return tb - ta;
    });
  }, [stats, searchTerm, statusFilter, dateFilter, activeTab]);

  const recentIncentiveApps = useMemo(() => {
    if (!stats || !stats.applications) return [];
    return [...stats.applications]
      .filter(app => app.status !== 'Rejected')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [stats]);

  const { totalIncentiveAmount, upcomingIncentiveAmount, upcomingCount } = useMemo(() => {
    if (isSalaryHr) {
      return { totalIncentiveAmount: 0, upcomingIncentiveAmount: 0, upcomingCount: 0 };
    }
    let total = 0;
    let upcoming = 0;
    let upcomingCnt = 0;

    if (stats && stats.applications && jobs.length > 0) {
      stats.applications.forEach(app => {
        let amt = currentUser.role === 'agent' ? app.agentIncentiveAmount : app.incentiveAmount;
        if (!Number(amt)) {
          let job = jobs.find(j => j.id === app.jobId);
          if (!job) {
            job = jobs.find(j =>
              (j.title || '').trim().toLowerCase() === (app.jobTitle || '').trim().toLowerCase() &&
              (j.companyName || '').trim().toLowerCase() === (app.companyName || '').trim().toLowerCase()
            );
          }
          if (job) {
            const isPaid = Number(app.paymentAmount) >= 1499 || job.isFicFlow;
            if (currentUser.role === 'agent') {
              amt = isPaid ? (Number(job.partnerIncentivePaid) || 0) : (Number(job.partnerIncentiveFree) || 0);
            } else {
              amt = isPaid ? (Number(job.hrIncentivePaid) || 0) : (Number(job.hrIncentiveFree) || 0);
            }
          }
        }
        const val = Number(amt) || 0;

        const isClosed = isCandidateClosedForIncentive(app);
        const isRejected = ['Rejected', 'Not Interested'].includes(app.status);

        if (isClosed) {
          total += val;
        } else if (!isRejected) {
          upcoming += val;
          upcomingCnt += 1;
        }
      });
    }
    return { totalIncentiveAmount: total, upcomingIncentiveAmount: upcoming, upcomingCount: upcomingCnt };
  }, [stats, jobs, currentUser.role, isSalaryHr]);

  const verticalApps = recentIncentiveApps.slice(0, visibleAlertsCount);

  // Analytics Data
  const chartData = useMemo(() => {
    if (!stats?.applications) return [];
    const dateCounts = {};
    [...stats.applications].reverse().forEach(app => {
      const date = new Date(app.appliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      dateCounts[date] = (dateCounts[date] || 0) + 1;
    });

    const dataArray = Object.keys(dateCounts).map(date => ({
      name: date,
      timestamp: new Date(date).getTime(),
      Candidates: dateCounts[date]
    })).sort((a, b) => a.timestamp - b.timestamp);

    return dataArray.map(({ name, Candidates }) => ({ name, Candidates })).slice(-7);
  }, [stats]);

  // Export CSV
  const exportToCSV = () => {
    if (!filteredApps.length) return;
    const headers = ['Name', 'Mobile', 'Email', 'City', 'Experience', 'Job Title', 'Company', 'Status', 'Applied At'];
    const rows = filteredApps.map(app => [
      app.candidateName,
      app.candidateMobile || 'N/A',
      app.candidateEmail || 'N/A',
      app.candidateLocation || 'N/A',
      app.candidateExperience || 'N/A',
      app.jobTitle,
      app.companyName,
      app.status,
      new Date(app.appliedAt).toLocaleDateString('en-IN')
    ]);

    const csvContent = [headers, ...rows].map(e => e.map(item => `"${item}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Candidates_Export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const recentNotifications = useMemo(() => {
    if (!stats?.applications) return [];
    return stats.applications.slice(0, 3).map(app => ({
      id: app.id,
      text: `${app.candidateName} just applied for ${app.jobTitle}!`,
      time: new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    }));
  }, [stats]);

  const getStatusBadge = (status, app = null) => {
    const s = (status || '').toLowerCase();
    if (isCandidateSelected(s) || (app && isCandidateSelected(app.status))) {
      return <FicClosedSeal app={app || { status }} isTable={true} />;
    }
    if (status === 'Applied') return <span style={{ color: '#0f172a', background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>Applied</span>;
    if (status === 'Shortlisted') return <span style={{ color: '#047857', background: '#d1fae5', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>Shortlisted</span>;
    if (status === 'Interview Scheduled') return <span style={{ color: '#1d4ed8', background: '#dbeafe', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>Interview Scheduled</span>;
    if (status === 'Joined Manipal') return <span style={{ color: '#047857', background: '#dcfce7', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700, border: '1px solid #86efac' }}>🎓 Joined Manipal</span>;
    if (status === 'Selected' || status === 'Converted') return <span style={{ color: '#047857', background: '#ecfdf5', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #10b981' }}>{status}</span>;
    if (status === 'L1 Selected' || status === 'L2 Selected') return <span style={{ color: '#1d4ed8', background: '#eff6ff', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #bfdbfe' }}>🎯 {status}</span>;
    if (s.includes('drop')) return <span style={{ color: '#c2410c', background: '#fff7ed', border: '1px solid #fdba74', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>⚠️ {status}</span>;
    if (status === 'Rejected' || status === 'Not Interested') return <span style={{ color: '#be123c', background: '#ffe4e6', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>{status}</span>;
    if (status === 'Follow up') return <span style={{ color: '#b45309', background: '#fef3c7', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>Follow up</span>;
    return <span style={{ color: '#475569', background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>{status}</span>;
  };

  return (
    <div className="admin-layout animate-fade">

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen && setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`admin-sidebar ${sidebarOpen ? 'mobile-open' : ''}`} style={{ padding: '1.5rem 1rem' }}>
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ color: 'white', fontSize: '1.1rem', marginBottom: '4px' }}>
            {isWfhUser ? '🏠 Work From HR' : `${roleLabel} Workspace`}
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: 0 }}>
            {isWfhUser && currentUser?.branch ? `Branch: ${currentUser.branch}` : 'Manage your referrals'}
          </p>
        </div>

        <div className="sidebar-nav" style={{ display: 'flex', flexDirection: window.innerWidth > 768 ? 'column' : 'row', gap: '0.5rem', overflowX: 'auto', paddingBottom: window.innerWidth > 768 ? '0' : '0.5rem' }}>
          <button className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => { setActiveTab('overview'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <LayoutDashboard size={18} /><span>Overview</span>
          </button>

          <button className={`nav-item ${activeTab === 'job_openings' ? 'active' : ''}`} onClick={() => { setActiveTab('job_openings'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <Briefcase size={18} /><span>Bank Jobs ({directJobs.length || 14})</span>
          </button>

          <button className={`nav-item ${activeTab === 'it_programs' ? 'active' : ''}`} onClick={() => { setActiveTab('it_programs'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <GraduationCap size={18} /><span>IT Jobs ({itProcesses.length || 29})</span>
          </button>

          <button className={`nav-item ${activeTab === 'applied' ? 'active' : ''}`} onClick={() => { setActiveTab('applied'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <Users size={18} /><span>Applied</span>
          </button>

          {!isAgent && (
            <button
              className={`nav-item ${activeTab === 'daily_report' ? 'active' : ''}`}
              onClick={() => { setActiveTab('daily_report'); setSidebarOpen && setSidebarOpen(false); }}
              style={{
                whiteSpace: 'nowrap',
                background: activeTab === 'daily_report' ? 'rgba(124, 58, 237, 0.14)' : undefined,
                color: activeTab === 'daily_report' ? '#7c3aed' : undefined,
                fontWeight: activeTab === 'daily_report' ? 700 : undefined
              }}
            >
              <FileText size={18} color={activeTab === 'daily_report' ? '#7c3aed' : undefined} />
              <span>Daily &amp; Monthly Report 📝</span>
            </button>
          )}

          <button
            className={`nav-item ${activeTab === 'paid_applied' ? 'active' : ''}`}
            onClick={() => { setActiveTab('paid_applied'); setSidebarOpen && setSidebarOpen(false); }}
            style={{
              whiteSpace: 'nowrap',
              background: activeTab === 'paid_applied' ? 'rgba(217, 119, 6, 0.16)' : undefined,
              color: activeTab === 'paid_applied' ? '#f59e0b' : undefined,
              fontWeight: activeTab === 'paid_applied' ? 700 : undefined
            }}
          >
            <CreditCard size={18} color={activeTab === 'paid_applied' ? '#f59e0b' : undefined} />
            <span>Paid Applied ({paidAppliedCount})</span>
          </button>

          <button className={`nav-item ${activeTab === 'enquiries' ? 'active' : ''}`} onClick={() => { setActiveTab('enquiries'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <Send size={18} /><span>Enquiry ({enquiryApps.length})</span>
          </button>

          {Boolean(currentUser?.canAccessQrCode || stats?.canAccessQrCode) && (
            <button className={`nav-item ${activeTab === 'qr_code' ? 'active' : ''}`} onClick={() => { setActiveTab('qr_code'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
              <ExternalLink size={18} /><span>QR Code</span>
            </button>
          )}

          {Boolean(currentUser?.canAccessEnquiryLink || stats?.canAccessEnquiryLink) && (
            <button className={`nav-item ${activeTab === 'enquiry_link' ? 'active' : ''}`} onClick={() => { setActiveTab('enquiry_link'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
              <Copy size={18} /><span>Enquiry Link</span>
            </button>
          )}

          <button className={`nav-item ${activeTab === 'offer_letters' ? 'active' : ''}`} onClick={() => { setActiveTab('offer_letters'); if (setSidebarOpen) setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <FileText size={18} /><span>Offer Letters 📄</span>
          </button>

          <button className={`nav-item ${activeTab === 'interviews' ? 'active' : ''}`} onClick={() => { setActiveTab('interviews'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <CalendarDays size={18} /><span>Interviews</span>
          </button>

          <button id="hr-agents-tab" className={`nav-item ${activeTab === 'agents' ? 'active' : ''}`} onClick={() => { setActiveTab('agents'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <UserCog size={18} /><span>{isAgent ? 'My Partners' : 'Partners'}</span>
          </button>

          {!isSalaryHr && (
            <>
              <button className={`nav-item ${activeTab === 'jobs' ? 'active' : ''}`} onClick={() => { setActiveTab('jobs'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
                <Award size={18} /><span>Incentive Slot</span>
              </button>

              <button className={`nav-item ${activeTab === 'incentives' ? 'active' : ''}`} onClick={() => { setActiveTab('incentives'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
                <Gift size={18} /><span>Incentives</span>
              </button>

              <button className={`nav-item ${activeTab === 'wallet' ? 'active' : ''}`} onClick={() => { setActiveTab('wallet'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
                <Wallet size={18} /><span>My Wallet 💼</span>
              </button>
            </>
          )}

          {!isAgent && (
            <>
              <button
                className={`nav-item ${activeTab === 'attendance' ? 'active' : ''}`}
                onClick={() => { setActiveTab('attendance'); setSidebarOpen && setSidebarOpen(false); }}
                style={{
                  whiteSpace: 'nowrap',
                  background: activeTab === 'attendance' ? 'rgba(37, 99, 235, 0.14)' : undefined,
                  color: activeTab === 'attendance' ? '#2563eb' : undefined,
                  fontWeight: activeTab === 'attendance' ? 700 : undefined
                }}
              >
                <Clock size={18} color={activeTab === 'attendance' ? '#2563eb' : undefined} />
                <span>Login / Attendance ⏰</span>
              </button>

              <button
                className={`nav-item ${activeTab === 'salary' ? 'active' : ''}`}
                onClick={() => { setActiveTab('salary'); setSidebarOpen && setSidebarOpen(false); }}
                style={{
                  whiteSpace: 'nowrap',
                  background: activeTab === 'salary' ? 'rgba(5, 150, 105, 0.14)' : undefined,
                  color: activeTab === 'salary' ? '#059669' : undefined,
                  fontWeight: activeTab === 'salary' ? 700 : undefined
                }}
              >
                <DollarSign size={18} color={activeTab === 'salary' ? '#059669' : undefined} />
                <span>Salary Calculation 💰</span>
              </button>

              <button
                className={`nav-item ${activeTab === 'expenses' ? 'active' : ''}`}
                onClick={() => { setActiveTab('expenses'); setSidebarOpen && setSidebarOpen(false); }}
                style={{
                  whiteSpace: 'nowrap',
                  background: activeTab === 'expenses' ? 'rgba(234, 88, 12, 0.14)' : undefined,
                  color: activeTab === 'expenses' ? '#ea580c' : undefined,
                  fontWeight: activeTab === 'expenses' ? 700 : undefined
                }}
              >
                <Receipt size={18} color={activeTab === 'expenses' ? '#ea580c' : undefined} />
                <span>Office Expenses 🧾</span>
              </button>
            </>
          )}

          {Boolean(isFollowUpAssigned || currentUser?.isFollowUpHr) && (
            <button
              className={`nav-item ${activeTab === 'follow_ups' ? 'active' : ''}`}
              onClick={() => { setActiveTab('follow_ups'); setSidebarOpen && setSidebarOpen(false); }}
              style={{
                whiteSpace: 'nowrap',
                background: activeTab === 'follow_ups' ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.15) 100%)' : 'transparent',
                color: activeTab === 'follow_ups' ? '#059669' : '#10b981',
                fontWeight: 700
              }}
            >
              <Headphones size={18} color={activeTab === 'follow_ups' ? '#059669' : '#10b981'} />
              <span>Follow-up Central 🎧</span>
            </button>
          )}
          {!isAgent && (
            <>
              <button className={`nav-item ${activeTab === 'this_month_target' ? 'active' : ''}`} onClick={() => { setActiveTab('this_month_target'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap', background: activeTab === 'this_month_target' ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.16) 0%, rgba(234, 88, 12, 0.14) 100%)' : 'transparent', color: activeTab === 'this_month_target' ? '#2563eb' : undefined, fontWeight: activeTab === 'this_month_target' ? 700 : undefined }}>
                <Target size={18} color={activeTab === 'this_month_target' ? '#2563eb' : '#f59e0b'} /><span>This Month Target 🎯</span>
              </button>
              <button className={`nav-item ${activeTab === 'offers_targets' ? 'active' : ''}`} onClick={() => { setActiveTab('offers_targets'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap', background: activeTab === 'offers_targets' ? 'linear-gradient(135deg, rgba(234, 88, 12, 0.15) 0%, rgba(245, 158, 11, 0.15) 100%)' : 'transparent', color: activeTab === 'offers_targets' ? '#ea580c' : undefined }}>
                <Target size={18} color={activeTab === 'offers_targets' ? '#ea580c' : undefined} /><span>Offers & Targets 🔥</span>
              </button>
            </>
          )}

          <button
            className={`nav-item ${activeTab === 'bank_proof' ? 'active' : ''}`}
            onClick={() => { setActiveTab('bank_proof'); setSidebarOpen && setSidebarOpen(false); }}
            style={{
              whiteSpace: 'nowrap',
              background: activeTab === 'bank_proof' ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.15) 0%, rgba(3, 105, 161, 0.15) 100%)' : 'transparent',
              color: activeTab === 'bank_proof' ? '#0284c7' : undefined,
              fontWeight: activeTab === 'bank_proof' ? 700 : undefined
            }}
          >
            <CreditCard size={18} color={activeTab === 'bank_proof' ? '#0284c7' : undefined} />
            <span>Bank Proof 💳</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'tl_benefit' ? 'active' : ''}`}
            onClick={() => { setActiveTab('tl_benefit'); setSidebarOpen && setSidebarOpen(false); }}
            style={{
              whiteSpace: 'nowrap',
              background: activeTab === 'tl_benefit' ? 'linear-gradient(135deg, rgba(217, 119, 6, 0.15) 0%, rgba(245, 158, 11, 0.15) 100%)' : 'transparent',
              color: activeTab === 'tl_benefit' ? '#d97706' : undefined,
              fontWeight: activeTab === 'tl_benefit' ? 700 : undefined
            }}
          >
            <Crown size={18} color={activeTab === 'tl_benefit' ? '#d97706' : '#f59e0b'} />
            <span>Team Leader Benefit 👑</span>
          </button>

          {!isAgent && (
            <button
              className={`nav-item ${activeTab === 'ads' ? 'active' : ''}`}
              onClick={() => { setActiveTab('ads'); setSidebarOpen && setSidebarOpen(false); }}
              style={{
                whiteSpace: 'nowrap',
                background: activeTab === 'ads' ? 'linear-gradient(135deg, rgba(234, 88, 12, 0.12) 0%, rgba(249, 115, 22, 0.12) 100%)' : 'transparent',
                color: activeTab === 'ads' ? '#ea580c' : undefined,
                fontWeight: activeTab === 'ads' ? 700 : undefined
              }}
            >
              <Megaphone size={18} color={activeTab === 'ads' ? '#ea580c' : '#f97316'} />
              <span>Ads & Campaigns 📢</span>
            </button>
          )}

          <button className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => { setActiveTab('settings'); setSidebarOpen && setSidebarOpen(false); }} style={{ whiteSpace: 'nowrap' }}>
            <Settings size={18} /><span>Settings</span>
          </button>

          {onLogout && (
            <button
              className="nav-item logout-nav-item"
              onClick={() => {
                setSidebarOpen && setSidebarOpen(false);
                onLogout();
              }}
              style={{
                marginTop: '1.25rem',
                borderTop: '1px solid rgba(255,255,255,0.1)',
                paddingTop: '0.85rem',
                color: '#ef4444',
                whiteSpace: 'nowrap',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <LogOut size={18} /><span>Logout</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="admin-main" style={{ flex: 1, padding: window.innerWidth > 768 ? '2rem' : '0.5rem' }}>

        {/* Header with Notifications */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.8rem', color: '#0f172a' }}>
              {activeTab === 'overview'
                ? `Welcome, ${currentUser.name}!`
                : activeTab === 'this_month_target'
                  ? 'Advertisement & This Month Target 🎯'
                  : activeTab === 'offers_targets'
                    ? 'Offers & Targets Hub 🎯'
                    : activeTab === 'job_openings'
                      ? 'Bank Jobs & Referral Links'
                      : activeTab === 'it_programs'
                        ? 'IT Jobs & Referral Links'
                        : activeTab === 'jobs'
                          ? 'Incentive Slot'
                          : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </h2>
            <p style={{ color: '#64748b' }}>Here is your personal {roleLabel} Dashboard.</p>
          </div>

          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              style={{ background: 'white', border: pendingCallRequests.length > 0 ? '2px solid #ef4444' : '1px solid #e2e8f0', borderRadius: '50%', padding: '10px', cursor: 'pointer', position: 'relative' }}
            >
              <Bell size={20} color={pendingCallRequests.length > 0 ? '#ef4444' : '#64748b'} />
              {(pendingCallRequests.length + recentNotifications.length) > 0 && (
                <span style={{ position: 'absolute', top: '-4px', right: '-4px', background: '#ef4444', color: 'white', fontSize: '0.68rem', padding: '2px 6px', borderRadius: '10px', fontWeight: 'bold' }}>
                  {pendingCallRequests.length > 0 ? pendingCallRequests.length : recentNotifications.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div style={{ position: 'absolute', right: 0, top: '46px', background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', width: '340px', maxWidth: '90vw', boxShadow: '0 12px 28px rgba(0,0,0,0.15)', zIndex: 50, overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0, fontSize: '0.9rem', color: '#0f172a' }}>
                    Notifications {pendingCallRequests.length > 0 ? `(${pendingCallRequests.length} Call Requests)` : ''}
                  </h4>
                  <X size={16} color="#64748b" cursor="pointer" onClick={() => setShowNotifications(false)} />
                </div>
                <div style={{ padding: '8px', maxHeight: '380px', overflowY: 'auto' }}>
                  {pendingCallRequests.length > 0 && (
                    <div style={{ marginBottom: '8px' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#dc2626', textTransform: 'uppercase', padding: '4px 8px' }}>
                        📞 Candidate Call Requests ({pendingCallRequests.length})
                      </div>
                      {pendingCallRequests.map((req) => (
                        <div key={req.id} style={{ padding: '10px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', marginBottom: '6px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                            <div>
                              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                                {req.candidateName} {req.applicationNumber ? `(${req.applicationNumber})` : ''}
                              </div>
                              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '2px' }}>
                                {req.jobTitle}{req.companyName ? ` • ${req.companyName}` : ''}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                📱 {req.candidateMobile || 'N/A'} • {new Date(req.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                            {req.candidateMobile && (
                              <a
                                href={`tel:${req.candidateMobile}`}
                                style={{ flex: 1, textAlign: 'center', background: '#2563eb', color: 'white', fontSize: '0.75rem', fontWeight: 700, padding: '5px 8px', borderRadius: '6px', textDecoration: 'none' }}
                              >
                                📞 Call
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleResolveCallRequest(req.id)}
                              disabled={resolvingCallReqId === req.id}
                              style={{ flex: 1, background: '#10b981', color: 'white', border: 'none', fontSize: '0.75rem', fontWeight: 700, padding: '5px 8px', borderRadius: '6px', cursor: 'pointer' }}
                            >
                              {resolvingCallReqId === req.id ? 'Saving...' : '✅ Mark Called'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {recentNotifications.length === 0 && pendingCallRequests.length === 0 ? (
                    <div style={{ padding: '1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>No recent notifications</div>
                  ) : (
                    recentNotifications.map((notif, idx) => (
                      <div key={idx} style={{ padding: '10px', display: 'flex', gap: '12px', borderBottom: idx !== recentNotifications.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                        <div style={{ background: '#ecfdf5', color: '#10b981', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Users size={16} />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.85rem', color: '#334155', fontWeight: 500 }}>{notif.text}</div>
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '4px' }}>{notif.time}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Check-In / Check-Out / Break / Lunch Bar (Overview / Home Tab Only) */}
        {!isAgent && activeTab === 'overview' && (
          <QuickAttendanceBar
            API_URL={API_URL}
            currentUser={currentUser}
            showToast={showToast}
            onOpenFullAttendance={() => setActiveTab('attendance')}
          />
        )}

        {activeTab === 'agents' && !isAgent && (
          <AgentsManager
            API_URL={API_URL}
            currentUser={currentUser}
            candidatePortalBaseUrl={candidatePortalBaseUrl}
            showToast={showToast}
          />
        )}

        {activeTab === 'agents' && isAgent && (
          <SubAgentsManager
            API_URL={API_URL}
            currentUser={currentUser}
            candidatePortalBaseUrl={candidatePortalBaseUrl}
            showToast={showToast}
          />
        )}

        {activeTab === 'offer_letters' && (
          <OfferLettersManager
            API_URL={API_URL}
            currentUser={currentUser}
            hrApplications={stats?.applications || []}
            onUpdateApplication={(updatedApp) => {
              setStats(prev => ({
                ...prev,
                applications: (prev?.applications || []).map(a =>
                  (String(a.id) === String(updatedApp.id) || String(a._id) === String(updatedApp._id))
                    ? { ...a, ...updatedApp }
                    : a
                )
              }));
            }}
          />
        )}

        {activeTab === 'follow_ups' && (
          <FollowUpCentralManager
            API_URL={API_URL}
            currentUser={currentUser}
          />
        )}

        {!isSalaryHr && activeTab === 'wallet' && (
          <PartnerWalletManager
            API_URL={API_URL}
            currentUser={currentUser}
            showToast={showToast}
          />
        )}

        {!isAgent && activeTab === 'this_month_target' && (
          <HrMonthlyTargetView
            API_URL={API_URL}
            currentUser={currentUser}
            onBack={() => {
              setActiveTab('overview');
              window.history.pushState(null, '', '#overview');
            }}
          />
        )}

        {!isAgent && (activeTab === 'offers_targets' || activeTab.startsWith('offers_targets')) && (
          <OffersAndTargetsView
            API_URL={API_URL}
            currentUser={currentUser}
            candidatePortalBaseUrl={candidatePortalBaseUrl}
            referralLink={referralLink}
            applications={stats?.applications || []}
            directJobs={directJobs || []}
            onBack={() => {
              setActiveTab('overview');
              window.history.pushState(null, '', '#overview');
            }}
            onNavigateTab={(tab) => setActiveTab(tab)}
            showToast={showToast}
          />
        )}

        {activeTab === 'bank_proof' && (
          <BankProofHrView
            API_URL={API_URL}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'tl_benefit' && (
          <TeamLeaderBenefitView onBack={() => setActiveTab('overview')} />
        )}

        {!isAgent && (activeTab === 'attendance' || activeTab === 'salary') && (
          <HrAttendanceSalaryManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole={isWfhUser ? 'wfh_hr' : 'hr'}
            defaultSection={activeTab}
          />
        )}

        {!isAgent && activeTab === 'expenses' && (
          <OfficeExpensesManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole={isWfhUser ? 'wfh_hr' : 'hr'}
            branch={currentUser?.branch || ''}
          />
        )}

        {!isAgent && activeTab === 'daily_report' && (
          <HrDailyReportManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole={isWfhUser ? 'wfh_hr' : 'hr'}
          />
        )}

        {activeTab === 'overview' && (
          <div className="animate-fade">

            {/* Live Candidate Call Request Notification Banner */}
            {pendingCallRequests.length > 0 && (
              <div
                style={{
                  marginBottom: '1.25rem',
                  background: 'linear-gradient(135deg, #fff1f2 0%, #fef2f2 100%)',
                  border: '1.5px solid #fca5a5',
                  borderRadius: '14px',
                  padding: '1rem 1.25rem',
                  boxShadow: '0 6px 18px rgba(239, 68, 68, 0.12)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ background: '#ef4444', color: 'white', width: '32px', height: '32px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                      📞
                    </span>
                    <div>
                      <h4 style={{ margin: 0, color: '#991b1b', fontSize: '1rem', fontWeight: 800 }}>
                        Candidate Call Requests ({pendingCallRequests.length} Pending)
                      </h4>
                      <p style={{ margin: 0, color: '#b91c1c', fontSize: '0.78rem' }}>
                        Candidates pressed Call Request on Status Portal — call them & mark as Called.
                      </p>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
                  {pendingCallRequests.map((req) => (
                    <div
                      key={req.id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #fecaca',
                        borderRadius: '10px',
                        padding: '0.85rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>{req.candidateName}</strong>
                          {req.applicationNumber && (
                            <span style={{ background: '#eff6ff', color: '#1d4ed8', fontSize: '0.72rem', fontWeight: 700, padding: '2px 7px', borderRadius: '6px' }}>
                              {req.applicationNumber}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '3px' }}>
                          {req.jobTitle}{req.companyName ? ` • ${req.companyName}` : ''}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                          📱 <strong>{req.candidateMobile || 'N/A'}</strong> • {new Date(req.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                        {req.candidateMobile && (
                          <a
                            href={`tel:${req.candidateMobile}`}
                            style={{
                              flex: 1,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '5px',
                              background: '#2563eb',
                              color: '#ffffff',
                              padding: '7px 10px',
                              borderRadius: '8px',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              textDecoration: 'none'
                            }}
                          >
                            <Phone size={13} /> Call
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleResolveCallRequest(req.id)}
                          disabled={resolvingCallReqId === req.id}
                          style={{
                            flex: 1,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            background: resolvingCallReqId === req.id ? '#94a3b8' : '#10b981',
                            color: '#ffffff',
                            border: 'none',
                            padding: '7px 10px',
                            borderRadius: '8px',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: resolvingCallReqId === req.id ? 'not-allowed' : 'pointer'
                          }}
                        >
                          <Check size={14} /> {resolvingCallReqId === req.id ? 'Updating...' : 'Mark Called'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Per-HR Branch Spotlight Carousel (Own Profile First, Then Branch Teammates) */}
            {!isAgent && (
              <>
                <HrAdvertisementBanner API_URL={API_URL} currentUser={currentUser} />
                <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', borderRadius: '14px', padding: '0.9rem 1.25rem', border: '1px solid rgba(250, 204, 21, 0.35)', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.14)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#ffffff' }}>
                    <span style={{ fontSize: '1.35rem' }}>🎯</span>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: '0.98rem', color: '#fde047' }}>This Month Target</div>
                      <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>View Admin&apos;s per-HR target &amp; all Bank-wise / Job-wise monthly targets</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('this_month_target')}
                    style={{
                      background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '9px 18px',
                      borderRadius: '10px',
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(234, 88, 12, 0.35)',
                    }}
                  >
                    This Month Target →
                  </button>
                </div>
                <HrProfileSpotlightCarousel hrs={hrs} allApplications={allApplications} currentUser={currentUser} />
              </>
            )}

            {/* MY TEAM LEADER (THIS WEEK: MON - SAT) CARD - HR ONLY */}
            {!isAgent && (() => {
              const myHr = hrs.find(h =>
                (currentUser?.id && h.id === currentUser.id) ||
                (currentUser?.referralCode && String(h.referralCode || '').toLowerCase() === String(currentUser.referralCode || '').toLowerCase())
              );
              const tlName = stats?.teamLeader?.name || myHr?.teamLeaderName || '';
              if (isWfhUser && !tlName) return null;
              const tlBranch = stats?.teamLeader?.branch || myHr?.teamLeaderBranch || myHr?.branch || currentUser?.branch || '';
              const tlMobile = stats?.teamLeader?.mobile || myHr?.teamLeaderMobile || '';
              const matchedTlHr = tlName ? hrs.find(h => {
                const hn = String(h.name || '').toLowerCase().trim();
                const tn = String(tlName || '').toLowerCase().trim();
                return h.profilePhoto && (hn === tn || hn.startsWith(tn + ' ') || tn.startsWith(hn + ' '));
              }) : null;
              const tlPhoto = stats?.teamLeader?.profilePhoto || myHr?.teamLeaderPhoto || matchedTlHr?.profilePhoto || '';
              const tlHistory = (Array.isArray(stats?.tlHistory) && stats.tlHistory.length > 0)
                ? stats.tlHistory
                : (Array.isArray(myHr?.tlHistory) ? myHr.tlHistory : []);
              const weekInfo = getMonToSatWeekRange(new Date());

              return (
                <div style={{
                  marginBottom: '1.75rem',
                  background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #1d4ed8 100%)',
                  borderRadius: '16px',
                  padding: '1.15rem 1.5rem',
                  color: '#ffffff',
                  boxShadow: '0 8px 24px -4px rgba(30, 58, 138, 0.3)',
                  border: '1px solid rgba(255, 255, 255, 0.18)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                      <div style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '14px',
                        background: tlPhoto ? '#ffffff' : 'rgba(255, 255, 255, 0.18)',
                        border: '2px solid rgba(250, 204, 21, 0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.4rem',
                        fontWeight: 800,
                        color: '#fef08a',
                        overflow: 'hidden',
                        flexShrink: 0
                      }}>
                        {tlPhoto ? (
                          <img src={tlPhoto} alt={tlName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          '👑'
                        )}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', color: '#bfdbfe' }}>
                            This Week's Team Leader (Mon – Sat)
                          </span>
                          {tlBranch && (
                            <span style={{
                              background: 'rgba(16, 185, 129, 0.22)',
                              border: '1px solid rgba(52, 211, 153, 0.5)',
                              color: '#a7f3d0',
                              padding: '2px 8px',
                              borderRadius: '20px',
                              fontSize: '0.72rem',
                              fontWeight: 700
                            }}>
                              📍 {tlBranch} Team
                            </span>
                          )}
                          <span style={{
                            background: 'rgba(250, 204, 21, 0.2)',
                            border: '1px solid rgba(250, 204, 21, 0.45)',
                            color: '#fef08a',
                            padding: '2px 8px',
                            borderRadius: '20px',
                            fontSize: '0.72rem',
                            fontWeight: 800
                          }}>
                            📅 {weekInfo.label}
                          </span>
                        </div>
                        <div style={{ fontSize: '1.22rem', fontWeight: 900, marginTop: '4px', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <span>{tlName || 'Not Assigned Yet'}</span>
                          {tlMobile && (
                            <a
                              href={`tel:${tlMobile}`}
                              style={{
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                color: '#0f172a',
                                background: '#ffffff',
                                padding: '3px 10px',
                                borderRadius: '20px',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              📞 {tlMobile}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {tlHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowTlHistory(prev => !prev)}
                        style={{
                          background: 'rgba(255, 255, 255, 0.16)',
                          border: '1px solid rgba(255, 255, 255, 0.3)',
                          color: '#ffffff',
                          padding: '7px 14px',
                          borderRadius: '10px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        🕒 {showTlHistory ? 'Hide' : 'Past'} Weekly TLs ({tlHistory.length})
                      </button>
                    )}
                  </div>

                  {showTlHistory && tlHistory.length > 0 && (
                    <div style={{
                      marginTop: '12px',
                      paddingTop: '12px',
                      borderTop: '1px solid rgba(255, 255, 255, 0.18)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}>
                      {tlHistory.slice(0, 8).map((item, idx) => (
                        <div key={idx} style={{
                          background: 'rgba(15, 23, 42, 0.45)',
                          border: '1px solid rgba(255, 255, 255, 0.18)',
                          borderRadius: '10px',
                          padding: '6px 12px',
                          fontSize: '0.76rem'
                        }}>
                          <div style={{ fontWeight: 800, color: '#fef08a' }}>👑 {item.teamLeaderName}</div>
                          <div style={{ color: '#cbd5e1', fontSize: '0.7rem', marginTop: '2px' }}>
                            📅 {item.weekRange || getMonToSatWeekRange(item.fromDate).label}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <div style={{ background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)', padding: '1.5rem', borderRadius: '16px', color: 'white', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem', fontWeight: 'bold' }}>Your Unique Referral Link</h3>
                <p style={{ color: '#e0e7ff', fontSize: '0.85rem' }}>Share this link with candidates. Anyone who opens or applies using this link will be tracked under your account.</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input type="text" readOnly value={referralLink} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', color: '#0f172a', fontWeight: 'bold', minWidth: '200px', fontSize: '0.9rem' }} />
                <button className="btn-primary" onClick={copyToClipboard} style={{ background: copied ? '#059669' : '#10b981', border: 'none', transition: 'background 0.3s' }}>
                  <Copy size={16} /> {copied ? 'Copied' : 'Copy'}
                </button>
                <button className="btn-primary" onClick={shareOnWhatsApp} style={{ background: '#25D366', border: 'none', color: 'white' }}>
                  <Share2 size={16} /> WhatsApp
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
                <span style={{ fontSize: '0.85rem', color: '#e0e7ff' }}>
                  💼 Want to share a specific Banking / Direct Job Opening?
                </span>
                <button
                  onClick={() => { setActiveTab('job_openings'); }}
                  style={{
                    background: '#ffffff',
                    color: '#2563eb',
                    border: 'none',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                  }}
                >
                  View All {directJobs.length || 14} Job Links →
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
                <span style={{ fontSize: '0.85rem', color: '#e0e7ff' }}>
                  🎓 Want to share a specific IT Training Program / Course / Internship?
                </span>
                <button
                  onClick={() => { setActiveTab('it_programs'); }}
                  style={{
                    background: '#fef08a',
                    color: '#854d0e',
                    border: 'none',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                  }}
                >
                  View All {itProcesses.length || 29} IT Program Links →
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
                <span style={{ fontSize: '0.85rem', color: '#e0e7ff' }}>
                  🏦 Want to share <strong>FIC Banking Training 100% Placement or Refund</strong> (Main & Bank-wise)?
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => copyFicBankingLink(null)}
                    style={{
                      background: copiedFicBankKey === 'main' ? '#10b981' : 'rgba(255,255,255,0.2)',
                      color: '#ffffff',
                      border: '1px solid rgba(255,255,255,0.35)',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    {copiedFicBankKey === 'main' ? '✓ Copied!' : '📋 Copy Main Link'}
                  </button>
                  <button
                    onClick={() => { setShowFicBankLinks(true); setActiveTab('job_openings'); }}
                    style={{
                      background: '#fda4af',
                      color: '#881337',
                      border: 'none',
                      padding: '6px 14px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  >
                    View {ficBankingCompanies.length} Bank-Wise Links →
                  </button>
                </div>
              </div>
            </div>

            {/* OFFERS AND TARGETS BUTTON (Exact placement: below Referral Link and above KPI cards - HR only) */}
            {!isAgent && (
              <div style={{ marginBottom: '1.75rem' }}>
                <div
                  onClick={() => setActiveTab('offers_targets')}
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 50%, #dc2626 100%)',
                    padding: '1.15rem 1.5rem',
                    borderRadius: '16px',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    cursor: 'pointer',
                    boxShadow: '0 8px 24px -4px rgba(234, 88, 12, 0.35)',
                    transition: 'all 0.2s ease',
                    border: '1px solid rgba(255, 255, 255, 0.25)'
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '12px',
                        background: 'rgba(255, 255, 255, 0.22)',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                      }}
                    >
                      🎯
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, letterSpacing: '0.2px' }}>
                          Offers and Targets
                        </h3>
                        <span
                          style={{
                            background: '#fef08a',
                            color: '#854d0e',
                            padding: '2px 8px',
                            borderRadius: '20px',
                            fontSize: '0.72rem',
                            fontWeight: 900,
                            textTransform: 'uppercase'
                          }}
                        >
                          Active Bonus 🔥
                        </span>
                        <span
                          style={{
                            background: 'rgba(255, 255, 255, 0.2)',
                            color: '#ffffff',
                            padding: '2px 8px',
                            borderRadius: '20px',
                            fontSize: '0.72rem',
                            fontWeight: 700
                          }}
                        >
                          All 10 Partner Banks Common Drive
                        </span>
                      </div>
                      <p style={{ margin: '3px 0 0', fontSize: '0.84rem', color: '#ffedd5', fontWeight: 500 }}>
                        Free & Paid Drives: Team Target (20 Hires = ₹30k Team Bonus) + Individual Cash Bonuses up to ₹25,000!
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTab('offers_targets');
                      }}
                      style={{
                        background: '#ffffff',
                        color: '#c2410c',
                        border: 'none',
                        padding: '9px 20px',
                        borderRadius: '10px',
                        fontWeight: 800,
                        fontSize: '0.88rem',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <span>View Offers & Targets</span>
                      <span>→</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Leaderboards */}
            {(() => {
              const rawFilteredByDate = filterApplicationsByDate(allApplications || [], leaderboardDateFilter, leaderboardCustomMonth);
              const rawSelectedFilteredByDate = filterSelectedApplicationsByDate(allApplications || [], leaderboardDateFilter, leaderboardCustomMonth);
              const rawClosedFilteredByDate = filterClosedApplicationsByDate(allApplications || [], leaderboardDateFilter, leaderboardCustomMonth);
              const dateValidApps = rawFilteredByDate.filter(app => {
                const s = String(app.status || '').toLowerCase().trim();
                return s !== 'payment pending' && s !== 'unpaid' && s !== 'enquiry' && !app.isEnquiry;
              });
              const lbRegularCount = dateValidApps.filter(a => !isTrainingProcessApp(a)).length;
              const lbTrainingCount = dateValidApps.filter(a => isTrainingProcessApp(a)).length;
              const filteredByDate = filterApplicationsByProcess(rawFilteredByDate, leaderboardProcessFilter);
              const selectedFilteredByDate = filterApplicationsByProcess(rawSelectedFilteredByDate, leaderboardProcessFilter);
              const closedFilteredByDate = filterApplicationsByProcess(rawClosedFilteredByDate, leaderboardProcessFilter);
              const validApps = filterApplicationsByProcess(dateValidApps, leaderboardProcessFilter);
              const validSelectedApps = selectedFilteredByDate.filter(app => {
                const s = String(app.status || '').toLowerCase().trim();
                return s !== 'payment pending' && s !== 'unpaid' && s !== 'enquiry' && !app.isEnquiry;
              });
              const validClosedApps = closedFilteredByDate.filter(app => {
                const s = String(app.status || '').toLowerCase().trim();
                return s !== 'payment pending' && s !== 'unpaid' && s !== 'enquiry' && !app.isEnquiry;
              });
              const hrStats = hrs.map(hr => {
                const hrCode = String(hr.referralCode || '').toLowerCase().trim();
                const hrAgentCodes = !isAgent && Array.isArray(hr.agentCodes)
                  ? hr.agentCodes.map(c => String(c).toLowerCase().trim()).filter(c => c && c !== hrCode)
                  : [];
                const agentCodeSet = new Set(hrAgentCodes);

                const matchesDirect = (app) => {
                  const ref = String(app.referredBy || '').toLowerCase().trim();
                  const agentRef = String(app.referringAgentCode || '').toLowerCase().trim();
                  if (isAgent) return ref === hrCode || agentRef === hrCode;
                  return ref === hrCode;
                };
                const matchesOwnedAgent = (app) => !isAgent && agentCodeSet.has(String(app.referredBy || '').toLowerCase().trim());

                const hrApps = validApps.filter(app => matchesDirect(app) || matchesOwnedAgent(app));
                const directSelApps = validSelectedApps.filter(app => matchesDirect(app) && isApplicationSelected(app));
                const agentSelApps = validSelectedApps.filter(app => matchesOwnedAgent(app) && isApplicationSelected(app));
                const selectedApps = [...directSelApps, ...agentSelApps];

                const directCloApps = validClosedApps.filter(app => matchesDirect(app) && isApplicationClosed(app));
                const agentCloApps = validClosedApps.filter(app => matchesOwnedAgent(app) && isApplicationClosed(app));
                const closedApps = [...directCloApps, ...agentCloApps];
                return {
                  ...hr,
                  name: hr.name || 'HR Executive',
                  totalSourced: hrApps.length,
                  directSelected: directSelApps.length,
                  agentSelected: agentSelApps.length,
                  totalSelected: selectedApps.length,
                  directClosed: directCloApps.length,
                  agentClosed: agentCloApps.length,
                  totalClosed: closedApps.length
                };
              });
              const topSelected = [...hrStats].sort((a, b) => b.totalSelected - a.totalSelected);
              const topClosers = [...hrStats].sort((a, b) => b.totalClosed - a.totalClosed);
              const topSourcers = [...hrStats].sort((a, b) => b.totalSourced - a.totalSourced);
              const rawBranchStats = computeBranchLeaderboardStats(hrs, filteredByDate, isWfhUser ? [] : branchManagers, closedFilteredByDate);
              const branchLeaderboardStats = isWfhUser
                ? rawBranchStats.filter(b => b.hrCount > 0 || b.totalSourced > 0)
                : rawBranchStats;
              const activeRangeSubtext = getActiveDateRangeSubtext(leaderboardDateFilter, leaderboardCustomMonth);
              const monthOptions = getRecentMonthOptions(12);
              const currentWeekInfo = getMonToSatWeekRange(new Date());

              // Group active Team Leaders separately for the dedicated Team Leaders card
              const tlMap = {};
              hrStats.forEach(h => {
                if (!h.teamLeaderId && !h.teamLeaderName) return;
                const tlKey = h.teamLeaderId || h.teamLeaderName;
                const rawBranch = String(h.teamLeaderBranch || h.branch || '').trim();
                const normBranch = /bangalore|bengaluru/i.test(rawBranch)
                  ? 'Bengaluru'
                  : (/krishnagiri/i.test(rawBranch) ? 'Krishnagiri' : (rawBranch || 'Branch'));
                if (!tlMap[tlKey]) {
                  const tn = String(h.teamLeaderName || '').toLowerCase().trim();
                  const matchedHrForPhoto = tn ? hrStats.find(x => {
                    const xn = String(x.name || '').toLowerCase().trim();
                    return x.profilePhoto && (xn === tn || xn.startsWith(tn + ' ') || tn.startsWith(xn + ' '));
                  }) : null;
                  tlMap[tlKey] = {
                    id: tlKey,
                    name: h.teamLeaderName || 'Team Leader',
                    branch: normBranch,
                    photo: h.teamLeaderPhoto || matchedHrForPhoto?.profilePhoto || '',
                    showTlBadge: h.teamLeaderShowBadge !== false,
                    showTopPerformerBadge: Boolean(h.teamLeaderTopPerformer),
                    hrCount: 0,
                    totalSourced: 0,
                    totalClosed: 0,
                    isMyTl: String(h.teamLeaderId || '') === String(currentUser?.teamLeaderId || '') ||
                      (String(h.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase())
                  };
                }
                if (String(h.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase()) {
                  tlMap[tlKey].isMyTl = true;
                }
                tlMap[tlKey].hrCount += 1;
                tlMap[tlKey].totalSourced += Number(h.totalSourced || 0);
                tlMap[tlKey].totalClosed += Number(h.totalClosed || 0);
              });
              const tlLeaderboardStats = Object.values(tlMap).sort((a, b) => b.totalSourced - a.totalSourced || b.hrCount - a.hrCount);


              return (
                <div style={{ marginTop: '0.5rem', marginBottom: '1.75rem' }}>
                  {/* Period Filter Bar */}
                  {/* Process Filter Toggle Bar (All | Regular Process | Training Process) */}
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '10px 16px',
                    marginBottom: '0.85rem',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                      📌 Process Type:
                    </span>
                    {[
                      { id: 'all', label: `All (${dateValidApps.length})`, activeBg: '#1e293b' },
                      { id: 'regular', label: `💼 Regular Process (${lbRegularCount})`, activeBg: '#2563eb' },
                      { id: 'training', label: `🎓 Training Process (${lbTrainingCount})`, activeBg: '#831843' }
                    ].map(tab => {
                      const active = leaderboardProcessFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setLeaderboardProcessFilter(tab.id)}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '20px',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            border: active ? `1.5px solid ${tab.activeBg}` : '1.5px solid #cbd5e1',
                            background: active ? tab.activeBg : '#f8fafc',
                            color: active ? '#ffffff' : '#334155',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '14px 18px',
                    marginBottom: '1rem',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        📅 Filter Leaderboards:
                      </span>
                      <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                        ({activeRangeSubtext})
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                      {LEADERBOARD_DATE_FILTERS.map((f) => {
                        const isSelected = leaderboardDateFilter === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setLeaderboardDateFilter(f.id)}
                            style={{
                              padding: '6px 14px',
                              fontSize: '0.8rem',
                              fontWeight: isSelected ? 700 : 500,
                              color: isSelected ? '#ffffff' : '#475569',
                              background: isSelected ? '#2563eb' : '#f1f5f9',
                              border: isSelected ? '1px solid #1d4ed8' : '1px solid #e2e8f0',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            {f.label}
                          </button>
                        );
                      })}

                      {leaderboardDateFilter === 'month_wise' && (
                        <select
                          value={leaderboardCustomMonth}
                          onChange={(e) => setLeaderboardCustomMonth(e.target.value)}
                          style={{
                            padding: '6px 12px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            color: '#1e293b',
                            background: '#eff6ff',
                            border: '1px solid #bfdbfe',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            outline: 'none'
                          }}
                        >
                          {monthOptions.map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {/* 3 Leaderboard Cards Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                    {/* Separate Team Leaders Card (This Week: Mon - Sat) */}
                    {!isAgent && (!isWfhUser || tlLeaderboardStats.length > 0) && (
                      <div style={{ background: '#fff', borderRadius: '12px', padding: '1.25rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                          <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            👑 Team Leaders
                          </h3>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{
                              fontSize: '0.72rem',
                              background: '#fef3c7',
                              color: '#92400e',
                              border: '1px solid #fcd34d',
                              padding: '2px 8px',
                              borderRadius: '20px',
                              fontWeight: 800,
                              whiteSpace: 'nowrap'
                            }}>
                              📅 {currentWeekInfo.shortLabel} (Mon–Sat)
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowTlHistoryModal(true)}
                              style={{
                                fontSize: '0.72rem',
                                background: '#1e3a8a',
                                color: '#ffffff',
                                border: 'none',
                                padding: '4px 10px',
                                borderRadius: '20px',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 6px rgba(30, 58, 138, 0.25)'
                              }}
                            >
                              🕒 TL History →
                            </button>
                          </div>
                        </div>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0', marginBottom: '1rem' }}>
                          Active Team Leaders by Branch • {activeRangeSubtext}
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '358px', overflowY: 'auto', paddingRight: '4px' }}>
                          {tlLeaderboardStats.length === 0 ? (
                            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
                              No Team Leaders assigned for this week yet.
                            </div>
                          ) : (
                            tlLeaderboardStats.map((tl, idx) => {
                              const isBlr = /bengaluru|bangalore/i.test(tl.branch);
                              const tlGradient = idx === 0
                                ? 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)'
                                : idx === 1
                                  ? 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)'
                                  : idx === 2
                                    ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                                    : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)';
                              const tlShadow = idx === 0
                                ? '0 6px 18px rgba(37, 99, 235, 0.3)'
                                : idx === 1
                                  ? '0 6px 18px rgba(124, 58, 237, 0.3)'
                                  : '0 4px 12px rgba(15, 23, 42, 0.25)';

                              return (
                                <div
                                  key={tl.id || idx}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '12px 14px',
                                    background: tlGradient,
                                    border: tl.isMyTl ? '2px solid #facc15' : '1px solid rgba(255, 255, 255, 0.22)',
                                    borderRadius: '14px',
                                    boxShadow: tlShadow,
                                    color: '#ffffff',
                                    gap: '10px'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                                    <div style={{
                                      width: '44px',
                                      height: '44px',
                                      borderRadius: '50%',
                                      background: '#ffffff',
                                      color: idx === 0 ? '#1e40af' : '#5b21b6',
                                      border: '2px solid #facc15',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontWeight: '900',
                                      fontSize: '1.1rem',
                                      overflow: 'hidden',
                                      flexShrink: 0,
                                      boxShadow: '0 3px 8px rgba(0,0,0,0.22)'
                                    }}>
                                      {tl.photo ? (
                                        <img src={tl.photo} alt={tl.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                      ) : (
                                        (tl.name || 'TL').charAt(0).toUpperCase()
                                      )}
                                    </div>
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                        <span style={{ fontWeight: '800', color: '#ffffff', fontSize: '1rem', textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>
                                          {tl.name}
                                        </span>
                                        {tl.showTlBadge !== false && (
                                          <span style={{ fontSize: '0.68rem', background: '#facc15', color: '#0f172a', padding: '2px 8px', borderRadius: '10px', fontWeight: 900, boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}>
                                            👑 TL
                                          </span>
                                        )}
                                        {tl.showTopPerformerBadge && (
                                          <span style={{ fontSize: '0.68rem', background: 'linear-gradient(135deg, #fde047, #f59e0b)', color: '#451a03', padding: '2px 8px', borderRadius: '10px', fontWeight: 900, boxShadow: '0 1px 4px rgba(0,0,0,0.25)', border: '1px solid #fef08a' }}>
                                            🌟 Top Performer
                                          </span>
                                        )}
                                        {tl.isMyTl && (
                                          <span style={{ fontSize: '0.68rem', background: '#10b981', color: '#ffffff', padding: '2px 8px', borderRadius: '10px', fontWeight: 900 }}>
                                            ★ Your TL
                                          </span>
                                        )}
                                      </div>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                                        <span style={{
                                          fontSize: '0.72rem',
                                          fontWeight: 700,
                                          padding: '2px 8px',
                                          borderRadius: '8px',
                                          background: isBlr ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.22)',
                                          color: '#ffffff',
                                          border: '1px solid rgba(255, 255, 255, 0.35)'
                                        }}>
                                          📍 {tl.branch}
                                        </span>
                                        <span style={{ fontSize: '0.73rem', color: 'rgba(255, 255, 255, 0.95)', fontWeight: 700 }}>
                                          👥 {tl.hrCount} HRs • 🏆 {tl.totalClosed} Closed
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <div style={{
                                    textAlign: 'center',
                                    background: 'rgba(255, 255, 255, 0.22)',
                                    backdropFilter: 'blur(6px)',
                                    border: '1px solid rgba(255, 255, 255, 0.35)',
                                    padding: '6px 10px',
                                    borderRadius: '12px',
                                    minWidth: '52px',
                                    flexShrink: 0
                                  }}>
                                    <div style={{ fontWeight: 900, fontSize: '1.2rem', color: '#ffffff', lineHeight: 1 }}>
                                      {tl.totalSourced}
                                    </div>
                                    <div style={{ fontSize: '0.62rem', fontWeight: 800, color: 'rgba(255, 255, 255, 0.95)', textTransform: 'uppercase', marginTop: '2px' }}>
                                      APPLIED
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}

                    {/* Last Week Top Performers Card (1 per branch, chosen by Admin) */}
                    {!isAgent && (
                      <LastWeekTopPerformersCard
                        API_URL={API_URL}
                        hrs={hrs}
                        currentUser={currentUser}
                        isAdmin={false}
                        processFilter={leaderboardProcessFilter}
                      />
                    )}

                    {/* 1. Branch Top Applications Received Card */}
                    {(!isWfhUser || branchLeaderboardStats.length > 0) && (
                      <div style={{ background: '#fff', borderRadius: '12px', padding: '1.25rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                          <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                            🏢 Branch Top Applications
                          </h3>
                          <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '600', whiteSpace: 'nowrap' }}>
                            ({branchLeaderboardStats.length} Branches)
                          </span>
                        </div>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0', marginBottom: '1rem' }}>
                          {activeRangeSubtext}
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '358px', overflowY: 'auto', paddingRight: '4px' }}>
                          {branchLeaderboardStats.map((branch, idx) => {
                            const isScored = Number(branch.totalSourced || 0) > 0;
                            const cardGradient = idx === 0
                              ? 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)' // Top Branch -> Vibrant Green
                              : idx === 1
                                ? 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)' // Lower Branch -> Vibrant Red
                                : idx === 2
                                  ? 'linear-gradient(135deg, #059669 0%, #064e3b 100%)' // Emerald Green
                                  : 'linear-gradient(135deg, #334155 0%, #1e293b 100%)';
                            const cardShadow = idx === 0
                              ? '0 6px 18px rgba(22, 163, 74, 0.28)'
                              : idx === 1
                                ? '0 6px 18px rgba(220, 38, 38, 0.28)'
                                : '0 4px 12px rgba(0, 0, 0, 0.15)';
                            const badgeBg = idx === 0
                              ? 'linear-gradient(135deg, #f59e0b, #d97706)'
                              : idx === 1
                                ? 'linear-gradient(135deg, #94a3b8, #64748b)'
                                : 'linear-gradient(135deg, #f97316, #ea580c)';

                            const branchDisplayName = String(branch.branch || '').replace(/\s*branch\s*$/i, '');

                            return (
                              <div
                                key={branch.branch || idx}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '12px 14px',
                                  background: cardGradient,
                                  borderRadius: '14px',
                                  border: '1px solid rgba(255, 255, 255, 0.2)',
                                  boxShadow: cardShadow,
                                  color: '#ffffff',
                                  gap: '10px'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                                  <div style={{ position: 'relative', flexShrink: 0 }}>
                                    <div style={{
                                      width: '44px',
                                      height: '44px',
                                      borderRadius: '50%',
                                      border: '2px solid rgba(255, 255, 255, 0.95)',
                                      background: '#ffffff',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      overflow: 'hidden',
                                      padding: '2px',
                                      boxShadow: '0 4px 10px rgba(0,0,0,0.25)'
                                    }}>
                                      <img src="/logos/fic_branch_logo.png" alt={branchDisplayName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                    </div>
                                    {isScored && idx < 3 && (
                                      <span style={{
                                        position: 'absolute',
                                        bottom: '-3px',
                                        right: '-4px',
                                        width: '20px',
                                        height: '20px',
                                        borderRadius: '10px',
                                        background: badgeBg,
                                        color: '#ffffff',
                                        fontSize: '0.65rem',
                                        fontWeight: '900',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: '1.5px solid #ffffff',
                                        boxShadow: '0 2px 5px rgba(0,0,0,0.3)'
                                      }}>
                                        #{idx + 1}
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.02rem', textShadow: '0 1px 2px rgba(0,0,0,0.2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      {branchDisplayName}
                                    </div>
                                    <div style={{ fontSize: '0.74rem', color: 'rgba(255, 255, 255, 0.95)', fontWeight: '600', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                                      <span>👥 {branch.hrCount} {isWfhUser ? 'WFH HRs' : 'HRs'}</span>
                                      <span style={{ opacity: 0.7 }}>•</span>
                                      <span style={{
                                        background: 'rgba(255, 255, 255, 0.22)',
                                        padding: '1px 6px',
                                        borderRadius: '8px',
                                        color: '#ffffff',
                                        fontWeight: '700',
                                        fontSize: '0.72rem'
                                      }}>
                                        🏆 {branch.totalClosed} Closed
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div style={{
                                  textAlign: 'center',
                                  background: 'rgba(255, 255, 255, 0.22)',
                                  backdropFilter: 'blur(6px)',
                                  border: '1px solid rgba(255, 255, 255, 0.35)',
                                  padding: '6px 10px',
                                  borderRadius: '12px',
                                  minWidth: '50px',
                                  flexShrink: 0,
                                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                                }}>
                                  <div style={{
                                    fontWeight: '900',
                                    fontSize: '1.25rem',
                                    color: '#ffffff',
                                    lineHeight: 1
                                  }}>
                                    {branch.totalSourced}
                                  </div>
                                  <div style={{ fontSize: '0.62rem', fontWeight: 800, color: 'rgba(255, 255, 255, 0.95)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
                                    APPLIED
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              );
            })()}

            <div className="kpi-grid">
              <div className="kpi-card" style={{ borderLeft: '4px solid #6366f1', background: '#eef2ff' }}>
                <div className="kpi-icon" style={{ background: '#c7d2fe', color: '#4f46e5' }}><MousePointerClick size={20} /></div>
                <div><div className="kpi-val">{stats ? stats.linkClicks : 0}</div><div className="kpi-label">Total Link Clicks</div></div>
              </div>
              <div className="kpi-card" onClick={() => { setActiveTab('applied'); setStatusFilter('All'); }} style={{ borderLeft: '4px solid #10b981', background: '#ecfdf5', cursor: 'pointer' }}>
                <div className="kpi-icon" style={{ background: '#a7f3d0', color: '#059669' }}><Users size={20} /></div>
                <div><div className="kpi-val">{stats ? stats.totalApplications : 0}</div><div className="kpi-label">Candidates Applied</div></div>
              </div>
              <div className="kpi-card" onClick={() => { setActiveTab('applied'); setStatusFilter('Processing'); }} style={{ borderLeft: '4px solid #3b82f6', background: '#eff6ff', cursor: 'pointer' }}>
                <div className="kpi-icon" style={{ background: '#bfdbfe', color: '#2563eb' }}><Briefcase size={20} /></div>
                <div><div className="kpi-val">{stats?.applications?.filter(a => !a.status || ['Applied', 'Shortlisted', 'Follow up'].includes(a.status)).length || 0}</div><div className="kpi-label">Processing</div></div>
              </div>
              <div className="kpi-card" onClick={() => { setActiveTab('applied'); setStatusFilter('Interview Scheduled'); }} style={{ borderLeft: '4px solid #f59e0b', background: '#fffbeb', cursor: 'pointer' }}>
                <div className="kpi-icon" style={{ background: '#fde68a', color: '#d97706' }}><CalendarDays size={20} /></div>
                <div><div className="kpi-val">{stats?.applications?.filter(a => a.status === 'Interview Scheduled').length || 0}</div><div className="kpi-label">Interview Scheduled</div></div>
              </div>
              <div className="kpi-card" onClick={() => { setActiveTab('applied'); setStatusFilter('Document Submission'); }} style={{ borderLeft: '4px solid #06b6d4', background: '#ecfeff', cursor: 'pointer', gridColumn: '1 / -1', flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="kpi-icon" style={{ background: '#cffafe', color: '#0891b2' }}><FileCheck size={20} /></div>
                  <div><div className="kpi-val">{docSubmissionCount}</div><div className="kpi-label">Document Submitted (All Stages)</div></div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '6px', borderTop: '1px dashed #67e8f9' }}>
                  {DOCUMENT_STAGE_STATUSES.map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setActiveTab('applied'); setStatusFilter(st); }}
                      style={{ border: '1px solid #a5f3fc', background: '#fff', color: '#0e7490', borderRadius: '6px', padding: '3px 8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {st}: {docStageCounts[st] || 0}
                    </button>
                  ))}
                </div>
              </div>
              <div className="kpi-card" onClick={() => { setActiveTab('applied'); setStatusFilter('Selected'); }} style={{ borderLeft: '4px solid #059669', background: '#ecfdf5', cursor: 'pointer' }}>
                <div className="kpi-icon" style={{ background: '#a7f3d0', color: '#047857' }}><CheckCircle size={20} /></div>
                <div><div className="kpi-val">{stats?.applications?.filter(isApplicationSelected).length || 0}</div><div className="kpi-label">Selected</div></div>
              </div>
              <div className="kpi-card" onClick={() => { setActiveTab('applied'); setStatusFilter('Closed'); }} style={{ borderLeft: '4px solid #4f46e5', background: '#eef2ff', cursor: 'pointer' }}>
                <div className="kpi-icon" style={{ background: '#e0e7ff', color: '#4338ca', fontSize: '1.1rem' }}>🤝</div>
                <div><div className="kpi-val">{stats?.applications?.filter(isApplicationClosed).length || 0}</div><div className="kpi-label">Closed</div></div>
              </div>
              <div className="kpi-card" onClick={() => { setActiveTab('applied'); setStatusFilter('Rejected'); }} style={{ borderLeft: '4px solid #ef4444', background: '#fef2f2', cursor: 'pointer' }}>
                <div className="kpi-icon" style={{ background: '#fecaca', color: '#b91c1c' }}><X size={20} /></div>
                <div><div className="kpi-val">{stats?.applications?.filter(a => ['Rejected', 'Not Interested'].includes(a.status)).length || 0}</div><div className="kpi-label">Rejected</div></div>
              </div>
              {[
                { status: 'Joined in Manipal Training', emoji: '🎓', border: '#2563eb', bg: '#eff6ff', iconBg: '#dbeafe', match: (s) => s === 'joined in manipal training' },
                { status: 'Joined in Cracket Training', emoji: '⚡', border: '#7c3aed', bg: '#f5f3ff', iconBg: '#ede9fe', match: (s) => s === 'joined in cracket training' || s === 'joined in cracked training' },
                { status: 'Loan Process Finished', emoji: '✅', border: '#059669', bg: '#ecfdf5', iconBg: '#d1fae5', match: (s) => s === 'loan process finished' },
                { status: 'Loan Process Dropped', emoji: '⚠️', border: '#ea580c', bg: '#fff7ed', iconBg: '#ffedd5', match: (s) => s === 'loan process dropped' },
                { status: 'Training Dropped', emoji: '🚫', border: '#d97706', bg: '#fffbeb', iconBg: '#fef3c7', match: (s) => s === 'training dropped' }
              ].map((card) => (
                <div
                  key={card.status}
                  className="kpi-card"
                  onClick={() => { setActiveTab('applied'); setStatusFilter(card.status); }}
                  style={{ borderLeft: `4px solid ${card.border}`, background: card.bg, cursor: 'pointer' }}
                >
                  <div className="kpi-icon" style={{ background: card.iconBg, fontSize: '1.1rem' }}>{card.emoji}</div>
                  <div>
                    <div className="kpi-val">
                      {stats?.applications?.filter(a => card.match(String(a.status || '').toLowerCase().trim())).length || 0}
                    </div>
                    <div className="kpi-label">{card.status}</div>
                  </div>
                </div>
              ))}
              {!isSalaryHr && (
                <>
                  <div className="kpi-card" onClick={() => { setActiveTab('incentives'); }} style={{ borderLeft: '4px solid #8b5cf6', background: '#f5f3ff', cursor: 'pointer' }}>
                    <div className="kpi-icon" style={{ background: '#ddd6fe', color: '#6d28d9' }}><Gift size={20} /></div>
                    <div><div className="kpi-val">₹{totalIncentiveAmount.toLocaleString()}</div><div className="kpi-label">Total Incentive</div></div>
                  </div>
                  <div className="kpi-card" onClick={() => { setActiveTab('applied'); setStatusFilter('Processing'); }} style={{ borderLeft: '4px solid #f97316', background: '#fff7ed', cursor: 'pointer' }}>
                    <div className="kpi-icon" style={{ background: '#ffedd5', color: '#c2410c' }}><TrendingUp size={20} /></div>
                    <div>
                      <div className="kpi-val">₹{upcomingIncentiveAmount.toLocaleString()}</div>
                      <div className="kpi-label">Upcoming ({upcomingCount} Candidates) Incentives</div>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }}>
              <button
                className="btn-primary"
                onClick={() => { setActiveTab('applied'); setSidebarOpen && setSidebarOpen(false); }}
                style={{ padding: '12px 28px', fontSize: '1.05rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '8px' }}
              >
                View Recent Applications ➔
              </button>
            </div>

            {/* Leaderboards */}
            {(() => {
              const rawFilteredByDate = filterApplicationsByDate(allApplications || [], leaderboardDateFilter, leaderboardCustomMonth);
              const rawSelectedFilteredByDate = filterSelectedApplicationsByDate(allApplications || [], leaderboardDateFilter, leaderboardCustomMonth);
              const rawClosedFilteredByDate = filterClosedApplicationsByDate(allApplications || [], leaderboardDateFilter, leaderboardCustomMonth);
              const dateValidApps = rawFilteredByDate.filter(app => {
                const s = String(app.status || '').toLowerCase().trim();
                return s !== 'payment pending' && s !== 'unpaid' && s !== 'enquiry' && !app.isEnquiry;
              });
              const lbRegularCount = dateValidApps.filter(a => !isTrainingProcessApp(a)).length;
              const lbTrainingCount = dateValidApps.filter(a => isTrainingProcessApp(a)).length;
              const filteredByDate = filterApplicationsByProcess(rawFilteredByDate, leaderboardProcessFilter);
              const selectedFilteredByDate = filterApplicationsByProcess(rawSelectedFilteredByDate, leaderboardProcessFilter);
              const closedFilteredByDate = filterApplicationsByProcess(rawClosedFilteredByDate, leaderboardProcessFilter);
              const validApps = filterApplicationsByProcess(dateValidApps, leaderboardProcessFilter);
              const validSelectedApps = selectedFilteredByDate.filter(app => {
                const s = String(app.status || '').toLowerCase().trim();
                return s !== 'payment pending' && s !== 'unpaid' && s !== 'enquiry' && !app.isEnquiry;
              });
              const validClosedApps = closedFilteredByDate.filter(app => {
                const s = String(app.status || '').toLowerCase().trim();
                return s !== 'payment pending' && s !== 'unpaid' && s !== 'enquiry' && !app.isEnquiry;
              });
              const hrStats = hrs.map(hr => {
                const hrCode = String(hr.referralCode || '').toLowerCase().trim();
                const hrAgentCodes = !isAgent && Array.isArray(hr.agentCodes)
                  ? hr.agentCodes.map(c => String(c).toLowerCase().trim()).filter(c => c && c !== hrCode)
                  : [];
                const agentCodeSet = new Set(hrAgentCodes);

                const matchesDirect = (app) => {
                  const ref = String(app.referredBy || '').toLowerCase().trim();
                  const agentRef = String(app.referringAgentCode || '').toLowerCase().trim();
                  if (isAgent) return ref === hrCode || agentRef === hrCode;
                  return ref === hrCode;
                };
                const matchesOwnedAgent = (app) => !isAgent && agentCodeSet.has(String(app.referredBy || '').toLowerCase().trim());

                const hrApps = validApps.filter(app => matchesDirect(app) || matchesOwnedAgent(app));
                const directSelApps = validSelectedApps.filter(app => matchesDirect(app) && isApplicationSelected(app));
                const agentSelApps = validSelectedApps.filter(app => matchesOwnedAgent(app) && isApplicationSelected(app));
                const selectedApps = [...directSelApps, ...agentSelApps];

                const directCloApps = validClosedApps.filter(app => matchesDirect(app) && isApplicationClosed(app));
                const agentCloApps = validClosedApps.filter(app => matchesOwnedAgent(app) && isApplicationClosed(app));
                const closedApps = [...directCloApps, ...agentCloApps];
                return {
                  ...hr,
                  name: hr.name || 'HR Executive',
                  totalSourced: hrApps.length,
                  directSelected: directSelApps.length,
                  agentSelected: agentSelApps.length,
                  totalSelected: selectedApps.length,
                  directClosed: directCloApps.length,
                  agentClosed: agentCloApps.length,
                  totalClosed: closedApps.length
                };
              });
              const topSelected = [...hrStats].sort((a, b) => b.totalSelected - a.totalSelected);
              const topClosers = [...hrStats].sort((a, b) => b.totalClosed - a.totalClosed);
              const topSourcers = [...hrStats].sort((a, b) => b.totalSourced - a.totalSourced);
              const rawBranchStats = computeBranchLeaderboardStats(hrs, filteredByDate, isWfhUser ? [] : branchManagers, closedFilteredByDate);
              const branchLeaderboardStats = isWfhUser
                ? rawBranchStats.filter(b => b.hrCount > 0 || b.totalSourced > 0)
                : rawBranchStats;
              const activeRangeSubtext = getActiveDateRangeSubtext(leaderboardDateFilter, leaderboardCustomMonth);
              const monthOptions = getRecentMonthOptions(12);
              const currentWeekInfo = getMonToSatWeekRange(new Date());

              // Group active Team Leaders separately for the dedicated Team Leaders card
              const tlMap = {};
              hrStats.forEach(h => {
                if (!h.teamLeaderId && !h.teamLeaderName) return;
                const tlKey = h.teamLeaderId || h.teamLeaderName;
                const rawBranch = String(h.teamLeaderBranch || h.branch || '').trim();
                const normBranch = /bangalore|bengaluru/i.test(rawBranch)
                  ? 'Bengaluru'
                  : (/krishnagiri/i.test(rawBranch) ? 'Krishnagiri' : (rawBranch || 'Branch'));
                if (!tlMap[tlKey]) {
                  const tn = String(h.teamLeaderName || '').toLowerCase().trim();
                  const matchedHrForPhoto = tn ? hrStats.find(x => {
                    const xn = String(x.name || '').toLowerCase().trim();
                    return x.profilePhoto && (xn === tn || xn.startsWith(tn + ' ') || tn.startsWith(xn + ' '));
                  }) : null;
                  tlMap[tlKey] = {
                    id: tlKey,
                    name: h.teamLeaderName || 'Team Leader',
                    branch: normBranch,
                    photo: h.teamLeaderPhoto || matchedHrForPhoto?.profilePhoto || '',
                    showTlBadge: h.teamLeaderShowBadge !== false,
                    showTopPerformerBadge: Boolean(h.teamLeaderTopPerformer),
                    hrCount: 0,
                    totalSourced: 0,
                    totalClosed: 0,
                    isMyTl: String(h.teamLeaderId || '') === String(currentUser?.teamLeaderId || '') ||
                      (String(h.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase())
                  };
                }
                if (String(h.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase()) {
                  tlMap[tlKey].isMyTl = true;
                }
                tlMap[tlKey].hrCount += 1;
                tlMap[tlKey].totalSourced += Number(h.totalSourced || 0);
                tlMap[tlKey].totalClosed += Number(h.totalClosed || 0);
              });
              const tlLeaderboardStats = Object.values(tlMap).sort((a, b) => b.totalSourced - a.totalSourced || b.hrCount - a.hrCount);

              return (
                <div style={{ marginTop: '2.5rem', marginBottom: '2.5rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                    {/* 2. Top Applications Received Card */}
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        🚀 Top Applications Received <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>({isAgent ? 'Top Partners' : isWfhUser ? 'WFH HRs • Most Apps' : 'Most Apps'})</span>
                      </h3>
                      <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0', marginBottom: '1.25rem' }}>
                        {activeRangeSubtext}
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '358px', overflowY: 'auto', paddingRight: '4px' }}>
                        {topSourcers.map((hr, idx) => {
                          const isMe = String(hr.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase();
                          const isScored = Number(hr.totalSourced || 0) > 0;
                          return (
                            <div key={hr.id || idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: isMe ? '#eff6ff' : '#f8fafc', border: isMe ? '1px solid #bfdbfe' : '1px solid #f1f5f9', borderRadius: '12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{ position: 'relative', flexShrink: 0 }}>
                                  <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '50%',
                                    overflow: 'hidden',
                                    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                                    border: isScored ? (idx === 0 ? '2px solid #eab308' : idx === 1 ? '2px solid #94a3b8' : idx === 2 ? '2px solid #f97316' : '2px solid #e2e8f0') : '2px solid #e2e8f0',
                                    background: hr.profilePhoto ? '#f8fafc' : (isScored ? (idx === 0 ? '#fef08a' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fed7aa' : '#f1f5f9') : '#f1f5f9'),
                                    color: hr.profilePhoto ? '#0f172a' : (isScored ? (idx === 0 ? '#a16207' : idx === 1 ? '#475569' : idx === 2 ? '#9a3412' : '#64748b') : '#64748b'),
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '800',
                                    fontSize: '1.15rem'
                                  }}>
                                    {hr.profilePhoto ? (
                                      <img src={hr.profilePhoto} alt={hr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                      (hr.name || 'HR').charAt(0).toUpperCase()
                                    )}
                                  </div>
                                  {isScored && (
                                    <div style={{
                                      position: 'absolute',
                                      bottom: '-2px',
                                      right: '-4px',
                                      minWidth: '20px',
                                      height: '20px',
                                      padding: '0 4px',
                                      borderRadius: '10px',
                                      background: idx === 0 ? 'linear-gradient(135deg, #eab308, #ca8a04)' : idx === 1 ? 'linear-gradient(135deg, #94a3b8, #64748b)' : idx === 2 ? 'linear-gradient(135deg, #f97316, #ea580c)' : '#64748b',
                                      color: '#ffffff',
                                      fontSize: '0.65rem',
                                      fontWeight: '800',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      border: '2px solid #ffffff',
                                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                    }}>
                                      #{idx + 1}
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {hr.name}
                                    {isMe && <span style={{ fontSize: '0.7rem', background: '#dbeafe', color: '#1d4ed8', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>You</span>}
                                  </div>
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '500' }}>{hr.referralCode}</div>
                                </div>
                              </div>
                              <div style={{ fontWeight: '800', color: isScored ? '#2563eb' : '#94a3b8', fontSize: '1.25rem' }}>
                                {hr.totalSourced || 0}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Top Selected Card (Selected Only) */}
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        🏆 Top Selected <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>({isAgent ? 'Top Partners • Selected' : isWfhUser ? 'WFH HRs • Selected Only' : 'Selected Only'})</span>
                      </h3>
                      <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0', marginBottom: '1.25rem' }}>
                        {activeRangeSubtext}
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '358px', overflowY: 'auto', paddingRight: '4px' }}>
                        {topSelected.map((hr, idx) => {
                          const isMe = String(hr.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase();
                          const isScored = Number(hr.totalSelected || 0) > 0;
                          return (
                            <div key={`sel-${hr.id || idx}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: isMe ? '#eff6ff' : '#f8fafc', border: isMe ? '1px solid #bfdbfe' : '1px solid #f1f5f9', borderRadius: '12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{
                                  width: '44px',
                                  height: '44px',
                                  borderRadius: '50%',
                                  overflow: 'hidden',
                                  border: isScored ? '2px solid #3b82f6' : '2px solid #e2e8f0',
                                  background: hr.profilePhoto ? '#f8fafc' : '#dbeafe',
                                  color: '#1d4ed8',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: '800'
                                }}>
                                  {hr.profilePhoto ? <img src={hr.profilePhoto} alt={hr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (hr.name || 'HR').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {hr.name}
                                    {isMe && <span style={{ fontSize: '0.7rem', background: '#dbeafe', color: '#1d4ed8', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>You</span>}
                                  </div>
                                  <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: '500' }}>{hr.referralCode}</div>
                                </div>
                              </div>
                              <div style={{ fontWeight: '800', color: isScored ? '#2563eb' : '#94a3b8', fontSize: '1.2rem' }}>
                                {hr.totalSelected || 0}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Top Closers Card (Joined & Closed Only) */}
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        🤝 Top Closers <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>({isAgent ? 'Top Partners • Joined/Closed' : isWfhUser ? 'WFH HRs • Joined & Closed' : 'Joined & Closed'})</span>
                      </h3>
                      <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0', marginBottom: '1.25rem' }}>
                        {activeRangeSubtext}
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '358px', overflowY: 'auto', paddingRight: '4px' }}>
                        {topClosers.map((hr, idx) => {
                          const isMe = String(hr.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase();
                          const isScored = Number(hr.totalClosed || 0) > 0;
                          return (
                            <div key={hr.id || idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: isMe ? '#f0fdf4' : '#f8fafc', border: isMe ? '1px solid #bbf7d0' : '1px solid #f1f5f9', borderRadius: '12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{ position: 'relative', flexShrink: 0 }}>
                                  <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '50%',
                                    overflow: 'hidden',
                                    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                                    border: isScored ? (idx === 0 ? '2px solid #eab308' : idx === 1 ? '2px solid #94a3b8' : idx === 2 ? '2px solid #f97316' : '2px solid #e2e8f0') : '2px solid #e2e8f0',
                                    background: hr.profilePhoto ? '#f8fafc' : (isScored ? (idx === 0 ? '#fef08a' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fed7aa' : '#f1f5f9') : '#f1f5f9'),
                                    color: hr.profilePhoto ? '#0f172a' : (isScored ? (idx === 0 ? '#a16207' : idx === 1 ? '#475569' : idx === 2 ? '#9a3412' : '#64748b') : '#64748b'),
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '800',
                                    fontSize: '1.15rem'
                                  }}>
                                    {hr.profilePhoto ? (
                                      <img src={hr.profilePhoto} alt={hr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                      (hr.name || 'HR').charAt(0).toUpperCase()
                                    )}
                                  </div>
                                  {isScored && (
                                    <div style={{
                                      position: 'absolute',
                                      bottom: '-2px',
                                      right: '-4px',
                                      minWidth: '20px',
                                      height: '20px',
                                      padding: '0 4px',
                                      borderRadius: '10px',
                                      background: idx === 0 ? 'linear-gradient(135deg, #eab308, #ca8a04)' : idx === 1 ? 'linear-gradient(135deg, #94a3b8, #64748b)' : idx === 2 ? 'linear-gradient(135deg, #f97316, #ea580c)' : '#64748b',
                                      color: '#ffffff',
                                      fontSize: '0.65rem',
                                      fontWeight: '800',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      border: '2px solid #ffffff',
                                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                    }}>
                                      #{idx + 1}
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {hr.name}
                                    {isMe && <span style={{ fontSize: '0.7rem', background: '#dcfce7', color: '#15803d', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>You</span>}
                                  </div>
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                    <span>{hr.referralCode}</span>
                                    {Number(hr.agentClosed || 0) > 0 && (
                                      <span style={{ background: '#faf5ff', color: '#7c3aed', border: '1px solid #ddd6fe', padding: '1px 7px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700 }}>
                                        🤝 Direct: {hr.directClosed || 0} • Agent: {hr.agentClosed} • Total: {hr.totalClosed}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div style={{ fontWeight: '800', color: isScored ? '#059669' : '#94a3b8', fontSize: '1.25rem' }}>
                                {hr.totalClosed || 0}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                </div>
              );
            })()}

            {chartData.length > 0 && (
              <div style={{ background: 'white', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.1rem', color: '#0f172a', marginBottom: '1.5rem' }}>Application Trends (Last 7 Days)</h3>
                <div style={{ width: '100%', height: 250 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                      <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dx={-10} />
                      <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                      <Line type="monotone" dataKey="Candidates" stroke="#2563eb" strokeWidth={3} dot={{ r: 4, fill: '#2563eb', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {verticalApps.length > 0 && (
              <div style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1.1rem', color: '#0f172a', fontWeight: 600, margin: 0 }}>Recent Activity Alerts</h3>                {verticalApps.map((app, idx) => {
                  let amt = currentUser.role === 'agent' ? app.agentIncentiveAmount : app.incentiveAmount;
                  if (!Number(amt)) {
                    let job = jobs.find(j => j.id === app.jobId);
                    if (!job) {
                      job = jobs.find(j =>
                        (j.title || '').trim().toLowerCase() === (app.jobTitle || '').trim().toLowerCase() &&
                        (j.companyName || '').trim().toLowerCase() === (app.companyName || '').trim().toLowerCase()
                      );
                    }
                    if (job) {
                      const isPaid = Number(app.paymentAmount) >= 1499 || job.isFicFlow;
                      if (currentUser.role === 'agent') {
                        amt = isPaid ? (Number(job.partnerIncentivePaid) || 0) : (Number(job.partnerIncentiveFree) || 0);
                      } else {
                        amt = isPaid ? (Number(job.hrIncentivePaid) || 0) : (Number(job.hrIncentiveFree) || 0);
                      }
                      console.log('VERTICAL APP:', app.candidateName, 'JOB:', job?.id, 'IS_PAID:', isPaid, 'FINAL AMT:', amt);
                    }
                  }
                  return (
                    <div key={app.id} style={{
                      background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '12px 16px',
                      display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                      color: '#92400e', fontSize: '0.95rem'
                    }}>
                      <div style={{ background: '#fff', width: '36px', height: '36px', borderRadius: '50%', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0, border: '1px solid #fde68a' }}>
                        {app.companyLogo ? (
                          <img src={app.companyLogo} alt={app.companyName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        ) : (
                          <div style={{ background: '#fef3c7', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Zap size={20} />
                          </div>
                        )}
                      </div>
                      <div style={{ flex: 1, lineHeight: '1.4' }}>
                        ⚡ Candidate <span style={{ fontWeight: 600 }}>{app.candidateName}</span> just applied for <span style={{ fontWeight: 600 }}>{app.jobTitle || 'a role'}</span> at <span style={{ fontWeight: 600 }}>{app.companyName || 'our partner company'}</span>!
                        {!isSalaryHr && amt && amt > 0 ? (
                          <> <br />Incentive: <span style={{ color: '#059669', fontWeight: 'bold' }}>₹{amt}</span>. {MOTIVATIONAL_QUOTES[(idx + 3) % MOTIVATIONAL_QUOTES.length]}</>
                        ) : (
                          <> <br />{MOTIVATIONAL_QUOTES[(idx + 3) % MOTIVATIONAL_QUOTES.length]}</>
                        )}
                      </div>
                    </div>
                  );
                })}

                {visibleAlertsCount < recentIncentiveApps.length && (
                  <button
                    onClick={() => setVisibleAlertsCount(prev => prev + 5)}
                    style={{
                      background: 'none', border: 'none', color: '#2563eb', fontWeight: 600,
                      cursor: 'pointer', padding: '10px', marginTop: '4px', alignSelf: 'center',
                      fontSize: '0.9rem', textDecoration: 'underline'
                    }}
                  >
                    See More
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Enquiry Candidates Tab */}
        {activeTab === 'enquiries' && (
          <div className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h3 className="section-title" style={{ margin: 0 }}>Enquiries ({enquiryApps.length})</h3>
                <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '4px 0 0' }}>Candidates who submitted Enquiry Now via your QR Code or Enquiry Link.</p>
              </div>
            </div>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Contact</th>
                    <th>Bank / Program &amp; Role</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {enquiryApps.map(app => (
                    <tr key={app.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{app.candidateName || 'Candidate'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{app.candidateDetails?.location || ''}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{app.candidateMobile || 'N/A'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{app.candidateEmail || ''}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1d4ed8' }}>{app.companyName || app.enquiryCategory || 'General'}</div>
                        <div style={{ fontSize: '0.8rem', color: '#334155' }}>{app.jobTitle || ''}</div>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#475569' }}>
                        {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}
                      </td>
                      <td>
                        <span className="badge" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>Enquiry</span>
                      </td>
                    </tr>
                  ))}
                  {enquiryApps.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>No enquiries yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}


        {/* QR Code Tab */}
        {activeTab === 'qr_code' && Boolean(currentUser?.canAccessQrCode || stats?.canAccessQrCode) && (
          <div className="animate-fade">
            <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 className="section-title" style={{ margin: 0 }}>Enquiry QR Codes</h3>
                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '4px 0 0' }}>
                  Candidates who scan these QR codes will see Enquiry Now only without program or registration fees.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={downloadAllQrPdf}
                disabled={downloadingAllQrPdf}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontWeight: 700, borderRadius: '10px' }}
              >
                <Download size={16} /> {downloadingAllQrPdf ? 'Generating PDF...' : 'Download All QR (PDF)'}
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
              {[
                { key: 'banking', title: 'Banking Job', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
                { key: 'fic_it', title: 'FIC IT Job', color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' },
                { key: 'internship', title: 'Internship', color: '#059669', bg: '#ecfdf5', border: '#a7f3d0' },
                { key: 'it_course', title: 'IT Course', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa' },
                { key: 'fic_hr', title: 'FIC HR Hiring', color: '#0f172a', bg: '#f1f5f9', border: '#cbd5e1' },
                { key: 'videos', title: 'Videos', color: '#be185d', bg: '#fdf2f8', border: '#fbcfe8' }
              ].map((item) => {
                const targetUrl = `${candidatePortalBaseUrl}?category=${item.key}&mode=enquiry&ref=${currentUser.referralCode}`;
                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(targetUrl)}`;
                return (
                  <div key={item.key} style={{ background: '#ffffff', border: `1.5px solid ${item.border}`, borderRadius: '14px', padding: '1.25rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                    <span style={{ background: item.bg, color: item.color, padding: '4px 12px', borderRadius: '20px', fontWeight: 800, fontSize: '0.85rem' }}>
                      {item.title}
                    </span>
                    <img src={qrUrl} alt={`${item.title} QR`} style={{ width: '190px', height: '190px', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '6px', background: '#fff' }} />
                    <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ flex: 1, fontSize: '0.82rem', padding: '8px 10px' }}
                        onClick={() => downloadSingleLabeledQr(qrUrl, item)}
                      >
                        Download QR
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{
                          fontSize: '0.82rem',
                          padding: '8px 10px',
                          background: copiedEnqKey === `qr_${item.key}` ? '#10b981' : undefined,
                          color: copiedEnqKey === `qr_${item.key}` ? '#ffffff' : undefined,
                          borderColor: copiedEnqKey === `qr_${item.key}` ? '#10b981' : undefined
                        }}
                        onClick={() => copyText(targetUrl, `${item.title} Enquiry Link`, `qr_${item.key}`)}
                      >
                        {copiedEnqKey === `qr_${item.key}` ? '✓ Copied!' : <><Copy size={14} /> Copy</>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}


        {/* Enquiry Link Tab */}
        {activeTab === 'enquiry_link' && Boolean(currentUser?.canAccessEnquiryLink || stats?.canAccessEnquiryLink) && (
          <div className="animate-fade">
            <div style={{ marginBottom: '1.25rem' }}>
              <h3 className="section-title" style={{ margin: 0 }}>Enquiry Links</h3>
              <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '4px 0 0' }}>
                Share these links with candidates — zero program fees, Enquiry Now only!
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
              {[
                { key: 'banking', title: 'Banking Job Enquiry Link', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
                { key: 'fic_it', title: 'FIC IT Job Enquiry Link', color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' },
                { key: 'internship', title: 'Internship Enquiry Link', color: '#059669', bg: '#ecfdf5', border: '#a7f3d0' },
                { key: 'it_course', title: 'IT Course Enquiry Link', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa' },
                { key: 'fic_hr', title: 'FIC HR Hiring Enquiry Link', color: '#0f172a', bg: '#f1f5f9', border: '#cbd5e1' },
                { key: 'videos', title: 'Videos Enquiry Link', color: '#be185d', bg: '#fdf2f8', border: '#fbcfe8' }
              ].map((item) => {
                const targetUrl = `${candidatePortalBaseUrl}?category=${item.key}&mode=enquiry&ref=${currentUser.referralCode}`;
                return (
                  <div key={item.key} style={{ background: item.bg, border: `1.5px solid ${item.border}`, borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontWeight: 800, color: item.color, fontSize: '1rem' }}>{item.title}</div>
                    <input
                      type="text"
                      readOnly
                      value={targetUrl}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '0.8rem', color: '#334155' }}
                    />
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{
                          flex: 1,
                          fontSize: '0.82rem',
                          padding: '8px 12px',
                          background: copiedEnqKey === `link_${item.key}` ? '#10b981' : undefined
                        }}
                        onClick={() => copyText(targetUrl, item.title, `link_${item.key}`)}
                      >
                        {copiedEnqKey === `link_${item.key}` ? '✓ Copied!' : <><Copy size={14} /> Copy Link</>}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: '0.82rem', padding: '8px 12px', background: '#25D366', color: '#fff', border: 'none' }}
                        onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${item.title}: ${targetUrl}`)}`, '_blank')}
                      >
                        WhatsApp
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Ads & Campaigns Tab (HR) */}
        {activeTab === 'ads' && !isAgent && (() => {
          const myHr = hrs.find(h =>
            (currentUser?.id && String(h.id) === String(currentUser.id)) ||
            (currentUser?.referralCode && String(h.referralCode || '').toLowerCase() === String(currentUser.referralCode || '').toLowerCase())
          );
          const resolvedBranch = myHr?.branch || myHr?.teamLeaderBranch || currentUser?.branch || '';
          return (
            <div className="animate-fade">
              <AdsManager
                API_URL={API_URL}
                userRole="hr"
                currentUser={{ ...currentUser, branch: resolvedBranch }}
                jobs={jobs}
              />
            </div>
          );
        })()}


        {/* Applied & Paid Applied Candidates Tab */}
        {(activeTab === 'applied' || activeTab === 'paid_applied') && (
          <div className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
              <h3 className="section-title" style={{ margin: 0 }}>
                {activeTab === 'paid_applied' ? '💳 Paid Applied Candidates (₹1,499)' : 'Your Candidates'}
              </h3>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={16} color="#64748b" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                  <input type="text" placeholder="Search name or phone..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '8px 12px 8px 34px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', width: '220px', outline: 'none' }} />
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', outline: 'none', background: 'white' }}>
                  <option value="All">All Statuses</option>
                  <option value="Processing">Processing</option>
                  <option value="Applied">Applied</option>
                  <option value="Interview Scheduled">Interview Scheduled</option>
                  <option value="Document Submission">Document Submission</option>
                  <optgroup label="── Document Submitted Stages ──">
                    <option value="CRM Applied">↳ CRM Applied</option>
                    <option value="CRM Not Applied">↳ CRM Not Applied</option>
                    <option value="L1 Finished">↳ L1 Finished</option>
                    <option value="L1 Result Waiting">↳ L1 Result Waiting</option>
                    <option value="L1 Reject">↳ L1 Reject</option>
                    <option value="L2 Finished">↳ L2 Finished</option>
                    <option value="L2 Result Waiting">↳ L2 Result Waiting</option>
                    <option value="L2 Reject">↳ L2 Reject</option>
                    <option value="Enrollment Waiting">↳ Enrollment Waiting</option>
                  </optgroup>
                  <option value="Enrollment">📝 Enrollment</option>
                  <option value="Selected">Selected</option>
                  <option value="Closed">🤝 Closed</option>
                  <option value="Joined in Manipal Training">🎓 Joined in Manipal Training</option>
                  <option value="Joined in Cracket Training">⚡ Joined in Cracket Training</option>
                  <option value="Loan Process Finished">✅ Loan Process Finished</option>
                  <option value="Loan Process Dropped">⚠️ Loan Process Dropped</option>
                  <option value="Training Dropped">⚠️ Training Dropped</option>
                  <option value="Rejected">Rejected</option>
                </select>
                <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', outline: 'none', background: 'white' }}>
                  <option value="All">All Time</option>
                  <option value="Today">Today</option>
                  <option value="Yesterday">Yesterday</option>
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="This Month">This Month</option>
                </select>
                <button onClick={exportToCSV} className="btn-primary" style={{ background: '#0f172a', border: 'none', padding: '8px 16px', display: 'flex', gap: '6px', alignItems: 'center', fontSize: '0.85rem' }}>
                  <Download size={16} /> Export CSV
                </button>
              </div>
            </div>

            {(() => {
              const getHrBankGradient = (name) => {
                const n = (name || '').toLowerCase();
                if (n.includes('idfc')) return 'linear-gradient(135deg, #881337 0%, #991b1b 50%, #7f1d1d 100%)';
                if (n.includes('bandhan')) return 'linear-gradient(135deg, #0284c7 0%, #0369a1 50%, #0f766e 100%)';
                if (n.includes('hdfc')) return 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #1e40af 100%)';
                if (n.includes('aditya birla')) return 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #991b1b 100%)';
                if (n.includes('kotak')) return 'linear-gradient(135deg, #0f2b48 0%, #003366 50%, #1e3a8a 100%)';
                if (n.includes('mahindra')) return 'linear-gradient(135deg, #be123c 0%, #e11d48 50%, #9f1239 100%)';
                if (n.includes('axis')) return 'linear-gradient(135deg, #701a75 0%, #831843 50%, #581c87 100%)';
                if (n.includes('icici')) return 'linear-gradient(135deg, #c2410c 0%, #ea580c 50%, #9a3412 100%)';
                if (n.includes('yes')) return 'linear-gradient(135deg, #0369a1 0%, #0284c7 50%, #075985 100%)';
                if (n.includes('tata')) return 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #172554 100%)';
                return 'linear-gradient(135deg, #1e293b 0%, #334155 100%)';
              };
              const getHrPaymentAmount = (app) => {
                if (!app) return 0;
                const st = String(app.status || '').toLowerCase().trim();
                const pid = String(app.paymentId || '').toUpperCase().trim();
                if (Boolean(app.isEnquiry) || st === 'enquiry' || pid.startsWith('ENQUIRY_') || pid.startsWith('FREE_') || pid.startsWith('FIC_HR_FREE_')) return 0;
                if (app.paymentAmount && Number(app.paymentAmount) > 0) return Number(app.paymentAmount);
                const t = (app.jobTitle || '').toLowerCase();
                const c = (app.companyName || '').toLowerCase();
                if (app.jobId === 'job_fic_hr_wfo' || app.jobId === 'job_fic_hr_wfh' || /fic\s*hr\s*(hiring|executive)/i.test(`${t} ${c}`)) return 0;
                if (c.includes('suryoday')) return 49;
                if (t.includes('casa')) return 149;
                if (t.includes('free') || t.includes('internship') || c.includes('free') || c.includes('internship')) return 0;
                if (c.includes('fic') || c.includes('it training')) return 1499;
                return 49;
              };
              const getReferrerLabel = (app) => {
                const isSelf = String(app.referredBy || '').toLowerCase() === String(currentUser.referralCode || '').toLowerCase();
                return isSelf ? (currentUser.name || 'You') : `Partner (${app.referredBy})`;
              };
              const getMyIncentive = (app) => Number(isAgent ? app.agentIncentiveAmount : app.incentiveAmount) || 0;
              const openStatus = (app) => {
                const offer = extractOffer(app) || {};
                setStatusModalApp({
                  ...app,
                  offerLetterUrl: offer.url || app.offerLetterUrl || ''
                });
                setNewAppStatus(app.status);
                setAdminNoteInput(app.adminNotes || '');
                setRejectionReasonInput(app.rejectionReason || '');
                setOfferLetterFile(null);
                setOfferedCtcInput(offer.ctc || app.offeredCtc || '');
                setJoiningDateInput(offer.date || app.offerJoiningDate || '');
              };
              const openInterview = (app) => {
                setAppToSchedule(app);
                setInterviewModalOpen(true);
              };
              const pill = (bg, color) => ({ color, background: bg, padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 });
              const glassPill = { color: '#ffffff', background: 'rgba(255, 255, 255, 0.2)', border: '1px solid rgba(255, 255, 255, 0.32)', padding: '4px 9px', borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700, textDecoration: 'none' };

              if (filteredApps.length === 0) {
                return (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94a3b8', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0' }}>
                    <Search size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
                    <p style={{ fontSize: '1rem', fontWeight: 500 }}>No candidates found.</p>
                  </div>
                );
              }

              return (
                <>
                  {/* Desktop Table View (same as Admin Applications) */}
                  <div className="table-container applications-desktop-table">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>S.No</th>
                          <th>App ID</th>
                          <th>Candidate Details</th>
                          <th>Applied Job</th>
                          <th>Company</th>
                          <th>Applied On</th>
                          <th>Referred By</th>
                          <th>Payment</th>
                          {!isSalaryHr && <th>My Incentive</th>}
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredApps.map((app, idx) => {
                          const paymentAmt = getHrPaymentAmount(app);
                          const myInc = getMyIncentive(app);
                          return (
                            <tr key={app.id}>
                              <td style={{ fontWeight: 700, color: '#64748b', textAlign: 'center' }}>{idx + 1}</td>
                              <td style={{ fontWeight: 700, color: '#2563eb' }}>{app.applicationNumber || '-'}</td>
                              <td>
                                <div style={{ fontWeight: 800, color: '#1e293b', fontSize: '1.05rem', marginBottom: '6px' }}>{app.candidateName}</div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '0.85rem' }}>
                                  <div style={pill('#d1fae5', '#047857')}>📱 {app.candidateMobile || 'N/A'}</div>
                                  <div style={{ ...pill('#dbeafe', '#1d4ed8'), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={app.candidateEmail}>✉️ {app.candidateEmail || 'N/A'}</div>
                                  <div style={pill('#fef3c7', '#b45309')}>🎂 DOB: {app.candidateDOB || 'N/A'}</div>
                                  <div style={pill('#f3e8ff', '#6d28d9')}>🏙️ City: {app.candidateLocation || 'N/A'}</div>
                                  <div style={{ ...pill('#fce7f3', '#be185d'), gridColumn: 'span 2' }}>💼 Experience: {app.candidateExperience || 'N/A'}</div>
                                </div>
                                {app.candidateResumeUrl && (
                                  <a href={app.candidateResumeUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '8px', fontWeight: 600, padding: '4px 8px', background: '#eff6ff', borderRadius: '6px' }}>
                                    <FileText size={14} /> View Resume
                                  </a>
                                )}
                              </td>
                              <td style={{ fontWeight: 600 }}>{app.jobTitle}</td>
                              <td>
                                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#2563eb', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '3px 8px', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  {app.companyName}
                                </span>
                              </td>
                              <td>
                                <div style={{ fontWeight: 600, color: '#1e293b' }}>
                                  {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-GB') : '-'}
                                </div>
                                {app.appliedAt && (
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '3px', fontWeight: 500 }}>
                                    🕒 {new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                  </div>
                                )}
                              </td>
                              <td>
                                <div style={{ fontWeight: 700, color: '#2563eb', fontSize: '0.85rem' }}>{getReferrerLabel(app)}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{app.referredBy}</div>
                              </td>
                              <td>
                                <div style={{ fontWeight: 600, color: paymentAmt > 100 ? '#10b981' : '#f59e0b', fontSize: '0.9rem' }}>₹{paymentAmt}</div>
                                {app.paymentId && (
                                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px', wordBreak: 'break-all', maxWidth: '100px' }}>
                                    {String(app.paymentId).replace('FREE_TEST_', 'Free-')}
                                  </div>
                                )}
                              </td>
                              {!isSalaryHr && (
                                <td>
                                  <div style={{ fontWeight: 700, color: myInc > 0 ? '#10b981' : '#64748b', fontSize: '0.9rem' }}>₹{myInc}</div>
                                  {myInc > 0 && app.incentiveStatus === 'Paid' && (
                                    <span style={{ fontSize: '0.7rem', background: '#10b981', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>Paid ✓</span>
                                  )}
                                </td>
                              )}
                              <td>
                                <div>{getStatusBadge(app.status, app)}</div>
                                {(app.followUpAssignedName || app.followUpStatus) && (
                                  <div style={{ marginTop: '4px', fontSize: '0.72rem', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '4px', padding: '2px 5px', fontWeight: 600 }}>
                                    🎧 {app.followUpAssignedName || 'Follow-up HR'}: <strong style={{ color: '#047857' }}>{app.followUpStatus || 'Assigned'}</strong>
                                  </div>
                                )}
                                {app.hasMultipleHrApplications && (() => {
                                  const amIOwner = app.isOwnerHr !== undefined
                                    ? Boolean(app.isOwnerHr)
                                    : (String(app.ownerHrId || '') === String(currentUser?.id || '') || (app.ownerHrCode && String(app.ownerHrCode).toLowerCase() === String(currentUser?.referralCode || '').toLowerCase()));
                                  return amIOwner ? (
                                    <div style={{ marginTop: '4px', fontSize: '0.72rem', background: '#ecfdf5', color: '#047857', border: '1px solid #6ee7b7', borderRadius: '6px', padding: '3px 7px', fontWeight: 800 }}>
                                      👑 This Candidate Owner is You
                                    </div>
                                  ) : (
                                    <div style={{ marginTop: '4px', fontSize: '0.72rem', background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: '6px', padding: '3px 7px', fontWeight: 800 }}>
                                      🔒 Owner: {app.ownerHrName || app.ownerHrCode}{app.ownerHrCode ? ` (${app.ownerHrCode})` : ''}
                                    </div>
                                  );
                                })()}
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '6px', flexDirection: 'column' }}>
                                  <button className="btn-primary" style={{ padding: '4px 10px', fontSize: '0.775rem' }} onClick={() => openStatus(app)}>
                                    Update Status
                                  </button>
                                  {(() => {
                                    const offer = extractOffer(app);
                                    if (!offer || !offer.url) return null;
                                    return (
                                      <a href={offer.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', padding: '4px 10px', fontSize: '0.74rem', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: '6px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>
                                        📄 Offer Letter ✓
                                      </a>
                                    );
                                  })()}
                                  <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: '0.775rem', background: '#eff6ff', color: '#1d4ed8' }} onClick={() => openInterview(app)}>
                                    <Calendar size={12} /> Schedule Interview
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards View (same as Admin Applications) */}
                  <div className="applications-mobile-cards">
                    {filteredApps.map(app => {
                      const paymentAmt = getHrPaymentAmount(app);
                      const myInc = getMyIncentive(app);
                      return (
                        <div
                          key={app.id}
                          style={{
                            background: getHrBankGradient(app.companyName),
                            borderRadius: '18px',
                            border: '1.5px solid rgba(255, 255, 255, 0.22)',
                            boxShadow: '0 10px 24px rgba(30, 41, 59, 0.35), inset 0 1px 0 rgba(255,255,255,0.2)',
                            padding: '16px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '12px',
                            color: '#ffffff',
                            position: 'relative',
                            overflow: 'hidden'
                          }}
                        >
                          <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '110px', height: '110px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />

                          {/* Name + Job + Company + Status */}
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', position: 'relative', zIndex: 1 }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.15rem', lineHeight: 1.2 }}>{app.candidateName}</div>
                              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255, 255, 255, 0.95)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span>{app.jobTitle}</span>
                                <span style={{ background: 'rgba(255, 255, 255, 0.22)', color: '#ffffff', border: '1px solid rgba(255, 255, 255, 0.35)', padding: '2px 8px', borderRadius: '6px', fontWeight: 700, fontSize: '0.78rem' }}>
                                  🏛️ {app.companyName}
                                </span>
                              </div>
                            </div>
                            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                              {isCandidateSelected(app.status) ? (
                                <FicClosedSeal app={app} isTable={false} />
                              ) : (
                                getStatusBadge(app.status, app)
                              )}
                              {(app.followUpAssignedName || app.followUpStatus) && (
                                <span style={{ fontSize: '0.7rem', background: 'rgba(255, 255, 255, 0.22)', color: '#ffffff', border: '1px solid rgba(255, 255, 255, 0.35)', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                  🎧 {app.followUpAssignedName || 'Follow-up'}: {app.followUpStatus || 'Assigned'}
                                </span>
                              )}
                              {app.hasMultipleHrApplications && (() => {
                                const amIOwner = app.isOwnerHr !== undefined
                                  ? Boolean(app.isOwnerHr)
                                  : (String(app.ownerHrId || '') === String(currentUser?.id || '') || (app.ownerHrCode && String(app.ownerHrCode).toLowerCase() === String(currentUser?.referralCode || '').toLowerCase()));
                                return amIOwner ? (
                                  <span style={{ fontSize: '0.7rem', background: '#ecfdf5', color: '#047857', border: '1px solid #6ee7b7', padding: '2px 7px', borderRadius: '6px', fontWeight: 800 }}>
                                    👑 This Candidate Owner is You
                                  </span>
                                ) : (
                                  <span style={{ fontSize: '0.7rem', background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', padding: '2px 7px', borderRadius: '6px', fontWeight: 800 }}>
                                    🔒 Owner: {app.ownerHrName || app.ownerHrCode}
                                  </span>
                                );
                              })()}
                            </div>
                          </div>

                          {/* App ID + Date/Time */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', borderBottom: '1px solid rgba(255, 255, 255, 0.2)', paddingBottom: '8px', position: 'relative', zIndex: 1 }}>
                            <span style={{ fontWeight: 800, color: '#ffffff' }}>#{app.applicationNumber || '-'}</span>
                            <span style={{ color: '#ffffff', fontWeight: 600 }}>
                              {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                              {app.appliedAt && ` • 🕒 ${new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`}
                            </span>
                          </div>

                          {/* Contact & Bio Pills */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '0.78rem', position: 'relative', zIndex: 1 }}>
                            {app.candidateMobile && <a href={`tel:${app.candidateMobile}`} style={glassPill}>📱 {app.candidateMobile}</a>}
                            {app.candidateEmail && (
                              <a href={`mailto:${app.candidateEmail}`} style={{ ...glassPill, wordBreak: 'break-all' }} title={app.candidateEmail}>
                                ✉️ {app.candidateEmail}
                              </a>
                            )}
                            <span style={{ ...glassPill, fontWeight: 600 }}>💼 {app.candidateExperience || 'Fresher'}</span>
                            <span style={{ ...glassPill, fontWeight: 600 }}>🏙️ {app.candidateLocation || 'N/A'}</span>
                            {app.candidateDOB && <span style={{ ...glassPill, fontWeight: 600 }}>🎂 {app.candidateDOB}</span>}
                            {app.candidateResumeUrl && (
                              <a href={app.candidateResumeUrl} target="_blank" rel="noreferrer" style={glassPill}>
                                <FileText size={12} color="#ffffff" /> Resume
                              </a>
                            )}
                          </div>

                          {/* Referrer + Fee + Incentive */}
                          <div style={{ background: 'rgba(0, 0, 0, 0.22)', borderRadius: '10px', padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', border: '1px solid rgba(255, 255, 255, 0.18)', position: 'relative', zIndex: 1, gap: '8px', flexWrap: 'wrap' }}>
                            <div>
                              <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>HR: </span>
                              <span style={{ fontWeight: 800 }}>{getReferrerLabel(app)}</span>
                            </div>
                            <div>
                              <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>Fee: </span>
                              <span style={{ fontWeight: 800, color: '#fef08a' }}>₹{paymentAmt}</span>
                              {!isSalaryHr && myInc > 0 && <span style={{ marginLeft: '6px', color: '#bbf7d0', fontWeight: 800 }}>(Inc: ₹{myInc})</span>}
                            </div>
                          </div>

                          {/* Actions */}
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', position: 'relative', zIndex: 1 }}>
                            <button
                              style={{ padding: '8px 12px', fontSize: '0.8rem', fontWeight: 800, borderRadius: '8px', border: 'none', background: '#ffffff', color: '#0f172a', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.25)' }}
                              onClick={() => openStatus(app)}
                            >
                              Update Status
                            </button>
                            {(() => {
                              const offer = extractOffer(app);
                              if (!offer || !offer.url) return null;
                              return (
                                <a
                                  href={offer.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ padding: '8px 12px', fontSize: '0.78rem', fontWeight: 800, borderRadius: '8px', border: '1px solid #86efac', background: '#ecfdf5', color: '#047857', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                                >
                                  📄 Offer Letter ✓
                                </a>
                              );
                            })()}
                            <button
                              style={{ padding: '8px 12px', fontSize: '0.8rem', fontWeight: 700, borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.4)', background: 'rgba(255, 255, 255, 0.22)', color: '#ffffff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                              onClick={() => openInterview(app)}
                            >
                              <Calendar size={13} color="#ffffff" /> Interview
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* Interviews Tab */}
        {activeTab === 'interviews' && (
          <div className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.3rem', color: '#0f172a', margin: 0 }}>Scheduled Interviews</h3>
            </div>

            {interviews.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem', background: 'white', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                <CalendarDays size={64} color="#94a3b8" style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                <h3 style={{ fontSize: '1.4rem', color: '#334155', marginBottom: '0.5rem' }}>No Scheduled Interviews</h3>
                <p style={{ color: '#64748b' }}>When you schedule interviews for candidates, they will appear here.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Process</th>
                      <th>Date & Time</th>
                      <th>Mode & Details</th>
                      <th style={{ minWidth: '180px' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {interviews.map(int => {
                      const relatedApp = stats?.applications?.find(a => a.id === int.applicationId);
                      return (
                        <tr key={int.id}>
                          <td>
                            <div style={{ fontWeight: 700, color: '#1e293b' }}>{relatedApp ? relatedApp.candidateName : int.candidateName}</div>
                            {(relatedApp?.candidateMobile || int.candidateMobile) && (
                              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                                📱 {relatedApp?.candidateMobile || int.candidateMobile}
                              </div>
                            )}
                            {(relatedApp?.candidateResumeUrl || int.candidateResumeUrl) && (
                              <div style={{ marginTop: '4px' }}>
                                <a
                                  href={relatedApp?.candidateResumeUrl || int.candidateResumeUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    fontSize: '0.75rem',
                                    color: '#059669',
                                    textDecoration: 'none',
                                    fontWeight: 700
                                  }}
                                >
                                  <FileText size={12} /> View Resume ➔
                                </a>
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ fontSize: '0.85rem', color: '#0f172a', fontWeight: 600 }}>{relatedApp ? relatedApp.jobTitle : int.jobTitle}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{relatedApp ? relatedApp.companyName : int.companyName}</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Calendar size={14} color="#2563eb" /> {new Date(int.date).toLocaleDateString()}
                            </div>
                            <div style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                              🕒 {int.time}
                            </div>
                          </td>
                          <td>
                            <span style={{
                              background: int.mode === 'Online' ? '#dbeafe' : '#fef3c7',
                              color: int.mode === 'Online' ? '#1d4ed8' : '#b45309',
                              padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600
                            }}>
                              {int.mode}
                            </span>
                            {int.mode === 'Online' && int.meetingLink && (
                              <a href={int.meetingLink} target="_blank" rel="noreferrer" style={{ display: 'block', fontSize: '0.8rem', color: '#2563eb', marginTop: '6px' }}>Join Link</a>
                            )}
                            {int.mode === 'Offline' && int.location && (
                              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '6px' }}>{int.location}</div>
                            )}
                          </td>

                          <td>
                            <select
                              className="status-dropdown"
                              value={int.status || 'Scheduled'}
                              onChange={(e) => handleInterviewStatusChange(int.id || int._id, e.target.value)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                border: '1.5px solid #cbd5e1',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                backgroundColor: '#f8fafc',
                                color: '#0f172a',
                                cursor: 'pointer',
                                outline: 'none'
                              }}
                            >
                              <option value="Scheduled">Scheduled</option>
                              <option value="Selected">Selected</option>
                              <option value="Closed">🤝 Closed</option>
                              <option value="Rejected">Rejected</option>
                              <option value="Document Submitted">Document Submitted</option>
                              <optgroup label="── Document Submitted Stages ──">
                                <option value="CRM Applied">↳ CRM Applied</option>
                                <option value="CRM Not Applied">↳ CRM Not Applied</option>
                                <option value="L1 Finished">↳ L1 Finished</option>
                                <option value="L1 Result Waiting">↳ L1 Result Waiting</option>
                                <option value="L1 Reject">↳ L1 Reject</option>
                                <option value="L2 Finished">↳ L2 Finished</option>
                                <option value="L2 Result Waiting">↳ L2 Result Waiting</option>
                                <option value="L2 Reject">↳ L2 Reject</option>
                                <option value="Enrollment Waiting">↳ Enrollment Waiting</option>
                              </optgroup>
                              <option value="L1 Selected">L1 Selected</option>
                              <option value="L2 Selected">L2 Selected</option>
                              <option value="2 Times re-scheduled interview">2 Times re-scheduled interview</option>
                              <option value="Enrollment">Enrollment</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Dedicated Job Openings Tab with Individual Referral Links */}
        {activeTab === 'job_openings' && (
          <div className="animate-fade">
            {/* Header Hero Banner */}
            <div style={{
              background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 50%, #1d4ed8 100%)',
              borderRadius: '16px',
              padding: '1.75rem',
              color: 'white',
              marginBottom: '1.5rem',
              boxShadow: '0 8px 24px rgba(37, 99, 235, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.5px' }}>
                      INDIVIDUAL JOB REFERRALS
                    </span>
                    <span style={{ background: '#22c55e', color: '#fff', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 800 }}>
                      {directJobs.length} Active Openings
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '0 0 6px 0', color: '#ffffff' }}>
                    Job Openings & Referral Links
                  </h2>
                  <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.92rem', margin: 0, maxWidth: '680px', lineHeight: 1.5 }}>
                    Share dedicated opening links with candidates. When a candidate opens a link, they view <strong>only that specific job</strong>, and your referral code (<strong>{currentUser.referralCode}</strong>) is automatically tracked.
                  </p>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', padding: '12px 18px', borderRadius: '12px', backdropFilter: 'blur(4px)', textAlign: 'right' }}>
                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase', fontWeight: 700 }}>Your Referral Code</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#fef08a', letterSpacing: '1px', marginTop: '2px' }}>
                    {currentUser.referralCode}
                  </div>
                </div>
              </div>

              {/* Dedicated Banking Jobs Link Banner */}
              <div style={{
                background: 'rgba(0,0,0,0.25)',
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                fontSize: '0.85rem'
              }}>
                <span style={{ color: 'rgba(255,255,255,0.95)' }}>
                  🏦 <strong>Banking Jobs Link:</strong> {bankingReferralLink}
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    onClick={copyBankingLink}
                    style={{
                      background: copiedBanking ? '#10b981' : '#ffffff',
                      color: copiedBanking ? '#ffffff' : '#1e3a8a',
                      border: 'none',
                      padding: '6px 14px',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                    }}
                  >
                    {copiedBanking ? '✓ Copied Banking Link!' : '📋 Copy Banking Link'}
                  </button>
                  <button
                    onClick={copyToClipboard}
                    style={{
                      background: copied ? '#10b981' : 'rgba(255,255,255,0.18)',
                      color: '#ffffff',
                      border: '1px solid rgba(255,255,255,0.35)',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                    title="Copy general all-jobs portal link"
                  >
                    {copied ? '✓ Copied All-Jobs Link' : 'Copy All-Jobs Link'}
                  </button>
                </div>
              </div>
            </div>

            {/* FIC Banking Training 100% Placement or Refund — Main & Bank-Wise Separate Links */}
            <div style={{
              background: 'linear-gradient(135deg, #6b0f37 0%, #831843 50%, #97144d 100%)',
              borderRadius: '16px',
              padding: '1.25rem 1.4rem',
              marginBottom: '1.5rem',
              color: '#ffffff',
              boxShadow: '0 10px 26px rgba(151, 20, 77, 0.28)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#fbcfe8' }}>
                    SEPARATE PROGRAM & BANK LINKS
                  </div>
                  <h3 style={{ margin: '2px 0 0', fontSize: '1.15rem', fontWeight: 900, color: '#ffffff' }}>
                    🏦 FIC Banking Training 100% placement or Refund
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'rgba(255,255,255,0.88)' }}>
                    Share the main program link or pick a specific bank link below — candidate opens directly to that bank's roadmap!
                  </p>
                </div>
                <button
                  onClick={() => setShowFicBankLinks(prev => !prev)}
                  style={{
                    background: 'rgba(255,255,255,0.18)',
                    color: '#ffffff',
                    border: '1px solid rgba(255,255,255,0.35)',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {showFicBankLinks ? `Hide Bank Links (${ficBankingCompanies.length}) ▲` : `Show Bank Links (${ficBankingCompanies.length}) ▼`}
                </button>
              </div>

              {/* Main Program Link Row */}
              <div style={{
                background: 'rgba(0,0,0,0.24)',
                borderRadius: '10px',
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: showFicBankLinks ? '12px' : 0
              }}>
                <span style={{ fontSize: '0.8rem', color: '#fdf2f8', wordBreak: 'break-all', flex: 1, minWidth: '220px' }}>
                  <strong>Main Program Link:</strong> {ficBankingTrainingLink}
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => copyFicBankingLink(null)}
                    style={{
                      background: copiedFicBankKey === 'main' ? '#10b981' : '#ffffff',
                      color: copiedFicBankKey === 'main' ? '#ffffff' : '#831843',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '7px',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    {copiedFicBankKey === 'main' ? '✓ Copied!' : '📋 Copy Main Link'}
                  </button>
                  <button
                    onClick={() => shareFicBankingOnWhatsApp(null)}
                    style={{
                      background: '#25D366',
                      color: '#ffffff',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '7px',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    💬 WhatsApp
                  </button>
                </div>
              </div>

              {/* Individual Bank Links Grid */}
              {showFicBankLinks && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                  gap: '10px'
                }}>
                  {ficBankingCompanies.map((comp) => {
                    const bankKey = `bank_${comp.id || comp.name}`;
                    const bankUrl = getFicBankingBankLink(comp);
                    const isCopied = copiedFicBankKey === bankKey;
                    const bankRoles = getFicBankRoles(comp);
                    return (
                      <div
                        key={comp.id || comp.name}
                        style={{
                          background: 'rgba(255,255,255,0.12)',
                          border: '1px solid rgba(255,255,255,0.22)',
                          borderRadius: '10px',
                          padding: '10px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px'
                        }}
                      >
                        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#ffffff' }}>
                          🏦 {comp.name}
                        </div>
                        <div style={{
                          fontSize: '0.7rem',
                          color: '#fbcfe8',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          background: 'rgba(0,0,0,0.2)',
                          padding: '4px 8px',
                          borderRadius: '6px'
                        }} title={bankUrl}>
                          {bankUrl}
                        </div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            onClick={() => copyFicBankingLink(comp)}
                            style={{
                              flex: 1,
                              background: isCopied ? '#10b981' : '#ffffff',
                              color: isCopied ? '#ffffff' : '#831843',
                              border: 'none',
                              padding: '5px 8px',
                              borderRadius: '6px',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            {isCopied ? '✓ Copied!' : '📋 Copy Link'}
                          </button>
                          <button
                            onClick={() => shareFicBankingOnWhatsApp(comp)}
                            style={{
                              background: '#25D366',
                              color: '#ffffff',
                              border: 'none',
                              padding: '5px 10px',
                              borderRadius: '6px',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            WhatsApp
                          </button>
                        </div>

                        {bankRoles.length > 0 && (
                          <div style={{
                            marginTop: '4px',
                            paddingTop: '8px',
                            borderTop: '1px dashed rgba(255,255,255,0.25)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px'
                          }}>
                            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fbcfe8', letterSpacing: '0.3px' }}>
                              🎯 ROLE-WISE LINKS ({bankRoles.length}):
                            </div>
                            {bankRoles.map((roleJob) => {
                              const rKey = `role_${roleJob.id || roleJob._id}`;
                              const rCopied = copiedFicBankKey === rKey;
                              const roleUrl = getFicRoleLink(roleJob);
                              return (
                                <div
                                  key={roleJob.id || roleJob._id}
                                  style={{
                                    background: 'rgba(0,0,0,0.22)',
                                    borderRadius: '8px',
                                    padding: '6px 8px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '5px',
                                    border: '1px solid rgba(255,255,255,0.14)'
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.25 }} title={roleUrl}>
                                      • {roleJob.title}
                                    </span>
                                    {(roleJob.interviewCrackFee || roleJob.trainingFee || (roleJob.ficTrainingOfferEnabled && roleJob.ficTrainingOfferFee)) && (() => {
                                      const endD = String(roleJob.ficTrainingOfferEndDate || '').trim();
                                      const istN = new Date(Date.now() + 330 * 60 * 1000);
                                      const tStr = `${istN.getUTCFullYear()}-${String(istN.getUTCMonth() + 1).padStart(2, '0')}-${String(istN.getUTCDate()).padStart(2, '0')}`;
                                      const daysLeft = endD ? Math.round((Date.parse(`${endD}T00:00:00+05:30`) - Date.parse(`${tStr}T00:00:00+05:30`)) / 86400000) : null;
                                      const offerValid = Boolean(roleJob.ficTrainingOfferEnabled && roleJob.ficTrainingOfferFee && (daysLeft === null || isNaN(daysLeft) || daysLeft >= 0));
                                      return (
                                        <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#fde047', whiteSpace: 'nowrap' }}>
                                          {offerValid
                                            ? `🎁 ${roleJob.ficTrainingOfferFee}${daysLeft !== null && !isNaN(daysLeft) ? ` (${daysLeft === 0 ? 'Ends Today' : `${daysLeft}d left`})` : ''}`
                                            : (roleJob.interviewCrackFee || roleJob.trainingFee)}
                                        </span>
                                      );
                                    })()}
                                  </div>
                                  <div style={{ display: 'flex', gap: '6px' }}>
                                    <button
                                      type="button"
                                      onClick={() => copyFicRoleLink(roleJob, comp)}
                                      style={{
                                        flex: 1,
                                        background: rCopied ? '#10b981' : 'rgba(255,255,255,0.94)',
                                        color: rCopied ? '#ffffff' : '#831843',
                                        border: 'none',
                                        padding: '4px 8px',
                                        borderRadius: '5px',
                                        fontSize: '0.7rem',
                                        fontWeight: 800,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      {rCopied ? '✓ Copied!' : '📋 Copy Role'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => shareFicRoleOnWhatsApp(roleJob, comp)}
                                      style={{
                                        background: '#25D366',
                                        color: '#ffffff',
                                        border: 'none',
                                        padding: '4px 8px',
                                        borderRadius: '5px',
                                        fontSize: '0.7rem',
                                        fontWeight: 800,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      WhatsApp
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Search & Filter Toolbar */}
            <div style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '1rem 1.25rem',
              marginBottom: '1.5rem',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', gap: '12px', flex: 1, minWidth: '280px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                  <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    placeholder="Search by job title, bank, or location..."
                    value={directJobSearch}
                    onChange={(e) => setDirectJobSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px 9px 36px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  {directJobSearch && (
                    <button
                      onClick={() => setDirectJobSearch('')}
                      style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <select
                  value={directJobCompanyFilter}
                  onChange={(e) => setDirectJobCompanyFilter(e.target.value)}
                  style={{
                    padding: '9px 14px',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.875rem',
                    background: '#ffffff',
                    outline: 'none',
                    fontWeight: 600,
                    color: '#334155'
                  }}
                >
                  <option value="all">All Companies / Banks</option>
                  {Array.from(new Set(directJobs.map(j => j.companyName).filter(Boolean))).map(comp => (
                    <option key={comp} value={comp}>{comp}</option>
                  ))}
                </select>
              </div>

              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b' }}>
                Showing {filteredDirectJobs.length} of {directJobs.length} jobs
              </div>
            </div>

            {/* Jobs Cards Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
              gap: '16px'
            }}>
              {filteredDirectJobs.map((job) => {
                const compColor = getCompanyColor(job.companyName);
                const directLink = `${candidatePortalBaseUrl}/?job=${job.id}&ref=${currentUser.referralCode}`;
                const isCopied = copiedJobId === job.id;

                return (
                  <div
                    key={job.id}
                    style={{
                      background: '#ffffff',
                      borderRadius: '14px',
                      border: '1.5px solid #e2e8f0',
                      padding: '1.25rem',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '14px',
                      transition: 'all 0.2s',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-3px)';
                      e.currentTarget.style.boxShadow = '0 10px 24px rgba(15, 23, 42, 0.08)';
                      e.currentTarget.style.borderColor = compColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(15, 23, 42, 0.04)';
                      e.currentTarget.style.borderColor = '#e2e8f0';
                    }}
                  >
                    {/* Top border color strip */}
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: compColor }} />

                    {/* Job & Company Info */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          {job.companyLogo ? (
                            <img
                              src={job.companyLogo}
                              alt={job.companyName}
                              style={{ width: '42px', height: '42px', objectFit: 'contain', background: '#f8fafc', padding: '4px', borderRadius: '8px', border: '1px solid #e2e8f0', flexShrink: 0 }}
                            />
                          ) : (
                            <div style={{ width: '42px', height: '42px', borderRadius: '8px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', flexShrink: 0 }}>
                              <Briefcase size={20} />
                            </div>
                          )}
                          <div>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0, lineHeight: 1.3 }}>
                              {job.title}
                            </h3>
                            <div style={{ fontSize: '0.85rem', color: compColor, fontWeight: 700, marginTop: '2px' }}>
                              {job.companyName}
                            </div>
                          </div>
                        </div>

                        <span style={{
                          background: '#ecfdf5',
                          color: '#059669',
                          border: '1px solid #a7f3d0',
                          padding: '3px 8px',
                          borderRadius: '12px',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          flexShrink: 0
                        }}>
                          {job.status || 'Active'}
                        </span>
                      </div>

                      {/* Specs Row */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                        {job.salary && (
                          <span style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', padding: '3px 9px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            💰 {job.salary}
                          </span>
                        )}
                        {job.location && (
                          <span style={{ background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', padding: '3px 9px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <MapPin size={12} color="#64748b" /> {job.location}
                          </span>
                        )}
                        {job.categoryName && (
                          <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '3px 9px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600 }}>
                            {job.categoryName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Dedicated Referral Link Box */}
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>
                        Direct Job Referral Link
                      </div>
                      <div style={{
                        background: '#f8fafc',
                        border: '1px dashed #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px'
                      }}>
                        <code style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {directLink}
                        </code>
                      </div>

                      {/* Action Buttons */}
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        <button
                          onClick={() => copyJobReferralLink(job.id)}
                          style={{
                            flex: 1,
                            background: isCopied ? '#10b981' : '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            boxShadow: isCopied ? '0 2px 8px rgba(16, 185, 129, 0.3)' : '0 2px 8px rgba(37, 99, 235, 0.25)',
                            transition: 'all 0.2s'
                          }}
                        >
                          {isCopied ? <Check size={14} /> : <Copy size={14} />}
                          <span>{isCopied ? 'Copied Link!' : 'Copy Link'}</span>
                        </button>

                        <button
                          onClick={() => shareJobOnWhatsApp(job)}
                          style={{
                            background: '#25D366',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            boxShadow: '0 2px 8px rgba(37, 211, 102, 0.3)'
                          }}
                          title="Share on WhatsApp"
                        >
                          <Send size={14} />
                          <span>WhatsApp</span>
                        </button>

                        <button
                          onClick={() => window.open(directLink, '_blank')}
                          style={{
                            background: '#f8fafc',
                            color: '#475569',
                            border: '1.5px solid #cbd5e1',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px'
                          }}
                          title="Preview Candidate View"
                        >
                          <ExternalLink size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredDirectJobs.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', marginTop: '1rem' }}>
                <Briefcase size={44} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
                <h4 style={{ fontSize: '1.15rem', color: '#0f172a', fontWeight: 700, margin: '0 0 6px 0' }}>No Matching Jobs Found</h4>
                <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0 0 1rem 0' }}>Try searching with a different job title or clear your filters.</p>
                <button
                  onClick={() => { setDirectJobSearch(''); setDirectJobCompanyFilter('all'); }}
                  style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Reset Search
                </button>
              </div>
            )}
          </div>
        )}

        {/* Dedicated IT Programs Tab with Individual Referral Links */}
        {activeTab === 'it_programs' && (
          <div className="animate-fade">
            {/* Header Hero Banner */}
            <div style={{
              background: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 45%, #4f46e5 100%)',
              borderRadius: '16px',
              padding: '1.75rem',
              color: 'white',
              marginBottom: '1.5rem',
              boxShadow: '0 8px 24px rgba(79, 70, 229, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.5px' }}>
                      INDIVIDUAL IT PROGRAM REFERRALS
                    </span>
                    <span style={{ background: '#22c55e', color: '#fff', padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 800 }}>
                      {itProcesses.length} IT Programs Available
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '0 0 6px 0', color: '#ffffff' }}>
                    IT Training Programs & Referral Links
                  </h2>
                  <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.92rem', margin: 0, maxWidth: '680px', lineHeight: 1.5 }}>
                    Share dedicated IT program tracks with candidates. When a candidate opens a link, they view <strong>only that specific training program</strong> (with roadmap, phases, stipend & fee details), and your referral code (<strong>{currentUser.referralCode}</strong>) is automatically tracked.
                  </p>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', padding: '12px 18px', borderRadius: '12px', backdropFilter: 'blur(4px)', textAlign: 'right' }}>
                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase', fontWeight: 700 }}>Your Referral Code</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#fef08a', letterSpacing: '1px', marginTop: '2px' }}>
                    {currentUser.referralCode}
                  </div>
                </div>
              </div>

              {/* General IT Catalog Link */}
              <div style={{
                background: 'rgba(0,0,0,0.25)',
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                fontSize: '0.85rem'
              }}>
                <span style={{ color: 'rgba(255,255,255,0.95)' }}>
                  🎓 <strong>Overall IT Catalog Link:</strong> {candidatePortalBaseUrl}/#it_training?ref={currentUser.referralCode}
                </span>
                <button
                  onClick={() => {
                    const catalogUrl = `${candidatePortalBaseUrl}/#it_training?ref=${currentUser.referralCode}`;
                    navigator.clipboard.writeText(catalogUrl);
                    showToast('Overall IT Catalog referral link copied!');
                  }}
                  style={{
                    background: '#ffffff',
                    color: '#3730a3',
                    border: 'none',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Copy IT Catalog Link
                </button>
              </div>
            </div>

            {/* Search & Category Filter Toolbar */}
            <div style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '1rem 1.25rem',
              marginBottom: '1.5rem',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', gap: '12px', flex: 1, minWidth: '280px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                  <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    placeholder="Search by role, track (Python, Java, MERN), or process..."
                    value={itProgramSearch}
                    onChange={(e) => setItProgramSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px 9px 36px',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  {itProgramSearch && (
                    <button
                      onClick={() => setItProgramSearch('')}
                      style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setItCategoryFilter('all')}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: '1.5px solid',
                      borderColor: itCategoryFilter === 'all' ? '#4f46e5' : '#cbd5e1',
                      background: itCategoryFilter === 'all' ? '#4f46e5' : '#ffffff',
                      color: itCategoryFilter === 'all' ? '#ffffff' : '#475569'
                    }}
                  >
                    All ({itProcesses.length})
                  </button>
                  <button
                    onClick={() => setItCategoryFilter('Placement')}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: '1.5px solid',
                      borderColor: itCategoryFilter === 'Placement' ? '#8b5cf6' : '#cbd5e1',
                      background: itCategoryFilter === 'Placement' ? '#8b5cf6' : '#ffffff',
                      color: itCategoryFilter === 'Placement' ? '#ffffff' : '#475569'
                    }}
                  >
                    100% Placement ({itProcesses.filter(p => p.itCategory === 'Placement').length})
                  </button>
                  <button
                    onClick={() => setItCategoryFilter('Fast Track')}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: '1.5px solid',
                      borderColor: itCategoryFilter === 'Fast Track' ? '#ea580c' : '#cbd5e1',
                      background: itCategoryFilter === 'Fast Track' ? '#ea580c' : '#ffffff',
                      color: itCategoryFilter === 'Fast Track' ? '#ffffff' : '#475569'
                    }}
                  >
                    ⚡ Fast Track ({itProcesses.filter(p => p.itCategory === 'Fast Track').length})
                  </button>
                  <button
                    onClick={() => setItCategoryFilter('Course')}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: '1.5px solid',
                      borderColor: itCategoryFilter === 'Course' ? '#0284c7' : '#cbd5e1',
                      background: itCategoryFilter === 'Course' ? '#0284c7' : '#ffffff',
                      color: itCategoryFilter === 'Course' ? '#ffffff' : '#475569'
                    }}
                  >
                    IT Courses ({itProcesses.filter(p => p.itCategory === 'Course').length})
                  </button>
                  <button
                    onClick={() => setItCategoryFilter('Internship')}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: '1.5px solid',
                      borderColor: itCategoryFilter === 'Internship' ? '#059669' : '#cbd5e1',
                      background: itCategoryFilter === 'Internship' ? '#059669' : '#ffffff',
                      color: itCategoryFilter === 'Internship' ? '#ffffff' : '#475569'
                    }}
                  >
                    Internships ({itProcesses.filter(p => p.itCategory === 'Internship').length})
                  </button>
                </div>
              </div>

              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b' }}>
                Showing {filteredItPrograms.length} of {itProcesses.length} IT programs
              </div>
            </div>

            {/* IT Programs Cards Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
              gap: '16px'
            }}>
              {filteredItPrograms.map((proc) => {
                const isPlacement = proc.itCategory === 'Placement';
                const isCourse = proc.itCategory === 'Course';
                const isIntern = proc.itCategory === 'Internship';

                const themeColor = isPlacement ? '#6366f1' : isCourse ? '#0284c7' : '#059669';
                const badgeBg = isPlacement ? '#eef2ff' : isCourse ? '#f0f9ff' : '#ecfdf5';
                const badgeColor = isPlacement ? '#4338ca' : isCourse ? '#0369a1' : '#047857';

                const directLink = `${candidatePortalBaseUrl}/?job=${proc.id}&ref=${currentUser.referralCode}`;
                const isCopied = copiedItId === proc.id;

                return (
                  <div
                    key={proc.id}
                    style={{
                      background: '#ffffff',
                      borderRadius: '14px',
                      border: '1.5px solid #e2e8f0',
                      padding: '1.25rem',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '14px',
                      transition: 'all 0.2s',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-3px)';
                      e.currentTarget.style.boxShadow = '0 10px 24px rgba(15, 23, 42, 0.08)';
                      e.currentTarget.style.borderColor = themeColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(15, 23, 42, 0.04)';
                      e.currentTarget.style.borderColor = '#e2e8f0';
                    }}
                  >
                    {/* Top border color strip */}
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: themeColor }} />

                    {/* Header info */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{
                            background: '#f1f5f9',
                            color: '#334155',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            letterSpacing: '0.3px',
                            textTransform: 'uppercase'
                          }}>
                            {proc.processName || 'PROGRAM'}
                          </span>
                          <span style={{
                            background: badgeBg,
                            color: badgeColor,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 700
                          }}>
                            {isPlacement ? '100% Placement' : isCourse ? 'IT Course' : 'Free Internship'}
                          </span>
                        </div>

                        {proc.stipend && proc.stipend !== '0' && (
                          <span style={{
                            background: '#fef3c7',
                            color: '#92400e',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 800
                          }}>
                            Stipend ₹{proc.stipend}
                          </span>
                        )}
                      </div>

                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px 0', lineHeight: 1.3 }}>
                        {proc.role || 'Software Engineer Trainee'}
                      </h3>
                      <div style={{ fontSize: '0.85rem', color: themeColor, fontWeight: 600, lineHeight: 1.4, marginBottom: '10px' }}>
                        {proc.programTitle || 'FIC IT Placement Programme'}
                      </div>

                      {/* Detail Chips */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '10px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #f1f5f9', fontSize: '0.78rem' }}>
                        <div>
                          <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem' }}>DURATION</span>
                          <strong style={{ color: '#0f172a' }}>{proc.trainingPeriod || '6 Months'}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem' }}>SALARY / PACKAGE</span>
                          <strong style={{ color: '#0f172a' }}>{proc.salary || 'Not Applicable'}</strong>
                        </div>
                        {proc.trainingFee && (
                          <div>
                            <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem' }}>FEE STRUCTURE</span>
                            <strong style={{ color: '#0f172a' }}>{proc.trainingFee}</strong>
                          </div>
                        )}
                        {proc.bondPeriod && (
                          <div>
                            <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem' }}>BOND PERIOD</span>
                            <strong style={{ color: '#0f172a' }}>{proc.bondPeriod}</strong>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Referral Link & Actions */}
                    <div>
                      {/* Link Preview Bar */}
                      <div style={{
                        background: '#f8fafc',
                        border: '1px dashed #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px'
                      }}>
                        <code style={{ fontSize: '0.75rem', color: themeColor, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {directLink}
                        </code>
                      </div>

                      {/* Action Buttons */}
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        <button
                          onClick={() => copyItReferralLink(proc.id)}
                          style={{
                            flex: 1,
                            background: isCopied ? '#10b981' : themeColor,
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            boxShadow: isCopied ? '0 2px 8px rgba(16, 185, 129, 0.3)' : `0 2px 8px ${themeColor}44`,
                            transition: 'all 0.2s'
                          }}
                        >
                          {isCopied ? <Check size={14} /> : <Copy size={14} />}
                          <span>{isCopied ? 'Copied Link!' : 'Copy Link'}</span>
                        </button>

                        <button
                          onClick={() => shareItOnWhatsApp(proc)}
                          style={{
                            background: '#25D366',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            boxShadow: '0 2px 8px rgba(37, 211, 102, 0.3)'
                          }}
                          title="Share on WhatsApp"
                        >
                          <Send size={14} />
                          <span>WhatsApp</span>
                        </button>

                        <button
                          onClick={() => window.open(directLink, '_blank')}
                          style={{
                            background: '#f8fafc',
                            color: '#475569',
                            border: '1.5px solid #cbd5e1',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px'
                          }}
                          title="Preview Candidate View"
                        >
                          <ExternalLink size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredItPrograms.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', marginTop: '1rem' }}>
                <GraduationCap size={44} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
                <h4 style={{ fontSize: '1.15rem', color: '#0f172a', fontWeight: 700, margin: '0 0 6px 0' }}>No Matching IT Programs Found</h4>
                <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0 0 1rem 0' }}>Try searching with a different technology or clear your filters.</p>
                <button
                  onClick={() => { setItProgramSearch(''); setItCategoryFilter('all'); }}
                  style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Reset Search
                </button>
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {!isSalaryHr && activeTab === 'jobs' && (
          <div className="animate-fade">
            <div style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.5rem', color: '#0f172a', margin: 0 }}>Incentive Slot</h2>
              <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '4px 0 0 0' }}>
                View all active job requirements and the incentive you earn for each successful selection.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
              {jobs.map((job, index) => {
                const compColor = getCompanyColor(job.companyName);
                const bgGradient = `linear-gradient(135deg, ${compColor} 0%, ${compColor}dd 100%)`;

                if (job.isCombinedItTraining) {
                  return (
                    <div key={job.id} style={{ background: bgGradient, borderRadius: '12px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', position: 'relative', overflow: 'hidden', transition: 'transform 0.2s', color: 'white' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <div style={{ padding: '4px', background: '#ffffff', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.5)', flexShrink: 0, width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img src="/logo.png" alt="FIC Logo" style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '6px' }} />
                        </div>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#ffffff', fontWeight: 800, lineHeight: 1.2 }}>{job.title}</h3>
                          <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.9)', marginTop: '2px', fontWeight: 500 }}>{job.companyName}</div>
                        </div>
                      </div>

                      <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.2)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>
                          {isAgent ? 'Partner Incentive per Candidate:' : 'Your Incentive per Candidate:'}
                        </div>
                        {job.processes.map((p) => (
                          <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.15)', padding: '6px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)' }}>
                            <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.processName}</span>
                            <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                              Rs. {isAgent ? (job.partnerProcessIncentives?.[p.processName] || 0) : (p.hrIncentiveAmount || 0)}
                            </div>
                          </div>
                        ))}
                        {!isAgent && (
                          <button
                            onClick={() => {
                              setSelectedJobForIncentive(job);
                              const initialProc = {};
                              if (job.partnerProcessIncentives) {
                                Object.entries(job.partnerProcessIncentives).forEach(([k, v]) => {
                                  if (Number(v) > 0) initialProc[k] = v;
                                });
                              }
                              setPartnerIncentiveForm({
                                freeJobIncentive: '',
                                paidJobIncentive: '',
                                processIncentives: initialProc
                              });
                              setShowPartnerIncentiveModal(true);
                            }}
                            style={{ background: 'white', color: bgGradient.match(/#([0-9a-fA-F]{6})/)?.[1] ? `#${bgGradient.match(/#([0-9a-fA-F]{6})/)[1]}` : '#333', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', marginTop: '4px' }}
                          >
                            Set Partner Incentive
                          </button>
                        )}
                        <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                          <button
                            onClick={() => copyJobReferralLink(job.id)}
                            style={{
                              flex: 1,
                              background: copiedJobId === job.id ? '#10b981' : 'rgba(255,255,255,0.22)',
                              border: '1px solid rgba(255,255,255,0.4)',
                              color: 'white',
                              padding: '7px 10px',
                              borderRadius: '8px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                              backdropFilter: 'blur(4px)',
                              transition: 'all 0.2s'
                            }}
                          >
                            {copiedJobId === job.id ? <Check size={14} /> : <Copy size={14} />}
                            {copiedJobId === job.id ? 'Copied!' : 'Copy Program Link'}
                          </button>
                          <button
                            onClick={() => shareJobOnWhatsApp(job)}
                            style={{
                              background: '#25D366',
                              border: 'none',
                              color: 'white',
                              padding: '7px 12px',
                              borderRadius: '8px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px',
                              boxShadow: '0 2px 8px rgba(37, 211, 102, 0.4)'
                            }}
                            title="Share on WhatsApp"
                          >
                            <Send size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={job.id} style={{ background: bgGradient, borderRadius: '12px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', position: 'relative', overflow: 'hidden', transition: 'transform 0.2s', color: 'white' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      {job.companyLogo ? (
                        <div style={{ padding: '4px', background: '#ffffff', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.5)', flexShrink: 0, width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img src={job.companyLogo} alt={job.companyName} style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '6px' }} />
                        </div>
                      ) : (
                        <div style={{ width: '44px', height: '44px', background: 'rgba(255,255,255,0.2)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.3)', flexShrink: 0 }}>
                          <Briefcase size={24} color="#ffffff" />
                        </div>
                      )}
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#ffffff', fontWeight: 800, lineHeight: 1.2 }}>{job.title}</h3>
                        <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.9)', marginTop: '2px', fontWeight: 500 }}>{job.companyName}</div>
                      </div>
                    </div>

                    <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.2)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>
                        {isAgent ? 'Partner Incentive per Candidate:' : 'Your Incentive per Candidate:'}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)', padding: '6px 12px', borderRadius: '24px', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>Free Job:</span> Rs. {isAgent ? (job.partnerIncentiveFree || 0) : (job.hrIncentiveFree || 0)}
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)', padding: '6px 12px', borderRadius: '24px', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>Paid Job:</span> Rs. {isAgent ? (job.partnerIncentivePaid || 0) : (job.hrIncentivePaid || 0)}
                        </div>
                      </div>
                      {!isAgent && (
                        <button
                          onClick={() => {
                            setSelectedJobForIncentive(job);
                            setPartnerIncentiveForm({
                              freeJobIncentive: (job.partnerIncentiveFree && Number(job.partnerIncentiveFree) > 0) ? job.partnerIncentiveFree : '',
                              paidJobIncentive: (job.partnerIncentivePaid && Number(job.partnerIncentivePaid) > 0) ? job.partnerIncentivePaid : '',
                              processIncentives: {}
                            });
                            setShowPartnerIncentiveModal(true);
                          }}
                          style={{ background: 'white', color: bgGradient.match(/#([0-9a-fA-F]{6})/)?.[1] ? `#${bgGradient.match(/#([0-9a-fA-F]{6})/)[1]}` : '#333', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', marginTop: '4px' }}
                        >
                          Set Partner Incentive
                        </button>
                      )}
                      <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                        <button
                          onClick={() => copyJobReferralLink(job.id)}
                          style={{
                            flex: 1,
                            background: copiedJobId === job.id ? '#10b981' : 'rgba(255,255,255,0.22)',
                            border: '1px solid rgba(255,255,255,0.4)',
                            color: 'white',
                            padding: '7px 10px',
                            borderRadius: '8px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            backdropFilter: 'blur(4px)',
                            transition: 'all 0.2s'
                          }}
                        >
                          {copiedJobId === job.id ? <Check size={14} /> : <Copy size={14} />}
                          {copiedJobId === job.id ? 'Copied!' : 'Copy Job Link'}
                        </button>
                        <button
                          onClick={() => shareJobOnWhatsApp(job)}
                          style={{
                            background: '#25D366',
                            border: 'none',
                            color: 'white',
                            padding: '7px 12px',
                            borderRadius: '8px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            boxShadow: '0 2px 8px rgba(37, 211, 102, 0.4)'
                          }}
                          title="Share on WhatsApp"
                        >
                          <Send size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
              {jobs.length === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: '#64748b', background: 'white', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  No active incentive slots found.
                </div>
              )}
            </div>
          </div>
        )}


        {activeTab === 'settings' && (
          <div className="animate-fade" style={{ background: 'white', padding: '2rem', borderRadius: '12px', border: '1px solid #e2e8f0', maxWidth: '600px' }}>
            <h3 style={{ fontSize: '1.4rem', color: '#0f172a', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Settings size={22} color="#3b82f6" /> Profile Settings
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '1rem' }}>
                  <div style={{ width: '70px', height: '70px', borderRadius: '50%', overflow: 'hidden', background: '#f1f5f9', border: '2px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {profileData.profilePhoto ? (
                      <img src={profileData.profilePhoto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ fontWeight: 800, color: '#4f46e5', fontSize: '1.5rem' }}>
                        {profileData.name?.charAt(0)?.toUpperCase() || 'H'}
                      </div>
                    )}
                  </div>
                  <div>
                    <label style={{ cursor: photoUploading ? 'not-allowed' : 'pointer', background: '#eef2ff', color: '#4f46e5', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, border: '1px solid #c7d2fe', display: 'inline-flex', alignItems: 'center', gap: '4px', opacity: photoUploading ? 0.7 : 1 }}>
                      {photoUploading ? '⏳ Uploading to Cloudinary...' : '📷 Change Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={photoUploading}
                        style={{ display: 'none' }}
                        onChange={async (e) => {
                          const file = e.target.files[0];
                          if (!file) return;
                          if (file.size > 5 * 1024 * 1024) {
                            showToast('Photo must be less than 5MB', 'error');
                            return;
                          }
                          setPhotoUploading(true);
                          try {
                            const cloudUrl = await uploadToCloudinary(file);
                            setProfileData(prev => ({ ...prev, profilePhoto: cloudUrl }));
                            showToast('Photo uploaded to Cloudinary! Click Save Profile to apply.', 'success');
                          } catch (err) {
                            console.error(err);
                            showToast('Failed to upload photo to Cloudinary', 'error');
                          } finally {
                            setPhotoUploading(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Full Name</label>
                <input
                  type="text"
                  value={profileData.name}
                  onChange={e => setProfileData({ ...profileData, name: e.target.value })}
                  className="form-input"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Email Address</label>
                <input
                  type="email"
                  defaultValue={currentUser.email}
                  readOnly
                  disabled
                  style={{ background: '#f8fafc', width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px dashed #cbd5e1', color: '#64748b', cursor: 'not-allowed', outline: 'none' }}
                  title="Email address cannot be changed"
                />
                <small style={{ color: '#ef4444', display: 'block', marginTop: '4px' }}>* Login email cannot be changed.</small>
              </div>

              <div style={{ borderTop: '1px solid #e2e8f0', margin: '1rem 0' }}></div>
              <h4 style={{ fontSize: '1.1rem', color: '#0f172a', margin: '0' }}>Change Password</h4>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Current Password</label>
                <input
                  type="password"
                  placeholder="Enter current password"
                  value={passwordData.oldPassword}
                  onChange={e => setPasswordData({ ...passwordData, oldPassword: e.target.value })}
                  className="form-input"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>New Password</label>
                <input
                  type="password"
                  placeholder="Enter new password"
                  value={passwordData.newPassword}
                  onChange={e => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  className="form-input"
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '0.5rem' }}>
                <button
                  className="btn-primary"
                  onClick={handlePasswordChange}
                  disabled={passwordSaving || !passwordData.oldPassword || !passwordData.newPassword}
                  style={{ padding: '8px 20px', opacity: (passwordSaving || !passwordData.oldPassword || !passwordData.newPassword) ? 0.6 : 1 }}
                >
                  {passwordSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>

              <div style={{ borderTop: '1px solid #e2e8f0', margin: '1rem 0' }}></div>
              <h4 style={{ fontSize: '1.1rem', color: '#0f172a', margin: '0' }}>Bank Account Details</h4>
              <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '-10px' }}>Required for incentive payouts</p>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Account Holder Name</label>
                <input
                  type="text"
                  placeholder="Enter account holder name"
                  value={profileData.accountHolderName}
                  onChange={e => setProfileData({ ...profileData, accountHolderName: e.target.value })}
                  className="form-input"
                  disabled={!isEditingBankDetails}
                  style={{ background: !isEditingBankDetails ? '#f8fafc' : '#fff', cursor: !isEditingBankDetails ? 'not-allowed' : 'text' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Bank Name</label>
                <input
                  type="text"
                  placeholder="Enter bank name"
                  value={profileData.bankName}
                  onChange={e => setProfileData({ ...profileData, bankName: e.target.value })}
                  className="form-input"
                  disabled={!isEditingBankDetails}
                  style={{ background: !isEditingBankDetails ? '#f8fafc' : '#fff', cursor: !isEditingBankDetails ? 'not-allowed' : 'text' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Account Number</label>
                <input
                  type="text"
                  placeholder="Enter account number"
                  value={profileData.bankAccountNumber}
                  onChange={e => setProfileData({ ...profileData, bankAccountNumber: e.target.value })}
                  className="form-input"
                  disabled={!isEditingBankDetails}
                  style={{ background: !isEditingBankDetails ? '#f8fafc' : '#fff', cursor: !isEditingBankDetails ? 'not-allowed' : 'text' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>IFSC Code</label>
                <input
                  type="text"
                  placeholder="Enter IFSC code"
                  value={profileData.bankIfscCode}
                  onChange={e => setProfileData({ ...profileData, bankIfscCode: e.target.value })}
                  className="form-input"
                  disabled={!isEditingBankDetails}
                  style={{ background: !isEditingBankDetails ? '#f8fafc' : '#fff', cursor: !isEditingBankDetails ? 'not-allowed' : 'text' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Branch Name</label>
                <input
                  type="text"
                  placeholder="Enter branch name"
                  value={profileData.bankBranch}
                  onChange={e => setProfileData({ ...profileData, bankBranch: e.target.value })}
                  className="form-input"
                  disabled={!isEditingBankDetails}
                  style={{ background: !isEditingBankDetails ? '#f8fafc' : '#fff', cursor: !isEditingBankDetails ? 'not-allowed' : 'text' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '1rem' }}>
                {isEditingBankDetails ? (
                  <button
                    className="btn-primary"
                    onClick={handleProfileSave}
                    disabled={profileSaving}
                    style={{ padding: '10px 24px', opacity: profileSaving ? 0.7 : 1 }}
                  >
                    {profileSaving ? 'Saving...' : 'Save Details'}
                  </button>
                ) : (
                  <button
                    className="btn-secondary"
                    onClick={() => setIsEditingBankDetails(true)}
                    style={{ padding: '10px 24px' }}
                  >
                    Edit Details
                  </button>
                )}
              </div>
            </div>
          </div>
        )}


        {/* Incentives Tab */}
        {!isSalaryHr && activeTab === 'incentives' && (
          <div className="animate-fade">
            {(() => {
              const closedApps = (stats?.applications || []).filter(a => isCandidateClosedForIncentive(a));

              const totalEarned = closedApps.reduce((sum, app) => {
                const amt = Number(isAgent ? app.agentIncentiveAmount : app.incentiveAmount) || 0;
                return sum + (app.incentiveStatus === 'Paid' ? amt : 0);
              }, 0);

              const totalAvailable = closedApps.reduce((sum, app) => {
                const amt = Number(isAgent ? app.agentIncentiveAmount : app.incentiveAmount) || 0;
                return sum + (app.incentiveConfirmed && (!app.incentiveStatus || app.incentiveStatus === 'Pending') && amt > 0 ? amt : 0);
              }, 0);

              const withdrawableApps = closedApps.filter(app => {
                const amt = Number(isAgent ? app.agentIncentiveAmount : app.incentiveAmount) || 0;
                return app.incentiveConfirmed && (!app.incentiveStatus || app.incentiveStatus === 'Pending') && amt > 0;
              });

              // Check if user has withdrawn in the last 30 days
              const hasRecentWithdrawal = closedApps.some(app => {
                if (!app.incentiveUpdatedAt || (app.incentiveStatus !== 'Withdraw Requested' && app.incentiveStatus !== 'Paid')) return false;
                const updatedAt = new Date(app.incentiveUpdatedAt);
                const now = new Date();
                const diffDays = Math.floor((now - updatedAt) / (1000 * 60 * 60 * 24));
                return diffDays < 30;
              });

              const handleWithdraw = async () => {
                if (hasRecentWithdrawal) {
                  alert('You have already made a withdrawal within the last 30 days. Please wait for the cooldown period to end.');
                  return;
                }
                if (withdrawableApps.length === 0) return;
                if (!window.confirm(`Request withdrawal for ₹${totalAvailable.toLocaleString()}?`)) return;

                setLoading(true);
                try {
                  await Promise.all(withdrawableApps.map(app =>
                    fetch(`${API_URL}/api/applications/${app.id}/incentive-status`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ status: 'Withdraw Requested' })
                    })
                  ));
                  fetchStats();
                  alert('Withdrawal request submitted. It will be received in your bank within 24 to 48 hours.');
                } catch (e) {
                  console.error(e);
                  alert('Failed to request withdrawal');
                } finally {
                  setLoading(false);
                }
              };

              const withdrawalHistory = [];
              closedApps.forEach(app => {
                if (app.incentiveStatus === 'Withdraw Requested' || app.incentiveStatus === 'Paid') {
                  const date = new Date(app.incentiveUpdatedAt).toLocaleDateString();
                  const existing = withdrawalHistory.find(w => w.date === date);
                  const amt = Number(isAgent ? app.agentIncentiveAmount : app.incentiveAmount) || 0;
                  if (existing) {
                    existing.amount += amt;
                    existing.apps.push(app);
                    if (app.incentiveStatus === 'Paid') existing.paidCount++;
                  } else {
                    withdrawalHistory.push({
                      id: date,
                      date: date,
                      amount: amt,
                      apps: [app],
                      paidCount: app.incentiveStatus === 'Paid' ? 1 : 0
                    });
                  }
                }
              });
              withdrawalHistory.sort((a, b) => new Date(b.date) - new Date(a.date));

              return (
                <>
                  <div className="kpi-grid">
                    <div className="kpi-card" style={{ borderLeft: '4px solid #10b981', background: '#ffffff', display: 'flex', alignItems: 'center', padding: '1rem', gap: '1rem' }}>
                      <div style={{ width: '40px', height: '40px', flexShrink: 0, borderRadius: '50%', background: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Gift size={20} /></div>
                      <div style={{ flex: 1 }}>
                        <div style={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 500 }}>Available Wallet Balance</div>
                        <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#0f172a' }}>₹{totalAvailable.toLocaleString()}</div>
                      </div>
                      <button
                        onClick={handleWithdraw}
                        disabled={totalAvailable === 0 || hasRecentWithdrawal}
                        style={{ background: (totalAvailable > 0 && !hasRecentWithdrawal) ? '#10b981' : '#cbd5e1', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: 600, cursor: (totalAvailable > 0 && !hasRecentWithdrawal) ? 'pointer' : 'not-allowed', fontSize: '0.8rem' }}
                        title={hasRecentWithdrawal ? 'You can only withdraw once every 30 days.' : ''}
                      >
                        Withdraw
                      </button>
                    </div>
                    <div className="kpi-card" style={{ borderLeft: '4px solid #3b82f6', background: '#ffffff', display: 'flex', alignItems: 'center', padding: '1rem', gap: '1rem' }}>
                      <div style={{ width: '40px', height: '40px', flexShrink: 0, borderRadius: '50%', background: '#eff6ff', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Briefcase size={20} /></div>
                      <div>
                        <div style={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 500 }}>Total Incentives Earned</div>
                        <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#0f172a' }}>₹{totalEarned.toLocaleString()}</div>
                      </div>
                    </div>
                  </div>

                  <div className="table-container" style={{ marginTop: '1.5rem' }}>
                    <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ fontSize: '1.05rem', color: '#0f172a', margin: 0 }}>Candidate-wise Incentives</h3>
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{closedApps.length} closed candidate{closedApps.length === 1 ? '' : 's'}</span>
                    </div>
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Candidate</th>
                          <th>Company / Job</th>
                          <th>Status</th>
                          {!isAgent && <th>Referrer</th>}
                          <th style={{ textAlign: 'right' }}>{isAgent ? 'Your Incentive' : 'Admin Incentive (To HR)'}</th>
                          {!isAgent && <th style={{ textAlign: 'right' }}>Partner Incentive</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {closedApps.map(app => {
                          const isReferredByAgent = String(app.referredBy || '').toLowerCase() !== String(currentUser.referralCode || '').toLowerCase();

                          return (
                            <tr key={app.id}>
                              <td style={{ fontWeight: 700 }}>
                                {app.candidateName}
                                {app.candidateMobile && <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 500 }}>{app.candidateMobile}</div>}
                              </td>
                              <td>
                                <div style={{ fontWeight: 600 }}>{app.companyName}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{app.jobTitle}</div>
                              </td>
                              <td>{getStatusBadge(app.status)}</td>
                              {!isAgent && (
                                <td>
                                  {isReferredByAgent ? (
                                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', background: '#e0e7ff', color: '#4f46e5', padding: '2px 6px', borderRadius: '4px' }}>
                                      Partner ({app.referredBy})
                                    </span>
                                  ) : (
                                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', background: '#f1f5f9', color: '#64748b', padding: '2px 6px', borderRadius: '4px' }}>
                                      Self
                                    </span>
                                  )}
                                </td>
                              )}
                              <td style={{ textAlign: 'right', fontWeight: 800, color: (isAgent ? Number(app.agentIncentiveAmount) : Number(app.incentiveAmount)) > 0 ? '#059669' : '#94a3b8' }}>
                                {app.incentiveConfirmed ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                    <span>₹{(isAgent ? Number(app.agentIncentiveAmount) : Number(app.incentiveAmount)).toLocaleString()}</span>
                                    {app.incentiveStatus === 'Paid' && <span style={{ fontSize: '0.65rem', background: '#10b981', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>Paid ✓</span>}
                                    {app.incentiveStatus === 'Withdraw Requested' && <span style={{ fontSize: '0.65rem', background: '#3b82f6', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>Processing</span>}
                                  </div>
                                ) : (
                                  <span style={{ color: '#f59e0b', fontSize: '0.8rem' }}>Pending Admin Setup</span>
                                )}
                              </td>
                              {!isAgent && (
                                <td style={{ textAlign: 'right' }}>
                                  {isReferredByAgent ? (
                                    <button
                                      className="btn-secondary"
                                      style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                                      onClick={() => setAgentIncentiveModalApp(app)}
                                    >
                                      {Number(app.agentIncentiveAmount) > 0 ? `₹${Number(app.agentIncentiveAmount).toLocaleString()}` : 'Assign'}
                                    </button>
                                  ) : (
                                    <span style={{ color: '#cbd5e1', fontSize: '0.75rem' }}>N/A</span>
                                  )}
                                </td>
                              )}
                            </tr>
                          );
                        })}
                        {closedApps.length === 0 && (
                          <tr>
                            <td colSpan={isAgent ? 4 : 6} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                              No closed candidates yet. Incentives appear here once your candidates are Selected / Converted.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="table-container" style={{ marginTop: '2.5rem' }}>
                    <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ fontSize: '1.05rem', color: '#0f172a', margin: 0 }}>Withdrawal History</h3>
                    </div>
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Date Requested</th>
                          <th>Total Amount</th>
                          <th>Status</th>
                          <th>Candidates Included</th>
                        </tr>
                      </thead>
                      <tbody>
                        {withdrawalHistory.map(w => (
                          <tr key={w.id}>
                            <td style={{ fontWeight: 600 }}>{w.date}</td>
                            <td style={{ fontWeight: 800, color: '#059669' }}>₹{w.amount.toLocaleString()}</td>
                            <td>
                              {w.paidCount === w.apps.length ? (
                                <span style={{ background: '#10b981', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>Paid ✓</span>
                              ) : (
                                <span style={{ background: '#3b82f6', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>Processing</span>
                              )}
                            </td>
                            <td style={{ color: '#64748b', fontSize: '0.85rem' }}>
                              {w.apps.map(a => a.candidateName).join(', ')}
                            </td>
                          </tr>
                        ))}
                        {withdrawalHistory.length === 0 && (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                              No withdrawals made yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Status Modal */}
      {statusModalApp && (
        <div className="modal-overlay">
          <div className="modal-content animate-fade" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Update Status</h3>
              <button onClick={() => setStatusModalApp(null)} className="btn-icon"><X size={20} /></button>
            </div>
            <form onSubmit={handleUpdateStatus} style={{ padding: '0 20px 20px 20px' }}>
              <div className="form-group">
                <label>Candidate: {statusModalApp.candidateName}</label>
                <select value={newAppStatus} onChange={e => setNewAppStatus(e.target.value)} className="form-input" required>
                  <option value="Applied">Applied</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="HR Screening">HR Screening</option>
                  <option value="Interview Scheduled">Interview Scheduled</option>
                  <option value="Document Submission">Document Submission</option>
                  <optgroup label="── Document Submitted Stages ──">
                    <option value="CRM Applied">↳ CRM Applied</option>
                    <option value="CRM Not Applied">↳ CRM Not Applied</option>
                    <option value="L1 Finished">↳ L1 Finished</option>
                    <option value="L1 Result Waiting">↳ L1 Result Waiting</option>
                    <option value="L1 Reject">↳ L1 Reject</option>
                    <option value="L2 Finished">↳ L2 Finished</option>
                    <option value="L2 Result Waiting">↳ L2 Result Waiting</option>
                    <option value="L2 Reject">↳ L2 Reject</option>
                    <option value="Enrollment Waiting">↳ Enrollment Waiting</option>
                  </optgroup>
                  <option value="Enrollment">📝 Enrollment</option>
                  <option value="Selected">Selected</option>
                  <option value="Closed">🤝 Closed</option>
                  <option value="Loan Process Dropped">⚠️ Loan Process Dropped</option>
                  <option value="Training Dropped">⚠️ Training Dropped</option>
                  <option value="Rejected">Rejected</option>
                </select>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px' }}>
                  Note: Wallet credit approvals (<strong>Joined in Manipal Training</strong>, <strong>Joined in Cracket Training</strong>, <strong>Loan Process Finished</strong>) are set only by Admin / Branch Manager / Team Leader.
                </div>
              </div>

              {newAppStatus === 'Rejected' && (
                <div style={{ background: '#fef2f2', padding: '12px', borderRadius: '8px', border: '1.5px solid #fca5a5', marginTop: '12px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#b91c1c', marginBottom: '6px' }}>
                    ❌ Rejection Reason * (Required)
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '8px' }}>
                    {['Not Interested', 'Not Eligible / Age Limit', 'Did Not Attend Interview', 'Location Issue', 'Communication Issue', 'Fake / Duplicate'].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRejectionReasonInput(r)}
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '999px',
                          border: rejectionReasonInput === r ? '1px solid #dc2626' : '1px solid #fecaca',
                          background: rejectionReasonInput === r ? '#dc2626' : '#ffffff',
                          color: rejectionReasonInput === r ? '#ffffff' : '#991b1b',
                          cursor: 'pointer'
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    required
                    placeholder="Enter exact reason for rejecting this candidate..."
                    value={rejectionReasonInput}
                    onChange={(e) => setRejectionReasonInput(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #fca5a5', fontSize: '0.84rem', resize: 'vertical' }}
                  />
                </div>
              )}

              {/* Offer Letter Upload & Details if Selected */}
              {(newAppStatus === 'Selected' || newAppStatus === 'Closed') && (
                <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '8px', border: '1.5px solid #86efac', marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#047857', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    📄 Candidate Offer Letter
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Upload Offer Letter (PDF / JPG / PNG)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => setOfferLetterFile(e.target.files[0])}
                      style={{ fontSize: '0.78rem', width: '100%' }}
                    />
                    {statusModalApp.offerLetterUrl && (
                      <div style={{ marginTop: '4px', fontSize: '0.72rem', color: '#047857' }}>
                        ✓ Existing Offer Letter: <a href={statusModalApp.offerLetterUrl} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 700 }}>View / Download</a>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        Offered CTC (₹)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 3,50,000"
                        value={offeredCtcInput}
                        onChange={(e) => setOfferedCtcInput(e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        Joining Date
                      </label>
                      <input
                        type="date"
                        value={joiningDateInput}
                        onChange={(e) => setJoiningDateInput(e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="modal-actions" style={{ padding: 0, marginTop: '20px' }}>
                <button type="button" className="btn-secondary" onClick={() => setStatusModalApp(null)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={uploadingOffer}>{uploadingOffer ? 'Uploading & Saving...' : 'Save Status'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      <ScheduleInterviewModal
        isOpen={interviewModalOpen}
        onClose={() => setInterviewModalOpen(false)}
        application={appToSchedule}
        API_URL={API_URL}
        onScheduledSuccess={() => {
          setInterviewModalOpen(false);
          fetchStats();
          fetchInterviews();
        }}
      />

      {/* Partner Incentive Modal */}
      {agentIncentiveModalApp && (
        <div className="modal-overlay">
          <div className="modal-content animate-fade" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Assign Partner Incentive</h3>
              <button onClick={() => setAgentIncentiveModalApp(null)} className="btn-icon"><X size={20} /></button>
            </div>
            <form onSubmit={handleAssignAgentIncentive} style={{ padding: '20px' }}>
              <div style={{ marginBottom: '15px', padding: '10px', background: '#f8fafc', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Candidate: <b>{agentIncentiveModalApp.candidateName}</b></div>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Referred By: <b>{agentIncentiveModalApp.referredBy}</b></div>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Admin Incentive (Yours): <b>₹{(Number(agentIncentiveModalApp.incentiveAmount) || 0).toLocaleString()}</b></div>
              </div>

              <div className="form-group">
                <label className="form-label">Amount for Partner (₹)</label>
                <input
                  type="number"
                  className="form-input"
                  value={agentIncentiveInput}
                  onChange={e => setAgentIncentiveInput(e.target.value)}
                  required
                  min="0"
                  max={Number(agentIncentiveModalApp.incentiveAmount) || 0}
                  placeholder={`Max: ₹${Number(agentIncentiveModalApp.incentiveAmount) || 0}`}
                />
                <small style={{ color: '#64748b', display: 'block', marginTop: '4px' }}>
                  Cannot exceed the incentive given to you by the Admin.
                </small>
              </div>

              <div className="modal-actions" style={{ padding: 0, marginTop: '20px' }}>
                <button type="button" className="btn-secondary" onClick={() => setAgentIncentiveModalApp(null)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={savingAgentIncentive}>
                  {savingAgentIncentive ? 'Saving...' : 'Assign Amount'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPartnerIncentiveModal && selectedJobForIncentive && (
        <div className="modal-overlay">
          <div className="modal-content animate-fade" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3>Set Partner Incentive</h3>
              <button onClick={() => setShowPartnerIncentiveModal(false)} className="btn-icon"><X size={20} /></button>
            </div>
            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '20px', padding: '15px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>{selectedJobForIncentive.title}</div>
                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{selectedJobForIncentive.companyName}</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {selectedJobForIncentive.isCombinedItTraining ? (
                  <>
                    <div style={{ fontWeight: 600, color: '#334155' }}>Set Process Incentives:</div>
                    {selectedJobForIncentive.processes.map(p => (
                      <div key={p.id} className="form-group" style={{ marginBottom: '0' }}>
                        <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>{p.processName}</span>
                          <span style={{ color: '#059669' }}>Your Incentive: Rs. {p.hrIncentiveAmount || 0}</span>
                        </label>
                        <input
                          type="number"
                          className="form-input"
                          value={partnerIncentiveForm.processIncentives[p.processName] ?? ''}
                          placeholder="Enter incentive amount (Rs.)"
                          onChange={(e) => setPartnerIncentiveForm({
                            ...partnerIncentiveForm,
                            processIncentives: {
                              ...partnerIncentiveForm.processIncentives,
                              [p.processName]: e.target.value === '' ? '' : e.target.value
                            }
                          })}
                          min="0"
                        />
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Free Job Incentive</span>
                        <span style={{ color: '#059669' }}>Your Incentive: Rs. {selectedJobForIncentive.hrIncentiveFree || 0}</span>
                      </label>
                      <input
                        type="number"
                        className="form-input"
                        value={partnerIncentiveForm.freeJobIncentive ?? ''}
                        placeholder="Enter incentive amount (Rs.)"
                        onChange={(e) => setPartnerIncentiveForm({ ...partnerIncentiveForm, freeJobIncentive: e.target.value === '' ? '' : e.target.value })}
                        min="0"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Paid Job Incentive</span>
                        <span style={{ color: '#059669' }}>Your Incentive: Rs. {selectedJobForIncentive.hrIncentivePaid || 0}</span>
                      </label>
                      <input
                        type="number"
                        className="form-input"
                        value={partnerIncentiveForm.paidJobIncentive ?? ''}
                        placeholder="Enter incentive amount (Rs.)"
                        onChange={(e) => setPartnerIncentiveForm({ ...partnerIncentiveForm, paidJobIncentive: e.target.value === '' ? '' : e.target.value })}
                        min="0"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="modal-actions" style={{ padding: 0, marginTop: '24px' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowPartnerIncentiveModal(false)}>Cancel</button>
                <button type="button" className="btn-primary" onClick={handleSavePartnerIncentive}>Save Partner Incentive</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="animate-fade" style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          background: toast.type === 'success' ? '#10b981' : '#ef4444',
          color: 'white',
          padding: '12px 24px',
          borderRadius: '8px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          zIndex: 9999,
          fontWeight: 600,
          fontSize: '0.95rem'
        }}>
          {toast.message}
        </div>
      )}
      {/* Weekly TL History Modal (Last Week + All Past TLs) */}
      {showTlHistoryModal && (() => {
        const lastWeekDate = new Date();
        lastWeekDate.setDate(lastWeekDate.getDate() - 7);
        const lastWeekInfo = getMonToSatWeekRange(lastWeekDate);
        const thisWeekInfo = getMonToSatWeekRange(new Date());

        const fallbackLastWeek = [
          {
            id: 'tlh_lastweek_blr_dhanush',
            teamLeaderName: 'Dhanush',
            branch: 'Bengaluru',
            photo: 'https://res.cloudinary.com/giteeaam/image/upload/v1794899566/offer_letters/xqc64ozix6oj7gcfhxhl.jpg',
            weekRange: lastWeekInfo.label
          },
          {
            id: 'tlh_lastweek_kg_priya',
            teamLeaderName: 'Priyadharshini',
            branch: 'Krishnagiri',
            photo: 'https://res.cloudinary.com/giteeaam/image/upload/v1791957544/ykmcj9ctroy3lou4qb2n.jpg',
            weekRange: lastWeekInfo.label
          }
        ];

        const rawHistory = globalTlHistory.length > 0 ? globalTlHistory : fallbackLastWeek;
        const filteredHist = rawHistory.filter(item => {
          if (tlHistoryBranchFilter === 'all') return true;
          return String(item.branch || '').toLowerCase().includes(tlHistoryBranchFilter.toLowerCase());
        });

        const lastWeekItems = filteredHist.filter(item => item.weekRange === lastWeekInfo.label);
        const olderItems = filteredHist.filter(item => item.weekRange !== lastWeekInfo.label);

        // Current active TLs grouped from hrs
        const curTlMap = {};
        hrs.forEach(h => {
          if (!h.teamLeaderName) return;
          const k = h.teamLeaderId || h.teamLeaderName;
          const rawB = String(h.teamLeaderBranch || h.branch || '');
          const normB = /bengaluru|bangalore/i.test(rawB) ? 'Bengaluru' : 'Krishnagiri';
          if (tlHistoryBranchFilter !== 'all' && !normB.toLowerCase().includes(tlHistoryBranchFilter.toLowerCase())) return;
          if (!curTlMap[k]) {
            const tn = String(h.teamLeaderName || '').toLowerCase().trim();
            const matchedHr = hrs.find(x => x.profilePhoto && String(x.name || '').toLowerCase().trim().startsWith(tn.split(' ')[0]));
            curTlMap[k] = {
              teamLeaderName: h.teamLeaderName,
              branch: normB,
              photo: h.teamLeaderPhoto || matchedHr?.profilePhoto || '',
              weekRange: thisWeekInfo.label
            };
          }
        });
        const currentWeekItems = Object.values(curTlMap);

        const renderHistRow = (item, idx, isCurrent = false) => {
          const isBlr = /bengaluru|bangalore/i.test(item.branch || '');
          return (
            <div key={item.id || idx} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              background: isCurrent
                ? 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)'
                : isBlr
                  ? 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)'
                  : 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              borderRadius: '12px',
              color: '#ffffff',
              gap: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.12)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#ffffff',
                  border: '2px solid #facc15',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  color: '#1e3a8a',
                  flexShrink: 0
                }}>
                  {item.photo ? (
                    <img src={item.photo} alt={item.teamLeaderName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    (item.teamLeaderName || 'TL').charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>👑 {item.teamLeaderName}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: '0.7rem',
                      background: 'rgba(255,255,255,0.22)',
                      padding: '1px 7px',
                      borderRadius: '8px',
                      fontWeight: 700
                    }}>
                      📍 {item.branch || 'Branch'}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#fef08a', fontWeight: 700 }}>
                      📅 {item.weekRange} (Mon–Sat)
                    </span>
                  </div>
                </div>
              </div>
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                background: isCurrent ? '#facc15' : 'rgba(255,255,255,0.2)',
                color: isCurrent ? '#0f172a' : '#ffffff',
                padding: '3px 9px',
                borderRadius: '20px',
                whiteSpace: 'nowrap'
              }}>
                {isCurrent ? 'ACTIVE NOW' : 'COMPLETED'}
              </span>
            </div>
          );
        };

        return (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }} onClick={() => setShowTlHistoryModal(false)}>
            <div style={{
              background: '#ffffff',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '580px',
              maxHeight: '85vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              padding: '20px 24px'
            }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#0f172a' }}>
                    🕒 Team Leaders History (Mon – Sat)
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    Last week &amp; past weekly Team Leaders across Bengaluru &amp; Krishnagiri
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTlHistoryModal(false)}
                  style={{
                    background: '#f1f5f9',
                    border: 'none',
                    borderRadius: '10px',
                    width: '34px',
                    height: '34px',
                    cursor: 'pointer',
                    fontWeight: 800,
                    color: '#475569'
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Branch Filter */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: '🌐 All Branches' },
                  { id: 'Bengaluru', label: '📍 Bengaluru' },
                  { id: 'Krishnagiri', label: '📍 Krishnagiri' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTlHistoryBranchFilter(tab.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      border: tlHistoryBranchFilter === tab.id ? 'none' : '1px solid #cbd5e1',
                      background: tlHistoryBranchFilter === tab.id ? '#1e3a8a' : '#f8fafc',
                      color: tlHistoryBranchFilter === tab.id ? '#ffffff' : '#334155',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Current Week */}
              {currentWeekItems.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                    ⚡ This Week ({thisWeekInfo.label})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {currentWeekItems.map((it, i) => renderHistRow(it, i, true))}
                  </div>
                </div>
              )}

              {/* Last Week */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#7c3aed', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                  🔥 Last Week Team Leaders ({lastWeekInfo.label})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {lastWeekItems.length > 0 ? (
                    lastWeekItems.map((it, i) => renderHistRow(it, i, false))
                  ) : (
                    <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', color: '#64748b', fontSize: '0.82rem', textAlign: 'center' }}>
                      No records for Last Week in this branch.
                    </div>
                  )}
                </div>
              </div>

              {/* Older Weeks */}
              {olderItems.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                    📜 Earlier Weeks History
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {olderItems.map((it, i) => renderHistRow(it, i, false))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Offers & Targets Modal */}
      <OffersAndTargetsModal
        isOpen={offersModalOpen}
        onClose={() => setOffersModalOpen(false)}
        API_URL={API_URL}
        currentUser={currentUser}
      />
    </div>
  );
}
