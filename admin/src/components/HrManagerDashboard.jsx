import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Building2, Users, FileText, CalendarDays, CheckCircle2, Clock,
  RefreshCw, Search, Download, ArrowLeft, ExternalLink, XCircle,
  FileCheck, ChevronRight, LogOut, Filter, MapPin, Phone, Mail,
  Award, Flame, Target, ShieldCheck, ChevronDown, ChevronUp, Check, UserCheck, Briefcase, X, FolderKanban, Code, Home, Package, DollarSign, Receipt
} from 'lucide-react';
import OffersAndTargetsView from './OffersAndTargetsView';
import WfhHrManager from './WfhHrManager';
import AssetsManager from './AssetsManager';
import HrAttendanceSalaryManager from './HrAttendanceSalaryManager';
import OfficeExpensesManager from './OfficeExpensesManager';
import ItTeamAdminManager from './ItTeamAdminManager';
import HrDailyReportManager from './HrDailyReportManager';
import QuickAttendanceBar from './QuickAttendanceBar';
import {
  LEADERBOARD_DATE_FILTERS,
  filterApplicationsByDate,
  filterSelectedApplicationsByDate,
  filterClosedApplicationsByDate,
  getRecentMonthOptions,
  getActiveDateRangeSubtext,
  computeBranchLeaderboardStats,
  getEarliestApplicationTime,
  getEarliestSelectedTime,
  getEarliestClosedTime,
  isApplicationSelected,
  isApplicationClosed,
  isApplicationDocumentSubmitted
} from '../utils/leaderboardDateFilter';

const CLOSED_STATUSES = ['selected', 'joined', 'joined manipal', 'converted', 'hired'];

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
  if (lowerName.includes('suryoday')) return 'linear-gradient(135deg, #c2410c 0%, #ea580c 50%, #9a3412 100%)';
  if (lowerName.includes('hero')) return 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #7f1d1d 100%)';
  if (lowerName.includes('fic') || lowerName.includes('it training') || lowerName.includes('software')) return 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%)';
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

const getAppPaymentAmount = (app) => {
  if (!app) return 0;
  const st = String(app.status || '').toLowerCase().trim();
  const pid = String(app.paymentId || '').toUpperCase().trim();
  if (Boolean(app.isEnquiry) || st === 'enquiry' || pid.startsWith('ENQUIRY_') || pid.startsWith('FREE_') || pid.startsWith('FIC_HR_FREE_')) return 0;
  if (app.paymentAmount && Number(app.paymentAmount) > 0) {
    return Number(app.paymentAmount);
  }
  const title = (app.jobTitle || app.title || '').toLowerCase();
  const company = (app.companyName || '').toLowerCase();
  if (app.jobId === 'job_fic_hr_wfo' || app.jobId === 'job_fic_hr_wfh' || /fic\s*hr\s*(hiring|executive)/i.test(`${title} ${company}`)) return 0;
  if (company.includes('suryoday')) return 49;
  if (title.includes('casa')) return 149;
  if (title.includes('free') || title.includes('internship') || company.includes('free') || company.includes('internship')) return 0;
  if (app.isFicFlow || company.includes('fic') || company.includes('it training')) return 1499;
  return 49;
};

const BANK_BRAND_COLORS = {
  'axis': '#97144D',
  'kotak': '#003366',
  'aditya birla': '#C8102E',
  'bandhan': '#002E6E',
  'idfc': '#9C1D26',
  'mahindra finance': '#E31837',
  'yes': '#005A9C',
  'hdfc': '#004C8F',
  'tata aig': '#003366',
  'suryoday': '#E84B18',
  'hero': '#E31837',
};

const getBankColor = (name) => {
  const lower = String(name || '').toLowerCase();
  for (const [key, color] of Object.entries(BANK_BRAND_COLORS)) {
    if (lower.includes(key)) return color;
  }
  return '#1e293b';
};

const getStatusBadge = (status) => {
  const s = String(status || '').toLowerCase().trim();
  if (['selected', 'hired', 'joined', 'converted'].includes(s) && !s.includes('l1') && !s.includes('l2')) {
    return { bg: '#dcfce7', text: '#15803d', label: 'Selected / Placed' };
  }
  if (s.includes('l1') || s.includes('l2')) {
    return { bg: '#eff6ff', text: '#1d4ed8', label: status || 'L1 Selected' };
  }
  if (s.includes('interview')) {
    return { bg: '#ede9fe', text: '#6d28d9', label: 'Interview' };
  }
  if (s === 'shortlisted') {
    return { bg: '#e0f2fe', text: '#0369a1', label: 'Shortlisted' };
  }
  if (s === 'rejected' || s === 'not interested' || s === 'cancelled') {
    return { bg: '#fee2e2', text: '#b91c1c', label: 'Rejected' };
  }
  return { bg: '#fef3c7', text: '#b45309', label: status || 'Applied' };
};

