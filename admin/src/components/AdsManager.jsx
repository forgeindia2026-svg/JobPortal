import React, { useState, useEffect, useMemo } from 'react';
import {
  Megaphone, Plus, Calendar, Filter, Sparkles, Building2, Briefcase,
  TrendingUp, Users, FileText, CheckCircle2, AlertCircle, Edit, Trash2,
  RefreshCw, DollarSign, Target, Award, ArrowUpRight, Zap, Check, X,
  Clock, MapPin, User, ChevronRight, Share2, Layers
} from 'lucide-react';
const envApiUrl = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_API_URL : null;
const DEFAULT_API_URL = (envApiUrl && !envApiUrl.includes('3.109.202.254')) ? envApiUrl : 'https://api.jobs.forgeindiaconnect.in';

const PLATFORMS = [
  'Meta (FB/Insta)',
  'Google Ads',
  'Instagram',
  'WhatsApp Ads',
  'LinkedIn',
  'Other'
];

const PERIOD_FILTERS = [
  { id: 'today', label: 'Today', icon: '📅' },
  { id: 'yesterday', label: 'Yesterday', icon: '📅' },
  { id: 'last_7_days', label: 'Last 7 Days', icon: '⚡' },
  { id: 'this_month', label: 'This Month', icon: '🗓️' },
  { id: 'all', label: 'All Time', icon: '🌐' }
];

