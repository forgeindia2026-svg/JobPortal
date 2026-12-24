import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Megaphone,
  Package,
  Headphones,
  PhoneCall,
  LayoutDashboard, FolderTree, Building2, Briefcase, Users, FileText, Gift, Check, X,
  Calendar, CalendarDays, BarChart3, Plus, Edit, Trash2, ExternalLink, RefreshCw, XCircle, GraduationCap, UserPlus, Download, CheckCircle, CreditCard, ArrowLeft, Search, FileCheck, Clock, MousePointerClick,
  Copy, Lock, Eye, EyeOff, Wallet, ChevronRight, Send, Share2, LogOut,
  UserCog, ShieldCheck, Key, User, Mail, Phone, Shield, Trophy, UserCheck, Layers, Target, DollarSign, Receipt
} from 'lucide-react';

import JobFormModal from './JobFormModal';
import FicTrainingOfferModal from './FicTrainingOfferModal';
import { buildGroupedSheetSections, getGroupedSheetBranches, exportGroupedApplicationsExcel, exportGroupedApplicationsPdf } from '../utils/groupedSheetExport';
import CategoryFormModal from './CategoryFormModal';
import CompanyFormModal from './CompanyFormModal';
import ScheduleInterviewModal from './ScheduleInterviewModal';
import ItTrainingModal from './ItTrainingModal';
import ManualApplicationModal from './ManualApplicationModal';
import AgentsManager from './AgentsManager';
import HierarchyManager from './HierarchyManager';
import ClientDashboard from './ClientDashboard';
import ManipalPayoutManager from './ManipalPayoutManager';
import OfferTargetsManager from './OfferTargetsManager';
import OfferLettersManager from './OfferLettersManager';
import FollowUpCentralManager from './FollowUpCentralManager';
import AdminMlmSettingsManager from './AdminMlmSettingsManager';
import AdsManager from './AdsManager';
import AdvertisementManager from './AdvertisementManager';
import AssetsManager from './AssetsManager';
import HrAttendanceSalaryManager from './HrAttendanceSalaryManager';
import OfficeExpensesManager from './OfficeExpensesManager';
import ItTeamAdminManager from './ItTeamAdminManager';
import ProjectsManager from './ProjectsManager';
import TlDailyReportManager from './TlDailyReportManager';
import HrDailyReportManager from './HrDailyReportManager';
import WfhHrManager from './WfhHrManager';
import EmployeesDirectoryManager from './EmployeesDirectoryManager';
import HrProfileSpotlightCarousel from './HrProfileSpotlightCarousel';
import BankProofAdminManager from './BankProofAdminManager';
import FicClosedSeal, { isCandidateSelected, formatSelectedDate } from './FicClosedSeal';
import TeamLeadersLeaderboardCard from './TeamLeadersLeaderboardCard';
import LastWeekTopPerformersCard from './LastWeekTopPerformersCard';
import UnlockPendingBanner from './UnlockPendingBanner';
import { uploadToCloudinary } from '../utils/cloudinary';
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
  isApplicationDocumentSubmitted,
  getEarliestApplicationTime,
  getEarliestSelectedTime,
  getEarliestClosedTime
} from '../utils/leaderboardDateFilter';

// Bank themes & styling helpers for Admin Dashboard
const getBankBrandGradient = (name) => {
  const lowerName = (name || '').toLowerCase();
  if (lowerName.includes('idfc')) return 'linear-gradient(135deg, #881337 0%, #991b1b 50%, #7f1d1d 100%)';
  if (lowerName.includes('bandhan')) return 'linear-gradient(135deg, #0284c7 0%, #0369a1 50%, #0f766e 100%)';
  if (lowerName.includes('hdfc')) return 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #1e40af 100%)';
  if (lowerName.includes('aditya birla')) return 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #991b1b 100%)';
  if (lowerName.includes('kotak')) return 'linear-gradient(135deg, #0f2b48 0%, #003366 50%, #1e3a8a 100%)';
  if (lowerName.includes('mahindra finance') || (lowerName.includes('mahindra') && !lowerName.includes('kotak'))) return 'linear-gradient(135deg, #be123c 0%, #e11d48 50%, #9f1239 100%)';
  if (lowerName.includes('axis')) return 'linear-gradient(135deg, #701a75 0%, #831843 50%, #581c87 100%)';
  if (lowerName.includes('icici')) return 'linear-gradient(135deg, #c2410c 0%, #ea580c 50%, #9a3412 100%)';
  if (lowerName.includes('yes bank') || lowerName.includes('yes')) return 'linear-gradient(135deg, #0369a1 0%, #0284c7 50%, #075985 100%)';
  if (lowerName.includes('tata aig') || lowerName.includes('tata')) return 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #172554 100%)';
  if (lowerName.includes('suryoday')) return 'linear-gradient(135deg, #ea580c 0%, #f97316 50%, #c2410c 100%)';
  if (lowerName.includes('hero')) return 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #7f1d1d 100%)';
  return 'linear-gradient(135deg, #1e293b 0%, #334155 100%)';
};

const getBankShadowColor = (name) => {
  const lowerName = (name || '').toLowerCase();
  if (lowerName.includes('idfc')) return 'rgba(153, 27, 27, 0.45)';
  if (lowerName.includes('bandhan')) return 'rgba(3, 105, 161, 0.45)';
  if (lowerName.includes('hdfc')) return 'rgba(29, 78, 216, 0.45)';
  if (lowerName.includes('aditya birla')) return 'rgba(185, 28, 28, 0.45)';
  if (lowerName.includes('kotak')) return 'rgba(0, 51, 102, 0.45)';
  if (lowerName.includes('mahindra finance') || (lowerName.includes('mahindra') && !lowerName.includes('kotak'))) return 'rgba(225, 29, 72, 0.45)';
  if (lowerName.includes('axis')) return 'rgba(131, 24, 67, 0.45)';
  if (lowerName.includes('icici')) return 'rgba(234, 88, 12, 0.45)';
  if (lowerName.includes('yes bank') || lowerName.includes('yes')) return 'rgba(2, 132, 199, 0.45)';
  if (lowerName.includes('tata aig') || lowerName.includes('tata')) return 'rgba(30, 58, 138, 0.45)';
  if (lowerName.includes('suryoday')) return 'rgba(234, 88, 12, 0.45)';
  if (lowerName.includes('hero')) return 'rgba(220, 38, 38, 0.45)';
  return 'rgba(30, 41, 59, 0.35)';
};

const getNormalizedBankName = (rawName) => {
  const n = String(rawName || '').toLowerCase().trim();
  if (n.includes('kotak')) return 'Kotak Mahindra Bank';
  if (n.includes('mahindra finance') || (n.includes('mahindra') && !n.includes('kotak'))) return 'Mahindra Finance';
  if (n.includes('hdfc life')) return 'HDFC Life';
  if (n.includes('hdfc')) return 'HDFC Bank';
  if (n.includes('idfc')) return 'IDFC First Bank';
  if (n.includes('bandhan')) return 'Bandhan Bank';
  if (n.includes('axis')) return 'Axis Bank';
  if (n.includes('icici')) return 'ICICI Bank';
  if (n.includes('tata aig') || n.includes('tata')) return 'TATA AIG';
  if (n.includes('aditya birla')) return 'Aditya Birla Capital';
  if (n.includes('yes bank') || n.includes('yes')) return 'YES Bank';
  if (n.includes('suryoday')) return 'Suryoday Small Finance Bank';
  if (n.includes('hero')) return 'Hero Housing Finance';
  return rawName || 'Banking Partner';
};

const getBankLogo = (bankName) => {
  const n = String(bankName || '').toLowerCase().trim();
  if (n.includes('kotak')) return '/logos/kotak_bank.png';
  if (n.includes('mahindra finance') || (n.includes('mahindra') && !n.includes('kotak'))) return '/logos/mahindra_finance.png';
  if (n.includes('tata aig') || n.includes('tata')) return '/logos/tata_aig.png';
  if (n.includes('hdfc')) return '/logos/Hdfc.jpg';
  if (n.includes('idfc')) return '/logos/idfc_first_bank.svg';
  if (n.includes('bandhan')) return '/logos/bandhan_bank.png';
  if (n.includes('axis')) return '/logos/axis_bank.svg';
  if (n.includes('aditya birla')) return '/logos/aditya_birla.jpg';
  if (n.includes('yes bank') || n.includes('yes')) return '/logos/Yes_Bank_Logo.jpg';
  if (n.includes('suryoday')) return '/logos/suryoday.webp';
  if (n.includes('hero')) return '/logos/hero_housing_finance.webp';
  return '/logo.png';
};

const getBankAppCategoryStatus = (app, interviewsList = []) => {
  if (!app) return 'processing';
  const s = String(app.status || '').toLowerCase().trim();

  // 1. Rejected
  if (['rejected', 'not interested', 'cancelled'].includes(s)) return 'rejected';

  // 2. Closed
  if (['closed', 'joined', 'joined manipal', 'converted', 'hired'].includes(s)) return 'closed';

  // 3. Selected (Final Selection only, NOT L1 / L2 interview rounds)
  if (!s.includes('l1') && !s.includes('l2') && (['selected', 'final selected', 'loan process finished'].includes(s) || (s.includes('select') && !s.includes('l1') && !s.includes('l2')))) return 'selected';

  // 3. Document Submission / Verification (includes CRM Applied, CRM Not Applied, L1/L2 Finished, Enrollment Waiting)
  if (isApplicationDocumentSubmitted(app, interviewsList)) {
    return 'document';
  }

  // 4. Interviews (including L1 Selected, L2 Selected, and scheduled interviews)
  const hasActiveInterview = (interviewsList || []).some(i => {
    const match = (i.applicationId && (String(i.applicationId) === String(app.id) || String(i.applicationId) === String(app._id))) ||
                  (i.candidateId && String(i.candidateId) === String(app.candidateId));
    if (!match) return false;
    const intStatus = String(i.status || '').toLowerCase().trim();
    if (['rejected', 'not interested', 'cancelled'].includes(intStatus)) return false;
    return true;
  });
  if (s.includes('l1') || s.includes('l2') || s.includes('interview') || hasActiveInterview) {
    return 'interview';
  }

  return 'processing';
};

const getBankBrandTheme = (rawName) => {
  const n = String(rawName || '').toLowerCase().trim();
  if (n.includes('aditya birla')) {
    return {
      color: '#dc2626',
      bg: '#fef2f2',
      border: '#fca5a5',
      name: 'Aditya Birla Capital'
    };
  }
  if (n.includes('axis')) {
    return {
      color: '#831843',
      bg: '#fdf2f8',
      border: '#f9a8d4',
      name: 'Axis Bank'
    };
  }
  if (n.includes('kotak')) {
    return {
      color: '#003366',
      bg: '#eff6ff',
      border: '#93c5fd',
      name: 'Kotak Mahindra Bank'
    };
  }
  if (n.includes('idfc')) {
    return {
      color: '#991b1b',
      bg: '#fef2f2',
      border: '#fca5a5',
      name: 'IDFC First Bank'
    };
  }
  if (n.includes('bandhan')) {
    return {
      color: '#0284c7',
      bg: '#f0fdfa',
      border: '#7dd3fc',
      name: 'Bandhan Bank'
    };
  }
  if (n.includes('hdfc')) {
    return {
      color: '#1d4ed8',
      bg: '#eff6ff',
      border: '#93c5fd',
      name: 'HDFC Bank'
    };
  }
  if (n.includes('mahindra finance') || (n.includes('mahindra') && !n.includes('kotak'))) {
    return {
      color: '#e11d48',
      bg: '#fff1f2',
      border: '#fda4af',
      name: 'Mahindra Finance'
    };
  }
  if (n.includes('tata aig') || n.includes('tata')) {
    return {
      color: '#1e40af',
      bg: '#eff6ff',
      border: '#93c5fd',
      name: 'TATA AIG'
    };
  }
  if (n.includes('yes bank') || n.includes('yes')) {
    return {
      color: '#0284c7',
      bg: '#f0f9ff',
      border: '#7dd3fc',
      name: 'YES Bank'
    };
  }
  if (n.includes('icici')) {
    return {
      color: '#c2410c',
      bg: '#fff7ed',
      border: '#fed7aa',
      name: 'ICICI Bank'
    };
  }
  if (n.includes('suryoday')) {
    return {
      color: '#c2410c',
      bg: '#fff7ed',
      border: '#fed7aa',
      name: 'Suryoday Small Finance Bank'
    };
  }
  if (n.includes('hero')) {
    return {
      color: '#b91c1c',
      bg: '#fef2f2',
      border: '#fca5a5',
      name: 'Hero Housing Finance'
    };
  }
  return {
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    name: rawName || 'General'
  };
};

export default function AdminDashboard({ API_URL, currentUser, onUpdateUser, sidebarOpen, setSidebarOpen, onLogout }) {
  const [activeTab, setActiveTab] = useState(() => {
    const hash = window.location.hash.replace('#', '');
    return hash || 'dashboard';
  });
  const [leaderboardDateFilter, setLeaderboardDateFilter] = useState('today');
  const [leaderboardProcessFilter, setLeaderboardProcessFilter] = useState('all'); // 'all' | 'regular' | 'training'
  const [hrListProcessFilter, setHrListProcessFilter] = useState('all'); // 'all' | 'regular' | 'training'
  const [hrListPayFilter, setHrListPayFilter] = useState('all'); // 'all' | 'training' | 'salary'
  const [leaderboardCustomMonth, setLeaderboardCustomMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [paymentSubTab, setPaymentSubTab] = useState('success');
  const [syncingRazorpay, setSyncingRazorpay] = useState(false);

  // Admin Profile & Security Settings state
  const [adminProfileData, setAdminProfileData] = useState({
    name: currentUser?.name || 'Super Admin',
    email: currentUser?.email || '',
    mobile: currentUser?.mobile || ''
  });
  const [adminProfileSaving, setAdminProfileSaving] = useState(false);
  const [adminProfileMsg, setAdminProfileMsg] = useState({ type: '', text: '' });

  const [adminPasswordData, setAdminPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [adminPasswordSaving, setAdminPasswordSaving] = useState(false);
  const [adminPasswordMsg, setAdminPasswordMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (currentUser) {
      setAdminProfileData({
        name: currentUser.name || 'Super Admin',
        email: currentUser.email || '',
        mobile: currentUser.mobile || ''
      });
    }
  }, [currentUser]);

  useEffect(() => {
    if (window.location.hash.replace('#', '') !== activeTab) {
      window.history.pushState(null, '', `#${activeTab}`);
    }
  }, [activeTab]);

  useEffect(() => {
    const handlePopState = () => {
      const hash = window.location.hash.replace('#', '');
      setActiveTab(hash || 'dashboard');
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const handleAdminProfileSave = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setAdminProfileSaving(true);
    setAdminProfileMsg({ type: '', text: '' });
    try {
      if (!adminProfileData.name.trim()) {
        setAdminProfileMsg({ type: 'error', text: 'Admin name cannot be empty.' });
        setAdminProfileSaving(false);
        return;
      }
      if (!adminProfileData.email.trim()) {
        setAdminProfileMsg({ type: 'error', text: 'Email address cannot be empty.' });
        setAdminProfileSaving(false);
        return;
      }

      const res = await fetch(`${API_URL}/api/users/${currentUser.id}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: adminProfileData.name.trim(),
          email: adminProfileData.email.trim(),
          mobile: adminProfileData.mobile ? adminProfileData.mobile.trim() : ''
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setAdminProfileMsg({ type: 'error', text: data.error || 'Failed to update profile.' });
        return;
      }

      const updatedUser = { ...currentUser, ...data };
      localStorage.setItem('admin_user', JSON.stringify(updatedUser));
      if (onUpdateUser) {
        onUpdateUser(updatedUser);
      }
      setAdminProfileMsg({ type: 'success', text: 'Admin profile updated successfully!' });
      setTimeout(() => setAdminProfileMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setAdminProfileMsg({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setAdminProfileSaving(false);
    }
  };

  const handleAdminPasswordChange = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setAdminPasswordSaving(true);
    setAdminPasswordMsg({ type: '', text: '' });

    if (!adminPasswordData.oldPassword) {
      setAdminPasswordMsg({ type: 'error', text: 'Please enter your current password.' });
      setAdminPasswordSaving(false);
      return;
    }
    if (!adminPasswordData.newPassword) {
      setAdminPasswordMsg({ type: 'error', text: 'Please enter a new password.' });
      setAdminPasswordSaving(false);
      return;
    }
    if (adminPasswordData.newPassword.length < 4) {
      setAdminPasswordMsg({ type: 'error', text: 'New password must be at least 4 characters.' });
      setAdminPasswordSaving(false);
      return;
    }
    if (adminPasswordData.newPassword !== adminPasswordData.confirmPassword) {
      setAdminPasswordMsg({ type: 'error', text: 'New password and confirm password do not match.' });
      setAdminPasswordSaving(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/users/${currentUser.id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPassword: adminPasswordData.oldPassword,
          newPassword: adminPasswordData.newPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setAdminPasswordMsg({ type: 'error', text: data.error || 'Failed to update password.' });
        return;
      }

      setAdminPasswordMsg({ type: 'success', text: 'Password updated successfully! Please keep your new password safe.' });
      setAdminPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setAdminPasswordMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setAdminPasswordMsg({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setAdminPasswordSaving(false);
    }
  };


  // Follow-up HR Source Assignment State
  const [followUpConfigHr, setFollowUpConfigHr] = useState(null);
  const [followUpAccessEnabled, setFollowUpAccessEnabled] = useState(false);
  const [followUpSourceMode, setFollowUpSourceMode] = useState('all'); // 'all' | 'specific'
  const [followUpSelectedSources, setFollowUpSelectedSources] = useState([]);
  const [followUpSourceSearch, setFollowUpSourceSearch] = useState('');
  const [followUpSaving, setFollowUpSaving] = useState(false);

  const handleOpenFollowUpConfig = (hr) => {
    setFollowUpConfigHr(hr);
    setFollowUpAccessEnabled(Boolean(hr.isFollowUpHr));
    const existing = Array.isArray(hr.followUpAssignedSources) ? hr.followUpAssignedSources : [];
    if (existing.length === 0 || existing.includes('all')) {
      setFollowUpSourceMode('all');
      setFollowUpSelectedSources([]);
    } else {
      setFollowUpSourceMode('specific');
      setFollowUpSelectedSources(existing);
    }
  };

  const handleSaveFollowUpConfig = async () => {
    if (!followUpConfigHr) return;
    setFollowUpSaving(true);
    const targetSources = (!followUpAccessEnabled)
      ? []
      : (followUpSourceMode === 'all' ? ['all'] : followUpSelectedSources);

    try {
      const hrIdentifier = followUpConfigHr.id || followUpConfigHr._id || followUpConfigHr.referralCode;
      const res = await fetch(`${API_URL}/api/users/hr/${hrIdentifier}/follow-up`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFollowUpHr: followUpAccessEnabled, followUpAssignedSources: targetSources })
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Server returned ${res.status}`);
      }

      // Redundant sync to toggle endpoint
      fetch(`${API_URL}/api/follow-ups/toggle-hr/${hrIdentifier}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFollowUpHr: followUpAccessEnabled, followUpAssignedSources: targetSources })
      }).catch(() => {});

      try {
        const stored = JSON.parse(localStorage.getItem('fic_follow_up_hrs') || '{}');
        if (followUpAccessEnabled) {
          stored[followUpConfigHr.id] = { enabled: true, sources: targetSources };
        } else {
          delete stored[followUpConfigHr.id];
        }
        localStorage.setItem('fic_follow_up_hrs', JSON.stringify(stored));
      } catch (e) {}

      setHrs(prev => prev.map(h => (h.id === followUpConfigHr.id || h._id === followUpConfigHr._id) ? {
        ...h,
        isFollowUpHr: followUpAccessEnabled,
        followUpAssignedSources: targetSources
      } : h));

      setFollowUpConfigHr(null);
    } catch (err) {
      console.error('Error saving Follow-up HR config:', err);
      alert('Failed to update Follow-up HR configuration: ' + err.message);
    } finally {
      setFollowUpSaving(false);
    }
  };

  const handleToggleFollowUpHr = async (hr) => {
    handleOpenFollowUpConfig(hr);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    setSelectedHrForCandidates(null);
    setSelectedBankForDashboard(null);
    setSelectedBankJobRole(null);
    setDashboardBankStatusFilter('all');
    setDashboardBankSearch('');
    setDashboardBankDateFilter('all');
    setDashboardBankCustomStartDate('');
    setDashboardBankCustomEndDate('');
    setDashboardBankHrFilter('all');
  };

  const [selectedBankForDashboard, setSelectedBankForDashboard] = useState(null);
  const [selectedBankJobRole, setSelectedBankJobRole] = useState(null);
  const [dashboardBankStatusFilter, setDashboardBankStatusFilter] = useState('all');
  const [dashboardBankSearch, setDashboardBankSearch] = useState('');
  const [dashboardBankDateFilter, setDashboardBankDateFilter] = useState('all');
  const [dashboardBankCustomStartDate, setDashboardBankCustomStartDate] = useState('');
  const [dashboardBankCustomEndDate, setDashboardBankCustomEndDate] = useState('');
  const [dashboardBankHrFilter, setDashboardBankHrFilter] = useState('all');

  const handleResetDashboardBankFilters = () => {
    setDashboardBankStatusFilter('all');
    setDashboardBankSearch('');
    setDashboardBankDateFilter('all');
    setDashboardBankCustomStartDate('');
    setDashboardBankCustomEndDate('');
    setDashboardBankHrFilter('all');
  };

  const [kpis, setKpis] = useState(null);
  const [categories, setCategories] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [interviewFilter, setInterviewFilter] = useState('active'); // 'active' | 'all' | 'document' | 'selected' | 'rejected'
  const [itProcesses, setItProcesses] = useState([]);
  const [globalItIncentives, setGlobalItIncentives] = useState({});
  const [hrs, setHrs] = useState([]);
  const [branchManagers, setBranchManagers] = useState([]);
  useEffect(() => {
    if (['hrs', 'applications', 'dashboard', 'branch_teams'].includes(activeTab)) {
      fetch(`${API_URL}/api/users/branch-managers`)
        .then(res => (res.ok ? res.json() : null))
        .then(data => { if (Array.isArray(data)) setBranchManagers(data); })
        .catch(() => {});
    }
  }, [API_URL, activeTab]);
  const [teamLeaders, setTeamLeaders] = useState([]);
  const [allAgents, setAllAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [clientSubTab, setClientSubTab] = useState('pipeline'); // 'pipeline' | 'accounts'
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [clientToEdit, setClientToEdit] = useState(null);
  const [clientForm, setClientForm] = useState({ name: '', email: '', mobile: '', password: '', allowedBanks: [], allowedJobs: [] });
  const [bankAccessModalOpen, setBankAccessModalOpen] = useState(false);
  const [accessModalTab, setAccessModalTab] = useState('banks'); // 'banks' | 'jobs'
  const [selectedClientForBanks, setSelectedClientForBanks] = useState(null);
  const [bankSelectionList, setBankSelectionList] = useState([]);
  const [jobSelectionList, setJobSelectionList] = useState([]);
  const [savingBankAccess, setSavingBankAccess] = useState(false);
  const [previewClientId, setPreviewClientId] = useState('all');

  // Admin Change Applied Job State
  const [changeJobModalApp, setChangeJobModalApp] = useState(null);
  const [selectedNewJobId, setSelectedNewJobId] = useState('');
  const [updatingJob, setUpdatingJob] = useState(false);

  const allAvailableJobOptions = useMemo(() => {
    const list = [];
    (jobs || []).forEach(j => {
      list.push({
        id: j.id,
        title: j.title,
        companyId: j.companyId || '',
        companyName: j.companyName || 'Banking Partner',
        categoryId: j.categoryId || 'cat_banking',
        type: 'Bank Job'
      });
    });
    (itProcesses || []).forEach(p => {
      const compName = p.itCategory === 'Course' ? 'FIC IT Courses' : p.itCategory === 'Internship' ? 'FIC Free IT Internship' : p.itCategory === 'Fast Track' ? 'FIC Fast Track IT Training' : 'FIC IT Training & Placement';
      const procTag = p.processName ? ` (${p.processName.toUpperCase()})` : '';
      list.push({
        id: p.id,
        title: `${p.role || 'IT Trainee'}${procTag}`,
        companyId: 'comp_fic_it',
        companyName: compName,
        categoryId: 'cat_it',
        type: 'IT Program'
      });
    });
    return list;
  }, [jobs, itProcesses]);

  const handleUpdateAppliedJob = async () => {
    if (!changeJobModalApp || !selectedNewJobId) return;
    const targetJob = allAvailableJobOptions.find(j => j.id === selectedNewJobId);
    if (!targetJob) return;

    setUpdatingJob(true);
    try {
      const appId = changeJobModalApp.id || changeJobModalApp._id;
      const res = await fetch(`${API_URL}/api/applications/${appId}/job`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: targetJob.id,
          jobTitle: targetJob.title,
          companyId: targetJob.companyId,
          companyName: targetJob.companyName,
          categoryId: targetJob.categoryId,
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to update applied job');
      }

      setApplications(prev => prev.map(a => {
        if ((a.id || a._id) === appId) {
          return {
            ...a,
            jobId: targetJob.id,
            jobTitle: targetJob.title,
            companyId: targetJob.companyId,
            companyName: targetJob.companyName,
            categoryId: targetJob.categoryId,
          };
        }
        return a;
      }));

      alert(`Applied job successfully updated to "${targetJob.title}" (${targetJob.companyName})!`);
      setChangeJobModalApp(null);
      setSelectedNewJobId('');
    } catch (err) {
      console.error('Error changing applied job:', err);
      alert('Error updating applied job: ' + (err.message || 'Server error'));
    } finally {
      setUpdatingJob(false);
    }
  };

  // Admin Candidate-Level Partner Tag Override State ('Manipal' | 'Cracket' | '')
  const [updatingAppTagId, setUpdatingAppTagId] = useState(null);

  const getJobDefaultProcessTag = (app) => {
    const jMatch =
      (jobs || []).find(j => j.id === app?.jobId) ||
      (jobs || []).find(
        j =>
          String(j.title || '').trim().toLowerCase() === String(app?.jobTitle || '').trim().toLowerCase() &&
          String(j.companyName || '').trim().toLowerCase() === String(app?.companyName || '').trim().toLowerCase()
      );
    return jMatch?.adminProcessTag || '';
  };

  const handleUpdateApplicationProcessTag = async (app, nextTag) => {
    const appId = app.id || app._id;
    if (!appId) return;
    setUpdatingAppTagId(appId);
    try {
      const res = await fetch(`${API_URL}/api/applications/${appId}/process-tag`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminProcessTag: nextTag })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to update tag');
      }
      const updated = await res.json();
      setApplications(prev =>
        prev.map(a => ((a.id || a._id) === appId ? { ...a, adminProcessTag: updated.adminProcessTag || '' } : a))
      );
    } catch (err) {
      alert('Error updating Manipal/Cracket tag: ' + (err.message || 'Server error'));
    } finally {
      setUpdatingAppTagId(null);
    }
  };

  const renderCandidateProcessTagControl = (app, darkBg = false) => {
    if (currentUser?.role !== 'admin') return null;
    const appId = app.id || app._id;
    const customTag = app?.adminProcessTag || '';
    const jobDefaultTag = getJobDefaultProcessTag(app);
    const effectiveTag = customTag || jobDefaultTag;
    const isSaving = updatingAppTagId === appId;

    let bg = darkBg ? 'rgba(255,255,255,0.16)' : '#f8fafc';
    let color = darkBg ? '#f8fafc' : '#475569';
    let border = darkBg ? '1px solid rgba(255,255,255,0.35)' : '1px solid #cbd5e1';
    if (effectiveTag === 'Manipal') {
      bg = darkBg ? 'rgba(37, 99, 235, 0.72)' : '#eff6ff';
      color = darkBg ? '#ffffff' : '#1d4ed8';
      border = darkBg ? '1px solid #93c5fd' : '1px solid #93c5fd';
    } else if (effectiveTag === 'Cracket') {
      bg = darkBg ? 'rgba(124, 58, 237, 0.72)' : '#f5f3ff';
      color = darkBg ? '#ffffff' : '#6d28d9';
      border = darkBg ? '1px solid #c4b5fd' : '1px solid #c4b5fd';
    }

    return (
      <select
        value={customTag}
        disabled={isSaving}
        onChange={(e) => handleUpdateApplicationProcessTag(app, e.target.value)}
        title={customTag ? `Candidate Override: ${customTag} (Auto Job Default: ${jobDefaultTag || 'None'})` : `Using Job Default: ${jobDefaultTag || 'None'}`}
        style={{
          background: bg,
          color,
          border,
          borderRadius: '6px',
          padding: '2px 6px',
          fontSize: '0.72rem',
          fontWeight: 700,
          cursor: isSaving ? 'wait' : 'pointer',
          outline: 'none'
        }}
      >
        <option value="" style={{ color: '#0f172a', background: '#ffffff' }}>
          {jobDefaultTag ? `Auto (${jobDefaultTag})` : 'Auto (None)'}
        </option>
        <option value="Manipal" style={{ color: '#1d4ed8', background: '#ffffff' }}>
          🏛️ Manipal
        </option>
        <option value="Cracket" style={{ color: '#6d28d9', background: '#ffffff' }}>
          ⚡ Cracket
        </option>
      </select>
    );
  };

  const allAvailableBanks = useMemo(() => {
    const defaults = [
      'Aditya Birla Capital',
      'IDFC First Bank',
      'Bandhan Bank',
      'Kotak Mahindra Bank',
      'Axis Bank',
      'ICICI Bank',
      'HDFC Bank',
      'Mahindra Finance',
      'TATA AIG',
      'YES Bank',
      'Suryoday Small Finance Bank',
      'Hero Housing Finance'
    ];
    (companies || []).filter(c => c.categoryId === 'cat_banking').forEach(c => {
      const bName = getNormalizedBankName(c.name);
      if (!defaults.includes(bName)) defaults.push(bName);
    });
    return defaults;
  }, [companies]);

  const getJobsForBank = (bName) => {
    return (jobs || []).filter(j => {
      const jCompName = getNormalizedBankName(j.companyName || '');
      return jCompName.toLowerCase() === bName.toLowerCase() ||
             bName.toLowerCase().includes(jCompName.toLowerCase()) ||
             jCompName.toLowerCase().includes(bName.toLowerCase());
    });
  };

  const handleOpenBankModal = (client = null) => {
    const targetClient = client || (clients && clients.length > 0 ? clients[0] : null);
    setSelectedClientForBanks(targetClient);
    if (targetClient && Array.isArray(targetClient.allowedBanks) && targetClient.allowedBanks.length > 0) {
      setBankSelectionList([...targetClient.allowedBanks]);
    } else {
      setBankSelectionList([]); // all banks
    }
    if (targetClient && Array.isArray(targetClient.allowedJobs) && targetClient.allowedJobs.length > 0) {
      setJobSelectionList([...targetClient.allowedJobs]);
    } else {
      setJobSelectionList([]); // all jobs
    }
    setAccessModalTab('banks');
    setBankAccessModalOpen(true);
  };

  const handleSaveBankAccess = async () => {
    if (!selectedClientForBanks) return;
    try {
      setSavingBankAccess(true);
      const updatedAllowedBanks = bankSelectionList.includes('__NONE__') ? ['__NONE__'] : bankSelectionList;
      const updatedAllowedJobs = jobSelectionList.includes('__NONE__') ? ['__NONE__'] : jobSelectionList;
      await fetch(`${API_URL}/api/users/client/${selectedClientForBanks.id}/banks`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowedBanks: updatedAllowedBanks, allowedJobs: updatedAllowedJobs })
      });

      setClients(prev => {
        const updated = prev.map(c => c.id === selectedClientForBanks.id ? { ...c, allowedBanks: updatedAllowedBanks, allowedJobs: updatedAllowedJobs } : c);
        localStorage.setItem('admin_clients_cache', JSON.stringify(updated));
        return updated;
      });

      setBankAccessModalOpen(false);
      const bankSummary = updatedAllowedBanks.length === 0 
        ? 'All Banks' 
        : (updatedAllowedBanks.includes('__NONE__') ? 'None' : updatedAllowedBanks.join(', '));
      const jobSummary = updatedAllowedJobs.length === 0 
        ? 'All Jobs in Assigned Banks' 
        : (updatedAllowedJobs.includes('__NONE__') ? 'None' : `${updatedAllowedJobs.length} specific jobs`);
      alert(`Client access updated successfully for "${selectedClientForBanks.name}"!\n\nVisible Banks: ${bankSummary}\nVisible Jobs: ${jobSummary}`);
    } catch (err) {
      console.error('Error saving bank/job access:', err);
      alert('Failed to save access: ' + err.message);
    } finally {
      setSavingBankAccess(false);
    }
  };

  const candidatePortalBaseUrl = window.location.hostname === 'localhost'
    ? 'http://localhost:5173'
    : 'https://jobs.forgeindiaconnect.in';

  const [copiedJobId, setCopiedJobId] = useState(null);

  const handleCopyJobLink = (jobId) => {
    const url = `${candidatePortalBaseUrl}/?job=${jobId}`;
    navigator.clipboard.writeText(url);
    setCopiedJobId(jobId);
    setTimeout(() => setCopiedJobId(null), 2500);
  };

  const handleWhatsAppShareJob = (job) => {
    const url = `${candidatePortalBaseUrl}/?job=${job.id}`;
    const text = `🔥 *Job Opening: ${job.title}*\n🏢 *Company:* ${job.companyName || 'Top MNC'}\n📍 *Location:* ${job.location || 'PAN India'}\n💰 *Salary:* ${job.salary || 'Best in Industry'}\n\n👉 *Apply here:* ${url}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };
  const [clientShowPassword, setClientShowPassword] = useState(false);
  const [clientError, setClientError] = useState('');
  const [clientSaving, setClientSaving] = useState(false);
  const [copiedClientId, setCopiedClientId] = useState(null);

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [ficOfferModalOpen, setFicOfferModalOpen] = useState(false);
  const [jobToEdit, setJobToEdit] = useState(null);
  const [adminJobTagFilter, setAdminJobTagFilter] = useState('all'); // 'all' | 'Manipal' | 'Cracket' | 'unset'
  
  const [bankInfoModal, setBankInfoModal] = useState(null);

  const isEnquiryRecord = (app) => {
    if (!app) return false;
    const st = String(app.status || '').toLowerCase().trim();
    const pid = String(app.paymentId || '').toUpperCase().trim();
    return Boolean(app.isEnquiry) || st === 'enquiry' || pid.startsWith('ENQUIRY_');
  };

  const getAppPaymentAmount = (app) => {
    if (isEnquiryRecord(app)) return 0;
    if (app.paymentAmount && Number(app.paymentAmount) > 0) {
      return Number(app.paymentAmount);
    }
    const title = (app.jobTitle || app.title || '').toLowerCase();
    const company = (app.companyName || '').toLowerCase();
    const pid = String(app.paymentId || '').toUpperCase();
    if (pid.startsWith('FREE_') || pid.startsWith('FIC_HR_FREE_')) return 0;
    if (app.jobId === 'job_fic_hr_wfo' || app.jobId === 'job_fic_hr_wfh' || /fic\s*hr\s*(hiring|executive)/i.test(`${title} ${company}`)) return 0;
    if (company.includes('suryoday')) return 49;
    if (title.includes('casa')) return 149;
    if (title.includes('free') || title.includes('internship') || company.includes('free') || company.includes('internship')) return 0;
    if (app.isFicFlow || company.includes('fic') || company.includes('it training')) return 1499;
    return 49;
  };

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState(null);

  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [companyToEdit, setCompanyToEdit] = useState(null);

  const [itModalOpen, setItModalOpen] = useState(false);
  const [itProcessToEdit, setItProcessToEdit] = useState(null);

  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [appToSchedule, setAppToSchedule] = useState(null);

  const [statusModalApp, setStatusModalApp] = useState(null);
  const [newAppStatus, setNewAppStatus] = useState('');
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [selectedDateInput, setSelectedDateInput] = useState('');

  useEffect(() => {
    if (!statusModalApp) {
      setSelectedDateInput('');
      return;
    }
    const raw = statusModalApp.selectedAt || statusModalApp.closedAt || '';
    if (!raw) {
      setSelectedDateInput('');
      return;
    }
    const d = new Date(raw);
    if (isNaN(d.getTime())) {
      setSelectedDateInput('');
      return;
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setSelectedDateInput(`${y}-${m}-${day}`);
  }, [statusModalApp]);

  const [hrModalOpen, setHrModalOpen] = useState(false);
  const [hrToEdit, setHrToEdit] = useState(null);
  const [hrForm, setHrForm] = useState({ name: '', email: '', password: '', mobile: '', profilePhoto: '', branch: '', hrPayType: 'training' });

  const handleToggleHrPayType = async (hr) => {
    const currentPayType = hr?.hrPayType === 'salary' ? 'salary' : 'training';
    const nextPayType = currentPayType === 'salary' ? 'training' : 'salary';
    try {
      const res = await fetch(`${API_URL}/api/users/hr/${hr.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hrPayType: nextPayType })
      });
      if (res.ok) {
        const updated = await res.json();
        setHrs(prev => prev.map(h => h.id === hr.id ? { ...h, hrPayType: updated.hrPayType || nextPayType, salaryModeChangedAt: updated.salaryModeChangedAt || null } : h));
      }
    } catch (err) {
      console.error('Failed to switch HR pay mode:', err);
    }
  };
  const [hrSaving, setHrSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [hrError, setHrError] = useState('');

  // Partner Modal & Form State (Matches HR modal for Partner Management)
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [partnerToEdit, setPartnerToEdit] = useState(null);
  const [partnerForm, setPartnerForm] = useState({ name: '', email: '', password: '', mobile: '', parentHrId: '', profilePhoto: '' });
  const [partnerSaving, setPartnerSaving] = useState(false);
  const [partnerPhotoUploading, setPartnerPhotoUploading] = useState(false);
  const [partnerError, setPartnerError] = useState('');

  const [incentiveModalOpen, setIncentiveModalOpen] = useState(false);
  const [selectedHrForIncentive, setSelectedHrForIncentive] = useState(null);
  const [incentiveInput, setIncentiveInput] = useState({}); // { [applicationId]: amount }
  const [incentiveSaving, setIncentiveSaving] = useState(false);
  const [incentiveError, setIncentiveError] = useState('');

  // Candidate is closed: Only when closed, joined, converted, or hired (Selected / Dropped candidates are NOT closed)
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
      'hired',
      'enrollment'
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
    'hired',
    'enrollment'
  ];
  const getHrClosedApps = (hr) => {
    if (!hr) return [];
    const code = String(hr.referralCode || '').toLowerCase();
    const agentCodes = Array.isArray(hr.agentCodes) ? hr.agentCodes : [];
    const allCodes = [code, ...agentCodes];
    
    return applications.filter(app => {
      const ref = String(app.referredBy || '').toLowerCase();
      return allCodes.includes(ref) && isCandidateClosedForIncentive(app);
    });
  };

  const [activeItCategoryTab, setActiveItCategoryTab] = useState('Placement');


  const [hrRefModalApp, setHrRefModalApp] = useState(null);
  const [selectedHrRef, setSelectedHrRef] = useState('');
  const [savingHrRef, setSavingHrRef] = useState(false);

  const [appDateFilter, setAppDateFilter] = useState('all');
  const [appBranchFilter, setAppBranchFilter] = useState('all'); // 'all' | 'krishnagiri' | 'bengaluru'
  const [appBankFilter, setAppBankFilter] = useState('all');
  const [bankPickerOpen, setBankPickerOpen] = useState(false);
  const [branchDrillMode, setBranchDrillMode] = useState(null); // null | 'branches' | 'hrs' | 'apps'
  const [selectedDrillHrLabel, setSelectedDrillHrLabel] = useState('');
  const [appCustomStartDate, setAppCustomStartDate] = useState('');
  const [appCustomEndDate, setAppCustomEndDate] = useState('');
  const [appSearchQuery, setAppSearchQuery] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('all'); // 'all' | string | string[]
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [appHrFilter, setAppHrFilter] = useState('all');

  const STATUS_FILTER_OPTIONS = [
    { value: 'Processing', label: 'Processing' },
    { value: 'Applied', label: 'Applied' },
    { value: 'Under Review', label: 'Under Review' },
    { value: 'Shortlisted', label: 'Shortlisted' },
    { value: 'HR Screening', label: 'HR Screening' },
    { value: 'Interview Scheduled', label: 'Interview Scheduled' },
    { value: 'Document Submission', label: '📄 Document Submission (All)' },
    { value: 'CRM Applied', label: '  ↳ CRM Applied' },
    { value: 'CRM Not Applied', label: '  ↳ CRM Not Applied' },
    { value: 'L1 Finished', label: '  ↳ L1 Finished' },
    { value: 'L1 Result Waiting', label: '  ↳ L1 Result Waiting' },
    { value: 'L1 Reject', label: '  ↳ L1 Reject' },
    { value: 'L2 Finished', label: '  ↳ L2 Finished' },
    { value: 'L2 Result Waiting', label: '  ↳ L2 Result Waiting' },
    { value: 'L2 Reject', label: '  ↳ L2 Reject' },
    { value: 'Enrollment Waiting', label: '  ↳ Enrollment Waiting' },
    { value: 'Enrollment', label: '📝 Enrollment' },
    { value: 'Selected', label: 'Selected' },
    { value: 'Joined in Manipal Training', label: '🎓 Joined in Manipal Training' },
    { value: 'Joined in Cracket Training', label: '⚡ Joined in Cracket Training' },
    { value: 'Loan Process Finished', label: '✅ Loan Process Finished' },
    { value: 'Loan Process Dropped', label: '⚠️ Loan Process Dropped' },
    { value: 'Training Dropped', label: '⚠️ Training Dropped' },
    { value: 'Closed', label: '🤝 Closed' },
    { value: 'Joined Manipal', label: 'Joined Manipal' },
    { value: 'Rejected', label: 'Rejected' }
  ];

  const selectedStatusList = useMemo(() => {
    if (Array.isArray(appStatusFilter)) return appStatusFilter;
    if (!appStatusFilter || appStatusFilter === 'all') return [];
    return [appStatusFilter];
  }, [appStatusFilter]);

  useEffect(() => {
    if (!statusDropdownOpen) return;
    const handleOutside = (e) => {
      if (!e.target.closest('[data-status-multiselect]')) {
        setStatusDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [statusDropdownOpen]);

  const toggleStatusFilterOption = (optVal) => {
    if (optVal === 'all') {
      setAppStatusFilter('all');
      setStatusDropdownOpen(false);
      return;
    }
    const exists = selectedStatusList.includes(optVal);
    const next = exists
      ? selectedStatusList.filter(s => s !== optVal)
      : [...selectedStatusList, optVal];
    setAppStatusFilter(next.length === 0 ? 'all' : next);
  };

  const renderMultiStatusFilterDropdown = (compact = false) => {
    const count = selectedStatusList.length;
    const buttonText =
      count === 0
        ? (compact ? 'Status: All' : 'All Statuses')
        : count === 1
        ? selectedStatusList[0]
        : `${selectedStatusList[0]} +${count - 1} (${count})`;

    return (
      <div data-status-multiselect="true" style={{ position: 'relative', width: '100%' }}>
        <button
          type="button"
          onClick={() => setStatusDropdownOpen(prev => !prev)}
          title={count > 0 ? selectedStatusList.join(', ') : 'All Statuses'}
          style={{
            width: '100%',
            padding: compact ? '7px 8px' : '8px 12px',
            borderRadius: '8px',
            border: count > 0 ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
            fontSize: compact ? '0.78rem' : '0.875rem',
            fontWeight: count > 0 || compact ? 700 : 500,
            outline: 'none',
            background: count > 0 ? '#eff6ff' : '#ffffff',
            color: count > 0 ? '#1d4ed8' : (compact ? '#334155' : '#0f172a'),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
            cursor: 'pointer',
            textAlign: 'left'
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{buttonText}</span>
          <span style={{ fontSize: '0.7rem', flexShrink: 0, opacity: 0.8 }}>{statusDropdownOpen ? '▲' : '▼'}</span>
        </button>

        {statusDropdownOpen && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: 0,
              minWidth: compact ? '230px' : '100%',
              maxWidth: '280px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              boxShadow: '0 12px 28px rgba(15, 23, 42, 0.16)',
              zIndex: 60,
              overflow: 'hidden'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <button
                type="button"
                onClick={() => toggleStatusFilterOption('all')}
                style={{
                  border: 'none',
                  background: count === 0 ? '#2563eb' : '#e2e8f0',
                  color: count === 0 ? '#fff' : '#334155',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                All Statuses
              </button>
              <button
                type="button"
                onClick={() => setStatusDropdownOpen(false)}
                style={{
                  border: 'none',
                  background: '#0f172a',
                  color: '#fff',
                  borderRadius: '6px',
                  padding: '3px 10px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Done {count > 0 ? `(${count})` : ''}
              </button>
            </div>
            <div style={{ maxHeight: '250px', overflowY: 'auto', padding: '4px 0' }}>
              {STATUS_FILTER_OPTIONS.map(opt => {
                const checked = selectedStatusList.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 12px',
                      cursor: 'pointer',
                      fontSize: '0.82rem',
                      fontWeight: checked ? 700 : 500,
                      color: checked ? '#1d4ed8' : '#1e293b',
                      background: checked ? '#eff6ff' : 'transparent'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStatusFilterOption(opt.value)}
                      style={{ accentColor: '#2563eb', cursor: 'pointer', width: '15px', height: '15px' }}
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const [manualAppModalOpen, setManualAppModalOpen] = useState(false);
  const [selectedHrForPartners, setSelectedHrForPartners] = useState(null);
  const [selectedHrForCandidates, setSelectedHrForCandidates] = useState(null);
  const [hrCandidateSearch, setHrCandidateSearch] = useState('');
  const [hrCandidateStatusFilter, setHrCandidateStatusFilter] = useState('all');
  const [clickStats, setClickStats] = useState(null);
  const [showClickStatsModal, setShowClickStatsModal] = useState(false);
  const [clickStatsSearch, setClickStatsSearch] = useState('');
  const [walletSummary, setWalletSummary] = useState({ totalPayable: 0, totalEarned: 0, totalPaid: 0, usersCount: 0, users: [] });
  const [showIncentivePayoutModal, setShowIncentivePayoutModal] = useState(false);
  const [incentivePayoutSearch, setIncentivePayoutSearch] = useState('');
  const [expandedWalletUserId, setExpandedWalletUserId] = useState(null);
  const [enquirySearch, setEnquirySearch] = useState('');
  const [videos, setVideos] = useState([]);
  const [videoForm, setVideoForm] = useState({ title: '', description: '', videoUrl: '' });
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoSaving, setVideoSaving] = useState(false);

  const handleOpenHrCandidates = (hr, initialFilter = 'all') => {
    setActiveTab('employees');
    setSidebarOpen(false);
    setSelectedHrForCandidates(hr);
    setHrCandidateStatusFilter(initialFilter);
    setHrCandidateSearch('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Main data fetches - critical for dashboard
      const [kpiRes, catRes, compRes, jobsRes, appsRes, intRes, itRes, globalItRes] = await Promise.all([
        fetch(`${API_URL}/api/reports/dashboard`),
        fetch(`${API_URL}/api/categories`),
        fetch(`${API_URL}/api/companies`),
        fetch(`${API_URL}/api/jobs`),
        fetch(`${API_URL}/api/applications`),
        fetch(`${API_URL}/api/interviews`),
        fetch(`${API_URL}/api/it-training-processes/all`),
        fetch(`${API_URL}/api/settings/it-training-incentives`)
      ]);

      const kpiData = await kpiRes.json();
      const catData = await catRes.json();
      const compData = await compRes.json();
      const jobsData = await jobsRes.json();
      const appsData = await appsRes.json();
      const intData = await intRes.json();
      const itData = await itRes.json();
      const globalItResData = await globalItRes.json();

      setKpis(kpiData);
      setCategories(Array.isArray(catData) ? catData : []);
      setCompanies(Array.isArray(compData) ? compData : []);
      setJobs(Array.isArray(jobsData) ? jobsData : []);
      setApplications(Array.isArray(appsData) ? appsData.sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt)) : []);

      const rawInterviews = Array.isArray(intData) ? intData : [];
      const uniqueInterviewsMap = new Map();
      for (const item of rawInterviews) {
        const key = `${item.applicationId || item.candidateId || item.candidateName}_${item.round || 'round'}`;
        if (!uniqueInterviewsMap.has(key)) {
          uniqueInterviewsMap.set(key, item);
        }
      }
      setInterviews(Array.from(uniqueInterviewsMap.values()));
      setItProcesses(Array.isArray(itData) ? itData : []);
      setGlobalItIncentives(globalItResData || {});
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }

    // HR fetch - separate so it doesn't break main dashboard if endpoint is missing
    try {
      const [hrRes, agentsRes, clicksRes, walletSummaryRes, videosRes, bmRes] = await Promise.all([
        fetch(`${API_URL}/api/users/hr`),
        fetch(`${API_URL}/api/users/agents/all`),
        fetch(`${API_URL}/api/users/stats/clicks`).catch(() => null),
        fetch(`${API_URL}/api/wallet/admin/summary`).catch(() => null),
        fetch(`${API_URL}/api/videos`).catch(() => null),
        fetch(`${API_URL}/api/users/branch-managers`).catch(() => null)
      ]);
      if (bmRes && bmRes.ok) {
        const bmData = await bmRes.json();
        if (Array.isArray(bmData)) setBranchManagers(bmData);
      }
      if (videosRes && videosRes.ok) {
        const vData = await videosRes.json();
        if (Array.isArray(vData)) setVideos(vData);
      }
      if (walletSummaryRes && walletSummaryRes.ok) {
        const wsData = await walletSummaryRes.json();
        if (wsData && typeof wsData.totalPayable === 'number') {
          setWalletSummary(wsData);
        }
      }
      let loadedAgents = [];
      if (agentsRes.ok) {
        const agentsData = await agentsRes.json();
        loadedAgents = Array.isArray(agentsData) ? agentsData : [];
        setAllAgents(loadedAgents);
      }
      if (hrRes.ok) {
        const hrData = await hrRes.json();
        const storedPhotos = (() => {
          try { return JSON.parse(localStorage.getItem('hr_profile_photos') || '{}'); } catch { return {}; }
        })();
        const localFollowUps = (() => {
          try { return JSON.parse(localStorage.getItem('fic_follow_up_hrs') || '{}'); } catch { return {}; }
        })();
        const followUpMarkers = new Set(
          loadedAgents.filter(a => a.name === '__FOLLOW_UP_HR_MARKER__').map(a => a.parentHrId)
        );
        const mergedHrs = (Array.isArray(hrData) ? hrData : []).map(hr => ({
          ...hr,
          profilePhoto: hr.profilePhoto || storedPhotos[hr.id] || '',
          isFollowUpHr: Boolean(hr.isFollowUpHr || followUpMarkers.has(hr.id) || localFollowUps[hr.id])
        }));
        setHrs(mergedHrs);
      }
      if (clicksRes && clicksRes.ok) {
        const clicksData = await clicksRes.json();
        setClickStats(clicksData);
      }
    } catch (err) {
      console.warn('User endpoints not available yet:', err.message);
    }

    // Clients fetch
    try {
      const clientRes = await fetch(`${API_URL}/api/users/clients`);
      if (clientRes.ok) {
        const clientData = await clientRes.json();
        if (Array.isArray(clientData) && clientData.length > 0) {
          setClients(clientData);
          localStorage.setItem('admin_clients_cache', JSON.stringify(clientData));
        } else {
          const cached = JSON.parse(localStorage.getItem('admin_clients_cache') || '[]');
          if (cached.length > 0) {
            setClients(cached);
          } else {
            const defaultClient = [{
              id: 'usr_client_default',
              name: 'Banking Client Partner',
              email: 'client@forgeindiaconnect.in',
              mobile: '9876543210',
              role: 'client',
              createdAt: '2026-10-22T00:00:00.000Z'
            }];
            setClients(defaultClient);
            localStorage.setItem('admin_clients_cache', JSON.stringify(defaultClient));
          }
        }
      } else {
        const cached = JSON.parse(localStorage.getItem('admin_clients_cache') || '[]');
        if (cached.length > 0) {
          setClients(cached);
        } else {
          const defaultClient = [{
            id: 'usr_client_default',
            name: 'Banking Client Partner',
            email: 'client@forgeindiaconnect.in',
            mobile: '9876543210',
            role: 'client',
            createdAt: '2026-10-22T00:00:00.000Z'
          }];
          setClients(defaultClient);
          localStorage.setItem('admin_clients_cache', JSON.stringify(defaultClient));
        }
      }
    } catch (err) {
      const cached = JSON.parse(localStorage.getItem('admin_clients_cache') || '[]');
      if (cached.length > 0) setClients(cached);
    }
  };

  const saveGlobalItIncentives = async () => {
    try {
      const res = await fetch(`${API_URL}/api/settings/it-training-incentives`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(globalItIncentives)
      });
      if (res.ok) {
        alert('IT Training Incentives saved successfully!');
      } else {
        alert('Failed to save IT Training Incentives.');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving incentives.');
    }
  };

  const handleUpdateGlobalItIncentive = (processName, value) => {
    setGlobalItIncentives(prev => ({
      ...prev,
      [processName]: Number(value)
    }));
  };

  const handleSaveItProcess = async (processData) => {
    try {
      const isEditing = itProcessToEdit && itProcessToEdit.id;
      const url = isEditing
        ? `${API_URL}/api/it-training-processes/${itProcessToEdit.id}`
        : `${API_URL}/api/it-training-processes`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(processData)
      });

      if (res.ok) {
        setItModalOpen(false);
        setItProcessToEdit(null);
        fetchAllData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to save process');
      }
    } catch (err) {
      console.error('Error saving IT process:', err);
      alert('Error saving process');
    }
  };

  const handleDeleteItProcess = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;
    try {
      const res = await fetch(`${API_URL}/api/it-training-processes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error('Error deleting IT process:', err);
    }
  };

  const handleUpdateApplicationStatus = async () => {
    if (!statusModalApp || !newAppStatus) return;
    const isRejected = String(newAppStatus || '').toLowerCase().trim() === 'rejected';
    const cleanReason = String(adminNoteInput || '').trim();
    if (isRejected && cleanReason.length < 2) {
      alert('Please enter a Rejection Reason before marking as Rejected.');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/applications/${statusModalApp.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newAppStatus,
          adminNotes: adminNoteInput,
          rejectionReason: isRejected ? cleanReason : '',
          referredBy: selectedHrRef,
          ...(selectedDateInput ? { selectedDate: selectedDateInput } : {}),
          updatedBy: currentUser?.id || currentUser?._id || '',
          updatedByRole: currentUser?.role || 'admin',
          updatedByName: currentUser?.name || 'Admin'
        })
      });
      if (res.ok) {
        setStatusModalApp(null);
        fetchAllData();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || 'Failed to update status');
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleApprovePayment = async (app) => {
    if (!window.confirm(`Mark payment for ${app.candidateName} as Paid and update application status to 'Applied'?`)) return;
    try {
      const res = await fetch(`${API_URL}/api/applications/${app.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Applied', paymentId: `MANUAL_PAYMENT_${Date.now()}` })
      });
      if (res.ok) {
        fetchAllData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to approve payment');
      }
    } catch (err) {
      console.error('Error approving payment:', err);
      alert('Network error approving payment');
    }
  };

  const handleSyncRazorpay = async () => {
    setSyncingRazorpay(true);
    try {
      const res = await fetch(`${API_URL}/api/payment/sync-pending`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        if (data.count > 0) {
          alert(`✅ Successfully synced and updated ${data.count} paid application(s) from Razorpay!`);
        } else {
          alert('All pending applications are already checked and up to date with Razorpay.');
        }
        fetchAllData();
      } else {
        alert(data.error || 'Failed to sync with Razorpay');
      }
    } catch (err) {
      console.error('Error syncing Razorpay payments:', err);
      alert('Network error syncing with Razorpay');
    } finally {
      setSyncingRazorpay(false);
    }
  };

  const handleDeleteApplication = async (app) => {
    const confirmMsg = `Are you sure you want to permanently delete the application of "${app.candidateName}" (${app.applicationNumber})? This action cannot be undone.`;
    if (!window.confirm(confirmMsg)) return;
    try {
      const res = await fetch(`${API_URL}/api/applications/${app.id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchAllData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete application');
      }
    } catch (err) {
      console.error('Error deleting application:', err);
      alert('Network error deleting application');
    }
  };

  const handleToggleIncentiveStatus = async (app) => {
    if (!app.incentiveAmount || app.incentiveAmount === 0) return;
    const newStatus = app.incentiveStatus === 'Paid' ? 'Pending' : 'Paid';
    if (!window.confirm(`Mark incentive payout of ₹${app.incentiveAmount} as ${newStatus}?`)) return;
    
    try {
      const res = await fetch(`${API_URL}/api/applications/${app.id}/incentive-status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchAllData();
      } else {
        alert('Failed to update incentive status');
      }
    } catch (err) {
      console.error('Error updating incentive:', err);
      alert('Error updating incentive status');
    }
  };

  const handleBatchPayout = async (appIds, totalAmount, hrName) => {
    if (!window.confirm(`Mark ₹${totalAmount} as Paid for ${hrName}?`)) return;
    try {
      await Promise.all(appIds.map(id => 
        fetch(`${API_URL}/api/applications/${id}/incentive-status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'Paid' })
        })
      ));
      fetchAllData();
    } catch (err) {
      console.error('Error in batch payout:', err);
      alert('Error updating payout status');
    }
  };

  const handleBatchCancel = async (hrId, appIds, totalAmount, hrName) => {
    if (!window.confirm(`Cancel/Remove pending ₹${totalAmount} for ${hrName}?`)) return;
    try {
      const items = appIds.map(id => ({ applicationId: id, amount: 0 }));
      const res = await fetch(`${API_URL}/api/users/hr/${hrId}/candidate-incentives`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items })
      });
      if (res.ok) {
        fetchAllData();
      } else {
        alert('Failed to cancel incentives');
      }
    } catch (err) {
      console.error('Error canceling incentives:', err);
      alert('Error canceling incentives');
    }
  };

  const handleUpdateHrReference = async () => {
    if (!hrRefModalApp) return;
    setSavingHrRef(true);
    try {
      const res = await fetch(`${API_URL}/api/applications/${hrRefModalApp.id}/reference`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referredBy: selectedHrRef || null })
      });
      if (res.ok) {
        setHrRefModalApp(null);
        fetchAllData();
      } else {
        alert('Failed to update HR reference');
      }
    } catch (err) {
      console.error('Error updating HR reference:', err);
      alert('Error updating HR reference');
    } finally {
      setSavingHrRef(false);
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
        fetchAllData();
      } else {
        alert('Failed to update interview status');
      }
    } catch (err) {
      console.error('Error updating interview status:', err);
      alert('Error updating interview status');
    }
  };

  const handleDeleteInterview = async (intObj) => {
    if (!intObj) return;
    const id = intObj.id || intObj._id;
    const mongoId = intObj._id || intObj.id;
    const candidateName = intObj.candidateName;

    if (!window.confirm(`Are you sure you want to delete the interview schedule for ${candidateName || 'this candidate'}?`)) return;

    // Optimistically remove from state in UI immediately
    setInterviews(prev => prev.filter(i => (
      i.id !== id && i._id !== id && i._id !== mongoId &&
      !(i.applicationId && i.applicationId === intObj.applicationId && i.round === intObj.round)
    )));

    try {
      if (id) {
        await fetch(`${API_URL}/api/interviews/${id}`, { method: 'DELETE' });
      }
      if (mongoId && mongoId !== id) {
        await fetch(`${API_URL}/api/interviews/${mongoId}`, { method: 'DELETE' });
      }
    } catch (err) {
      console.error('Error deleting interview:', err);
    }
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    setClientSaving(true);
    setClientError('');

    try {
      const payload = {
        name: clientForm.name.trim(),
        email: clientForm.email.trim().toLowerCase(),
        mobile: clientForm.mobile.trim(),
        allowedBanks: Array.isArray(clientForm.allowedBanks) ? clientForm.allowedBanks : [],
        allowedJobs: Array.isArray(clientForm.allowedJobs) ? clientForm.allowedJobs : []
      };
      if (clientForm.password && clientForm.password.trim()) {
        payload.password = clientForm.password;
      }

      if (!payload.name || !payload.email) {
        setClientError('Name and Email ID are required.');
        setClientSaving(false);
        return;
      }

      if (!clientToEdit && !payload.password) {
        setClientError('Password is required for new client.');
        setClientSaving(false);
        return;
      }

      let res;
      let newOrUpdatedClient = null;

      if (clientToEdit) {
        res = await fetch(`${API_URL}/api/users/client/${clientToEdit.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`${API_URL}/api/users/client`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (res && res.ok) {
        newOrUpdatedClient = await res.json();
      } else if (res && !res.ok && res.status !== 404) {
        const errData = await res.json().catch(() => ({}));
        setClientError(errData.error || 'Failed to save client.');
        setClientSaving(false);
        return;
      } else {
        // Fallback for offline/local cache
        newOrUpdatedClient = {
          id: clientToEdit ? clientToEdit.id : 'usr_client_' + Date.now(),
          name: payload.name,
          email: payload.email,
          mobile: payload.mobile,
          role: 'client',
          allowedBanks: payload.allowedBanks,
          allowedJobs: payload.allowedJobs,
          createdAt: clientToEdit ? clientToEdit.createdAt : new Date().toISOString()
        };
      }

      // Update state and cache
      if (newOrUpdatedClient) {
        setClients(prev => {
          let updated;
          if (clientToEdit) {
            updated = prev.map(c => c.id === clientToEdit.id ? { ...c, ...newOrUpdatedClient } : c);
          } else {
            updated = [newOrUpdatedClient, ...prev.filter(c => c.email !== newOrUpdatedClient.email)];
          }
          localStorage.setItem('admin_clients_cache', JSON.stringify(updated));
          return updated;
        });
      }

      setClientModalOpen(false);
      setClientToEdit(null);
      setClientForm({ name: '', email: '', mobile: '', password: '', allowedBanks: [], allowedJobs: [] });
      alert(clientToEdit ? 'Client updated successfully!' : `Client account created successfully!\n\nUser ID: ${payload.email}\nPassword: ${payload.password}\n\nClient can now log in at the portal.`);
    } catch (err) {
      console.error('Error saving client:', err);
      setClientError('Error saving client: ' + err.message);
    } finally {
      setClientSaving(false);
    }
  };

  const handleDeleteClient = async (client) => {
    if (!window.confirm(`Are you sure you want to delete client account "${client.name}" (${client.email})?`)) {
      return;
    }

    try {
      await fetch(`${API_URL}/api/users/client/${client.id}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('API delete client failed, removing locally:', e);
    }

    setClients(prev => {
      const updated = prev.filter(c => c.id !== client.id);
      localStorage.setItem('admin_clients_cache', JSON.stringify(updated));
      return updated;
    });
  };

  const isToday = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() &&
           d.getMonth() === now.getMonth() &&
           d.getDate() === now.getDate();
  };

  const isYesterday = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return d.getFullYear() === yesterday.getFullYear() &&
           d.getMonth() === yesterday.getMonth() &&
           d.getDate() === yesterday.getDate();
  };

  const isLast7Days = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return d >= sevenDaysAgo;
  };

  const isThisMonth = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() &&
           d.getMonth() === now.getMonth();
  };

  const isInCustomDateRange = (dateStr, startDateStr, endDateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return false;
    if (startDateStr) {
      const start = new Date(startDateStr);
      start.setHours(0, 0, 0, 0);
      if (d < start) return false;
    }
    if (endDateStr) {
      const end = new Date(endDateStr);
      end.setHours(23, 59, 59, 999);
      if (d > end) return false;
    }
    return true;
  };

  const enquiryApplications = applications.filter(app => String(app.status || '').toLowerCase() === 'enquiry' || app.isEnquiry);
  const validApplications = applications.filter(app => app.status !== 'Payment Pending' && String(app.status || '').toLowerCase() !== 'enquiry' && !app.isEnquiry);

  const docSubmissionCount = useMemo(() => {
    return validApplications.filter(a => isApplicationDocumentSubmitted(a, interviews)).length;
  }, [validApplications, interviews]);

  const docStageCounts = useMemo(() => {
    const counts = {};
    DOCUMENT_STAGE_STATUSES.forEach(st => { counts[st] = 0; });
    validApplications.forEach(a => {
      DOCUMENT_STAGE_STATUSES.forEach(st => {
        if (matchesDocumentStage(a.status, st)) counts[st] += 1;
      });
    });
    return counts;
  }, [validApplications]);

  const activeInterviews = useMemo(() => {
    return (interviews || []).filter(int => {
      const intStatus = String(int.status || '').toLowerCase().trim();
      if (['rejected', 'not interested', 'cancelled'].includes(intStatus)) return false;
      if (['selected', 'hired', 'converted'].includes(intStatus)) return false;
      if (isApplicationDocumentSubmitted({ status: intStatus })) return false;

      const app = applications.find(a => 
        (int.applicationId && String(a.id) === String(int.applicationId)) ||
        (int.candidateId && String(a.candidateId) === String(int.candidateId))
      );

      if (app) {
        const appStatus = String(app.status || '').toLowerCase().trim();
        if (appStatus === 'payment pending' || appStatus === 'unpaid') return false;
        if (['rejected', 'not interested'].includes(appStatus)) return false;
        if (isApplicationDocumentSubmitted({ status: appStatus })) return false;
        if (['selected', 'converted', 'hired'].includes(appStatus)) return false;
      }
      return true;
    });
  }, [interviews, applications]);

  const displayedInterviews = useMemo(() => {
    if (interviewFilter === 'all') return interviews || [];
    if (interviewFilter === 'active') return activeInterviews;
    if (interviewFilter === 'document') {
      return (interviews || []).filter(int => {
        const intStatus = String(int.status || '').toLowerCase().trim();
        if (intStatus.includes('document')) return true;
        const app = applications.find(a => 
          (int.applicationId && String(a.id) === String(int.applicationId)) ||
          (int.candidateId && String(a.candidateId) === String(int.candidateId))
        );
        return app && String(app.status || '').toLowerCase().trim().includes('document');
      });
    }
    if (interviewFilter === 'selected') {
      return (interviews || []).filter(int => {
        const intStatus = String(int.status || '').toLowerCase().trim();
        if (['selected', 'hired', 'converted'].includes(intStatus)) return true;
        const app = applications.find(a => 
          (int.applicationId && String(a.id) === String(int.applicationId)) ||
          (int.candidateId && String(a.candidateId) === String(int.candidateId))
        );
        return app && ['selected', 'hired', 'converted'].includes(String(app.status || '').toLowerCase().trim());
      });
    }
    if (interviewFilter === 'rejected') {
      return (interviews || []).filter(int => {
        const intStatus = String(int.status || '').toLowerCase().trim();
        if (['rejected', 'not interested', 'cancelled'].includes(intStatus)) return true;
        const app = applications.find(a => 
          (int.applicationId && String(a.id) === String(int.applicationId)) ||
          (int.candidateId && String(a.candidateId) === String(int.candidateId))
        );
        return app && ['rejected', 'not interested'].includes(String(app.status || '').toLowerCase().trim());
      });
    }
    return activeInterviews;
  }, [interviews, activeInterviews, interviewFilter, applications]);

  const manipalPayoutCandidates = useMemo(() => {
    return (applications || []).filter(app => {
      const s = String(app.status || '').toLowerCase().trim();
      if (s === 'payment pending' || s === 'unpaid') return false;

      const isJoinedManipal = s === 'joined manipal' || s.includes('joined manipal');
      const isExplicitlyPaid = String(app.manipalPayoutStatus || '').toLowerCase() === 'paid';

      // Count candidate in Manipal payout pipeline if Joined Manipal status or explicitly marked Paid
      return isJoinedManipal || isExplicitlyPaid;
    });
  }, [applications]);

  const manipalPaidCount = useMemo(() => {
    return manipalPayoutCandidates.filter(a => String(a.manipalPayoutStatus || '').toLowerCase() === 'paid').length;
  }, [manipalPayoutCandidates]);

  const manipalPendingCount = useMemo(() => {
    return manipalPayoutCandidates.filter(a => String(a.manipalPayoutStatus || 'pending').toLowerCase() !== 'paid').length;
  }, [manipalPayoutCandidates]);

  const getUpcomingIncentivesData = () => {
    const allReferrers = [...hrs, ...allAgents];
    const results = [];
    allReferrers.forEach(referrer => {
      let upcoming = 0;
      let upcomingCnt = 0;
      const upcomingApps = [];
      
      const code = String(referrer.referralCode || '').toLowerCase();
      const agentCodes = Array.isArray(referrer.agentCodes) ? referrer.agentCodes : [];
      const allCodes = [code, ...agentCodes].filter(Boolean);

      const refApps = validApplications.filter(app => {
         const ref = String(app.referredBy || '').toLowerCase();
         return allCodes.includes(ref);
      });

      refApps.forEach(app => {
        let amt = referrer.role === 'agent' || referrer.role === 'franchise' ? app.agentIncentiveAmount : app.incentiveAmount;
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
            if (referrer.role === 'agent' || referrer.role === 'franchise') {
               amt = isPaid ? (Number(job.partnerIncentivePaid) || 0) : (Number(job.partnerIncentiveFree) || 0);
            } else {
               amt = isPaid ? (Number(job.hrIncentivePaid) || 0) : (Number(job.hrIncentiveFree) || 0);
            }
          }
        }
        const val = Number(amt) || 0;
        
        const isClosed = isCandidateClosedForIncentive(app);
        const isRejected = ['rejected', 'not interested'].includes(String(app.status||'').toLowerCase());
        
        if (!isClosed && !isRejected) {
          upcoming += val;
          upcomingCnt += 1;
          upcomingApps.push(app);
        }
      });

      if (upcomingCnt > 0) {
        results.push({
          hr: referrer,
          hrName: referrer.name || 'Unknown',
          upcomingCount: upcomingCnt,
          upcomingAmount: upcoming,
          applications: upcomingApps
        });
      }
    });

    return results;
  };

  const upcomingIncentivesData = useMemo(() => getUpcomingIncentivesData(), [validApplications, hrs, allAgents, jobs]);
  const globalUpcomingIncentiveTotal = upcomingIncentivesData.reduce((sum, item) => sum + item.upcomingAmount, 0);

  const totalHrClicks = useMemo(() => {
    return hrs.reduce((sum, h) => sum + (Number(h.linkClicks) || 0), 0);
  }, [hrs]);

  const totalAgentClicks = useMemo(() => {
    return allAgents.reduce((sum, a) => sum + (Number(a.linkClicks) || 0), 0);
  }, [allAgents]);

  const directAppsCount = useMemo(() => {
    return validApplications.filter(a => !a.referredBy || a.referredBy === 'DIRECT').length;
  }, [validApplications]);

  const recordedDirectClicks = clickStats?.directClicks ?? (kpis?.kpis?.directLinkClicks || 0);
  const effectiveDirectClicks = Math.max(recordedDirectClicks, directAppsCount);
  const grandTotalClicks = totalHrClicks + totalAgentClicks + effectiveDirectClicks;

  const [selectedHrForUpcomingDetails, setSelectedHrForUpcomingDetails] = useState(null);

  const isCandidateInBranch = (app, targetBranch, hrsList = []) => {
    if (!targetBranch || targetBranch.toLowerCase() === 'all') return true;
    const bLower = targetBranch.trim().toLowerCase();
    const isTargetBengaluru = bLower === 'bengaluru' || bLower === 'bangalore';

    const refCode = String(app.referredBy || '').trim().toLowerCase();
    const hr = (hrsList || []).find(h => String(h.referralCode || '').trim().toLowerCase() === refCode);
    const hrBranch = String(hr?.branch || hr?.teamLeaderBranch || '').trim().toLowerCase();

    // 1. If referred by an HR who has a branch, the HR's branch is the STRICT authority
    if (hrBranch) {
      if (isTargetBengaluru) {
        return hrBranch.includes('bangalore') || hrBranch.includes('bengaluru');
      }
      return hrBranch.includes(bLower);
    }

    // 2. Direct application fallback (no HR): use candidate location / city
    const candLoc = String(
      app.candidateLocation || 
      app.location || 
      app.candidateDetails?.location || 
      app.candidateDetails?.city || 
      ''
    ).trim().toLowerCase();

    if (isTargetBengaluru) {
      return candLoc.includes('bangalore') || candLoc.includes('bengaluru');
    }

    return candLoc.includes(bLower);
  };

  // Helper to check if an application was referred by an Agent/Partner
  const isAgentApplication = (app, agentsList = []) => {
    if (!app) return false;
    const ref = String(app.referredBy || '').trim().toUpperCase();
    if (ref.startsWith('AG-')) return true;
    if (app.referredByAgentCode || app.referringAgentCode) return true;
    if (agentsList && agentsList.some(a => String(a.referralCode || '').trim().toUpperCase() === ref)) return true;
    return false;
  };

  // Dynamic available branches
  const availableBranches = useMemo(() => {
    const branchMap = new Map();
    branchMap.set('krishnagiri', 'Krishnagiri');
    branchMap.set('bengaluru', 'Bengaluru');

    (branchManagers || []).forEach(bm => {
      const raw = (bm.branch || '').trim();
      if (raw && !['head office', 'main', 'all'].includes(raw.toLowerCase())) {
        const norm = raw.toLowerCase() === 'bangalore' ? 'bengaluru' : raw.toLowerCase();
        if (!branchMap.has(norm)) {
          branchMap.set(norm, raw.charAt(0).toUpperCase() + raw.slice(1));
        }
      }
    });

    (hrs || []).forEach(h => {
      const raw = (h.branch || '').trim();
      if (raw && !['head office', 'main', 'all', 'none', 'direct'].includes(raw.toLowerCase())) {
        const norm = (raw.toLowerCase() === 'bangalore' || raw.toLowerCase() === 'bengaluru') ? 'bengaluru' : raw.toLowerCase();
        if (!branchMap.has(norm)) {
          branchMap.set(norm, raw.charAt(0).toUpperCase() + raw.slice(1));
        }
      }
    });

    (teamLeaders || []).forEach(tl => {
      const raw = (tl.branch || '').trim();
      if (raw && !['head office', 'main', 'all', 'none', 'direct'].includes(raw.toLowerCase())) {
        const norm = (raw.toLowerCase() === 'bangalore' || raw.toLowerCase() === 'bengaluru') ? 'bengaluru' : raw.toLowerCase();
        if (!branchMap.has(norm)) {
          branchMap.set(norm, raw.charAt(0).toUpperCase() + raw.slice(1));
        }
      }
    });

    return Array.from(branchMap.entries()).map(([key, label]) => ({ key, label }));
  }, [branchManagers, hrs, teamLeaders]);

  // Total count of agent-referred applications
  const agentAppCount = useMemo(() => {
    return validApplications.filter(app => isAgentApplication(app, allAgents)).length;
  }, [validApplications, allAgents]);

  // Branch application counts map
  const branchCountsMap = useMemo(() => {
    const map = { all: validApplications.length };
    availableBranches.forEach(b => {
      map[b.key] = validApplications.filter(app => isCandidateInBranch(app, b.key, hrs)).length;
    });
    return map;
  }, [validApplications, availableBranches, hrs]);

  const ADMIN_FILTER_BANKS = [
    { key: 'bandhan', label: 'Bandhan Bank', color: '#0284c7' },
    { key: 'aditya_birla', label: 'Aditya Birla Capital', color: '#dc2626' },
    { key: 'tata_aig', label: 'TATA AIG', color: '#1d4ed8' },
    { key: 'suryoday', label: 'Suryoday Small Finance Bank', color: '#ea580c' },
    { key: 'axis', label: 'Axis Bank', color: '#97144D' },
    { key: 'hdfc', label: 'HDFC Life', color: '#004C8F' },
    { key: 'mahindra_finance', label: 'Mahindra Finance', color: '#b91c1c' },
    { key: 'kotak', label: 'Kotak Mahindra Bank', color: '#ED1C24' },
    { key: 'idfc', label: 'IDFC First Bank', color: '#9C1D26' },
    { key: 'hero', label: 'Hero Housing Finance', color: '#b45309' },
  ];

  const doesAppMatchBank = (app, bankKey) => {
    if (!bankKey || bankKey === 'all') return true;
    const comp = String(app?.companyName || '').toLowerCase().trim();
    const title = String(app?.jobTitle || app?.title || '').toLowerCase().trim();
    const src = comp && !comp.includes('corporate') ? comp : `${comp} ${title}`;
    switch (bankKey) {
      case 'bandhan': return src.includes('bandhan');
      case 'aditya_birla': return src.includes('aditya') || src.includes('birla');
      case 'tata_aig': return src.includes('tata');
      case 'suryoday': return src.includes('suryoday');
      case 'axis': return src.includes('axis');
      case 'hdfc': return src.includes('hdfc');
      case 'mahindra_finance': return src.includes('mahindra') && !src.includes('kotak') && !src.includes('tech mahindra');
      case 'kotak': return src.includes('kotak');
      case 'idfc': return src.includes('idfc');
      case 'hero': return src.includes('hero');
      default: return true;
    }
  };

  const doesAppMatchDateFilter = (app) => {
    if (appDateFilter === 'today' && !isToday(app.appliedAt)) return false;
    if (appDateFilter === 'yesterday' && !isYesterday(app.appliedAt)) return false;
    if (appDateFilter === 'last7' && !isLast7Days(app.appliedAt)) return false;
    if (appDateFilter === 'thisMonth' && !isThisMonth(app.appliedAt)) return false;
    if (
      appDateFilter === 'custom' &&
      (appCustomStartDate || appCustomEndDate) &&
      !isInCustomDateRange(app.appliedAt, appCustomStartDate, appCustomEndDate)
    ) {
      return false;
    }
    return true;
  };

  const BRANCH_CARD_THEMES = [
    { gradient: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #1e40af 100%)', shadow: 'rgba(29, 78, 216, 0.45)' },
    { gradient: 'linear-gradient(135deg, #0f766e 0%, #059669 50%, #047857 100%)', shadow: 'rgba(5, 150, 105, 0.45)' },
    { gradient: 'linear-gradient(135deg, #6d28d9 0%, #7c3aed 50%, #5b21b6 100%)', shadow: 'rgba(109, 40, 217, 0.45)' },
    { gradient: 'linear-gradient(135deg, #b45309 0%, #d97706 50%, #92400e 100%)', shadow: 'rgba(217, 119, 6, 0.45)' },
    { gradient: 'linear-gradient(135deg, #be123c 0%, #e11d48 50%, #9f1239 100%)', shadow: 'rgba(225, 29, 72, 0.45)' },
    { gradient: 'linear-gradient(135deg, #0284c7 0%, #0369a1 50%, #075985 100%)', shadow: 'rgba(2, 132, 199, 0.45)' },
  ];

  const getBranchCardTheme = (branchKey, idx = 0) => {
    const k = String(branchKey || '').toLowerCase();
    if (k.includes('bengaluru') || k.includes('bangalore')) return BRANCH_CARD_THEMES[0];
    if (k.includes('krishnagiri')) return BRANCH_CARD_THEMES[1];
    if (k.includes('tirupattur')) return BRANCH_CARD_THEMES[2];
    return BRANCH_CARD_THEMES[idx % BRANCH_CARD_THEMES.length];
  };

  const getNameInitials = (name, fallback = 'HR') => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return fallback;
  };

  const doesHrMatchBranch = (hr, targetBranch) => {
    if (!targetBranch || targetBranch === 'all') return true;
    const hb = String(hr?.branch || hr?.teamLeaderBranch || '').trim().toLowerCase();
    if (!hb) return false;
    const tb = String(targetBranch).trim().toLowerCase();
    if (tb === 'bengaluru' || tb === 'bangalore') {
      return hb.includes('bangalore') || hb.includes('bengaluru');
    }
    return hb.includes(tb);
  };

  const doesAppMatchHrFilter = (app, hrCodeFilter) => {
    if (!hrCodeFilter || hrCodeFilter === 'all') return true;
    const ref = String(app?.referredBy || '').trim().toLowerCase();
    if (hrCodeFilter === 'direct') {
      return !ref || ref === 'direct';
    }
    return ref === String(hrCodeFilter).trim().toLowerCase();
  };

  // 1. Applications strictly scoped to selected branch / agent first (before bank & date filters)
  const branchOnlyApplications = useMemo(() => {
    if (appBranchFilter === 'all') return validApplications;
    if (appBranchFilter === 'agent') {
      return validApplications.filter(app => isAgentApplication(app, allAgents));
    }
    return validApplications.filter(app => isCandidateInBranch(app, appBranchFilter, hrs));
  }, [validApplications, appBranchFilter, hrs, allAgents]);

  // Branch + active Date scoped applications (powers dynamic Today/Yesterday counts on Bank, Branch & HR cards)
  const branchAndDateOnlyApplications = useMemo(
    () => branchOnlyApplications.filter(doesAppMatchDateFilter),
    [branchOnlyApplications, appDateFilter, appCustomStartDate, appCustomEndDate]
  );

  const bankCountsMap = useMemo(() => {
    const map = { all: branchAndDateOnlyApplications.length };
    ADMIN_FILTER_BANKS.forEach(b => {
      map[b.key] = branchAndDateOnlyApplications.filter(app => doesAppMatchBank(app, b.key)).length;
    });
    return map;
  }, [branchAndDateOnlyApplications]);

  const inlineBankCountsMap = useMemo(() => {
    let basePool = branchAndDateOnlyApplications;
    if (branchDrillMode === 'apps' && appHrFilter !== 'all') {
      basePool = branchAndDateOnlyApplications.filter(app => doesAppMatchHrFilter(app, appHrFilter));
    }
    const map = { all: basePool.length };
    ADMIN_FILTER_BANKS.forEach(b => {
      map[b.key] = basePool.filter(app => doesAppMatchBank(app, b.key)).length;
    });
    return map;
  }, [branchAndDateOnlyApplications, branchDrillMode, appHrFilter]);

  // Bank + Branch + active Date scoped applications (ensures Branch & HR counts respect selected Bank!)
  const bankScopedDateApplications = useMemo(() => {
    if (appBankFilter === 'all') return branchAndDateOnlyApplications;
    return branchAndDateOnlyApplications.filter(app => doesAppMatchBank(app, appBankFilter));
  }, [branchAndDateOnlyApplications, appBankFilter]);

  const branchDrillCountsMap = useMemo(() => {
    const map = {};
    availableBranches.forEach(b => {
      map[b.key] = bankScopedDateApplications.filter(app => isCandidateInBranch(app, b.key, hrs)).length;
    });
    map.agent = bankScopedDateApplications.filter(app => isAgentApplication(app, allAgents)).length;
    return map;
  }, [availableBranches, bankScopedDateApplications, hrs, allAgents]);

  const branchDrillHrsList = useMemo(() => {
    if (!appBranchFilter || appBranchFilter === 'all') return [];
    if (appBranchFilter === 'agent') {
      const list = (allAgents || []).map(ag => {
        const code = String(ag.referralCode || '').trim().toLowerCase();
        const count = bankScopedDateApplications.filter(app =>
          String(app.referredBy || '').trim().toLowerCase() === code
        ).length;
        return {
          id: ag.id || ag._id || ag.referralCode,
          name: ag.name || ag.referralCode || 'Agent',
          referralCode: ag.referralCode || '',
          photo: ag.photo || ag.profilePhoto || '',
          count
        };
      }).filter(item => item.count > 0);
      return list.sort((a, b) => (b.count - a.count) || String(a.name).localeCompare(String(b.name)));
    }
    const matchingHrs = (hrs || []).filter(h => doesHrMatchBranch(h, appBranchFilter));
    const list = matchingHrs.map(h => {
      const code = String(h.referralCode || '').trim().toLowerCase();
      const count = bankScopedDateApplications.filter(app =>
        String(app.referredBy || '').trim().toLowerCase() === code
      ).length;
      return {
        id: h.id || h._id || h.referralCode,
        name: h.name || h.referralCode || 'HR',
        referralCode: h.referralCode || '',
        photo: h.photo || h.profilePhoto || '',
        count
      };
    });
    const directCount = bankScopedDateApplications.filter(app => {
      const ref = String(app.referredBy || '').trim().toLowerCase();
      return !ref || ref === 'direct';
    }).length;
    if (directCount > 0) {
      list.push({
        id: 'direct',
        name: 'Direct (No HR)',
        referralCode: 'direct',
        photo: '',
        count: directCount
      });
    }
    return list.sort((a, b) => (b.count - a.count) || String(a.name).localeCompare(String(b.name)));
  }, [hrs, allAgents, appBranchFilter, bankScopedDateApplications]);

  const selectedBankInfo = useMemo(
    () => ADMIN_FILTER_BANKS.find(b => b.key === appBankFilter) || null,
    [appBankFilter]
  );

  // 1b. Applications strictly scoped to selected branch / agent + selected bank (+ selected HR in drill mode)
  const branchScopedApplications = useMemo(() => {
    let list = branchOnlyApplications;
    if (appBankFilter !== 'all') {
      list = list.filter(app => doesAppMatchBank(app, appBankFilter));
    }
    if (branchDrillMode === 'apps' && appHrFilter !== 'all') {
      list = list.filter(app => doesAppMatchHrFilter(app, appHrFilter));
    }
    return list;
  }, [branchOnlyApplications, appBankFilter, branchDrillMode, appHrFilter]);

  const isDirectoryGridOpen = bankPickerOpen || branchDrillMode === 'branches' || branchDrillMode === 'hrs';

  // 2. Date counts dynamically computed from the selected branch applications
  const todayAppCount = useMemo(() => branchScopedApplications.filter(a => isToday(a.appliedAt)).length, [branchScopedApplications]);
  const yesterdayAppCount = useMemo(() => branchScopedApplications.filter(a => isYesterday(a.appliedAt)).length, [branchScopedApplications]);
  const last7DaysAppCount = useMemo(() => branchScopedApplications.filter(a => isLast7Days(a.appliedAt)).length, [branchScopedApplications]);
  const thisMonthAppCount = useMemo(() => branchScopedApplications.filter(a => isThisMonth(a.appliedAt)).length, [branchScopedApplications]);
  const customAppCount = useMemo(() => branchScopedApplications.filter(a => isInCustomDateRange(a.appliedAt, appCustomStartDate, appCustomEndDate)).length, [branchScopedApplications, appCustomStartDate, appCustomEndDate]);

  const filteredApplications = branchScopedApplications.filter(app => {
    if (!doesAppMatchDateFilter(app)) return false;

    const matchesSingleStatus = (targetStatus) => {
      const tLow = String(targetStatus || '').toLowerCase();
      if (tLow === 'processing') {
        const procStatuses = ['applied', 'shortlisted', 'follow up', 'under review', 'hr screening', 'processing', 'pending'];
        const s = (app.status || '').toLowerCase();
        return procStatuses.includes(s) && !s.includes('interview') && !isApplicationDocumentSubmitted(app, interviews);
      }
      if (tLow === 'selected') {
        return isApplicationSelected(app);
      }
      if (tLow === 'closed') {
        return isApplicationClosed(app);
      }
      if (tLow === 'document submission' || tLow === 'document submitted') {
        return isApplicationDocumentSubmitted(app, interviews);
      }
      if (DOCUMENT_STAGE_STATUSES.some(st => st.toLowerCase() === tLow)) {
        return matchesDocumentStage(app.status, tLow);
      }
      return (app.status || '').toLowerCase() === tLow;
    };

    if (selectedStatusList.length > 0 && !selectedStatusList.some(matchesSingleStatus)) {
      return false;
    }

    if (!doesAppMatchHrFilter(app, appHrFilter)) return false;

    if (appSearchQuery.trim()) {
      const q = appSearchQuery.toLowerCase();
      const matchName = (app.candidateName || '').toLowerCase().includes(q);
      const matchEmail = (app.candidateEmail || '').toLowerCase().includes(q);
      const matchMobile = (app.candidateMobile || '').toLowerCase().includes(q);
      const matchAppNo = (app.applicationNumber || '').toLowerCase().includes(q);
      const matchJob = (app.jobTitle || '').toLowerCase().includes(q);
      const matchCompany = (app.companyName || '').toLowerCase().includes(q);
      const matchRef = (app.referredBy || '').toLowerCase().includes(q);

      if (!matchName && !matchEmail && !matchMobile && !matchAppNo && !matchJob && !matchCompany && !matchRef) {
        return false;
      }
    }

    return true;
  });

  const hrAllCandidates = useMemo(() => {
    if (!selectedHrForCandidates) return [];
    const refCode = String(selectedHrForCandidates.referralCode || '').trim().toLowerCase();
    const hrId = String(selectedHrForCandidates.id || selectedHrForCandidates._id || '').trim();
    const fromHr = Array.isArray(selectedHrForCandidates.agentCodes) ? selectedHrForCandidates.agentCodes.map(c => String(c).toLowerCase().trim()) : [];
    const fromAll = (allAgents || [])
      .filter(ag => hrId && String(ag.parentHrId || '').trim() === hrId && ag.referralCode)
      .map(ag => String(ag.referralCode).toLowerCase().trim());
    const matchCodes = new Set([refCode, ...fromHr, ...fromAll].filter(Boolean));
    return validApplications.filter(app => matchCodes.has(String(app.referredBy || '').trim().toLowerCase()));
  }, [selectedHrForCandidates, validApplications, allAgents]);

  const hrFilteredCandidates = useMemo(() => {
    if (!selectedHrForCandidates) return [];
    return hrAllCandidates.filter(app => {
      if (hrCandidateStatusFilter !== 'all') {
        const filterLower = hrCandidateStatusFilter.toLowerCase().trim();
        const s = String(app.status || '').toLowerCase().trim();

        if (filterLower === 'processing') {
          const isDoc = isApplicationDocumentSubmitted(app, interviews);
          const isFinalSel = isApplicationSelected(app);
          const isFinalClo = isApplicationClosed(app);
          const isFinalRej = ['rejected', 'not interested', 'cancelled'].includes(s) || s.includes('reject');
          if (isDoc || isFinalSel || isFinalClo || isFinalRej) return false;
        } else if (filterLower === 'document submission' || filterLower === 'document submitted' || filterLower === 'document') {
          if (!isApplicationDocumentSubmitted(app, interviews)) return false;
        } else if (DOCUMENT_STAGE_STATUSES.some(st => st.toLowerCase() === filterLower)) {
          if (!matchesDocumentStage(app.status, filterLower)) return false;
        } else if (filterLower === 'selected_closed' || filterLower === 'selected & closed') {
          if (!isApplicationSelected(app) && !isApplicationClosed(app)) return false;
        } else if (filterLower === 'selected') {
          if (!isApplicationSelected(app)) return false;
        } else if (filterLower === 'closed') {
          if (!isApplicationClosed(app)) return false;
        } else if (filterLower === 'rejected') {
          const isRej = ['rejected', 'not interested', 'cancelled'].includes(s) || s.includes('reject');
          if (!isRej) return false;
        } else if (filterLower === 'l1 selected') {
          if (s !== 'l1 selected' && !s.includes('l1 select')) return false;
        } else if (filterLower === 'l2 selected') {
          if (s !== 'l2 selected' && !s.includes('l2 select')) return false;
        } else {
          if (s !== filterLower) return false;
        }
      }

      if (hrCandidateSearch.trim()) {
        const q = hrCandidateSearch.toLowerCase();
        const matchName = String(app.candidateName || '').toLowerCase().includes(q);
        const matchEmail = String(app.candidateEmail || '').toLowerCase().includes(q);
        const matchMobile = String(app.candidateMobile || '').toLowerCase().includes(q);
        const matchAppNo = String(app.applicationNumber || '').toLowerCase().includes(q);
        const matchJob = String(app.jobTitle || '').toLowerCase().includes(q);
        const matchCompany = String(app.companyName || '').toLowerCase().includes(q);

        if (!matchName && !matchEmail && !matchMobile && !matchAppNo && !matchJob && !matchCompany) {
          return false;
        }
      }

      return true;
    });
  }, [selectedHrForCandidates, hrAllCandidates, hrCandidateSearch, hrCandidateStatusFilter, interviews]);

  const hrCandidateStats = useMemo(() => {
    if (!selectedHrForCandidates) return { total: 0, closed: 0, selected: 0, documentSubmitted: 0, processing: 0, rejected: 0, incentives: 0, upcomingAmount: 0 };
    const total = hrAllCandidates.length;

    const isDoc = (app) => isApplicationDocumentSubmitted(app, interviews);

    // Strictly final selected (excludes L1, L2, Dropped)
    const isSel = (app) => isApplicationSelected(app);

    // Strictly closed / joined (excludes Selected, L1, L2, Dropped)
    const isClo = (app) => isApplicationClosed(app);

    const isRej = (app) => {
      const s = String(app.status || '').toLowerCase().trim();
      return ['rejected', 'not interested', 'cancelled'].includes(s) || s.includes('reject');
    };

    const documentSubmitted = hrAllCandidates.filter(a => isDoc(a) && !isSel(a) && !isClo(a) && !isRej(a)).length;
    const selected = hrAllCandidates.filter(a => isSel(a)).length;
    const closed = hrAllCandidates.filter(a => isClo(a)).length;
    const rejected = hrAllCandidates.filter(a => isRej(a)).length;
    const processing = hrAllCandidates.filter(a => !isDoc(a) && !isSel(a) && !isClo(a) && !isRej(a)).length;

    const incentives = selectedHrForCandidates.incentives || 0;

    const hrUpcoming = upcomingIncentivesData.find(u => 
      u.hr?.id === selectedHrForCandidates.id || 
      String(u.hr?.referralCode || '').trim().toLowerCase() === String(selectedHrForCandidates.referralCode || '').trim().toLowerCase()
    );
    const upcomingAmount = hrUpcoming ? hrUpcoming.upcomingAmount : 0;

    return { total, closed, selected, documentSubmitted, processing, rejected, incentives, upcomingAmount };
  }, [selectedHrForCandidates, hrAllCandidates, upcomingIncentivesData, interviews]);

  // Banking applications for Admin Dashboard (strictly excludes Payment Pending)
  const adminBankingApplications = useMemo(() => {
    return (validApplications || []).filter(app => {
      const s = String(app.status || '').toLowerCase().trim();
      if (!s || s.includes('payment pending') || s === 'unpaid' || s.includes('pending payment')) {
        return false;
      }
      const catId = String(app.categoryId || '').toLowerCase();
      const compName = String(app.companyName || '').toLowerCase();
      const jobTitle = String(app.jobTitle || '').toLowerCase();

      const isBankCategory = catId === 'cat_banking';
      const isBankCompany = /bank|banking|nbfc|kotak|axis|idfc|hdfc|icici|bandhan|yes bank|mahindra finance|aditya birla|tata aig/i.test(compName);
      const isBankJob = /bank|banking|relationship officer|relationship executive|branch manager|branch|casa|banca/i.test(jobTitle);

      return isBankCategory || isBankCompany || isBankJob;
    }).sort((a, b) => {
      const dateA = new Date(a.appliedAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.appliedAt || b.createdAt || 0).getTime();
      return dateB - dateA;
    });
  }, [validApplications]);

  // Group applications by Bank / Company for Admin Dashboard
  // Group applications by Bank / Company for Admin Dashboard (matches ClientDashboard)
  const adminBankGroups = useMemo(() => {
    const map = {};

    adminBankingApplications.forEach(app => {
      const bName = getNormalizedBankName(app.companyName);
      if (!map[bName]) {
        map[bName] = {
          bankName: bName,
          logo: getBankLogo(bName),
          totalCount: 0,
          processing: 0,
          interview: 0,
          document: 0,
          selected: 0,
          closed: 0,
          rejected: 0,
          applications: []
        };
      }

      map[bName].totalCount++;
      map[bName].applications.push(app);

      const cat = getBankAppCategoryStatus(app, interviews);
      if (cat === 'selected') map[bName].selected++;
      else if (cat === 'closed') map[bName].closed++;
      else if (cat === 'rejected') map[bName].rejected++;
      else if (cat === 'interview') map[bName].interview++;
      else if (cat === 'document') map[bName].document++;
      else map[bName].processing++;
    });

    // Also include known active banking companies
    (companies || []).filter(c => c.categoryId === 'cat_banking').forEach(c => {
      const bName = getNormalizedBankName(c.name);
      if (!map[bName]) {
        map[bName] = {
          bankName: bName,
          logo: getBankLogo(bName),
          totalCount: 0,
          processing: 0,
          interview: 0,
          document: 0,
          selected: 0,
          closed: 0,
          rejected: 0,
          applications: []
        };
      }
    });

    return Object.values(map).sort((a, b) => b.totalCount - a.totalCount || a.bankName.localeCompare(b.bankName));
  }, [adminBankingApplications, companies, interviews]);

  // Selected Bank Object & its Candidates for Admin Dashboard
  const selectedAdminBankObj = useMemo(() => {
    if (!selectedBankForDashboard) return null;
    return adminBankGroups.find(b => b.bankName.toLowerCase() === selectedBankForDashboard.toLowerCase()) || {
      bankName: selectedBankForDashboard,
      logo: getBankLogo(selectedBankForDashboard),
      totalCount: 0,
      processing: 0,
      interview: 0,
      document: 0,
      selected: 0,
      closed: 0,
      rejected: 0,
      applications: []
    };
  }, [adminBankGroups, selectedBankForDashboard]);

  // Filter candidates for the selected bank
  const filteredDashboardBankCandidates = useMemo(() => {
    if (!selectedBankForDashboard) return [];

    let list = adminBankingApplications.filter(app => {
      const appBank = getNormalizedBankName(app.companyName);
      return appBank.toLowerCase() === selectedBankForDashboard.toLowerCase();
    });

    if (dashboardBankStatusFilter !== 'all') {
      list = list.filter(app => getBankAppCategoryStatus(app, interviews) === dashboardBankStatusFilter);
    }

    if (dashboardBankDateFilter === 'today') {
      list = list.filter(app => isToday(app.appliedAt));
    } else if (dashboardBankDateFilter === 'yesterday') {
      list = list.filter(app => isYesterday(app.appliedAt));
    } else if (dashboardBankDateFilter === 'last7days') {
      list = list.filter(app => isLast7Days(app.appliedAt));
    } else if (dashboardBankDateFilter === 'thismonth') {
      list = list.filter(app => isThisMonth(app.appliedAt));
    } else if (dashboardBankDateFilter === 'custom' && (dashboardBankCustomStartDate || dashboardBankCustomEndDate)) {
      list = list.filter(app => isInCustomDateRange(app.appliedAt, dashboardBankCustomStartDate, dashboardBankCustomEndDate));
    }

    if (dashboardBankHrFilter === 'direct') {
      list = list.filter(app => !app.referredBy || String(app.referredBy).toLowerCase() === 'direct');
    } else if (dashboardBankHrFilter !== 'all') {
      list = list.filter(app => String(app.referredBy || '').toLowerCase() === dashboardBankHrFilter.toLowerCase());
    }

    // Filter by specific job role if selected
    if (selectedBankJobRole && selectedBankJobRole !== 'all') {
      const targetRole = selectedBankJobRole.trim().toLowerCase();
      list = list.filter(app => {
        const appJob = String(app.jobTitle || app.title || '').trim().toLowerCase();
        return appJob === targetRole;
      });
    }

    if (dashboardBankSearch.trim()) {
      const q = dashboardBankSearch.trim().toLowerCase();
      list = list.filter(app => {
        const name = String(app.candidateName || '').toLowerCase();
        const mobile = String(app.candidateMobile || '').toLowerCase();
        const email = String(app.candidateEmail || '').toLowerCase();
        const job = String(app.jobTitle || '').toLowerCase();
        const appNum = String(app.applicationNumber || '').toLowerCase();
        const ref = String(app.referredBy || '').toLowerCase();
        return name.includes(q) || mobile.includes(q) || email.includes(q) || job.includes(q) || appNum.includes(q) || ref.includes(q);
      });
    }

    return list;
  }, [adminBankingApplications, selectedBankForDashboard, selectedBankJobRole, dashboardBankStatusFilter, dashboardBankDateFilter, dashboardBankCustomStartDate, dashboardBankCustomEndDate, dashboardBankHrFilter, dashboardBankSearch, interviews]);

  // Group active job roles under the selected bank
  const selectedBankJobGroups = useMemo(() => {
    if (!selectedBankForDashboard) return [];

    const bankApps = adminBankingApplications.filter(app => {
      const appBank = getNormalizedBankName(app.companyName);
      return appBank.toLowerCase() === selectedBankForDashboard.toLowerCase();
    });

    const jobMap = {};

    // 1. Pre-seed with registered jobs for this bank
    (jobs || []).forEach(j => {
      const bName = getNormalizedBankName(j.companyName || '');
      if (bName.toLowerCase() === selectedBankForDashboard.toLowerCase()) {
        const title = String(j.title || '').trim();
        if (title && !jobMap[title.toLowerCase()]) {
          jobMap[title.toLowerCase()] = {
            jobTitle: title,
            jobId: j.id || j._id,
            totalCount: 0,
            processing: 0,
            interview: 0,
            document: 0,
            selected: 0,
            closed: 0,
            rejected: 0,
            applications: []
          };
        }
      }
    });

    // 2. Tally candidate applications under this bank
    bankApps.forEach(app => {
      const rawTitle = String(app.jobTitle || app.title || 'Banking Executive').trim();
      const key = rawTitle.toLowerCase();
      if (!jobMap[key]) {
        jobMap[key] = {
          jobTitle: rawTitle,
          jobId: app.jobId || null,
          totalCount: 0,
          processing: 0,
          interview: 0,
          document: 0,
          selected: 0,
          closed: 0,
          rejected: 0,
          applications: []
        };
      }

      jobMap[key].totalCount++;
      jobMap[key].applications.push(app);

      const cat = getBankAppCategoryStatus(app, interviews);
      if (cat === 'selected') jobMap[key].selected++;
      else if (cat === 'closed') jobMap[key].closed++;
      else if (cat === 'rejected') jobMap[key].rejected++;
      else if (cat === 'interview') jobMap[key].interview++;
      else if (cat === 'document') jobMap[key].document++;
      else jobMap[key].processing++;
    });

    return Object.values(jobMap).sort((a, b) => b.totalCount - a.totalCount);
  }, [adminBankingApplications, jobs, selectedBankForDashboard, interviews]);

  // Selected Job Role detail object
  const activeBankJobObj = useMemo(() => {
    if (!selectedBankJobRole) return null;
    if (selectedBankJobRole === 'all') {
      return {
        jobTitle: 'All Roles Combined',
        totalCount: selectedAdminBankObj?.totalCount || 0,
        processing: selectedAdminBankObj?.processing || 0,
        interview: selectedAdminBankObj?.interview || 0,
        selected: selectedAdminBankObj?.selected || 0,
        closed: selectedAdminBankObj?.closed || 0,
        rejected: selectedAdminBankObj?.rejected || 0
      };
    }
    return selectedBankJobGroups.find(j => j.jobTitle.trim().toLowerCase() === selectedBankJobRole.trim().toLowerCase()) || {
      jobTitle: selectedBankJobRole,
      totalCount: filteredDashboardBankCandidates.length,
      processing: 0,
      interview: 0,
      selected: 0,
      closed: 0,
      rejected: 0
    };
  }, [selectedBankJobRole, selectedBankJobGroups, selectedAdminBankObj, filteredDashboardBankCandidates.length]);

  const handleDeleteJob = async (id) => {
    if (!window.confirm('Are you sure you want to delete this job opening?')) return;
    try {
      await fetch(`${API_URL}/api/jobs/${id}`, { method: 'DELETE' });
      fetchAllData();
    } catch (err) {
      console.error('Error deleting job:', err);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await fetch(`${API_URL}/api/categories/${id}`, { method: 'DELETE' });
      fetchAllData();
    } catch (err) {
      console.error('Error deleting category:', err);
    }
  };

  const handleDeleteCompany = async (id) => {
    if (!window.confirm('Delete this company?')) return;
    try {
      await fetch(`${API_URL}/api/companies/${id}`, { method: 'DELETE' });
      fetchAllData();
    } catch (err) {
      console.error('Error deleting company:', err);
    }
  };

  const handleQuickUpdateCompanyOrder = async (companyId, newOrder) => {
    const parsedOrder = parseInt(newOrder, 10);
    if (isNaN(parsedOrder) || parsedOrder < 1) return;
    try {
      setCompanies(prev =>
        [...prev]
          .map(c => (c.id === companyId ? { ...c, displayOrder: parsedOrder } : c))
          .sort((a, b) => (Number(a.displayOrder ?? 99) - Number(b.displayOrder ?? 99)) || (a.name || '').localeCompare(b.name || ''))
      );
      const res = await fetch(`${API_URL}/api/companies/${companyId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayOrder: parsedOrder })
      });
      if (res.ok) {
        const compRes = await fetch(`${API_URL}/api/companies`);
        const compData = await compRes.json();
        if (Array.isArray(compData)) {
          setCompanies(compData);
        }
      }
    } catch (err) {
      console.error('Failed to update company order:', err);
    }
  };

  const exportToCSV = () => {
    if (!filteredApplications || !filteredApplications.length) return;
    const headers = ['App ID', 'Name', 'Mobile', 'Email', 'City', 'Experience', 'Job Title', 'Company', 'HR Reference', 'Status', 'Applied At'];
    const rows = filteredApplications.map(app => {
      let hrRef = 'Direct';
      if (app.referredBy) {
        const hr = hrs.find(h => h.referralCode === app.referredBy);
        const refAg = (allAgents || []).find(a => a.referralCode === app.referredBy);
        hrRef = hr ? `${hr.name} (${hr.referralCode})` : (refAg ? `${refAg.name} (${refAg.referralCode})` : (app.partnerName ? `${app.partnerName} (${app.referredBy})` : `Agent (${app.referredBy})`));
      }
      return [
        app.applicationNumber,
        app.candidateName,
        app.candidateMobile || 'N/A',
        app.candidateEmail || 'N/A',
        app.candidateLocation || 'N/A',
        app.candidateExperience || 'N/A',
        app.jobTitle,
        app.companyName,
        hrRef,
        app.status,
        app.appliedAt ? `${new Date(app.appliedAt).toLocaleDateString('en-IN')} ${new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}` : 'N/A'
      ];
    });

    const csvContent = [headers, ...rows].map(e => e.map(item => `"${String(item).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    let dateSuffix = new Date().toISOString().split('T')[0];
    if (appDateFilter === 'custom' && (appCustomStartDate || appCustomEndDate)) {
      dateSuffix = `${appCustomStartDate || 'start'}_to_${appCustomEndDate || 'end'}`;
    } else if (appDateFilter !== 'all') {
      dateSuffix = `${appDateFilter}_${dateSuffix}`;
    }
    link.download = `Admin_Candidates_Export_${dateSuffix}.csv`;
    link.click();
  };

  const [groupedSheetModalFormat, setGroupedSheetModalFormat] = useState(null); // null | 'excel' | 'pdf'
  const [groupedBranchTagFilter, setGroupedBranchTagFilter] = useState('all'); // 'all' | 'Manipal' | 'Cracket'

  const getGroupedSheetMeta = (tagFilter = 'all') => {
    let dateSuffix = new Date().toISOString().split('T')[0];
    if (appDateFilter === 'custom' && (appCustomStartDate || appCustomEndDate)) {
      dateSuffix = `${appCustomStartDate || 'start'}_to_${appCustomEndDate || 'end'}`;
    } else if (appDateFilter !== 'all') {
      dateSuffix = `${appDateFilter}_${dateSuffix}`;
    }
    return { hrs, allAgents, jobs, availableBranches, dateSuffix, tagFilter };
  };

  const runGroupedSheetExport = (format, tagFilter = 'all', { branchFilter = '', separateBranches = false } = {}) => {
    const triggerDownload = (metaObj) => {
      if (format === 'excel') {
        exportGroupedApplicationsExcel(filteredApplications, metaObj);
      } else {
        exportGroupedApplicationsPdf(filteredApplications, metaObj);
      }
    };

    if (separateBranches) {
      const branches = getGroupedSheetBranches(filteredApplications, {
        ...getGroupedSheetMeta(tagFilter),
        tagFilter,
      });
      if (!branches.length) {
        alert('No branch applications found for the selected option.');
        return;
      }
      branches.forEach((b, idx) => {
        const metaObj = {
          ...getGroupedSheetMeta(tagFilter),
          keepBranchGrouping: true,
          includeHrName: true,
          branchFilter: b.branchLabel,
        };
        if (idx === 0) {
          triggerDownload(metaObj);
        } else {
          setTimeout(() => triggerDownload(metaObj), idx * 500);
        }
      });
      setGroupedSheetModalFormat(null);
      return;
    }

    if (branchFilter) {
      const metaObj = {
        ...getGroupedSheetMeta(tagFilter),
        keepBranchGrouping: true,
        includeHrName: true,
        branchFilter,
      };
      const sections = buildGroupedSheetSections(filteredApplications, metaObj);
      if (!sections.length) {
        alert(`No applications found for ${branchFilter}.`);
        return;
      }
      triggerDownload(metaObj);
      setGroupedSheetModalFormat(null);
      return;
    }

    if (tagFilter === 'all') {
      const candidates = [
        { tag: 'Manipal', keepBranchGrouping: true, includeHrName: true },
        { tag: 'Cracket', keepBranchGrouping: true, includeHrName: true },
        { tag: 'other', keepBranchGrouping: true, includeHrName: true },
      ].filter(c => buildGroupedSheetSections(filteredApplications, {
        ...getGroupedSheetMeta(c.tag),
        keepBranchGrouping: c.keepBranchGrouping,
        includeHrName: c.includeHrName,
      }).length > 0);

      if (!candidates.length) {
        alert('No applications found for the current filter.');
        return;
      }

      candidates.forEach((c, idx) => {
        const metaObj = {
          ...getGroupedSheetMeta(c.tag),
          keepBranchGrouping: c.keepBranchGrouping,
          includeHrName: c.includeHrName,
        };
        if (idx === 0) {
          triggerDownload(metaObj);
        } else {
          // Slight stagger prevents browser multi-download blocking
          setTimeout(() => triggerDownload(metaObj), idx * 400);
        }
      });
      setGroupedSheetModalFormat(null);
      return;
    }

    const meta = getGroupedSheetMeta(tagFilter);
    const sections = buildGroupedSheetSections(filteredApplications, meta);
    if (!sections.length) {
      alert(`No ${tagFilter} applications found for the current filter.`);
      return;
    }
    triggerDownload(meta);
    setGroupedSheetModalFormat(null);
  };

  const handleExportGroupedExcel = () => {
    if (!filteredApplications || !filteredApplications.length) {
      alert('No applications to export for current filter.');
      return;
    }
    setGroupedSheetModalFormat('excel');
  };

  const handleExportGroupedPdf = () => {
    if (!filteredApplications || !filteredApplications.length) {
      alert('No applications to export for current filter.');
      return;
    }
    setGroupedSheetModalFormat('pdf');
  };

  const exportPaymentsToCSV = () => {
    const list = applications.filter(app => 
      !isEnquiryRecord(app) &&
      getAppPaymentAmount(app) > 0 && 
      (paymentSubTab === 'pending' ? app.status === 'Payment Pending' : app.status !== 'Payment Pending')
    );

    if (!list.length) {
      alert(`No ${paymentSubTab === 'pending' ? 'pending' : 'completed'} payment transactions to export.`);
      return;
    }

    const headers = [
      'S.No',
      'Date',
      'Time',
      'Candidate Name',
      'Mobile',
      'Email',
      'Job Applied',
      'Company',
      'Referral Type',
      'Partner / HR Name',
      'Managing HR',
      'Referral Code',
      'Amount (INR)',
      'Payment ID',
      'Status',
      'Application No'
    ];

    const rows = list.map((app, index) => {
      const refCode = String(app.referredBy || '').trim().toLowerCase();
      const agentObj = (allAgents || []).find(a => String(a.referralCode || '').trim().toLowerCase() === refCode);
      const hrObj = hrs.find(h => String(h.referralCode || '').trim().toLowerCase() === refCode);
      const isAgent = Boolean(agentObj || app.isPartnerReferral || app.partnerName || refCode.startsWith('ag-'));
      const parentHr = agentObj ? (hrs.find(h => String(h.id || h._id) === String(agentObj.parentHrId)) || hrs.find(h => Array.isArray(h.agentCodes) && h.agentCodes.map(c => String(c).toLowerCase()).includes(refCode))) : null;
      const managingHr = parentHr ? parentHr.name : (app.referringHrName && app.referringHrName !== app.referredBy && app.referringHrName !== 'Direct' ? app.referringHrName : '');
      const refName = isAgent ? (agentObj?.name || app.partnerName || 'Agent') : (hrObj?.name || app.referringHrName || 'HR');

      const dateStr = app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-GB') : '-';
      const timeStr = app.appliedAt ? new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-';

      return [
        index + 1,
        dateStr,
        timeStr,
        app.candidateName || 'N/A',
        app.candidateMobile || 'N/A',
        app.candidateEmail || 'N/A',
        app.jobTitle || 'N/A',
        app.companyName || 'N/A',
        app.referredBy ? (isAgent ? 'Partner' : 'HR') : 'Direct',
        app.referredBy ? refName : 'Direct',
        managingHr || '-',
        app.referredBy || '-',
        getAppPaymentAmount(app),
        app.paymentId || 'N/A',
        app.status === 'Payment Pending' ? 'Pending' : 'Success',
        app.applicationNumber || app.id || ''
      ];
    });

    const csvContent = '\uFEFF' + [headers, ...rows].map(e => e.map(item => `"${String(item).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const dateSuffix = new Date().toISOString().split('T')[0];
    link.download = `Payment_Transactions_${paymentSubTab}_${dateSuffix}.csv`;
    link.click();
  };

  const handleExportDashboardBankCSV = () => {
    if (!filteredDashboardBankCandidates || !filteredDashboardBankCandidates.length) {
      alert(`No candidates available to export for ${selectedBankForDashboard || 'selected bank'}.`);
      return;
    }
    const headers = ['App ID', 'Name', 'Mobile', 'Email', 'City', 'Experience', 'Job Title', 'Company', 'HR Reference', 'Fee', 'Incentive', 'Status', 'Applied At'];
    const rows = filteredDashboardBankCandidates.map(app => {
      let hrRef = 'Direct';
      if (app.referredBy) {
        const hr = hrs.find(h => h.referralCode === app.referredBy);
        const refAg = (allAgents || []).find(a => a.referralCode === app.referredBy);
        hrRef = hr ? `${hr.name} (${hr.referralCode})` : (refAg ? `${refAg.name} (${refAg.referralCode})` : (app.partnerName ? `${app.partnerName} (${app.referredBy})` : `Agent (${app.referredBy})`));
      }
      return [
        app.applicationNumber,
        app.candidateName,
        app.candidateMobile || 'N/A',
        app.candidateEmail || 'N/A',
        app.candidateLocation || 'N/A',
        app.candidateExperience || 'N/A',
        app.jobTitle,
        app.companyName,
        hrRef,
        getAppPaymentAmount(app),
        app.incentiveAmount || 0,
        app.status,
        app.appliedAt ? `${new Date(app.appliedAt).toLocaleDateString('en-IN')} ${new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}` : 'N/A'
      ];
    });

    const csvContent = [headers, ...rows].map(e => e.map(item => `"${String(item).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const bankSafe = (selectedBankForDashboard || 'Bank').replace(/\s+/g, '_');
    link.download = `${bankSafe}_Admin_Candidates_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const renderDashboardBankDetailView = () => {
    const bankStyleGradient = getBankBrandGradient(selectedBankForDashboard);
    const bankShadowClr = getBankShadowColor(selectedBankForDashboard);

    return (
      <div style={{ animation: 'fadeIn 0.2s ease-in-out', marginBottom: '2rem' }}>
        {/* Top Navigation & Scope Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {selectedBankJobRole ? (
              <>
                <button
                  onClick={() => {
                    setSelectedBankJobRole(null);
                    setDashboardBankStatusFilter('all');
                    setDashboardBankSearch('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 18px',
                    background: '#0f172a',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'none'; }}
                >
                  <ArrowLeft size={18} /> Back to ${selectedBankForDashboard} Job Roles
                </button>
                <button
                  onClick={() => {
                    setSelectedBankForDashboard(null);
                    setSelectedBankJobRole(null);
                    setDashboardBankStatusFilter('all');
                    setDashboardBankSearch('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '10px 14px',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    color: '#475569',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  All Banks
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setSelectedBankForDashboard(null);
                  setSelectedBankJobRole(null);
                  setDashboardBankStatusFilter('all');
                  setDashboardBankSearch('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 18px',
                  background: '#0f172a',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; }}
              >
                <ArrowLeft size={18} /> Back to Overview
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={handleExportDashboardBankCSV}
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                border: 'none',
                color: '#ffffff',
                padding: '10px 18px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
              }}
            >
              <Download size={16} /> Export CSV
            </button>
            <span style={{
              fontSize: '0.88rem',
              fontWeight: 800,
              color: '#0f172a',
              background: '#f1f5f9',
              padding: '6px 14px',
              borderRadius: '20px',
              border: '1px solid #e2e8f0',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <span>🏛️ {selectedBankForDashboard}</span>
              {selectedBankJobRole && (
                <>
                  <span style={{ color: '#94a3b8' }}>›</span>
                  <span style={{ color: '#2563eb' }}>💼 {activeBankJobObj?.jobTitle || selectedBankJobRole}</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* STAGE 1: If no job role selected, show Bank Banner + Job Role KPI Cards */}
        {!selectedBankJobRole ? (
          <div>
            {/* Bank Hero Banner */}
            {selectedAdminBankObj && (
              <div style={{
                background: bankStyleGradient,
                borderRadius: '18px',
                padding: '1.5rem 1.75rem',
                marginBottom: '1.75rem',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                boxShadow: `0 12px 32px ${bankShadowClr}`,
                position: 'relative',
                overflow: 'hidden',
                border: '1.5px solid rgba(255, 255, 255, 0.2)'
              }}>
                {/* Decorative Radial Lights */}
                <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', bottom: '-30px', left: '40px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', zIndex: 1 }}>
                  <img
                    src={selectedAdminBankObj.logo}
                    alt={selectedAdminBankObj.bankName}
                    onError={(e) => { e.currentTarget.src = '/logo.png'; }}
                    style={{
                      width: '58px',
                      height: '58px',
                      borderRadius: '14px',
                      objectFit: 'contain',
                      background: '#ffffff',
                      padding: '6px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                    }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <h2 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800, color: '#ffffff' }}>
                        {selectedAdminBankObj.bankName}
                      </h2>
                      <span style={{
                        background: 'rgba(255, 255, 255, 0.22)',
                        color: '#ffffff',
                        border: '1px solid rgba(255, 255, 255, 0.35)',
                        backdropFilter: 'blur(4px)',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.82rem',
                        fontWeight: 800
                      }}>
                        {selectedAdminBankObj.totalCount} Total Candidates
                      </span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.9)', marginTop: '2px' }}>
                      Banking Partner • Select a job role below to view applicant cards
                    </div>
                  </div>
                </div>

                {/* Status Pills on Banner */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', zIndex: 1 }}>
                  <span style={{ background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', color: '#ffffff', padding: '6px 12px', borderRadius: '10px', fontSize: '0.78rem', fontWeight: 700 }}>
                    All: {selectedAdminBankObj.totalCount}
                  </span>
                  <span style={{ background: 'rgba(254, 240, 138, 0.2)', border: '1px solid rgba(254, 240, 138, 0.4)', color: '#fef08a', padding: '6px 12px', borderRadius: '10px', fontSize: '0.78rem', fontWeight: 700 }}>
                    ⏳ Processing: {selectedAdminBankObj.processing}
                  </span>
                  <span style={{ background: 'rgba(233, 213, 255, 0.2)', border: '1px solid rgba(233, 213, 255, 0.4)', color: '#e9d5ff', padding: '6px 12px', borderRadius: '10px', fontSize: '0.78rem', fontWeight: 700 }}>
                    📅 Interview: {selectedAdminBankObj.interview}
                  </span>
                  <span style={{ background: 'rgba(187, 247, 208, 0.25)', border: '1px solid rgba(187, 247, 208, 0.4)', color: '#bbf7d0', padding: '6px 12px', borderRadius: '10px', fontSize: '0.78rem', fontWeight: 800 }}>
                    ✓ Selected: {selectedAdminBankObj.selected}
                  </span>
                  <span style={{ background: 'rgba(134, 239, 172, 0.25)', border: '1px solid rgba(134, 239, 172, 0.4)', color: '#86efac', padding: '6px 12px', borderRadius: '10px', fontSize: '0.78rem', fontWeight: 800 }}>
                    🔒 Closed: {selectedAdminBankObj.closed || 0}
                  </span>
                  {selectedAdminBankObj.rejected > 0 && (
                    <span style={{ background: 'rgba(254, 202, 202, 0.2)', border: '1px solid rgba(254, 202, 202, 0.4)', color: '#fecaca', padding: '6px 12px', borderRadius: '10px', fontSize: '0.78rem', fontWeight: 700 }}>
                      ✕ Rejected: {selectedAdminBankObj.rejected}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Section Header: Select a Job Role */}
            <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>💼</span> Select a Job Role to View Candidates <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>({selectedBankJobGroups.length} Active Roles)</span>
                </h3>
                <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
                  Click on any job role card below to view applicant cards with full admin controls, interviews, and status updates.
                </p>
              </div>

              {selectedAdminBankObj?.totalCount > 0 && (
                <button
                  onClick={() => {
                    setSelectedBankJobRole('all');
                    setDashboardBankStatusFilter('all');
                    setDashboardBankSearch('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  style={{
                    background: '#f8fafc',
                    border: '1.5px solid #cbd5e1',
                    color: '#1e293b',
                    padding: '8px 16px',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#e2e8f0'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#f8fafc'; }}
                >
                  📋 View All {selectedAdminBankObj.totalCount} Candidates Combined
                </button>
              )}
            </div>

            {/* Job Role KPI Cards Grid */}
            {selectedBankJobGroups.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '3rem 1rem',
                background: '#ffffff',
                borderRadius: '16px',
                border: '1.5px dashed #cbd5e1',
                color: '#64748b'
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>💼</div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#1e293b' }}>No Job Roles Found</div>
                <div style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                  No active job positions or candidate applications found for {selectedBankForDashboard}.
                </div>
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '16px'
              }}>
                {selectedBankJobGroups.map((job) => (
                  <div
                    key={job.jobTitle}
                    onClick={() => {
                      setSelectedBankJobRole(job.jobTitle);
                      setDashboardBankStatusFilter('all');
                      setDashboardBankSearch('');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      background: bankStyleGradient,
                      borderRadius: '20px',
                      border: '1.5px solid rgba(255, 255, 255, 0.22)',
                      boxShadow: `0 10px 24px ${bankShadowClr}, inset 0 1px 0 rgba(255,255,255,0.2)`,
                      padding: '1.4rem',
                      cursor: 'pointer',
                      position: 'relative',
                      overflow: 'hidden',
                      color: '#ffffff',
                      transition: 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-4px) scale(1.015)';
                      e.currentTarget.style.boxShadow = `0 16px 36px ${bankShadowClr}, inset 0 1px 0 rgba(255,255,255,0.28)`;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.boxShadow = `0 10px 24px ${bankShadowClr}, inset 0 1px 0 rgba(255,255,255,0.2)`;
                    }}
                  >
                    {/* Decorative Radial Lights */}
                    <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />
                    <div style={{ position: 'absolute', bottom: '-20px', left: '20px', width: '90px', height: '90px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

                    {/* Top Row: Job Icon + Job Title + Applied Badge */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', marginBottom: '14px', position: 'relative', zIndex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.3rem',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
                          flexShrink: 0
                        }}>
                          💼
                        </div>
                        <div>
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.3 }}>
                            {job.jobTitle}
                          </h4>
                          <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.85)' }}>
                            {selectedBankForDashboard} • Banking Role
                          </span>
                        </div>
                      </div>
                      <span style={{
                        background: 'rgba(255, 255, 255, 0.25)',
                        color: '#ffffff',
                        border: '1px solid rgba(255, 255, 255, 0.4)',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        whiteSpace: 'nowrap'
                      }}>
                        {job.totalCount} Applied
                      </span>
                    </div>

                    {/* Status Breakdown Badges */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px', position: 'relative', zIndex: 1 }}>
                      <span style={{ background: 'rgba(254, 240, 138, 0.25)', color: '#fef08a', border: '1px solid rgba(254, 240, 138, 0.45)', padding: '3px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700 }}>
                        ⏳ Processing: {job.processing}
                      </span>
                      <span style={{ background: 'rgba(233, 213, 255, 0.25)', color: '#e9d5ff', border: '1px solid rgba(233, 213, 255, 0.45)', padding: '3px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700 }}>
                        📅 Interview: {job.interview}
                      </span>
                      <span style={{ background: 'rgba(187, 247, 208, 0.25)', color: '#bbf7d0', border: '1px solid rgba(187, 247, 208, 0.45)', padding: '3px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800 }}>
                        ✓ Selected: {job.selected}
                      </span>
                      <span style={{ background: 'rgba(134, 239, 172, 0.25)', color: '#86efac', border: '1px solid rgba(134, 239, 172, 0.45)', padding: '3px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800 }}>
                        🔒 Closed: {job.closed || 0}
                      </span>
                      {job.rejected > 0 && (
                        <span style={{ background: 'rgba(254, 202, 202, 0.25)', color: '#fecaca', border: '1px solid rgba(254, 202, 202, 0.45)', padding: '3px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700 }}>
                          ✕ Rejected: {job.rejected}
                        </span>
                      )}
                    </div>

                    {/* Bottom Action Row */}
                    <div style={{
                      borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                      paddingTop: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      color: '#ffffff',
                      position: 'relative',
                      zIndex: 1
                    }}>
                      <span>View Candidates & Status</span>
                      <span style={{
                        background: 'rgba(255, 255, 255, 0.25)',
                        borderRadius: '50%',
                        width: '26px',
                        height: '26px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.85rem'
                      }}>
                        ›
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* STAGE 2: If a job role is selected, show Active Job Banner + Candidate Cards Grid */
          <div>
            {/* Active Job Hero Banner */}
            <div style={{
              background: bankStyleGradient,
              borderRadius: '18px',
              padding: '1.5rem 1.75rem',
              marginBottom: '1.5rem',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              boxShadow: `0 12px 32px ${bankShadowClr}`,
              position: 'relative',
              overflow: 'hidden',
              border: '1.5px solid rgba(255, 255, 255, 0.2)'
            }}>
              {/* Decorative Radial Lights */}
              <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', bottom: '-30px', left: '40px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', zIndex: 1 }}>
                <img
                  src={selectedAdminBankObj?.logo || getBankLogo(selectedBankForDashboard)}
                  alt={selectedBankForDashboard}
                  onError={(e) => { e.currentTarget.src = '/logo.png'; }}
                  style={{
                    width: '58px',
                    height: '58px',
                    borderRadius: '14px',
                    objectFit: 'contain',
                    background: '#ffffff',
                    padding: '6px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                  }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: '#ffffff' }}>
                      {activeBankJobObj?.jobTitle || selectedBankJobRole}
                    </h2>
                    <span style={{
                      background: 'rgba(255, 255, 255, 0.22)',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.35)',
                      backdropFilter: 'blur(4px)',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '0.82rem',
                      fontWeight: 800
                    }}>
                      {activeBankJobObj?.totalCount || filteredDashboardBankCandidates.length} Candidates
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.9)', marginTop: '2px' }}>
                    {selectedBankForDashboard} • Candidate pipeline & status management
                  </div>
                </div>
              </div>

              {/* Quick Filter Badges on Job Banner */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', zIndex: 1 }}>
                <button
                  onClick={() => setDashboardBankStatusFilter('all')}
                  style={{
                    border: dashboardBankStatusFilter === 'all' ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.3)',
                    background: dashboardBankStatusFilter === 'all' ? '#ffffff' : 'rgba(255,255,255,0.15)',
                    color: dashboardBankStatusFilter === 'all' ? '#0f172a' : '#ffffff',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  All: {activeBankJobObj?.totalCount || 0}
                </button>
                <button
                  onClick={() => setDashboardBankStatusFilter('processing')}
                  style={{
                    border: dashboardBankStatusFilter === 'processing' ? '2px solid #fef08a' : '1px solid rgba(254, 240, 138, 0.4)',
                    background: dashboardBankStatusFilter === 'processing' ? '#fef08a' : 'rgba(254, 240, 138, 0.2)',
                    color: dashboardBankStatusFilter === 'processing' ? '#854d0e' : '#fef08a',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ⏳ Processing: {activeBankJobObj?.processing || 0}
                </button>
                <button
                  onClick={() => setDashboardBankStatusFilter('interview')}
                  style={{
                    border: dashboardBankStatusFilter === 'interview' ? '2px solid #e9d5ff' : '1px solid rgba(233, 213, 255, 0.4)',
                    background: dashboardBankStatusFilter === 'interview' ? '#e9d5ff' : 'rgba(233, 213, 255, 0.2)',
                    color: dashboardBankStatusFilter === 'interview' ? '#581c87' : '#e9d5ff',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  📅 Interview: {activeBankJobObj?.interview || 0}
                </button>
                <button
                  onClick={() => setDashboardBankStatusFilter('selected')}
                  style={{
                    border: dashboardBankStatusFilter === 'selected' ? '2px solid #bbf7d0' : '1px solid rgba(187, 247, 208, 0.4)',
                    background: dashboardBankStatusFilter === 'selected' ? '#bbf7d0' : 'rgba(187, 247, 208, 0.25)',
                    color: dashboardBankStatusFilter === 'selected' ? '#14532d' : '#bbf7d0',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  ✓ Selected: {activeBankJobObj?.selected || 0}
                </button>
                <button
                  onClick={() => setDashboardBankStatusFilter('closed')}
                  style={{
                    border: dashboardBankStatusFilter === 'closed' ? '2px solid #86efac' : '1px solid rgba(134, 239, 172, 0.4)',
                    background: dashboardBankStatusFilter === 'closed' ? '#86efac' : 'rgba(134, 239, 172, 0.25)',
                    color: dashboardBankStatusFilter === 'closed' ? '#065f46' : '#86efac',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  🔒 Closed: {activeBankJobObj?.closed || 0}
                </button>
                {activeBankJobObj?.rejected > 0 && (
                  <button
                    onClick={() => setDashboardBankStatusFilter('rejected')}
                    style={{
                      border: dashboardBankStatusFilter === 'rejected' ? '2px solid #fecaca' : '1px solid rgba(254, 202, 202, 0.4)',
                      background: dashboardBankStatusFilter === 'rejected' ? '#fecaca' : 'rgba(254, 202, 202, 0.2)',
                      color: dashboardBankStatusFilter === 'rejected' ? '#991b1b' : '#fecaca',
                      padding: '6px 12px',
                      borderRadius: '10px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    ✕ Rejected: {activeBankJobObj.rejected}
                  </button>
                )}
              </div>
            </div>

      {/* Search & Filter Toolbar */}
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        padding: '16px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        marginBottom: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {/* Row 1: Search + Switch Bank Dropdown + Status Filter Dropdown + HR Filter Dropdown */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '10px'
        }}>
          {/* Search Input */}
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder={`Search ${selectedBankForDashboard} candidates...`}
              value={dashboardBankSearch}
              onChange={e => setDashboardBankSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                outline: 'none',
                background: '#ffffff'
              }}
            />
          </div>

          {/* Switch Bank Dropdown */}
          <div>
            <select
              value={selectedBankForDashboard || ''}
              onChange={e => {
                if (e.target.value) {
                  setSelectedBankForDashboard(e.target.value);
                  setDashboardBankStatusFilter('all');
                }
              }}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: '#1e293b',
                background: '#ffffff',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {adminBankGroups.map(b => (
                <option key={b.bankName} value={b.bankName}>
                  🏦 {b.bankName} ({b.totalCount})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter Dropdown */}
          <div>
            <select
              value={dashboardBankStatusFilter}
              onChange={e => setDashboardBankStatusFilter(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: '#334155',
                background: '#ffffff',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">⚡ Status: All Candidates</option>
              <option value="processing">⏳ Processing ({selectedAdminBankObj.processing || 0})</option>
              <option value="interview">📅 Interview Scheduled ({selectedAdminBankObj.interview || 0})</option>
              <option value="document">📄 Document Verification ({selectedAdminBankObj.document || 0})</option>
              <option value="selected">✓ Selected ({selectedAdminBankObj.selected || 0})</option>
              <option value="closed">🔒 Closed ({selectedAdminBankObj.closed || 0})</option>
              <option value="rejected">✕ Rejected ({selectedAdminBankObj.rejected || 0})</option>
            </select>
          </div>

          {/* HR Reference Filter Dropdown */}
          <div>
            <select
              value={dashboardBankHrFilter}
              onChange={e => setDashboardBankHrFilter(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: '#334155',
                background: '#ffffff',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">👤 HR: All References</option>
              <option value="direct">Direct (No HR Referral)</option>
              {hrs.map(h => (
                <option key={h.id} value={h.referralCode}>
                  {h.name} ({h.referralCode})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Date Quick Filter Pills + Custom Date Picker */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          paddingTop: '8px',
          borderTop: '1px solid #f1f5f9'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginRight: '4px' }}>
              📅 Date:
            </span>
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: 'last7days', label: 'Last 7 Days' },
              { id: 'thismonth', label: 'This Month' },
              { id: 'custom', label: 'Custom' }
            ].map(p => {
              const isActive = dashboardBankDateFilter === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setDashboardBankDateFilter(p.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: isActive ? '1px solid #2563eb' : '1px solid #e2e8f0',
                    background: isActive ? '#eff6ff' : '#f8fafc',
                    color: isActive ? '#1d4ed8' : '#64748b',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
              Showing <strong>{filteredDashboardBankCandidates.length}</strong> candidates
            </span>
            {(dashboardBankStatusFilter !== 'all' || dashboardBankSearch.trim() || dashboardBankDateFilter !== 'all' || dashboardBankHrFilter !== 'all') && (
              <button
                onClick={handleResetDashboardBankFilters}
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#dc2626',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                ✕ Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Custom Date Range Picker when custom selected */}
        {dashboardBankDateFilter === 'custom' && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            background: '#f0f9ff',
            padding: '10px 14px',
            borderRadius: '10px',
            border: '1px solid #bae6fd'
          }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0369a1' }}>
              Select Date Range:
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ fontSize: '0.75rem', color: '#64748b' }}>From:</label>
              <input
                type="date"
                value={dashboardBankCustomStartDate}
                onChange={e => setDashboardBankCustomStartDate(e.target.value)}
                style={{
                  padding: '5px 8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.8rem',
                  background: '#ffffff'
                }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ fontSize: '0.75rem', color: '#64748b' }}>To:</label>
              <input
                type="date"
                value={dashboardBankCustomEndDate}
                onChange={e => setDashboardBankCustomEndDate(e.target.value)}
                style={{
                  padding: '5px 8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.8rem',
                  background: '#ffffff'
                }}
              />
            </div>
            {(dashboardBankCustomStartDate || dashboardBankCustomEndDate) && (
              <button
                onClick={() => {
                  setDashboardBankCustomStartDate('');
                  setDashboardBankCustomEndDate('');
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: '4px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#64748b',
                  fontSize: '0.75rem',
                  cursor: 'pointer'
                }}
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {/* Candidate Cards Grid */}
      {filteredDashboardBankCandidates.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '3rem 1rem',
          background: '#ffffff',
          borderRadius: '14px',
          border: '1.5px dashed #cbd5e1',
          color: '#64748b'
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔍</div>
          <div style={{ fontWeight: 700, fontSize: '1rem', color: '#1e293b' }}>No candidates found</div>
          <div style={{ fontSize: '0.85rem', marginTop: '4px' }}>
            No applications match the search or status filter for {selectedBankForDashboard}.
          </div>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '14px'
        }}>
          {filteredDashboardBankCandidates.map(app => {
            const referrer = app.referredBy
              ? (hrs.find(h => h.referralCode === app.referredBy) || (allAgents || []).find(a => a.referralCode === app.referredBy))
              : null;
            const isPartner = Boolean(app.isPartnerReferral || app.partnerName || (allAgents || []).some(a => a.referralCode === app.referredBy));
            const displayLabel = !app.referredBy || app.referredBy === 'Direct' ? '' : (isPartner ? 'Partner: ' : 'HR: ');
                  const displayHrName = referrer ? referrer.name : (app.partnerName || app.referringHrName || app.hrName || app.referredBy || 'Direct');
            const paymentAmt = getAppPaymentAmount(app);
            const gradientBg = getBankBrandGradient(app.companyName);
            const shadowClr = getBankShadowColor(app.companyName);

            return (
              <div
                key={app.id || app._id}
                style={{
                  background: gradientBg,
                  borderRadius: '18px',
                  border: '1.5px solid rgba(255, 255, 255, 0.22)',
                  boxShadow: `0 10px 24px ${shadowClr}, inset 0 1px 0 rgba(255,255,255,0.2)`,
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  color: '#ffffff',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {/* Decorative Radial Lights */}
                <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '110px', height: '110px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', bottom: '-20px', left: '20px', width: '80px', height: '80px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

                {/* Top Row: Candidate Name + Status Badge */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', position: 'relative', zIndex: 1 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.15rem', lineHeight: 1.2 }}>
                      {app.candidateName}
                    </div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255, 255, 255, 0.95)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span>{app.jobTitle}</span>
                      <span style={{
                        background: 'rgba(255, 255, 255, 0.22)',
                        color: '#ffffff',
                        border: '1px solid rgba(255, 255, 255, 0.35)',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '0.78rem'
                      }}>
                        🏛️ {app.companyName}
                      </span>
                    </div>
                  </div>
                  <div style={{ flexShrink: 0 }}>
                    {isCandidateSelected(app.status) ? (
                      <FicClosedSeal app={app} isTable={false} />
                    ) : (
                      getStatusBadge(app.status, app)
                    )}
                  </div>
                </div>

                {/* Meta sub-line: App ID & Date */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.85)', borderBottom: '1px solid rgba(255, 255, 255, 0.2)', paddingBottom: '8px', position: 'relative', zIndex: 1 }}>
                  <span style={{ fontWeight: 800, color: '#ffffff' }}>#{app.applicationNumber}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#ffffff', fontWeight: 600 }}>
                    <span>{app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}</span>
                    {app.appliedAt && (
                      <span style={{ color: 'rgba(255, 255, 255, 0.9)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                        • <Clock size={11} color="#ffffff" /> {new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </span>
                    )}
                  </span>
                </div>

                {/* Contact & Bio Info */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '0.78rem', position: 'relative', zIndex: 1 }}>
                  <a
                    href={`tel:${app.candidateMobile}`}
                    style={{
                      color: '#ffffff',
                      background: 'rgba(255, 255, 255, 0.22)',
                      border: '1px solid rgba(255, 255, 255, 0.35)',
                      padding: '4px 9px',
                      borderRadius: '8px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontWeight: 700,
                      textDecoration: 'none'
                    }}
                  >
                    📱 {app.candidateMobile}
                  </a>
                  <a
                    href={`mailto:${app.candidateEmail}`}
                    style={{
                      color: '#ffffff',
                      background: 'rgba(255, 255, 255, 0.22)',
                      border: '1px solid rgba(255, 255, 255, 0.35)',
                      padding: '4px 9px',
                      borderRadius: '8px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      wordBreak: 'break-all'
                    }}
                    title={app.candidateEmail}
                  >
                    ✉️ {app.candidateEmail}
                  </a>
                  <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                    💼 {app.candidateExperience || 'Fresher'}
                  </span>
                  <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                    🏙️ {app.candidateLocation || 'N/A'}
                  </span>
                  {app.candidateQualification && (
                    <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                      🎂 {app.candidateQualification}
                    </span>
                  )}
                  {app.candidateResumeUrl && (
                    <a
                      href={app.candidateResumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        color: '#ffffff',
                        background: 'rgba(255, 255, 255, 0.25)',
                        border: '1px solid rgba(255, 255, 255, 0.4)',
                        padding: '4px 9px',
                        borderRadius: '8px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontWeight: 700,
                        textDecoration: 'none'
                      }}
                    >
                      <FileText size={12} color="#ffffff" /> Resume
                    </a>
                  )}
                </div>

                {/* Payment & HR Reference Bar */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.22)',
                  borderRadius: '10px',
                  padding: '8px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  color: '#ffffff',
                  position: 'relative',
                  zIndex: 1
                }}>
                  <div>
                    <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>{displayLabel}</span>
                    <span style={{ fontWeight: 800, color: '#ffffff' }}>
                      {displayHrName}
                    </span>
                    <button
                      onClick={() => {
                        setHrRefModalApp(app);
                        setSelectedHrRef(app.referredBy || '');
                      }}
                      title="Edit HR"
                      style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', marginLeft: '4px', padding: '0 2px' }}
                    >
                      <Edit size={12} color="#ffffff" />
                    </button>
                  </div>
                  <div>
                    <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>Fee: </span>
                    <span style={{ fontWeight: 800, color: '#fef08a' }}>
                      ₹{paymentAmt}
                    </span>
                    {app.referredBy && app.incentiveAmount > 0 && (
                      <span style={{ marginLeft: '6px', color: '#bbf7d0', fontWeight: 800 }}>
                        (Inc: ₹{app.incentiveAmount})
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: currentUser?.role === 'admin' ? '1fr 1fr auto' : '1fr 1fr', gap: '8px', marginTop: '2px', position: 'relative', zIndex: 1 }}>
                  <button
                    style={{
                      padding: '8px 12px',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      borderRadius: '8px',
                      border: 'none',
                      background: '#ffffff',
                      color: '#0f172a',
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    onClick={() => {
                      setStatusModalApp(app);
                      setNewAppStatus(app.status);
                      setAdminNoteInput(app.adminNotes || '');
                      setSelectedHrRef(app.referredBy || '');
                    }}
                  >
                    Update Status
                  </button>
                  <button
                    style={{
                      padding: '8px 12px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.4)',
                      background: 'rgba(255, 255, 255, 0.22)',
                      color: '#ffffff',
                      cursor: 'pointer',
                      backdropFilter: 'blur(4px)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px'
                    }}
                    onClick={() => {
                      setAppToSchedule(app);
                      setInterviewModalOpen(true);
                    }}
                  >
                    <Calendar size={13} color="#ffffff" /> Interview
                  </button>
                  {currentUser?.role === 'admin' && (
                    <button
                      style={{
                        padding: '8px 10px',
                        fontSize: '0.8rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(254, 202, 202, 0.4)',
                        background: 'rgba(239, 68, 68, 0.35)',
                        color: '#ffffff',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onClick={() => handleDeleteApplication(app)}
                      title="Delete permanently"
                    >
                      <Trash2 size={13} color="#ffffff" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

          </div>
        )}
      </div>
    );
  };

  const getStatusBadge = (status, app = null) => {
    const s = (status || '').toLowerCase();
    if (isCandidateSelected(s) || (app && isCandidateSelected(app.status))) {
      return <FicClosedSeal app={app || { status }} isTable={true} />;
    }
    if (s === 'hold on') {
      return (
        <span style={{
          background: '#fef3c7',
          color: '#92400e',
          border: '1px solid #f59e0b',
          padding: '3px 8px',
          borderRadius: '12px',
          fontSize: '0.75rem',
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px'
        }}>
          ⏸️ Hold On
        </span>
      );
    }
    if (s.includes('document')) {
      return (
        <span style={{
          background: '#ecfeff',
          color: '#0e7490',
          border: '1px solid #67e8f9',
          padding: '3px 8px',
          borderRadius: '12px',
          fontSize: '0.75rem',
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px'
        }}>
          📄 {status}
        </span>
      );
    }
    if (s === 'closed' || s === 'joined' || s === 'joined manipal' || s === 'hired' || s === 'converted') {
      return (
        <span style={{
          background: '#dcfce7',
          color: '#15803d',
          border: '1px solid #86efac',
          padding: '3px 8px',
          borderRadius: '12px',
          fontSize: '0.75rem',
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px'
        }}>
          🔒 {status}
        </span>
      );
    }
    // L1 and L2 Selected: Interview screening round cleared (Not final selected, not rejected!)
    if (s.includes('l1') || s.includes('l2')) {
      return (
        <span style={{
          background: '#eff6ff',
          color: '#1d4ed8',
          border: '1px solid #bfdbfe',
          padding: '3px 8px',
          borderRadius: '12px',
          fontSize: '0.75rem',
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px'
        }}>
          🎯 {status}
        </span>
      );
    }
    if (s === 'active' || s === 'selected' || s === 'final selected') return <span className="badge badge-active">✓ {status}</span>;
    if (s.includes('interview') || s === 'shortlisted') return <span className="badge badge-shortlisted">● {status}</span>;
    if (s === 'applied' || s === 'under review') return <span className="badge badge-applied">● {status}</span>;
    if (s.includes('drop')) {
      return <span style={{ background: '#fff7ed', color: '#c2410c', border: '1px solid #fdba74', padding: '4px 9px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>⚠️ {status}</span>;
    }
    return <span className="badge badge-rejected">✕ {status}</span>;
  };

  return (
    <div className="admin-layout animate-fade">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className={`admin-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div style={{ padding: '0 8px 1rem 8px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '0.5rem' }}>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
            Recruitment Control Panel
          </div>
        </div>

        <button
          className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => handleTabChange('dashboard')}
        >
          <LayoutDashboard size={18} /> Dashboard
        </button>

        <button
          className={`nav-item ${activeTab === 'applications' ? 'active' : ''}`}
          onClick={() => handleTabChange('applications')}
        >
          <FileText size={18} /> Applied ({validApplications.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'hr_daily_reports' ? 'active' : ''}`}
          onClick={() => handleTabChange('hr_daily_reports')}
          style={{
            background: activeTab === 'hr_daily_reports' ? 'rgba(5,150,105,0.12)' : undefined,
            color: activeTab === 'hr_daily_reports' ? '#059669' : undefined,
            fontWeight: activeTab === 'hr_daily_reports' ? 700 : undefined
          }}
        >
          <FileText size={18} color={activeTab === 'hr_daily_reports' ? '#059669' : undefined} /> HR Reports 📊
        </button>

        <button
          className={`nav-item ${activeTab === 'enquiries' ? 'active' : ''}`}
          onClick={() => handleTabChange('enquiries')}
        >
          <Send size={18} /> Enquiry ({enquiryApplications.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'client_dashboard' ? 'active' : ''}`}
          onClick={() => handleTabChange('client_dashboard')}
        >
          <Building2 size={18} /> Client Dashboard ({clients.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'interviews' ? 'active' : ''}`}
          onClick={() => handleTabChange('interviews')}
        >
          <CalendarDays size={18} /> Interviews ({activeInterviews.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'all_employees' ? 'active' : ''}`}
          onClick={() => handleTabChange('all_employees')}
          style={{
            background: activeTab === 'all_employees' ? 'rgba(37, 99, 235, 0.14)' : undefined,
            color: activeTab === 'all_employees' ? '#2563eb' : undefined,
            fontWeight: activeTab === 'all_employees' ? 700 : undefined
          }}
        >
          <Users size={18} color={activeTab === 'all_employees' ? '#2563eb' : undefined} /> Employees (All Staff)
        </button>

        <button
          className={`nav-item ${activeTab === 'employees' ? 'active' : ''}`}
          onClick={() => handleTabChange('employees')}
        >
          <Users size={18} /> HR ({hrs.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'team_leaders' ? 'active' : ''}`}
          onClick={() => handleTabChange('team_leaders')}
        >
          <UserCheck size={18} style={{ color: activeTab === 'team_leaders' ? '#0284c7' : undefined }} /> Team Leaders ({teamLeaders.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'hr_managers' ? 'active' : ''}`}
          onClick={() => handleTabChange('hr_managers')}
        >
          <ShieldCheck size={18} style={{ color: '#c084fc' }} /> HR Managers 👑
        </button>

        <button
          className={`nav-item ${activeTab === 'hierarchy' ? 'active' : ''}`}
          onClick={() => handleTabChange('hierarchy')}
        >
          <Building2 size={18} /> Branch & Teams
        </button>

        <button
          className={`nav-item ${activeTab === 'partners_admin' ? 'active' : ''}`}
          onClick={() => { handleTabChange('partners_admin'); setSelectedHrForPartners(null); }}
        >
          <UserPlus size={18} /> Partners
        </button>

        <button
          className={`nav-item ${activeTab === 'payouts' ? 'active' : ''}`}
          onClick={() => handleTabChange('payouts')}
        >
          <Gift size={18} /> Incentives & Payouts
        </button>

        <button
          className={`nav-item ${activeTab === 'follow_ups' ? 'active' : ''}`}
          onClick={() => handleTabChange('follow_ups')}
          style={{
            background: activeTab === 'follow_ups' ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.15) 100%)' : undefined,
            color: activeTab === 'follow_ups' ? '#059669' : undefined,
            fontWeight: activeTab === 'follow_ups' ? 700 : undefined
          }}
        >
          <Headphones size={18} color={activeTab === 'follow_ups' ? '#059669' : undefined} /> Follow-up Central 🎧
        </button>

        <button
          className={`nav-item ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => handleTabChange('payments')}
        >
          <CreditCard size={18} /> Payments
        </button>

        <button
          className={`nav-item ${activeTab === 'manipal-payout-status' ? 'active' : ''}`}
          onClick={() => handleTabChange('manipal-payout-status')}
        >
          <Wallet size={18} /> Manipal Payout
        </button>

        <button
          className={`nav-item ${activeTab === 'mlm_settings' ? 'active' : ''}`}
          onClick={() => handleTabChange('mlm_settings')}
          style={{
            background: activeTab === 'mlm_settings' ? 'rgba(37, 99, 235, 0.15)' : undefined,
            color: activeTab === 'mlm_settings' ? '#2563eb' : undefined,
            fontWeight: activeTab === 'mlm_settings' ? 700 : undefined
          }}
        >
          <Layers size={18} color={activeTab === 'mlm_settings' ? '#2563eb' : undefined} /> MLM Slabs & Payouts 💰
        </button>

        <button
          className={`nav-item ${activeTab === 'offer_letters' ? 'active' : ''}`}
          onClick={() => handleTabChange('offer_letters')}
          style={{
            background: activeTab === 'offer_letters' ? 'rgba(37, 99, 235, 0.15)' : undefined,
            color: activeTab === 'offer_letters' ? '#2563eb' : undefined,
            fontWeight: activeTab === 'offer_letters' ? 700 : undefined
          }}
        >
          <FileText size={18} color={activeTab === 'offer_letters' ? '#2563eb' : undefined} /> Offer Letters 📄
        </button>

        <button
          className={`nav-item ${activeTab === 'videos' ? 'active' : ''}`}
          onClick={() => handleTabChange('videos')}
          style={{
            background: activeTab === 'videos' ? 'rgba(190, 24, 93, 0.12)' : undefined,
            color: activeTab === 'videos' ? '#be185d' : undefined,
            fontWeight: activeTab === 'videos' ? 700 : undefined
          }}
        >
          <Eye size={18} color={activeTab === 'videos' ? '#be185d' : undefined} /> Videos ({videos.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'offer_targets' ? 'active' : ''}`}
          onClick={() => handleTabChange('offer_targets')}
          style={{
            background: activeTab === 'offer_targets' ? 'linear-gradient(135deg, rgba(249, 115, 22, 0.15) 0%, rgba(234, 88, 12, 0.15) 100%)' : undefined,
            color: activeTab === 'offer_targets' ? '#ea580c' : undefined,
            fontWeight: activeTab === 'offer_targets' ? 700 : undefined
          }}
        >
          <Target size={18} color={activeTab === 'offer_targets' ? '#ea580c' : undefined} /> Offers & Targets 🎯
        </button>

        <button
          className={`nav-item ${activeTab === 'bank_proofs' ? 'active' : ''}`}
          onClick={() => handleTabChange('bank_proofs')}
          style={{
            background: activeTab === 'bank_proofs' ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.15) 0%, rgba(3, 105, 161, 0.15) 100%)' : undefined,
            color: activeTab === 'bank_proofs' ? '#0284c7' : undefined,
            fontWeight: activeTab === 'bank_proofs' ? 700 : undefined
          }}
        >
          <Building2 size={18} color={activeTab === 'bank_proofs' ? '#0284c7' : undefined} /> FIC Bank Proofs 💳
        </button>

        <button
          className={`nav-item ${activeTab === 'ads' ? 'active' : ''}`}
          onClick={() => handleTabChange('ads')}
          style={{
            background: activeTab === 'ads' ? 'rgba(99, 102, 241, 0.15)' : undefined,
            color: activeTab === 'ads' ? '#4f46e5' : undefined,
            fontWeight: activeTab === 'ads' ? 700 : undefined
          }}
        >
          <Megaphone size={18} color={activeTab === 'ads' ? '#4f46e5' : undefined} /> Ads & Campaigns 📢
        </button>

        <button
          className={`nav-item ${activeTab === 'advertisements' ? 'active' : ''}`}
          onClick={() => handleTabChange('advertisements')}
          style={{
            background: activeTab === 'advertisements' ? 'rgba(234, 88, 12, 0.14)' : undefined,
            color: activeTab === 'advertisements' ? '#ea580c' : undefined,
            fontWeight: activeTab === 'advertisements' ? 700 : undefined
          }}
        >
          <Megaphone size={18} color={activeTab === 'advertisements' ? '#ea580c' : undefined} /> Advertisement 📣
        </button>

        <button
          className={`nav-item ${activeTab === 'assets' ? 'active' : ''}`}
          onClick={() => handleTabChange('assets')}
          style={{
            background: activeTab === 'assets' ? 'rgba(13, 148, 136, 0.14)' : undefined,
            color: activeTab === 'assets' ? '#0d9488' : undefined,
            fontWeight: activeTab === 'assets' ? 700 : undefined
          }}
        >
          <Package size={18} color={activeTab === 'assets' ? '#0d9488' : undefined} /> Assets 📦
        </button>

        <button
          className={`nav-item ${activeTab === 'hr_attendance' ? 'active' : ''}`}
          onClick={() => handleTabChange('hr_attendance')}
          style={{
            background: activeTab === 'hr_attendance' ? 'rgba(37, 99, 235, 0.14)' : undefined,
            color: activeTab === 'hr_attendance' ? '#2563eb' : undefined,
            fontWeight: activeTab === 'hr_attendance' ? 700 : undefined
          }}
        >
          <Clock size={18} color={activeTab === 'hr_attendance' ? '#2563eb' : undefined} /> HR Attendance ⏰
        </button>

        <button
          className={`nav-item ${activeTab === 'hr_salary' ? 'active' : ''}`}
          onClick={() => handleTabChange('hr_salary')}
          style={{
            background: activeTab === 'hr_salary' ? 'rgba(5, 150, 105, 0.14)' : undefined,
            color: activeTab === 'hr_salary' ? '#059669' : undefined,
            fontWeight: activeTab === 'hr_salary' ? 700 : undefined
          }}
        >
          <DollarSign size={18} color={activeTab === 'hr_salary' ? '#059669' : undefined} /> HR Salary 💰
        </button>

        <button
          className={`nav-item ${activeTab === 'office_expenses' ? 'active' : ''}`}
          onClick={() => handleTabChange('office_expenses')}
          style={{
            background: activeTab === 'office_expenses' ? 'rgba(234, 88, 12, 0.14)' : undefined,
            color: activeTab === 'office_expenses' ? '#ea580c' : undefined,
            fontWeight: activeTab === 'office_expenses' ? 700 : undefined
          }}
        >
          <Receipt size={18} color={activeTab === 'office_expenses' ? '#ea580c' : undefined} /> Office Expenses 🧾
        </button>

        <button
          className={`nav-item ${activeTab === 'it_team_reports' ? 'active' : ''}`}
          onClick={() => handleTabChange('it_team_reports')}
          style={{
            background: activeTab === 'it_team_reports' ? 'rgba(37, 99, 235, 0.14)' : undefined,
            color: activeTab === 'it_team_reports' ? '#2563eb' : undefined,
            fontWeight: activeTab === 'it_team_reports' ? 700 : undefined
          }}
        >
          <FileText size={18} color={activeTab === 'it_team_reports' ? '#2563eb' : undefined} /> IT Team Reports 👨‍💻
        </button>

        <button
          className={`nav-item ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => handleTabChange('projects')}
          style={{
            background: activeTab === 'projects' ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.14) 0%, rgba(16, 185, 129, 0.14) 100%)' : undefined,
            color: activeTab === 'projects' ? '#2563eb' : undefined,
            fontWeight: activeTab === 'projects' ? 700 : undefined
          }}
        >
          <FolderTree size={18} color={activeTab === 'projects' ? '#2563eb' : undefined} /> Projects 🚀
        </button>

        <button
          className={`nav-item ${activeTab === 'tl_reports' ? 'active' : ''}`}
          onClick={() => handleTabChange('tl_reports')}
          style={{
            background: activeTab === 'tl_reports' ? 'rgba(37,99,235,0.12)' : undefined,
            color: activeTab === 'tl_reports' ? '#2563eb' : undefined,
            fontWeight: activeTab === 'tl_reports' ? 700 : undefined
          }}
        >
          <FileText size={18} color={activeTab === 'tl_reports' ? '#2563eb' : undefined} /> TL Daily Reports 📋
        </button>

        <button
          className={`nav-item ${activeTab === 'wfh' ? 'active' : ''}`}
          onClick={() => handleTabChange('wfh')}
          style={{
            background: activeTab === 'wfh' ? 'rgba(37,99,235,0.12)' : undefined,
            color: activeTab === 'wfh' ? '#2563eb' : undefined,
            fontWeight: activeTab === 'wfh' ? 700 : undefined
          }}
        >
          <Users size={18} color={activeTab === 'wfh' ? '#2563eb' : undefined} /> WFH 🏠
        </button>

        <button
          className={`nav-item ${activeTab === 'jobs' ? 'active' : ''}`}
          onClick={() => handleTabChange('jobs')}
        >
          <Briefcase size={18} /> Job Openings ({jobs.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'it_training' ? 'active' : ''}`}
          onClick={() => handleTabChange('it_training')}
        >
          <GraduationCap size={18} /> IT Programs ({itProcesses.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'companies' ? 'active' : ''}`}
          onClick={() => handleTabChange('companies')}
        >
          <Building2 size={18} /> Hiring Companies ({companies.length})
        </button>

        <button
          className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => handleTabChange('reports')}
        >
          <BarChart3 size={18} /> Analytics & Reports
        </button>

        <button
          className={`nav-item ${activeTab === 'admin_profile' ? 'active' : ''}`}
          onClick={() => handleTabChange('admin_profile')}
          style={{
            marginTop: '0.5rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            paddingTop: '0.75rem',
            color: activeTab === 'admin_profile' ? '#fff' : '#cbd5e1'
          }}
        >
          <UserCog size={18} style={{ color: '#f59e0b' }} /> Admin Profile & Settings
        </button>

        {onLogout && (
          <button
            className="nav-item logout-nav-item"
            onClick={() => {
              if (setSidebarOpen) setSidebarOpen(false);
              onLogout();
            }}
            style={{
              marginTop: '1.25rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              paddingTop: '0.85rem',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <LogOut size={18} /> Logout
          </button>
        )}
      </div>

      <div className="admin-main">
        {activeTab === 'dashboard' && (
          selectedBankForDashboard ? (
            renderDashboardBankDetailView()
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>Recruitment Dashboard Overview</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Live candidate applications, job metrics, and interview tracking.</p>
              </div>
              <button className="btn-secondary" onClick={fetchAllData} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <RefreshCw size={14} /> Refresh Stats
              </button>
            </div>

            <UnlockPendingBanner
              API_URL={API_URL}
              userRole="admin"
              currentUser={currentUser}
              showToast={(msg) => alert(msg)}
            />

            <HrProfileSpotlightCarousel hrs={hrs} allApplications={applications} currentUser={currentUser} showAllBranches={true} autoPlay={false} />

            <div className="kpi-grid">
              {/* 1. Applications Received (First as requested) */}
              <div 
                className="kpi-card" 
                onClick={() => setActiveTab('applications')}
                style={{
                  background: '#fffbeb', border: '1px solid #fcd34d', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                  <FileText size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#78350f' }}>{validApplications.length}</div>
                  <div className="kpi-label" style={{ color: '#78350f', opacity: 0.8, fontWeight: 600 }}>Applications Received</div>
                </div>
              </div>

              {/* 2. Total Candidates */}
              <div 
                className="kpi-card" 
                onClick={() => setActiveTab('applications')}
                style={{
                  background: '#f0fdfa', border: '1px solid #5eead4', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#ccfbf1', color: '#0d9488' }}>
                  <Users size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#134e4a' }}>{kpis ? kpis.kpis.totalCandidates : 1}</div>
                  <div className="kpi-label" style={{ color: '#134e4a', opacity: 0.8, fontWeight: 600 }}>Total Candidates</div>
                </div>
              </div>

              {/* 3. Processing (Excluding Interview Scheduled, Selected, Rejected) */}
              <div 
                className="kpi-card" 
                onClick={() => { setActiveTab('applications'); setAppStatusFilter('Processing'); }}
                style={{
                  background: '#e0e7ff', border: '1px solid #a5b4fc', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#c7d2fe', color: '#4f46e5' }}>
                  <RefreshCw size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#312e81' }}>
                    {validApplications.filter(a => {
                      const s = String(a.status || '').toLowerCase();
                      return !['selected', 'converted', 'rejected', 'not interested', 'interview scheduled'].includes(s) && !s.includes('interview') && !isApplicationDocumentSubmitted(a, interviews);
                    }).length}
                  </div>
                  <div className="kpi-label" style={{ color: '#312e81', opacity: 0.8, fontWeight: 600 }}>Processing</div>
                </div>
              </div>

              <div 
                className="kpi-card" 
                onClick={() => { setActiveTab('interviews'); setInterviewFilter('active'); }}
                style={{
                  background: '#fdf4ff', border: '1px solid #f0abfc', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#fae8ff', color: '#c026d3' }}>
                  <Calendar size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#701a75' }}>{activeInterviews.length}</div>
                  <div className="kpi-label" style={{ color: '#701a75', opacity: 0.8, fontWeight: 600 }}>Interviews Scheduled</div>
                </div>
              </div>

              {/* 5. Document Submission + Sub-Stages Breakdown */}
              <div 
                className="kpi-card" 
                onClick={() => { setActiveTab('applications'); setAppStatusFilter('Document Submission'); }}
                style={{
                  background: '#ecfeff', border: '1px solid #67e8f9', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', flexDirection: 'column', gap: '10px', gridColumn: '1 / -1'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div className="kpi-icon" style={{ background: '#cffafe', color: '#0891b2' }}>
                    <FileCheck size={22} />
                  </div>
                  <div>
                    <div className="kpi-val" style={{ color: '#164e63' }}>
                      {docSubmissionCount}
                    </div>
                    <div className="kpi-label" style={{ color: '#164e63', opacity: 0.85, fontWeight: 700 }}>Document Submitted (All Stages)</div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px dashed #67e8f9' }}>
                  {DOCUMENT_STAGE_STATUSES.map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setActiveTab('applications'); setAppStatusFilter(st); }}
                      style={{
                        border: '1px solid #a5f3fc',
                        background: '#ffffff',
                        color: '#0e7490',
                        borderRadius: '8px',
                        padding: '5px 10px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <span>{st}</span>
                      <span style={{ background: '#cffafe', color: '#155e75', padding: '1px 7px', borderRadius: '999px', fontWeight: 800 }}>
                        {docStageCounts[st] || 0}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 5b. Enrollment */}
              <div 
                className="kpi-card" 
                onClick={() => { setActiveTab('applications'); setAppStatusFilter('Enrollment'); }}
                style={{
                  background: '#eef2ff', border: '1px solid #a5b4fc', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#e0e7ff', color: '#4338ca' }}>
                  <FileText size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#312e81' }}>
                    {validApplications.filter(a => String(a.status || '').toLowerCase().trim() === 'enrollment').length}
                  </div>
                  <div className="kpi-label" style={{ color: '#312e81', opacity: 0.8, fontWeight: 600 }}>Enrollment</div>
                </div>
              </div>

              <div 
                className="kpi-card" 
                onClick={() => { setActiveTab('applications'); setAppStatusFilter('Selected'); }}
                style={{
                  background: '#ecfdf5', border: '1px solid #6ee7b7', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#d1fae5', color: '#059669' }}>
                  <CheckCircle size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#064e3b' }}>{validApplications.filter(isApplicationSelected).length}</div>
                  <div className="kpi-label" style={{ color: '#064e3b', opacity: 0.8, fontWeight: 600 }}>Selected</div>
                </div>
              </div>

              <div 
                className="kpi-card" 
                onClick={() => { setActiveTab('applications'); setAppStatusFilter('Closed'); }}
                style={{
                  background: '#eef2ff', border: '1px solid #818cf8', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#e0e7ff', color: '#4f46e5', fontSize: '1.25rem' }}>
                  🤝
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#312e81' }}>{validApplications.filter(isApplicationClosed).length}</div>
                  <div className="kpi-label" style={{ color: '#312e81', opacity: 0.85, fontWeight: 700 }}>Closed</div>
                </div>
              </div>

              <div 
                className="kpi-card" 
                onClick={() => { setActiveTab('applications'); setAppStatusFilter('Rejected'); }}
                style={{
                  background: '#fef2f2', border: '1px solid #fca5a5', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#fee2e2', color: '#dc2626' }}>
                  <X size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#7f1d1d' }}>{validApplications.filter(a => ['Rejected', 'Not Interested'].includes(a.status)).length}</div>
                  <div className="kpi-label" style={{ color: '#7f1d1d', opacity: 0.8, fontWeight: 600 }}>Rejected</div>
                </div>
              </div>

              {[
                { status: 'Joined in Manipal Training', emoji: '🎓', bg: '#eff6ff', border: '#93c5fd', iconBg: '#dbeafe', color: '#1e3a8a', match: (s) => s === 'joined in manipal training' },
                { status: 'Joined in Cracket Training', emoji: '⚡', bg: '#f5f3ff', border: '#c4b5fd', iconBg: '#ede9fe', color: '#4c1d95', match: (s) => s === 'joined in cracket training' || s === 'joined in cracked training' },
                { status: 'Loan Process Finished', emoji: '✅', bg: '#ecfdf5', border: '#6ee7b7', iconBg: '#d1fae5', color: '#065f46', match: (s) => s === 'loan process finished' },
                { status: 'Loan Process Dropped', emoji: '⚠️', bg: '#fff7ed', border: '#fdba74', iconBg: '#ffedd5', color: '#9a3412', match: (s) => s === 'loan process dropped' },
                { status: 'Training Dropped', emoji: '🚫', bg: '#fffbeb', border: '#fcd34d', iconBg: '#fef3c7', color: '#92400e', match: (s) => s === 'training dropped' }
              ].map((card) => (
                <div
                  key={card.status}
                  className="kpi-card"
                  onClick={() => { setActiveTab('applications'); setAppStatusFilter(card.status); }}
                  style={{
                    background: card.bg, border: `1px solid ${card.border}`, cursor: 'pointer',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                >
                  <div className="kpi-icon" style={{ background: card.iconBg, fontSize: '1.25rem' }}>
                    {card.emoji}
                  </div>
                  <div>
                    <div className="kpi-val" style={{ color: card.color }}>
                      {validApplications.filter(a => card.match(String(a.status || '').toLowerCase().trim())).length}
                    </div>
                    <div className="kpi-label" style={{ color: card.color, opacity: 0.85, fontWeight: 600 }}>{card.status}</div>
                  </div>
                </div>
              ))}

              <div 
                className="kpi-card" 
                onClick={() => setActiveTab('jobs')}
                style={{
                  background: '#eff6ff', border: '1px solid #93c5fd', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#dbeafe', color: '#2563eb' }}>
                  <Briefcase size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#1e3a8a' }}>{kpis ? kpis.kpis.totalJobs : jobs.length}</div>
                  <div className="kpi-label" style={{ color: '#1e3a8a', opacity: 0.8, fontWeight: 600 }}>Total Jobs ({kpis ? kpis.kpis.activeJobs : 0} Active)</div>
                </div>
              </div>

              <div 
                className="kpi-card" 
                onClick={() => { setActiveTab('hr-upcoming-incentives'); setSelectedHrForUpcomingDetails(null); }}
                style={{
                  background: '#fef3c7', border: '1px solid #fde68a', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
              >
                <div className="kpi-icon" style={{ background: '#fde68a', color: '#d97706' }}>
                  <Gift size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#92400e' }}>₹{globalUpcomingIncentiveTotal.toLocaleString()}</div>
                  <div className="kpi-label" style={{ color: '#92400e', opacity: 0.8, fontWeight: 600 }}>HR Upcoming Incentives</div>
                </div>
              </div>

              {/* 10. Total Link Clicks (HR + Direct) */}
              <div 
                className="kpi-card" 
                onClick={() => setShowClickStatsModal(true)}
                style={{
                  background: '#eef2ff', border: '1px solid #c7d2fe', cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                title="Click to view full link click analytics"
              >
                <div className="kpi-icon" style={{ background: '#e0e7ff', color: '#4f46e5' }}>
                  <MousePointerClick size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#312e81' }}>{grandTotalClicks}</div>
                  <div className="kpi-label" style={{ color: '#312e81', opacity: 0.8, fontWeight: 600 }}>Total Link Clicks</div>
                  <div style={{ fontSize: '0.72rem', color: '#4f46e5', marginTop: '2px', fontWeight: 600 }}>
                    HRs: {totalHrClicks + totalAgentClicks} • Direct: {effectiveDirectClicks}
                  </div>
                </div>
              </div>

              {/* 11. Manipal Payout Status */}
              <div 
                className="kpi-card" 
                onClick={() => handleTabChange('manipal-payout-status')}
                style={{
                  background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)',
                  border: '1px solid #a7f3d0',
                  cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(16, 185, 129, 0.15)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                title="Click to view bank-wise Manipal Payout Status"
              >
                <div className="kpi-icon" style={{ background: '#d1fae5', color: '#059669' }}>
                  <Wallet size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#065f46' }}>{manipalPayoutCandidates.length}</div>
                  <div className="kpi-label" style={{ color: '#065f46', opacity: 0.9, fontWeight: 700 }}>Manipal Payout Status</div>
                  <div style={{ fontSize: '0.72rem', marginTop: '3px', fontWeight: 600, display: 'flex', gap: '8px' }}>
                    <span style={{ color: '#059669', background: '#d1fae5', padding: '1px 6px', borderRadius: '4px' }}>
                      ✓ Paid: {manipalPaidCount}
                    </span>
                    <span style={{ color: '#d97706', background: '#fef3c7', padding: '1px 6px', borderRadius: '4px' }}>
                      ⏳ Pending: {manipalPendingCount}
                    </span>
                  </div>
                </div>
              </div>

              {/* 12. Incentive Payable / Wallet Summary */}
              <div 
                className="kpi-card" 
                onClick={() => setShowIncentivePayoutModal(true)}
                style={{
                  background: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
                  border: '1px solid #fed7aa',
                  cursor: 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(234, 88, 12, 0.15)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                title="Click to view who has earned incentives to be paid"
              >
                <div className="kpi-icon" style={{ background: '#fed7aa', color: '#c2410c' }}>
                  <Gift size={22} />
                </div>
                <div>
                  <div className="kpi-val" style={{ color: '#7c2d12' }}>₹{(walletSummary.totalPayable || 0).toLocaleString('en-IN')}</div>
                  <div className="kpi-label" style={{ color: '#7c2d12', opacity: 0.9, fontWeight: 700 }}>Incentive Payouts</div>
                  <div style={{ fontSize: '0.72rem', marginTop: '3px', fontWeight: 600, display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ color: '#c2410c', background: '#ffedd5', padding: '1px 6px', borderRadius: '4px', border: '1px solid #fdba74' }}>
                      👥 {walletSummary.usersCount || 0} HRs
                    </span>
                    <span style={{ color: '#059669', background: '#d1fae5', padding: '1px 6px', borderRadius: '4px' }}>
                      ✓ Paid: ₹{(walletSummary.totalPaid || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

                        <div style={{ marginTop: '2.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              <button 
                className="btn-primary" 
                onClick={() => setActiveTab('applications')}
                style={{ padding: '12px 28px', fontSize: '1.05rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '8px' }}
              >
                View Recent Applications ➔
              </button>
              <a
                href="https://fic-placement-crm.vercel.app/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '12px 28px',
                  fontSize: '1.05rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                  color: '#ffffff',
                  textDecoration: 'none',
                  boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'none'}
              >
                🎓 Candidate Portal ↗
              </a>
            </div>

            {(() => {
              const dateFilteredLeaderboardApps = filterApplicationsByDate(validApplications, leaderboardDateFilter, leaderboardCustomMonth);
              const dateFilteredSelectedApps = filterSelectedApplicationsByDate(validApplications, leaderboardDateFilter, leaderboardCustomMonth);
              const dateFilteredClosedApps = filterClosedApplicationsByDate(validApplications, leaderboardDateFilter, leaderboardCustomMonth);
              const lbRegularCount = dateFilteredLeaderboardApps.filter(a => !isTrainingProcessApp(a)).length;
              const lbTrainingCount = dateFilteredLeaderboardApps.filter(a => isTrainingProcessApp(a)).length;
              const filteredLeaderboardApps = filterApplicationsByProcess(dateFilteredLeaderboardApps, leaderboardProcessFilter);
              const filteredSelectedApps = filterApplicationsByProcess(dateFilteredSelectedApps, leaderboardProcessFilter);
              const filteredClosedApps = filterApplicationsByProcess(dateFilteredClosedApps, leaderboardProcessFilter);

              const hrStats = hrs
                .filter(hr => hr.name !== '__FOLLOW_UP_HR_MARKER__' && !String(hr.email || '').startsWith('fu_'))
                .filter(hr => {
                  if (leaderboardProcessFilter === 'all') return true;
                  return (hr.processType || 'regular') === leaderboardProcessFilter;
                })
                .map(hr => {
                const hrCode = String(hr.referralCode || '').toLowerCase().trim();
                const hrId = String(hr.id || hr._id || '').trim();
                const fromHrAgents = Array.isArray(hr.agentCodes) ? hr.agentCodes.map(c => String(c).toLowerCase().trim()) : [];
                const fromAllAgents = (allAgents || [])
                  .filter(ag => hrId && String(ag.parentHrId || '').trim() === hrId && ag.referralCode)
                  .map(ag => String(ag.referralCode).toLowerCase().trim());
                const agentCodeSet = new Set([...fromHrAgents, ...fromAllAgents].filter(c => c && c !== hrCode));

                const hrApps = filteredLeaderboardApps.filter(app => {
                  const ref = String(app.referredBy || '').toLowerCase().trim();
                  return ref === hrCode || agentCodeSet.has(ref);
                });
                const directSelApps = filteredSelectedApps.filter(app => String(app.referredBy || '').toLowerCase().trim() === hrCode && isApplicationSelected(app));
                const agentSelApps = filteredSelectedApps.filter(app => agentCodeSet.has(String(app.referredBy || '').toLowerCase().trim()) && isApplicationSelected(app));
                const selectedApps = [...directSelApps, ...agentSelApps];

                const directCloApps = filteredClosedApps.filter(app => String(app.referredBy || '').toLowerCase().trim() === hrCode && isApplicationClosed(app));
                const agentCloApps = filteredClosedApps.filter(app => agentCodeSet.has(String(app.referredBy || '').toLowerCase().trim()) && isApplicationClosed(app));
                const closedApps = [...directCloApps, ...agentCloApps];

                return {
                  ...hr,
                  totalSourced: hrApps.length,
                  directSelected: directSelApps.length,
                  agentSelected: agentSelApps.length,
                  totalSelected: selectedApps.length,
                  directClosed: directCloApps.length,
                  agentClosed: agentCloApps.length,
                  totalClosed: closedApps.length,
                  earliestSourcedTime: getEarliestApplicationTime(hrApps),
                  earliestSelectedTime: getEarliestSelectedTime(selectedApps),
                  earliestClosedTime: getEarliestClosedTime(closedApps)
                };
              });

              const topSelected = [...hrStats].sort((a,b) => {
                if (b.totalSelected !== a.totalSelected) {
                  return b.totalSelected - a.totalSelected;
                }
                return (a.earliestSelectedTime || Infinity) - (b.earliestSelectedTime || Infinity);
              });
              const topClosers = [...hrStats].sort((a,b) => {
                if (b.totalClosed !== a.totalClosed) {
                  return b.totalClosed - a.totalClosed;
                }
                return (a.earliestClosedTime || Infinity) - (b.earliestClosedTime || Infinity);
              });
              const topSourcers = [...hrStats].sort((a,b) => {
                if (b.totalSourced !== a.totalSourced) {
                  return b.totalSourced - a.totalSourced;
                }
                return (a.earliestSourcedTime || Infinity) - (b.earliestSourcedTime || Infinity);
              });
              const branchLeaderboardStats = computeBranchLeaderboardStats(hrs, filteredLeaderboardApps, branchManagers, filteredClosedApps);
              const activeRangeSubtext = getActiveDateRangeSubtext(leaderboardDateFilter, leaderboardCustomMonth);
              
              return (
                <div style={{ marginTop: '2.5rem' }}>
                  {/* Process Filter Toggle Bar (All | Regular Process | Training Process) */}
                  <div style={{
                    marginBottom: '0.85rem',
                    background: '#ffffff',
                    padding: '10px 16px',
                    borderRadius: '14px',
                    border: '1.5px solid #e2e8f0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap'
                  }}>
                    <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1e293b' }}>
                      📌 Process Type:
                    </span>
                    {[
                      { id: 'all', label: `All (${dateFilteredLeaderboardApps.length})`, activeBg: '#1e293b' },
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
                            fontSize: '0.82rem',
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

                  {/* Leadership Boards Time Range Filter Bar */}
                  <div style={{
                    marginBottom: '1.25rem',
                    background: '#ffffff',
                    padding: '12px 18px',
                    borderRadius: '16px',
                    border: '1.5px solid #e2e8f0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        🏆 Leaderboard Period:
                      </span>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {LEADERBOARD_DATE_FILTERS.map(f => {
                          const isActive = leaderboardDateFilter === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setLeaderboardDateFilter(f.id)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '20px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                border: isActive ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                                background: isActive ? '#eff6ff' : '#ffffff',
                                color: isActive ? '#1d4ed8' : '#475569',
                                boxShadow: isActive ? '0 2px 4px rgba(37,99,235,0.15)' : 'none',
                                transition: 'all 0.15s ease',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}
                            >
                              <span>{f.icon}</span>
                              <span>{f.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {leaderboardDateFilter === 'month_wise' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>Month:</span>
                          <select
                            value={leaderboardCustomMonth}
                            onChange={(e) => setLeaderboardCustomMonth(e.target.value)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              border: '1.5px solid #2563eb',
                              background: '#ffffff',
                              color: '#1e293b',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            {getRecentMonthOptions(12).map(opt => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#2563eb', background: '#eff6ff', padding: '4px 10px', borderRadius: '12px' }}>
                        {activeRangeSubtext}
                      </div>
                    </div>
                  </div>

                  {/* 3 Leaderboard Cards Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                    {/* Card 1: Branch Top Applications Received Card */}
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                      <div style={{ marginBottom: '1.25rem' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                          🏢 Branch Top Applications <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>({branchLeaderboardStats.length} Branches)</span>
                        </h3>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>
                          {activeRangeSubtext} • Click branch to view candidates
                        </p>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '520px', overflowY: 'auto', paddingRight: '6px' }}>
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

                          return (
                            <div
                              key={branch.branch || idx}
                              onClick={() => {
                                setActiveTab('applications');
                                setAppBranchFilter(branch.branch.toLowerCase());
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '14px 16px',
                                background: cardGradient,
                                borderRadius: '16px',
                                border: '1px solid rgba(255, 255, 255, 0.18)',
                                boxShadow: cardShadow,
                                cursor: 'pointer',
                                transition: 'all 0.25s ease',
                                userSelect: 'none',
                                color: '#ffffff'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-3px) scale(1.01)';
                                e.currentTarget.style.boxShadow = '0 10px 24px rgba(0, 0, 0, 0.25)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                                e.currentTarget.style.boxShadow = cardShadow;
                              }}
                              title={`Click to view all ${branch.totalSourced || 0} applications for ${branch.branch} branch`}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{ position: 'relative', flexShrink: 0 }}>
                                  <div style={{
                                    width: '50px',
                                    height: '50px',
                                    borderRadius: '50%',
                                    border: '2.5px solid rgba(255, 255, 255, 0.9)',
                                    background: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    overflow: 'hidden',
                                    padding: '2px',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.25)'
                                  }}>
                                    <img src="/logos/fic_branch_logo.png" alt="FIC Branch" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                  </div>
                                  {isScored && (
                                    <div style={{
                                      position: 'absolute',
                                      bottom: '-3px',
                                      right: '-4px',
                                      minWidth: '22px',
                                      height: '22px',
                                      padding: '0 5px',
                                      borderRadius: '11px',
                                      background: badgeBg,
                                      color: '#ffffff',
                                      fontSize: '0.68rem',
                                      fontWeight: '900',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      border: '2px solid #ffffff',
                                      boxShadow: '0 2px 5px rgba(0,0,0,0.3)'
                                    }}>
                                      #{idx + 1}
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <div style={{ fontWeight: '800', color: '#ffffff', fontSize: '1.08rem', textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>
                                    {branch.branch}
                                  </div>
                                  <div style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span>👥 {branch.hrCount} HRs</span>
                                    <span>•</span>
                                    <span style={{
                                      background: 'rgba(255, 255, 255, 0.22)',
                                      padding: '2px 8px',
                                      borderRadius: '10px',
                                      color: '#ffffff',
                                      fontWeight: '700'
                                    }}>
                                      🏆 {branch.totalClosed || 0} Closed
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div style={{
                                textAlign: 'center',
                                background: 'rgba(255, 255, 255, 0.2)',
                                backdropFilter: 'blur(6px)',
                                border: '1px solid rgba(255, 255, 255, 0.35)',
                                padding: '6px 14px',
                                borderRadius: '12px',
                                minWidth: '55px',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                              }}>
                                <div style={{
                                  fontWeight: '900',
                                  fontSize: '1.35rem',
                                  color: '#ffffff',
                                  lineHeight: 1.1
                                }}>
                                  {branch.totalSourced || 0}
                                </div>
                                <div style={{ fontSize: '0.66rem', fontWeight: 800, color: 'rgba(255, 255, 255, 0.9)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                  applied
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Separate Team Leaders Card (This Week: Mon - Sat + TL History) */}
                    <TeamLeadersLeaderboardCard
                      hrs={hrs}
                      hrStats={hrStats}
                      teamLeaders={teamLeaders}
                      activeRangeSubtext={activeRangeSubtext}
                      processFilter={leaderboardProcessFilter}
                      API_URL={API_URL}
                      isAdmin={true}
                      onRefresh={fetchAllData}
                    />

                    {/* Last Week Top Performers Card (Admin chooses 1 per branch, name only) */}
                    <LastWeekTopPerformersCard
                      API_URL={API_URL}
                      hrs={hrs}
                      branchManagers={branchManagers}
                      isAdmin={true}
                      processFilter={leaderboardProcessFilter}
                      onSelectHr={(hr) => handleOpenHrCandidates(hr, 'all')}
                    />

                    {/* Card 2: Top Sourcers Card */}
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                      <div style={{ marginBottom: '1.25rem' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                          🚀 Top Applications Received <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>({topSourcers.length} HRs)</span>
                        </h3>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>
                          {activeRangeSubtext} • Click HR to view candidates
                        </p>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '358px', overflowY: 'auto', paddingRight: '6px' }}>
                        {topSourcers.map((hr, idx) => {
                          const isScored = Number(hr.totalSourced || 0) > 0;
                          return (
                            <div
                              key={hr.id || idx}
                              onClick={() => handleOpenHrCandidates(hr, 'all')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 14px',
                                background: '#f8fafc',
                                borderRadius: '12px',
                                border: '1px solid #f1f5f9',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                userSelect: 'none'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#eff6ff';
                                e.currentTarget.style.borderColor = '#bfdbfe';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(37, 99, 235, 0.08)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#f8fafc';
                                e.currentTarget.style.borderColor = '#f1f5f9';
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                              }}
                              title={`Click to view candidates of ${hr.name}`}
                            >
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
                                  <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '1rem' }}>{hr.name}</div>
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '500' }}>{hr.referralCode}</div>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <div style={{ fontWeight: '800', color: isScored ? '#2563eb' : '#94a3b8', fontSize: '1.25rem' }}>
                                  {hr.totalSourced || 0}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Card 3: Top Selected Card (Selected Only) */}
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                      <div style={{ marginBottom: '1.25rem' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                          🏆 Top Selected <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>({topSelected.length} HRs - Selected Only)</span>
                        </h3>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>
                          {activeRangeSubtext} • Click HR to view selected candidates
                        </p>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '358px', overflowY: 'auto', paddingRight: '6px' }}>
                        {topSelected.map((hr, idx) => {
                          const isScored = Number(hr.totalSelected || 0) > 0;
                          return (
                            <div
                              key={`sel-${hr.id || idx}`}
                              onClick={() => handleOpenHrCandidates(hr, 'selected')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 14px',
                                background: '#f8fafc',
                                borderRadius: '12px',
                                border: '1px solid #f1f5f9',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                userSelect: 'none'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#eff6ff';
                                e.currentTarget.style.borderColor = '#bfdbfe';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(37, 99, 235, 0.08)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#f8fafc';
                                e.currentTarget.style.borderColor = '#f1f5f9';
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                              }}
                              title={`Click to view Selected candidates of ${hr.name}`}
                            >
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
                                  <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '1rem' }}>{hr.name}</div>
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                    <span>{hr.referralCode}</span>
                                    {Number(hr.agentSelected || 0) > 0 && (
                                      <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '1px 6px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700 }}>
                                        Direct: {hr.directSelected || 0} • Agent: {hr.agentSelected} • Total: {hr.totalSelected}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <div style={{ fontWeight: '800', color: isScored ? '#2563eb' : '#94a3b8', fontSize: '1.25rem' }}>
                                  {hr.totalSelected || 0}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Card 4: Top Closers Card (Joined & Closed Only) */}
                    <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
                      <div style={{ marginBottom: '1.25rem' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                          🤝 Top Closers <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>({topClosers.length} HRs - Joined & Closed)</span>
                        </h3>
                        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>
                          {activeRangeSubtext} • Click HR to view closed candidates
                        </p>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '358px', overflowY: 'auto', paddingRight: '6px' }}>
                        {topClosers.map((hr, idx) => {
                          const isScored = Number(hr.totalClosed || 0) > 0;
                          return (
                            <div
                              key={hr.id || idx}
                              onClick={() => handleOpenHrCandidates(hr, 'closed')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 14px',
                                background: '#f8fafc',
                                borderRadius: '12px',
                                border: '1px solid #f1f5f9',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                userSelect: 'none'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#ecfdf5';
                                e.currentTarget.style.borderColor = '#a7f3d0';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.08)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#f8fafc';
                                e.currentTarget.style.borderColor = '#f1f5f9';
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                              }}
                              title={`Click to view Closed / Joined candidates of ${hr.name}`}
                            >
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
                                  <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '1rem' }}>{hr.name}</div>
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                    <span>{hr.referralCode}</span>
                                    {Number(hr.agentClosed || 0) > 0 && (
                                      <span style={{ background: '#faf5ff', color: '#7c3aed', border: '1px solid #ddd6fe', padding: '1px 7px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700 }}>
                                        🤝 Direct: {hr.directClosed || 0} • Agent: {hr.agentClosed} • Total: {hr.totalClosed}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <div style={{ fontWeight: '800', color: isScored ? '#059669' : '#94a3b8', fontSize: '1.25rem' }}>
                                  {hr.totalClosed || 0}
                                </div>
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

            {/* Bank Cards Grid */}
            <div style={{ marginTop: '2.5rem', marginBottom: '2rem' }}>
              <div style={{ marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🏦</span> Select a Bank to View Candidates
                </h2>
                <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
                  Click on any bank card below to view applicant details with full admin controls, interviews, and status updates.
                </p>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                gap: '16px'
              }}>
                {adminBankGroups.map(bank => {
                  const gradientBg = getBankBrandGradient(bank.bankName);
                  const shadowClr = getBankShadowColor(bank.bankName);

                  return (
                    <div
                      key={bank.bankName}
                      onClick={() => {
                        setSelectedBankForDashboard(bank.bankName);
                        setSelectedBankJobRole(null);
                        setDashboardBankStatusFilter('all');
                        setDashboardBankSearch('');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      style={{
                        background: gradientBg,
                        border: '1.5px solid rgba(255, 255, 255, 0.18)',
                        borderRadius: '20px',
                        padding: '1.35rem',
                        cursor: 'pointer',
                        position: 'relative',
                        overflow: 'hidden',
                        transition: 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
                        boxShadow: `0 8px 24px ${shadowClr}, inset 0 1px 0 rgba(255,255,255,0.18)`
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.transform = 'translateY(-4px) scale(1.015)';
                        e.currentTarget.style.boxShadow = `0 16px 36px ${shadowClr}, inset 0 1px 0 rgba(255,255,255,0.25)`;
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.transform = 'none';
                        e.currentTarget.style.boxShadow = `0 8px 24px ${shadowClr}, inset 0 1px 0 rgba(255,255,255,0.18)`;
                      }}
                    >
                      {/* Decorative Radial Lights */}
                      <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
                      <div style={{ position: 'absolute', bottom: '-20px', left: '30px', width: '80px', height: '80px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

                      {/* Bank Header */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1rem', position: 'relative', zIndex: 1 }}>
                        <img
                          src={bank.logo}
                          alt={bank.bankName}
                          onError={(e) => { e.currentTarget.src = '/logo.png'; }}
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '12px',
                            objectFit: 'contain',
                            background: '#ffffff',
                            padding: '5px',
                            border: '1px solid rgba(255, 255, 255, 0.4)',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                            flexShrink: 0
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#ffffff', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {bank.bankName}
                          </h3>
                          <span style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.85)' }}>Banking Partner</span>
                        </div>
                        <div style={{
                          background: 'rgba(255, 255, 255, 0.2)',
                          color: '#ffffff',
                          border: '1px solid rgba(255, 255, 255, 0.3)',
                          backdropFilter: 'blur(4px)',
                          padding: '5px 12px',
                          borderRadius: '20px',
                          fontSize: '0.82rem',
                          fontWeight: 800,
                          whiteSpace: 'nowrap'
                        }}>
                          {bank.totalCount} Applied
                        </div>
                      </div>

                      {/* Status Pills */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '1.25rem', position: 'relative', zIndex: 1 }}>
                        <span style={{ fontSize: '0.75rem', background: 'rgba(254, 240, 138, 0.22)', color: '#fef08a', border: '1px solid rgba(254, 240, 138, 0.35)', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
                          ⏳ Processing: {bank.processing}
                        </span>
                        <span style={{ fontSize: '0.75rem', background: 'rgba(233, 213, 255, 0.22)', color: '#e9d5ff', border: '1px solid rgba(233, 213, 255, 0.35)', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
                          📅 Interview: {bank.interview}
                        </span>
                        <span style={{ fontSize: '0.75rem', background: 'rgba(187, 247, 208, 0.25)', color: '#bbf7d0', border: '1px solid rgba(187, 247, 208, 0.4)', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                          ✓ Selected: {bank.selected}
                        </span>
                        <span style={{ fontSize: '0.75rem', background: 'rgba(134, 239, 172, 0.25)', color: '#86efac', border: '1px solid rgba(134, 239, 172, 0.4)', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                          🔒 Closed: {bank.closed || 0}
                        </span>
                        {bank.rejected > 0 && (
                          <span style={{ fontSize: '0.75rem', background: 'rgba(254, 202, 202, 0.2)', color: '#fecaca', border: '1px solid rgba(254, 202, 202, 0.35)', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
                            ✕ Rejected: {bank.rejected}
                          </span>
                        )}
                      </div>

                      {/* Action Link */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '0.85rem',
                        borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        position: 'relative',
                        zIndex: 1
                      }}>
                        <span>View Candidates & Status</span>
                        <div style={{
                          background: 'rgba(255, 255, 255, 0.2)',
                          borderRadius: '50%',
                          width: '26px',
                          height: '26px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <ChevronRight size={16} color="#ffffff" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

        {activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>Category Management</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Add, edit, and organize candidate job category domains.</p>
              </div>
              <button className="btn-primary" onClick={() => { setCategoryToEdit(null); setCategoryModalOpen(true); }}>
                <Plus size={16} /> Add Category
              </button>
            </div>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Category Name</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map(cat => (
                    <tr key={cat.id}>
                      <td style={{ fontWeight: 700 }}>{cat.name}</td>
                      <td>{cat.description || '-'}</td>
                      <td>{getStatusBadge(cat.status)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px' }}
                            onClick={() => { setCategoryToEdit(cat); setCategoryModalOpen(true); }}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px', color: '#ef4444' }}
                            onClick={() => handleDeleteCategory(cat.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'payments' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>Payment Transactions</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Track candidate application fees and manual approvals.</p>
              </div>
              <div>
                <button
                  onClick={exportPaymentsToCSV}
                  style={{
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 2px 4px rgba(16, 185, 129, 0.25)',
                    transition: 'all 0.2s'
                  }}
                  title="Download payment transactions as an Excel sheet (CSV)"
                >
                  <Download size={16} /> Download Excel Sheet
                </button>
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '8px', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                onClick={() => setPaymentSubTab('success')}
                style={{
                  padding: '7px 14px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', border: 'none',
                  background: paymentSubTab === 'success' ? '#059669' : '#f1f5f9',
                  color: paymentSubTab === 'success' ? 'white' : '#475569',
                }}
              >
                Payment Transactions
              </button>
              <button
                onClick={() => setPaymentSubTab('pending')}
                style={{
                  padding: '7px 14px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', border: 'none',
                  background: paymentSubTab === 'pending' ? '#ea580c' : '#f1f5f9',
                  color: paymentSubTab === 'pending' ? 'white' : '#475569',
                }}
              >
                Payment Pending
              </button>

              <button
                onClick={handleSyncRazorpay}
                disabled={syncingRazorpay}
                style={{
                  marginLeft: 'auto',
                  padding: '7px 16px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: syncingRazorpay ? 'not-allowed' : 'pointer',
                  border: '1px solid #0284c7',
                  background: '#0284c7',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 4px rgba(2, 132, 199, 0.2)'
                }}
                title="Automatically verify and move paid Razorpay applications to successful"
              >
                <RefreshCw size={14} className={syncingRazorpay ? 'animate-spin' : ''} />
                {syncingRazorpay ? 'Checking Razorpay...' : 'Sync with Razorpay'}
              </button>
            </div>
            
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th style={{ width: '50px', textAlign: 'center' }}>S.No</th>
                    <th>Date</th>
                    <th>Candidate</th>
                    <th>Job Applied</th>
                    <th>HR Ref</th>
                    <th>Amount</th>
                    <th>Payment ID</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.filter(app => !isEnquiryRecord(app) && getAppPaymentAmount(app) > 0 && (paymentSubTab === 'pending' ? app.status === 'Payment Pending' : app.status !== 'Payment Pending')).map((app, index) => (
                    <tr key={app.id}>
                      <td style={{ fontWeight: 700, color: '#64748b', textAlign: 'center', fontSize: '0.88rem', width: '50px' }}>
                        {index + 1}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>
                          {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-GB') : '-'}
                        </div>
                        {app.appliedAt && (
                          <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                            <Clock size={11} color="#94a3b8" />
                            {new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                          </div>
                        )}
                      </td>
                      <td>
                        <strong>{app.candidateName}</strong><br/>
                        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{app.candidateMobile}</span>
                      </td>
                      <td>{app.jobTitle}</td>
                      <td>
                        {app.referredBy ? (() => {
                          const refCode = String(app.referredBy || '').trim().toLowerCase();
                          const agentObj = (allAgents || []).find(a => String(a.referralCode || '').trim().toLowerCase() === refCode);
                          const hrObj = hrs.find(h => String(h.referralCode || '').trim().toLowerCase() === refCode);
                          const isAgent = Boolean(agentObj || app.isPartnerReferral || app.partnerName || refCode.startsWith('ag-'));
                          const parentHr = agentObj ? (hrs.find(h => String(h.id || h._id) === String(agentObj.parentHrId)) || hrs.find(h => Array.isArray(h.agentCodes) && h.agentCodes.map(c => String(c).toLowerCase()).includes(refCode))) : null;
                          const hrNameToShow = parentHr ? parentHr.name : (app.referringHrName && app.referringHrName !== app.referredBy && app.referringHrName !== 'Direct' ? app.referringHrName : null);
                          const agentNameToShow = agentObj ? agentObj.name : (app.partnerName || (isAgent ? 'Unknown Agent' : 'Unknown HR'));

                          return (
                            <div>
                              <div style={{ fontWeight: 600, color: '#2563eb', fontSize: '0.85rem' }}>
                                <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, marginRight: '4px' }}>
                                  {isAgent ? 'Partner:' : 'HR:'}
                                </span>
                                {isAgent ? agentNameToShow : (hrObj ? hrObj.name : (app.referringHrName || app.hrName || 'Unknown HR'))}
                              </div>
                              {isAgent && hrNameToShow && (
                                <div style={{ fontSize: '0.74rem', color: '#4f46e5', fontWeight: 600, marginTop: '1px' }}>
                                  HR: {hrNameToShow}
                                </div>
                              )}
                              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{app.referredBy}</div>
                            </div>
                          );
                        })() : <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontStyle: 'italic' }}>Direct</span>}
                      </td>
                      <td>₹{getAppPaymentAmount(app)}</td>
                      <td><span style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{app.paymentId || 'N/A'}</span></td>
                      <td>
                        <span className={`status-badge ${app.status === 'Payment Pending' ? 'pending' : 'active'}`}>
                          {app.status === 'Payment Pending' ? 'Pending' : 'Success'}
                        </span>
                      </td>
                      <td>
                        {app.status === 'Payment Pending' ? (
                          <button 
                            className="btn-primary" 
                            style={{ padding: '6px 12px', fontSize: '0.85rem', display: 'flex', gap: '4px', alignItems: 'center' }}
                            onClick={() => handleApprovePayment(app)}
                          >
                            <CheckCircle size={14} /> Approve
                          </button>
                        ) : (
                          <span style={{ color: '#10b981', fontSize: '0.85rem', display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <Check size={14} /> Approved
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {applications.filter(app => !isEnquiryRecord(app) && getAppPaymentAmount(app) > 0 && (paymentSubTab === 'pending' ? app.status === 'Payment Pending' : app.status !== 'Payment Pending')).length === 0 && (
                    <tr>
                      <td colSpan="9" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        No {paymentSubTab} payment records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'companies' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>Company Management</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Add hiring partner companies and arrange display order (1, 2, 3...) for website and mobile app.</p>
              </div>
              <button className="btn-primary" onClick={() => { setCompanyToEdit(null); setCompanyModalOpen(true); }}>
                <Plus size={16} /> Add Company
              </button>
            </div>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th style={{ width: '90px' }}>Order #</th>
                    <th>Logo</th>
                    <th>Company Name</th>
                    <th>Category</th>
                    <th>Website</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[...companies]
                    .sort((a, b) => (Number(a.displayOrder ?? 99) - Number(b.displayOrder ?? 99)) || (a.name || '').localeCompare(b.name || ''))
                    .map(comp => {
                    const cat = categories.find(c => c.id === comp.categoryId);
                    return (
                      <tr key={comp.id}>
                        <td style={{ width: '90px' }}>
                          <input
                            type="number"
                            min="1"
                            defaultValue={comp.displayOrder ?? 99}
                            key={`${comp.id}_${comp.displayOrder}`}
                            onBlur={(e) => {
                              const val = e.target.value;
                              if (val && Number(val) !== comp.displayOrder) {
                                handleQuickUpdateCompanyOrder(comp.id, val);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.target.blur();
                              }
                            }}
                            style={{
                              width: '56px',
                              padding: '5px 8px',
                              borderRadius: '6px',
                              border: '1.5px solid #cbd5e1',
                              fontWeight: 700,
                              textAlign: 'center',
                              fontSize: '0.9rem',
                              color: '#1e293b',
                              backgroundColor: '#f8fafc'
                            }}
                            title="Edit order number (e.g. 1, 2, 3). Press Enter or click outside to save"
                          />
                        </td>
                        <td>
                          {comp.logo ? (
                            <img src={comp.logo} alt={comp.name} style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'contain', backgroundColor: '#ffffff', padding: '2px', border: '1px solid #e2e8f0' }} />
                          ) : (
                            <Building2 size={24} color="#94a3b8" />
                          )}
                        </td>
                        <td style={{ fontWeight: 700 }}>
                          <div>{comp.name}</div>
                          {Array.isArray(comp.galleryPhotos) && comp.galleryPhotos.length > 0 && (
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2563eb', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '1px 7px', borderRadius: '999px', display: 'inline-block', marginTop: '3px' }}>
                              📸 {comp.galleryPhotos.length} Photos
                            </span>
                          )}
                        </td>
                        <td>{cat ? cat.name : 'Uncategorized'}</td>
                        <td>
                          {comp.website ? (
                            <a href={comp.website} target="_blank" rel="noreferrer" style={{ color: '#2563eb', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              Visit <ExternalLink size={12} />
                            </a>
                          ) : '-'}
                        </td>
                        <td>{getStatusBadge(comp.status)}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              className="btn-secondary"
                              style={{ padding: '4px 8px' }}
                              onClick={() => { setCompanyToEdit(comp); setCompanyModalOpen(true); }}
                              title="Edit Company Details & Order"
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              className="btn-secondary"
                              style={{ padding: '4px 8px', color: '#ef4444' }}
                              onClick={() => handleDeleteCompany(comp.id)}
                              title="Delete Company"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'jobs' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>Dynamic Job Openings</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Create, publish, and configure requirements for recruitment posts.</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setFicOfferModalOpen(true)}
                  style={{
                    background: 'linear-gradient(135deg, #ea580c, #c2410c)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '9px 16px',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    boxShadow: '0 4px 12px rgba(234, 88, 12, 0.25)'
                  }}
                >
                  <Gift size={16} /> FIC Training Offers ({jobs.filter(j => j.ficTrainingOfferEnabled && j.ficTrainingOfferFee).length})
                </button>
                <button className="btn-primary" onClick={() => { setJobToEdit(null); setJobModalOpen(true); }}>
                  <Plus size={16} /> Create New Job
                </button>
              </div>
            </div>

            {/* Admin-Only Manipal / Cracket Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '1rem' }}>
              {[
                { id: 'all', label: `All Jobs (${jobs.length})`, activeBg: '#0f172a' },
                { id: 'Manipal', label: `🏛️ Manipal (${jobs.filter(j => String(j.adminProcessTag || '').toLowerCase() === 'manipal').length})`, activeBg: '#1d4ed8' },
                { id: 'Cracket', label: `⚡ Cracket (${jobs.filter(j => ['cracket', 'crackit'].includes(String(j.adminProcessTag || '').toLowerCase())).length})`, activeBg: '#7c3aed' },
                { id: 'unset', label: `Not Set (${jobs.filter(j => !j.adminProcessTag).length})`, activeBg: '#475569' }
              ].map((t) => {
                const active = adminJobTagFilter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAdminJobTagFilter(t.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '999px',
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      border: active ? 'none' : '1px solid #cbd5e1',
                      background: active ? t.activeBg : '#ffffff',
                      color: active ? '#ffffff' : '#334155'
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                🔒 Admin-only tag (Hidden from HR &amp; Candidates)
              </span>
            </div>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Job Title</th>
                    <th>Company</th>
                    <th>Category</th>
                    <th>Admin Tag 🔒</th>
                    <th>Location</th>
                    <th>Salary</th>
                    <th>Openings</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs
                    .filter((job) => {
                      const tag = String(job.adminProcessTag || '').trim().toLowerCase();
                      if (adminJobTagFilter === 'Manipal') return tag === 'manipal';
                      if (adminJobTagFilter === 'Cracket') return tag === 'cracket' || tag === 'crackit';
                      if (adminJobTagFilter === 'unset') return !tag;
                      return true;
                    })
                    .map(job => (
                    <tr key={job.id}>
                      <td style={{ fontWeight: 700, color: '#0f172a' }}>{job.title}</td>
                      <td>{job.companyName}</td>
                      <td><span style={{ color: '#2563eb', fontWeight: 600 }}>{job.categoryName}</span></td>
                      <td>
                        <select
                          value={job.adminProcessTag || ''}
                          onChange={async (e) => {
                            const nextTag = e.target.value;
                            try {
                              setJobs(prev => prev.map(j => j.id === job.id ? { ...j, adminProcessTag: nextTag } : j));
                              await fetch(`${API_URL}/api/jobs/${job.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ adminProcessTag: nextTag })
                              });
                            } catch (err) {
                              console.error('Error updating admin process tag:', err);
                            }
                          }}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            border: job.adminProcessTag === 'Manipal' ? '1.5px solid #2563eb' : job.adminProcessTag === 'Cracket' ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                            background: job.adminProcessTag === 'Manipal' ? '#eff6ff' : job.adminProcessTag === 'Cracket' ? '#f5f3ff' : '#f8fafc',
                            color: job.adminProcessTag === 'Manipal' ? '#1d4ed8' : job.adminProcessTag === 'Cracket' ? '#6d28d9' : '#64748b',
                            outline: 'none'
                          }}
                        >
                          <option value="">Not Set</option>
                          <option value="Manipal">🏛️ Manipal</option>
                          <option value="Cracket">⚡ Cracket</option>
                        </select>
                      </td>
                      <td>{job.location}</td>
                      <td style={{ color: '#047857', fontWeight: 600 }}>{job.salary}</td>
                      <td style={{ fontWeight: 700 }}>{job.openings}</td>
                      <td>
                        <select
                          value={job.status || 'Active'}
                          onChange={async (e) => {
                            const newStatus = e.target.value;
                            try {
                              setJobs(prev => prev.map(j => j.id === job.id ? { ...j, status: newStatus } : j));
                              await fetch(`${API_URL}/api/jobs/${job.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: newStatus })
                              });
                              fetchAllData();
                            } catch (err) {
                              console.error('Error updating job status:', err);
                            }
                          }}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            border: (job.status || '').toLowerCase() === 'hold on' ? '1.5px solid #f59e0b' : (job.status || '').toLowerCase() === 'active' ? '1.5px solid #10b981' : '1.5px solid #cbd5e1',
                            background: (job.status || '').toLowerCase() === 'hold on' ? '#fef3c7' : (job.status || '').toLowerCase() === 'active' ? '#ecfdf5' : '#f8fafc',
                            color: (job.status || '').toLowerCase() === 'hold on' ? '#92400e' : (job.status || '').toLowerCase() === 'active' ? '#047857' : '#475569',
                            outline: 'none'
                          }}
                        >
                          <option value="Active">Active</option>
                          <option value="Hold On">⏸️ Hold On</option>
                          <option value="Draft">Draft</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn-secondary"
                            style={{
                              padding: '4px 8px',
                              background: copiedJobId === job.id ? '#ecfdf5' : '#f8fafc',
                              color: copiedJobId === job.id ? '#059669' : '#2563eb',
                              borderColor: copiedJobId === job.id ? '#a7f3d0' : '#cbd5e1'
                            }}
                            onClick={() => handleCopyJobLink(job.id)}
                            title={copiedJobId === job.id ? "Copied!" : "Copy Direct Job Link"}
                          >
                            {copiedJobId === job.id ? <Check size={14} /> : <Copy size={14} />}
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px', color: '#16a34a', borderColor: '#bbf7d0', background: '#f0fdf4' }}
                            onClick={() => handleWhatsAppShareJob(job)}
                            title="Share on WhatsApp"
                          >
                            <Send size={14} />
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px', color: '#64748b' }}
                            onClick={() => window.open(`${candidatePortalBaseUrl}/?job=${job.id}`, '_blank')}
                            title="Preview Candidate View"
                          >
                            <ExternalLink size={14} />
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px' }}
                            onClick={() => { setJobToEdit(job); setJobModalOpen(true); }}
                            title="Edit Job"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px', color: '#ef4444' }}
                            onClick={() => handleDeleteJob(job.id)}
                            title="Delete Job"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'enquiries' && (
          <div className="fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a', margin: 0 }}>Enquiries ({enquiryApplications.length})</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '4px 0 0' }}>Zero-fee candidate enquiries submitted via HR QR Codes &amp; Enquiry Links.</p>
              </div>
              <input
                type="text"
                placeholder="Search candidate, mobile, bank, role, or HR..."
                value={enquirySearch}
                onChange={(e) => setEnquirySearch(e.target.value)}
                style={{ minWidth: '260px', padding: '9px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
              />
            </div>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Contact</th>
                    <th>Bank / Program &amp; Role</th>
                    <th>Referred By</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {enquiryApplications
                    .filter((app) => {
                      const q = enquirySearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (app.candidateName || '').toLowerCase().includes(q) ||
                        (app.candidateMobile || '').toLowerCase().includes(q) ||
                        (app.companyName || '').toLowerCase().includes(q) ||
                        (app.jobTitle || '').toLowerCase().includes(q) ||
                        (app.referredBy || '').toLowerCase().includes(q)
                      );
                    })
                    .map((app) => (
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
                        <td><span className="badge badge-blue">{app.referredBy || 'Direct'}</span></td>
                        <td style={{ fontSize: '0.82rem', color: '#475569' }}>
                          {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}
                        </td>
                        <td>
                          <span className="badge" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>Enquiry</span>
                        </td>
                      </tr>
                    ))}
                  {enquiryApplications.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                        No enquiries submitted yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'applications' && (
          <div>
            {/* Desktop Controls (Hidden on Mobile) */}
            <div className="applications-desktop-controls">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>Applications Pipeline</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Review candidate profiles, change status, and schedule interview rounds.</p>
              </div>
              {currentUser?.role === 'admin' && (
                <button
                  className="btn-primary"
                  onClick={() => setManualAppModalOpen(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    background: 'linear-gradient(135deg, #1e293b, #0f172a)',
                    border: '1px solid #3b82f6',
                    padding: '9px 18px',
                    fontSize: '0.875rem'
                  }}
                >
                  <UserPlus size={16} /> Add Application (Manual)
                </button>
              )}
            </div>

            {/* Dynamic Location / Branch Filter Pills */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '1rem', flexWrap: 'wrap', alignItems: 'center', background: '#f8fafc', padding: '10px 14px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginRight: '4px' }}>
                📍 Filter Branch:
              </span>
              <button
                onClick={() => setAppBranchFilter('all')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: appBranchFilter === 'all' ? '#0f172a' : '#fff',
                  color: appBranchFilter === 'all' ? 'white' : '#475569',
                  boxShadow: appBranchFilter === 'all' ? '0 2px 4px rgba(15,23,42,0.2)' : '0 1px 2px rgba(0,0,0,0.05)',
                  transition: 'all 0.2s'
                }}
              >
                All Branches ({validApplications.length})
              </button>

              {availableBranches.map((b) => {
                const isActive = appBranchFilter === b.key;
                const count = branchCountsMap[b.key] || 0;
                return (
                  <button
                    key={b.key}
                    onClick={() => setAppBranchFilter(b.key)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: 'none',
                      background: isActive ? '#2563eb' : '#fff',
                      color: isActive ? 'white' : '#1e293b',
                      boxShadow: isActive ? '0 4px 6px -1px rgba(37,99,235,0.3)' : '0 1px 2px rgba(0,0,0,0.05)',
                      transition: 'all 0.2s'
                    }}
                  >
                    📍 {b.label} ({count})
                  </button>
                );
              })}

              <button
                onClick={() => setAppBranchFilter('agent')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: appBranchFilter === 'agent' ? '1px solid #7c3aed' : '1px solid #e9d5ff',
                  background: appBranchFilter === 'agent' ? '#7c3aed' : '#fff',
                  color: appBranchFilter === 'agent' ? 'white' : '#6b21a8',
                  boxShadow: appBranchFilter === 'agent' ? '0 4px 6px -1px rgba(124,58,237,0.35)' : '0 1px 2px rgba(0,0,0,0.05)',
                  transition: 'all 0.2s',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>🤝</span> Agent ({agentAppCount})
              </button>
            </div>

            {/* Quick Date Filter Pills (Cascading: Scoped to currently selected branch) */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                onClick={() => setAppDateFilter('all')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: appDateFilter === 'all' ? '#2563eb' : '#f1f5f9',
                  color: appDateFilter === 'all' ? 'white' : '#475569',
                  transition: 'all 0.2s'
                }}
              >
                All Applications ({branchScopedApplications.length})
              </button>

              <button
                onClick={() => setAppDateFilter('today')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: appDateFilter === 'today' ? '#059669' : '#ecfdf5',
                  color: appDateFilter === 'today' ? 'white' : '#047857',
                  transition: 'all 0.2s',
                  boxShadow: appDateFilter === 'today' ? '0 4px 6px -1px rgba(5,150,105,0.3)' : 'none'
                }}
              >
                📅 Today ({todayAppCount})
              </button>

              <button
                onClick={() => setAppDateFilter('yesterday')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: appDateFilter === 'yesterday' ? '#d97706' : '#fffbeb',
                  color: appDateFilter === 'yesterday' ? 'white' : '#b45309',
                  transition: 'all 0.2s',
                  boxShadow: appDateFilter === 'yesterday' ? '0 4px 6px -1px rgba(217,119,6,0.3)' : 'none'
                }}
              >
                📅 Yesterday ({yesterdayAppCount})
              </button>

              <button
                onClick={() => setAppDateFilter('last7')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: appDateFilter === 'last7' ? '#7c3aed' : '#f5f3ff',
                  color: appDateFilter === 'last7' ? 'white' : '#6d28d9',
                  transition: 'all 0.2s'
                }}
              >
                🗓️ Last 7 Days ({last7DaysAppCount})
              </button>

              <button
                onClick={() => setAppDateFilter('thisMonth')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: appDateFilter === 'thisMonth' ? '#0891b2' : '#ecfeff',
                  color: appDateFilter === 'thisMonth' ? 'white' : '#0e7490',
                  transition: 'all 0.2s'
                }}
              >
                📆 This Month ({thisMonthAppCount})
              </button>

              <button
                onClick={() => setAppDateFilter('custom')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: appDateFilter === 'custom' ? '#0284c7' : '#f0f9ff',
                  color: appDateFilter === 'custom' ? 'white' : '#0369a1',
                  transition: 'all 0.2s',
                  boxShadow: appDateFilter === 'custom' ? '0 4px 6px -1px rgba(2,132,199,0.3)' : 'none'
                }}
              >
                📑 Custom Range {appDateFilter === 'custom' && (appCustomStartDate || appCustomEndDate) ? `(${customAppCount})` : ''}
              </button>
            </div>

            {/* Custom Date Range Picker (Bank Statement Style) */}
            {appDateFilter === 'custom' && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '1.25rem',
                padding: '10px 16px',
                background: '#f0f9ff',
                border: '1px solid #bae6fd',
                borderRadius: '12px',
                flexWrap: 'wrap'
              }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0369a1', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  📑 Bank Statement Range:
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>From Date:</label>
                  <input
                    type="date"
                    value={appCustomStartDate}
                    onChange={(e) => setAppCustomStartDate(e.target.value)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.82rem',
                      outline: 'none',
                      background: 'white'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>To Date:</label>
                  <input
                    type="date"
                    value={appCustomEndDate}
                    onChange={(e) => setAppCustomEndDate(e.target.value)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.82rem',
                      outline: 'none',
                      background: 'white'
                    }}
                  />
                </div>
                {(appCustomStartDate || appCustomEndDate) && (
                  <button
                    onClick={() => {
                      setAppCustomStartDate('');
                      setAppCustomEndDate('');
                    }}
                    style={{
                      padding: '5px 10px',
                      fontSize: '0.75rem',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      background: '#fff',
                      color: '#64748b',
                      cursor: 'pointer'
                    }}
                  >
                    Clear Dates
                  </button>
                )}
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0284c7', marginLeft: 'auto' }}>
                  Total in Range: <strong>{customAppCount}</strong> applications
                </span>
              </div>
            )}

            {/* Search and Dropdown Filters Bar */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '1.25rem', background: '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>Search Candidate / App</label>
                <input
                  type="text"
                  placeholder="Search by Name, Phone, App ID..."
                  value={appSearchQuery}
                  onChange={e => setAppSearchQuery(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem', outline: 'none', background: 'white' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>
                  Filter By Status {selectedStatusList.length > 0 ? `(${selectedStatusList.length})` : ''}
                </label>
                {renderMultiStatusFilterDropdown(false)}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '4px', textTransform: 'uppercase' }}>Filter By HR Reference</label>
                <select
                  value={appHrFilter}
                  onChange={e => setAppHrFilter(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem', outline: 'none', background: 'white' }}
                >
                  <option value="all">All HR References</option>
                  <option value="direct">Direct (No HR)</option>
                  {hrs.map(h => (
                    <option key={h.id} value={h.referralCode}>
                      👤 {h.name} ({h.referralCode})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', flexWrap: 'wrap' }}>
                <button 
                  onClick={exportToCSV} 
                  className="btn-primary" 
                  style={{ flex: 1, minWidth: '105px', background: '#0f172a', border: 'none', padding: '9px 12px', display: 'flex', gap: '5px', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem' }}
                >
                  <Download size={15} /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportGroupedExcel}
                  title="Download Branch + Manipal/Cracket + Bank grouped Excel sheet with empty entry column"
                  style={{ flex: 1, minWidth: '105px', background: '#047857', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 10px', fontWeight: 700, display: 'flex', gap: '5px', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  📊 Excel Sheet
                </button>
                <button
                  type="button"
                  onClick={handleExportGroupedPdf}
                  title="Download Branch + Manipal/Cracket + Bank grouped PDF sheet with empty entry box"
                  style={{ flex: 1, minWidth: '95px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 10px', fontWeight: 700, display: 'flex', gap: '5px', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  📄 PDF Sheet
                </button>
              </div>
            </div>

            {(selectedStatusList.includes('Document Submission') || DOCUMENT_STAGE_STATUSES.some(st => selectedStatusList.includes(st))) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '1.25rem', background: '#ecfeff', border: '1px solid #67e8f9', borderRadius: '12px', padding: '10px 14px' }}>
                <button
                  type="button"
                  onClick={() => setAppStatusFilter('Document Submission')}
                  style={{
                    border: selectedStatusList.includes('Document Submission') ? '2px solid #0891b2' : '1px solid #67e8f9',
                    background: selectedStatusList.includes('Document Submission') ? '#0891b2' : '#ffffff',
                    color: selectedStatusList.includes('Document Submission') ? '#ffffff' : '#164e63',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  📄 Document Submitted ({docSubmissionCount})
                </button>
                <span style={{ color: '#0891b2', fontWeight: 800, fontSize: '0.8rem' }}>→</span>
                {DOCUMENT_STAGE_STATUSES.map(st => {
                  const active = selectedStatusList.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setAppStatusFilter(st)}
                      style={{
                        border: active ? '2px solid #0e7490' : '1px solid #a5f3fc',
                        background: active ? '#0e7490' : '#ffffff',
                        color: active ? '#ffffff' : '#0e7490',
                        borderRadius: '8px',
                        padding: '5px 10px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <span>{st}</span>
                      <span style={{ background: active ? 'rgba(255,255,255,0.22)' : '#cffafe', color: active ? '#fff' : '#155e75', padding: '1px 6px', borderRadius: '999px', fontWeight: 800 }}>
                        {docStageCounts[st] || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            </div>

            {/* Mobile-Only Header, Swipeable Date Chips & Compact Search (Visible on Mobile <= 768px, Hidden on Desktop) */}
            <div className="applications-mobile-controls">
              {/* Row 1: Header + Compact Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Applications
                  </h2>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '12px' }}>
                    {filteredApplications.length}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <button
                    onClick={exportToCSV}
                    style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 9px', fontSize: '0.73rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
                  >
                    <Download size={13} /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleExportGroupedExcel}
                    style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #6ee7b7', borderRadius: '8px', padding: '6px 9px', fontSize: '0.73rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '3px', cursor: 'pointer' }}
                  >
                    📊 XLS
                  </button>
                  <button
                    type="button"
                    onClick={handleExportGroupedPdf}
                    style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #93c5fd', borderRadius: '8px', padding: '6px 9px', fontSize: '0.73rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '3px', cursor: 'pointer' }}
                  >
                    📄 PDF
                  </button>
                  {currentUser?.role === 'admin' && (
                    <button
                      onClick={() => setManualAppModalOpen(true)}
                      style={{ background: '#0f172a', color: '#fff', border: 'none', borderRadius: '8px', padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
                    >
                      <UserPlus size={13} /> + Add
                    </button>
                  )}
                </div>
              </div>

              {/* Row 2: Swipeable Location / Branch Filter Chips (Dynamic from DB) */}
              <div style={{
                display: 'flex',
                gap: '6px',
                overflowX: 'auto',
                whiteSpace: 'nowrap',
                paddingBottom: '2px',
                marginTop: '6px',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none'
              }}>
                <button
                  onClick={() => {
                    setAppBranchFilter('all');
                    setAppBankFilter('all');
                    setAppHrFilter('all');
                    setBankPickerOpen(false);
                    setBranchDrillMode(null);
                  }}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    flexShrink: 0,
                    background: (appBranchFilter === 'all' && !isDirectoryGridOpen && branchDrillMode !== 'apps' && appBankFilter === 'all') ? '#0f172a' : '#f1f5f9',
                    color: (appBranchFilter === 'all' && !isDirectoryGridOpen && branchDrillMode !== 'apps' && appBankFilter === 'all') ? '#fff' : '#475569'
                  }}
                >
                  All ({validApplications.length})
                </button>
                {availableBranches.map((b) => {
                  const isActive = appBranchFilter === b.key && !isDirectoryGridOpen && branchDrillMode !== 'apps' && appBankFilter === 'all';
                  const count = branchCountsMap[b.key] || 0;
                  return (
                    <button
                      key={b.key}
                      onClick={() => {
                        setAppBranchFilter(b.key);
                        setAppBankFilter('all');
                        setAppHrFilter('all');
                        setBankPickerOpen(false);
                        setBranchDrillMode(null);
                      }}
                      style={{
                        padding: '5px 12px',
                        borderRadius: '16px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        flexShrink: 0,
                        background: isActive ? '#2563eb' : '#fff',
                        color: isActive ? '#fff' : '#1e293b',
                        border: '1px solid ' + (isActive ? '#2563eb' : '#e2e8f0')
                      }}
                    >
                      📍 {b.label} ({count})
                    </button>
                  );
                })}
                <button
                  onClick={() => {
                    setAppBranchFilter('agent');
                    setAppBankFilter('all');
                    setAppHrFilter('all');
                    setBankPickerOpen(false);
                    setBranchDrillMode(null);
                  }}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                    background: (appBranchFilter === 'agent' && !isDirectoryGridOpen && branchDrillMode !== 'apps' && appBankFilter === 'all') ? '#7c3aed' : '#fff',
                    color: (appBranchFilter === 'agent' && !isDirectoryGridOpen && branchDrillMode !== 'apps' && appBankFilter === 'all') ? '#fff' : '#6b21a8',
                    border: '1px solid ' + ((appBranchFilter === 'agent' && !isDirectoryGridOpen && branchDrillMode !== 'apps' && appBankFilter === 'all') ? '#7c3aed' : '#e9d5ff')
                  }}
                >
                  🤝 Agent ({agentAppCount})
                </button>
                <button
                  onClick={() => {
                    setAppBranchFilter('all');
                    setAppBankFilter('all');
                    setAppHrFilter('all');
                    setBankPickerOpen(false);
                    setBranchDrillMode('branches');
                  }}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                    background: (branchDrillMode && appBankFilter === 'all') ? '#1d4ed8' : '#fff',
                    color: (branchDrillMode && appBankFilter === 'all') ? '#fff' : '#1d4ed8',
                    border: '1px solid ' + ((branchDrillMode && appBankFilter === 'all') ? '#1d4ed8' : '#bfdbfe')
                  }}
                >
                  👥 HRs
                </button>
                <button
                  onClick={() => {
                    setAppBranchFilter('all');
                    setAppBankFilter('all');
                    setAppHrFilter('all');
                    setBranchDrillMode(null);
                    setBankPickerOpen(true);
                  }}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                    background: (appBankFilter !== 'all' || bankPickerOpen) ? '#0f766e' : '#fff',
                    color: (appBankFilter !== 'all' || bankPickerOpen) ? '#fff' : '#0f766e',
                    border: '1px solid ' + ((appBankFilter !== 'all' || bankPickerOpen) ? '#0f766e' : '#99f6e4')
                  }}
                >
                  🏦 All Bank
                </button>
              </div>

              {branchDrillMode === 'branches' && appBankFilter !== 'all' && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#f0fdfa',
                  border: '1px solid #99f6e4',
                  borderRadius: '10px',
                  padding: '6px 10px',
                  marginTop: '8px'
                }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAppBranchFilter('all');
                      setAppBankFilter('all');
                      setAppHrFilter('all');
                      setBranchDrillMode(null);
                      setBankPickerOpen(true);
                    }}
                    style={{
                      background: '#0f766e',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '5px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    ← All Banks
                  </button>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>
                    🏦 {selectedBankInfo?.label || 'Bank'} • Branches
                  </span>
                </div>
              )}

              {branchDrillMode === 'hrs' && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '6px 10px',
                  marginTop: '8px'
                }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAppBranchFilter('all');
                      setAppHrFilter('all');
                      setBranchDrillMode('branches');
                    }}
                    style={{
                      background: '#1d4ed8',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '5px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    ← All Branches
                  </button>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>
                    {selectedBankInfo ? `🏦 ${selectedBankInfo.label} • ` : ''}
                    {appBranchFilter === 'agent'
                      ? `🤝 Agent (${branchDrillHrsList.length})`
                      : `📍 ${(availableBranches.find(b => b.key === appBranchFilter)?.label || appBranchFilter)} (${branchDrillHrsList.length} HRs)`}
                  </span>
                </div>
              )}

              {branchDrillMode === 'apps' && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '6px 10px',
                  marginTop: '8px'
                }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAppHrFilter('all');
                      setBranchDrillMode('hrs');
                    }}
                    style={{
                      background: '#1d4ed8',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '5px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    ← Back to HRs
                  </button>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>
                    {selectedBankInfo ? `${selectedBankInfo.label} • ` : ''}👤 {selectedDrillHrLabel} ({filteredApplications.length})
                  </span>
                </div>
              )}

              {!isDirectoryGridOpen && branchDrillMode !== 'apps' && selectedBankInfo && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#f0fdfa',
                  border: '1px solid #99f6e4',
                  borderRadius: '10px',
                  padding: '6px 10px',
                  marginTop: '8px'
                }}>
                  <button
                    type="button"
                    onClick={() => setBankPickerOpen(true)}
                    style={{
                      background: '#0f766e',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '5px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    ← All Banks
                  </button>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>
                    🏦 {selectedBankInfo.label} ({filteredApplications.length})
                  </span>
                </div>
              )}

              {/* Row 3: Swipeable Horizontal Date Filter Chips (Works on both All Bank & Applications views) */}
              <div style={{
                display: 'flex',
                gap: '6px',
                overflowX: 'auto',
                whiteSpace: 'nowrap',
                paddingBottom: '2px',
                marginTop: '6px',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none'
              }}>
                <button
                  onClick={() => setAppDateFilter('all')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    flexShrink: 0,
                    background: appDateFilter === 'all' ? '#2563eb' : '#f1f5f9',
                    color: appDateFilter === 'all' ? '#fff' : '#475569'
                  }}
                >
                  All ({branchScopedApplications.length})
                </button>
                <button
                  onClick={() => setAppDateFilter('today')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    flexShrink: 0,
                    background: appDateFilter === 'today' ? '#059669' : '#ecfdf5',
                    color: appDateFilter === 'today' ? '#fff' : '#047857'
                  }}
                >
                  Today ({todayAppCount})
                </button>
                <button
                  onClick={() => setAppDateFilter('yesterday')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    flexShrink: 0,
                    background: appDateFilter === 'yesterday' ? '#d97706' : '#fffbeb',
                    color: appDateFilter === 'yesterday' ? '#fff' : '#b45309'
                  }}
                >
                  Yesterday ({yesterdayAppCount})
                </button>
                <button
                  onClick={() => setAppDateFilter('last7')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    flexShrink: 0,
                    background: appDateFilter === 'last7' ? '#7c3aed' : '#f5f3ff',
                    color: appDateFilter === 'last7' ? '#fff' : '#6d28d9'
                  }}
                >
                  Last 7D ({last7DaysAppCount})
                </button>
                <button
                  onClick={() => setAppDateFilter('thisMonth')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    flexShrink: 0,
                    background: appDateFilter === 'thisMonth' ? '#0891b2' : '#ecfeff',
                    color: appDateFilter === 'thisMonth' ? '#fff' : '#0e7490'
                  }}
                >
                  This Month ({thisMonthAppCount})
                </button>
                <button
                  onClick={() => setAppDateFilter('custom')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '16px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    flexShrink: 0,
                    background: appDateFilter === 'custom' ? '#0284c7' : '#f0f9ff',
                    color: appDateFilter === 'custom' ? '#fff' : '#0369a1'
                  }}
                >
                  Custom Range {appDateFilter === 'custom' && (appCustomStartDate || appCustomEndDate) ? `(${customAppCount})` : ''}
                </button>
              </div>

              {/* Mobile Custom Date Range Inputs */}
              {appDateFilter === 'custom' && (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  padding: '10px 12px',
                  background: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  borderRadius: '10px',
                  marginTop: '8px',
                  marginBottom: '6px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0369a1' }}>
                      📑 Statement Date Range:
                    </span>
                    {(appCustomStartDate || appCustomEndDate) && (
                      <button
                        onClick={() => {
                          setAppCustomStartDate('');
                          setAppCustomEndDate('');
                        }}
                        style={{
                          padding: '2px 8px',
                          fontSize: '0.7rem',
                          borderRadius: '4px',
                          border: '1px solid #cbd5e1',
                          background: '#fff',
                          color: '#64748b',
                          cursor: 'pointer'
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>From Date</label>
                      <input
                        type="date"
                        value={appCustomStartDate}
                        onChange={(e) => setAppCustomStartDate(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.78rem',
                          outline: 'none',
                          background: 'white',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>To Date</label>
                      <input
                        type="date"
                        value={appCustomEndDate}
                        onChange={(e) => setAppCustomEndDate(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.78rem',
                          outline: 'none',
                          background: 'white',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Row 3b: Inline Swipeable Bank Filter Pills inside HRs & HR Applications Drill-Down */}
              {(branchDrillMode === 'hrs' || branchDrillMode === 'apps') && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  overflowX: 'auto',
                  whiteSpace: 'nowrap',
                  paddingBottom: '4px',
                  marginTop: '6px',
                  WebkitOverflowScrolling: 'touch',
                  scrollbarWidth: 'none'
                }}>
                  <button
                    type="button"
                    onClick={() => setAppBankFilter('all')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 11px',
                      borderRadius: '16px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      flexShrink: 0,
                      background: appBankFilter === 'all' ? '#0f766e' : '#f8fafc',
                      color: appBankFilter === 'all' ? '#ffffff' : '#0f172a',
                      border: '1px solid ' + (appBankFilter === 'all' ? '#0f766e' : '#cbd5e1')
                    }}
                  >
                    🏦 All Banks ({inlineBankCountsMap.all || 0})
                  </button>
                  {[...ADMIN_FILTER_BANKS]
                    .sort((a, b) => {
                      const ca = inlineBankCountsMap[a.key] || 0;
                      const cb = inlineBankCountsMap[b.key] || 0;
                      const aActive = appBankFilter === a.key ? 1 : 0;
                      const bActive = appBankFilter === b.key ? 1 : 0;
                      if (aActive !== bActive) return bActive - aActive;
                      const aPos = ca > 0 ? 1 : 0;
                      const bPos = cb > 0 ? 1 : 0;
                      if (aPos !== bPos) return bPos - aPos;
                      return 0;
                    })
                    .map((bank) => {
                      const cnt = inlineBankCountsMap[bank.key] || 0;
                      const isSelected = appBankFilter === bank.key;
                      const logoSrc = getBankLogo(bank.label);
                      return (
                        <button
                          key={bank.key}
                          type="button"
                          onClick={() => setAppBankFilter(isSelected ? 'all' : bank.key)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 10px',
                            borderRadius: '16px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            flexShrink: 0,
                            background: isSelected ? bank.color : '#ffffff',
                            color: isSelected ? '#ffffff' : '#334155',
                            border: '1px solid ' + (isSelected ? bank.color : '#e2e8f0'),
                            opacity: !isSelected && cnt === 0 ? 0.55 : 1
                          }}
                        >
                          {logoSrc && (
                            <span style={{
                              width: '17px',
                              height: '17px',
                              borderRadius: '4px',
                              background: '#ffffff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              overflow: 'hidden',
                              flexShrink: 0
                            }}>
                              <img src={logoSrc} alt={bank.label} style={{ width: '15px', height: '15px', objectFit: 'contain' }} />
                            </span>
                          )}
                          <span>{bank.label} ({cnt})</span>
                        </button>
                      );
                    })}
                </div>
              )}

              {/* Full-Page 2x2 Directory Grid View (All Bank / All Branch / Branch HRs) */}
              {isDirectoryGridOpen ? (
                <div style={{ paddingTop: '10px', paddingBottom: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gridAutoRows: '188px', gap: '12px' }}>
                    {(bankPickerOpen
                      ? ADMIN_FILTER_BANKS.map((bank) => ({
                          key: bank.key,
                          title: bank.label,
                          subtitle: '',
                          countLabel: `${bankCountsMap[bank.key] || 0} Applied`,
                          badgeText: bank.label.slice(0, 2).toUpperCase(),
                          logoSrc: getBankLogo(bank.label),
                          gradient: getBankBrandGradient(bank.label),
                          shadow: getBankShadowColor(bank.label),
                          isActive: appBankFilter === bank.key,
                          onClick: () => {
                            setAppBankFilter(bank.key);
                            setAppBranchFilter('all');
                            setAppHrFilter('all');
                            setBankPickerOpen(false);
                            setBranchDrillMode('branches');
                          }
                        }))
                          : branchDrillMode === 'branches'
                          ? [
                              ...availableBranches.map((b, idx) => {
                                const theme = getBranchCardTheme(b.key, idx);
                                return {
                                  key: b.key,
                                  title: b.label,
                                  subtitle: '',
                                  countLabel: `${branchDrillCountsMap[b.key] || 0} Applied`,
                                  badgeText: '',
                                  logoSrc: '/logos/fic_branch_logo.png',
                                  isPhoto: false,
                                  gradient: theme.gradient,
                                  shadow: theme.shadow,
                                  isActive: appBranchFilter === b.key,
                                  onClick: () => {
                                    setAppBranchFilter(b.key);
                                    setAppHrFilter('all');
                                    setBranchDrillMode('hrs');
                                  }
                                };
                              }),
                              {
                                key: 'agent',
                                title: 'Agent / Partners',
                                subtitle: '',
                                countLabel: `${branchDrillCountsMap.agent || 0} Applied`,
                                badgeText: '',
                                logoSrc: '/logos/fic_branch_logo.png',
                                isPhoto: false,
                                gradient: 'linear-gradient(135deg, #6d28d9 0%, #7c3aed 50%, #5b21b6 100%)',
                                shadow: 'rgba(109, 40, 217, 0.45)',
                                isActive: appBranchFilter === 'agent',
                                onClick: () => {
                                  setAppBranchFilter('agent');
                                  setAppHrFilter('all');
                                  setBranchDrillMode('hrs');
                                }
                              }
                            ]
                          : branchDrillHrsList.map((hrItem, idx) => {
                              const theme = BRANCH_CARD_THEMES[idx % BRANCH_CARD_THEMES.length];
                              return {
                                key: String(hrItem.id),
                                title: hrItem.name,
                                subtitle: hrItem.referralCode && hrItem.referralCode !== 'direct' ? hrItem.referralCode : '',
                                countLabel: `${hrItem.count} Applied`,
                                badgeText: getNameInitials(hrItem.name, 'HR'),
                                logoSrc: hrItem.photo || null,
                                isPhoto: Boolean(hrItem.photo),
                                gradient: theme.gradient,
                                shadow: theme.shadow,
                                isActive: appHrFilter === hrItem.referralCode,
                                onClick: () => {
                                  setAppHrFilter(hrItem.referralCode);
                                  setSelectedDrillHrLabel(hrItem.name);
                                  setBranchDrillMode('apps');
                                }
                              };
                            })
                    ).map((tile) => (
                      <button
                        key={tile.key}
                        type="button"
                        onClick={tile.onClick}
                        style={{
                          textAlign: 'center',
                          borderRadius: '18px',
                          padding: '16px 12px',
                          border: tile.isActive ? '2.5px solid #ffffff' : '1px solid rgba(255,255,255,0.25)',
                          background: tile.gradient,
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          height: '188px',
                          boxSizing: 'border-box',
                          overflow: 'hidden',
                          boxShadow: `0 8px 18px -4px ${tile.shadow}`
                        }}
                      >
                        <div style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '14px',
                          background: '#ffffff',
                          padding: tile.isPhoto ? '0' : (tile.logoSrc ? '6px' : '0'),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          overflow: 'hidden',
                          boxShadow: '0 4px 10px rgba(0, 0, 0, 0.18)'
                        }}>
                          {tile.logoSrc ? (
                            <img
                              src={tile.logoSrc}
                              alt={tile.title}
                              style={{ width: '100%', height: '100%', objectFit: tile.isPhoto ? 'cover' : 'contain' }}
                            />
                          ) : (
                            <span style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0f172a', letterSpacing: '0.5px' }}>
                              {tile.badgeText}
                            </span>
                          )}
                        </div>
                        <div style={{ width: '100%' }}>
                          <span style={{
                            fontSize: '0.92rem',
                            fontWeight: 800,
                            color: '#ffffff',
                            lineHeight: 1.25,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            width: '100%'
                          }}>
                            {tile.title}
                          </span>
                          {tile.subtitle && (
                            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'rgba(255,255,255,0.82)', marginTop: '2px' }}>
                              {tile.subtitle}
                            </div>
                          )}
                        </div>
                        <span style={{
                          background: 'rgba(255, 255, 255, 0.22)',
                          color: '#ffffff',
                          padding: '5px 14px',
                          borderRadius: '20px',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          backdropFilter: 'blur(4px)'
                        }}>
                          {tile.countLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                  {branchDrillMode === 'hrs' && branchDrillHrsList.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b', fontSize: '0.88rem', fontWeight: 600 }}>
                      No HRs found for this branch.
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Row 3b: Compact Search Bar */}
              <div>
                <input
                  type="text"
                  placeholder="🔍 Search name, phone, App ID..."
                  value={appSearchQuery}
                  onChange={e => setAppSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    outline: 'none',
                    background: '#ffffff'
                  }}
                />
              </div>

              {/* Row 4: Two Compact Dropdowns (Multi-Select Status + HR) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {renderMultiStatusFilterDropdown(true)}

                <select
                  value={appHrFilter}
                  onChange={e => setAppHrFilter(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '7px 8px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    outline: 'none',
                    background: '#ffffff',
                    color: '#334155'
                  }}
                >
                  <option value="all">HR: All</option>
                  <option value="direct">Direct (No HR)</option>
                  {hrs.map(h => (
                    <option key={h.id} value={h.referralCode}>
                      {h.name} ({h.referralCode})
                    </option>
                  ))}
                </select>
              </div>
                </>
              )}
            </div>

            {!isDirectoryGridOpen && (
              <>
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
                    <th>HR Reference</th>
                    <th>Payment</th>
                    <th>HR Incentive</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications.length === 0 ? (
                    <tr>
                      <td colSpan="11" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        No applications matching the selected filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredApplications.map((app, idx) => (
                    <tr key={app.id}>
                      <td style={{ fontWeight: 700, color: '#64748b', textAlign: 'center' }}>{idx + 1}</td>
                      <td style={{ fontWeight: 700, color: '#2563eb' }}>{app.applicationNumber}</td>
                      <td>
                        <div style={{ fontWeight: 800, color: '#1e293b', fontSize: '1.05rem', marginBottom: '6px' }}>{app.candidateName}</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '0.85rem' }}>
                          <div style={{ color: '#047857', background: '#d1fae5', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                            📱 {app.candidateMobile}
                          </div>
                          <div style={{ color: '#1d4ed8', background: '#dbeafe', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                            ✉️ {app.candidateEmail}
                          </div>
                          <div style={{ color: '#b45309', background: '#fef3c7', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                            🎂 DOB: {app.candidateQualification || 'N/A'}
                          </div>
                          <div style={{ color: '#6d28d9', background: '#f3e8ff', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                            🏙️ City: {app.candidateLocation || 'N/A'}
                          </div>
                          <div style={{ color: '#be185d', background: '#fce7f3', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600, gridColumn: 'span 2' }}>
                            💼 Experience: {app.candidateExperience || 'N/A'}
                          </div>
                        </div>
                        {app.candidateResumeUrl && (
                          <a href={app.candidateResumeUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '8px', fontWeight: 600, padding: '4px 8px', background: '#eff6ff', borderRadius: '6px' }}>
                            <FileText size={14} /> View Resume
                          </a>
                        )}
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span>{app.jobTitle}</span>
                          {currentUser?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => {
                                setChangeJobModalApp(app);
                                setSelectedNewJobId(app.jobId || '');
                              }}
                              title="Change Applied Job (Admin Only)"
                              style={{
                                background: '#eff6ff',
                                color: '#2563eb',
                                border: '1px solid #bfdbfe',
                                borderRadius: '6px',
                                padding: '3px 8px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                              }}
                            >
                              ✏️ Change
                            </button>
                          )}
                          {renderCandidateProcessTagControl(app, false)}
                        </div>
                      </td>
                      <td>
                        {(() => {
                          const bankTheme = getBankBrandTheme(app.companyName);
                          return (
                            <span style={{
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: bankTheme.color,
                              background: bankTheme.bg,
                              border: `1px solid ${bankTheme.border}`,
                              padding: '3px 8px',
                              borderRadius: '6px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              {app.companyName}
                            </span>
                          );
                        })()}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>
                          {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-GB') : '-'}
                        </div>
                        {app.appliedAt && (
                          <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '3px', fontWeight: 500 }}>
                            <Clock size={12} color="#94a3b8" />
                            {new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minWidth: '135px' }}>
                          <div>
                            {app.referredBy ? (() => {
                              const refCode = String(app.referredBy || '').trim().toLowerCase();
                              const agentObj = (allAgents || []).find(a => String(a.referralCode || '').trim().toLowerCase() === refCode);
                              const hrObj = hrs.find(h => String(h.referralCode || '').trim().toLowerCase() === refCode);
                              const isAgent = Boolean(agentObj || app.isPartnerReferral || app.partnerName || refCode.startsWith('ag-'));
                              const parentHr = agentObj ? (hrs.find(h => String(h.id || h._id) === String(agentObj.parentHrId)) || hrs.find(h => Array.isArray(h.agentCodes) && h.agentCodes.map(c => String(c).toLowerCase()).includes(refCode))) : null;
                              const hrNameToShow = parentHr ? parentHr.name : (app.referringHrName && app.referringHrName !== app.referredBy && app.referringHrName !== 'Direct' ? app.referringHrName : null);
                              const agentNameToShow = agentObj ? agentObj.name : (app.partnerName || (isAgent ? 'Unknown Agent' : 'Unknown HR'));

                              return (
                                <div>
                                  <div style={{ fontWeight: 700, color: '#2563eb', fontSize: '0.85rem' }}>
                                    <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, marginRight: '4px' }}>
                                      {isAgent ? 'Partner:' : 'HR:'}
                                    </span>
                                    {isAgent ? agentNameToShow : (hrObj ? hrObj.name : (app.referringHrName || app.hrName || 'Unknown HR'))}
                                  </div>
                                  {isAgent && hrNameToShow && (
                                    <div style={{ fontSize: '0.76rem', color: '#4f46e5', fontWeight: 700, marginTop: '2px' }}>
                                      <span style={{ color: '#6b7280', fontWeight: 600 }}>HR: </span>
                                      {hrNameToShow}
                                    </div>
                                  )}
                                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '1px' }}>{app.referredBy}</div>
                                </div>
                              );
                            })() : <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontStyle: 'italic' }}>Direct</span>}
                          </div>
                          <button
                            onClick={() => {
                              setHrRefModalApp(app);
                              setSelectedHrRef(app.referredBy || '');
                            }}
                            title="Edit or Assign HR Reference"
                            style={{
                              background: app.referredBy ? '#eff6ff' : '#f0fdf4',
                              color: app.referredBy ? '#2563eb' : '#16a34a',
                              border: `1px solid ${app.referredBy ? '#bfdbfe' : '#bbf7d0'}`,
                              borderRadius: '6px',
                              padding: '4px 8px',
                              fontSize: '0.725rem',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontWeight: 700,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            <Edit size={11} /> {app.referredBy ? 'Edit' : '+ Add'}
                          </button>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: getAppPaymentAmount(app) > 100 ? '#10b981' : '#f59e0b', fontSize: '0.9rem' }}>
                          ₹{getAppPaymentAmount(app)}
                        </div>
                        {app.paymentId && (
                          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px', wordBreak: 'break-all', maxWidth: '100px' }}>
                            {app.paymentId.replace('FREE_TEST_', 'Free-')}
                          </div>
                        )}
                      </td>
                      <td>
                        {app.referredBy ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ fontWeight: 700, color: app.incentiveAmount > 0 ? '#10b981' : '#64748b', fontSize: '0.9rem' }}>
                              ₹{app.incentiveAmount || 0}
                            </div>
                            {app.incentiveAmount > 0 && (
                              <button
                                onClick={() => handleToggleIncentiveStatus(app)}
                                style={{
                                  background: app.incentiveStatus === 'Paid' ? '#10b981' : '#fef08a',
                                  color: app.incentiveStatus === 'Paid' ? '#fff' : '#854d0e',
                                  border: 'none',
                                  borderRadius: '6px',
                                  padding: '4px 8px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  width: 'fit-content'
                                }}
                              >
                                {app.incentiveStatus === 'Paid' ? 'Paid ✓' : 'Pay Now'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>-</span>
                        )}
                      </td>
                      <td>
                        <div>{getStatusBadge(app.status, app)}</div>
                        {(app.followUpAssignedName || app.followUpStatus) && (
                          <div style={{ marginTop: '4px', fontSize: '0.72rem', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '4px', padding: '2px 5px', fontWeight: 600 }}>
                            🎧 {app.followUpAssignedName || 'Follow-up HR'}: <strong style={{ color: '#047857' }}>{app.followUpStatus || 'Assigned'}</strong>
                          </div>
                        )}
                        {app.hasMultipleHrApplications && (
                          <div
                            title={`Multiple HR links: ${(app.multiHrNames || []).join(', ')}`}
                            style={{ marginTop: '4px', fontSize: '0.72rem', background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: '6px', padding: '3px 7px', fontWeight: 800 }}
                          >
                            👑 Owner: {app.ownerHrName || app.ownerHrCode}{app.ownerHrCode ? ` (${app.ownerHrCode})` : ''}
                            {Array.isArray(app.multiHrNames) && app.multiHrNames.length > 1 ? ` • ${app.multiHrNames.length} HRs` : ''}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexDirection: 'column' }}>
                          <button
                            className="btn-primary"
                            style={{ padding: '4px 10px', fontSize: '0.775rem' }}
                            onClick={() => {
                              setStatusModalApp(app);
                              setNewAppStatus(app.status);
                              setAdminNoteInput(app.adminNotes || '');
                              setSelectedHrRef(app.referredBy || '');
                            }}
                          >
                            Update Status
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '0.775rem', background: '#eff6ff', color: '#1d4ed8' }}
                            onClick={() => {
                              setAppToSchedule(app);
                              setInterviewModalOpen(true);
                            }}
                          >
                            <Calendar size={12} /> Schedule Interview
                          </button>
                          {currentUser?.role === 'admin' && (
                            <button
                              className="btn-secondary"
                              style={{ padding: '4px 10px', fontSize: '0.775rem', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}
                              onClick={() => handleDeleteApplication(app)}
                              title="Delete this application permanently"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View (Visible on Mobile <= 768px, Hidden on Desktop) */}
            <div className="applications-mobile-cards">
              {filteredApplications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', color: '#64748b' }}>
                  No applications matching the selected filter criteria.
                </div>
              ) : branchDrillMode === 'apps' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                  {filteredApplications.map(app => {
                    const paymentAmt = getAppPaymentAmount(app);
                    const gradientBg = getBankBrandGradient(app.companyName);
                    const shadowClr = getBankShadowColor(app.companyName);
                    const bankLogoSrc = getBankLogo(app.companyName);
                    const normBank = getNormalizedBankName(app.companyName);

                    return (
                      <div
                        key={app.id}
                        style={{
                          background: gradientBg,
                          borderRadius: '16px',
                          border: '1.5px solid rgba(255, 255, 255, 0.24)',
                          boxShadow: `0 8px 18px -4px ${shadowClr}`,
                          padding: '11px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '8px',
                          color: '#ffffff',
                          minHeight: '200px',
                          boxSizing: 'border-box',
                          overflow: 'hidden'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '7px' }}>
                            <div style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '7px',
                              background: '#ffffff',
                              padding: '3px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}>
                              <img src={bankLogoSrc} alt={normBank} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            </div>
                            <span style={{
                              background: 'rgba(255,255,255,0.22)',
                              color: '#ffffff',
                              fontSize: '0.64rem',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: '10px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              maxWidth: '98px'
                            }}>
                              {app.status || 'Applied'}
                            </span>
                          </div>

                          <div style={{
                            fontWeight: 800,
                            fontSize: '0.86rem',
                            color: '#ffffff',
                            lineHeight: 1.22,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}>
                            {app.candidateName}
                          </div>

                          <div style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            color: 'rgba(255,255,255,0.9)',
                            marginTop: '3px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {normBank}
                          </div>

                          <div style={{
                            fontSize: '0.67rem',
                            color: 'rgba(255,255,255,0.82)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {app.jobTitle}
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          {(() => {
                            const rawDt = app.appliedAt || app.createdAt;
                            if (!rawDt) return null;
                            const dt = new Date(rawDt);
                            if (isNaN(dt.getTime())) return null;
                            const dtStr = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                            const tmStr = dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
                            return (
                              <div style={{ fontSize: '0.64rem', color: 'rgba(255,255,255,0.92)', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                📅 {dtStr} • {tmStr}
                              </div>
                            );
                          })()}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.65rem', color: 'rgba(255,255,255,0.88)', fontWeight: 700 }}>
                            <span>#{app.applicationNumber || String(app.id || '').slice(-5)}</span>
                            <span style={{ color: '#fef08a' }}>₹{paymentAmt}</span>
                          </div>

                          {app.candidateMobile && (
                            <a
                              href={`tel:${app.candidateMobile}`}
                              style={{
                                background: 'rgba(255,255,255,0.18)',
                                color: '#ffffff',
                                borderRadius: '7px',
                                padding: '4px 7px',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                textDecoration: 'none',
                                textAlign: 'center',
                                display: 'block'
                              }}
                            >
                              📱 {app.candidateMobile}
                            </a>
                          )}

                          <div style={{ display: 'flex', gap: '5px', marginTop: '2px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setStatusModalApp(app);
                                setNewAppStatus(app.status);
                                setAdminNoteInput(app.adminNotes || '');
                                setSelectedHrRef(app.referredBy || '');
                              }}
                              style={{
                                flex: 1,
                                background: '#ffffff',
                                color: '#0f172a',
                                border: 'none',
                                borderRadius: '7px',
                                padding: '6px 4px',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                cursor: 'pointer'
                              }}
                            >
                              Update
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAppToSchedule(app);
                                setInterviewModalOpen(true);
                              }}
                              style={{
                                background: 'rgba(255,255,255,0.22)',
                                color: '#ffffff',
                                border: '1px solid rgba(255,255,255,0.35)',
                                borderRadius: '7px',
                                padding: '6px 8px',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                              title="Schedule Interview"
                            >
                              📅
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                filteredApplications.map(app => {
                  const referrer = app.referredBy
                    ? (hrs.find(h => h.referralCode === app.referredBy) || (allAgents || []).find(a => a.referralCode === app.referredBy))
                    : null;
                  const isPartner = Boolean(app.isPartnerReferral || app.partnerName || (allAgents || []).some(a => a.referralCode === app.referredBy));
                  const displayLabel = !app.referredBy || app.referredBy === 'Direct' ? '' : (isPartner ? 'Partner: ' : 'HR: ');
                  const displayHrName = referrer ? referrer.name : (app.partnerName || app.referringHrName || app.hrName || app.referredBy || 'Direct');
                  const paymentAmt = getAppPaymentAmount(app);
                  const gradientBg = getBankBrandGradient(app.companyName);
                  const shadowClr = getBankShadowColor(app.companyName);

                  return (
                    <div
                      key={app.id}
                      style={{
                        background: gradientBg,
                        borderRadius: '18px',
                        border: '1.5px solid rgba(255, 255, 255, 0.22)',
                        boxShadow: `0 10px 24px ${shadowClr}, inset 0 1px 0 rgba(255,255,255,0.2)`,
                        padding: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        color: '#ffffff',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      {/* Decorative Radial Lights */}
                      <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '110px', height: '110px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />
                      <div style={{ position: 'absolute', bottom: '-20px', left: '20px', width: '80px', height: '80px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

                      {/* Top Row: Candidate Name + Status Badge */}
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', position: 'relative', zIndex: 1 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.15rem', lineHeight: 1.2 }}>
                            {app.candidateName}
                          </div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255, 255, 255, 0.95)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span>{app.jobTitle}</span>
                            <span style={{
                              background: 'rgba(255, 255, 255, 0.22)',
                              color: '#ffffff',
                              border: '1px solid rgba(255, 255, 255, 0.35)',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontWeight: 700,
                              fontSize: '0.78rem'
                            }}>
                              🏛️ {app.companyName}
                            </span>
                            {renderCandidateProcessTagControl(app, true)}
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
                          {app.hasMultipleHrApplications && (
                            <span style={{ fontSize: '0.7rem', background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', padding: '2px 7px', borderRadius: '6px', fontWeight: 800 }}>
                              👑 Owner: {app.ownerHrName || app.ownerHrCode}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Meta sub-line: App ID & Date */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.85)', borderBottom: '1px solid rgba(255, 255, 255, 0.2)', paddingBottom: '8px', position: 'relative', zIndex: 1 }}>
                        <span style={{ fontWeight: 800, color: '#ffffff' }}>#{app.applicationNumber}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#ffffff', fontWeight: 600 }}>
                          <span>{app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}</span>
                          {app.appliedAt && (
                            <span style={{ color: 'rgba(255, 255, 255, 0.9)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                              • <Clock size={11} color="#ffffff" /> {new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                            </span>
                          )}
                        </span>
                      </div>

                      {/* Contact & Bio Info */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '0.78rem', position: 'relative', zIndex: 1 }}>
                        <a
                          href={`tel:${app.candidateMobile}`}
                          style={{
                            color: '#ffffff',
                            background: 'rgba(255, 255, 255, 0.22)',
                            border: '1px solid rgba(255, 255, 255, 0.35)',
                            padding: '4px 9px',
                            borderRadius: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontWeight: 700,
                            textDecoration: 'none'
                          }}
                        >
                          📱 {app.candidateMobile}
                        </a>
                        <a
                          href={`mailto:${app.candidateEmail}`}
                          style={{
                            color: '#ffffff',
                            background: 'rgba(255, 255, 255, 0.22)',
                            border: '1px solid rgba(255, 255, 255, 0.35)',
                            padding: '4px 9px',
                            borderRadius: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontWeight: 700,
                            textDecoration: 'none',
                            wordBreak: 'break-all'
                          }}
                          title={app.candidateEmail}
                        >
                          ✉️ {app.candidateEmail}
                        </a>
                        <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                          💼 {app.candidateExperience || 'Fresher'}
                        </span>
                        <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                          🏙️ {app.candidateLocation || 'N/A'}
                        </span>
                        {app.candidateQualification && (
                          <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                            🎂 {app.candidateQualification}
                          </span>
                        )}
                        {app.candidateResumeUrl && (
                          <a
                            href={app.candidateResumeUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              color: '#ffffff',
                              background: 'rgba(255, 255, 255, 0.25)',
                              border: '1px solid rgba(255, 255, 255, 0.4)',
                              padding: '4px 9px',
                              borderRadius: '8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontWeight: 700,
                              textDecoration: 'none'
                            }}
                          >
                            <FileText size={12} color="#ffffff" /> Resume
                          </a>
                        )}
                      </div>

                      {/* Payment & HR Reference Bar */}
                      <div style={{
                        background: 'rgba(0, 0, 0, 0.22)',
                        borderRadius: '10px',
                        padding: '8px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.8rem',
                        border: '1px solid rgba(255, 255, 255, 0.18)',
                        color: '#ffffff',
                        position: 'relative',
                        zIndex: 1
                      }}>
                        <div>
                          <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>{displayLabel}</span>
                          <span style={{ fontWeight: 800, color: '#ffffff' }}>
                            {displayHrName}
                          </span>
                          <button
                            onClick={() => {
                              setHrRefModalApp(app);
                              setSelectedHrRef(app.referredBy || '');
                            }}
                            title="Edit HR"
                            style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', marginLeft: '4px', padding: '0 2px' }}
                          >
                            <Edit size={12} color="#ffffff" />
                          </button>
                        </div>
                        <div>
                          <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>Fee: </span>
                          <span style={{ fontWeight: 800, color: '#fef08a' }}>
                            ₹{paymentAmt}
                          </span>
                          {app.referredBy && app.incentiveAmount > 0 && (
                            <span style={{ marginLeft: '6px', color: '#bbf7d0', fontWeight: 800 }}>
                              (Inc: ₹{app.incentiveAmount})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div style={{ display: 'grid', gridTemplateColumns: currentUser?.role === 'admin' ? '1fr 1fr auto' : '1fr 1fr', gap: '8px', marginTop: '2px', position: 'relative', zIndex: 1 }}>
                        <button
                          style={{
                            padding: '8px 12px',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            borderRadius: '8px',
                            border: 'none',
                            background: '#ffffff',
                            color: '#0f172a',
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          onClick={() => {
                            setStatusModalApp(app);
                            setNewAppStatus(app.status);
                            setAdminNoteInput(app.adminNotes || '');
                            setSelectedHrRef(app.referredBy || '');
                          }}
                        >
                          Update Status
                        </button>
                        <button
                          style={{
                            padding: '8px 12px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            borderRadius: '8px',
                            border: '1px solid rgba(255, 255, 255, 0.4)',
                            background: 'rgba(255, 255, 255, 0.22)',
                            color: '#ffffff',
                            cursor: 'pointer',
                            backdropFilter: 'blur(4px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px'
                          }}
                          onClick={() => {
                            setAppToSchedule(app);
                            setInterviewModalOpen(true);
                          }}
                        >
                          <Calendar size={13} color="#ffffff" /> Interview
                        </button>
                        {currentUser?.role === 'admin' && (
                          <button
                            style={{
                              padding: '8px 10px',
                              fontSize: '0.8rem',
                              borderRadius: '8px',
                              border: '1px solid rgba(254, 202, 202, 0.4)',
                              background: 'rgba(239, 68, 68, 0.35)',
                              color: '#ffffff',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                            onClick={() => handleDeleteApplication(app)}
                            title="Delete permanently"
                          >
                            <Trash2 size={13} color="#ffffff" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'interviews' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>Scheduled Interviews</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Upcoming HR, Technical, and Branch interviews.</p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setInterviewFilter('active')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: interviewFilter === 'active' ? '#a855f7' : '#e2e8f0',
                    background: interviewFilter === 'active' ? '#f3e8ff' : '#ffffff',
                    color: interviewFilter === 'active' ? '#7e22ce' : '#64748b',
                    transition: 'all 0.2s'
                  }}
                >
                  Active Scheduled ({activeInterviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInterviewFilter('all')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: interviewFilter === 'all' ? '#3b82f6' : '#e2e8f0',
                    background: interviewFilter === 'all' ? '#eff6ff' : '#ffffff',
                    color: interviewFilter === 'all' ? '#1d4ed8' : '#64748b',
                    transition: 'all 0.2s'
                  }}
                >
                  All History ({interviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInterviewFilter('document')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: interviewFilter === 'document' ? '#06b6d4' : '#e2e8f0',
                    background: interviewFilter === 'document' ? '#ecfeff' : '#ffffff',
                    color: interviewFilter === 'document' ? '#0e7490' : '#64748b',
                    transition: 'all 0.2s'
                  }}
                >
                  Document Stage
                </button>
                <button
                  type="button"
                  onClick={() => setInterviewFilter('selected')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: interviewFilter === 'selected' ? '#10b981' : '#e2e8f0',
                    background: interviewFilter === 'selected' ? '#ecfdf5' : '#ffffff',
                    color: interviewFilter === 'selected' ? '#047857' : '#64748b',
                    transition: 'all 0.2s'
                  }}
                >
                  Selected
                </button>
                <button
                  type="button"
                  onClick={() => setInterviewFilter('rejected')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid',
                    borderColor: interviewFilter === 'rejected' ? '#ef4444' : '#e2e8f0',
                    background: interviewFilter === 'rejected' ? '#fef2f2' : '#ffffff',
                    color: interviewFilter === 'rejected' ? '#b91c1c' : '#64748b',
                    transition: 'all 0.2s'
                  }}
                >
                  Rejected
                </button>
              </div>
            </div>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>HR / Partner</th>
                    <th>Job Title</th>
                    <th>Company</th>
                    <th>Date & Time</th>
                    <th>Mode & Link / Address</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedInterviews.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                        No interviews found for the selected view.
                      </td>
                    </tr>
                  ) : (
                    displayedInterviews.map(int => {
                      const app = applications.find(a => a.id === int.applicationId);
                      const referrer = app && app.referredBy ? [...hrs, ...allAgents].find(r => r.referralCode === app.referredBy) : null;
                      return (
                        <tr key={int.id}>
                          <td style={{ fontWeight: 700 }}>{int.candidateName}</td>
                          <td>
                            {referrer ? (
                              <div>
                                <div style={{ fontWeight: 600, color: '#334155' }}>{referrer.name}</div>
                                <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{referrer.referralCode}</div>
                              </div>
                            ) : (
                              <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Direct</span>
                            )}
                          </td>
                          <td>{int.jobTitle}</td>
                        <td>{int.companyName}</td>
                        <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                          <div style={{ color: '#334155' }}>
                            {int.date ? new Date(int.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'TBD'}
                          </div>
                          {int.time && (
                            <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '2px' }}>
                              {(() => {
                                const p = int.time.split(':');
                                let h = parseInt(p[0], 10);
                                const m = p[1] || '00';
                                const ampm = h >= 12 ? 'PM' : 'AM';
                                h = h % 12 || 12;
                                return `${h}:${m} ${ampm}`;
                              })()}
                            </div>
                          )}
                        </td>
                        <td>
                          {int.mode === 'Online' ? (
                            <div>
                              <span style={{ color: '#059669', fontWeight: 600 }}>Online</span>
                              {int.meetingLink && (
                                <div><a href={int.meetingLink} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', color: '#2563eb' }}>Meeting Link</a></div>
                              )}
                            </div>
                          ) : (
                            <div>
                              <span style={{ color: '#d97706', fontWeight: 600 }}>Offline</span>
                              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{int.location}</div>
                            </div>
                          )}
                        </td>
                        <td>
                          {(() => {
                            let status = int.status || 'Scheduled';
                            if (app && app.status && !['interview scheduled', 'applied', 'pending'].includes(String(app.status).toLowerCase())) {
                              status = app.status;
                            }
                            let bg = '#e0f2fe';
                            let color = '#0284c7';
                            const sLower = status.toLowerCase();
                            if (sLower.includes('reject') || sLower.includes('not interested')) {
                              bg = '#fee2e2';
                              color = '#dc2626';
                            } else if (sLower.includes('select') || sLower.includes('hired')) {
                              bg = '#dcfce7';
                              color = '#16a34a';
                            } else if (sLower.includes('document')) {
                              bg = '#ecfeff';
                              color = '#0891b2';
                            }
                            return (
                              <span className="badge" style={{ background: bg, color: color, padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600 }}>
                                {status}
                              </span>
                            );
                          })()}
                        </td>
                        <td>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px', color: '#ef4444' }}
                            title="Delete Interview Schedule"
                            onClick={() => handleDeleteInterview(int)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(activeTab === 'employees' || (activeTab === 'partners_admin' && selectedHrForCandidates)) && (
          <div>
            {selectedHrForCandidates ? (
              <div>
                {/* Back Navigation Buttons */}
                <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => handleTabChange('dashboard')}
                    className="btn-secondary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 16px',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      background: '#ffffff',
                      color: '#2563eb',
                      border: '1.5px solid #bfdbfe',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      boxShadow: '0 1px 3px rgba(37, 99, 235, 0.08)',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#eff6ff'; e.currentTarget.style.borderColor = '#93c5fd'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#bfdbfe'; }}
                  >
                    <ArrowLeft size={16} /> Back to Dashboard
                  </button>
                  <button
                    onClick={() => setSelectedHrForCandidates(null)}
                    className="btn-secondary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 16px',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      background: '#ffffff',
                      color: '#475569',
                      border: '1.5px solid #cbd5e1',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.borderColor = '#94a3b8'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                  >
                    {activeTab === 'partners_admin' || selectedHrForCandidates.role === 'agent' ? 'All Partners List' : 'All HRs List'}
                  </button>
                </div>

                {/* HR Profile Banner Card */}
                <div style={{
                  background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
                  border: '1px solid #c7d2fe',
                  borderRadius: '14px',
                  padding: '1.25rem 1.5rem',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '16px',
                  boxShadow: '0 2px 8px rgba(99, 102, 241, 0.06)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      background: '#e0e7ff',
                      border: '2px solid #a5b4fc',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {selectedHrForCandidates.profilePhoto ? (
                        <img src={selectedHrForCandidates.profilePhoto} alt={selectedHrForCandidates.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ fontWeight: 800, color: '#4f46e5', fontSize: '1.5rem' }}>
                          {selectedHrForCandidates.name?.charAt(0)?.toUpperCase() || 'H'}
                        </div>
                      )}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                          {selectedHrForCandidates.name}
                        </h2>
                        <span style={{
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          background: '#dbeafe',
                          color: '#1d4ed8',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          border: '1px solid #bfdbfe'
                        }}>
                          {selectedHrForCandidates.role === 'agent' ? 'Partner Referral: ' : 'Referral Code: '}{selectedHrForCandidates.referralCode}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginTop: '6px', fontSize: '0.85rem', color: '#475569' }}>
                        <span>✉️ {selectedHrForCandidates.email}</span>
                        {selectedHrForCandidates.mobile && <span>📱 {selectedHrForCandidates.mobile}</span>}
                        <span style={{ color: '#2563eb', fontWeight: 600 }}>🔗 {selectedHrForCandidates.linkClicks || 0} link clicks</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Earned Incentives</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>
                        ₹{(selectedHrForCandidates.incentives || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* KPI Summary Cards */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '12px',
                  marginBottom: '1.5rem'
                }}>
                  {/* 1. UPCOMING INCENTIVE (FIRST) */}
                  <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: '1.5px solid #99f6e4', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase' }}>Upcoming Incentive</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f766e', marginTop: '4px' }}>
                      ₹{hrCandidateStats.upcomingAmount.toLocaleString()}
                    </div>
                  </div>

                  {/* 2. TOTAL CANDIDATES */}
                  <div
                    onClick={() => setHrCandidateStatusFilter('all')}
                    style={{
                      background: '#ffffff',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: hrCandidateStatusFilter === 'all' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                      boxShadow: hrCandidateStatusFilter === 'all' ? '0 4px 12px rgba(37, 99, 235, 0.15)' : '0 1px 3px rgba(0,0,0,0.03)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to view all candidates"
                  >
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Candidates</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
                      {hrCandidateStats.total}
                    </div>
                  </div>

                  {/* 3. DOCUMENT SUBMITTED */}
                  <div
                    onClick={() => setHrCandidateStatusFilter('document submission')}
                    style={{
                      background: '#ffffff',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: (hrCandidateStatusFilter.toLowerCase().includes('document')) ? '2px solid #0891b2' : '1px solid #a5f3fc',
                      boxShadow: (hrCandidateStatusFilter.toLowerCase().includes('document')) ? '0 4px 12px rgba(8, 145, 178, 0.15)' : '0 1px 3px rgba(0,0,0,0.03)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to filter Document Submitted candidates"
                  >
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0891b2', textTransform: 'uppercase' }}>Document Submitted</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0e7490', marginTop: '4px' }}>
                      {hrCandidateStats.documentSubmitted}
                    </div>
                  </div>

                  {/* 4. IN PROGRESS / REVIEW */}
                  <div
                    onClick={() => setHrCandidateStatusFilter('Processing')}
                    style={{
                      background: '#ffffff',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: hrCandidateStatusFilter.toLowerCase() === 'processing' ? '2px solid #ea580c' : '1px solid #fed7aa',
                      boxShadow: hrCandidateStatusFilter.toLowerCase() === 'processing' ? '0 4px 12px rgba(234, 88, 12, 0.15)' : '0 1px 3px rgba(0,0,0,0.03)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to filter In Progress / Review candidates"
                  >
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' }}>In Progress / Review</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#c2410c', marginTop: '4px' }}>
                      {hrCandidateStats.processing}
                    </div>
                  </div>

                  {/* 5. SELECTED (SEPARATE) */}
                  <div
                    onClick={() => setHrCandidateStatusFilter('selected')}
                    style={{
                      background: '#ffffff',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: hrCandidateStatusFilter.toLowerCase() === 'selected' ? '2px solid #059669' : '1px solid #a7f3d0',
                      boxShadow: hrCandidateStatusFilter.toLowerCase() === 'selected' ? '0 4px 12px rgba(5, 150, 105, 0.15)' : '0 1px 3px rgba(0,0,0,0.03)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to filter Selected candidates"
                  >
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Selected</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#047857', marginTop: '4px' }}>
                      {hrCandidateStats.selected}
                    </div>
                  </div>

                  {/* 6. CLOSED (SEPARATE) */}
                  <div
                    onClick={() => setHrCandidateStatusFilter('closed')}
                    style={{
                      background: '#ffffff',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: hrCandidateStatusFilter.toLowerCase() === 'closed' ? '2px solid #4f46e5' : '1px solid #c7d2fe',
                      boxShadow: hrCandidateStatusFilter.toLowerCase() === 'closed' ? '0 4px 12px rgba(79, 70, 229, 0.15)' : '0 1px 3px rgba(0,0,0,0.03)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to filter Closed / Joined candidates"
                  >
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#4f46e5', textTransform: 'uppercase' }}>Closed</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#4338ca', marginTop: '4px' }}>
                      {hrCandidateStats.closed}
                    </div>
                  </div>

                  {/* 7. REJECTED */}
                  <div
                    onClick={() => setHrCandidateStatusFilter('Rejected')}
                    style={{
                      background: '#ffffff',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: hrCandidateStatusFilter.toLowerCase() === 'rejected' ? '2px solid #dc2626' : '1px solid #fecaca',
                      boxShadow: hrCandidateStatusFilter.toLowerCase() === 'rejected' ? '0 4px 12px rgba(220, 38, 38, 0.15)' : '0 1px 3px rgba(0,0,0,0.03)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to filter Rejected candidates"
                  >
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Rejected</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b91c1c', marginTop: '4px' }}>
                      {hrCandidateStats.rejected}
                    </div>
                  </div>

                  {/* 8. TOTAL INCENTIVES */}
                  <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: '1px solid #bbf7d0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Total Incentives</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#15803d', marginTop: '4px' }}>
                      ₹{hrCandidateStats.incentives.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Search & Filter Bar */}
                <div style={{
                  background: '#f8fafc',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 300px', maxWidth: '450px', position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', color: '#94a3b8' }} />
                    <input
                      type="text"
                      placeholder="Search candidate name, mobile, email, app ID, job..."
                      value={hrCandidateSearch}
                      onChange={e => setHrCandidateSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 12px 9px 36px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.875rem',
                        outline: 'none',
                        background: '#ffffff'
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <select
                      value={hrCandidateStatusFilter}
                      onChange={e => setHrCandidateStatusFilter(e.target.value)}
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        outline: 'none',
                        background: '#ffffff',
                        color: '#334155'
                      }}
                    >
                      <option value="all">Status: All ({hrCandidateStats.total})</option>
                      <option value="selected_closed">Selected & Closed ({hrCandidateStats.selected + hrCandidateStats.closed})</option>
                      <option value="Processing">Processing / In Review ({hrCandidateStats.processing})</option>
                      <option value="document submission">Document Submitted ({hrCandidateStats.documentSubmitted})</option>
                      <option value="Applied">Applied</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="HR Screening">HR Screening</option>
                      <option value="Interview Scheduled">Interview Scheduled</option>
                      <option value="L1 Selected">L1 Selected</option>
                      <option value="L2 Selected">L2 Selected</option>
                      <option value="selected">Selected ({hrCandidateStats.selected})</option>
                      <option value="closed">Closed ({hrCandidateStats.closed})</option>
                      <option value="Rejected">Rejected ({hrCandidateStats.rejected})</option>
                    </select>

                    {(hrCandidateSearch || hrCandidateStatusFilter !== 'all') && (
                      <button
                        onClick={() => {
                          setHrCandidateSearch('');
                          setHrCandidateStatusFilter('all');
                        }}
                        style={{
                          padding: '8px 12px',
                          fontSize: '0.8rem',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          color: '#64748b',
                          cursor: 'pointer',
                          fontWeight: 600
                        }}
                      >
                        Clear Filters
                      </button>
                    )}
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>
                      Showing {hrFilteredCandidates.length} of {hrCandidateStats.total} candidates
                    </span>
                  </div>
                </div>

                {/* Candidate Content: Table or Cards or Empty State */}
                {hrFilteredCandidates.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', color: '#64748b' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>👥</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      {hrAllCandidates.length === 0
                        ? `No candidates have applied under ${selectedHrForCandidates.name}'s referral link yet.`
                        : 'No candidates match your search or filter criteria.'}
                    </div>
                    {hrAllCandidates.length > 0 && (
                      <button
                        onClick={() => {
                          setHrCandidateSearch('');
                          setHrCandidateStatusFilter('all');
                        }}
                        className="btn-secondary"
                        style={{ marginTop: '10px', fontSize: '0.8rem' }}
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Desktop Table View */}
                    <div className="table-container hr-candidates-desktop-table">
                      <table className="custom-table">
                        <thead>
                          <tr>
                            <th>S.No</th>
                            <th>App ID</th>
                            <th>Candidate Details</th>
                            <th>Applied Job</th>
                            <th>Company</th>
                            <th>Applied On</th>
                            <th>Payment</th>
                            <th>Incentive</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {hrFilteredCandidates.map((app, idx) => (
                            <tr key={app.id}>
                              <td style={{ fontWeight: 700, color: '#64748b', textAlign: 'center' }}>{idx + 1}</td>
                              <td style={{ fontWeight: 700, color: '#2563eb' }}>{app.applicationNumber}</td>
                              <td>
                                <div style={{ fontWeight: 800, color: '#1e293b', fontSize: '1.05rem', marginBottom: '6px' }}>{app.candidateName}</div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '0.85rem' }}>
                                  <div style={{ color: '#047857', background: '#d1fae5', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                                    📱 <a href={`tel:${app.candidateMobile}`} style={{ color: 'inherit', textDecoration: 'none' }}>{app.candidateMobile}</a>
                                  </div>
                                  <div style={{ color: '#1d4ed8', background: '#dbeafe', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                                    ✉️ <a href={`mailto:${app.candidateEmail}`} style={{ color: 'inherit', textDecoration: 'none' }}>{app.candidateEmail}</a>
                                  </div>
                                  <div style={{ color: '#b45309', background: '#fef3c7', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                                    🎂 DOB: {app.candidateQualification || 'N/A'}
                                  </div>
                                  <div style={{ color: '#6d28d9', background: '#f3e8ff', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                                    🏙️ City: {app.candidateLocation || 'N/A'}
                                  </div>
                                  <div style={{ color: '#be185d', background: '#fce7f3', padding: '4px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600, gridColumn: 'span 2' }}>
                                    💼 Experience: {app.candidateExperience || 'N/A'}
                                  </div>
                                </div>
                                {app.candidateResumeUrl && (
                                  <a href={app.candidateResumeUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '8px', fontWeight: 600, padding: '4px 8px', background: '#eff6ff', borderRadius: '6px' }}>
                                    <FileText size={14} /> View Resume
                                  </a>
                                )}
                              </td>
                              <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span>{app.jobTitle}</span>
                          {currentUser?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => {
                                setChangeJobModalApp(app);
                                setSelectedNewJobId(app.jobId || '');
                              }}
                              title="Change Applied Job (Admin Only)"
                              style={{
                                background: '#eff6ff',
                                color: '#2563eb',
                                border: '1px solid #bfdbfe',
                                borderRadius: '6px',
                                padding: '3px 8px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                              }}
                            >
                              ✏️ Change
                            </button>
                          )}
                          {renderCandidateProcessTagControl(app, false)}
                        </div>
                      </td>
                              <td>{app.companyName}</td>
                              <td>
                                <div style={{ fontWeight: 600, color: '#1e293b' }}>
                                  {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-GB') : '-'}
                                </div>
                                {app.appliedAt && (
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '3px', fontWeight: 500 }}>
                                    <Clock size={12} color="#94a3b8" />
                                    {new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                  </div>
                                )}
                              </td>
                              <td>
                                <div style={{ fontWeight: 600, color: getAppPaymentAmount(app) > 100 ? '#10b981' : '#f59e0b', fontSize: '0.9rem' }}>
                                  ₹{getAppPaymentAmount(app)}
                                </div>
                                {app.paymentId && (
                                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px', wordBreak: 'break-all', maxWidth: '100px' }}>
                                    {app.paymentId.replace('FREE_TEST_', 'Free-')}
                                  </div>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  <div style={{ fontWeight: 700, color: app.incentiveAmount > 0 ? '#10b981' : '#64748b', fontSize: '0.9rem' }}>
                                    ₹{app.incentiveAmount || 0}
                                  </div>
                                  {app.incentiveAmount > 0 && (
                                    <button
                                      onClick={() => handleToggleIncentiveStatus(app)}
                                      style={{
                                        background: app.incentiveStatus === 'Paid' ? '#10b981' : '#fef08a',
                                        color: app.incentiveStatus === 'Paid' ? '#fff' : '#854d0e',
                                        border: 'none',
                                        borderRadius: '6px',
                                        padding: '4px 8px',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        width: 'fit-content'
                                      }}
                                    >
                                      {app.incentiveStatus === 'Paid' ? 'Paid ✓' : 'Pay Now'}
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td>
                        <div>{getStatusBadge(app.status, app)}</div>
                        {(app.followUpAssignedName || app.followUpStatus) && (
                          <div style={{ marginTop: '4px', fontSize: '0.72rem', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '4px', padding: '2px 5px', fontWeight: 600 }}>
                            🎧 {app.followUpAssignedName || 'Follow-up HR'}: <strong style={{ color: '#047857' }}>{app.followUpStatus || 'Assigned'}</strong>
                          </div>
                        )}
                        {app.hasMultipleHrApplications && (
                          <div
                            title={`Multiple HR links: ${(app.multiHrNames || []).join(', ')}`}
                            style={{ marginTop: '4px', fontSize: '0.72rem', background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: '6px', padding: '3px 7px', fontWeight: 800 }}
                          >
                            👑 Owner: {app.ownerHrName || app.ownerHrCode}{app.ownerHrCode ? ` (${app.ownerHrCode})` : ''}
                            {Array.isArray(app.multiHrNames) && app.multiHrNames.length > 1 ? ` • ${app.multiHrNames.length} HRs` : ''}
                          </div>
                        )}
                      </td>
                              <td>
                                <div style={{ display: 'flex', gap: '6px', flexDirection: 'column' }}>
                                  <button
                                    className="btn-primary"
                                    style={{ padding: '4px 10px', fontSize: '0.775rem' }}
                                    onClick={() => {
                                      setStatusModalApp(app);
                                      setNewAppStatus(app.status);
                                      setAdminNoteInput(app.adminNotes || '');
                                      setSelectedHrRef(app.referredBy || '');
                                    }}
                                  >
                                    Update Status
                                  </button>
                                  <button
                                    className="btn-secondary"
                                    style={{ padding: '4px 10px', fontSize: '0.775rem', background: '#eff6ff', color: '#1d4ed8' }}
                                    onClick={() => {
                                      setAppToSchedule(app);
                                      setInterviewModalOpen(true);
                                    }}
                                  >
                                    <Calendar size={12} /> Schedule Interview
                                  </button>
                                  {currentUser?.role === 'admin' && (
                                    <button
                                      className="btn-secondary"
                                      style={{ padding: '4px 10px', fontSize: '0.775rem', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}
                                      onClick={() => handleDeleteApplication(app)}
                                      title="Delete this application permanently"
                                    >
                                      <Trash2 size={12} /> Delete
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards View */}
                    <div className="hr-candidates-mobile-cards">
                      {hrFilteredCandidates.map(app => {
                        const gradientBg = getBankBrandGradient(app.companyName);
                        const shadowClr = getBankShadowColor(app.companyName);
                        return (
                          <div
                            key={app.id}
                            style={{
                              background: gradientBg,
                              borderRadius: '18px',
                              border: '1.5px solid rgba(255, 255, 255, 0.22)',
                              boxShadow: `0 10px 24px ${shadowClr}, inset 0 1px 0 rgba(255,255,255,0.2)`,
                              padding: '16px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '12px',
                              color: '#ffffff',
                              position: 'relative',
                              overflow: 'hidden'
                            }}
                          >
                            {/* Decorative Radial Lights */}
                            <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '110px', height: '110px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />
                            <div style={{ position: 'absolute', bottom: '-20px', left: '20px', width: '80px', height: '80px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', position: 'relative', zIndex: 1 }}>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.15rem', lineHeight: 1.2 }}>
                                  {app.candidateName}
                                </div>
                                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255, 255, 255, 0.95)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  <span>{app.jobTitle}</span>
                                  <span style={{
                                    background: 'rgba(255, 255, 255, 0.22)',
                                    color: '#ffffff',
                                    border: '1px solid rgba(255, 255, 255, 0.35)',
                                    padding: '2px 8px',
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                    fontSize: '0.78rem'
                                  }}>
                                    🏛️ {app.companyName}
                                  </span>
                                </div>
                              </div>
                              <div style={{ flexShrink: 0 }}>
                                {isCandidateSelected(app.status) ? (
                                  <FicClosedSeal app={app} isTable={false} />
                                ) : (
                                  getStatusBadge(app.status, app)
                                )}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.85)', borderBottom: '1px solid rgba(255, 255, 255, 0.2)', paddingBottom: '8px', position: 'relative', zIndex: 1 }}>
                              <span style={{ fontWeight: 800, color: '#ffffff' }}>#{app.applicationNumber}</span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#ffffff', fontWeight: 600 }}>
                                <span>{app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}</span>
                                {app.appliedAt && (
                                  <span style={{ color: 'rgba(255, 255, 255, 0.9)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                                    • <Clock size={11} color="#ffffff" /> {new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                  </span>
                                )}
                              </span>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '0.78rem', position: 'relative', zIndex: 1 }}>
                              <a
                                href={`tel:${app.candidateMobile}`}
                                style={{
                                  color: '#ffffff',
                                  background: 'rgba(255, 255, 255, 0.22)',
                                  border: '1px solid rgba(255, 255, 255, 0.35)',
                                  padding: '4px 9px',
                                  borderRadius: '8px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontWeight: 700,
                                  textDecoration: 'none'
                                }}
                              >
                                📱 {app.candidateMobile}
                              </a>
                              <a
                                href={`mailto:${app.candidateEmail}`}
                                style={{
                                  color: '#ffffff',
                                  background: 'rgba(255, 255, 255, 0.22)',
                                  border: '1px solid rgba(255, 255, 255, 0.35)',
                                  padding: '4px 9px',
                                  borderRadius: '8px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontWeight: 700,
                                  textDecoration: 'none',
                                  wordBreak: 'break-all'
                                }}
                                title={app.candidateEmail}
                              >
                                ✉️ {app.candidateEmail}
                              </a>
                              <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                                💼 {app.candidateExperience || 'Fresher'}
                              </span>
                              <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                                🏙️ {app.candidateLocation || 'N/A'}
                              </span>
                              {app.candidateQualification && (
                                <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                                  🎂 {app.candidateQualification}
                                </span>
                              )}
                              {app.candidateResumeUrl && (
                                <a
                                  href={app.candidateResumeUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    color: '#ffffff',
                                    background: 'rgba(255, 255, 255, 0.25)',
                                    border: '1px solid rgba(255, 255, 255, 0.4)',
                                    padding: '4px 9px',
                                    borderRadius: '8px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontWeight: 700,
                                    textDecoration: 'none'
                                  }}
                                >
                                  <FileText size={12} color="#ffffff" /> Resume
                                </a>
                              )}
                            </div>

                            <div style={{
                              background: 'rgba(0, 0, 0, 0.22)',
                              borderRadius: '10px',
                              padding: '8px 12px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: '0.8rem',
                              border: '1px solid rgba(255, 255, 255, 0.18)',
                              color: '#ffffff',
                              position: 'relative',
                              zIndex: 1
                            }}>
                              <div>
                                <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>Fee: </span>
                                <strong style={{ color: '#fef08a' }}>₹{getAppPaymentAmount(app)}</strong>
                              </div>
                              <div>
                                <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>Incentive: </span>
                                <strong style={{ color: '#bbf7d0' }}>₹{app.incentiveAmount || 0}</strong>
                                {app.incentiveAmount > 0 && (
                                  <button
                                    onClick={() => handleToggleIncentiveStatus(app)}
                                    style={{
                                      marginLeft: '6px',
                                      background: app.incentiveStatus === 'Paid' ? '#10b981' : '#fef08a',
                                      color: app.incentiveStatus === 'Paid' ? '#fff' : '#854d0e',
                                      border: 'none',
                                      borderRadius: '4px',
                                      padding: '2px 6px',
                                      fontSize: '0.7rem',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    {app.incentiveStatus === 'Paid' ? 'Paid ✓' : 'Pay'}
                                  </button>
                                )}
                              </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', position: 'relative', zIndex: 1 }}>
                              <button
                                style={{
                                  padding: '8px 12px',
                                  fontSize: '0.8rem',
                                  fontWeight: 800,
                                  borderRadius: '8px',
                                  border: 'none',
                                  background: '#ffffff',
                                  color: '#0f172a',
                                  cursor: 'pointer',
                                  boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                                onClick={() => {
                                  setStatusModalApp(app);
                                  setNewAppStatus(app.status);
                                  setAdminNoteInput(app.adminNotes || '');
                                  setSelectedHrRef(app.referredBy || '');
                                }}
                              >
                                Update Status
                              </button>
                              <button
                                style={{
                                  padding: '8px 12px',
                                  fontSize: '0.8rem',
                                  fontWeight: 700,
                                  borderRadius: '8px',
                                  border: '1px solid rgba(255, 255, 255, 0.4)',
                                  background: 'rgba(255, 255, 255, 0.22)',
                                  color: '#ffffff',
                                  cursor: 'pointer',
                                  backdropFilter: 'blur(4px)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '4px'
                                }}
                                onClick={() => {
                                  setAppToSchedule(app);
                                  setInterviewModalOpen(true);
                                }}
                              >
                                <Calendar size={13} color="#ffffff" /> Schedule
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>HR / Employees Management</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Manage HR accounts and view their referral links.</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  style={{
                    background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 16px',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 6px rgba(124, 58, 237, 0.3)'
                  }}
                  onClick={() => handleTabChange('hr_managers')}
                >
                  <ShieldCheck size={16} /> 👑 HR Managers & Approvals
                </button>
                <button className="btn-primary" onClick={() => {
                  setHrToEdit(null);
                  setHrForm({ name: '', email: '', password: '', mobile: '', profilePhoto: '', branch: '', processType: 'regular', hrPayType: 'training' });
                  setHrError('');
                  setHrModalOpen(true);
                }}>
                  <Plus size={16} /> Add HR
                </button>
              </div>
            </div>

            {/* Process & Pay Mode Filter Tabs for HR List */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
              {[
                { id: 'all', label: `All HRs (${hrs.length})` },
                { id: 'regular', label: `💼 Regular Process (${hrs.filter(h => (h.processType || 'regular') === 'regular').length})` },
                { id: 'training', label: `🎓 Training Process (${hrs.filter(h => h.processType === 'training').length})` }
              ].map((t) => {
                const active = hrListProcessFilter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHrListProcessFilter(t.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '999px',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      border: active ? 'none' : '1px solid #cbd5e1',
                      background: active ? (t.id === 'training' ? '#7c3aed' : t.id === 'regular' ? '#2563eb' : '#0f172a') : '#ffffff',
                      color: active ? '#ffffff' : '#334155'
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '1rem' }}>
              {[
                { id: 'all', label: `All Pay Modes (${hrs.length})` },
                { id: 'training', label: `🎓 Training HR (${hrs.filter(h => (h.hrPayType || 'training') !== 'salary').length})` },
                { id: 'salary', label: `💰 Salary HR (${hrs.filter(h => h.hrPayType === 'salary').length})` }
              ].map((p) => {
                const active = hrListPayFilter === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setHrListPayFilter(p.id)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      border: active ? 'none' : '1px solid #cbd5e1',
                      background: active ? (p.id === 'salary' ? '#047857' : p.id === 'training' ? '#0284c7' : '#334155') : '#f8fafc',
                      color: active ? '#ffffff' : '#334155'
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="table-container hrs-desktop-table">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email / Mobile</th>
                    <th>Referral Code</th>
                    <th>Link Clicks</th>
                    <th>Candidates Applied</th>
                    <th>Incentives Earned</th>
                    <th>Follow-up HR</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {hrs
                    .filter(hr => hrListProcessFilter === 'all' || (hr.processType || 'regular') === hrListProcessFilter)
                    .filter(hr => hrListPayFilter === 'all' || (hr.hrPayType || 'training') === hrListPayFilter)
                    .map(hr => (
                    <tr key={hr.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ width: '40px', height: '40px', borderRadius: '50%', overflow: 'hidden', background: '#f1f5f9', border: '1.5px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {hr.profilePhoto ? (
                              <img src={hr.profilePhoto} alt={hr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <div style={{ fontWeight: 800, color: '#6366f1', fontSize: '1.05rem' }}>
                                {hr.name?.charAt(0)?.toUpperCase() || 'H'}
                              </div>
                            )}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: '#1e293b' }}>{hr.name}</div>
                            <div style={{ marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                              {hr.branch ? (
                                <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                  📍 {hr.branch}
                                </span>
                              ) : (
                                <span style={{ background: '#f8fafc', color: '#94a3b8', border: '1px solid #e2e8f0', padding: '2px 6px', borderRadius: '12px', fontSize: '0.68rem', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                                  📍 Unassigned
                                </span>
                              )}
                              <span style={{
                                background: hr.processType === 'training' ? '#f5f3ff' : '#f0fdf4',
                                color: hr.processType === 'training' ? '#6d28d9' : '#15803d',
                                border: hr.processType === 'training' ? '1px solid #ddd6fe' : '1px solid #bbf7d0',
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '0.7rem',
                                fontWeight: 800
                              }}>
                                {hr.processType === 'training' ? '🎓 Training' : '💼 Regular'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleHrPayType(hr)}
                                title={hr.hrPayType === 'salary' ? 'Salary HR (No closer incentives). Click to switch to Training' : 'Training HR (Closer incentives active). Click to switch to Salary'}
                                style={{
                                  background: hr.hrPayType === 'salary' ? '#ecfdf5' : '#e0f2fe',
                                  color: hr.hrPayType === 'salary' ? '#047857' : '#0369a1',
                                  border: hr.hrPayType === 'salary' ? '1px solid #6ee7b7' : '1px solid #7dd3fc',
                                  padding: '2px 8px',
                                  borderRadius: '12px',
                                  fontSize: '0.7rem',
                                  fontWeight: 800,
                                  cursor: 'pointer'
                                }}
                              >
                                {hr.hrPayType === 'salary' ? '💰 Salary HR' : '🎓 Training HR'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{hr.email}</div>
                        {(hr.mobile || hr.phone) ? (
                          <div style={{ fontSize: '0.78rem', color: '#047857', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                            <span style={{ fontSize: '0.85rem' }}>📱</span>
                            <a href={`tel:${hr.mobile || hr.phone}`} style={{ color: '#047857', textDecoration: 'none' }}>
                              {hr.mobile || hr.phone}
                            </a>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span>📱</span> <span>—</span>
                          </div>
                        )}
                      </td>
                      <td>
                        <span style={{ background: '#fef3c7', color: '#b45309', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
                          {hr.referralCode}
                        </span>
                        {hr.teamLeaderName && (
                          <div style={{ marginTop: '4px' }}>
                            <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '2px 6px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600 }}>
                              TL: {hr.teamLeaderName}
                            </span>
                          </div>
                        )}
                      </td>
                      <td style={{ fontWeight: 600, color: '#3b82f6' }}>{hr.linkClicks || 0}</td>
                      <td>
                        <div
                          onClick={() => {
                            setSelectedHrForCandidates(hr);
                            setHrCandidateSearch('');
                            setHrCandidateStatusFilter('all');
                          }}
                          style={{
                            background: '#ecfdf5',
                            color: '#065f46',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1.5px solid #a7f3d0',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            flexDirection: 'column',
                            gap: '2px',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = '#d1fae5';
                            e.currentTarget.style.transform = 'translateY(-1px)';
                            e.currentTarget.style.boxShadow = '0 3px 6px rgba(16, 185, 129, 0.2)';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = '#ecfdf5';
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.boxShadow = 'none';
                          }}
                          title={`Click to view all candidates referred by ${hr.name}`}
                        >
                          <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#047857', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            👥 {validApplications.filter(app => String(app.referredBy || '').toLowerCase() === String(hr.referralCode || '').toLowerCase()).length}
                            <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600 }}>Candidates</span>
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600 }}>
                            {getHrClosedApps(hr).filter(a => CLOSED_STATUSES.includes(String(a.status || '').toLowerCase())).length} closed ➔
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 700, color: '#059669' }}>
                        ₹{(hr.incentives || 0).toLocaleString()}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleOpenFollowUpConfig(hr)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: hr.isFollowUpHr ? '1.5px solid #10b981' : '1.5px solid #cbd5e1',
                            background: hr.isFollowUpHr ? '#ecfdf5' : '#f8fafc',
                            color: hr.isFollowUpHr ? '#047857' : '#64748b',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          title={hr.isFollowUpHr ? 'Click to configure Follow-up assigned HRs & Agents' : 'Click to enable Follow-up access'}
                        >
                          <Headphones size={13} color={hr.isFollowUpHr ? '#059669' : '#94a3b8'} />
                          {hr.isFollowUpHr
                            ? (Array.isArray(hr.followUpAssignedSources) && hr.followUpAssignedSources.length > 0 && !hr.followUpAssignedSources.includes('all')
                              ? `Assigned (${hr.followUpAssignedSources.length}) ✓`
                              : 'Assigned (All) ✓')
                            : 'Assign +'}
                        </button>
                        <div style={{ display: 'flex', gap: '4px', marginTop: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={async () => {
                              const nextVal = !hr.canAccessQrCode;
                              const res = await fetch(`${API_URL}/api/users/hr/${hr.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ canAccessQrCode: nextVal })
                              });
                              if (res.ok) {
                                setHrs(prev => prev.map(h => h.id === hr.id ? { ...h, canAccessQrCode: nextVal } : h));
                              }
                            }}
                            style={{
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: hr.canAccessQrCode ? '1px solid #2563eb' : '1px solid #cbd5e1',
                              background: hr.canAccessQrCode ? '#dbeafe' : '#f8fafc',
                              color: hr.canAccessQrCode ? '#1d4ed8' : '#64748b'
                            }}
                            title="Toggle QR Code Tab access for this HR"
                          >
                            {hr.canAccessQrCode ? 'QR ✓' : 'QR Off'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const nextVal = !hr.canAccessEnquiryLink;
                              const res = await fetch(`${API_URL}/api/users/hr/${hr.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ canAccessEnquiryLink: nextVal })
                              });
                              if (res.ok) {
                                setHrs(prev => prev.map(h => h.id === hr.id ? { ...h, canAccessEnquiryLink: nextVal } : h));
                              }
                            }}
                            style={{
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: hr.canAccessEnquiryLink ? '1px solid #7c3aed' : '1px solid #cbd5e1',
                              background: hr.canAccessEnquiryLink ? '#ede9fe' : '#f8fafc',
                              color: hr.canAccessEnquiryLink ? '#6d28d9' : '#64748b'
                            }}
                            title="Toggle Enquiry Link Tab access for this HR"
                          >
                            {hr.canAccessEnquiryLink ? 'Enq Link ✓' : 'Enq Link Off'}
                          </button>
                        </div>
                      </td>
                      <td><span className="badge badge-active">Active</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px', color: '#2563eb', background: '#eff6ff', borderColor: '#bfdbfe' }}
                            title="Edit HR Details & Photo"
                            onClick={() => {
                              const storedPhotos = (() => {
                                try { return JSON.parse(localStorage.getItem('hr_profile_photos') || '{}'); } catch { return {}; }
                              })();
                              const currentPhoto = hr.profilePhoto || storedPhotos[hr.id] || '';
                              setHrToEdit(hr);
                              setHrForm({
                                name: hr.name || '',
                                email: hr.email || '',
                                password: '',
                                mobile: hr.mobile || '',
                                profilePhoto: currentPhoto,
                                branch: hr.branch || '',
                                processType: hr.processType === 'training' ? 'training' : 'regular',
                                hrPayType: hr.hrPayType === 'salary' ? 'salary' : 'training'
                              });
                              setHrError('');
                              setHrModalOpen(true);
                            }}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '0.775rem', color: '#059669', background: '#ecfdf5', borderColor: '#a7f3d0', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            title="Edit HR Incentives"
                            onClick={() => {
                              setSelectedHrForIncentive(hr);
                              const initial = {};
                              getHrClosedApps(hr).forEach(app => { initial[app.id] = Number(app.incentiveAmount) || 0; });
                              setIncentiveInput(initial);
                              setIncentiveError('');
                              setIncentiveModalOpen(true);
                            }}
                          >
                            <Gift size={12} /> Candidate Incentives
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px', color: '#ef4444' }}
                            onClick={() => {
                              if (!window.confirm(`Delete HR ${hr.name}?`)) return;
                              fetch(`${API_URL}/api/users/hr/${hr.id}`, { method: 'DELETE' })
                              .then(() => fetchAllData());
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {hrs.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No HRs found. Add one to get started.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile HR Cards Grid (Visible on Mobile <= 768px, Hidden on Desktop) */}
            <div className="hrs-mobile-cards">
              {hrs.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#64748b', padding: '2rem', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  No HRs found. Add one to get started.
                </div>
              ) : (
                hrs
                  .filter(hr => hrListProcessFilter === 'all' || (hr.processType || 'regular') === hrListProcessFilter)
                  .filter(hr => hrListPayFilter === 'all' || (hr.hrPayType || 'training') === hrListPayFilter)
                  .map(hr => {
                  const appliedCount = validApplications.filter(app => String(app.referredBy || '').toLowerCase() === String(hr.referralCode || '').toLowerCase()).length;
                  const closedCount = getHrClosedApps(hr).filter(a => CLOSED_STATUSES.includes(String(a.status || '').toLowerCase())).length;
                  return (
                    <div
                      key={hr.id}
                      style={{
                        background: '#ffffff',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      {/* Top Row: Avatar + Name/Email + Active Badge */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                          <div style={{
                            width: '46px',
                            height: '46px',
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background: '#f8fafc',
                            border: '2px solid #e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: '0 2px 5px rgba(0,0,0,0.06)'
                          }}>
                            {hr.profilePhoto ? (
                              <img src={hr.profilePhoto} alt={hr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <div style={{ fontWeight: 800, color: '#4f46e5', fontSize: '1.15rem' }}>
                                {hr.name?.charAt(0)?.toUpperCase() || 'H'}
                              </div>
                            )}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {hr.name}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {hr.email}
                            </div>
                            {hr.mobile && (
                              <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 600 }}>
                                📱 {hr.mobile}
                              </div>
                            )}
                            {hr.branch ? (
                              <div style={{ marginTop: '3px' }}>
                                <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                  📍 {hr.branch}
                                </span>
                              </div>
                            ) : (
                              <div style={{ marginTop: '3px' }}>
                                <span style={{ background: '#f8fafc', color: '#94a3b8', border: '1px solid #e2e8f0', padding: '1px 6px', borderRadius: '12px', fontSize: '0.68rem', fontWeight: 500 }}>
                                  📍 Unassigned
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span className="badge badge-active" style={{ fontSize: '0.7rem', padding: '3px 8px' }}>Active</span>
                          <button
                            type="button"
                            onClick={() => handleToggleHrPayType(hr)}
                            style={{
                              background: hr.hrPayType === 'salary' ? '#ecfdf5' : '#e0f2fe',
                              color: hr.hrPayType === 'salary' ? '#047857' : '#0369a1',
                              border: hr.hrPayType === 'salary' ? '1px solid #6ee7b7' : '1px solid #7dd3fc',
                              padding: '3px 8px',
                              borderRadius: '12px',
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            {hr.hrPayType === 'salary' ? '💰 Salary HR' : '🎓 Training HR'}
                          </button>
                        </div>
                      </div>

                      {/* Metrics Pill Grid */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.78rem' }}>
                        <div style={{ background: '#fef3c7', color: '#92400e', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 600 }}>Referral:</span>
                          <span style={{ fontWeight: 800 }}>{hr.referralCode}</span>
                        </div>
                        <div style={{ background: '#eff6ff', color: '#1e40af', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '0.7rem', color: '#3b82f6', fontWeight: 600 }}>Clicks:</span>
                          <span style={{ fontWeight: 800 }}>{hr.linkClicks || 0}</span>
                        </div>
                        <div 
                          onClick={() => {
                            setSelectedHrForCandidates(hr);
                            setHrCandidateSearch('');
                            setHrCandidateStatusFilter('all');
                          }}
                          style={{ 
                            background: '#ecfdf5', 
                            color: '#065f46', 
                            padding: '6px 10px', 
                            borderRadius: '8px', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'space-between',
                            border: '1.5px solid #a7f3d0',
                            cursor: 'pointer'
                          }}
                          title={`View candidates for ${hr.name}`}
                        >
                          <span style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 700 }}>Candidates:</span>
                          <span style={{ fontWeight: 800, color: '#047857', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            {appliedCount} <span style={{ fontSize: '0.7rem', fontWeight: 500, color: '#047857' }}>({closedCount} closed)</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#059669' }}>›</span>
                          </span>
                        </div>
                        <div style={{ background: '#f0fdf4', color: '#166534', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '0.7rem', color: '#15803d', fontWeight: 600 }}>Earned:</span>
                          <span style={{ fontWeight: 800 }}>₹{(hr.incentives || 0).toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Follow-up Access Row */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: hr.isFollowUpHr ? '#ecfdf5' : '#f8fafc', borderRadius: '8px', border: hr.isFollowUpHr ? '1.5px solid #a7f3d0' : '1px solid #e2e8f0', marginBottom: '8px' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: hr.isFollowUpHr ? '#047857' : '#64748b', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Headphones size={14} color={hr.isFollowUpHr ? '#059669' : '#94a3b8'} /> Follow-up Central:
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenFollowUpConfig(hr)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: 'none',
                            background: hr.isFollowUpHr ? '#10b981' : '#e2e8f0',
                            color: hr.isFollowUpHr ? '#ffffff' : '#475569',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {hr.isFollowUpHr
                            ? (Array.isArray(hr.followUpAssignedSources) && hr.followUpAssignedSources.length > 0 && !hr.followUpAssignedSources.includes('all')
                              ? `Assigned (${hr.followUpAssignedSources.length}) ✓`
                              : 'Assigned (All) ✓')
                            : 'Assign +'}
                        </button>
                        <div style={{ display: 'flex', gap: '4px', marginTop: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={async () => {
                              const nextVal = !hr.canAccessQrCode;
                              const res = await fetch(`${API_URL}/api/users/hr/${hr.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ canAccessQrCode: nextVal })
                              });
                              if (res.ok) {
                                setHrs(prev => prev.map(h => h.id === hr.id ? { ...h, canAccessQrCode: nextVal } : h));
                              }
                            }}
                            style={{
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: hr.canAccessQrCode ? '1px solid #2563eb' : '1px solid #cbd5e1',
                              background: hr.canAccessQrCode ? '#dbeafe' : '#f8fafc',
                              color: hr.canAccessQrCode ? '#1d4ed8' : '#64748b'
                            }}
                            title="Toggle QR Code Tab access for this HR"
                          >
                            {hr.canAccessQrCode ? 'QR ✓' : 'QR Off'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const nextVal = !hr.canAccessEnquiryLink;
                              const res = await fetch(`${API_URL}/api/users/hr/${hr.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ canAccessEnquiryLink: nextVal })
                              });
                              if (res.ok) {
                                setHrs(prev => prev.map(h => h.id === hr.id ? { ...h, canAccessEnquiryLink: nextVal } : h));
                              }
                            }}
                            style={{
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: hr.canAccessEnquiryLink ? '1px solid #7c3aed' : '1px solid #cbd5e1',
                              background: hr.canAccessEnquiryLink ? '#ede9fe' : '#f8fafc',
                              color: hr.canAccessEnquiryLink ? '#6d28d9' : '#64748b'
                            }}
                            title="Toggle Enquiry Link Tab access for this HR"
                          >
                            {hr.canAccessEnquiryLink ? 'Enq Link ✓' : 'Enq Link Off'}
                          </button>
                        </div>
                      </div>
                      {/* Actions Bar */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '8px', paddingTop: '4px', borderTop: '1px solid #f1f5f9' }}>
                        <button
                          className="btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '0.78rem', color: '#2563eb', background: '#eff6ff', borderColor: '#bfdbfe', justifyContent: 'center' }}
                          onClick={() => {
                            const storedPhotos = (() => {
                              try { return JSON.parse(localStorage.getItem('hr_profile_photos') || '{}'); } catch { return {}; }
                            })();
                            const currentPhoto = hr.profilePhoto || storedPhotos[hr.id] || '';
                            setHrToEdit(hr);
                            setHrForm({
                              name: hr.name || '',
                              email: hr.email || '',
                              password: '',
                              mobile: hr.mobile || '',
                              profilePhoto: currentPhoto,
                              branch: hr.branch || '',
                              processType: hr.processType === 'training' ? 'training' : 'regular',
                              hrPayType: hr.hrPayType === 'salary' ? 'salary' : 'training'
                            });
                            setHrError('');
                            setHrModalOpen(true);
                          }}
                        >
                          <Edit size={13} /> Edit HR
                        </button>

                        <button
                          className="btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '0.78rem', color: '#059669', background: '#ecfdf5', borderColor: '#a7f3d0', justifyContent: 'center' }}
                          onClick={() => {
                            setSelectedHrForIncentive(hr);
                            const initial = {};
                            getHrClosedApps(hr).forEach(app => { initial[app.id] = Number(app.incentiveAmount) || 0; });
                            setIncentiveInput(initial);
                            setIncentiveError('');
                            setIncentiveModalOpen(true);
                          }}
                        >
                          <Gift size={13} /> Incentives
                        </button>

                        <button
                          className="btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '0.78rem', color: '#ef4444', background: '#fef2f2', borderColor: '#fecaca', justifyContent: 'center' }}
                          onClick={() => {
                            if (!window.confirm(`Delete HR ${hr.name}?`)) return;
                            fetch(`${API_URL}/api/users/hr/${hr.id}`, { method: 'DELETE' })
                            .then(() => fetchAllData());
                          }}
                          title="Delete HR"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    )}

        {activeTab === 'reports' && (
          <div>
            <h2 style={{ fontSize: '1.5rem', color: '#0f172a', marginBottom: '1.5rem' }}>Recruitment Analytics & Reports</h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#0f172a' }}>Applications by Category</h4>
                {kpis && kpis.charts && Object.entries(kpis.charts.appsByCategory).map(([cat, count]) => (
                  <div key={cat} style={{ marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', fontWeight: 600, marginBottom: '4px' }}>
                      <span>{cat}</span>
                      <span>{count} Applications</span>
                    </div>
                    <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '99px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.min(100, count * 25)}%`, background: '#2563eb' }} />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#0f172a' }}>Applications by Company</h4>
                {kpis && kpis.charts && Object.entries(kpis.charts.appsByCompany).map(([comp, count]) => (
                  <div key={comp} style={{ marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', fontWeight: 600, marginBottom: '4px' }}>
                      <span>{comp}</span>
                      <span>{count} Applications</span>
                    </div>
                    <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '99px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.min(100, count * 30)}%`, background: '#10b981' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'it_training' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a', margin: 0 }}>FIC IT Training & Placement Programs</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '4px 0 0 0' }}>
                  Manage multiple training processes (Process 1, Process 2, etc.) displayed to candidates.
                </p>
              </div>
              <button
                className="btn-primary"
                onClick={() => {
                  setItProcessToEdit(null);
                  setItModalOpen(true);
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <Plus size={16} /> Add New Process
              </button>
            </div>

            {itProcesses.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', background: '#fff', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <p style={{ color: '#64748b' }}>No IT Training Processes created yet.</p>
                <button
                  className="btn-primary"
                  onClick={() => {
                    setItProcessToEdit(null);
                    setItModalOpen(true);
                  }}
                  style={{ marginTop: '1rem' }}
                >
                  <Plus size={16} /> Add First Process
                </button>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  {['Placement', 'Fast Track', 'Course', 'Internship'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setActiveItCategoryTab(cat)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: '0.5rem 1rem',
                        fontSize: '1rem',
                        fontWeight: activeItCategoryTab === cat ? 'bold' : 'normal',
                        color: activeItCategoryTab === cat ? 'var(--primary-color)' : '#64748b',
                        borderBottom: activeItCategoryTab === cat ? '2px solid var(--primary-color)' : '2px solid transparent',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {cat} Programs
                    </button>
                  ))}
                </div>
                <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Process Name</th>
                      <th>Program & Role</th>
                      <th>Training Duration</th>
                      <th>Stipend</th>
                      <th>Bond & Originals</th>
                      <th>Training Cost</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itProcesses.filter(proc => (proc.itCategory || 'Placement') === activeItCategoryTab).map(proc => (
                      <tr key={proc.id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' }}>
                            <span style={{
                              fontWeight: 800,
                              color: '#1e40af',
                              background: '#dbeafe',
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '0.85rem'
                            }}>
                              {proc.processName}
                            </span>
                            <span style={{
                              fontWeight: 700,
                              color: proc.itCategory === 'Course' ? '#b45309' : proc.itCategory === 'Internship' ? '#047857' : '#6b21a8',
                              background: proc.itCategory === 'Course' ? '#fef3c7' : proc.itCategory === 'Internship' ? '#d1fae5' : '#f3e8ff',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '0.75rem',
                              border: `1px solid ${proc.itCategory === 'Course' ? '#f59e0b' : proc.itCategory === 'Internship' ? '#10b981' : '#d8b4fe'}`
                            }}>
                              {proc.itCategory || 'Placement'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <strong>{proc.role || 'Software Engineer Trainee'}</strong>
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{proc.programTitle}</div>
                        </td>
                        <td>
                          <strong>{proc.trainingPeriod || '6 Months'}</strong>
                          {proc.trainingSubtext && (
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{proc.trainingSubtext}</div>
                          )}
                        </td>
                        <td>
                          <strong style={{ color: '#047857' }}>₹{proc.stipend || '12,000'}</strong>
                          {proc.stipendSubtext && (
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{proc.stipendSubtext}</div>
                          )}
                        </td>
                        <td>
                          <div><strong>{proc.bondPeriod || '1 Year Bond'}</strong></div>
                          <span style={{ fontSize: '0.75rem', color: '#b45309', background: '#fef3c7', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                            {proc.originalsRequired || 'Originals Required'}
                          </span>
                        </td>
                        <td>
                          <strong style={{ color: '#1d4ed8', fontSize: '1rem' }}>{proc.trainingFee || '1.6 LPA'}</strong>
                        </td>
                        <td>
                          {proc.status === 'Active' ? (
                            <span className="badge badge-active">✓ Active</span>
                          ) : (
                            <span className="badge badge-rejected">✕ Inactive</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              className="btn-icon"
                              title="Edit Process"
                              onClick={() => {
                                setItProcessToEdit(proc);
                                setItModalOpen(true);
                              }}
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              className="btn-icon text-danger"
                              title="Delete Process"
                              onClick={() => handleDeleteItProcess(proc.id, proc.processName)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'hr-upcoming-incentives' && (
          <div className="fade-in">
            <div className="dashboard-header" style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 className="dashboard-title">HR Upcoming Incentives</h2>
                <p className="dashboard-subtitle">Track candidate applications that are currently in process and their expected incentives.</p>
              </div>
              {selectedHrForUpcomingDetails && (
                <button className="btn-secondary" onClick={() => setSelectedHrForUpcomingDetails(null)}>
                  &larr; Back to HR List
                </button>
              )}
            </div>

            {!selectedHrForUpcomingDetails ? (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>HR Name</th>
                      <th>Referral Code</th>
                      <th>Upcoming Candidates</th>
                      <th>Total Upcoming Amount</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingIncentivesData.length > 0 ? upcomingIncentivesData.map((data, idx) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ fontWeight: '600', color: '#1e293b' }}>{data.hrName}</div>
                          <span className="badge" style={{ marginTop: '4px' }}>{data.hr.role.toUpperCase()}</span>
                        </td>
                        <td><span className="badge badge-blue">{data.hr.referralCode}</span></td>
                        <td>{data.upcomingCount} Candidates</td>
                        <td style={{ fontWeight: '600', color: '#0d9488' }}>₹{data.upcomingAmount.toLocaleString()}</td>
                        <td>
                          <button className="btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setSelectedHrForUpcomingDetails(data)}>
                            View Candidates
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                          No upcoming incentives found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: '16px', padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', color: '#0f172a', fontWeight: '600', marginBottom: '4px' }}>Upcoming Candidates for {selectedHrForUpcomingDetails.hrName}</h3>
                    <p style={{ fontSize: '0.9rem', color: '#64748b', margin: 0 }}>Referral Code: {selectedHrForUpcomingDetails.hr.referralCode}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0d9488' }}>₹{selectedHrForUpcomingDetails.upcomingAmount.toLocaleString()}</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Total Expected</div>
                  </div>
                </div>

                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>S.No</th>
                          <th>Candidate Details</th>
                        <th>Job Info</th>
                        <th>Status</th>
                        <th>Expected Incentive</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedHrForUpcomingDetails.applications.map((app, index) => (
                        <tr key={app.id}>
                            <td style={{ fontWeight: 600, color: '#64748b' }}>{index + 1}</td>
                            <td>
                            <div style={{ fontWeight: '600', color: '#1e293b' }}>{app.candidateName}</div>
                            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{app.candidateEmail}</div>
                            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{app.candidatePhone}</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: '500' }}>{app.jobTitle}</div>
                            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{app.companyName}</div>
                          </td>
                          <td>
                            <span className={`status-badge status-${(app.status || 'Received').replace(/\s+/g, '-').toLowerCase()}`}>
                              {app.status || 'Received'}
                            </span>
                          </td>
                          <td style={{ fontWeight: '600', color: '#0d9488' }}>
                            ₹{(() => {
                              let amt = selectedHrForUpcomingDetails.hr.role === 'agent' || selectedHrForUpcomingDetails.hr.role === 'franchise' ? app.agentIncentiveAmount : app.incentiveAmount;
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
                                  if (selectedHrForUpcomingDetails.hr.role === 'agent' || selectedHrForUpcomingDetails.hr.role === 'franchise') {
                                     amt = isPaid ? (Number(job.partnerIncentivePaid) || 0) : (Number(job.partnerIncentiveFree) || 0);
                                  } else {
                                     amt = isPaid ? (Number(job.hrIncentivePaid) || 0) : (Number(job.hrIncentiveFree) || 0);
                                  }
                                }
                              }
                              return Number(amt) || 0;
                            })().toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
        {activeTab === 'manipal-payout-status' && (
          <ManipalPayoutManager
            API_URL={API_URL}
            applications={applications}
            interviews={interviews}
            companies={companies}
            onUpdateApplication={(updatedApp) => {
              setApplications(prev => prev.map(a => 
                (String(a.id) === String(updatedApp.id) || String(a._id) === String(updatedApp._id) || (updatedApp.id && String(a._id) === String(updatedApp.id)))
                  ? { ...a, ...updatedApp }
                  : a
              ));
            }}
            onBack={() => handleTabChange('dashboard')}
          />
        )}
        {(activeTab === 'hierarchy' || activeTab === 'hr_managers' || activeTab === 'team_leaders') && (
          <HierarchyManager
            API_URL={API_URL}
            currentUser={currentUser}
            hrs={hrs}
            initialMainView={activeTab === 'hr_managers' ? 'hr_managers' : activeTab === 'team_leaders' ? 'team_leaders' : 'branches'}
            onRefresh={fetchAllData}
          />
        )}
        {activeTab === 'follow_ups' && (
          <FollowUpCentralManager
            API_URL={API_URL}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'offer_targets' && (
          <OfferTargetsManager
            API_URL={API_URL}
            currentUser={currentUser}
          />
        )}


        {activeTab === 'mlm_settings' && (
          <AdminMlmSettingsManager
            API_URL={API_URL}
            currentUser={currentUser}
            showToast={(msg) => alert(msg)}
          />
        )}

        {activeTab === 'offer_letters' && (
          <OfferLettersManager
            API_URL={API_URL}
            currentUser={currentUser}
            adminApplications={applications}
            onUpdateApplication={(updatedApp) => {
              setApplications(prev => prev.map(a => 
                (String(a.id) === String(updatedApp.id) || String(a._id) === String(updatedApp._id) || (updatedApp.id && String(a._id) === String(updatedApp.id)))
                  ? { ...a, ...updatedApp }
                  : a
              ));
            }}
          />
        )}

        {activeTab === 'bank_proofs' && (
          <BankProofAdminManager
            API_URL={API_URL}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'videos' && (
          <div className="fade-in">
            <div style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.5rem', color: '#0f172a', margin: 0 }}>Enquiry Videos ({videos.length})</h2>
              <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '4px 0 0' }}>
                Videos added here are shown ONLY to candidates who scan the Videos QR Code or open the Videos Enquiry Link.
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!videoForm.title.trim() || !videoForm.videoUrl.trim()) return;
                setVideoSaving(true);
                try {
                  const res = await fetch(`${API_URL}/api/videos`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(videoForm)
                  });
                  if (res.ok) {
                    const created = await res.json();
                    setVideos(prev => [created, ...prev]);
                    setVideoForm({ title: '', description: '', videoUrl: '' });
                  }
                } finally {
                  setVideoSaving(false);
                }
              }}
              style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                <div>
                  <label className="form-label">Video Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="e.g. FIC Career Opportunity Overview"
                    value={videoForm.title}
                    onChange={(e) => setVideoForm(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">YouTube / Video URL *</label>
                  <input
                    type="url"
                    className="form-input"
                    required
                    placeholder="https://www.youtube.com/watch?v=... or MP4 URL"
                    value={videoForm.videoUrl}
                    onChange={(e) => setVideoForm(prev => ({ ...prev, videoUrl: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px', alignItems: 'end' }}>
                <div>
                  <label className="form-label">Description (Optional)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Short note about this video..."
                    value={videoForm.description}
                    onChange={(e) => setVideoForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Or Upload MP4 Video</label>
                  <input
                    type="file"
                    accept="video/*"
                    disabled={videoUploading}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setVideoUploading(true);
                      try {
                        const cloudUrl = await uploadToCloudinary(file);
                        if (cloudUrl) setVideoForm(prev => ({ ...prev, videoUrl: cloudUrl }));
                      } catch {
                        alert('Failed to upload video file. You can paste a YouTube or MP4 link instead.');
                      } finally {
                        setVideoUploading(false);
                      }
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn-primary" disabled={videoSaving || videoUploading}>
                  {videoUploading ? 'Uploading Video...' : videoSaving ? 'Saving...' : 'Add Video'}
                </button>
              </div>
            </form>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
              {videos.map((v) => {
                const ytMatch = String(v.videoUrl || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
                return (
                  <div key={v.id} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    {ytMatch ? (
                      <iframe
                        src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                        title={v.title}
                        style={{ width: '100%', height: '200px', border: 'none' }}
                        allowFullScreen
                      />
                    ) : (
                      <video src={v.videoUrl} controls style={{ width: '100%', height: '200px', background: '#000' }} />
                    )}
                    <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '10px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>{v.title}</h4>
                        {v.description && <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748b' }}>{v.description}</p>}
                      </div>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ color: '#dc2626', borderColor: '#fecaca', background: '#fef2f2', alignSelf: 'flex-end', padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={async () => {
                          const res = await fetch(`${API_URL}/api/videos/${v.id}`, { method: 'DELETE' });
                          if (res.ok) setVideos(prev => prev.filter(x => x.id !== v.id));
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {videos.length === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2.5rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', color: '#64748b' }}>
                  No videos added yet. Add a video above to show it in HR Videos QR Code &amp; Enquiry Link!
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ads' && (
          <AdsManager
            API_URL={API_URL}
            userRole="admin"
            currentUser={currentUser}
            companies={companies}
            jobs={jobs}
          />
        )}

        {activeTab === 'advertisements' && (
          <AdvertisementManager
            API_URL={API_URL}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'assets' && (
          <AssetsManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="admin"
          />
        )}

        {(activeTab === 'hr_attendance' || activeTab === 'hr_salary') && (
          <HrAttendanceSalaryManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="admin"
            defaultSection={activeTab === 'hr_salary' ? 'salary' : 'attendance'}
          />
        )}

        {activeTab === 'office_expenses' && (
          <OfficeExpensesManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="admin"
          />
        )}

        {activeTab === 'all_employees' && (
          <EmployeesDirectoryManager
            API_URL={API_URL}
            onDataChanged={fetchAllData}
          />
        )}

        {activeTab === 'it_team_reports' && (
          <ItTeamAdminManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="admin"
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="admin"
          />
        )}

        {activeTab === 'tl_reports' && (
          <TlDailyReportManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="admin"
          />
        )}

        {activeTab === 'hr_daily_reports' && (
          <HrDailyReportManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="admin"
            hrs={hrs}
          />
        )}

        {activeTab === 'wfh' && (
          <WfhHrManager
            API_URL={API_URL}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'partners_admin' && !selectedHrForCandidates && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a', margin: 0 }}>Partners Management</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '4px 0 0 0' }}>Manage partners/agents, referral tracking, and incentives.</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button className="btn-primary" onClick={() => {
                  setPartnerToEdit(null);
                  setPartnerForm({ name: '', email: '', password: '', mobile: '', parentHrId: hrs[0]?.id || '', profilePhoto: '' });
                  setPartnerError('');
                  setPartnerModalOpen(true);
                }}>
                  <Plus size={16} /> Add Partner
                </button>
              </div>
            </div>

            {/* DEDICATED PARTNER LEADERBOARDS (Top Sourced & Top Closers) */}
            {(() => {
              const partnerStats = (allAgents || [])
                .filter(p => p.name !== '__FOLLOW_UP_HR_MARKER__' && !String(p.email || '').startsWith('fu_'))
                .map(p => {
                const pCode = String(p.referralCode || '').toLowerCase().trim();
                const pApps = validApplications.filter(a => {
                  const ref = String(a.referredBy || '').toLowerCase().trim();
                  return pCode && ref === pCode;
                });
                const selectedApps = pApps.filter(isApplicationSelected);
                const closedApps = pApps.filter(isApplicationClosed);
                return {
                  ...p,
                  totalSourced: pApps.length,
                  totalSelected: selectedApps.length,
                  totalClosed: closedApps.length
                };
              });

              const topPartnerSourcers = [...partnerStats].sort((a,b) => b.totalSourced - a.totalSourced);
              const topPartnerSelected = [...partnerStats].sort((a,b) => b.totalSelected - a.totalSelected);
              const topPartnerClosers = [...partnerStats].sort((a,b) => b.totalClosed - a.totalClosed);

              return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '1.75rem' }}>
                  {/* Card 1: Top Applications Received (Partners) */}
                  <div style={{ background: '#fff', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>🚀 Top Applications Received (Partners)</h4>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Ranked by candidate applications sourced</span>
                      </div>
                      <span style={{ background: '#eff6ff', color: '#2563eb', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>
                        {topPartnerSourcers.length} Partners
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {topPartnerSourcers.slice(0, 5).map((partner, idx) => {
                        const parentHr = hrs.find(h => String(h.id || h._id) === String(partner.parentHrId)) ||
                          hrs.find(h => Array.isArray(h.agentCodes) && h.agentCodes.map(c => String(c).toLowerCase()).includes(String(partner.referralCode || '').toLowerCase()));
                        return (
                          <div
                            key={partner.id || idx}
                            onClick={() => { setSelectedHrForCandidates(partner); setHrCandidateSearch(''); setHrCandidateStatusFilter('all'); }}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f8fafc', borderRadius: '10px', cursor: 'pointer' }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: idx === 0 ? '#fef08a' : '#e2e8f0', color: idx === 0 ? '#a16207' : '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>
                                {idx + 1}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.88rem' }}>{partner.name}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                  <span style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: 600 }}>{partner.referralCode}</span>
                                  {parentHr && (
                                    <span style={{ fontSize: '0.72rem', color: '#4f46e5', fontWeight: 700 }}>• HR: {parentHr.name}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontWeight: 800, color: '#2563eb', fontSize: '1rem' }}>{partner.totalSourced}</span>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Applied</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card 2: Top Selected (Partners) */}
                  <div style={{ background: '#fff', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>🏆 Top Selected (Partners)</h4>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Ranked by Selected candidates only</span>
                      </div>
                      <span style={{ background: '#eff6ff', color: '#2563eb', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>
                        {topPartnerSelected.length} Partners
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {topPartnerSelected.slice(0, 5).map((partner, idx) => {
                        const parentHr = hrs.find(h => String(h.id || h._id) === String(partner.parentHrId)) ||
                          hrs.find(h => Array.isArray(h.agentCodes) && h.agentCodes.map(c => String(c).toLowerCase()).includes(String(partner.referralCode || '').toLowerCase()));
                        return (
                          <div
                            key={`psel-${partner.id || idx}`}
                            onClick={() => { setSelectedHrForCandidates(partner); setHrCandidateSearch(''); setHrCandidateStatusFilter('selected'); }}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f8fafc', borderRadius: '10px', cursor: 'pointer' }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: idx === 0 ? '#fef08a' : '#dbeafe', color: idx === 0 ? '#a16207' : '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>
                                {idx + 1}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.88rem' }}>{partner.name}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                  <span style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: 600 }}>{partner.referralCode}</span>
                                  {parentHr && (
                                    <span style={{ fontSize: '0.72rem', color: '#4f46e5', fontWeight: 700 }}>• HR: {parentHr.name}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontWeight: 800, color: '#2563eb', fontSize: '1rem' }}>{partner.totalSelected}</span>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Selected</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card 3: Top Closers (Partners) */}
                  <div style={{ background: '#fff', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>🤝 Top Closers (Partners)</h4>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Ranked by Joined / Closed candidates</span>
                      </div>
                      <span style={{ background: '#ecfdf5', color: '#059669', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>
                        {topPartnerClosers.length} Closers
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {topPartnerClosers.slice(0, 5).map((partner, idx) => {
                        const parentHr = hrs.find(h => String(h.id || h._id) === String(partner.parentHrId)) ||
                          hrs.find(h => Array.isArray(h.agentCodes) && h.agentCodes.map(c => String(c).toLowerCase()).includes(String(partner.referralCode || '').toLowerCase()));
                        return (
                          <div
                            key={partner.id || idx}
                            onClick={() => { setSelectedHrForCandidates(partner); setHrCandidateSearch(''); setHrCandidateStatusFilter('closed'); }}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f8fafc', borderRadius: '10px', cursor: 'pointer' }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: idx === 0 ? '#fef08a' : '#dcfce7', color: idx === 0 ? '#a16207' : '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>
                                {idx + 1}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.88rem' }}>{partner.name}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                  <span style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: 600 }}>{partner.referralCode}</span>
                                  {parentHr && (
                                    <span style={{ fontSize: '0.72rem', color: '#4f46e5', fontWeight: 700 }}>• HR: {parentHr.name}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontWeight: 800, color: '#059669', fontSize: '1rem' }}>{partner.totalClosed}</span>
                              <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600 }}>Closed</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Desktop Table View */}
            <div className="table-container hrs-desktop-table">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email / Mobile</th>
                    <th>Referral Code</th>
                    <th>Link Clicks</th>
                    <th>Candidates Applied</th>
                    <th>Incentives Earned</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allAgents.filter(p => p.name !== '__FOLLOW_UP_HR_MARKER__').map(partner => {
                    const partnerApps = validApplications.filter(app => String(app.referredBy || '').toLowerCase() === String(partner.referralCode || '').toLowerCase());
                    const closedCount = partnerApps.filter(a => CLOSED_STATUSES.includes(String(a.status || '').toLowerCase())).length;
                    const parentHr = hrs.find(h => h.id === partner.parentHrId);
                    return (
                      <tr key={partner.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '50%', overflow: 'hidden', background: '#f1f5f9', border: '1.5px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              {partner.profilePhoto ? (
                                <img src={partner.profilePhoto} alt={partner.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                <div style={{ fontWeight: 800, color: '#059669', fontSize: '1.05rem' }}>
                                  {partner.name?.charAt(0)?.toUpperCase() || 'P'}
                                </div>
                              )}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#1e293b' }}>{partner.name}</div>
                              {parentHr && (
                                <div style={{ fontSize: '0.72rem', color: '#6366f1', fontWeight: 600, marginTop: '2px' }}>
                                  HR: {parentHr.name}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: '#1e293b' }}>{partner.email}</div>
                          {(partner.mobile || partner.phone) ? (
                            <div style={{ fontSize: '0.78rem', color: '#047857', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                              <span>📱</span>
                              <a href={'tel:' + (partner.mobile || partner.phone)} style={{ color: '#047857', textDecoration: 'none' }}>
                                {partner.mobile || partner.phone}
                              </a>
                            </div>
                          ) : (
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <span>📱</span> <span>—</span>
                            </div>
                          )}
                        </td>
                        <td>
                          <span style={{ background: '#fef3c7', color: '#b45309', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
                            {partner.referralCode}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600, color: '#3b82f6' }}>{partner.linkClicks || 0}</td>
                        <td>
                          <div
                            onClick={() => {
                              setSelectedHrForCandidates(partner);
                              setHrCandidateSearch('');
                              setHrCandidateStatusFilter('all');
                            }}
                            style={{
                              background: '#ecfdf5',
                              color: '#065f46',
                              padding: '6px 12px',
                              borderRadius: '8px',
                              border: '1.5px solid #a7f3d0',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              flexDirection: 'column',
                              gap: '2px',
                              transition: 'all 0.15s ease'
                            }}
                            onMouseEnter={e => {
                              e.currentTarget.style.background = '#d1fae5';
                              e.currentTarget.style.transform = 'translateY(-1px)';
                              e.currentTarget.style.boxShadow = '0 3px 6px rgba(16, 185, 129, 0.2)';
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.background = '#ecfdf5';
                              e.currentTarget.style.transform = 'none';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                            title={'Click to view all candidates referred by ' + partner.name}
                          >
                            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#047857', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              👥 {partnerApps.length}
                              <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600 }}>Candidates</span>
                            </div>
                            <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600 }}>
                              {closedCount} closed →
                            </div>
                          </div>
                        </td>
                        <td style={{ fontWeight: 700, color: '#059669' }}>
                          ₹{(partner.incentives || 0).toLocaleString()}
                        </td>
                        <td><span className="badge badge-active">Active</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              className="btn-secondary"
                              style={{ padding: '4px 8px', color: '#2563eb', background: '#eff6ff', borderColor: '#bfdbfe' }}
                              title="Edit Partner Details"
                              onClick={() => {
                                setPartnerToEdit(partner);
                                setPartnerForm({
                                  name: partner.name || '',
                                  email: partner.email || '',
                                  password: '',
                                  mobile: partner.mobile || '',
                                  parentHrId: partner.parentHrId || (hrs[0]?.id || ''),
                                  profilePhoto: partner.profilePhoto || ''
                                });
                                setPartnerError('');
                                setPartnerModalOpen(true);
                              }}
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              className="btn-secondary"
                              style={{ padding: '4px 10px', fontSize: '0.775rem', color: '#059669', background: '#ecfdf5', borderColor: '#a7f3d0', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              title="Edit Partner Incentives"
                              onClick={() => {
                                setSelectedHrForIncentive(partner);
                                const initial = {};
                                partnerApps.forEach(app => { initial[app.id] = Number(app.incentiveAmount) || 0; });
                                setIncentiveInput(initial);
                                setIncentiveError('');
                                setIncentiveModalOpen(true);
                              }}
                            >
                              <Gift size={12} /> Candidate Incentives
                            </button>
                            <button
                              className="btn-secondary"
                              style={{ padding: '4px 8px', color: '#ef4444' }}
                              onClick={async () => {
                                if (!window.confirm('Delete Partner ' + partner.name + '?')) return;
                                try {
                                  const hrId = partner.parentHrId;
                                  const url = hrId ? (API_URL + '/api/users/hr/' + hrId + '/agents/' + partner.id) : (API_URL + '/api/users/agents/' + partner.id);
                                  await fetch(url, { method: 'DELETE' });
                                  fetchAllData();
                                } catch (e) {
                                  console.error(e);
                                }
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {allAgents.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No partners found. Add one to get started.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Partner Cards Grid (Visible on Mobile <= 768px, Hidden on Desktop) */}
            <div className="hrs-mobile-cards">
              {allAgents.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#64748b', padding: '2rem', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  No partners found. Add one to get started.
                </div>
              ) : (
                allAgents.filter(p => p.name !== '__FOLLOW_UP_HR_MARKER__' && !String(p.email || '').startsWith('fu_')).map(partner => {
                  const partnerApps = validApplications.filter(app => String(app.referredBy || '').toLowerCase() === String(partner.referralCode || '').toLowerCase());
                  const closedCount = partnerApps.filter(a => CLOSED_STATUSES.includes(String(a.status || '').toLowerCase())).length;
                  const parentHr = hrs.find(h => String(h.id || h._id) === String(partner.parentHrId)) ||
                    hrs.find(h => Array.isArray(h.agentCodes) && h.agentCodes.map(c => String(c).toLowerCase()).includes(String(partner.referralCode || '').toLowerCase()));
                  return (
                    <div
                      key={partner.id}
                      style={{
                        background: '#ffffff',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                          <div style={{
                            width: '46px',
                            height: '46px',
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background: '#f8fafc',
                            border: '2px solid #e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: '0 2px 5px rgba(0,0,0,0.06)'
                          }}>
                            {partner.profilePhoto ? (
                              <img src={partner.profilePhoto} alt={partner.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <div style={{ fontWeight: 800, color: '#059669', fontSize: '1.15rem' }}>
                                {partner.name?.charAt(0)?.toUpperCase() || 'P'}
                              </div>
                            )}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {partner.name}
                            </div>
                            {parentHr && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '2px 8px', fontSize: '0.74rem', fontWeight: 700, marginTop: '3px', marginBottom: '3px' }}>
                                👤 Managing HR: {parentHr.name} ({parentHr.referralCode || 'HR'})
                              </div>
                            )}
                            <div style={{ fontSize: '0.78rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {partner.email}
                            </div>
                            {partner.mobile && (
                              <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 600 }}>
                                📱 {partner.mobile}
                              </div>
                            )}
                          </div>
                        </div>
                        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                          <span className="badge badge-active" style={{ fontSize: '0.7rem', padding: '3px 8px' }}>Active</span>
                          <button
                            type="button"
                            onClick={() => handleToggleHrPayType(hr)}
                            style={{
                              background: hr.hrPayType === 'salary' ? '#ecfdf5' : '#e0f2fe',
                              color: hr.hrPayType === 'salary' ? '#047857' : '#0369a1',
                              border: hr.hrPayType === 'salary' ? '1px solid #6ee7b7' : '1px solid #7dd3fc',
                              padding: '3px 8px',
                              borderRadius: '12px',
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            {hr.hrPayType === 'salary' ? '💰 Salary HR' : '🎓 Training HR'}
                          </button>
                        </div>
                      </div>

                      {/* Metrics Pill Grid */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.78rem' }}>
                        <div style={{ background: '#fef3c7', color: '#92400e', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 600 }}>Referral:</span>
                          <span style={{ fontWeight: 800 }}>{partner.referralCode}</span>
                        </div>
                        <div style={{ background: '#eff6ff', color: '#1e40af', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '0.7rem', color: '#3b82f6', fontWeight: 600 }}>Clicks:</span>
                          <span style={{ fontWeight: 800 }}>{partner.linkClicks || 0}</span>
                        </div>
                        <div 
                          onClick={() => {
                            setSelectedHrForCandidates(partner);
                            setHrCandidateSearch('');
                            setHrCandidateStatusFilter('all');
                          }}
                          style={{ 
                            background: '#ecfdf5', 
                            color: '#065f46', 
                            padding: '6px 10px', 
                            borderRadius: '8px', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'space-between',
                            border: '1.5px solid #a7f3d0',
                            cursor: 'pointer'
                          }}
                          title={'View candidates for ' + partner.name}
                        >
                          <span style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 700 }}>Candidates:</span>
                          <span style={{ fontWeight: 800, color: '#047857', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            {partnerApps.length} <span style={{ fontSize: '0.7rem', fontWeight: 500, color: '#047857' }}>({closedCount} closed)</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#059669' }}>→</span>
                          </span>
                        </div>
                        <div style={{ background: '#f0fdf4', color: '#166534', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '0.7rem', color: '#15803d', fontWeight: 600 }}>Earned:</span>
                          <span style={{ fontWeight: 800 }}>₹{(partner.incentives || 0).toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Actions Bar */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '8px', paddingTop: '4px', borderTop: '1px solid #f1f5f9' }}>
                        <button
                          className="btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '0.78rem', color: '#2563eb', background: '#eff6ff', borderColor: '#bfdbfe', justifyContent: 'center' }}
                          onClick={() => {
                            setPartnerToEdit(partner);
                            setPartnerForm({
                              name: partner.name || '',
                              email: partner.email || '',
                              password: '',
                              mobile: partner.mobile || '',
                              parentHrId: partner.parentHrId || (hrs[0]?.id || ''),
                              profilePhoto: partner.profilePhoto || ''
                            });
                            setPartnerError('');
                            setPartnerModalOpen(true);
                          }}
                        >
                          <Edit size={13} /> Edit Partner
                        </button>

                        <button
                          className="btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '0.78rem', color: '#059669', background: '#ecfdf5', borderColor: '#a7f3d0', justifyContent: 'center' }}
                          onClick={() => {
                            setSelectedHrForIncentive(partner);
                            const initial = {};
                            partnerApps.forEach(app => { initial[app.id] = Number(app.incentiveAmount) || 0; });
                            setIncentiveInput(initial);
                            setIncentiveError('');
                            setIncentiveModalOpen(true);
                          }}
                        >
                          <Gift size={13} /> Incentives
                        </button>

                        <button
                          className="btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '0.78rem', color: '#ef4444', background: '#fef2f2', borderColor: '#fecaca', justifyContent: 'center' }}
                          onClick={async () => {
                            if (!window.confirm('Delete Partner ' + partner.name + '?')) return;
                            try {
                              const hrId = partner.parentHrId;
                              const url = hrId ? (API_URL + '/api/users/hr/' + hrId + '/agents/' + partner.id) : (API_URL + '/api/users/agents/' + partner.id);
                              await fetch(url, { method: 'DELETE' });
                              fetchAllData();
                            } catch (e) {
                              console.error(e);
                            }
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
        
        {activeTab === 'payouts' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a', margin: 0 }}>HR Incentives & Payouts</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '4px 0 0 0' }}>
                  Track and manage incentive payments for HR referrals across all applications.
                </p>
              </div>
            </div>

            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#1e293b', margin: '0 0 0.5rem 0' }}>IT Training Process Incentives (Global)</h3>
              <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '0 0 1.5rem 0' }}>Set the universal HR incentive payout for each IT Training process. This applies universally to all candidate selections.</p>
              
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                {Array.from(new Set(itProcesses.filter(it => it.itCategory === 'Placement').map(p => p.processName?.toUpperCase().trim()))).filter(Boolean).sort().map(pName => (
                  <div key={pName} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                     <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>{pName} (₹)</label>
                     <input 
                       type="number" 
                       value={globalItIncentives[pName] || ''} 
                       onChange={(e) => handleUpdateGlobalItIncentive(pName, e.target.value)} 
                       style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', width: '120px' }} 
                     />
                  </div>
                ))}
              </div>
              <button onClick={saveGlobalItIncentives} style={{ marginTop: '1rem', background: '#3b82f6', color: 'white', padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>Save Global Incentives</button>
            </div>

            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>HR Details</th>
                    <th>Referral Code</th>
                    <th>Closed Candidates</th>
                    <th>Total Incentive Earned</th>
                    <th>Payout Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const allReferrers = [...hrs, ...allAgents];
                    const hrPayoutsList = allReferrers.map(hr => {
                      const hrApps = applications.filter(app => app.referredBy === hr.referralCode && (app.status === 'Selected' || app.status === 'Converted'));
                      let totalIncentiveEarned = 0;
                      let totalPending = 0;
                      let totalRequested = 0;
                      let totalPaid = 0;
                      const pendingAppIds = [];

                      hrApps.forEach(app => {
                        const amt = app.incentiveAmount || 0;
                        totalIncentiveEarned += amt;
                        if (app.incentiveStatus === 'Paid') {
                          totalPaid += amt;
                        } else if (app.incentiveStatus === 'Withdraw Requested') {
                          totalRequested += amt;
                          if (amt > 0) pendingAppIds.push(app.id);
                        } else {
                          totalPending += amt;
                          if (amt > 0) pendingAppIds.push(app.id);
                        }
                      });

                      return {
                        id: hr.id,
                        referralCode: hr.referralCode,
                        hrName: hr.name,
                        hrEmail: hr.email,
                        role: hr.role,
                        closedCandidates: hrApps.length,
                        totalIncentiveEarned,
                        totalPending,
                        totalRequested,
                        totalPaid,
                        appIds: pendingAppIds,
                        bankAccountNumber: hr.bankAccountNumber,
                        bankIfscCode: hr.bankIfscCode
                      };
                    }); // Removed filter so ALL HRs show up
                    
                    if (hrPayoutsList.length === 0) {
                      return (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                            No incentives assigned yet. Assign incentives to HRs when candidates are Selected/Converted.
                          </td>
                        </tr>
                      );
                    }

                    return hrPayoutsList.map(hr => {
                      const totalToPay = hr.totalPending + hr.totalRequested;
                      return (
                      <tr key={hr.referralCode}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#1e293b', cursor: 'pointer', display: 'inline-block', borderBottom: '1px dashed #94a3b8' }} onClick={() => setBankInfoModal(hr)} title="Click to view Bank Details">
                            {hr.hrName} <span style={{ fontSize: '0.7rem', color: hr.role === 'agent' ? '#8b5cf6' : '#f59e0b', background: hr.role === 'agent' ? '#f3e8ff' : '#fef3c7', padding: '2px 4px', borderRadius: '4px', marginLeft: '6px' }}>{hr.role === 'agent' ? 'Partner' : 'HR'}</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{hr.hrEmail}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: '#2563eb' }}>{hr.referralCode}</div>
                        </td>
                        <td style={{ fontWeight: 700, textAlign: 'center' }}>
                          <span style={{ background: '#f1f5f9', padding: '4px 12px', borderRadius: '12px', color: '#334155' }}>
                            {hr.closedCandidates}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, color: '#059669', fontSize: '1rem' }}>₹{hr.totalIncentiveEarned}</td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                              Paid: <span style={{ color: '#10b981', fontWeight: 600 }}>₹{hr.totalPaid}</span>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                              Pending: <span style={{ color: '#94a3b8', fontWeight: 600 }}>₹{hr.totalPending}</span>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                              Requested: <span style={{ color: hr.totalRequested > 0 ? '#f59e0b' : '#94a3b8', fontWeight: 600 }}>₹{hr.totalRequested}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  title={`Pay (₹${totalToPay})`}
                                  disabled={totalToPay === 0}
                                  onClick={() => handleBatchPayout(hr.appIds, totalToPay, hr.hrName)}
                                  style={{
                                    background: totalToPay > 0 ? '#d1fae5' : '#f1f5f9',
                                    color: totalToPay > 0 ? '#059669' : '#94a3b8',
                                    border: totalToPay > 0 ? '1px solid #34d399' : '1px solid #cbd5e1',
                                    borderRadius: '6px',
                                    padding: '6px',
                                    cursor: totalToPay > 0 ? 'pointer' : 'not-allowed',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                  }}
                                >
                                  <Check size={16} strokeWidth={3} />
                                </button>
                                <button
                                  title={`Cancel (₹${totalToPay})`}
                                  disabled={totalToPay === 0}
                                  onClick={() => handleBatchCancel(allReferrers.find(h => h.referralCode === hr.referralCode)?.id, hr.appIds, totalToPay, hr.hrName)}
                                  style={{
                                    background: totalToPay > 0 ? '#fee2e2' : '#f1f5f9',
                                    color: totalToPay > 0 ? '#dc2626' : '#94a3b8',
                                    border: totalToPay > 0 ? '1px solid #f87171' : '1px solid #cbd5e1',
                                    borderRadius: '6px',
                                    padding: '6px',
                                    cursor: totalToPay > 0 ? 'pointer' : 'not-allowed',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                  }}
                                >
                                  <X size={16} strokeWidth={3} />
                                </button>
                              </div>
                            <button
                              onClick={() => {
                                const originalHr = allReferrers.find(h => h.referralCode === hr.referralCode);
                                if (originalHr) {
                                  setSelectedHrForIncentive(originalHr);
                                  const initial = {};
                                  const hrApps = applications.filter(app => app.referredBy === originalHr.referralCode && (app.status === 'Selected' || app.status === 'Converted'));
                                  hrApps.forEach(app => { initial[app.id] = Number(app.incentiveAmount) || 0; });
                                  setIncentiveInput(initial);
                                  setIncentiveError('');
                                  setIncentiveModalOpen(true);
                                }
                              }}
                              style={{
                                background: 'transparent',
                                color: '#2563eb',
                                border: '1px solid #bfdbfe',
                                borderRadius: '6px',
                                padding: '4px 8px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Gift size={12} /> Manage Incentives
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'client_dashboard' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Building2 size={24} color="#2563eb" /> Client Portal & Accounts
                </h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                  Manage corporate client logins and view real-time banking pipelines.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={() => setClientSubTab('pipeline')}
                    style={{
                      padding: '7px 16px',
                      borderRadius: '8px',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: clientSubTab === 'pipeline' ? '#ffffff' : 'transparent',
                      color: clientSubTab === 'pipeline' ? '#1e293b' : '#64748b',
                      boxShadow: clientSubTab === 'pipeline' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                    }}
                  >
                    Live Pipeline View
                  </button>
                  <button
                    type="button"
                    onClick={() => setClientSubTab('accounts')}
                    style={{
                      padding: '7px 16px',
                      borderRadius: '8px',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: clientSubTab === 'accounts' ? '#ffffff' : 'transparent',
                      color: clientSubTab === 'accounts' ? '#1e293b' : '#64748b',
                      boxShadow: clientSubTab === 'accounts' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                    }}
                  >
                    Client Accounts ({clients.length})
                  </button>
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setClientToEdit(null);
                    setClientForm({ name: '', email: '', mobile: '', password: '' });
                    setClientError('');
                    setClientModalOpen(true);
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', fontWeight: 600 }}
                >
                  <Plus size={16} /> Add Client
                </button>
              </div>
            </div>

            {clientSubTab === 'pipeline' ? (
              <div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '10px 16px',
                  marginBottom: '1rem',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Building2 size={16} color="#2563eb" /> Preview Portal for Client:
                    </span>
                    <select
                      value={previewClientId}
                      onChange={(e) => setPreviewClientId(e.target.value)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        color: '#0f172a',
                        background: '#ffffff',
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="all">🌟 All Banks (Super Admin Full Pipeline)</option>
                      {clients.map(c => (
                        <option key={c.id || c.email} value={c.id || c.email}>
                          👤 {c.name} ({Array.isArray(c.allowedBanks) && c.allowedBanks.length > 0 ? `${c.allowedBanks.length} Banks Assigned` : 'All Banks'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenBankModal(clients.find(c => (c.id || c.email) === previewClientId) || null)}
                    className="btn-primary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '0.825rem',
                      fontWeight: 600,
                      background: '#2563eb',
                      border: 'none',
                      color: '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    <Building2 size={15} /> Manage Client Access (Banks & Jobs)
                  </button>
                </div>

                <ClientDashboard
                  API_URL={API_URL}
                  currentUser={currentUser}
                  sidebarOpen={sidebarOpen}
                  setSidebarOpen={setSidebarOpen}
                  isEmbedded={true}
                  allowedBanksFilter={previewClientId !== 'all' ? (clients.find(c => (c.id || c.email) === previewClientId)?.allowedBanks || null) : null}
                  allowedJobsFilter={previewClientId !== 'all' ? (clients.find(c => (c.id || c.email) === previewClientId)?.allowedJobs || null) : null}
                  onOpenManageBanks={() => handleOpenBankModal(clients.find(c => (c.id || c.email) === previewClientId) || null)}
                />
              </div>
            ) : (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Client Name</th>
                      <th>Email (Login User ID)</th>
                      <th>Mobile Number</th>
                      <th>Portal Access</th>
                      <th>Created Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                          No client accounts created yet. Click "+ Add Client" to create one.
                        </td>
                      </tr>
                    ) : (
                      clients.map(cl => (
                        <tr key={cl.id || cl.email}>
                          <td style={{ fontWeight: 700, color: '#0f172a' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.95rem', border: '1px solid #bfdbfe' }}>
                                {(cl.name || 'C').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div>{cl.name || 'Client Partner'}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 500 }}>ID: {cl.id || 'usr_client'}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontWeight: 600, color: '#1e293b' }}>{cl.email}</span>
                              <button
                                type="button"
                                title="Copy Email / User ID"
                                onClick={() => {
                                  navigator.clipboard.writeText(cl.email);
                                  setCopiedClientId(cl.id || cl.email);
                                  setTimeout(() => setCopiedClientId(null), 2000);
                                }}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: copiedClientId === (cl.id || cl.email) ? '#10b981' : '#94a3b8' }}
                              >
                                {copiedClientId === (cl.id || cl.email) ? <Check size={14} /> : <Copy size={14} />}
                              </button>
                            </div>
                          </td>
                          <td>
                            {cl.mobile ? (
                              <span style={{ color: '#334155', fontWeight: 500 }}>{cl.mobile}</span>
                            ) : (
                              <span style={{ color: '#94a3b8' }}>—</span>
                            )}
                          </td>
                          <td>
                            {Array.isArray(cl.allowedBanks) && cl.allowedBanks.length > 0 ? (
                              <div>
                                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                                    <Building2 size={12} /> {cl.allowedBanks.length} Banks
                                  </span>
                                  {Array.isArray(cl.allowedJobs) && cl.allowedJobs.length > 0 ? (
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#f5f3ff', color: '#7c3aed', border: '1px solid #ddd6fe', padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                                      <Briefcase size={12} /> {cl.allowedJobs.length} Jobs
                                    </span>
                                  ) : (
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', padding: '3px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 600 }}>
                                      All Jobs
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '3px', maxWidth: '240px', whiteSpace: 'normal', lineHeight: '1.3' }}>
                                  {cl.allowedBanks.join(', ')}
                                </div>
                              </div>
                            ) : (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                                <CheckCircle size={12} /> All Banks & Jobs
                              </span>
                            )}
                          </td>
                          <td style={{ color: '#64748b', fontSize: '0.85rem' }}>
                            {cl.createdAt ? new Date(cl.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Active'}
                          </td>
                          <td>
                            <span className="badge badge-active">Active</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                className="btn-secondary"
                                style={{ padding: '5px 9px', color: '#1d4ed8', background: '#eff6ff', borderColor: '#bfdbfe' }}
                                title="Configure Allowed Banks & Jobs"
                                onClick={() => handleOpenBankModal(cl)}
                              >
                                <Building2 size={14} />
                              </button>
                              <button
                                className="btn-secondary"
                                style={{ padding: '5px 9px', color: '#2563eb', background: '#eff6ff', borderColor: '#bfdbfe' }}
                                title="Edit Client"
                                onClick={() => {
                                  setClientToEdit(cl);
                                  setClientForm({
                                    name: cl.name || '',
                                    email: cl.email || '',
                                    mobile: cl.mobile || '',
                                    password: '',
                                    allowedBanks: Array.isArray(cl.allowedBanks) ? cl.allowedBanks : [],
                                    allowedJobs: Array.isArray(cl.allowedJobs) ? cl.allowedJobs : []
                                  });
                                  setClientError('');
                                  setClientModalOpen(true);
                                }}
                              >
                                <Edit size={14} />
                              </button>
                              <button
                                className="btn-secondary"
                                style={{ padding: '5px 9px', color: '#ef4444' }}
                                title="Delete Client Account"
                                onClick={() => handleDeleteClient(cl)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}


        {activeTab === 'admin_profile' && (
          <div style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '3rem' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.6rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 800 }}>
                  <UserCog size={28} color="#f59e0b" /> Admin Profile & Security Settings
                </h2>
                <p style={{ color: '#64748b', fontSize: '0.92rem', marginTop: '4px' }}>
                  Manage your Super Admin login credentials, contact info, and system security controls.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', 
                  color: '#92400e', 
                  padding: '6px 14px', 
                  borderRadius: '20px', 
                  fontWeight: 700, 
                  fontSize: '0.82rem',
                  border: '1px solid #fcd34d'
                }}>
                  <ShieldCheck size={16} /> Super Admin Privilege
                </span>
              </div>
            </div>

            {/* Profile Message Alert */}
            {adminProfileMsg.text && (
              <div style={{
                marginBottom: '1.25rem',
                padding: '14px 18px',
                borderRadius: '10px',
                fontSize: '0.92rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: adminProfileMsg.type === 'error' ? '#fef2f2' : '#f0fdf4',
                color: adminProfileMsg.type === 'error' ? '#dc2626' : '#15803d',
                border: `1px solid ${adminProfileMsg.type === 'error' ? '#fecaca' : '#bbf7d0'}`
              }}>
                {adminProfileMsg.type === 'error' ? <XCircle size={18} /> : <CheckCircle size={18} />}
                <span>{adminProfileMsg.text}</span>
              </div>
            )}

            {/* Password Message Alert */}
            {adminPasswordMsg.text && (
              <div style={{
                marginBottom: '1.25rem',
                padding: '14px 18px',
                borderRadius: '10px',
                fontSize: '0.92rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: adminPasswordMsg.type === 'error' ? '#fef2f2' : '#f0fdf4',
                color: adminPasswordMsg.type === 'error' ? '#dc2626' : '#15803d',
                border: `1px solid ${adminPasswordMsg.type === 'error' ? '#fecaca' : '#bbf7d0'}`
              }}>
                {adminPasswordMsg.type === 'error' ? <XCircle size={18} /> : <CheckCircle size={18} />}
                <span>{adminPasswordMsg.text}</span>
              </div>
            )}

            {/* 2-Column Responsive Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
              
              {/* CARD 1: Profile Information */}
              <div style={{ 
                background: '#ffffff', 
                borderRadius: '16px', 
                padding: '1.75rem', 
                border: '1px solid #e2e8f0', 
                boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Admin Profile Details</h3>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>Your visible display name and contact credentials</p>
                  </div>
                </div>

                <form onSubmit={handleAdminProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', flex: 1 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Admin Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type="text" 
                        value={adminProfileData.name} 
                        onChange={(e) => setAdminProfileData({ ...adminProfileData, name: e.target.value })}
                        required
                        placeholder="e.g. Super Admin"
                        style={{ 
                          width: '100%', 
                          padding: '10px 14px 10px 38px', 
                          borderRadius: '8px', 
                          border: '1px solid #cbd5e1', 
                          fontSize: '0.92rem', 
                          outline: 'none',
                          color: '#0f172a'
                        }}
                      />
                      <User size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Login Email Address <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type="email" 
                        value={adminProfileData.email} 
                        onChange={(e) => setAdminProfileData({ ...adminProfileData, email: e.target.value })}
                        required
                        placeholder="e.g. admin@forgeindiaconnect.in"
                        style={{ 
                          width: '100%', 
                          padding: '10px 14px 10px 38px', 
                          borderRadius: '8px', 
                          border: '1px solid #cbd5e1', 
                          fontSize: '0.92rem', 
                          outline: 'none',
                          color: '#0f172a'
                        }}
                      />
                      <Mail size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                    </div>
                    <span style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
                      Used to log into the Admin portal. Must be unique.
                    </span>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Mobile / WhatsApp Number
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type="tel" 
                        value={adminProfileData.mobile} 
                        onChange={(e) => setAdminProfileData({ ...adminProfileData, mobile: e.target.value })}
                        placeholder="e.g. 9876543210"
                        style={{ 
                          width: '100%', 
                          padding: '10px 14px 10px 38px', 
                          borderRadius: '8px', 
                          border: '1px solid #cbd5e1', 
                          fontSize: '0.92rem', 
                          outline: 'none',
                          color: '#0f172a'
                        }}
                      />
                      <Phone size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                    </div>
                    <span style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
                      Optional mobile number for alerts & authentication.
                    </span>
                  </div>

                  <div style={{ marginTop: 'auto', paddingTop: '1rem' }}>
                    <button 
                      type="submit" 
                      disabled={adminProfileSaving}
                      className="btn-primary" 
                      style={{ 
                        width: '100%', 
                        padding: '11px 16px', 
                        borderRadius: '8px', 
                        fontWeight: 700, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        gap: '8px',
                        background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
                        cursor: adminProfileSaving ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <Check size={18} /> {adminProfileSaving ? 'Saving Profile...' : 'Save Profile Changes'}
                    </button>
                  </div>
                </form>
              </div>

              {/* CARD 2: Security & Password Management */}
              <div style={{ 
                background: '#ffffff', 
                borderRadius: '16px', 
                padding: '1.75rem', 
                border: '1px solid #e2e8f0', 
                boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Key size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Change Password</h3>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>Verify old password to update login secret</p>
                  </div>
                </div>

                <form onSubmit={handleAdminPasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', flex: 1 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Current / Old Password <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type={showOldPass ? 'text' : 'password'} 
                        value={adminPasswordData.oldPassword} 
                        onChange={(e) => setAdminPasswordData({ ...adminPasswordData, oldPassword: e.target.value })}
                        required
                        placeholder="Enter current password"
                        style={{ 
                          width: '100%', 
                          padding: '10px 42px 10px 38px', 
                          borderRadius: '8px', 
                          border: '1px solid #cbd5e1', 
                          fontSize: '0.92rem', 
                          outline: 'none',
                          color: '#0f172a'
                        }}
                      />
                      <Lock size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                      <button
                        type="button"
                        onClick={() => setShowOldPass(!showOldPass)}
                        style={{ position: 'absolute', right: '12px', top: '10px', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0 }}
                      >
                        {showOldPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      New Password <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type={showNewPass ? 'text' : 'password'} 
                        value={adminPasswordData.newPassword} 
                        onChange={(e) => setAdminPasswordData({ ...adminPasswordData, newPassword: e.target.value })}
                        required
                        placeholder="At least 4-6 characters"
                        style={{ 
                          width: '100%', 
                          padding: '10px 42px 10px 38px', 
                          borderRadius: '8px', 
                          border: '1px solid #cbd5e1', 
                          fontSize: '0.92rem', 
                          outline: 'none',
                          color: '#0f172a'
                        }}
                      />
                      <Key size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        style={{ position: 'absolute', right: '12px', top: '10px', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0 }}
                      >
                        {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                      Confirm New Password <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type={showConfirmPass ? 'text' : 'password'} 
                        value={adminPasswordData.confirmPassword} 
                        onChange={(e) => setAdminPasswordData({ ...adminPasswordData, confirmPassword: e.target.value })}
                        required
                        placeholder="Repeat new password"
                        style={{ 
                          width: '100%', 
                          padding: '10px 42px 10px 38px', 
                          borderRadius: '8px', 
                          border: '1px solid #cbd5e1', 
                          fontSize: '0.92rem', 
                          outline: 'none',
                          color: '#0f172a'
                        }}
                      />
                      <ShieldCheck size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        style={{ position: 'absolute', right: '12px', top: '10px', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0 }}
                      >
                        {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: 'auto', paddingTop: '1rem' }}>
                    <button 
                      type="submit" 
                      disabled={adminPasswordSaving}
                      className="btn-primary" 
                      style={{ 
                        width: '100%', 
                        padding: '11px 16px', 
                        borderRadius: '8px', 
                        fontWeight: 700, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        gap: '8px',
                        background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                        boxShadow: '0 4px 12px rgba(217, 119, 6, 0.25)',
                        cursor: adminPasswordSaving ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <Lock size={18} /> {adminPasswordSaving ? 'Updating Password...' : 'Update Login Password'}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* CARD 3: Super Admin Privileges & System Status */}
            <div style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
              color: '#ffffff',
              borderRadius: '16px',
              padding: '1.75rem',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.15)',
              border: '1px solid #334155'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.2)', border: '1px solid #f59e0b', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Shield size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>System Authority & Account Overview</h3>
                    <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '2px' }}>FIC RecruitPro Master Control Account</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{ background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10b981', color: '#34d399', padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700 }}>
                    Active & Authenticated
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>User Identifier</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f1f5f9', marginTop: '4px', fontFamily: 'monospace' }}>
                    {currentUser?.id || 'usr_admin'}
                  </div>
                </div>

                <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Assigned System Role</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f59e0b', marginTop: '4px', textTransform: 'capitalize' }}>
                    {currentUser?.role || 'admin'} (Super Admin)
                  </div>
                </div>

                <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Authorized Portal Modules</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#38bdf8', marginTop: '4px' }}>
                    All 12 Modules (Full Access)
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Client Account Form Modal */}
      {clientModalOpen && (
        <div className="modal-overlay" onClick={() => setClientModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px', borderRadius: '16px', overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', fontWeight: 700 }}>
                    {clientToEdit ? 'Edit Client Account' : 'Add New Client Account'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                    {clientToEdit ? 'Update client details or reset password' : 'Create client login to access Client Dashboard'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setClientModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveClient} style={{ padding: '1.5rem' }}>
              {clientError && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <XCircle size={16} /> {clientError}
                </div>
              )}

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Client Name / Representative Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Banking Client Partner"
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Email ID (Client User ID) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. client@bankingpartner.in"
                  value={clientForm.email}
                  onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none' }}
                />
                <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
                  This email is used as the User ID to log in to the Client Portal.
                </span>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Mobile Number (Optional Login ID)
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={clientForm.mobile}
                  onChange={(e) => setClientForm({ ...clientForm, mobile: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                  Password {clientToEdit ? '(Leave blank to keep existing)' : <span style={{ color: '#ef4444' }}>*</span>}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={clientShowPassword ? 'text' : 'password'}
                    required={!clientToEdit}
                    placeholder={clientToEdit ? 'Enter new password if changing' : 'Enter login password (e.g. Client@123)'}
                    value={clientForm.password}
                    onChange={(e) => setClientForm({ ...clientForm, password: e.target.value })}
                    style={{ width: '100%', padding: '10px 40px 10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none' }}
                  />
                  <button
                    type="button"
                    onClick={() => setClientShowPassword(!clientShowPassword)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                  >
                    {clientShowPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Select Banks for Client Section */}
              <div style={{ marginBottom: '1.5rem', background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Building2 size={15} color="#2563eb" /> Visible Banks for this Client
                  </label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setClientForm(prev => ({ ...prev, allowedBanks: [] }))}
                      style={{
                        padding: '3px 8px',
                        fontSize: '0.725rem',
                        fontWeight: 600,
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        background: clientForm.allowedBanks.length === 0 ? '#2563eb' : '#ffffff',
                        color: clientForm.allowedBanks.length === 0 ? '#ffffff' : '#475569',
                        cursor: 'pointer'
                      }}
                    >
                      All Banks
                    </button>
                    <button
                      type="button"
                      onClick={() => setClientForm(prev => ({ ...prev, allowedBanks: [...allAvailableBanks] }))}
                      style={{ padding: '3px 8px', fontSize: '0.725rem', fontWeight: 600, borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', cursor: 'pointer' }}
                    >
                      Select All
                    </button>
                  </div>
                </div>

                <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0 0 10px 0' }}>
                  {clientForm.allowedBanks.length === 0 
                    ? '🌟 All Banks Allowed: Client sees all candidates from all banking partners.' 
                    : `🎯 Restricted: Client will only see candidates from the ${clientForm.allowedBanks.length} selected bank(s).`}
                </p>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
                  gap: '6px',
                  maxHeight: '170px',
                  overflowY: 'auto',
                  padding: '2px'
                }}>
                  {allAvailableBanks.map(bName => {
                    const isSelected = clientForm.allowedBanks.includes('__NONE__') ? false : (clientForm.allowedBanks.length === 0 || clientForm.allowedBanks.includes(bName));
                    const toggleClientBank = () => {
                      setClientForm(prev => {
                        let curr;
                        if (prev.allowedBanks.length === 0) {
                          curr = allAvailableBanks.filter(b => b !== bName);
                        } else if (prev.allowedBanks.includes('__NONE__')) {
                          curr = [bName];
                        } else if (prev.allowedBanks.includes(bName)) {
                          curr = prev.allowedBanks.filter(b => b !== bName);
                        } else {
                          curr = [...prev.allowedBanks, bName];
                        }
                        return { ...prev, allowedBanks: curr.length > 0 ? curr : ['__NONE__'] };
                      });
                    };

                    return (
                      <div
                        key={bName}
                        onClick={toggleClientBank}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: isSelected ? '1.5px solid #3b82f6' : '1px solid #e2e8f0',
                          background: isSelected ? '#eff6ff' : '#ffffff',
                          cursor: 'pointer',
                          userSelect: 'none',
                          transition: 'all 0.15s'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            e.stopPropagation();
                            toggleClientBank();
                          }}
                          onClick={(e) => e.stopPropagation()}
                          style={{ accentColor: '#2563eb', cursor: 'pointer' }}
                        />
                        <img
                          src={getBankLogo(bName)}
                          alt={bName}
                          onError={e => { e.currentTarget.src = '/logo.png'; }}
                          style={{ width: '16px', height: '16px', objectFit: 'contain', borderRadius: '3px' }}
                        />
                        <span style={{ fontSize: '0.75rem', fontWeight: isSelected ? 700 : 500, color: isSelected ? '#1e3a8a' : '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {bName}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setClientModalOpen(false)}
                  disabled={clientSaving}
                  style={{ padding: '8px 18px', borderRadius: '8px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={clientSaving}
                  style={{ padding: '8px 22px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                >
                  {clientSaving ? 'Saving...' : (clientToEdit ? 'Update Client' : 'Create Client')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Bank & Job Access Selection Modal */}
      {bankAccessModalOpen && (
        <div className="modal-overlay" onClick={() => setBankAccessModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px', borderRadius: '16px', overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Building2 size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a', fontWeight: 800 }}>
                    Manage Client Access (Banks & Jobs)
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                    Configure which Banks and specific Job roles this Client can view
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBankAccessModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem' }}>
              {/* Client Selector (if multiple clients) */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                  Target Client Account:
                </label>
                {clients.length > 0 ? (
                  <select
                    value={selectedClientForBanks?.id || selectedClientForBanks?.email || ''}
                    onChange={(e) => {
                      const found = clients.find(c => (c.id || c.email) === e.target.value);
                      if (found) {
                        setSelectedClientForBanks(found);
                        if (Array.isArray(found.allowedBanks) && found.allowedBanks.length > 0) {
                          setBankSelectionList([...found.allowedBanks]);
                        } else {
                          setBankSelectionList([]);
                        }
                        if (Array.isArray(found.allowedJobs) && found.allowedJobs.length > 0) {
                          setJobSelectionList([...found.allowedJobs]);
                        } else {
                          setJobSelectionList([]);
                        }
                      }
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.9rem',
                      fontWeight: 600,
                      color: '#0f172a',
                      background: '#ffffff',
                      outline: 'none'
                    }}
                  >
                    {clients.map(cl => (
                      <option key={cl.id || cl.email} value={cl.id || cl.email}>
                        👤 {cl.name} ({cl.email})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div style={{ fontSize: '0.85rem', color: '#ef4444', background: '#fef2f2', padding: '10px', borderRadius: '8px', border: '1px solid #fecaca' }}>
                    No client accounts exist. Please create a Client Account first.
                  </div>
                )}
              </div>

              {/* TABS: Banks Access vs Specific Jobs Access */}
              <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', marginBottom: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setAccessModalTab('banks')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                    background: accessModalTab === 'banks' ? '#2563eb' : '#f1f5f9',
                    color: accessModalTab === 'banks' ? '#ffffff' : '#475569',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Building2 size={16} /> 1. Allowed Banks ({bankSelectionList.length === 0 ? 'All' : bankSelectionList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAccessModalTab('jobs')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                    background: accessModalTab === 'jobs' ? '#7c3aed' : '#f1f5f9',
                    color: accessModalTab === 'jobs' ? '#ffffff' : '#475569',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Briefcase size={16} /> 2. Allowed Jobs ({jobSelectionList.length === 0 ? 'All Jobs' : (jobSelectionList.includes('__NONE__') ? '0 Selected' : `${jobSelectionList.length} Selected`)})
                </button>
              </div>

              {accessModalTab === 'banks' ? (
                <div>
                  {/* Quick Actions & Status for Banks */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                      {bankSelectionList.length === 0 ? (
                        <span style={{ color: '#16a34a' }}>🌟 All Banks Allowed (Full Access)</span>
                      ) : bankSelectionList.includes('__NONE__') ? (
                        <span style={{ color: '#ef4444' }}>⚠️ 0 Banks Selected (No Bank Access)</span>
                      ) : (
                        <span style={{ color: '#2563eb' }}>🎯 {bankSelectionList.length} of {allAvailableBanks.length} Banks Selected</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setBankSelectionList([])}
                        style={{
                          padding: '5px 10px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          background: bankSelectionList.length === 0 ? '#2563eb' : '#ffffff',
                          color: bankSelectionList.length === 0 ? '#ffffff' : '#334155',
                          cursor: 'pointer'
                        }}
                      >
                        All Banks (Default)
                      </button>
                      <button
                        type="button"
                        onClick={() => setBankSelectionList([...allAvailableBanks])}
                        style={{
                          padding: '5px 10px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          color: '#334155',
                          cursor: 'pointer'
                        }}
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={() => setBankSelectionList(['__NONE__'])}
                        style={{
                          padding: '5px 10px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          background: bankSelectionList.includes('__NONE__') ? '#ef4444' : '#ffffff',
                          color: bankSelectionList.includes('__NONE__') ? '#ffffff' : '#64748b',
                          cursor: 'pointer'
                        }}
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>

                  {/* Grid of Banks */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                    gap: '8px',
                    maxHeight: '260px',
                    overflowY: 'auto',
                    padding: '4px',
                    background: '#f8fafc',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0'
                  }}>
                    {allAvailableBanks.map(bName => {
                      const isChecked = bankSelectionList.includes('__NONE__') ? false : (bankSelectionList.length === 0 || bankSelectionList.includes(bName));
                      const bankJobCount = getJobsForBank(bName).length;

                      const toggleBank = () => {
                        if (bankSelectionList.length === 0) {
                          const remaining = allAvailableBanks.filter(b => b !== bName);
                          setBankSelectionList(remaining.length > 0 ? remaining : ['__NONE__']);
                        } else if (bankSelectionList.includes('__NONE__')) {
                          setBankSelectionList([bName]);
                        } else if (bankSelectionList.includes(bName)) {
                          const remaining = bankSelectionList.filter(b => b !== bName);
                          setBankSelectionList(remaining.length > 0 ? remaining : ['__NONE__']);
                        } else {
                          setBankSelectionList([...bankSelectionList, bName]);
                        }
                      };

                      return (
                        <div
                          key={bName}
                          onClick={toggleBank}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '6px',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: isChecked ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                            background: isChecked ? '#eff6ff' : '#ffffff',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            boxShadow: isChecked ? '0 2px 6px rgba(59, 130, 246, 0.15)' : 'none'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                e.stopPropagation();
                                toggleBank();
                              }}
                              onClick={(e) => e.stopPropagation()}
                              style={{ accentColor: '#2563eb', cursor: 'pointer', width: '16px', height: '16px', flexShrink: 0 }}
                            />
                            <img
                              src={getBankLogo(bName)}
                              alt={bName}
                              onError={e => { e.currentTarget.src = '/logo.png'; }}
                              style={{ width: '22px', height: '22px', objectFit: 'contain', borderRadius: '4px', flexShrink: 0 }}
                            />
                            <span style={{ fontSize: '0.8rem', fontWeight: isChecked ? 800 : 500, color: isChecked ? '#1e3a8a' : '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {bName}
                            </span>
                          </div>
                          <span style={{ fontSize: '0.7rem', color: '#64748b', background: '#f1f5f9', padding: '2px 6px', borderRadius: '10px', flexShrink: 0 }}>
                            {bankJobCount} jobs
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* JOBS TAB */
                (() => {
                  const activeAssignedBanks = bankSelectionList.includes('__NONE__')
                    ? []
                    : (bankSelectionList.length === 0
                      ? allAvailableBanks
                      : allAvailableBanks.filter(b => bankSelectionList.includes(b)));

                  const allAssignedBankJobs = (jobs || []).filter(j => {
                    const norm = getNormalizedBankName(j.companyName || '');
                    return activeAssignedBanks.some(b =>
                      norm.toLowerCase() === b.toLowerCase() ||
                      b.toLowerCase().includes(norm.toLowerCase()) ||
                      norm.toLowerCase().includes(b.toLowerCase())
                    );
                  });

                  const isJobSelected = (job) => {
                    if (jobSelectionList.includes('__NONE__')) return false;
                    if (jobSelectionList.length === 0) return true; // All jobs allowed by default
                    const jId = job.id || job.title;
                    return jobSelectionList.includes(jId) ||
                           (job.title && jobSelectionList.includes(job.title)) ||
                           (job.id && jobSelectionList.includes(job.id));
                  };

                  const selectedJobsCount = jobSelectionList.includes('__NONE__')
                    ? 0
                    : (jobSelectionList.length === 0 ? allAssignedBankJobs.length : allAssignedBankJobs.filter(j => isJobSelected(j)).length);

                  const toggleJob = (job) => {
                    const jId = job.id || job.title;
                    const allJobIds = allAssignedBankJobs.map(j => j.id || j.title);

                    if (jobSelectionList.length === 0) {
                      // Currently All Jobs selected -> uncheck this specific one:
                      const remaining = allJobIds.filter(id => id !== jId && id !== job.id && id !== job.title);
                      setJobSelectionList(remaining.length > 0 ? remaining : ['__NONE__']);
                    } else if (jobSelectionList.includes('__NONE__')) {
                      // Currently None -> check this specific one:
                      setJobSelectionList([jId]);
                    } else if (isJobSelected(job)) {
                      // Currently checked -> uncheck it:
                      const remaining = jobSelectionList.filter(id => id !== jId && id !== job.id && id !== job.title && id !== '__NONE__');
                      setJobSelectionList(remaining.length > 0 ? remaining : ['__NONE__']);
                    } else {
                      // Currently unchecked -> check it:
                      const current = jobSelectionList.filter(id => id !== '__NONE__');
                      setJobSelectionList([...current, jId]);
                    }
                  };

                  return (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                            {jobSelectionList.length === 0 ? (
                              <span style={{ color: '#16a34a' }}>🌟 All Jobs in Assigned Banks Allowed ({allAssignedBankJobs.length} Roles)</span>
                            ) : jobSelectionList.includes('__NONE__') || selectedJobsCount === 0 ? (
                              <span style={{ color: '#ef4444' }}>⚠️ 0 Jobs Selected (No Job Access)</span>
                            ) : (
                              <span style={{ color: '#7c3aed' }}>🎯 {selectedJobsCount} of {allAssignedBankJobs.length} Job Roles Selected</span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            {jobSelectionList.length === 0 
                              ? 'Client will see all applicants across all positions in assigned banks.' 
                              : 'Client will strictly only see applicants for these chosen jobs.'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => setJobSelectionList([])}
                            style={{
                              padding: '5px 10px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              background: jobSelectionList.length === 0 ? '#7c3aed' : '#ffffff',
                              color: jobSelectionList.length === 0 ? '#ffffff' : '#334155',
                              cursor: 'pointer'
                            }}
                          >
                            All Jobs (Default)
                          </button>
                          <button
                            type="button"
                            onClick={() => setJobSelectionList(allAssignedBankJobs.map(j => j.id || j.title))}
                            style={{
                              padding: '5px 10px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              color: '#334155',
                              cursor: 'pointer'
                            }}
                          >
                            Select All
                          </button>
                          <button
                            type="button"
                            onClick={() => setJobSelectionList(['__NONE__'])}
                            style={{
                              padding: '5px 10px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              background: jobSelectionList.includes('__NONE__') ? '#ef4444' : '#ffffff',
                              color: jobSelectionList.includes('__NONE__') ? '#ffffff' : '#64748b',
                              cursor: 'pointer'
                            }}
                          >
                            Deselect All
                          </button>
                        </div>
                      </div>

                      {/* List of Jobs grouped by Bank */}
                      <div style={{
                        maxHeight: '300px',
                        overflowY: 'auto',
                        padding: '6px',
                        background: '#f8fafc',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}>
                        {activeAssignedBanks.length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '24px 12px', color: '#64748b', fontSize: '0.85rem' }}>
                            No banks are currently allowed. Please select banks in the <strong>Allowed Banks</strong> tab first.
                          </div>
                        ) : (
                          activeAssignedBanks.map(bName => {
                            const bankJobs = getJobsForBank(bName);
                            const bankJobIds = bankJobs.map(j => j.id || j.title);
                            const areAllBankJobsSelected = bankJobs.length > 0 && bankJobs.every(j => isJobSelected(j));

                            const toggleAllBankJobs = () => {
                              const allJobIds = allAssignedBankJobs.map(j => j.id || j.title);
                              if (areAllBankJobsSelected) {
                                // Uncheck all jobs for this bank:
                                if (jobSelectionList.length === 0) {
                                  const remaining = allJobIds.filter(id => !bankJobIds.includes(id));
                                  setJobSelectionList(remaining.length > 0 ? remaining : ['__NONE__']);
                                } else {
                                  const remaining = jobSelectionList.filter(id => !bankJobIds.includes(id) && id !== '__NONE__');
                                  setJobSelectionList(remaining.length > 0 ? remaining : ['__NONE__']);
                                }
                              } else {
                                // Check all jobs for this bank:
                                const current = jobSelectionList.length === 0 ? allJobIds : jobSelectionList.filter(id => id !== '__NONE__');
                                setJobSelectionList([...new Set([...current, ...bankJobIds])]);
                              }
                            };

                            return (
                              <div key={bName} style={{ background: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '10px 12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', borderBottom: '1px solid #f1f5f9', paddingBottom: '6px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <img
                                      src={getBankLogo(bName)}
                                      alt={bName}
                                      onError={e => { e.currentTarget.src = '/logo.png'; }}
                                      style={{ width: '20px', height: '20px', objectFit: 'contain' }}
                                    />
                                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1e293b' }}>
                                      {bName}
                                    </span>
                                    <span style={{ fontSize: '0.725rem', color: '#64748b', background: '#f1f5f9', padding: '1px 6px', borderRadius: '10px' }}>
                                      {bankJobs.length} role{bankJobs.length > 1 ? 's' : ''}
                                    </span>
                                  </div>
                                  {bankJobs.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={toggleAllBankJobs}
                                      style={{
                                        fontSize: '0.72rem',
                                        fontWeight: 600,
                                        padding: '2px 8px',
                                        borderRadius: '4px',
                                        border: '1px solid #cbd5e1',
                                        background: areAllBankJobsSelected ? '#fef2f2' : '#f8fafc',
                                        color: areAllBankJobsSelected ? '#dc2626' : '#2563eb',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      {areAllBankJobsSelected ? `Deselect All (${bName.split(' ')[0]})` : `Select All (${bName.split(' ')[0]})`}
                                    </button>
                                  )}
                                </div>

                                {bankJobs.length === 0 ? (
                                  <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontStyle: 'italic', padding: '4px 0' }}>
                                    No active job vacancies created for this bank yet.
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {bankJobs.map(job => {
                                      const jobIdOrTitle = job.id || job.title;
                                      const isSelected = isJobSelected(job);
                                      return (
                                        <div
                                          key={jobIdOrTitle}
                                          onClick={() => toggleJob(job)}
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '10px',
                                            padding: '8px 10px',
                                            borderRadius: '8px',
                                            border: isSelected ? '1.5px solid #a855f7' : '1px solid #e2e8f0',
                                            background: isSelected ? '#faf5ff' : '#ffffff',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s ease'
                                          }}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={(e) => {
                                              e.stopPropagation();
                                              toggleJob(job);
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                            style={{ accentColor: '#7c3aed', cursor: 'pointer', width: '16px', height: '16px', flexShrink: 0 }}
                                          />
                                          <div style={{ flex: 1, overflow: 'hidden' }}>
                                            <div style={{ fontSize: '0.825rem', fontWeight: isSelected ? 800 : 600, color: isSelected ? '#6b21a8' : '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                              {job.title}
                                            </div>
                                            <div style={{ fontSize: '0.725rem', color: '#64748b', display: 'flex', gap: '8px', marginTop: '2px', flexWrap: 'wrap' }}>
                                              {job.salary && <span>💰 {job.salary}</span>}
                                              {job.location && <span>📍 {job.location.substring(0, 30)}{job.location.length > 30 ? '...' : ''}</span>}
                                              {job.jobType && <span>🏷️ {job.jobType}</span>}
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Bottom Summary Bar */}
              <div style={{ marginTop: '1.25rem', padding: '10px 14px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ fontSize: '0.8rem', color: '#334155' }}>
                  <strong>Access Summary:</strong>{' '}
                  <span style={{ color: '#2563eb', fontWeight: 700 }}>
                    {bankSelectionList.length === 0 ? 'All Banks' : (bankSelectionList.includes('__NONE__') ? '0 Banks' : `${bankSelectionList.length} Banks`)}
                  </span>
                  {' • '}
                  <span style={{ color: '#7c3aed', fontWeight: 700 }}>
                    {jobSelectionList.length === 0 ? 'All Jobs in Allowed Banks' : (jobSelectionList.includes('__NONE__') ? '0 Jobs' : `${jobSelectionList.length} Specific Jobs`)}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setBankAccessModalOpen(false)}
                    disabled={savingBankAccess}
                    style={{ padding: '8px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.825rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleSaveBankAccess}
                    disabled={savingBankAccess || !selectedClientForBanks}
                    style={{
                      padding: '8px 20px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.825rem',
                      background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                      border: 'none',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: savingBankAccess ? 'not-allowed' : 'pointer',
                      boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)'
                    }}
                  >
                    <CheckCircle size={16} /> {savingBankAccess ? 'Saving...' : 'Save Client Access'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <JobFormModal
        isOpen={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        jobToEdit={jobToEdit}
        categories={categories}
        companies={companies}
        API_URL={API_URL}
        onSaveSuccess={fetchAllData}
      />

      <FicTrainingOfferModal
        isOpen={ficOfferModalOpen}
        onClose={() => setFicOfferModalOpen(false)}
        jobs={jobs}
        categories={categories}
        API_URL={API_URL}
        onUpdated={fetchAllData}
      />

      <ItTrainingModal
        isOpen={itModalOpen}
        onClose={() => {
          setItModalOpen(false);
          setItProcessToEdit(null);
        }}
        processToEdit={itProcessToEdit}
        onSave={handleSaveItProcess}
      />

      <CategoryFormModal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        categoryToEdit={categoryToEdit}
        API_URL={API_URL}
        onSaveSuccess={fetchAllData}
      />

      <CompanyFormModal
        isOpen={companyModalOpen}
        onClose={() => setCompanyModalOpen(false)}
        companyToEdit={companyToEdit}
        categories={categories}
        API_URL={API_URL}
        onSaveSuccess={fetchAllData}
      />

      <ScheduleInterviewModal
        isOpen={interviewModalOpen}
        onClose={() => setInterviewModalOpen(false)}
        application={appToSchedule}
        API_URL={API_URL}
        onScheduledSuccess={fetchAllData}
      />

      {statusModalApp && (
        <div className="modal-overlay" onClick={() => setStatusModalApp(null)}>
          <div className="modal-content" style={{ maxWidth: '440px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Update Application Status</h3>
              <button className="btn-close" onClick={() => setStatusModalApp(null)}><XCircle size={20} /></button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem', fontSize: '0.9rem', color: '#64748b' }}>
                Candidate: <strong>{statusModalApp.candidateName}</strong><br />
                Job: <strong>{statusModalApp.jobTitle}</strong> ({statusModalApp.companyName})
              </div>

              <div className="form-group">
                <label className="form-label">Select Candidate Status</label>
                <select className="form-select" value={newAppStatus} onChange={e => setNewAppStatus(e.target.value)}>
                  <option value="Applied">Applied</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="HR Screening">HR Screening</option>
                  <option value="Interview Scheduled">Interview Scheduled</option>
                  <option value="Document Submission">Document Submission</option>
                  <optgroup label="── Document Submitted Statuses ──">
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
                  <option value="Joined in Manipal Training" style={{ fontWeight: 'bold', color: '#059669' }}>🎓 Joined in Manipal Training (Wallet Credit)</option>
                  <option value="Joined in Cracket Training" style={{ fontWeight: 'bold', color: '#7c3aed' }}>⚡ Joined in Cracket Training (Wallet Credit)</option>
                  <option value="Loan Process Finished" style={{ fontWeight: 'bold', color: '#047857' }}>✅ Loan Process Finished (Wallet Credit)</option>
                  <option value="Loan Process Dropped" style={{ fontWeight: 'bold', color: '#c2410c' }}>⚠️ Loan Process Dropped</option>
                  <option value="Training Dropped" style={{ fontWeight: 'bold', color: '#b45309' }}>⚠️ Training Dropped</option>
                  <option value="Closed" style={{ fontWeight: 'bold', color: '#059669' }}>🔒 Closed</option>
                  <option value="Joined Manipal" style={{ fontWeight: 'bold', color: '#059669' }}>🎓 Joined Manipal</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              {(isCandidateSelected(newAppStatus) || selectedDateInput) && (
                <div className="form-group">
                  <label className="form-label">Selection / Seal Date (Optional)</label>
                  <input
                    type="date"
                    className="form-input"
                    value={selectedDateInput}
                    onChange={e => setSelectedDateInput(e.target.value)}
                  />
                  <small style={{ color: '#64748b', fontSize: '0.75rem', display: 'block', marginTop: '4px' }}>
                    Leave blank for new selection (uses today). Pick a date to keep or fix the ★ FIC CLOSED ★ stamp date.
                  </small>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Recruiter Notes for Candidate</label>
                <textarea
                  className="form-textarea"
                  rows="3"
                  placeholder="Enter feedback or instructions for candidate..."
                  value={adminNoteInput}
                  onChange={e => setAdminNoteInput(e.target.value)}
                ></textarea>
              </div>

              <div className="form-group">
                <label className="form-label">HR Reference (Optional)</label>
                <select className="form-select" value={selectedHrRef} onChange={e => setSelectedHrRef(e.target.value)}>
                  <option value="">-- Direct (No HR Reference) --</option>
                  {hrs.map(h => (
                    <option key={h.id} value={h.referralCode}>
                      👤 {h.name} ({h.referralCode})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '1rem' }}>
                <button className="btn-secondary" onClick={() => setStatusModalApp(null)}>Cancel</button>
                <button className="btn-primary" onClick={handleUpdateApplicationStatus}>Save Status</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== EDIT HR REFERENCE MODAL ===== */}
      {hrRefModalApp && (
        <div className="modal-overlay" onClick={() => setHrRefModalApp(null)}>
          <div className="modal-content" style={{ maxWidth: '460px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header" style={{ background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: 'white' }}>
              <h3 style={{ color: 'white', margin: 0, fontSize: '1.15rem' }}>Assign / Change HR Reference</h3>
              <button className="btn-close" style={{ color: 'white' }} onClick={() => setHrRefModalApp(null)}><XCircle size={20} /></button>
            </div>
            <div className="modal-body" style={{ padding: '1.5rem' }}>
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '8px', marginBottom: '1.25rem', border: '1px solid #e2e8f0', fontSize: '0.875rem' }}>
                <div style={{ color: '#64748b', fontSize: '0.775rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Candidate Application</div>
                <div style={{ fontWeight: 800, color: '#1e293b', fontSize: '1rem' }}>{hrRefModalApp.candidateName}</div>
                <div style={{ color: '#475569', fontSize: '0.85rem' }}>Job: <strong>{hrRefModalApp.jobTitle}</strong> ({hrRefModalApp.companyName})</div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 700, color: '#334155' }}>Select HR Reference</label>
                <select
                  className="form-select"
                  value={selectedHrRef}
                  onChange={e => setSelectedHrRef(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem', fontWeight: 600 }}
                >
                  <option value="">-- Direct (No HR Reference) --</option>
                  {hrs.map(h => (
                    <option key={h.id} value={h.referralCode}>
                      👤 {h.name} ({h.referralCode}) - {h.email}
                    </option>
                  ))}
                </select>
                <p style={{ color: '#64748b', fontSize: '0.78rem', marginTop: '6px' }}>
                  💡 Assigning an HR reference will link this candidate application to the selected HR's referral dashboard.
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '1.5rem' }}>
                <button className="btn-secondary" onClick={() => setHrRefModalApp(null)}>Cancel</button>
                <button
                  className="btn-primary"
                  disabled={savingHrRef}
                  onClick={handleUpdateHrReference}
                  style={{ background: '#2563eb' }}
                >
                  {savingHrRef ? 'Saving...' : 'Save HR Reference'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== ADD / EDIT PARTNER MODAL ===== */}
      {partnerModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', padding: '1.5rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ color: 'white', margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>
                  {partnerToEdit ? 'Edit Partner Details' : 'Add New Partner'}
                </h3>
                <p style={{ color: '#d1fae5', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
                  {partnerToEdit ? 'Update details, photo and credentials' : 'Create login credentials for the Partner'}
                </p>
              </div>
              <button onClick={() => { setPartnerModalOpen(false); setPartnerToEdit(null); }} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: 'white', display: 'flex' }}>
                <XCircle size={20} />
              </button>
            </div>

            {/* Form Body */}
            <div style={{ padding: '2rem' }}>
              {partnerError && (
                <div style={{ background: '#fef2f2', color: '#ef4444', padding: '10px 14px', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.875rem', border: '1px solid #fecaca' }}>
                  ⚠️ {partnerError}
                </div>
              )}

              {/* Profile Photo Upload */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div style={{ position: 'relative', width: '84px', height: '84px', borderRadius: '50%', background: '#f1f5f9', border: '3px solid #e2e8f0', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                  {partnerForm.profilePhoto ? (
                    <img src={partnerForm.profilePhoto} alt="Partner Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ fontSize: '2rem', color: '#059669', fontWeight: 800 }}>
                      {partnerForm.name ? partnerForm.name.charAt(0).toUpperCase() : 'P'}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '10px', alignItems: 'center' }}>
                  <label style={{ cursor: partnerPhotoUploading ? 'not-allowed' : 'pointer', background: '#ecfdf5', color: '#059669', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, border: '1px solid #a7f3d0', display: 'inline-flex', alignItems: 'center', gap: '4px', opacity: partnerPhotoUploading ? 0.7 : 1 }}>
                    {partnerPhotoUploading ? '⏳ Uploading...' : '📷 Upload Photo'}
                    <input 
                      type="file" 
                      accept="image/*" 
                      disabled={partnerPhotoUploading}
                      style={{ display: 'none' }} 
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          setPartnerError('Image file is too large! Please select under 5MB.');
                          return;
                        }
                        setPartnerPhotoUploading(true);
                        setPartnerError('');
                        try {
                          const cloudUrl = await uploadToCloudinary(file);
                          setPartnerForm(prev => ({ ...prev, profilePhoto: cloudUrl }));
                        } catch (err) {
                          setPartnerError('Failed to upload image: ' + (err.message || ''));
                        } finally {
                          setPartnerPhotoUploading(false);
                        }
                      }}
                    />
                  </label>
                  {partnerForm.profilePhoto && (
                    <button 
                      type="button"
                      onClick={() => setPartnerForm(prev => ({ ...prev, profilePhoto: '' }))}
                      style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', padding: '6px 10px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh K"
                  value={partnerForm.name}
                  onChange={e => setPartnerForm(f => ({ ...f, name: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>Email Address *</label>
                <input
                  type="email"
                  placeholder="e.g. ramesh@partner.com"
                  value={partnerForm.email}
                  onChange={e => setPartnerForm(f => ({ ...f, email: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>Mobile Number</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={partnerForm.mobile}
                  onChange={e => setPartnerForm(f => ({ ...f, mobile: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              {!partnerToEdit && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>Assign Under HR *</label>
                  <select
                    value={partnerForm.parentHrId}
                    onChange={e => setPartnerForm(f => ({ ...f, parentHrId: e.target.value }))}
                    style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                  >
                    {hrs.map(h => (
                      <option key={h.id} value={h.id}>{h.name} ({h.referralCode})</option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>
                  {partnerToEdit ? 'New Password (optional)' : 'Login Password *'}
                </label>
                <input
                  type="password"
                  placeholder={partnerToEdit ? "Leave blank to keep current password" : "Set a password for this Partner"}
                  value={partnerForm.password}
                  onChange={e => setPartnerForm(f => ({ ...f, password: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => { setPartnerModalOpen(false); setPartnerToEdit(null); }}
                  style={{ flex: 1, padding: '11px', borderRadius: '8px', border: '1.5px solid #e5e7eb', background: 'white', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem' }}
                >
                  Cancel
                </button>
                <button
                  disabled={partnerSaving || partnerPhotoUploading}
                  onClick={async () => {
                    if (!partnerForm.name || !partnerForm.email) {
                      setPartnerError('Name and Email are required!');
                      return;
                    }
                    if (!partnerToEdit && !partnerForm.password) {
                      setPartnerError('Password is required for new Partner accounts!');
                      return;
                    }
                    setPartnerSaving(true);
                    setPartnerError('');
                    try {
                      let res;
                      if (partnerToEdit) {
                        res = await fetch(API_URL + '/api/users/agents/' + partnerToEdit.id, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(partnerForm)
                        });
                      } else {
                        const hrId = partnerForm.parentHrId || (hrs[0]?.id);
                        res = await fetch(API_URL + '/api/users/hr/' + hrId + '/agents', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(partnerForm)
                        });
                      }

                      const data = await res.json();
                      if (!res.ok || data.error) {
                        setPartnerError(data.error || 'Failed to save partner account');
                      } else {
                        setPartnerModalOpen(false);
                        setPartnerToEdit(null);
                        fetchAllData();
                      }
                    } catch (err) {
                      setPartnerError('Network error. Failed to save partner.');
                    } finally {
                      setPartnerSaving(false);
                    }
                  }}
                  style={{ flex: 1, padding: '11px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', color: 'white', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', opacity: partnerSaving ? 0.7 : 1 }}
                >
                  {partnerSaving ? 'Saving...' : (partnerToEdit ? 'Save Changes' : 'Create Partner Account')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== ADD / EDIT HR MODAL ===== */}
      {hrModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', padding: '1.5rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ color: 'white', fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
                  {hrToEdit ? 'Edit HR Employee' : 'Add New HR Employee'}
                </h3>
                <p style={{ color: '#c4b5fd', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
                  {hrToEdit ? 'Update details, photo and credentials' : 'Create login credentials for the HR'}
                </p>
              </div>
              <button onClick={() => { setHrModalOpen(false); setHrToEdit(null); }} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: 'white', display: 'flex' }}>
                <XCircle size={20} />
              </button>
            </div>

            {/* Form Body */}
            <div style={{ padding: '2rem' }}>
              {hrError && (
                <div style={{ background: '#fef2f2', color: '#ef4444', padding: '10px 14px', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.875rem', border: '1px solid #fecaca' }}>
                  ⚠️ {hrError}
                </div>
              )}

              {/* Profile Photo Upload */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div style={{ position: 'relative', width: '84px', height: '84px', borderRadius: '50%', background: '#f1f5f9', border: '3px solid #e2e8f0', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                  {hrForm.profilePhoto ? (
                    <img src={hrForm.profilePhoto} alt="HR Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ fontSize: '2rem', color: '#6366f1', fontWeight: 800 }}>
                      {hrForm.name ? hrForm.name.charAt(0).toUpperCase() : 'HR'}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '10px', alignItems: 'center' }}>
                  <label style={{ cursor: photoUploading ? 'not-allowed' : 'pointer', background: '#eef2ff', color: '#4f46e5', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, border: '1px solid #c7d2fe', display: 'inline-flex', alignItems: 'center', gap: '4px', opacity: photoUploading ? 0.7 : 1 }}>
                    {photoUploading ? '⏳ Uploading to Cloudinary...' : '📷 Upload Photo'}
                    <input 
                      type="file" 
                      accept="image/*" 
                      disabled={photoUploading}
                      style={{ display: 'none' }} 
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          setHrError('Image file is too large! Please select an image under 5MB.');
                          return;
                        }
                        setPhotoUploading(true);
                        setHrError('');
                        try {
                          const cloudUrl = await uploadToCloudinary(file);
                          setHrForm(prev => ({ ...prev, profilePhoto: cloudUrl }));
                        } catch (err) {
                          console.error(err);
                          setHrError('Failed to upload image to Cloudinary: ' + (err.message || ''));
                        } finally {
                          setPhotoUploading(false);
                        }
                      }}
                    />
                  </label>
                  {hrForm.profilePhoto && (
                    <button 
                      type="button"
                      onClick={() => setHrForm(prev => ({ ...prev, profilePhoto: '' }))}
                      style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', padding: '6px 10px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Priya Sharma"
                  value={hrForm.name}
                  onChange={e => setHrForm(f => ({ ...f, name: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>Email Address *</label>
                <input
                  type="email"
                  placeholder="e.g. priya@company.com"
                  value={hrForm.email}
                  onChange={e => setHrForm(f => ({ ...f, email: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>Mobile Number</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={hrForm.mobile}
                  onChange={e => setHrForm(f => ({ ...f, mobile: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>
                  Branch / Location
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    list="hr-branch-options"
                    placeholder="e.g. Krishnagiri, Bengaluru, etc."
                    value={hrForm.branch || ''}
                    onChange={e => setHrForm(f => ({ ...f, branch: e.target.value }))}
                    style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                  <datalist id="hr-branch-options">
                    {availableBranches.map(b => (
                      <option key={b.key} value={b.label} />
                    ))}
                  </datalist>
                </div>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Quick Select:</span>
                  {availableBranches.map(b => {
                    const isSelected = (hrForm.branch || '').trim().toLowerCase() === b.label.toLowerCase();
                    return (
                      <button
                        key={b.key}
                        type="button"
                        onClick={() => setHrForm(f => ({ ...f, branch: b.label }))}
                        style={{
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          border: isSelected ? '1.5px solid #4f46e5' : '1px solid #cbd5e1',
                          background: isSelected ? '#eef2ff' : '#f8fafc',
                          color: isSelected ? '#4338ca' : '#475569',
                          cursor: 'pointer',
                          transition: 'all 0.15s'
                        }}
                      >
                        📍 {b.label}
                      </button>
                    );
                  })}
                  {hrForm.branch ? (
                    <button
                      type="button"
                      onClick={() => setHrForm(f => ({ ...f, branch: '' }))}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '12px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        border: '1px solid #fecaca',
                        background: '#fef2f2',
                        color: '#ef4444',
                        cursor: 'pointer'
                      }}
                    >
                      ✕ Clear
                    </button>
                  ) : null}
                </div>
              </div>

              <div style={{ marginBottom: '1.2rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>
                  HR Pay Mode (Training / Salary)
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {[
                    { val: 'training', label: '🎓 Training', desc: 'Closer incentives active' },
                    { val: 'salary', label: '💰 Salary', desc: 'No closer incentives & no Incentives tabs' }
                  ].map((opt) => {
                    const selected = (hrForm.hrPayType || 'training') === opt.val;
                    return (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setHrForm(f => ({ ...f, hrPayType: opt.val }))}
                        style={{
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border: selected ? (opt.val === 'salary' ? '2px solid #059669' : '2px solid #0284c7') : '1.5px solid #e2e8f0',
                          background: selected ? (opt.val === 'salary' ? '#ecfdf5' : '#e0f2fe') : '#f8fafc',
                          color: selected ? (opt.val === 'salary' ? '#065f46' : '#0c4a6e') : '#475569',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ fontWeight: 800, fontSize: '0.85rem' }}>{opt.label}</div>
                        <div style={{ fontSize: '0.7rem', opacity: 0.85, marginTop: '2px' }}>{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '6px', color: '#374151', fontWeight: 600, fontSize: '0.875rem' }}>
                  {hrToEdit ? 'New Password (optional)' : 'Login Password *'}
                </label>
                <input
                  type="password"
                  placeholder={hrToEdit ? "Leave blank to keep current password" : "Set a password for this HR"}
                  value={hrForm.password}
                  onChange={e => setHrForm(f => ({ ...f, password: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: '8px', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                />
                <p style={{ color: '#9ca3af', fontSize: '0.78rem', marginTop: '5px' }}>
                  {hrToEdit ? '💡 Enter a new password only if you wish to reset it.' : '💡 Itha password use panni HR this portal-la login panuvaanga. A unique referral link will be auto-generated for them.'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => { setHrModalOpen(false); setHrToEdit(null); }}
                  style={{ flex: 1, padding: '11px', borderRadius: '8px', border: '1.5px solid #e5e7eb', background: 'white', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem' }}
                >
                  Cancel
                </button>
                <button
                  disabled={hrSaving || photoUploading}
                  onClick={async () => {
                    if (!hrForm.name || !hrForm.email) {
                      setHrError('Name and Email are required!');
                      return;
                    }
                    if (!hrToEdit && !hrForm.password) {
                      setHrError('Password is required for new HR accounts!');
                      return;
                    }
                    setHrSaving(true);
                    setHrError('');
                    try {
                      let cleanPhoto = hrForm.profilePhoto || '';
                      // If photo is still a base64 string, auto-upload to Cloudinary first to prevent 413 error
                      if (cleanPhoto.startsWith('data:image/')) {
                        try {
                          cleanPhoto = await uploadToCloudinary(cleanPhoto);
                          setHrForm(prev => ({ ...prev, profilePhoto: cleanPhoto }));
                        } catch (err) {
                          console.warn('Auto Cloudinary upload warning:', err);
                        }
                      }

                      // Save to local cache immediately
                      if (cleanPhoto) {
                        try {
                          const storedPhotos = JSON.parse(localStorage.getItem('hr_profile_photos') || '{}');
                          if (hrToEdit && hrToEdit.id) {
                            storedPhotos[hrToEdit.id] = cleanPhoto;
                          }
                          localStorage.setItem('hr_profile_photos', JSON.stringify(storedPhotos));
                        } catch (e) {}
                      } else if (hrToEdit && hrToEdit.id) {
                        try {
                          const storedPhotos = JSON.parse(localStorage.getItem('hr_profile_photos') || '{}');
                          delete storedPhotos[hrToEdit.id];
                          localStorage.setItem('hr_profile_photos', JSON.stringify(storedPhotos));
                        } catch (e) {}
                      }

                      const payload = { ...hrForm, profilePhoto: cleanPhoto };
                      let res;
                      if (hrToEdit) {
                        res = await fetch(`${API_URL}/api/users/hr/${hrToEdit.id}`, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(payload)
                        });
                        if (res.status === 404) {
                          // Fallback to profile route
                          res = await fetch(`${API_URL}/api/users/${hrToEdit.id}/profile`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              name: payload.name,
                              mobile: payload.mobile,
                              profilePhoto: payload.profilePhoto,
                              branch: payload.branch
                            })
                          });
                        }
                      } else {
                        res = await fetch(`${API_URL}/api/users/hr`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(payload)
                        });
                      }

                      let data;
                      try {
                        data = await res.json();
                      } catch {
                        setHrError(`Server response error (${res.status}). Please try again.`);
                        setHrSaving(false);
                        return;
                      }

                      if (!res.ok || data.error) {
                        setHrError(data.error || `Error ${res.status}: Could not save HR account.`);
                      } else {
                        if (data && data.id && hrForm.profilePhoto) {
                          try {
                            const storedPhotos = JSON.parse(localStorage.getItem('hr_profile_photos') || '{}');
                            storedPhotos[data.id] = hrForm.profilePhoto;
                            localStorage.setItem('hr_profile_photos', JSON.stringify(storedPhotos));
                          } catch (e) {}
                        }
                        if (hrToEdit) {
                          setHrs(prev => prev.map(h => h.id === hrToEdit.id ? { ...h, ...hrForm } : h));
                        }
                        setHrModalOpen(false);
                        setHrToEdit(null);
                        fetchAllData();
                      }
                    } catch (err) {
                      console.error(err);
                      setHrError('Network error. Failed to save HR user.');
                    } finally {
                      setHrSaving(false);
                    }
                  }}
                  style={{ flex: 1, padding: '11px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', color: 'white', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', opacity: hrSaving ? 0.7 : 1 }}
                >
                  {hrSaving ? 'Saving...' : (hrToEdit ? 'Save Changes' : 'Create HR Account')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grouped Sheet Process Picker Modal (Manipal / Cracket / Branch-Wise Separate) */}
      {groupedSheetModalFormat && (() => {
        const manipalSecs = buildGroupedSheetSections(filteredApplications, getGroupedSheetMeta('Manipal'));
        const cracketSecs = buildGroupedSheetSections(filteredApplications, getGroupedSheetMeta('Cracket'));
        const countRows = (secs) => secs.reduce((s, sec) => s + sec.banks.reduce((bs, b) => bs + b.rows.length, 0), 0);
        const manipalCount = countRows(manipalSecs);
        const cracketCount = countRows(cracketSecs);
        const branchOptions = getGroupedSheetBranches(filteredApplications, {
          ...getGroupedSheetMeta(groupedBranchTagFilter),
          tagFilter: groupedBranchTagFilter,
        });
        const isPdfMode = groupedSheetModalFormat === 'pdf';
        const fileExtLabel = isPdfMode ? 'PDF' : 'Excel';
        return (
          <div className="modal-overlay" onClick={() => setGroupedSheetModalFormat(null)}>
            <div className="modal-content animate-fade" style={{ maxWidth: '500px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', borderRadius: '16px', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
              <div className="modal-header" style={{ background: isPdfMode ? 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)' : 'linear-gradient(135deg, #047857 0%, #059669 100%)', color: '#fff', padding: '1rem 1.25rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#fff' }}>
                    {isPdfMode ? '📄 Download Grouped PDF Sheet' : '📊 Download Grouped Excel Sheet'}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'rgba(255,255,255,0.88)' }}>
                    Manipal • Cracket • Branch-Wise Separate {fileExtLabel} Downloads
                  </p>
                </div>
                <button onClick={() => setGroupedSheetModalFormat(null)} style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', borderRadius: '50%', padding: '5px', cursor: 'pointer' }}>
                  <XCircle size={18} />
                </button>
              </div>
              <div style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto' }}>
                <button
                  type="button"
                  onClick={() => runGroupedSheetExport(groupedSheetModalFormat, 'Manipal')}
                  style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid #bfdbfe', background: '#eff6ff', color: '#1e3a8a', fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span>🏛️ Manipal Only Sheet</span>
                  <span style={{ background: '#1d4ed8', color: '#fff', padding: '2px 10px', borderRadius: '999px', fontSize: '0.78rem' }}>{manipalCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runGroupedSheetExport(groupedSheetModalFormat, 'Cracket')}
                  style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid #ddd6fe', background: '#f5f3ff', color: '#4c1d95', fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span>⚡ Cracket Only Sheet</span>
                  <span style={{ background: '#7c3aed', color: '#fff', padding: '2px 10px', borderRadius: '999px', fontSize: '0.78rem' }}>{cracketCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runGroupedSheetExport(groupedSheetModalFormat, 'all')}
                  style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', textAlign: 'left', gap: '8px' }}
                >
                  <div>
                    <div>🏢 Branch-Wise (Manipal & Cracket Combined)</div>
                    <div style={{ fontSize: '0.71rem', fontWeight: 600, color: '#64748b', marginTop: '2px' }}>
                      Downloads 1 combined Manipal + 1 combined Cracket file
                    </div>
                  </div>
                  <span style={{ background: '#0f172a', color: '#fff', padding: '2px 10px', borderRadius: '999px', fontSize: '0.78rem', flexShrink: 0 }}>{filteredApplications.length}</span>
                </button>

                {/* Separate PDF / Excel Per Branch Section */}
                <div style={{ marginTop: '4px', padding: '12px', borderRadius: '12px', border: '1.5px solid #fed7aa', background: '#fff7ed', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#9a3412' }}>
                        📑 Branch-Wise Separate {fileExtLabel} Option
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: 600 }}>
                        Download individual {fileExtLabel} files per branch
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[
                        { key: 'all', label: 'All' },
                        { key: 'Manipal', label: 'Manipal' },
                        { key: 'Cracket', label: 'Cracket' },
                      ].map(opt => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setGroupedBranchTagFilter(opt.key)}
                          style={{
                            padding: '3px 9px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            border: groupedBranchTagFilter === opt.key ? 'none' : '1px solid #fdba74',
                            background: groupedBranchTagFilter === opt.key ? '#ea580c' : '#ffffff',
                            color: groupedBranchTagFilter === opt.key ? '#ffffff' : '#9a3412',
                            cursor: 'pointer'
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={branchOptions.length === 0}
                    onClick={() => runGroupedSheetExport(groupedSheetModalFormat, groupedBranchTagFilter, { separateBranches: true })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '9px',
                      border: 'none',
                      background: branchOptions.length === 0 ? '#cbd5e1' : 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      cursor: branchOptions.length === 0 ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span>⬇️ Download Separate {fileExtLabel} for All Branches</span>
                    <span style={{ background: 'rgba(255,255,255,0.22)', padding: '2px 9px', borderRadius: '999px', fontSize: '0.75rem' }}>
                      {branchOptions.length} files
                    </span>
                  </button>

                  {branchOptions.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: '7px' }}>
                      {branchOptions.map(br => (
                        <button
                          key={br.branchLabel}
                          type="button"
                          onClick={() => runGroupedSheetExport(groupedSheetModalFormat, groupedBranchTagFilter, { branchFilter: br.branchLabel })}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #fdba74',
                            background: '#ffffff',
                            color: '#7c2d12',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            📄 {br.branchLabel}
                          </span>
                          <span style={{ background: '#ffedd5', color: '#9a3412', padding: '1px 7px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 800, flexShrink: 0 }}>
                            {br.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.76rem', color: '#b45309', fontWeight: 600, textAlign: 'center', padding: '4px 0' }}>
                      No branches found for {groupedBranchTagFilter}.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Update Incentive Modal */}
      {incentiveModalOpen && selectedHrForIncentive && (
        <div className="modal-overlay" onClick={() => setIncentiveModalOpen(false)}>
          <div className="modal-content animate-fade" style={{ maxWidth: '640px', borderRadius: '14px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', borderTopLeftRadius: '14px', borderTopRightRadius: '14px', padding: '1.25rem 1.5rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', color: 'white', fontWeight: 800 }}>🎁 Update HR Incentives</h3>
                <p style={{ fontSize: '0.825rem', color: '#d1fae5', marginTop: '2px' }}>{selectedHrForIncentive.name} ({selectedHrForIncentive.referralCode})</p>
              </div>
              <button onClick={() => setIncentiveModalOpen(false)} style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}>
                <XCircle size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem' }}>
              {incentiveError && (
                <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem', border: '1px solid #fecaca' }}>
                  {incentiveError}
                </div>
              )}

              {(() => {
                const closedApps = getHrClosedApps(selectedHrForIncentive);
                const total = Object.values(incentiveInput).reduce((s, v) => s + (Number(v) || 0), 0);
                return (
                  <>
                    <label className="form-label" style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '8px', display: 'block' }}>
                      Closed Candidates ({closedApps.length})
                    </label>

                    {closedApps.length === 0 ? (
                      <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px', padding: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.875rem' }}>
                        No closed candidates yet for {selectedHrForIncentive.name}.<br />
                        Mark an application as <b>Selected</b> / <b>Converted</b> to add an incentive.
                      </div>
                    ) : (
                      <div style={{ maxHeight: '340px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
                        {closedApps.map((app, idx) => (
                          <div key={app.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', borderTop: idx === 0 ? 'none' : '1px solid #f1f5f9' }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>{app.candidateName}</div>
                              <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {app.companyName} · {app.jobTitle} {app.candidateMobile ? `· ${app.candidateMobile}` : ''}
                              </div>
                              <span style={{ display: 'inline-block', marginTop: '4px', fontSize: '0.7rem', fontWeight: 700, color: '#047857', background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '1px 8px', borderRadius: '999px' }}>
                                {app.status}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <span style={{ fontWeight: 700, color: '#059669' }}>₹</span>
                                <input
                                  type="number"
                                  className="form-input"
                                  style={{ width: '90px', fontWeight: 700, padding: '8px 10px' }}
                                  value={incentiveInput[app.id] !== undefined && Number(incentiveInput[app.id]) !== 0 ? incentiveInput[app.id] : ''}
                                  onChange={e => setIncentiveInput(prev => ({ ...prev, [app.id]: e.target.value }))}
                                  min="0"
                                  placeholder="0"
                                />
                              </div>
                              {app.incentiveAmount > 0 && Number(incentiveInput[app.id] || 0) === app.incentiveAmount && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.preventDefault(); handleToggleIncentiveStatus(app); }}
                                  style={{
                                    background: app.incentiveStatus === 'Paid' ? '#10b981' : (app.incentiveStatus === 'Withdraw Requested' ? '#3b82f6' : '#fef08a'),
                                    color: app.incentiveStatus === 'Paid' ? '#fff' : (app.incentiveStatus === 'Withdraw Requested' ? '#fff' : '#854d0e'),
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '6px 10px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    minWidth: '75px'
                                  }}
                                  title={app.incentiveStatus === 'Withdraw Requested' ? 'HR requested withdrawal' : ''}
                                >
                                  {app.incentiveStatus === 'Paid' ? 'Paid ✓' : (app.incentiveStatus === 'Withdraw Requested' ? 'Pay Request' : 'Pay Now')}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '12px 16px' }}>
                      <span style={{ fontWeight: 700, color: '#065f46' }}>Total Incentives</span>
                      <span style={{ fontWeight: 800, fontSize: '1.25rem', color: '#047857' }}>₹{total.toLocaleString()}</span>
                    </div>
                    <small style={{ color: '#64748b', fontSize: '0.775rem', marginTop: '6px', display: 'block' }}>
                      Each candidate's incentive and the total will be shown in {selectedHrForIncentive.name}'s HR Workspace.
                    </small>
                  </>
                );
              })()}

              <div style={{ display: 'flex', gap: '12px', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIncentiveModalOpen(false)}
                  style={{ flex: 1, padding: '10px' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={incentiveSaving}
                  onClick={async () => {
                    setIncentiveSaving(true);
                    setIncentiveError('');
                    try {
                      const items = Object.entries(incentiveInput).map(([applicationId, amount]) => ({ applicationId, amount: Number(amount) || 0 }));
                      const res = await fetch(`${API_URL}/api/users/hr/${selectedHrForIncentive.id}/candidate-incentives`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ items })
                      });
                      const data = await res.json();
                      if (!res.ok) throw new Error(data.error || 'Failed to update incentives');
                      setIncentiveModalOpen(false);
                      fetchAllData();
                    } catch (err) {
                      setIncentiveError(err.message);
                    } finally {
                      setIncentiveSaving(false);
                    }
                  }}
                  style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', color: 'white', fontWeight: 700, cursor: 'pointer' }}
                >
                  {incentiveSaving ? 'Saving...' : '✅ Save Incentive'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Follow-up HR Source Configuration Modal */}
      {followUpConfigHr && (
        <div className="modal-overlay" onClick={() => setFollowUpConfigHr(null)}>
          <div
            className="modal"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: '600px', width: '95%', maxHeight: '90vh', overflowY: 'auto', padding: '1.5rem', borderRadius: '16px' }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Headphones size={20} color="#059669" />
                  Follow-up Central Access: {followUpConfigHr.name}
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Configure which HRs and Agents {followUpConfigHr.name} can follow up on.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFollowUpConfigHr(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Access Toggle */}
            <div style={{
              background: followUpAccessEnabled ? '#ecfdf5' : '#f8fafc',
              border: followUpAccessEnabled ? '1.5px solid #a7f3d0' : '1.5px solid #e2e8f0',
              borderRadius: '12px',
              padding: '12px 16px',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: followUpAccessEnabled ? '#047857' : '#334155' }}>
                  {followUpAccessEnabled ? '✅ Follow-up Access Enabled' : '⏸️ Follow-up Access Disabled'}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                  {followUpAccessEnabled ? 'This HR can access the Follow-up Central pipeline in Web & Mobile' : 'Toggle on to grant follow-up pipeline access'}
                </div>
              </div>
              <label style={{ position: 'relative', display: 'inline-block', width: '48px', height: '26px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={followUpAccessEnabled}
                  onChange={e => setFollowUpAccessEnabled(e.target.checked)}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span style={{
                  position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                  backgroundColor: followUpAccessEnabled ? '#10b981' : '#cbd5e1',
                  borderRadius: '26px',
                  transition: '0.2s'
                }}>
                  <span style={{
                    position: 'absolute', content: '""', height: '20px', width: '20px', left: followUpAccessEnabled ? '25px' : '3px', bottom: '3px',
                    backgroundColor: 'white', borderRadius: '50%', transition: '0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                  }} />
                </span>
              </label>
            </div>

            {followUpAccessEnabled && (
              <>
                {/* Source Selection Mode */}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '8px' }}>
                    Select HR & Agent Sources for Follow-up:
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setFollowUpSourceMode('all')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: followUpSourceMode === 'all' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: followUpSourceMode === 'all' ? '#eff6ff' : '#ffffff',
                        color: followUpSourceMode === 'all' ? '#1d4ed8' : '#475569',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        justifyContent: 'center'
                      }}
                    >
                      🌐 All HRs & Agents
                    </button>
                    <button
                      type="button"
                      onClick={() => setFollowUpSourceMode('specific')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: followUpSourceMode === 'specific' ? '2px solid #059669' : '1px solid #cbd5e1',
                        background: followUpSourceMode === 'specific' ? '#ecfdf5' : '#ffffff',
                        color: followUpSourceMode === 'specific' ? '#047857' : '#475569',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        justifyContent: 'center'
                      }}
                    >
                      🎯 Specific HRs & Agents ({followUpSelectedSources.length})
                    </button>
                  </div>
                </div>

                {followUpSourceMode === 'specific' && (
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', marginBottom: '1rem' }}>
                    {/* Search filter for sources */}
                    <input
                      type="text"
                      placeholder="Search HR or Agent name..."
                      value={followUpSourceSearch}
                      onChange={e => setFollowUpSourceSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.82rem',
                        marginBottom: '10px'
                      }}
                    />

                    {/* HR List */}
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#1e40af', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        👤 HR Team Members ({hrs.filter(h => h.id !== followUpConfigHr.id && h.name !== '__FOLLOW_UP_HR_MARKER__').length}):
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '140px', overflowY: 'auto' }}>
                        {hrs
                          .filter(h => h.id !== followUpConfigHr.id && h.name !== '__FOLLOW_UP_HR_MARKER__')
                          .filter(h => !followUpSourceSearch || h.name.toLowerCase().includes(followUpSourceSearch.toLowerCase()))
                          .map(h => {
                            const isChecked = followUpSelectedSources.some(s => s.toLowerCase() === h.name.toLowerCase() || s.toLowerCase() === (h.referralCode || '').toLowerCase());
                            return (
                              <button
                                key={h.id}
                                type="button"
                                onClick={() => {
                                  if (isChecked) {
                                    setFollowUpSelectedSources(prev => prev.filter(s => s.toLowerCase() !== h.name.toLowerCase() && s.toLowerCase() !== (h.referralCode || '').toLowerCase()));
                                  } else {
                                    setFollowUpSelectedSources(prev => [...prev, h.name]);
                                  }
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '5px 10px',
                                  borderRadius: '16px',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  border: isChecked ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                                  background: isChecked ? '#eff6ff' : '#ffffff',
                                  color: isChecked ? '#1d4ed8' : '#334155'
                                }}
                              >
                                <span>{isChecked ? '✓' : '+'}</span>
                                <span>{h.name}</span>
                                {h.referralCode && <span style={{ fontSize: '0.68rem', color: '#64748b' }}>({h.referralCode})</span>}
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    {/* Agent List */}
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#b45309', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        🤝 Registered Agents ({allAgents.filter(a => a.name !== '__FOLLOW_UP_HR_MARKER__').length}):
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '140px', overflowY: 'auto' }}>
                        {allAgents
                          .filter(a => a.name !== '__FOLLOW_UP_HR_MARKER__')
                          .filter(a => !followUpSourceSearch || a.name.toLowerCase().includes(followUpSourceSearch.toLowerCase()))
                          .map(a => {
                            const isChecked = followUpSelectedSources.some(s => s.toLowerCase() === a.name.toLowerCase() || s.toLowerCase() === (a.referralCode || '').toLowerCase());
                            return (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => {
                                  if (isChecked) {
                                    setFollowUpSelectedSources(prev => prev.filter(s => s.toLowerCase() !== a.name.toLowerCase() && s.toLowerCase() !== (a.referralCode || '').toLowerCase()));
                                  } else {
                                    setFollowUpSelectedSources(prev => [...prev, a.name]);
                                  }
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '5px 10px',
                                  borderRadius: '16px',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  border: isChecked ? '1.5px solid #d97706' : '1px solid #cbd5e1',
                                  background: isChecked ? '#fef3c7' : '#ffffff',
                                  color: isChecked ? '#92400e' : '#334155'
                                }}
                              >
                                <span>{isChecked ? '✓' : '+'}</span>
                                <span>{a.name}</span>
                                {a.referralCode && <span style={{ fontSize: '0.68rem', color: '#64748b' }}>({a.referralCode})</span>}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Info Note on Processing Only */}
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '10px 14px', marginBottom: '1rem', fontSize: '0.78rem', color: '#065f46' }}>
                  <strong>🔒 Automatic Pipeline Scoping:</strong> In Follow-up Central, candidates are strictly filtered to show <strong>ONLY active candidates in &quot;Processing&quot;</strong>. Terminal statuses like <code>Selected</code> and <code>Rejected</code> are automatically hidden.
                </div>
              </>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setFollowUpConfigHr(null)}
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={followUpSaving}
                onClick={handleSaveFollowUpConfig}
                style={{ padding: '8px 20px', fontSize: '0.85rem', background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                {followUpSaving ? 'Saving...' : '💾 Save Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Application Modal - Admin Only */}
      {manualAppModalOpen && (
        <ManualApplicationModal
          isOpen={manualAppModalOpen}
          onClose={() => setManualAppModalOpen(false)}
          jobs={jobs.filter(j => j.status === 'Active' || !j.status)}
          itProcesses={itProcesses}
          hrs={hrs}
          API_URL={API_URL}
          onSuccess={() => {
            setManualAppModalOpen(false);
            fetchAllData();
          }}
        />
      )}

      {/* Bank Info Modal */}
      {bankInfoModal && (
        <div className="modal-overlay" onClick={() => setBankInfoModal(null)}>
          <div className="modal-content animate-fade" style={{ maxWidth: '400px', borderRadius: '16px', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', padding: '1.5rem', color: 'white' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Building2 size={20} /> Bank Details
                </h3>
                <button onClick={() => setBankInfoModal(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </div>
              <p style={{ margin: '8px 0 0 0', opacity: 0.9, fontSize: '0.9rem' }}>{bankInfoModal.hrName} ({bankInfoModal.referralCode})</p>
            </div>
            <div style={{ padding: '1.5rem' }}>
              {bankInfoModal.bankAccountNumber && bankInfoModal.bankIfscCode ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Account Number</div>
                    <div style={{ fontSize: '1.1rem', color: '#0f172a', fontWeight: 700, letterSpacing: '1px' }}>{bankInfoModal.bankAccountNumber}</div>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>IFSC Code</div>
                    <div style={{ fontSize: '1.1rem', color: '#0f172a', fontWeight: 700, letterSpacing: '1px' }}>{bankInfoModal.bankIfscCode}</div>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                  <div style={{ background: '#fef2f2', color: '#ef4444', display: 'inline-flex', padding: '12px', borderRadius: '50%', marginBottom: '1rem' }}>
                    <XCircle size={32} />
                  </div>
                  <h4 style={{ color: '#0f172a', margin: '0 0 8px 0', fontSize: '1.1rem' }}>No Bank Details</h4>
                  <p style={{ color: '#64748b', margin: 0, fontSize: '0.9rem' }}>This user has not updated their bank details in their Profile Settings yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Link Click Analytics Breakdown Modal */}
      {showClickStatsModal && (
        <div className="modal-overlay" onClick={() => setShowClickStatsModal(false)} style={{ zIndex: 9999 }}>
          <div 
            className="modal-content animate-fade click-stats-modal" 
            style={{ maxWidth: '820px', width: '95%', borderRadius: '16px', overflow: 'hidden', padding: 0, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} 
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="click-stats-header" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)', padding: '1.25rem 1.5rem', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MousePointerClick size={22} /> Link Click Analytics & Tracking
                </h3>
                <p style={{ margin: '4px 0 0 0', opacity: 0.85, fontSize: '0.85rem' }}>
                  Live breakdown of all HR referral links and direct candidate portal visits.
                </p>
              </div>
              <button 
                onClick={() => setShowClickStatsModal(false)} 
                style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer', flexShrink: 0 }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Content body */}
            <div className="click-stats-body" style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1 }}>
              {/* Summary stat cards */}
              <div className="click-stats-summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
                <div style={{ background: '#eef2ff', border: '1px solid #c7d2fe', padding: '12px 14px', borderRadius: '10px', textAlign: 'center' }}>
                  <div className="stat-num" style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730a3' }}>{grandTotalClicks}</div>
                  <div className="stat-label" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#4338ca', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Link Clicks</div>
                </div>
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '12px 14px', borderRadius: '10px', textAlign: 'center' }}>
                  <div className="stat-num" style={{ fontSize: '1.6rem', fontWeight: 800, color: '#065f46' }}>{effectiveDirectClicks}</div>
                  <div className="stat-label" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Direct Portal Visits</div>
                </div>
                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: '12px 14px', borderRadius: '10px', textAlign: 'center' }}>
                  <div className="stat-num" style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1e40af' }}>{totalHrClicks}</div>
                  <div className="stat-label" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1d4ed8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>HR Referral Clicks</div>
                </div>
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '12px 14px', borderRadius: '10px', textAlign: 'center' }}>
                  <div className="stat-num" style={{ fontSize: '1.6rem', fontWeight: 800, color: '#92400e' }}>{totalAgentClicks}</div>
                  <div className="stat-label" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Partner Referral Clicks</div>
                </div>
              </div>

              {/* Direct visits card banner */}
              <div className="click-stats-direct-card" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '8px', background: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>
                    🌐
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>Direct Candidates (No Referral Code)</div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Visitors who opened candidate portal directly via search or direct link</div>
                  </div>
                </div>
                <div className="click-stats-direct-right" style={{ textAlign: 'right' }}>
                  <span className="click-stats-direct-pill" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#059669', background: '#d1fae5', padding: '4px 12px', borderRadius: '20px', whiteSpace: 'nowrap', display: 'inline-block' }}>
                    {effectiveDirectClicks} clicks
                  </span>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px', fontWeight: 600 }}>
                    {directAppsCount} applications submitted
                  </div>
                </div>
              </div>

              {/* Search HRs */}
              <div className="click-stats-search-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                <h4 style={{ margin: 0, fontSize: '1rem', color: '#0f172a', fontWeight: 700 }}>HR & Partner Referral Breakdown</h4>
                <div className="click-stats-search-input-wrap" style={{ position: 'relative', width: '240px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="Search HR name or code..."
                    value={clickStatsSearch}
                    onChange={e => setClickStatsSearch(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '6px 10px 6px 30px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.85rem'
                    }}
                  />
                </div>
              </div>

              {/* Table */}
              <div className="click-stats-table-wrap" style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <table className="click-stats-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', color: '#475569', fontWeight: 600, borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '10px 14px' }}>HR / Partner</th>
                      <th style={{ padding: '10px 14px' }}>Branch</th>
                      <th style={{ padding: '10px 14px' }}>Referral Code</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center' }}>Link Clicks</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center' }}>Applications</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center' }}>Conversion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hrs
                      .filter(h => {
                        if (!clickStatsSearch) return true;
                        const q = clickStatsSearch.toLowerCase();
                        return (h.name || '').toLowerCase().includes(q) || (h.referralCode || '').toLowerCase().includes(q) || (h.branch || '').toLowerCase().includes(q);
                      })
                      .sort((a, b) => (Number(b.linkClicks) || 0) - (Number(a.linkClicks) || 0))
                      .map(h => {
                        const hrApps = validApplications.filter(a => a.referredBy === h.referralCode);
                        const clicks = Number(h.linkClicks) || 0;
                        const convRate = clicks > 0 ? ((hrApps.length / clicks) * 100).toFixed(1) : (hrApps.length > 0 ? '100' : '0');
                        return (
                          <tr key={h.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 14px', fontWeight: 600, color: '#0f172a' }}>
                              {h.name}
                            </td>
                            <td style={{ padding: '10px 14px', color: '#64748b' }}>
                              {h.branch || 'Head Office'}
                            </td>
                            <td style={{ padding: '10px 14px' }}>
                              <span style={{ background: '#eff6ff', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>
                                {h.referralCode}
                              </span>
                            </td>
                            <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 800, color: '#4f46e5' }}>
                              {clicks}
                            </td>
                            <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700, color: '#059669' }}>
                              {hrApps.length}
                            </td>
                            <td style={{ padding: '10px 14px', textAlign: 'center', color: '#64748b', fontSize: '0.8rem', fontWeight: 600 }}>
                              {convRate}%
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal footer */}
            <div style={{ padding: '1rem 1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                className="btn-secondary" 
                onClick={() => setShowClickStatsModal(false)}
                style={{ padding: '8px 20px', borderRadius: '6px', fontWeight: 600 }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Change Applied Job Modal */}
      {changeJobModalApp && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '520px',
            width: '100%',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
          }}>
            {/* Header */}
            <div style={{
              background: '#0f172a',
              color: '#ffffff',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Change Applied Job</h3>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>
                  Admin Override • Update Candidate Opening
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChangeJobModalApp(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '1.25rem',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div style={{ padding: '20px' }}>
              {/* Candidate Info Box */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '16px'
              }}>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
                  {changeJobModalApp.candidateName}
                  <span style={{ fontSize: '0.8rem', color: '#2563eb', marginLeft: '8px', fontWeight: 700 }}>
                    ({changeJobModalApp.applicationNumber || changeJobModalApp.id})
                  </span>
                </div>
                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
                  <strong>Current Job:</strong> {changeJobModalApp.jobTitle} • {changeJobModalApp.companyName}
                </div>
              </div>

              {/* Job Selector Dropdown */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontWeight: 700, fontSize: '0.9rem', color: '#334155', marginBottom: '6px' }}>
                  Select New Job / Program *
                </label>
                <select
                  value={selectedNewJobId}
                  onChange={(e) => setSelectedNewJobId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.95rem',
                    color: '#0f172a',
                    background: '#ffffff',
                    fontWeight: 600
                  }}
                >
                  <option value="">-- Choose New Opening --</option>
                  <optgroup label="Bank Jobs">
                    {allAvailableJobOptions.filter(j => j.type === 'Bank Job').map(j => (
                      <option key={j.id} value={j.id}>
                        {j.title} ({j.companyName})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="IT Programs & Courses">
                    {allAvailableJobOptions.filter(j => j.type === 'IT Program').map(j => (
                      <option key={j.id} value={j.id}>
                        {j.title} ({j.companyName})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* Preview of new selection */}
              {selectedNewJobId && (() => {
                const previewJob = allAvailableJobOptions.find(j => j.id === selectedNewJobId);
                if (!previewJob) return null;
                return (
                  <div style={{
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '0.85rem',
                    color: '#1e40af',
                    marginBottom: '16px'
                  }}>
                    <strong>New Selection:</strong> {previewJob.title}
                    <div style={{ fontSize: '0.8rem', color: '#3b82f6', marginTop: '2px' }}>
                      Company: {previewJob.companyName} • Category: {previewJob.type}
                    </div>
                  </div>
                );
              })()}

              {/* Buttons */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setChangeJobModalApp(null)}
                  disabled={updatingJob}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpdateAppliedJob}
                  disabled={updatingJob || !selectedNewJobId}
                  style={{
                    padding: '9px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    background: updatingJob || !selectedNewJobId ? '#94a3b8' : '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: updatingJob || !selectedNewJobId ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 4px rgba(37,99,235,0.3)'
                  }}
                >
                  {updatingJob ? 'Updating Job...' : 'Update Applied Job'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