export default function HrManagerDashboard({ API_URL, currentUser, sidebarOpen, setSidebarOpen, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'applied' | 'interviews' | 'hrs' | 'branches_teams' | 'jobs' | 'offers_targets'
  const [data, setData] = useState(null);
  const [reportKpis, setReportKpis] = useState(null);
  const [allInterviews, setAllInterviews] = useState([]);
  const [jobsList, setJobsList] = useState([]);
  const [interviewFilter, setInterviewFilter] = useState('active'); // 'active' | 'all' | 'document' | 'selected' | 'rejected'
  const [loading, setLoading] = useState(true);

  // Application Filters
  const [branchFilter, setBranchFilter] = useState('all');
  const [tlFilter, setTlFilter] = useState('all');
  const [hrFilter, setHrFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all'); // 'all' | 'today' | 'yesterday' | 'last7'
  const [appSearch, setAppSearch] = useState('');

  // Leaderboard Date Filter
  const [leaderboardDateFilter, setLeaderboardDateFilter] = useState('today');
  const [leaderboardCustomMonth, setLeaderboardCustomMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // HR list filters
  const [hrSearch, setHrSearch] = useState('');
  const [hrBranchFilter, setHrBranchFilter] = useState('all');

  // Status update modal
  const [statusModalApp, setStatusModalApp] = useState(null);
  const [newStatus, setNewStatus] = useState('Shortlisted');
  const [savingStatus, setSavingStatus] = useState(false);

  // IT Projects Modal & State
  const [itProjects, setItProjects] = useState([]);
  const [selectedBranchForProjects, setSelectedBranchForProjects] = useState(null);
  const [branchProjectsModalVisible, setBranchProjectsModalVisible] = useState(false);
  const [branchProjectsTab, setBranchProjectsTab] = useState('projects'); // 'projects' | 'employees'
  const [expandedProjName, setExpandedProjName] = useState(null);
  const [expandedMemberName, setExpandedMemberName] = useState(null);

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      const [res, repRes, intRes, jobsRes, itRes] = await Promise.all([
        fetch(`${API_URL}/api/users/hr-managers/${currentUser.id}/overview`),
        fetch(`${API_URL}/api/reports/dashboard`).catch(() => null),
        fetch(`${API_URL}/api/interviews`).catch(() => null),
        fetch(`${API_URL}/api/jobs`).catch(() => null),
        fetch(`${API_URL}/api/branch-it-projects`).catch(() => null),
      ]);
      if (res && res.ok) {
        const json = await res.json();
        setData(json);
        if (Array.isArray(json.interviews) && json.interviews.length > 0) {
          setAllInterviews(json.interviews);
        }
      }
      if (repRes && repRes.ok) {
        const repJson = await repRes.json();
        if (repJson?.kpis) setReportKpis(repJson.kpis);
      }
      if (intRes && intRes.ok) {
        const intJson = await intRes.json();
        if (Array.isArray(intJson)) setAllInterviews(intJson);
      }
      if (jobsRes && jobsRes.ok) {
        const jobsJson = await jobsRes.json();
        if (Array.isArray(jobsJson)) setJobsList(jobsJson);
      }
      if (itRes && itRes.ok) {
        const itJson = await itRes.json();
        if (Array.isArray(itJson)) setItProjects(itJson);
      }
    } catch (err) {
      console.error('Error fetching HR manager overview:', err);
    } finally {
      setLoading(false);
    }
  }, [API_URL, currentUser.id]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const [rejectionReason, setRejectionReason] = useState('');

  const handleUpdateStatus = async () => {
    if (!statusModalApp || !newStatus) return;
    const isRejected = String(newStatus || '').toLowerCase().trim() === 'rejected';
    const cleanReason = String(rejectionReason || '').trim();
    if (isRejected && cleanReason.length < 2) {
      alert('Please enter a Rejection Reason before marking as Rejected.');
      return;
    }
    try {
      setSavingStatus(true);
      const res = await fetch(`${API_URL}/api/applications/${statusModalApp.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          rejectionReason: isRejected ? cleanReason : '',
          adminNotes: isRejected ? `Rejected: ${cleanReason}` : undefined,
          updatedByName: currentUser?.name || 'HR Manager'
        })
      });
      if (res.ok) {
        setStatusModalApp(null);
        setRejectionReason('');
        fetchOverview();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || 'Failed to update status');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingStatus(false);
    }
  };

  const branches = data?.branches || [];
  const teamLeaders = data?.teamLeaders || [];
  const hrs = data?.hrs || [];
  const rawApplications = data?.applications || [];
  const applications = useMemo(
    () => rawApplications.filter((app) => app.status !== 'Payment Pending'),
    [rawApplications]
  );

  // Exact same Document Submission count as AdminDashboard.jsx
  const docSubmissionCount = useMemo(() => {
    const ids = new Set();
    applications.forEach((a) => {
      if (isApplicationDocumentSubmitted(a, allInterviews)) {
        ids.add(a.id);
      }
    });
    return ids.size;
  }, [applications, allInterviews]);

  // Exact same Active Interviews filter as AdminDashboard.jsx
  const activeInterviews = useMemo(() => {
    return (allInterviews || []).filter((int) => {
      const intStatus = String(int.status || '').toLowerCase().trim();
      if (['rejected', 'not interested', 'cancelled'].includes(intStatus)) return false;
      if (['selected', 'hired', 'converted'].includes(intStatus)) return false;
      if (isApplicationDocumentSubmitted({ status: intStatus })) return false;

      const app = rawApplications.find(
        (a) =>
          (int.applicationId && String(a.id) === String(int.applicationId)) ||
          (int.candidateId && String(a.candidateId) === String(int.candidateId))
      );

      if (app) {
        const appStatus = String(app.status || '').toLowerCase().trim();
        if (appStatus === 'payment pending' || appStatus === 'unpaid') return false;
        if (['rejected', 'not interested'].includes(appStatus)) return false;
        if (appStatus.includes('document')) return false;
        if (['selected', 'converted', 'hired'].includes(appStatus)) return false;
      }
      return true;
    });
  }, [allInterviews, rawApplications]);

  const displayedInterviews = useMemo(() => {
    if (interviewFilter === 'all') return allInterviews || [];
    if (interviewFilter === 'active') return activeInterviews;
    if (interviewFilter === 'document') {
      return (allInterviews || []).filter((int) => {
        const intStatus = String(int.status || '').toLowerCase().trim();
        if (intStatus.includes('document')) return true;
        const app = rawApplications.find(
          (a) =>
            (int.applicationId && String(a.id) === String(int.applicationId)) ||
            (int.candidateId && String(a.candidateId) === String(int.candidateId))
        );
        return app && String(app.status || '').toLowerCase().trim().includes('document');
      });
    }
    if (interviewFilter === 'selected') {
      return (allInterviews || []).filter((int) => {
        const intStatus = String(int.status || '').toLowerCase().trim();
        if (['selected', 'hired', 'converted'].includes(intStatus)) return true;
        const app = rawApplications.find(
          (a) =>
            (int.applicationId && String(a.id) === String(int.applicationId)) ||
            (int.candidateId && String(a.candidateId) === String(int.candidateId))
        );
        return app && ['selected', 'hired', 'converted'].includes(String(app.status || '').toLowerCase().trim());
      });
    }
    if (interviewFilter === 'rejected') {
      return (allInterviews || []).filter((int) => {
        const intStatus = String(int.status || '').toLowerCase().trim();
        if (['rejected', 'not interested', 'cancelled'].includes(intStatus)) return true;
        const app = rawApplications.find(
          (a) =>
            (int.applicationId && String(a.id) === String(int.applicationId)) ||
            (int.candidateId && String(a.candidateId) === String(int.candidateId))
        );
        return app && ['rejected', 'not interested'].includes(String(app.status || '').toLowerCase().trim());
      });
    }
    return activeInterviews;
  }, [allInterviews, activeInterviews, interviewFilter, rawApplications]);

  const processingCount = useMemo(() => {
    return applications.filter((a) => {
      const s = String(a.status || '').toLowerCase();
      return (
        !['selected', 'converted', 'rejected', 'not interested', 'interview scheduled'].includes(s) &&
        !s.includes('interview') &&
        !s.includes('document')
      );
    }).length;
  }, [applications]);

  const selectedCount = useMemo(
    () => applications.filter(isApplicationSelected).length,
    [applications]
  );

  const closedCount = useMemo(
    () => applications.filter(isApplicationClosed).length,
    [applications]
  );

  const rejectedCount = useMemo(
    () => applications.filter((a) => ['Rejected', 'Not Interested'].includes(a.status)).length,
    [applications]
  );

  const totalCandidatesCount = reportKpis?.totalCandidates ?? data?.kpis?.totalCandidates ?? applications.length;
  const totalJobsCount = reportKpis?.totalJobs ?? data?.kpis?.totalJobs ?? jobsList.length;
  const activeJobsCount = reportKpis?.activeJobs ?? data?.kpis?.activeJobs ?? jobsList.filter((j) => j.status === 'Active').length;

  // Date Filtered Applications
  const dateFilteredApplications = useMemo(() => {
    if (dateFilter === 'all') return applications;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const last7DaysStart = todayStart - 7 * 86400000;

    return applications.filter((app) => {
      const appDate = new Date(app.appliedAt || app.createdAt || 0).getTime();
      if (dateFilter === 'today') return appDate >= todayStart;
      if (dateFilter === 'yesterday') return appDate >= yesterdayStart && appDate < todayStart;
      if (dateFilter === 'last7') return appDate >= last7DaysStart;
      return true;
    });
  }, [applications, dateFilter]);

  // Filtered Applications for Master Applied Tab
  const filteredApps = useMemo(() => {
    return dateFilteredApplications.filter((app) => {
      const q = appSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (app.candidateName || '').toLowerCase().includes(q) ||
        (app.candidateEmail || '').toLowerCase().includes(q) ||
        (app.candidateMobile || '').includes(q) ||
        (app.jobTitle || '').toLowerCase().includes(q) ||
        (app.companyName || '').toLowerCase().includes(q) ||
        (app.referringHrName || app.hrName || '').toLowerCase().includes(q);

      const matchesBranch =
        branchFilter === 'all' ||
        String(app.branchName || '').toLowerCase() === branchFilter.toLowerCase();

      const matchesTl =
        tlFilter === 'all' ||
        String(app.referringTlId || '') === tlFilter ||
        String(app.referringTlName || app.tlName || '').toLowerCase() === tlFilter.toLowerCase();

      const matchesHr =
        hrFilter === 'all' ||
        String(app.referringHrCode || app.hrCode || '').toLowerCase() === hrFilter.toLowerCase();

      const s = String(app.status || '').toLowerCase().trim();
      const filterLower = statusFilter.toLowerCase();
      let matchesStatus = true;
      if (filterLower === 'all') {
        matchesStatus = true;
      } else if (filterLower === 'processing' || filterLower === 'in_screening') {
        matchesStatus =
          !['selected', 'converted', 'rejected', 'not interested', 'interview scheduled'].includes(s) &&
          !s.includes('interview') &&
          !s.includes('document');
      } else if (filterLower === 'document submission') {
        const isDoc =
          ['document submission', 'document submitted', 'documents submitted', 'documents submission', 'document verification'].includes(s) ||
          s.includes('document');
        const hasDocInt = (allInterviews || []).some(
          (int) =>
            (String(int.candidateId) === String(app.candidateId) || String(int.applicationId) === String(app.id)) &&
            String(int.status || '').toLowerCase().includes('document')
        );
        matchesStatus = isDoc || hasDocInt;
      } else if (filterLower === 'selected') {
        matchesStatus = isApplicationSelected(app);
      } else if (filterLower === 'closed') {
        matchesStatus = isApplicationClosed(app);
      } else if (filterLower === 'rejected') {
        matchesStatus = ['rejected', 'not interested'].includes(s);
      } else if (filterLower === 'interview') {
        matchesStatus = s.includes('interview') || Boolean(app.interviewDate);
      } else {
        matchesStatus = s === filterLower;
      }

      return matchesSearch && matchesBranch && matchesTl && matchesHr && matchesStatus;
    });
  }, [dateFilteredApplications, appSearch, branchFilter, tlFilter, hrFilter, statusFilter, allInterviews]);

  // Filtered HRs for Executive HRs tab
  const filteredHrs = useMemo(() => {
    return hrs.filter((h) => {
      const q = hrSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (h.name || '').toLowerCase().includes(q) ||
        (h.email || '').toLowerCase().includes(q) ||
        (h.mobile || '').includes(q) ||
        (h.referralCode || '').toLowerCase().includes(q);

      const matchesBranch =
        hrBranchFilter === 'all' ||
        String(h.branchName || '').toLowerCase() === hrBranchFilter.toLowerCase();

      return matchesSearch && matchesBranch;
    });
  }, [hrs, hrSearch, hrBranchFilter]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Building2 },
    { id: 'applied', label: `Applied (${applications.length})`, icon: FileText },
    { id: 'hr_daily_reports', label: 'HR Reports 📊', icon: FileText },
    { id: 'interviews', label: `Interviews (${activeInterviews.length})`, icon: CalendarDays },
    { id: 'hrs', label: `Executive HRs (${hrs.length})`, icon: Users },
    { id: 'wfh', label: 'WFH 🏠', icon: Home },
    { id: 'branches_teams', label: `Branches & Teams (${branches.length})`, icon: ShieldCheck },
    { id: 'jobs', label: `Job Openings (${totalJobsCount})`, icon: Briefcase },
    { id: 'offers_targets', label: 'Offers & Targets 🔥', icon: Flame },
    { id: 'assets', label: 'Assets 📦', icon: Package },
    { id: 'hr_attendance', label: 'HR Attendance ⏰', icon: Clock },
    { id: 'hr_salary', label: 'HR Salary 💰', icon: DollarSign },
    { id: 'office_expenses', label: 'Office Expenses 🧾', icon: Receipt },
    { id: 'it_team_reports', label: 'IT Team Reports 👨‍💻', icon: FileText },
  ];

  return (
    <div className="admin-layout">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen && setSidebarOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR (Standard Responsive Sidebar) */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        {/* User / Role Banner */}
        <div style={{ padding: '0 8px 1rem 8px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '0.5rem' }}>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
            CENTRAL CONTROL PANEL
          </div>
          <div style={{ fontSize: '0.85rem', color: '#38bdf8', fontWeight: 800, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>🏢</span> Central HR Manager
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' }}>
            {currentUser.name} • All Branches
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="sidebar-nav" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  if (setSidebarOpen) setSidebarOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: isActive ? '#2563eb' : 'transparent',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  fontWeight: isActive ? 800 : 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                  transition: 'all 0.15s ease'
                }}
              >
                <Icon size={18} color={isActive ? '#ffffff' : '#94a3b8'} />
                <span style={{ flex: 1 }}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer Logout */}
        {onLogout && (
          <div style={{ padding: '1rem 0 0 0', borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: 'auto' }}>
            <button
              onClick={onLogout}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#ef4444',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <main className="admin-main">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <RefreshCw size={32} className="spin" style={{ margin: '0 auto 12px auto', color: '#0284c7' }} />
            <div style={{ color: '#64748b', fontWeight: 600 }}>Loading HR Management Operations Hub...</div>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <QuickAttendanceBar
                API_URL={API_URL}
                currentUser={currentUser}
                onOpenFullAttendance={() => setActiveTab('hr_attendance')}
              />
            )}
            {/* ======================================================== */}
            {/* TAB 1: DASHBOARD (ALL BRANCHES OVERVIEW HUB)             */}
            {/* ======================================================== */}
            {activeTab === 'dashboard' && (
              <div>
                {/* Hero Banner */}
                <div style={{ background: '#0c1424', borderRadius: '18px', padding: '1.75rem', border: '1.5px solid #1e293b', marginBottom: '1.5rem', color: '#ffffff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ background: '#1d4ed8', color: '#ffffff', padding: '3px 10px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 800 }}>
                          CENTRAL HR MANAGEMENT
                        </span>
                        <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>All Branches Active</span>
                      </div>
                      <h1 style={{ fontSize: '1.65rem', fontWeight: 900, margin: '8px 0 4px 0' }}>
                        HR Operations Hub
                      </h1>
                      <p style={{ color: '#94a3b8', fontSize: '0.88rem', margin: 0, maxWidth: '650px' }}>
                        Centralized talent pipeline oversight across all company branches ({branches.map(b => b.branchName).join(', ') || 'Bangalore, Hosur'}).
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '14px', background: 'rgba(255,255,255,0.05)', padding: '10px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <div
                        onClick={() => setActiveTab('branches_teams')}
                        style={{ textAlign: 'center', cursor: 'pointer' }}
                        title="View Branches & Teams"
                      >
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#60a5fa' }}>{branches.length}</div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>Branches</div>
                      </div>
                      <div style={{ width: '1px', background: 'rgba(255,255,255,0.15)' }} />
                      <div
                        onClick={() => setActiveTab('branches_teams')}
                        style={{ textAlign: 'center', cursor: 'pointer' }}
                        title="View Team Leaders"
                      >
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#a78bfa' }}>{teamLeaders.length}</div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>Team Leaders</div>
                      </div>
                      <div style={{ width: '1px', background: 'rgba(255,255,255,0.15)' }} />
                      <div
                        onClick={() => {
                          setHrBranchFilter('all');
                          setHrSearch('');
                          setActiveTab('hrs');
                        }}
                        style={{ textAlign: 'center', cursor: 'pointer' }}
                        title="View Executive HRs"
                      >
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#34d399' }}>{hrs.length}</div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>Executive HRs</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recruitment Dashboard Overview Header + Refresh */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Recruitment Dashboard Overview</h2>
                    <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '2px 0 0 0' }}>Live candidate applications, job metrics, and interview tracking across all branches.</p>
                  </div>
                  <button
                    className="btn-secondary"
                    onClick={fetchOverview}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#ffffff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', color: '#0f172a' }}
                  >
                    <RefreshCw size={14} /> Refresh Stats
                  </button>
                </div>

                {/* 10 Top KPI Cards (8 Admin Overview KPI Cards + 2 Branch/HR Cards) */}
                <div className="kpi-grid" style={{ marginBottom: '1.75rem' }}>
                  {/* 1. Applications Received (155) */}
                  <div
                    className="kpi-card"
                    onClick={() => {
                      setBranchFilter('all');
                      setTlFilter('all');
                      setHrFilter('all');
                      setStatusFilter('all');
                      setDateFilter('all');
                      setAppSearch('');
                      setActiveTab('applied');
                    }}
                    style={{
                      background: '#fffbeb', border: '1px solid #fcd34d', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view all Applications Received"
                  >
                    <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                      <FileText size={22} />
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#78350f' }}>{applications.length}</div>
                      <div className="kpi-label" style={{ color: '#78350f', opacity: 0.8, fontWeight: 600 }}>Applications Received</div>
                    </div>
                  </div>

                  {/* 2. Total Candidates (147) */}
                  <div
                    className="kpi-card"
                    onClick={() => {
                      setBranchFilter('all');
                      setTlFilter('all');
                      setHrFilter('all');
                      setStatusFilter('all');
                      setDateFilter('all');
                      setAppSearch('');
                      setActiveTab('applied');
                    }}
                    style={{
                      background: '#f0fdfa', border: '1px solid #5eead4', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view Total Candidates"
                  >
                    <div className="kpi-icon" style={{ background: '#ccfbf1', color: '#0d9488' }}>
                      <Users size={22} />
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#134e4a' }}>{totalCandidatesCount}</div>
                      <div className="kpi-label" style={{ color: '#134e4a', opacity: 0.8, fontWeight: 600 }}>Total Candidates</div>
                    </div>
                  </div>

                  {/* 3. Processing (87) */}
                  <div
                    className="kpi-card"
                    onClick={() => {
                      setBranchFilter('all');
                      setTlFilter('all');
                      setHrFilter('all');
                      setStatusFilter('processing');
                      setDateFilter('all');
                      setAppSearch('');
                      setActiveTab('applied');
                    }}
                    style={{
                      background: '#e0e7ff', border: '1px solid #a5b4fc', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view Processing candidates"
                  >
                    <div className="kpi-icon" style={{ background: '#c7d2fe', color: '#4f46e5' }}>
                      <RefreshCw size={22} />
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#312e81' }}>{processingCount}</div>
                      <div className="kpi-label" style={{ color: '#312e81', opacity: 0.8, fontWeight: 600 }}>Processing</div>
                    </div>
                  </div>

                  {/* 4. Interviews Scheduled (8) */}
                  <div
                    className="kpi-card"
                    onClick={() => {
                      setInterviewFilter('active');
                      setActiveTab('interviews');
                    }}
                    style={{
                      background: '#fdf4ff', border: '1px solid #f0abfc', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view Scheduled Interviews"
                  >
                    <div className="kpi-icon" style={{ background: '#fae8ff', color: '#c026d3' }}>
                      <CalendarDays size={22} />
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#701a75' }}>{activeInterviews.length}</div>
                      <div className="kpi-label" style={{ color: '#701a75', opacity: 0.8, fontWeight: 600 }}>Interviews Scheduled</div>
                    </div>
                  </div>

                  {/* 5. Document Submission (16) */}
                  <div
                    className="kpi-card"
                    onClick={() => {
                      setBranchFilter('all');
                      setTlFilter('all');
                      setHrFilter('all');
                      setStatusFilter('document submission');
                      setDateFilter('all');
                      setAppSearch('');
                      setActiveTab('applied');
                    }}
                    style={{
                      background: '#ecfeff', border: '1px solid #67e8f9', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view Document Submission candidates"
                  >
                    <div className="kpi-icon" style={{ background: '#cffafe', color: '#0891b2' }}>
                      <FileCheck size={22} />
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#164e63' }}>{docSubmissionCount}</div>
                      <div className="kpi-label" style={{ color: '#164e63', opacity: 0.8, fontWeight: 600 }}>Document Submission</div>
                    </div>
                  </div>

                  {/* 6. Selected (2) */}
                  <div
                    className="kpi-card"
                    onClick={() => {
                      setBranchFilter('all');
                      setTlFilter('all');
                      setHrFilter('all');
                      setStatusFilter('selected');
                      setDateFilter('all');
                      setAppSearch('');
                      setActiveTab('applied');
                    }}
                    style={{
                      background: '#ecfdf5', border: '1px solid #6ee7b7', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view Selected candidates"
                  >
                    <div className="kpi-icon" style={{ background: '#d1fae5', color: '#059669' }}>
                      <CheckCircle2 size={22} />
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#064e3b' }}>{selectedCount}</div>
                      <div className="kpi-label" style={{ color: '#064e3b', opacity: 0.8, fontWeight: 600 }}>Selected</div>
                    </div>
                  </div>

                  {/* 6b. Closed (Joined Manipal / Cracket) */}
                  <div
                    className="kpi-card"
                    onClick={() => {
                      setBranchFilter('all');
                      setTlFilter('all');
                      setHrFilter('all');
                      setStatusFilter('closed');
                      setDateFilter('all');
                      setAppSearch('');
                      setActiveTab('applied');
                    }}
                    style={{
                      background: '#eef2ff', border: '1px solid #818cf8', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view Closed candidates (Joined Manipal / Cracket)"
                  >
                    <div className="kpi-icon" style={{ background: '#e0e7ff', color: '#4f46e5', fontSize: '1.25rem' }}>
                      🤝
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#312e81' }}>{closedCount}</div>
                      <div className="kpi-label" style={{ color: '#312e81', opacity: 0.85, fontWeight: 700 }}>Closed</div>
                    </div>
                  </div>

                  {/* 7. Rejected (48) */}
                  <div
                    className="kpi-card"
                    onClick={() => {
                      setBranchFilter('all');
                      setTlFilter('all');
                      setHrFilter('all');
                      setStatusFilter('rejected');
                      setDateFilter('all');
                      setAppSearch('');
                      setActiveTab('applied');
                    }}
                    style={{
                      background: '#fef2f2', border: '1px solid #fca5a5', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view Rejected candidates"
                  >
                    <div className="kpi-icon" style={{ background: '#fee2e2', color: '#dc2626' }}>
                      <XCircle size={22} />
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#7f1d1d' }}>{rejectedCount}</div>
                      <div className="kpi-label" style={{ color: '#7f1d1d', opacity: 0.8, fontWeight: 600 }}>Rejected</div>
                    </div>
                  </div>

                  {/* 8. Total Jobs (13 Active) (17) */}
                  <div
                    className="kpi-card"
                    onClick={() => setActiveTab('jobs')}
                    style={{
                      background: '#eff6ff', border: '1px solid #93c5fd', cursor: 'pointer',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease', display: 'flex', alignItems: 'center', gap: '16px'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    title="Click to view all Job Openings"
                  >
                    <div className="kpi-icon" style={{ background: '#dbeafe', color: '#2563eb' }}>
                      <Briefcase size={22} />
                    </div>
                    <div>
                      <div className="kpi-val" style={{ color: '#1e3a8a' }}>{totalJobsCount}</div>
                      <div className="kpi-label" style={{ color: '#1e3a8a', opacity: 0.8, fontWeight: 600 }}>Total Jobs ({activeJobsCount} Active)</div>
                    </div>
                  </div>

                  {/* 9. Extra Card 1: Total Branches (2 - Active operations) */}
                  <div
                    onClick={() => setActiveTab('branches_teams')}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(37,99,235,0.12)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    style={{ background: '#ffffff', borderRadius: '14px', padding: '1.15rem 1.25rem', border: '1.5px solid #bfdbfe', borderTop: '4px solid #2563eb', cursor: 'pointer', transition: 'all 0.2s' }}
                    title="Click to view Branches & Teams"
                  >
                    <div style={{ fontSize: '0.78rem', color: '#1d4ed8', fontWeight: 800, textTransform: 'uppercase' }}>Total Branches</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#1e3a8a', margin: '4px 0' }}>{branches.length}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Active operations</div>
                  </div>

                  {/* 10. Extra Card 2: Executive HRs (14 - Across all teams) */}
                  <div
                    onClick={() => {
                      setHrBranchFilter('all');
                      setHrSearch('');
                      setActiveTab('hrs');
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(124,58,237,0.12)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'; }}
                    style={{ background: '#ffffff', borderRadius: '14px', padding: '1.15rem 1.25rem', border: '1.5px solid #ddd6fe', borderTop: '4px solid #7c3aed', cursor: 'pointer', transition: 'all 0.2s' }}
                    title="Click to view all Executive HRs"
                  >
                    <div style={{ fontSize: '0.78rem', color: '#6d28d9', fontWeight: 800, textTransform: 'uppercase' }}>Executive HRs</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#5b21b6', margin: '4px 0' }}>{hrs.length}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Across all teams</div>
                  </div>
                </div>

                {/* Branch-wise Breakdown Grid */}
                <div style={{ marginBottom: '1.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                      🏢 Branch Operations & Squad Performance
                    </h2>
                    <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
                      Click any branch to view its full pipeline
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
                    {branches.map((b) => {
                      const branchKey = (b.branchName || '').toLowerCase().trim();
                      const branchIt = itProjects.filter((p) => {
                        const pb = (p.branch || '').toLowerCase().trim();
                        return (
                          pb === branchKey ||
                          (b.branchId && p.branchManagerId && String(p.branchManagerId) === String(b.branchId))
                        );
                      });

                      // Group by Project
                      const projMap = new Map();
                      branchIt.forEach((p) => {
                        const key = (p.projectName || 'General').trim().toLowerCase();
                        if (!projMap.has(key)) {
                          projMap.set(key, {
                            id: p.id || key,
                            name: p.projectName || 'General Project',
                            status: p.status || 'In Progress',
                            deadline: p.deadline || '',
                            description: p.description || '',
                            members: []
                          });
                        }
                        const group = projMap.get(key);
                        group.members.push(p);
                        if (p.status === 'Completed' && group.status !== 'In Progress') {
                          group.status = 'Completed';
                        }
                        if (p.status === 'In Progress') {
                          group.status = 'In Progress';
                        }
                      });
                      const branchGroupedProjects = Array.from(projMap.values());

                      // Group by Employee
                      const empMap = new Map();
                      branchIt.forEach((p) => {
                        const key = (p.memberName || '').trim().toLowerCase();
                        if (!key) return;
                        if (!empMap.has(key)) {
                          empMap.set(key, {
                            name: p.memberName,
                            role: p.memberRole || 'Developer',
                            projects: []
                          });
                        }
                        empMap.get(key).projects.push(p);
                      });
                      const branchGroupedEmployees = Array.from(empMap.values());

                      return (
                        <div
                          key={b.branchId}
                          style={{
                            background: '#ffffff',
                            borderRadius: '16px',
                            padding: '1.25rem',
                            border: '1.5px solid #e2e8f0',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => {
                            setBranchFilter(b.branchName);
                            setActiveTab('applied');
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-2px)';
                            e.currentTarget.style.borderColor = '#93c5fd';
                            e.currentTarget.style.boxShadow = '0 6px 16px rgba(37,99,235,0.08)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.borderColor = '#e2e8f0';
                            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.03)';
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                              <span style={{ background: '#eff6ff', color: '#1d4ed8', fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '6px' }}>
                                BRANCH
                              </span>
                              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '6px 0 2px 0' }}>
                                {b.branchName}
                              </h3>
                              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                Manager: <strong style={{ color: '#0f172a' }}>{b.managerName}</strong>
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#2563eb' }}>
                                {b.totalApplications}
                              </div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>Applications</div>
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', background: '#f8fafc', padding: '10px', borderRadius: '10px', marginTop: '14px' }}>
                            <div style={{ textAlign: 'center' }}>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Team Leaders</div>
                              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{b.totalTls}</div>
                            </div>
                            <div style={{ textAlign: 'center', borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0' }}>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Executive HRs</div>
                              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{b.totalHrs}</div>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                              <div style={{ fontSize: '0.72rem', color: '#16a34a' }}>Closed</div>
                              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#16a34a' }}>{b.selectedCandidates}</div>
                            </div>
                          </div>

                          {/* 💻 IT Projects Action Button */}
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBranchForProjects({
                                ...b,
                                groupedProjects: branchGroupedProjects,
                                groupedEmployees: branchGroupedEmployees,
                                itCount: branchIt.length
                              });
                              setBranchProjectsTab('projects');
                              setExpandedProjName(null);
                              setExpandedMemberName(null);
                              setBranchProjectsModalVisible(true);
                            }}
                            style={{
                              marginTop: '10px',
                              background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                              border: '1.5px solid #bfdbfe',
                              borderRadius: '10px',
                              padding: '10px 12px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.borderColor = '#3b82f6'}
                            onMouseLeave={(e) => e.currentTarget.style.borderColor = '#bfdbfe'}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 800 }}>
                                💻
                              </div>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1e40af', letterSpacing: '0.3px' }}>
                                    IT PROJECTS
                                  </span>
                                  <span style={{ background: '#2563eb', color: '#fff', padding: '1px 6px', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 800 }}>
                                    {branchGroupedProjects.length}
                                  </span>
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                                  {branchGroupedProjects.length > 0
                                    ? `${branchGroupedProjects.length} Projects · ${branchGroupedEmployees.length} Members`
                                    : 'No projects added yet'}
                                </div>
                              </div>
                            </div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563eb', background: '#fff', padding: '4px 10px', borderRadius: '6px', border: '1px solid #bfdbfe' }}>
                              View Details →
                            </span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                            <span style={{ fontSize: '0.76rem', color: '#64748b' }}>📍 {b.location || 'Branch Office'}</span>
                            <span style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 700 }}>
                              View Branch Pipeline →
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3 Leadership Boards: Top Applications Received, Top Closers, and Branch Top Applications Received */}
                {(() => {
                  const filteredByDate = filterApplicationsByDate(applications || [], leaderboardDateFilter, leaderboardCustomMonth);
                  const selectedFilteredByDate = filterSelectedApplicationsByDate(applications || [], leaderboardDateFilter, leaderboardCustomMonth);
                  const closedFilteredByDate = filterClosedApplicationsByDate(applications || [], leaderboardDateFilter, leaderboardCustomMonth);
                  const validApps = filteredByDate.filter(app => {
                    const s = String(app.status || '').toLowerCase().trim();
                    return s !== 'payment pending' && s !== 'unpaid';
                  });
                  const validSelectedApps = selectedFilteredByDate.filter(app => {
                    const s = String(app.status || '').toLowerCase().trim();
                    return s !== 'payment pending' && s !== 'unpaid';
                  });
                  const validClosedApps = closedFilteredByDate.filter(app => {
                    const s = String(app.status || '').toLowerCase().trim();
                    return s !== 'payment pending' && s !== 'unpaid';
                  });
                  const hrStats = hrs.map((hr) => {
                    const hrCode = String(hr.referralCode || '').toLowerCase().trim();
                    const agentCodes = Array.isArray(hr.agentCodes) ? hr.agentCodes.map(c => String(c).toLowerCase().trim()) : [];
                    const matchCodes = [hrCode, ...agentCodes].filter(Boolean);

                    const agentCodeSet = new Set(agentCodes.filter(c => c && c !== hrCode));
                    const isDirectApp = (app) => {
                      const ref = String(app.referredBy || '').toLowerCase().trim();
                      const appHrCode = String(app.hrCode || app.referringHrCode || '').toLowerCase().trim();
                      return ref === hrCode || (hrCode && appHrCode === hrCode && !agentCodeSet.has(ref));
                    };
                    const isAgentApp = (app) => agentCodeSet.has(String(app.referredBy || '').toLowerCase().trim());

                    const hrApps = validApps.filter(app => isDirectApp(app) || isAgentApp(app));
                    const directSelApps = validSelectedApps.filter(app => isDirectApp(app) && isApplicationSelected(app));
                    const agentSelApps = validSelectedApps.filter(app => isAgentApp(app) && isApplicationSelected(app));
                    const selectedApps = [...directSelApps, ...agentSelApps];
                    const directCloApps = validClosedApps.filter(app => isDirectApp(app) && isApplicationClosed(app));
                    const agentCloApps = validClosedApps.filter(app => isAgentApp(app) && isApplicationClosed(app));
                    const closedApps = [...directCloApps, ...agentCloApps];
                    return {
                      ...hr,
                      name: hr.name || hr.hrName || 'Executive HR',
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
                  const topSourcers = [...hrStats].sort((a, b) => {
                    if (b.totalSourced !== a.totalSourced) {
                      return b.totalSourced - a.totalSourced;
                    }
                    return (a.earliestSourcedTime || Infinity) - (b.earliestSourcedTime || Infinity);
                  });
                  const topSelected = [...hrStats].sort((a, b) => {
                    if (b.totalSelected !== a.totalSelected) {
                      return b.totalSelected - a.totalSelected;
                    }
                    return (a.earliestSelectedTime || Infinity) - (b.earliestSelectedTime || Infinity);
                  });
                  const topClosers = [...hrStats].sort((a, b) => {
                    if (b.totalClosed !== a.totalClosed) {
                      return b.totalClosed - a.totalClosed;
                    }
                    return (a.earliestClosedTime || Infinity) - (b.earliestClosedTime || Infinity);
                  });
                  const branchLeaderboardStats = computeBranchLeaderboardStats(hrs, filteredByDate, branches, closedFilteredByDate);
                  const activeRangeSubtext = getActiveDateRangeSubtext(leaderboardDateFilter, leaderboardCustomMonth);
                  const monthOptions = getRecentMonthOptions(12);

                  return (
                    <div style={{ marginBottom: '2rem' }}>
                      {/* Period Filter Bar */}
                      <div style={{
                        background: '#ffffff',
                        borderRadius: '14px',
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

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                        {/* 1. Branch Top Applications Received Card */}
                        <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
                          <div style={{ marginBottom: '1.25rem' }}>
                            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              🏢 Branch Top Applications <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>({branchLeaderboardStats.length} Branches)</span>
                            </h3>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>
                              {activeRangeSubtext} • Click branch to filter applications
                            </p>
                          </div>
                          {branchLeaderboardStats.length === 0 ? (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>No branches found yet.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '460px', overflowY: 'auto', paddingRight: '6px' }}>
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
                                      setBranchFilter(branch.branch.toLowerCase());
                                      setTlFilter('all');
                                      setHrFilter('all');
                                      setActiveTab('applied');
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
                                    title={`Click to filter applications for ${branch.branch} branch`}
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
                                          <img src="/logos/fic_branch_logo.png" alt={branch.branch} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                        </div>
                                        {isScored && idx < 3 && (
                                          <span style={{
                                            position: 'absolute',
                                            bottom: '-3px',
                                            right: '-4px',
                                            width: '22px',
                                            height: '22px',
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
                                            {idx + 1}
                                          </span>
                                        )}
                                      </div>
                                      <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.02rem', textShadow: '0 1px 2px rgba(0,0,0,0.2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                          {String(branch.branch || '').replace(/\s*branch\s*$/i, '')}
                                        </div>
                                        <div style={{ fontSize: '0.74rem', color: 'rgba(255, 255, 255, 0.95)', fontWeight: '600', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                                          <span>👥 {branch.hrCount} HRs</span>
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
                          )}
                        </div>

                        {/* 2. Top Applications Received Card */}
                        <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
                          <div style={{ marginBottom: '1.25rem' }}>
                            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              🏢 Branch Top Applications <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>({branchLeaderboardStats.length} Branches)</span>
                            </h3>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>
                              {activeRangeSubtext} • Click branch to filter applications
                            </p>
                          </div>
                          {branchLeaderboardStats.length === 0 ? (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>No branches found yet.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '460px', overflowY: 'auto', paddingRight: '6px' }}>
                              {branchLeaderboardStats.map((branch, idx) => {
                                const isScored = Number(branch.totalSourced || 0) > 0;
                                return (
                                  <div
                                    key={branch.branch || idx}
                                    onClick={() => {
                                      setBranchFilter(branch.branch.toLowerCase());
                                      setTlFilter('all');
                                      setHrFilter('all');
                                      setActiveTab('applied');
                                    }}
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
                                      e.currentTarget.style.background = '#f5f3ff';
                                      e.currentTarget.style.borderColor = '#ddd6fe';
                                      e.currentTarget.style.transform = 'translateY(-2px)';
                                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(124, 58, 237, 0.08)';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.background = '#f8fafc';
                                      e.currentTarget.style.borderColor = '#f1f5f9';
                                      e.currentTarget.style.transform = 'translateY(0)';
                                      e.currentTarget.style.boxShadow = 'none';
                                    }}
                                    title={`Click to filter applications for ${branch.branch} branch`}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                      <div style={{ position: 'relative', flexShrink: 0 }}>
                                        <div style={{
                                          width: '46px',
                                          height: '46px',
                                          borderRadius: '12px',
                                          background: isScored ? (idx === 0 ? '#f5d0fe' : idx === 1 ? '#e0e7ff' : '#ede9fe') : '#f1f5f9',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          overflow: 'hidden',
                                          padding: '4px',
                                          border: isScored ? (idx === 0 ? '2px solid #d946ef' : idx === 1 ? '2px solid #6366f1' : '2px solid #8b5cf6') : '2px solid #e2e8f0'
                                        }}>
                                          <img src="/logos/fic_branch_logo.png" alt={branch.branch} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                        </div>
                                        {isScored && idx < 3 && (
                                          <span style={{
                                            position: 'absolute',
                                            bottom: '-4px',
                                            right: '-4px',
                                            width: '20px',
                                            height: '20px',
                                            borderRadius: '50%',
                                            background: idx === 0 ? '#d946ef' : idx === 1 ? '#6366f1' : '#8b5cf6',
                                            color: '#fff',
                                            fontSize: '0.68rem',
                                            fontWeight: '800',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            border: '2px solid #fff',
                                            boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                          }}>
                                            {idx + 1}
                                          </span>
                                        )}
                                      </div>
                                      <div>
                                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>
                                          {String(branch.branch || '').replace(/\s*branch\s*$/i, '')}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                          <span>👥 {branch.hrCount} HRs</span>
                                          <span>•</span>
                                          <span style={{ color: '#16a34a', fontWeight: 600 }}>🏆 {branch.totalClosed} Closed</span>
                                        </div>
                                      </div>
                                    </div>
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                      <span style={{
                                        fontSize: '1.15rem',
                                        fontWeight: 800,
                                        color: isScored ? '#7c3aed' : '#94a3b8',
                                        background: isScored ? '#f3e8ff' : '#f1f5f9',
                                        padding: '4px 10px',
                                        borderRadius: '8px'
                                      }}>
                                        {branch.totalSourced}
                                      </span>
                                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px', fontWeight: 600 }}>Applications</div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* 2. Top Applications Received Card */}
                        <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
                          <div style={{ marginBottom: '1.25rem' }}>
                            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              🚀 Top Applications Received <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>({topSourcers.length} Executive HRs)</span>
                            </h3>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>Ranked by total applications sourced across all branches</p>
                          </div>
                          {topSourcers.length === 0 ? (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>No HRs found yet.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '420px', overflowY: 'auto', paddingRight: '6px' }}>
                              {topSourcers.map((hr, idx) => {
                                const isScored = Number(hr.totalSourced || 0) > 0;
                                return (
                                  <div
                                    key={hr.id || idx}
                                    onClick={() => {
                                      setBranchFilter('all');
                                      setTlFilter('all');
                                      setHrFilter(hr.referralCode || 'all');
                                      setStatusFilter('all');
                                      setDateFilter('all');
                                      setAppSearch('');
                                      setActiveTab('applied');
                                    }}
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
                                    title={`Click to view all ${hr.totalSourced || 0} candidates of ${hr.name}`}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                      <div style={{ position: 'relative', flexShrink: 0 }}>
                                        <div style={{
                                          width: '46px',
                                          height: '46px',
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
                                          fontSize: '1.1rem'
                                        }}>
                                          {hr.profilePhoto ? (
                                            <img src={hr.profilePhoto} alt={hr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                          ) : (
                                            (hr.name || 'H').substring(0, 2).toUpperCase()
                                          )}
                                        </div>
                                        {isScored && idx < 3 && (
                                          <span style={{
                                            position: 'absolute',
                                            bottom: '-4px',
                                            right: '-4px',
                                            width: '20px',
                                            height: '20px',
                                            borderRadius: '50%',
                                            background: idx === 0 ? '#eab308' : idx === 1 ? '#94a3b8' : '#f97316',
                                            color: '#fff',
                                            fontSize: '0.68rem',
                                            fontWeight: '800',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            border: '2px solid #fff',
                                            boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                          }}>
                                            {idx + 1}
                                          </span>
                                        )}
                                      </div>
                                      <div>
                                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                          <span>{hr.name}</span>
                                          {isScored && idx === 0 && <span title="Top Sourced">👑</span>}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                          <span style={{ background: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 600, color: '#475569' }}>
                                            {hr.referralCode}
                                          </span>
                                          {hr.branchName && (
                                            <span style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 600 }}>
                                              📍 {hr.branchName}
                                            </span>
                                          )}
                                          {Number(hr.agentClosed || 0) > 0 && (
                                            <span style={{ background: '#faf5ff', color: '#7c3aed', border: '1px solid #ddd6fe', padding: '1px 7px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700 }}>
                                              🤝 Direct: {hr.directClosed || 0} • Agent: {hr.agentClosed} • Total: {hr.totalClosed}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                      <span style={{
                                        fontSize: '1.05rem',
                                        fontWeight: 800,
                                        color: isScored ? '#0284c7' : '#94a3b8',
                                        background: isScored ? '#e0f2fe' : '#f1f5f9',
                                        padding: '4px 10px',
                                        borderRadius: '8px'
                                      }}>
                                        {hr.totalSourced}
                                      </span>
                                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px', fontWeight: 600 }}>Applied</div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Top Selected Card (Selected Only) */}
                        <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
                          <div style={{ marginBottom: '1.25rem' }}>
                            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              🏆 Top Selected <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>({topSelected.length} Executive HRs - Selected Only)</span>
                            </h3>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>Ranked by Selected candidates only across all branches</p>
                          </div>
                          {topSelected.length === 0 ? (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>No HRs found yet.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '420px', overflowY: 'auto', paddingRight: '6px' }}>
                              {topSelected.map((hr, idx) => {
                                const isScored = Number(hr.totalSelected || 0) > 0;
                                return (
                                  <div
                                    key={`sel-${hr.id || idx}`}
                                    onClick={() => {
                                      setBranchFilter('all');
                                      setTlFilter('all');
                                      setHrFilter(hr.referralCode || 'all');
                                      setStatusFilter('selected');
                                      setDateFilter('all');
                                      setAppSearch('');
                                      setActiveTab('applied');
                                    }}
                                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #f1f5f9', cursor: 'pointer' }}
                                    title={`Click to view Selected candidates of ${hr.name}`}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                      <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: isScored ? '#dbeafe' : '#f1f5f9', color: isScored ? '#1d4ed8' : '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, overflow: 'hidden' }}>
                                        {hr.profilePhoto ? <img src={hr.profilePhoto} alt={hr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (hr.name || 'H').substring(0, 2).toUpperCase()}
                                      </div>
                                      <div>
                                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.92rem' }}>{hr.name}</div>
                                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>{hr.referralCode}</div>
                                      </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                      <span style={{ fontSize: '1.05rem', fontWeight: 800, color: isScored ? '#2563eb' : '#94a3b8', background: isScored ? '#dbeafe' : '#f1f5f9', padding: '4px 10px', borderRadius: '8px' }}>
                                        {hr.totalSelected || 0}
                                      </span>
                                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px', fontWeight: 600 }}>Selected</div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Top Closers Card (Joined & Closed Only) */}
                        <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
                          <div style={{ marginBottom: '1.25rem' }}>
                            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              🤝 Top Closers <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>({topClosers.length} Executive HRs - Joined & Closed)</span>
                            </h3>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', marginBottom: 0 }}>Ranked by Joined / Closed candidates across all branches</p>
                          </div>
                          {topClosers.length === 0 ? (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>No HRs found yet.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '420px', overflowY: 'auto', paddingRight: '6px' }}>
                              {topClosers.map((hr, idx) => {
                                const isScored = Number(hr.totalClosed || 0) > 0;
                                return (
                                  <div
                                    key={hr.id || idx}
                                    onClick={() => {
                                      setBranchFilter('all');
                                      setTlFilter('all');
                                      setHrFilter(hr.referralCode || 'all');
                                      setStatusFilter('selected');
                                      setDateFilter('all');
                                      setAppSearch('');
                                      setActiveTab('applied');
                                    }}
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
                                      e.currentTarget.style.background = '#f0fdf4';
                                      e.currentTarget.style.borderColor = '#bbf7d0';
                                      e.currentTarget.style.transform = 'translateY(-2px)';
                                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(22, 163, 74, 0.08)';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.background = '#f8fafc';
                                      e.currentTarget.style.borderColor = '#f1f5f9';
                                      e.currentTarget.style.transform = 'translateY(0)';
                                      e.currentTarget.style.boxShadow = 'none';
                                    }}
                                    title={`Click to view closed candidates of ${hr.name}`}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                      <div style={{ position: 'relative', flexShrink: 0 }}>
                                        <div style={{
                                          width: '46px',
                                          height: '46px',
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
                                          fontSize: '1.1rem'
                                        }}>
                                          {hr.profilePhoto ? (
                                            <img src={hr.profilePhoto} alt={hr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                          ) : (
                                            (hr.name || 'H').substring(0, 2).toUpperCase()
                                          )}
                                        </div>
                                        {isScored && idx < 3 && (
                                          <span style={{
                                            position: 'absolute',
                                            bottom: '-4px',
                                            right: '-4px',
                                            width: '20px',
                                            height: '20px',
                                            borderRadius: '50%',
                                            background: idx === 0 ? '#eab308' : idx === 1 ? '#94a3b8' : '#f97316',
                                            color: '#fff',
                                            fontSize: '0.68rem',
                                            fontWeight: '800',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            border: '2px solid #fff',
                                            boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                          }}>
                                            {idx + 1}
                                          </span>
                                        )}
                                      </div>
                                      <div>
                                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                          <span>{hr.name}</span>
                                          {isScored && idx === 0 && <span title="Top Closer">🏆</span>}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                          <span style={{ background: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 600, color: '#475569' }}>
                                            {hr.referralCode}
                                          </span>
                                          {hr.branchName && (
                                            <span style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 600 }}>
                                              📍 {hr.branchName}
                                            </span>
                                          )}
                                          {Number(hr.agentClosed || 0) > 0 && (
                                            <span style={{ background: '#faf5ff', color: '#7c3aed', border: '1px solid #ddd6fe', padding: '1px 7px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700 }}>
                                              🤝 Direct: {hr.directClosed || 0} • Agent: {hr.agentClosed} • Total: {hr.totalClosed}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                      <span style={{
                                        fontSize: '1.05rem',
                                        fontWeight: 800,
                                        color: isScored ? '#16a34a' : '#94a3b8',
                                        background: isScored ? '#dcfce7' : '#f1f5f9',
                                        padding: '4px 10px',
                                        borderRadius: '8px'
                                      }}>
                                        {hr.totalClosed}
                                      </span>
                                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px', fontWeight: 600 }}>Closed</div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 2: APPLIED (MASTER APPLICATIONS PIPELINE)             */}
            {/* ======================================================== */}
            {activeTab === 'applied' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Candidate Applications Pipeline ({filteredApps.length})
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      All candidates referred across all company branches.
                    </p>
                  </div>

                  {/* Quick Date Filters */}
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {[
                      { key: 'all', label: 'All' },
                      { key: 'today', label: 'Today' },
                      { key: 'yesterday', label: 'Yesterday 🟡' },
                      { key: 'last7', label: 'Last 7D' },
                    ].map((d) => (
                      <button
                        key={d.key}
                        onClick={() => setDateFilter(d.key)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid',
                          borderColor: dateFilter === d.key ? '#2563eb' : '#cbd5e1',
                          background: dateFilter === d.key ? '#2563eb' : '#ffffff',
                          color: dateFilter === d.key ? '#ffffff' : '#475569',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Filter Controls Bar (Desktop: table controls, Mobile: matches Admin mobile filters) */}
                <div className="applications-desktop-controls" style={{ background: '#ffffff', padding: '1rem', borderRadius: '14px', border: '1px solid #e2e8f0', marginBottom: '14px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                  <div style={{ flex: '1 1 200px', minWidth: '180px' }}>
                    <div style={{ position: 'relative' }}>
                      <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: '#94a3b8' }} />
                      <input
                        type="text"
                        placeholder="Search candidate name, role, email, phone..."
                        value={appSearch}
                        onChange={(e) => setAppSearch(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 10px 8px 34px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.85rem',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  {/* Branch Filter */}
                  <select
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#fff', fontWeight: 600 }}
                  >
                    <option value="all">🏢 All Branches ({branches.length})</option>
                    {branches.map((b) => (
                      <option key={b.branchId} value={b.branchName}>{b.branchName}</option>
                    ))}
                  </select>

                  {/* TL Filter */}
                  <select
                    value={tlFilter}
                    onChange={(e) => setTlFilter(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#fff', fontWeight: 600 }}
                  >
                    <option value="all">👔 All Team Leaders ({teamLeaders.length})</option>
                    {teamLeaders.map((t) => (
                      <option key={t.id} value={t.id}>{t.name} ({t.branchName})</option>
                    ))}
                  </select>

                  {/* Status Filter */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#fff', fontWeight: 600 }}
                  >
                    <option value="all">All Statuses ({applications.length})</option>
                    <option value="processing">Processing ({processingCount})</option>
                    <option value="document submission">Document Submission ({docSubmissionCount})</option>
                    <option value="in_screening">In Screening / Under Review</option>
                    <option value="applied">Applied</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview">Interview Scheduled</option>
                    <option value="l1 selected">L1 Selected</option>
                    <option value="l2 selected">L2 Selected</option>
                    <option value="selected">Selected ({selectedCount})</option>
                    <option value="closed">🤝 Closed ({closedCount})</option>
                    <option value="offer released">Offer Released</option>
                    <option value="joined">Joined</option>
                    <option value="hold">Hold</option>
                    <option value="rejected">Rejected ({rejectedCount})</option>
                  </select>
                </div>

                {/* Mobile Filter Controls Bar (Visible on Mobile <= 768px matching Admin) */}
                <div className="applications-mobile-controls" style={{ background: '#ffffff', padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {/* Swipeable Date Pills */}
                  <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', whiteSpace: 'nowrap', paddingBottom: '2px', WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}>
                    {[
                      { key: 'all', label: `All (${applications.length})` },
                      { key: 'today', label: 'Today' },
                      { key: 'yesterday', label: 'Yesterday 🟡' },
                      { key: 'last7', label: 'Last 7D' },
                    ].map((d) => (
                      <button
                        key={d.key}
                        onClick={() => setDateFilter(d.key)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '16px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: 'none',
                          flexShrink: 0,
                          background: dateFilter === d.key ? '#2563eb' : '#f1f5f9',
                          color: dateFilter === d.key ? '#fff' : '#475569',
                        }}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>

                  {/* Compact Search Bar */}
                  <div>
                    <input
                      type="text"
                      placeholder="🔍 Search name, phone, email, role..."
                      value={appSearch}
                      onChange={(e) => setAppSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.85rem',
                        outline: 'none',
                        background: '#ffffff',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Compact Dropdown Row: Branch + Status */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <select
                      value={branchFilter}
                      onChange={(e) => setBranchFilter(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '7px 8px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        outline: 'none',
                        background: '#ffffff',
                        color: '#334155',
                      }}
                    >
                      <option value="all">🏢 Branch: All ({branches.length})</option>
                      {branches.map((b) => (
                        <option key={b.branchId} value={b.branchName}>{b.branchName}</option>
                      ))}
                    </select>

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '7px 8px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        outline: 'none',
                        background: '#ffffff',
                        color: '#334155',
                      }}
                    >
                      <option value="all">Status: All</option>
                      <option value="processing">Processing</option>
                      <option value="document submission">Doc Submission</option>
                      <option value="applied">Applied</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="interview">Interview</option>
                      <option value="selected">Selected</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                {/* Applications Desktop Table */}
                {filteredApps.length === 0 ? (
                  <div style={{ background: '#ffffff', borderRadius: '14px', padding: '3rem', textAlign: 'center', border: '1px solid #e2e8f0', color: '#64748b' }}>
                    <FileText size={36} style={{ margin: '0 auto 10px auto', color: '#cbd5e1' }} />
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>No applications found</div>
                    <div style={{ fontSize: '0.85rem', marginTop: '4px' }}>Try adjusting your search query or filters.</div>
                  </div>
                ) : (
                  <>
                    <div className="applications-desktop-table" style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                      <table style={{ width: '100%', minWidth: '720px', borderCollapse: 'collapse', fontSize: '0.88rem', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                            <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Candidate</th>
                            <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Branch & Squad</th>
                            <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Company / Role</th>
                            <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Status</th>
                            <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Applied Date</th>
                            <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569', textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredApps.map((app) => {
                            const badge = getStatusBadge(app.status);
                            const bankColor = getBankColor(app.companyName);

                            return (
                              <tr key={app.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '12px 16px' }}>
                                  <div style={{ fontWeight: 800, color: '#0f172a' }}>{app.candidateName}</div>
                                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                    {app.candidateEmail} {app.candidateMobile ? `• ${app.candidateMobile}` : ''}
                                  </div>
                                </td>

                                <td style={{ padding: '12px 16px' }}>
                                  <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 800 }}>
                                    🏢 {app.branchName || 'General'}
                                  </span>
                                  {app.partnerName && (
                                    <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '4px', fontWeight: 700 }}>
                                      🤝 Partner: <span style={{ color: '#065f46' }}>{app.partnerName}</span> <span style={{ fontSize: '0.7rem', color: '#059669' }}>({app.referredBy})</span>
                                    </div>
                                  )}
                                  <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: app.partnerName ? '2px' : '4px' }}>
                                    HR: <strong>{app.referringHrName}</strong> {app.referringTlName ? `(TL: ${app.referringTlName})` : ''}
                                  </div>
                                </td>

                                <td style={{ padding: '12px 16px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: bankColor }} />
                                    <strong style={{ color: '#0f172a' }}>{app.companyName}</strong>
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{app.jobTitle}</div>
                                </td>

                                <td style={{ padding: '12px 16px' }}>
                                  <span style={{ background: badge.bg, color: badge.text, padding: '3px 10px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 800 }}>
                                    {badge.label}
                                  </span>
                                </td>

                                <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8rem' }}>
                                  {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : 'N/A'}
                                </td>

                                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                  <button
                                    onClick={() => {
                                      setStatusModalApp(app);
                                      setNewStatus(app.status || 'Shortlisted');
                                    }}
                                    style={{
                                      padding: '6px 12px',
                                      borderRadius: '6px',
                                      border: '1px solid #bfdbfe',
                                      background: '#eff6ff',
                                      color: '#1d4ed8',
                                      fontWeight: 700,
                                      fontSize: '0.78rem',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Update Status
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Applications Mobile Cards Grid (Admin-grade Rich Gradient Cards with Bank Themes) */}
                    <div className="applications-mobile-cards">
                      {filteredApps.map((app) => {
                        const paymentAmt = getAppPaymentAmount(app);
                        const gradientBg = getBankBrandGradient(app.companyName || app.jobTitle);
                        const shadowClr = getBankShadowColor(app.companyName || app.jobTitle);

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
                                </div>
                              </div>
                              <div style={{ flexShrink: 0 }}>
                                {(() => {
                                  const b = getStatusBadge(app.status);
                                  return (
                                    <span style={{ background: b.bg, color: b.text, padding: '3px 10px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 800 }}>
                                      {b.label}
                                    </span>
                                  );
                                })()}
                              </div>
                            </div>

                            {/* Meta sub-line: App ID & Date */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.85)', borderBottom: '1px solid rgba(255, 255, 255, 0.2)', paddingBottom: '8px', position: 'relative', zIndex: 1 }}>
                              <span style={{ fontWeight: 800, color: '#ffffff' }}>#{app.applicationNumber || app.id}</span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#ffffff', fontWeight: 600 }}>
                                <span>{app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}</span>
                                {app.appliedAt && (
                                  <span style={{ color: 'rgba(255, 255, 255, 0.9)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                                    • <Clock size={11} color="#ffffff" /> {new Date(app.appliedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                  </span>
                                )}
                              </span>
                            </div>

                            {/* Hierarchy Tags: Branch + Referring HR + TL */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', position: 'relative', zIndex: 1 }}>
                              <span style={{
                                background: 'rgba(255, 255, 255, 0.25)',
                                color: '#ffffff',
                                border: '1px solid rgba(255, 255, 255, 0.35)',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontWeight: 800,
                                fontSize: '0.75rem'
                              }}>
                                🏢 {app.branchName || 'General'}
                              </span>
                              <span style={{
                                background: 'rgba(255, 255, 255, 0.18)',
                                color: '#ffffff',
                                border: '1px solid rgba(255, 255, 255, 0.25)',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontWeight: 700,
                                fontSize: '0.75rem'
                              }}>
                                👤 HR: {app.referringHrName || 'Direct'}
                              </span>
                              {app.partnerName && (
                                <span style={{
                                  background: 'rgba(16, 185, 129, 0.28)',
                                  color: '#a7f3d0',
                                  border: '1px solid rgba(16, 185, 129, 0.45)',
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontWeight: 700,
                                  fontSize: '0.75rem'
                                }}>
                                  🤝 Partner: {app.partnerName} ({app.referredBy})
                                </span>
                              )}
                              {app.referringTlName && (
                                <span style={{
                                  background: 'rgba(255, 255, 255, 0.18)',
                                  color: '#ffffff',
                                  border: '1px solid rgba(255, 255, 255, 0.25)',
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontWeight: 700,
                                  fontSize: '0.75rem'
                                }}>
                                  👥 TL: {app.referringTlName}
                                </span>
                              )}
                            </div>

                            {/* Contact & Bio Info */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '0.78rem', position: 'relative', zIndex: 1 }}>
                              {app.candidateMobile && (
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
                              )}
                              {app.candidateEmail && (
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
                              )}
                              <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                                💼 {app.candidateExperience || 'Fresher'}
                              </span>
                              <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                                🏙️ {app.candidateLocation || 'N/A'}
                              </span>
                              {app.candidateDOB && (
                                <span style={{ color: '#ffffff', background: 'rgba(255, 255, 255, 0.16)', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '4px 9px', borderRadius: '8px', fontWeight: 600 }}>
                                  🎂 {app.candidateDOB}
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

                            {/* Fee & Action Bar */}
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
                                <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>Application Fee: </span>
                                <span style={{ fontWeight: 800, color: '#fef08a' }}>
                                  ₹{paymentAmt}
                                </span>
                              </div>
                              <button
                                style={{
                                  padding: '6px 14px',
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
                                  setNewStatus(app.status || 'Shortlisted');
                                }}
                              >
                                Update Status
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 3: INTERVIEWS                                        */}
            {/* ======================================================== */}
            {activeTab === 'interviews' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Scheduled Interviews ({displayedInterviews.length})
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      Live candidate interview rounds scheduled across all company branches.
                    </p>
                  </div>

                  {/* Filter Pills matching AdminDashboard */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'active', label: `Active Scheduled (${activeInterviews.length})` },
                      { id: 'all', label: `All History (${allInterviews.length})` },
                      { id: 'document', label: 'Document Stage' },
                      { id: 'selected', label: 'Selected' },
                      { id: 'rejected', label: 'Rejected' }
                    ].map(f => (
                      <button
                        key={f.id}
                        onClick={() => setInterviewFilter(f.id)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '20px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          border: interviewFilter === f.id ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                          background: interviewFilter === f.id ? '#f5f3ff' : '#ffffff',
                          color: interviewFilter === f.id ? '#6d28d9' : '#475569',
                          cursor: 'pointer'
                        }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {displayedInterviews.length === 0 ? (
                  <div style={{ background: '#ffffff', borderRadius: '14px', padding: '3rem', textAlign: 'center', border: '1px solid #e2e8f0', color: '#64748b' }}>
                    <CalendarDays size={36} style={{ margin: '0 auto 10px auto', color: '#cbd5e1' }} />
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>No interviews in "{interviewFilter}" stage</div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
                    {displayedInterviews.map((iv, idx) => (
                      <div key={iv.id || iv._id || idx} style={{ background: '#ffffff', borderRadius: '14px', padding: '1.25rem', border: '1.5px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>{iv.candidateName || 'Candidate'}</div>
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                              {iv.candidateEmail || ''} {iv.candidatePhone ? `• ${iv.candidatePhone}` : ''}
                            </div>
                          </div>
                          <span style={{ background: '#ede9fe', color: '#6d28d9', padding: '3px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 800 }}>
                            {iv.status || 'Scheduled'}
                          </span>
                        </div>

                        <div style={{ marginTop: '10px', fontSize: '0.84rem', fontWeight: 700, color: '#1e293b' }}>
                          💼 {iv.jobTitle || 'Role'} <span style={{ color: '#64748b', fontWeight: 600 }}>({iv.companyName || 'Company'})</span>
                        </div>

                        <div style={{ marginTop: '10px', background: '#f5f3ff', borderLeft: '3px solid #7c3aed', padding: '10px', borderRadius: '6px' }}>
                          <div style={{ fontWeight: 800, color: '#6d28d9', fontSize: '0.85rem' }}>
                            🗓 {iv.interviewDate || 'Date Pending'} {iv.interviewTime ? `at ${iv.interviewTime}` : ''}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#5b21b6', marginTop: '2px' }}>
                            Mode: {iv.mode || 'In-person / Virtual'} {iv.location ? `• ${iv.location}` : ''}
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', paddingTop: '8px', borderTop: '1px solid #f1f5f9', fontSize: '0.78rem' }}>
                          <span style={{ color: '#1d4ed8', fontWeight: 700 }}>🏢 {iv.branchName || 'General'}</span>
                          <span style={{ color: '#64748b' }}>HR: <strong>{iv.hrName || 'Direct / Organic'}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB: JOB OPENINGS (17 Total / 13 Active)                 */}
            {/* ======================================================== */}
            {activeTab === 'jobs' && (
              <div>
                <div style={{ marginBottom: '14px' }}>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Job Openings ({jobsList.length} Total • {activeJobsCount} Active)
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                    All job openings across partner companies and banks. Click any job to filter candidates applied to that role.
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
                  {jobsList.map((j, idx) => {
                    const isActive = j.isActive !== false && (j.status || 'Active') !== 'Closed';
                    const companyTitle = j.companyName || (j.company && j.company.name) || 'Partner Company';
                    const jobAppsCount = applications.filter(a => a.jobId === (j.id || j._id) || a.jobTitle === j.title).length;
                    return (
                      <div
                        key={j.id || j._id || idx}
                        onClick={() => {
                          setAppSearch(j.title || '');
                          setStatusFilter('all');
                          setActiveTab('applied');
                        }}
                        style={{
                          background: '#ffffff',
                          borderRadius: '14px',
                          padding: '1.25rem',
                          border: '1.5px solid #e2e8f0',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '1.02rem', color: '#0f172a' }}>{j.title}</div>
                            <div style={{ fontSize: '0.82rem', color: '#2563eb', fontWeight: 700, marginTop: '2px' }}>{companyTitle}</div>
                          </div>
                          <span style={{
                            background: isActive ? '#dcfce7' : '#f1f5f9',
                            color: isActive ? '#15803d' : '#64748b',
                            padding: '3px 10px',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 800
                          }}>
                            {isActive ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '10px' }}>
                          📍 {j.location || 'Pan India'} {j.salary ? `• 💰 ${j.salary}` : ''}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', paddingTop: '8px', borderTop: '1px solid #f1f5f9', fontSize: '0.78rem' }}>
                          <span style={{ color: '#475569', fontWeight: 700 }}>{jobAppsCount} Applications</span>
                          <span style={{ color: '#2563eb', fontWeight: 700 }}>View Candidates →</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 4: EXECUTIVE HRS                                     */}
            {/* ======================================================== */}
            {activeTab === 'hrs' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Executive HRs Master List ({filteredHrs.length})
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      All HR executives working under Team Leaders across all branches.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                      type="text"
                      placeholder="Search HR by name, email, code..."
                      value={hrSearch}
                      onChange={(e) => setHrSearch(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', width: '240px' }}
                    />
                    <select
                      value={hrBranchFilter}
                      onChange={(e) => setHrBranchFilter(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#fff', fontWeight: 600 }}
                    >
                      <option value="all">All Branches</option>
                      {branches.map((b) => (
                        <option key={b.branchId} value={b.branchName}>{b.branchName}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table style={{ width: '100%', minWidth: '680px', borderCollapse: 'collapse', fontSize: '0.88rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Executive HR</th>
                        <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Referral Code</th>
                        <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Branch</th>
                        <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569' }}>Reporting Team Leader</th>
                        <th style={{ padding: '12px 16px', fontWeight: 800, color: '#475569', textAlign: 'right' }}>Candidates Sourced</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHrs.map((h) => (
                        <tr key={h.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ fontWeight: 800, color: '#0f172a' }}>{h.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                              {h.email} {h.mobile ? `• ${h.mobile}` : ''}
                            </div>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{ background: '#f1f5f9', color: '#0f172a', padding: '3px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '0.8rem' }}>
                              {h.referralCode}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                              🏢 {h.branchName}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', color: '#475569' }}>
                            {h.teamLeaderName}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <strong style={{ fontSize: '1rem', color: '#0f172a' }}>{h.candidatesApplied}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 5: BRANCHES & TEAMS                                  */}
            {/* ======================================================== */}
            {activeTab === 'branches_teams' && (
              <div>
                <div style={{ marginBottom: '14px' }}>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Branches & Teams Hierarchy ({branches.length})
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                    Full operational branches tree with Managers, Team Leaders, and assigned HRs.
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {branches.map((b) => {
                    const branchTls = teamLeaders.filter(
                      (t) => t.branchManagerId === b.branchId || t.branchName.toLowerCase() === b.branchName.toLowerCase()
                    );
                    const branchHrs = hrs.filter(
                      (h) => h.branchManagerId === b.branchId || h.branchName.toLowerCase() === b.branchName.toLowerCase()
                    );

                    return (
                      <div key={b.branchId} style={{ background: '#ffffff', borderRadius: '16px', padding: '1.5rem', border: '1.5px solid #e2e8f0' }}>
                        {/* Branch Head */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
                          <div>
                            <span style={{ background: '#2563eb', color: '#fff', fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '6px' }}>
                              BRANCH OFFICE
                            </span>
                            <h3 style={{ fontSize: '1.3rem', fontWeight: 900, color: '#0f172a', margin: '6px 0 2px 0' }}>
                              {b.branchName}
                            </h3>
                            <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                              Branch Manager: <strong style={{ color: '#0f172a' }}>{b.managerName}</strong> (📧 {b.managerEmail} {b.managerMobile ? `• 📱 ${b.managerMobile}` : ''})
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '8px' }}>
                            <span style={{ background: '#f1f5f9', padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                              {branchTls.length} Team Leaders
                            </span>
                            <span style={{ background: '#eff6ff', padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700, color: '#1d4ed8' }}>
                              {branchHrs.length} Executive HRs
                            </span>
                            <span style={{ background: '#ecfdf5', padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 800, color: '#15803d' }}>
                              {b.totalApplications} Applications
                            </span>
                          </div>
                        </div>

                        {/* TLs under this branch */}
                        <div style={{ marginTop: '1rem' }}>
                          <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '10px' }}>
                            Team Leaders in {b.branchName} ({branchTls.length})
                          </h4>

                          {branchTls.length === 0 ? (
                            <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>No Team Leaders registered in this branch yet.</div>
                          ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
                              {branchTls.map((tl) => {
                                const tlHrs = branchHrs.filter((h) => h.teamLeaderId === tl.id);
                                return (
                                  <div key={tl.id} style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                                    <div style={{ fontWeight: 800, color: '#0f172a' }}>👔 {tl.name}</div>
                                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{tl.email}</div>
                                    <div style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 700, marginTop: '6px' }}>
                                      {tlHrs.length} Assigned HRs: {tlHrs.map((h) => h.name).slice(0, 3).join(', ')}{tlHrs.length > 3 ? '...' : ''}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 6: OFFERS & TARGETS 🔥                              */}
            {/* ======================================================== */}
            {activeTab === 'offers_targets' && (
              <div>
                <OffersAndTargetsView API_URL={API_URL} currentUser={currentUser} />
              </div>
            )}

            {activeTab === 'wfh' && (
              <div>
                <WfhHrManager API_URL={API_URL} currentUser={currentUser} />
              </div>
            )}

            {activeTab === 'assets' && (
              <div>
                <AssetsManager
                  API_URL={API_URL}
                  currentUser={currentUser}
                  userRole="hr_manager"
                />
              </div>
            )}

            {(activeTab === 'hr_attendance' || activeTab === 'hr_salary') && (
              <div>
                <HrAttendanceSalaryManager
                  API_URL={API_URL}
                  currentUser={currentUser}
                  userRole="hr_manager"
                  defaultSection={activeTab === 'hr_salary' ? 'salary' : 'attendance'}
                />
              </div>
            )}

            {activeTab === 'office_expenses' && (
              <div>
                <OfficeExpensesManager
                  API_URL={API_URL}
                  currentUser={currentUser}
                  userRole="admin"
                />
              </div>
            )}

            {activeTab === 'it_team_reports' && (
              <div>
                <ItTeamAdminManager
                  API_URL={API_URL}
                  currentUser={currentUser}
                  userRole="admin"
                />
              </div>
            )}

            {activeTab === 'hr_daily_reports' && (
              <div>
                <HrDailyReportManager
                  API_URL={API_URL}
                  currentUser={currentUser}
                  userRole="hr_manager"
                  hrs={hrs}
                />
              </div>
            )}
          </>
        )}
      </main>

      {/* Status Update Modal */}
      {statusModalApp && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', padding: '1.5rem', width: '90%', maxWidth: '420px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 6px 0', color: '#0f172a' }}>
              Update Application Status
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0 0 14px 0' }}>
              Candidate: <strong>{statusModalApp.candidateName}</strong> ({statusModalApp.companyName})
            </p>

            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>Select New Status:</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', marginBottom: '16px' }}
            >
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
              <option value="Closed">🔒 Closed</option>
              <option value="Joined Manipal">🎓 Joined Manipal</option>
              <option value="Rejected">Rejected</option>
            </select>

            {newStatus === 'Rejected' && (
              <div style={{ background: '#fef2f2', padding: '12px', borderRadius: '10px', border: '1.5px solid #fca5a5', marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#b91c1c', marginBottom: '6px' }}>
                  ❌ Rejection Reason * (Required)
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '8px' }}>
                  {['Not Interested', 'Not Eligible / Age Limit', 'Did Not Attend Interview', 'Location Issue', 'Communication Issue'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRejectionReason(r)}
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '999px',
                        border: rejectionReason === r ? '1px solid #dc2626' : '1px solid #fecaca',
                        background: rejectionReason === r ? '#dc2626' : '#ffffff',
                        color: rejectionReason === r ? '#ffffff' : '#991b1b',
                        cursor: 'pointer'
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  placeholder="Enter exact rejection reason..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #fca5a5', fontSize: '0.85rem', resize: 'vertical' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setStatusModalApp(null)}
                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f1f5f9', fontWeight: 700, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateStatus}
                disabled={savingStatus}
                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                {savingStatus ? 'Saving...' : 'Save Status'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BRANCH IT PROJECTS & TEAM DETAILS */}
      {branchProjectsModalVisible && selectedBranchForProjects && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
          onClick={() => setBranchProjectsModalVisible(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              border: '1px solid #cbd5e1',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1.25rem 1.5rem',
                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                color: '#fff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Branch IT Operations
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '2px 0 0 0', color: '#ffffff' }}>
                  💻 {selectedBranchForProjects.branchName ? selectedBranchForProjects.branchName.toUpperCase() : 'BRANCH'} IT PROJECTS
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>
                  Manager: <strong style={{ color: '#e2e8f0' }}>{selectedBranchForProjects.managerName || 'Assigned Manager'}</strong>
                </div>
              </div>
              <button
                onClick={() => setBranchProjectsModalVisible(false)}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '34px',
                  height: '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  cursor: 'pointer'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Subtabs Switcher */}
            <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', padding: '8px 16px', gap: '8px' }}>
              <button
                onClick={() => setBranchProjectsTab('projects')}
                style={{
                  flex: 1,
                  padding: '9px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: branchProjectsTab === 'projects' ? '#2563eb' : 'transparent',
                  color: branchProjectsTab === 'projects' ? '#fff' : '#475569',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                📁 Projects ({(selectedBranchForProjects.groupedProjects || []).length})
              </button>
              <button
                onClick={() => setBranchProjectsTab('employees')}
                style={{
                  flex: 1,
                  padding: '9px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: branchProjectsTab === 'employees' ? '#2563eb' : 'transparent',
                  color: branchProjectsTab === 'employees' ? '#fff' : '#475569',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                👥 IT Employees ({(selectedBranchForProjects.groupedEmployees || []).length})
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {branchProjectsTab === 'projects' ? (
                /* Projects List */
                (selectedBranchForProjects.groupedProjects || []).length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
                    <Code size={36} style={{ opacity: 0.3, margin: '0 auto 10px auto' }} />
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>No IT Projects Found</div>
                    <div style={{ fontSize: '0.82rem', marginTop: '4px' }}>No projects registered under this branch yet.</div>
                  </div>
                ) : (
                  (selectedBranchForProjects.groupedProjects || []).map((proj) => {
                    const isExpanded = expandedProjName === proj.name;
                    const isCompleted = proj.status === 'Completed';

                    return (
                      <div
                        key={proj.name}
                        style={{
                          background: '#fff',
                          border: '1.5px solid #e2e8f0',
                          borderRadius: '12px',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          onClick={() => setExpandedProjName(isExpanded ? null : proj.name)}
                          style={{
                            padding: '12px 14px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            cursor: 'pointer',
                            background: isExpanded ? '#f8fafc' : '#fff',
                            borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none'
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.98rem', color: '#0f172a' }}>
                                📁 {proj.name}
                              </span>
                              <span
                                style={{
                                  background: isCompleted ? '#dcfce7' : '#eff6ff',
                                  color: isCompleted ? '#15803d' : '#1d4ed8',
                                  border: `1px solid ${isCompleted ? '#86efac' : '#bfdbfe'}`,
                                  padding: '2px 8px',
                                  borderRadius: '12px',
                                  fontWeight: 800,
                                  fontSize: '0.72rem'
                                }}
                              >
                                {isCompleted ? '✓ Completed' : '⏳ In Progress'}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px' }}>
                              👥 <strong>{proj.members.length}</strong> Member{proj.members.length > 1 ? 's' : ''}
                              {proj.deadline && ` • 📅 Target: ${proj.deadline}`}
                            </div>
                          </div>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#2563eb' }}>
                            {isExpanded ? 'Hide ▲' : 'View Members ▼'}
                          </span>
                        </div>

                        {isExpanded && (
                          <div style={{ padding: '12px 14px', background: '#fafafa' }}>
                            {proj.description && (
                              <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: '10px', fontStyle: 'italic' }}>
                                📝 {proj.description}
                              </div>
                            )}
                            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                              Assigned Team Members:
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {proj.members.map((m, mIdx) => (
                                <div
                                  key={m.id || mIdx}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '8px 10px',
                                    background: '#fff',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '8px'
                                  }}
                                >
                                  <div>
                                    <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>{m.memberName}</div>
                                    <div style={{ fontSize: '0.74rem', color: '#0284c7', fontWeight: 700 }}>{m.memberRole || 'Developer'}</div>
                                  </div>
                                  <span
                                    style={{
                                      fontSize: '0.72rem',
                                      fontWeight: 800,
                                      padding: '2px 8px',
                                      borderRadius: '10px',
                                      background: m.status === 'Completed' ? '#dcfce7' : '#eff6ff',
                                      color: m.status === 'Completed' ? '#15803d' : '#1d4ed8'
                                    }}
                                  >
                                    {m.status || 'In Progress'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )
              ) : (
                /* Employees List */
                (selectedBranchForProjects.groupedEmployees || []).length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
                    <Users size={36} style={{ opacity: 0.3, margin: '0 auto 10px auto' }} />
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>No IT Employees Found</div>
                    <div style={{ fontSize: '0.82rem', marginTop: '4px' }}>No members registered under this branch yet.</div>
                  </div>
                ) : (
                  (selectedBranchForProjects.groupedEmployees || []).map((emp) => {
                    const isExpanded = expandedMemberName === emp.name;

                    return (
                      <div
                        key={emp.name}
                        style={{
                          background: '#fff',
                          border: '1.5px solid #e2e8f0',
                          borderRadius: '12px',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          onClick={() => setExpandedMemberName(isExpanded ? null : emp.name)}
                          style={{
                            padding: '12px 14px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            cursor: 'pointer',
                            background: isExpanded ? '#f8fafc' : '#fff',
                            borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: '#0284c7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.88rem' }}>
                              {(emp.name || 'E')[0].toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>{emp.name}</div>
                              <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 700 }}>{emp.role}</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ background: '#eff6ff', color: '#1e40af', padding: '2px 8px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 800 }}>
                              💼 {emp.projects.length} Project{emp.projects.length > 1 ? 's' : ''}
                            </span>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#2563eb' }}>
                              {isExpanded ? 'Hide ▲' : 'View Projects ▼'}
                            </span>
                          </div>
                        </div>

                        {isExpanded && (
                          <div style={{ padding: '12px 14px', background: '#fafafa' }}>
                            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                              Projects Worked On:
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {emp.projects.map((ep, epIdx) => (
                                <div
                                  key={ep.id || epIdx}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '8px 10px',
                                    background: '#fff',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '8px'
                                  }}
                                >
                                  <div>
                                    <div style={{ fontWeight: 800, fontSize: '0.86rem', color: '#0f172a' }}>📁 {ep.projectName}</div>
                                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Role: {ep.memberRole || emp.role}</div>
                                  </div>
                                  <span
                                    style={{
                                      fontSize: '0.72rem',
                                      fontWeight: 800,
                                      padding: '2px 8px',
                                      borderRadius: '10px',
                                      background: ep.status === 'Completed' ? '#dcfce7' : '#eff6ff',
                                      color: ep.status === 'Completed' ? '#15803d' : '#1d4ed8'
                                    }}
                                  >
                                    {ep.status || 'In Progress'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '10px 1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setBranchProjectsModalVisible(false)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