export default function AdsManager({
  API_URL = DEFAULT_API_URL,
  userRole = 'admin',
  currentUser = {},
  companies: propCompanies = [],
  jobs: propJobs = []
}) {
  const [fetchedCompanies, setFetchedCompanies] = useState([]);
  const [fetchedJobs, setFetchedJobs] = useState([]);
  const companies = propCompanies.length > 0 ? propCompanies : fetchedCompanies;
  const jobs = propJobs.length > 0 ? propJobs : fetchedJobs;

  useEffect(() => {
    if (propCompanies.length === 0) {
      fetch(`${API_URL}/api/companies`)
        .then(r => r.json())
        .then(data => { if (Array.isArray(data)) setFetchedCompanies(data); })
        .catch(() => {});
    }
    if (propJobs.length === 0) {
      fetch(`${API_URL}/api/jobs`)
        .then(r => r.json())
        .then(data => { if (Array.isArray(data)) setFetchedJobs(data); })
        .catch(() => {});
    }
  }, [API_URL, propCompanies.length, propJobs.length]);
  const isAdmin = userRole === 'admin';
  const isHrUser = userRole === 'hr' || ['hr', 'wfh_hr', 'agent'].includes(String(currentUser?.role || '').toLowerCase());
  const managerBranch = currentUser?.branch
    ? (/(bengaluru|bangalore)/i.test(currentUser.branch) ? 'Bengaluru' : 'Krishnagiri')
    : 'Krishnagiri';

  const [campaigns, setCampaigns] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [period, setPeriod] = useState('today');
  const [selectedBranch, setSelectedBranch] = useState(isAdmin ? 'all' : managerBranch);
  const [selectedBank, setSelectedBank] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Calendar Modal States (Matching Select Date / Range)
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [calendarTab, setCalendarTab] = useState('single'); // 'single' | 'range'
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedSingleDate, setSelectedSingleDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [rangeStartDate, setRangeStartDate] = useState(null);
  const [rangeEndDate, setRangeEndDate] = useState(null);
  const [customRangeApplied, setCustomRangeApplied] = useState(false);
  const [activeDateLabel, setActiveDateLabel] = useState('');
  const [dateCounts, setDateCounts] = useState({});

  // Modals
  const [showLogModal, setShowLogModal] = useState(false);
  const [showSuggestModal, setShowSuggestModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);

  // Log Form State
  const [formDate, setFormDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [formBranch, setFormBranch] = useState(isAdmin ? 'Krishnagiri' : managerBranch);
  const [formBankId, setFormBankId] = useState('');
  const [formBankName, setFormBankName] = useState('');
  const [formJobId, setFormJobId] = useState('');
  const [formJobTitle, setFormJobTitle] = useState('');
  const [formAccountName, setFormAccountName] = useState(currentUser.name ? `${currentUser.name} (Ad Account)` : '');
  const [formPlatform, setFormPlatform] = useState('Meta (FB/Insta)');
  const [formAdSpend, setFormAdSpend] = useState('');
  const [formTotalAmount, setFormTotalAmount] = useState('');
  const [formBalanceAmount, setFormBalanceAmount] = useState('');
  const [formLeads, setFormLeads] = useState('');
  const [formApps, setFormApps] = useState('');
  const [formConversions, setFormConversions] = useState('');
  const [formStatus, setFormStatus] = useState('Active');
  const [formNotes, setFormNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Suggest Form State (Admin to Manager)
  const [sugBranch, setSugBranch] = useState('All');
  const [sugBankId, setSugBankId] = useState('');
  const [sugBankName, setSugBankName] = useState('');
  const [sugJobId, setSugJobId] = useState('');
  const [sugJobTitle, setSugJobTitle] = useState('');
  const [sugBudget, setSugBudget] = useState('1500');
  const [sugLeads, setSugLeads] = useState('50');
  const [sugPriority, setSugPriority] = useState('High');
  const [sugReason, setSugReason] = useState('');

  const fetchDateCounts = async () => {
    try {
      const qBranch = isAdmin ? selectedBranch : managerBranch;
      const url = `${API_URL}/api/ads/date-counts${qBranch && qBranch !== 'all' ? `?branch=${qBranch}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      setDateCounts(data || {});
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    fetchDateCounts();
  }, [selectedBranch]);

  // Fetch all ads & summary
  const fetchData = async () => {
    setLoading(true);
    try {
      const qBranch = isAdmin ? selectedBranch : managerBranch;
      const params = new URLSearchParams();
      if (customRangeApplied && rangeStartDate) {
        params.append('startDate', rangeStartDate);
        params.append('endDate', rangeEndDate || rangeStartDate);
      } else if (period) {
        params.append('period', period);
      }
      if (qBranch && qBranch !== 'all') params.append('branch', qBranch);
      if (selectedBank && selectedBank !== 'all') params.append('bankId', selectedBank);
      if (selectedStatus && selectedStatus !== 'all') params.append('status', selectedStatus);

      const [adsRes, sumRes, sugRes] = await Promise.all([
        fetch(`${API_URL}/api/ads?${params.toString()}`),
        fetch(`${API_URL}/api/ads/summary?${params.toString()}`),
        fetch(`${API_URL}/api/ads/suggestions${!isAdmin ? `?branch=${managerBranch}` : ''}`)
      ]);

      const [adsData, sumData, sugData] = await Promise.all([
        adsRes.json(),
        sumRes.json(),
        sugRes.json()
      ]);

      const rawAds = Array.isArray(adsData) ? adsData : [];
      let filteredAds = rawAds;
      if (customRangeApplied && rangeStartDate) {
        const start = rangeStartDate;
        const end = rangeEndDate || rangeStartDate;
        filteredAds = rawAds.filter(c => c.date >= start && c.date <= end);
      }

      setCampaigns(filteredAds);

      // Calculate summary directly if custom date range or server returned 0 but ads exist
      let sum = sumData;
      if (customRangeApplied || (!sum || sum.totalCampaigns === 0 && filteredAds.length > 0)) {
        let tSpend = 0;
        let tLeads = 0;
        let tApps = 0;
        let tConv = 0;
        filteredAds.forEach(c => {
          tSpend += Number(c.adSpend || 0);
          tLeads += Number(c.leadsCount || 0);
          tApps += Number(c.applicationsCount || 0);
          tConv += Number(c.conversionsCount || 0);
        });
        const cpl = tLeads > 0 ? Number((tSpend / tLeads).toFixed(2)) : 0;
        const cpa = tApps > 0 ? Number((tSpend / tApps).toFixed(2)) : 0;
        const convRate = tLeads > 0 ? Number(((tConv / tLeads) * 100).toFixed(1)) : 0;
        sum = {
          totalCampaigns: filteredAds.length,
          totalSpend: tSpend,
          totalLeads: tLeads,
          totalApplications: tApps,
          totalConversions: tConv,
          avgCpl: cpl,
          avgCpa: cpa,
          overallConversionRate: convRate,
          branchBreakdown: sumData?.branchBreakdown || {},
          bankBreakdown: sumData?.bankBreakdown || []
        };
      }

      setSummary(sum || null);
      setSuggestions(Array.isArray(sugData) ? sugData : []);
    } catch (err) {
      console.error('Error fetching ads data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handlePresetSelect = (id) => {
    setCustomRangeApplied(false);
    setRangeStartDate(null);
    setRangeEndDate(null);
    setActiveDateLabel('');
    setPeriod(id);
  };

  // Calendar Navigation & Helpers
  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const monthTitle = `${monthNames[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`;

  const getCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ dayNumber: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dayNumber: d, dateKey });
    }
    return days;
  };

  const isDaySelected = (dateKey) => {
    if (!dateKey) return false;
    if (calendarTab === 'single') {
      return selectedSingleDate === dateKey;
    }
    return rangeStartDate === dateKey || rangeEndDate === dateKey;
  };

  const isDayInRange = (dateKey) => {
    if (!dateKey || calendarTab !== 'range' || !rangeStartDate || !rangeEndDate) return false;
    return dateKey > rangeStartDate && dateKey < rangeEndDate;
  };

  const handleDayClick = (dateKey) => {
    if (!dateKey) return;
    if (calendarTab === 'single') {
      setSelectedSingleDate(dateKey);
    } else {
      if (!rangeStartDate || (rangeStartDate && rangeEndDate)) {
        setRangeStartDate(dateKey);
        setRangeEndDate(null);
      } else {
        if (dateKey < rangeStartDate) {
          setRangeStartDate(dateKey);
        } else {
          setRangeEndDate(dateKey);
        }
      }
    }
  };

  const applyCalendarSelection = () => {
    if (calendarTab === 'single') {
      if (!selectedSingleDate) return;
      setCustomRangeApplied(true);
      setRangeStartDate(selectedSingleDate);
      setRangeEndDate(selectedSingleDate);
      setPeriod('custom');
      const parts = selectedSingleDate.split('-');
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      setActiveDateLabel(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
    } else {
      if (!rangeStartDate) return;
      setCustomRangeApplied(true);
      const end = rangeEndDate || rangeStartDate;
      setRangeEndDate(end);
      setPeriod('custom');
      const startParts = rangeStartDate.split('-');
      const endParts = end.split('-');
      const dStart = new Date(Number(startParts[0]), Number(startParts[1]) - 1, Number(startParts[2]));
      const dEnd = new Date(Number(endParts[0]), Number(endParts[1]) - 1, Number(endParts[2]));
      const startStr = dStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const endStr = dEnd.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      setActiveDateLabel(startStr === endStr ? startStr : `${startStr} - ${endStr}`);
    }
    setShowCalendarModal(false);
  };

  const applyPresetInModal = (presetId) => {
    const now = new Date();
    const formatYMD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const todayStr = formatYMD(now);

    if (presetId === 'today') {
      setCalendarTab('single');
      setSelectedSingleDate(todayStr);
      setRangeStartDate(todayStr);
      setRangeEndDate(todayStr);
      setCurrentMonth(now);
    } else if (presetId === 'yesterday') {
      const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const yStr = formatYMD(y);
      setCalendarTab('single');
      setSelectedSingleDate(yStr);
      setRangeStartDate(yStr);
      setRangeEndDate(yStr);
      setCurrentMonth(y);
    } else if (presetId === 'last_7_days') {
      const s = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      const sStr = formatYMD(s);
      setCalendarTab('range');
      setRangeStartDate(sStr);
      setRangeEndDate(todayStr);
      setCurrentMonth(now);
    } else if (presetId === 'this_month') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setCalendarTab('range');
      setRangeStartDate(formatYMD(first));
      setRangeEndDate(formatYMD(last));
      setCurrentMonth(now);
    }
  };

  const resetCalendarFilter = () => {
    setCustomRangeApplied(false);
    setRangeStartDate(null);
    setRangeEndDate(null);
    setActiveDateLabel('');
    setPeriod('today');
    setShowCalendarModal(false);
  };

  useEffect(() => {
    fetchData();
  }, [period, selectedBranch, selectedBank, selectedStatus, customRangeApplied, rangeStartDate, rangeEndDate]);

  // Open Log Modal (Create or Edit)
  const handleOpenLogModal = (camp = null) => {
    setFormError('');
    if (camp) {
      setEditingCampaign(camp);
      setFormDate(camp.date || '');
      setFormBranch(camp.branch || 'Krishnagiri');
      setFormBankId(camp.bankId || '');
      setFormBankName(camp.bankName || '');
      setFormJobId(camp.jobId || '');
      setFormJobTitle(camp.jobTitle || '');
      setFormAccountName(camp.accountName || '');
      setFormPlatform(camp.platform || 'Meta (FB/Insta)');
      setFormAdSpend(camp.adSpend !== undefined ? String(camp.adSpend) : '');
      setFormTotalAmount(camp.totalAmount !== undefined && camp.totalAmount !== null ? String(camp.totalAmount) : '');
      setFormBalanceAmount(camp.balanceAmount !== undefined && camp.balanceAmount !== null ? String(camp.balanceAmount) : '');
      setFormLeads(camp.leadsCount !== undefined ? String(camp.leadsCount) : '');
      setFormApps(camp.applicationsCount !== undefined ? String(camp.applicationsCount) : '');
      setFormConversions(camp.conversionsCount !== undefined ? String(camp.conversionsCount) : '');
      setFormStatus(camp.status || 'Active');
      setFormNotes(camp.notes || '');
    } else {
      setEditingCampaign(null);
      const d = new Date();
      setFormDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      setFormBranch(isAdmin ? 'Krishnagiri' : managerBranch);
      setFormBankId(companies[0]?.id || '');
      setFormBankName(companies[0]?.name || '');
      setFormJobId('');
      setFormJobTitle('');
      setFormAccountName(currentUser.name ? `${currentUser.name} (Ad Account)` : 'Meta Ads');
      setFormPlatform('Meta (FB/Insta)');
      setFormAdSpend('');
      setFormTotalAmount('');
      setFormBalanceAmount('');
      setFormLeads('');
      setFormApps('');
      setFormConversions('');
      setFormStatus('Active');
      setFormNotes('');
    }
    setShowLogModal(true);
  };

  // Launch Ad from Admin Suggestion
  const handleLaunchFromSuggestion = (sug) => {
    setEditingCampaign(null);
    const d = new Date();
    setFormDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    setFormBranch(sug.targetBranch === 'All' ? managerBranch : sug.targetBranch);
    setFormBankId(sug.bankId || '');
    setFormBankName(sug.bankName || '');
    setFormJobId(sug.jobId || '');
    setFormJobTitle(sug.jobTitle || '');
    setFormAccountName(currentUser.name ? `${currentUser.name} (Ad Account)` : 'Branch Meta Ads');
    setFormPlatform('Meta (FB/Insta)');
    setFormAdSpend(sug.recommendedBudget ? String(sug.recommendedBudget) : '1500');
    setFormLeads('');
    setFormApps('');
    setFormConversions('');
    setFormStatus('Active');
    setFormNotes(`Launched from Admin recommendation: ${sug.reason || ''}`);
    setShowLogModal(true);

    // Optionally mark suggestion as running
    fetch(`${API_URL}/api/ads/suggestions/${sug.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Running', acceptedBy: currentUser.name || 'Branch Manager' })
    }).then(() => fetchData()).catch(() => {});
  };

  // Submit Ad Log
  const handleSubmitAd = async (e) => {
    e.preventDefault();
    if (!formBankName || !formJobTitle || !formAccountName) {
      setFormError('Please select Bank, Job Role, and enter Run by Account Name.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const payload = {
        date: formDate,
        branch: formBranch,
        bankId: formBankId,
        bankName: formBankName,
        jobId: formJobId,
        jobTitle: formJobTitle,
        accountName: formAccountName,
        platform: formPlatform,
        adSpend: isHrUser ? Number(editingCampaign?.adSpend || 0) : Number(formAdSpend || 0),
        totalAmount: isHrUser ? Number(editingCampaign?.totalAmount || 0) : Number(formTotalAmount || 0),
        balanceAmount: isHrUser ? Number(editingCampaign?.balanceAmount || 0) : Number(formBalanceAmount || 0),
        leadsCount: Number(formLeads || 0),
        applicationsCount: Number(formApps || 0),
        conversionsCount: Number(formConversions || 0),
        status: formStatus,
        notes: formNotes,
        createdBy: currentUser.id || 'admin',
        createdByName: currentUser.name || (isAdmin ? 'Admin' : 'Manager'),
        createdByRole: isAdmin ? 'admin' : (userRole || 'branch_manager'),
        updatedByRole: userRole,
        updatedByName: currentUser?.name || (isAdmin ? 'Admin' : (userRole === 'hr' ? 'HR' : 'Manager'))
      };

      const editId = editingCampaign ? (editingCampaign.id || editingCampaign._id) : null;
      const url = editId ? `${API_URL}/api/ads/${editId}` : `${API_URL}/api/ads`;
      const method = editId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to save ad campaign');
      }

      setShowLogModal(false);
      fetchData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Suggestion (Admin to Manager)
  const handleSubmitSuggestion = async (e) => {
    e.preventDefault();
    if (!sugBankName || !sugJobTitle) {
      alert('Please select both Bank and Job Role to suggest.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        targetBranch: sugBranch,
        bankId: sugBankId,
        bankName: sugBankName,
        jobId: sugJobId,
        jobTitle: sugJobTitle,
        recommendedBudget: Number(sugBudget || 1000),
        targetLeads: Number(sugLeads || 50),
        priority: sugPriority,
        reason: sugReason,
        suggestedBy: currentUser.name || 'Admin'
      };

      const res = await fetch(`${API_URL}/api/ads/suggestions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error('Failed to create ad suggestion');
      }

      setShowSuggestModal(false);
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Ad Campaign
  const handleDeleteCampaign = async (campId) => {
    if (!window.confirm('Are you sure you want to delete this ad campaign record?')) return;
    try {
      const res = await fetch(`${API_URL}/api/ads/${campId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Error deleting campaign:', err);
    }
  };

  // Delete Suggestion
  const handleDeleteSuggestion = async (sugId) => {
    if (!window.confirm('Delete this ad recommendation?')) return;
    try {
      const res = await fetch(`${API_URL}/api/ads/suggestions/${sugId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Error deleting suggestion:', err);
    }
  };

  // Bank jobs filter
  const filteredJobsForBank = useMemo(() => {
    if (!formBankId && !formBankName) return jobs;
    return jobs.filter(j => {
      if (formBankId && j.companyId === formBankId) return true;
      if (formBankName && (j.companyName === formBankName || (j.title && j.title.toLowerCase().includes(formBankName.toLowerCase())))) return true;
      return false;
    });
  }, [jobs, formBankId, formBankName]);

  const filteredJobsForSug = useMemo(() => {
    if (!sugBankId && !sugBankName) return jobs;
    return jobs.filter(j => {
      if (sugBankId && j.companyId === sugBankId) return true;
      if (sugBankName && (j.companyName === sugBankName || (j.title && j.title.toLowerCase().includes(sugBankName.toLowerCase())))) return true;
      return false;
    });
  }, [jobs, sugBankId, sugBankName]);

  return (
    <div style={{ padding: '0 0 2rem 0' }}>
      {/* Top Header Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '1.5rem',
        background: '#ffffff',
        padding: '16px 20px',
        borderRadius: '16px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
          }}>
            <Megaphone size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              Digital Ads & Lead Generation
              <span style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                background: '#eff6ff',
                color: '#2563eb',
                border: '1px solid #bfdbfe',
                padding: '2px 8px',
                borderRadius: '10px'
              }}>
                {isAdmin ? 'Admin Master Control' : `${managerBranch} Branch`}
              </span>
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '3px 0 0 0' }}>
              Track daily ad spend, candidate leads, job applications, closures, and CPL / CPA metrics.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => { setRefreshing(true); fetchData(); }}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#475569',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setSugBankId(companies[0]?.id || '');
                setSugBankName(companies[0]?.name || '');
                setSugJobId('');
                setSugJobTitle('');
                setSugBudget('1500');
                setSugLeads('50');
                setSugPriority('High');
                setSugReason('');
                setShowSuggestModal(true);
              }}
              style={{
                padding: '9px 16px',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.25)'
              }}
            >
              <Sparkles size={16} /> + Suggest Ad to Manager
            </button>
          )}

          <button
            type="button"
            onClick={() => handleOpenLogModal()}
            style={{
              padding: '9px 18px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              color: '#ffffff',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
            }}
          >
            <Plus size={16} /> + Log Ad Campaign
          </button>
        </div>
      </div>

      {/* Admin Suggestions Banner (Prominently visible for Branch Managers, collapsible for Admin) */}
      {suggestions.length > 0 && (
        <div style={{
          marginBottom: '1.5rem',
          background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
          border: '1.5px solid #fde68a',
          borderRadius: '16px',
          padding: '16px 20px',
          boxShadow: '0 4px 12px rgba(245, 158, 11, 0.08)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.25rem' }}>💡</span>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#92400e', margin: 0 }}>
                {isAdmin ? 'Active Recommendations Sent to Branch Managers' : 'Admin Recommendations: Run Ads for These Banking Roles'}
              </h3>
              <span style={{
                background: '#fef3c7',
                border: '1px solid #f59e0b',
                color: '#b45309',
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '8px'
              }}>
                {suggestions.length} Suggested
              </span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600 }}>
              {isAdmin ? 'Managers can 1-click launch campaigns from these suggestions' : 'Click "Launch Ad" to auto-fill campaign details'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
            {suggestions.map((sug) => {
              const isUrgent = sug.priority === 'Urgent';
              return (
                <div
                  key={sug.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    border: isUrgent ? '1.5px solid #f87171' : '1px solid #fed7aa',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{
                        background: isUrgent ? '#fee2e2' : '#fef3c7',
                        color: isUrgent ? '#dc2626' : '#b45309',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '6px',
                        textTransform: 'uppercase'
                      }}>
                        {sug.priority || 'High'} Priority
                      </span>
                      <span style={{
                        background: '#f1f5f9',
                        color: '#475569',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '6px'
                      }}>
                        🎯 Branch: {sug.targetBranch}
                      </span>
                    </div>

                    <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.98rem' }}>
                      {sug.bankName}
                    </div>
                    <div style={{ color: '#2563eb', fontWeight: 700, fontSize: '0.85rem', marginTop: '2px' }}>
                      {sug.jobTitle}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px', fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>
                      <span>💰 Budget: <strong style={{ color: '#16a34a' }}>₹{sug.recommendedBudget}</strong></span>
                      <span>•</span>
                      <span>🎯 Target: <strong style={{ color: '#0f172a' }}>{sug.targetLeads} leads</strong></span>
                    </div>

                    {sug.reason && (
                      <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '6px 0 0 0', fontStyle: 'italic', background: '#f8fafc', padding: '6px 8px', borderRadius: '6px' }}>
                        "{sug.reason}"
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '12px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                      Status: <strong style={{ color: sug.status === 'Running' ? '#16a34a' : '#f59e0b' }}>{sug.status}</strong>
                    </span>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {!isAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleLaunchFromSuggestion(sug)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#16a34a',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Zap size={13} /> Launch Ad
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDeleteSuggestion(sug.id)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: '1px solid #fca5a5',
                            background: '#fef2f2',
                            color: '#ef4444',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter & Period Toolbar */}
      <div style={{
        background: '#ffffff',
        borderRadius: '14px',
        padding: '12px 18px',
        marginBottom: '1.25rem',
        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
        border: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            📅 Period:
          </span>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {PERIOD_FILTERS.map((f) => {
              const active = !customRangeApplied && period === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handlePresetSelect(f.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    border: active ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                    background: active ? '#eff6ff' : '#ffffff',
                    color: active ? '#1d4ed8' : '#475569',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{f.icon}</span>
                  <span>{f.label}</span>
                </button>
              );
            })}

            {/* Calendar Trigger Button */}
            <button
              type="button"
              onClick={() => {
                fetchDateCounts();
                setShowCalendarModal(true);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: customRangeApplied ? 700 : 600,
                cursor: 'pointer',
                border: customRangeApplied ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                background: customRangeApplied ? '#eff6ff' : '#ffffff',
                color: customRangeApplied ? '#1d4ed8' : '#334155',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: customRangeApplied ? '0 1px 3px rgba(37,99,235,0.2)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <span>📅</span>
              <span>{customRangeApplied && activeDateLabel ? activeDateLabel : 'Calendar'}</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {isAdmin && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>Branch:</span>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: '#1e293b'
                }}
              >
                <option value="all">🏢 All Branches</option>
                <option value="Krishnagiri">Krishnagiri</option>
                <option value="Bengaluru">Bengaluru</option>
              </select>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>Bank:</span>
            <select
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value)}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#1e293b'
              }}
            >
              <option value="all">🏦 All Banks</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#1e293b'
              }}
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '12px',
        marginBottom: '1.5rem'
      }}>
        {/* Total Ad Spend */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          padding: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>
              ₹{summary ? Number(summary.totalSpend || 0).toLocaleString('en-IN') : 0}
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
              Ad Spend
            </div>
          </div>
        </div>

        {/* Total Leads */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          padding: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>
              {summary ? (summary.totalLeads || 0) : 0}
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
              Candidate Leads
            </div>
          </div>
        </div>

        {/* Applications Converted */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          padding: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#f5f3ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>
              {summary ? (summary.totalApplications || 0) : 0}
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
              Applied
            </div>
          </div>
        </div>

        {/* Closures / Conversions */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          padding: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Award size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>
              {summary ? (summary.totalConversions || 0) : 0}
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
              Conversions / Hired
            </div>
          </div>
        </div>

        {/* Cost Per Lead (CPL) */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          padding: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#fdf2f8', color: '#db2777', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Target size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>
              ₹{summary ? (summary.avgCpl || 0) : 0}
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
              Avg. Cost Per Lead
            </div>
          </div>
        </div>

        {/* Cost Per App (CPA) */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          padding: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#fff7ed', color: '#ea580c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>
              ₹{summary ? (summary.avgCpa || 0) : 0}
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
              Cost Per Application
            </div>
          </div>
        </div>
      </div>

      {/* Campaigns List Card */}
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        padding: '20px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🚀 Running Ad Campaigns</span>
              <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>({campaigns.length} campaigns found)</span>
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '3px 0 0 0' }}>
              Filter: {period.toUpperCase().replace(/_/g, ' ')} • Branch: {isAdmin ? selectedBranch.toUpperCase() : managerBranch}
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
            <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px auto', display: 'block', color: '#2563eb' }} />
            Loading campaigns...
          </div>
        ) : campaigns.length === 0 ? (
          <div style={{
            padding: '3rem 2rem',
            textAlign: 'center',
            background: '#f8fafc',
            borderRadius: '12px',
            border: '1.5px dashed #cbd5e1'
          }}>
            <Megaphone size={36} color="#94a3b8" style={{ margin: '0 auto 12px auto' }} />
            <h4 style={{ color: '#0f172a', margin: '0 0 6px 0', fontSize: '1rem', fontWeight: 700 }}>
              No Ad Campaigns Logged For This Period
            </h4>
            <p style={{ color: '#64748b', fontSize: '0.82rem', margin: '0 0 16px 0' }}>
              Click the button below to record today's running ads, spend, and leads.
            </p>
            <button
              type="button"
              onClick={() => handleOpenLogModal()}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                border: 'none',
                background: '#2563eb',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              + Log Today's Ad Campaign
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {campaigns.map((camp) => {
              const cpl = camp.cpl || 0;
              const cpa = camp.cpa || 0;
              const isKrishnagiri = String(camp.branch || '').toLowerCase().includes('krishnagiri');

              return (
                <div
                  key={camp.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: '14px',
                    border: '1.5px solid #e2e8f0',
                    padding: '16px 18px',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {/* Left: Bank & Job Details */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '240px', flex: '1 1 280px' }}>
                    <div style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '12px',
                      background: isKrishnagiri ? 'linear-gradient(135deg, #16a34a, #15803d)' : 'linear-gradient(135deg, #dc2626, #991b1b)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '1rem',
                      flexShrink: 0,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                    }}>
                      <Building2 size={22} />
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 800, color: '#0f172a', fontSize: '1.02rem' }}>
                          {camp.bankName}
                        </span>
                        <span style={{
                          background: isKrishnagiri ? '#dcfce7' : '#fee2e2',
                          color: isKrishnagiri ? '#15803d' : '#b91c1c',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '8px'
                        }}>
                          📍 {camp.branch}
                        </span>
                        <span style={{
                          background: '#eff6ff',
                          color: '#2563eb',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '8px'
                        }}>
                          {camp.platform}
                        </span>
                      </div>

                      <div style={{ color: '#475569', fontWeight: 700, fontSize: '0.86rem', marginTop: '2px' }}>
                        {camp.jobTitle}
                      </div>

                      <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <span>👤 Run by: <strong style={{ color: '#0f172a' }}>{camp.accountName}</strong></span>
                        <span>•</span>
                        <span>📅 Date: <strong style={{ color: '#0f172a' }}>{camp.date}</strong></span>
                        {camp.createdByName && (
                          <>
                            <span>•</span>
                            <span>Logged by: {camp.createdByName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Middle: Metrics Pills */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 12px', textAlign: 'center', minWidth: '70px' }}>
                      <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Ad Spend</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#059669', marginTop: '2px' }}>₹{camp.adSpend}</div>
                    </div>

                    {(Number(camp.totalAmount || 0) > 0 || Number(camp.balanceAmount || 0) > 0) && (
                      <>
                        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px', padding: '8px 12px', textAlign: 'center', minWidth: '75px' }}>
                          <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase' }}>Total Amt</div>
                          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0284c7', marginTop: '2px' }}>₹{Number(camp.totalAmount || 0)}</div>
                        </div>
                        <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '10px', padding: '8px 12px', textAlign: 'center', minWidth: '75px' }}>
                          <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#c2410c', textTransform: 'uppercase' }}>Balance</div>
                          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#ea580c', marginTop: '2px' }}>₹{Number(camp.balanceAmount || 0)}</div>
                        </div>
                      </>
                    )}

                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 12px', textAlign: 'center', minWidth: '70px' }}>
                      <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Leads</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#2563eb', marginTop: '2px' }}>{camp.leadsCount}</div>
                    </div>

                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 12px', textAlign: 'center', minWidth: '70px' }}>
                      <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Applied</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#7c3aed', marginTop: '2px' }}>{camp.applicationsCount}</div>
                    </div>

                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 12px', textAlign: 'center', minWidth: '70px' }}>
                      <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Closed</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#d97706', marginTop: '2px' }}>{camp.conversionsCount}</div>
                    </div>

                    <div style={{ background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '10px', padding: '8px 12px', textAlign: 'center', minWidth: '75px' }}>
                      <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#db2777', textTransform: 'uppercase' }}>Cost/Lead</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#be185d', marginTop: '2px' }}>₹{cpl}</div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      background: camp.status === 'Active' ? '#dcfce7' : camp.status === 'Paused' ? '#fef3c7' : '#f1f5f9',
                      color: camp.status === 'Active' ? '#15803d' : camp.status === 'Paused' ? '#b45309' : '#475569',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: '8px'
                    }}>
                      {camp.status}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleOpenLogModal(camp)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        background: '#ffffff',
                        color: '#2563eb',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.78rem',
                        fontWeight: 600
                      }}
                      title="Edit Campaign"
                    >
                      <Edit size={13} /> Edit
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCampaign(camp.id)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: '1px solid #fca5a5',
                          background: '#fff1f2',
                          color: '#e11d48',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.78rem',
                          fontWeight: 600
                        }}
                        title="Delete Campaign"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: Log Daily Ad Campaign */}
      {/* ========================================================= */}
      {showLogModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            maxWidth: '620px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Megaphone size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    {editingCampaign ? 'Edit Ad Campaign Metrics' : 'Log New Ad Campaign'}
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '2px 0 0 0' }}>
                    Record ad spend, bank, job role, and candidate conversions.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLogModal(false)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div style={{ background: '#fef2f2', border: '1px solid #f87171', color: '#dc2626', padding: '10px 14px', borderRadius: '10px', fontSize: '0.82rem', marginBottom: '14px', fontWeight: 600 }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitAd}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                {/* Date */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Campaign Date *
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>

                {/* Branch */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Target Branch *
                  </label>
                  <select
                    value={formBranch}
                    onChange={(e) => setFormBranch(e.target.value)}
                    disabled={!isAdmin}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: !isAdmin ? '#f1f5f9' : '#ffffff' }}
                  >
                    <option value="Krishnagiri">Krishnagiri Branch</option>
                    <option value="Bengaluru">Bengaluru Branch</option>
                  </select>
                </div>
              </div>

              {/* Bank Selection */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Hiring Bank / Company *
                </label>
                <select
                  value={formBankId}
                  onChange={(e) => {
                    const selected = companies.find(c => c.id === e.target.value);
                    setFormBankId(e.target.value);
                    if (selected) {
                      setFormBankName(selected.name);
                    }
                  }}
                  required
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                >
                  <option value="">-- Select Bank --</option>
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  <option value="comp_custom">Custom / Other Bank</option>
                </select>
              </div>

              {formBankId === 'comp_custom' && (
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Enter Bank Name *
                  </label>
                  <input
                    type="text"
                    value={formBankName}
                    onChange={(e) => setFormBankName(e.target.value)}
                    placeholder="e.g. Axis Bank, ICICI Bank"
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              )}

              {/* Job Role Selection */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Job Role Openings *
                </label>
                <select
                  value={formJobId}
                  onChange={(e) => {
                    const sel = jobs.find(j => j.id === e.target.value);
                    setFormJobId(e.target.value);
                    if (sel) {
                      setFormJobTitle(sel.title);
                    }
                  }}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                >
                  <option value="">-- Select Job Opening --</option>
                  {filteredJobsForBank.map(j => (
                    <option key={j.id} value={j.id}>{j.title}</option>
                  ))}
                  <option value="job_custom">Custom / Other Job Role</option>
                </select>
              </div>

              {(!formJobId || formJobId === 'job_custom') && (
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Enter Job Title *
                  </label>
                  <input
                    type="text"
                    value={formJobTitle}
                    onChange={(e) => setFormJobTitle(e.target.value)}
                    placeholder="e.g. Relationship Executive / Gold Loan Officer"
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              )}

              {/* Account Name & Platform */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Ad Run By (Account / Manager Name) *
                  </label>
                  <input
                    type="text"
                    value={formAccountName}
                    onChange={(e) => setFormAccountName(e.target.value)}
                    placeholder="e.g. Ranjith (FIC Meta), Bangalore Manager"
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Platform *
                  </label>
                  <select
                    value={formPlatform}
                    onChange={(e) => setFormPlatform(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  >
                    {PLATFORMS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Spend, Leads, Apps, Conversions */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px',
                marginBottom: '14px'
              }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px', textTransform: 'uppercase' }}>
                  📊 Campaign Metrics & Performance
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isHrUser ? '1fr' : '1fr 1fr', gap: '12px', marginBottom: '10px' }}>
                  {!isHrUser && (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#059669', marginBottom: '4px' }}>
                        Ad Spend (₹) *
                      </label>
                      <input
                        type="number"
                        value={formAdSpend}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormAdSpend(val);
                          if (formTotalAmount !== '' && !isNaN(Number(formTotalAmount)) && !isNaN(Number(val))) {
                            setFormBalanceAmount(String(Math.max(0, Number(formTotalAmount) - Number(val || 0))));
                          }
                        }}
                        placeholder="e.g. 1500"
                        min="0"
                        required
                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #a7f3d0', fontSize: '0.9rem', fontWeight: 800 }}
                      />
                    </div>
                  )}

                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#2563eb', marginBottom: '4px' }}>
                      Leads Generated *
                    </label>
                    <input
                      type="number"
                      value={formLeads}
                      onChange={(e) => setFormLeads(e.target.value)}
                      placeholder="e.g. 50"
                      min="0"
                      required
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #bfdbfe', fontSize: '0.9rem', fontWeight: 800 }}
                    />
                  </div>
                </div>

                {!isHrUser && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '10px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#0284c7', marginBottom: '4px' }}>
                        Total Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={formTotalAmount}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormTotalAmount(val);
                          if (val !== '' && !isNaN(Number(val))) {
                            setFormBalanceAmount(String(Math.max(0, Number(val) - Number(formAdSpend || 0))));
                          }
                        }}
                        placeholder="e.g. 5000"
                        min="0"
                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #bae6fd', fontSize: '0.9rem', fontWeight: 800 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#ea580c', marginBottom: '4px' }}>
                        Balance Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={formBalanceAmount}
                        onChange={(e) => setFormBalanceAmount(e.target.value)}
                        placeholder="e.g. 3500"
                        min="0"
                        style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #fed7aa', fontSize: '0.9rem', fontWeight: 800 }}
                      />
                    </div>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#7c3aed', marginBottom: '4px' }}>
                      Applications Converted
                    </label>
                    <input
                      type="number"
                      value={formApps}
                      onChange={(e) => setFormApps(e.target.value)}
                      placeholder="e.g. 20"
                      min="0"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #ddd6fe', fontSize: '0.9rem', fontWeight: 800 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#d97706', marginBottom: '4px' }}>
                      Final Conversions (Hired/Closed)
                    </label>
                    <input
                      type="number"
                      value={formConversions}
                      onChange={(e) => setFormConversions(e.target.value)}
                      placeholder="e.g. 5"
                      min="0"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #fde68a', fontSize: '0.9rem', fontWeight: 800 }}
                    />
                  </div>
                </div>

                {/* Live Computed CPL Preview */}
                {Number(formAdSpend) > 0 && Number(formLeads) > 0 && (
                  <div style={{ marginTop: '10px', padding: '8px 12px', background: '#ecfdf5', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>
                    <span>Estimated Cost Per Lead (CPL):</span>
                    <span>₹{(Number(formAdSpend) / Number(formLeads)).toFixed(2)} / lead</span>
                  </div>
                )}
              </div>

              {/* Status & Notes */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Campaign Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  >
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Notes / Remarks
                  </label>
                  <input
                    type="text"
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="e.g. Targeted Hosur, Krishnagiri 20-30 age"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '10px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
                  }}
                >
                  {submitting ? 'Saving...' : (editingCampaign ? 'Update Campaign' : 'Save Ad Campaign')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: Admin Suggests Ad to Branch Manager */}
      {/* ========================================================= */}
      {showSuggestModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            maxWidth: '560px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Suggest Ad to Branch Managers
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '2px 0 0 0' }}>
                    Recommend which bank & job role to run ads for and suggested budget.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSuggestModal(false)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitSuggestion}>
              {/* Target Branch */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Target Branch *
                </label>
                <select
                  value={sugBranch}
                  onChange={(e) => setSugBranch(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                >
                  <option value="All">All Branches (Krishnagiri & Bengaluru)</option>
                  <option value="Krishnagiri">Krishnagiri Branch Only</option>
                  <option value="Bengaluru">Bengaluru Branch Only</option>
                </select>
              </div>

              {/* Bank */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Suggested Bank / Company *
                </label>
                <select
                  value={sugBankId}
                  onChange={(e) => {
                    const sel = companies.find(c => c.id === e.target.value);
                    setSugBankId(e.target.value);
                    if (sel) setSugBankName(sel.name);
                  }}
                  required
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                >
                  <option value="">-- Select Bank --</option>
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  <option value="comp_custom">Custom Bank Name</option>
                </select>
              </div>

              {sugBankId === 'comp_custom' && (
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Custom Bank Name *
                  </label>
                  <input
                    type="text"
                    value={sugBankName}
                    onChange={(e) => setSugBankName(e.target.value)}
                    placeholder="e.g. Axis Bank"
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              )}

              {/* Job Role */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Suggested Job Role *
                </label>
                <select
                  value={sugJobId}
                  onChange={(e) => {
                    const sel = jobs.find(j => j.id === e.target.value);
                    setSugJobId(e.target.value);
                    if (sel) setSugJobTitle(sel.title);
                  }}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                >
                  <option value="">-- Select Job Opening --</option>
                  {filteredJobsForSug.map(j => (
                    <option key={j.id} value={j.id}>{j.title}</option>
                  ))}
                  <option value="job_custom">Custom Job Role</option>
                </select>
              </div>

              {(!sugJobId || sugJobId === 'job_custom') && (
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Custom Job Title *
                  </label>
                  <input
                    type="text"
                    value={sugJobTitle}
                    onChange={(e) => setSugJobTitle(e.target.value)}
                    placeholder="e.g. Relationship Executive"
                    required
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              )}

              {/* Budget, Leads & Priority */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Rec. Budget (₹)
                  </label>
                  <input
                    type="number"
                    value={sugBudget}
                    onChange={(e) => setSugBudget(e.target.value)}
                    placeholder="1500"
                    min="100"
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', fontWeight: 700 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Target Leads
                  </label>
                  <input
                    type="number"
                    value={sugLeads}
                    onChange={(e) => setSugLeads(e.target.value)}
                    placeholder="50"
                    min="1"
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', fontWeight: 700 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Priority
                  </label>
                  <select
                    value={sugPriority}
                    onChange={(e) => setSugPriority(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', fontWeight: 700 }}
                  >
                    <option value="Urgent">🚨 Urgent</option>
                    <option value="High">⚡ High</option>
                    <option value="Medium">Medium</option>
                    <option value="Normal">Normal</option>
                  </select>
                </div>
              </div>

              {/* Reason / Notes */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Reason / Hiring Target Notes
                </label>
                <textarea
                  value={sugReason}
                  onChange={(e) => setSugReason(e.target.value)}
                  placeholder="e.g. High vacancy requirement for Axis Bank Gold Loan. Target Krishnagiri & surrounding areas."
                  rows={3}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowSuggestModal(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '10px 22px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(245, 158, 11, 0.25)'
                  }}
                >
                  {submitting ? 'Sending...' : 'Send Recommendation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Select Date / Range Calendar Modal (Matching Reference) */}
      {showCalendarModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '22px',
            maxWidth: '380px',
            width: '100%',
            padding: '22px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '26px' }}>📅</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                    Select Date / Range
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    Filter ads & stats by specific day or range
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCalendarModal(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '16px',
                  border: 'none',
                  background: '#f1f5f9',
                  color: '#64748b',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ✕
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div style={{
              display: 'flex',
              background: '#f1f5f9',
              borderRadius: '12px',
              padding: '4px',
              marginBottom: '16px'
            }}>
              <button
                type="button"
                onClick={() => setCalendarTab('single')}
                style={{
                  flex: 1,
                  padding: '9px 0',
                  borderRadius: '9px',
                  border: 'none',
                  fontSize: '0.825rem',
                  fontWeight: calendarTab === 'single' ? 800 : 600,
                  background: calendarTab === 'single' ? '#ffffff' : 'transparent',
                  color: calendarTab === 'single' ? '#0f172a' : '#64748b',
                  cursor: 'pointer',
                  boxShadow: calendarTab === 'single' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                Single Date
              </button>
              <button
                type="button"
                onClick={() => setCalendarTab('range')}
                style={{
                  flex: 1,
                  padding: '9px 0',
                  borderRadius: '9px',
                  border: 'none',
                  fontSize: '0.825rem',
                  fontWeight: calendarTab === 'range' ? 800 : 600,
                  background: calendarTab === 'range' ? '#ffffff' : 'transparent',
                  color: calendarTab === 'range' ? '#0f172a' : '#64748b',
                  cursor: 'pointer',
                  boxShadow: calendarTab === 'range' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                Date Range
              </button>
            </div>

            {/* Month Navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <button
                type="button"
                onClick={prevMonth}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '17px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#334155',
                  fontSize: '18px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ‹
              </button>
              <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '17px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#334155',
                  fontSize: '18px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ›
              </button>
            </div>

            {/* Days of Week Header */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: '8px' }}>
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <div key={d} style={{ textAlign: 'center', fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>
                  {d}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px 0', marginBottom: '16px' }}>
              {getCalendarDays().map((item, idx) => {
                if (!item.dayNumber) {
                  return <div key={`blank-${idx}`} style={{ height: '48px' }} />;
                }
                const isSelected = isDaySelected(item.dateKey);
                const isInRange = isDayInRange(item.dateKey);
                const count = dateCounts[item.dateKey];

                return (
                  <button
                    key={item.dateKey}
                    type="button"
                    onClick={() => handleDayClick(item.dateKey)}
                    style={{
                      height: '48px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: isSelected ? '10px' : isInRange ? '0' : '8px',
                      border: isSelected ? '2px solid #2563eb' : 'none',
                      background: isSelected ? '#eff6ff' : isInRange ? '#f1f5f9' : 'transparent',
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    <span style={{
                      fontSize: '0.875rem',
                      fontWeight: isSelected ? 800 : 700,
                      color: isSelected ? '#2563eb' : '#1e293b'
                    }}>
                      {item.dayNumber}
                    </span>
                    {count !== undefined && count > 0 && (
                      <span style={{
                        marginTop: '2px',
                        background: isSelected ? '#2563eb' : '#dbeafe',
                        color: isSelected ? '#ffffff' : '#1d4ed8',
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '10px',
                        minWidth: '16px',
                        textAlign: 'center'
                      }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick Presets Row at Bottom */}
            <div style={{
              display: 'flex',
              gap: '6px',
              paddingTop: '12px',
              borderTop: '1px solid #f1f5f9',
              marginBottom: '14px'
            }}>
              {[
                { label: 'Today', id: 'today' },
                { label: 'Yesterday', id: 'yesterday' },
                { label: 'Last 7 Days', id: 'last_7_days' },
                { label: 'This Month', id: 'this_month' }
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPresetInModal(p.id)}
                  style={{
                    flex: 1,
                    padding: '6px 4px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Footer Buttons */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={resetCalendarFilter}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#64748b',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={applyCalendarSelection}
                style={{
                  flex: 2,
                  padding: '10px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#2563eb',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
                }}
              >
                Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
