import React, { useState, useEffect, useMemo } from 'react';
import {
  Code, FileText, UserPlus, Search, RefreshCw, Eye, Edit, Trash2, Copy, X, CheckCircle2
} from 'lucide-react';

const DESIGNATIONS = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Mobile App Developer',
  'UI/UX Designer',
  'QA / Tester',
  'DevOps Engineer',
  'IT Support'
];

const getCurrentMonthIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}`;
};

const normalizeBranch = (b) => {
  const raw = String(b || '').trim();
  const low = raw.toLowerCase();
  if (!low) return '';
  if (low.includes('krishnagiri')) return 'Krishnagiri';
  if (low.includes('bengaluru') || low.includes('bangalore') || low.includes('bangaluru')) return 'Bengaluru';
  if (low.includes('tirupattur') || low.includes('thirupattur')) return 'Tirupattur';
  if (low.includes('work from home') || low === 'wfh') return 'Work From Home';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
};

const REVIEW_BADGE = {
  Submitted: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  Reviewed: { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  'Needs Changes': { bg: '#fef3c7', color: '#b45309', border: '#fde68a' }
};

export default function ItTeamAdminManager({ API_URL, currentUser, userRole = 'admin', branch = '' }) {
  const isBranchManager = userRole === 'branch_manager';
  const lockedBranch = isBranchManager && branch ? normalizeBranch(branch) : '';

  const [subTab, setSubTab] = useState('reports'); // 'reports' | 'members'
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthIst());
  const [dateFilter, setDateFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState(lockedBranch || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [branches, setBranches] = useState(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);

  const [reportsData, setReportsData] = useState({ reports: [], stats: {} });
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ type: '', text: '' });

  // Member Modal
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [savingMember, setSavingMember] = useState(false);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    designation: 'Full Stack Developer',
    branch: lockedBranch || 'Krishnagiri',
    baseSalary: ''
  });

  // Review Modal
  const [reviewModal, setReviewModal] = useState(null);
  const [savingReview, setSavingReview] = useState(false);
  const [previewImg, setPreviewImg] = useState('');
  const [expandedReports, setExpandedReports] = useState({});

  const toggleReportExpand = (key) => {
    setExpandedReports((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const formatReportDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 4000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const effectiveBranch = lockedBranch || branchFilter;
      const bQuery = effectiveBranch && effectiveBranch !== 'all' ? `&branch=${encodeURIComponent(effectiveBranch)}` : '';
      const dQuery = dateFilter ? `&date=${encodeURIComponent(dateFilter)}` : '';

      const [repRes, memRes, bmRes] = await Promise.all([
        fetch(`${API_URL}/api/it-team/reports?month=${selectedMonth}${bQuery}${dQuery}`),
        fetch(`${API_URL}/api/it-team/members${effectiveBranch !== 'all' ? `?branch=${encodeURIComponent(effectiveBranch)}` : ''}`),
        fetch(`${API_URL}/api/users/branch-managers`).catch(() => null)
      ]);
      if (repRes.ok) setReportsData(await repRes.json());
      if (memRes.ok) setMembers(await memRes.json());
      if (bmRes && bmRes.ok) {
        const bms = await bmRes.json();
        if (Array.isArray(bms)) {
          const setB = new Set(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
          bms.forEach((b) => b.branch && setB.add(normalizeBranch(b.branch)));
          setBranches(Array.from(setB));
        }
      }
    } catch (err) {
      console.error('Error loading IT admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedMonth, dateFilter, branchFilter, lockedBranch]);

  const handleOpenAddMember = () => {
    setEditingMember(null);
    setMemberForm({
      name: '',
      email: '',
      mobile: '',
      password: '',
      designation: 'Full Stack Developer',
      branch: lockedBranch || 'Krishnagiri',
      baseSalary: ''
    });
    setMemberModalOpen(true);
  };

  const handleOpenEditMember = (m) => {
    setEditingMember(m);
    setMemberForm({
      name: m.name || '',
      email: m.email || '',
      mobile: m.mobile || '',
      password: '',
      designation: m.designation || 'Full Stack Developer',
      branch: m.branch || lockedBranch || 'Krishnagiri',
      baseSalary: m.baseSalary || ''
    });
    setMemberModalOpen(true);
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    setSavingMember(true);
    try {
      const url = editingMember
        ? `${API_URL}/api/it-team/members/${editingMember.id || editingMember._id}`
        : `${API_URL}/api/it-team/members`;
      const method = editingMember ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save IT team account');
      setMemberModalOpen(false);
      showToast('success', editingMember ? 'IT Member updated!' : `IT Account created! Code: ${data.referralCode}`);
      await loadData();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSavingMember(false);
    }
  };

  const handleDeleteMember = async (m) => {
    if (!window.confirm(`Delete IT member "${m.name}"?`)) return;
    try {
      const res = await fetch(`${API_URL}/api/it-team/members/${m.id || m._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      showToast('success', 'IT member removed.');
      await loadData();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    setSavingReview(true);
    try {
      const res = await fetch(`${API_URL}/api/it-team/reports/${reviewModal.id || reviewModal._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewStatus: reviewModal.reviewStatus,
          adminFeedback: reviewModal.adminFeedback,
          reviewedBy: currentUser?.name || userRole
        })
      });
      if (!res.ok) throw new Error('Failed to save review');
      setReviewModal(null);
      showToast('success', 'IT Report reviewed!');
      await loadData();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSavingReview(false);
    }
  };

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (reportsData.reports || []).filter((r) => {
      if (!q) return true;
      return (
        String(r.itUserName || '').toLowerCase().includes(q) ||
        String(r.projectName || '').toLowerCase().includes(q) ||
        String(r.tasksCompleted || '').toLowerCase().includes(q)
      );
    });
  }, [reportsData.reports, searchQuery]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (members || []).filter((m) => {
      if (!q) return true;
      return (
        String(m.name || '').toLowerCase().includes(q) ||
        String(m.email || '').toLowerCase().includes(q) ||
        String(m.designation || '').toLowerCase().includes(q) ||
        String(m.referralCode || '').toLowerCase().includes(q)
      );
    });
  }, [members, searchQuery]);

  return (
    <div style={{ padding: '0.25rem 0' }}>
      {/* Header */}
      <div style={{
        background: '#ffffff',
        borderRadius: '14px',
        padding: '1rem 1.25rem',
        border: '1px solid #e2e8f0',
        marginBottom: '1.25rem',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '12px'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Code size={22} color="#2563eb" /> IT Team Accounts & Daily Reports
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
            Create IT staff logins (`role: it_team`) and track daily work reports, hours & project progress.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setSubTab('reports')}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: subTab === 'reports' ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
              background: subTab === 'reports' ? '#eff6ff' : '#ffffff',
              color: subTab === 'reports' ? '#1d4ed8' : '#475569',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            📝 IT Daily Reports ({reportsData.stats?.totalReports || 0})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('members')}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: subTab === 'members' ? '1.5px solid #059669' : '1px solid #cbd5e1',
              background: subTab === 'members' ? '#ecfdf5' : '#ffffff',
              color: subTab === 'members' ? '#047857' : '#475569',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            👨‍💻 IT Team Accounts ({members.length})
          </button>
          <button
            type="button"
            onClick={handleOpenAddMember}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: 'none',
              background: '#2563eb',
              color: '#ffffff',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <UserPlus size={16} /> Add IT Member
          </button>
        </div>
      </div>

      {toast.text && (
        <div style={{
          marginBottom: '1rem',
          padding: '10px 14px',
          borderRadius: '10px',
          background: toast.type === 'error' ? '#fef2f2' : '#ecfdf5',
          border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
          color: toast.type === 'error' ? '#b91c1c' : '#047857',
          fontWeight: 700
        }}>
          {toast.text}
        </div>
      )}

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>Total IT Staff</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a' }}>{reportsData.stats?.totalItMembers || members.length}</div>
        </div>
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 700 }}>Submitted Today</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#065f46' }}>{reportsData.stats?.submittedTodayCount || 0}</div>
        </div>
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 700 }}>Pending Today</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#92400e' }}>{reportsData.stats?.pendingTodayCount || 0}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#1d4ed8', fontWeight: 700 }}>Reviewed ({selectedMonth})</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1e3a8a' }}>{reportsData.stats?.reviewedCount || 0}</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input type="text" placeholder="Search IT member, project, tasks..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
        </div>
        {subTab === 'reports' && (
          <>
            <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} style={{ padding: '7px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 700 }} />
            <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} style={{ padding: '7px 10px', borderRadius: '10px', border: '1px solid #cbd5e1' }} title="Filter by specific date" />
            {dateFilter && (
              <button type="button" onClick={() => setDateFilter('')} style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.8rem', cursor: 'pointer' }}>Clear Date</button>
            )}
          </>
        )}
        {!lockedBranch && (
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        )}
        <button type="button" onClick={loadData} style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>
          <RefreshCw size={16} />
        </button>
      </div>

      {/* REPORTS CARD LIST */}
      {subTab === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {loading ? (
            <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
              Loading reports...
            </div>
          ) : filteredReports.length === 0 ? (
            <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
              No IT daily reports found.
            </div>
          ) : (
            filteredReports.map((r, idx) => {
              const rb = REVIEW_BADGE[r.reviewStatus] || REVIEW_BADGE.Submitted;
              const rowKey = r.id || r._id || `${r.date}-${idx}`;
              const isExpanded = Boolean(expandedReports[rowKey]);
              const summaryText = String(r.tasksCompleted || '').trim();
              const isLongText = summaryText.length > 280 || summaryText.split('\n').length > 4;
              const taskStatusLower = String(r.taskStatus || '').toLowerCase();
              const taskPill = taskStatusLower.includes('complete') || taskStatusLower.includes('done')
                ? { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' }
                : taskStatusLower.includes('block')
                ? { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' }
                : { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };

              return (
                <div
                  key={rowKey}
                  style={{
                    background: '#fff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    padding: '16px 20px',
                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
                  }}
                >
                  {/* Top Metadata Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span style={{ background: '#f1f5f9', color: '#475569', fontWeight: 800, fontSize: '0.78rem', padding: '4px 10px', borderRadius: '8px', whiteSpace: 'nowrap' }}>
                        #{idx + 1}
                      </span>
                      <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: 700, fontSize: '0.8rem', padding: '4px 10px', borderRadius: '8px', whiteSpace: 'nowrap' }}>
                        📅 {formatReportDate(r.date)}
                      </span>
                      <div>
                        <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.96rem', lineHeight: 1.2 }}>{r.itUserName}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                          {r.designation || 'IT Team'}{r.branch ? ` • ${r.branch}` : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ padding: '4px 10px', borderRadius: '14px', fontSize: '0.75rem', fontWeight: 700, background: rb.bg, color: rb.color, border: `1px solid ${rb.border}`, whiteSpace: 'nowrap' }}>
                        {r.reviewStatus || 'Submitted'}
                      </span>
                      {r.demoOrCommitLink && (
                        <a
                          href={r.demoOrCommitLink}
                          target="_blank"
                          rel="noreferrer"
                          style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.76rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}
                        >
                          🔗 Demo / Link
                        </a>
                      )}
                      {r.proofImage && (
                        <button
                          type="button"
                          onClick={() => setPreviewImg(r.proofImage)}
                          style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.76rem', color: '#334155', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                        >
                          🖼️ Proof
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setReviewModal({ ...r, reviewStatus: r.reviewStatus || 'Reviewed', adminFeedback: r.adminFeedback || '' })}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #2563eb', background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', whiteSpace: 'nowrap' }}
                      >
                        ✅ Review
                      </button>
                    </div>
                  </div>

                  {/* Project & Progress Row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '12px', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.86rem' }}>
                      📁 {r.projectName || 'General IT Work'}
                    </span>
                    {r.taskStatus && (
                      <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, background: taskPill.bg, color: taskPill.color, border: `1px solid ${taskPill.border}`, whiteSpace: 'nowrap' }}>
                        {r.taskStatus}
                      </span>
                    )}
                    {r.hoursWorked && (
                      <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, background: '#f1f5f9', color: '#475569', whiteSpace: 'nowrap' }}>
                        ⏱️ {r.hoursWorked} hrs
                      </span>
                    )}
                  </div>

                  {/* Full-Width Readable Work Summary */}
                  <div style={{ marginTop: '10px', background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: '10px', padding: '12px 14px' }}>
                    <div
                      style={{
                        fontSize: '0.87rem',
                        lineHeight: 1.6,
                        color: '#334155',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        ...(!isExpanded && isLongText
                          ? {
                              display: '-webkit-box',
                              WebkitLineClamp: 4,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden'
                            }
                          : {})
                      }}
                    >
                      {summaryText || 'No summary provided.'}
                    </div>
                    {isLongText && (
                      <button
                        type="button"
                        onClick={() => toggleReportExpand(rowKey)}
                        style={{
                          marginTop: '6px',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#2563eb',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer'
                        }}
                      >
                        {isExpanded ? 'Show Less ▲' : 'Read Full Report ▼'}
                      </button>
                    )}
                  </div>

                  {r.blockers && (
                    <div style={{ marginTop: '8px', padding: '8px 12px', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fde68a', fontSize: '0.8rem', color: '#92400e', fontWeight: 600 }}>
                      ⚠️ Blockers: {r.blockers}
                    </div>
                  )}

                  {r.adminFeedback && (
                    <div style={{ marginTop: '8px', padding: '8px 12px', borderRadius: '8px', background: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: '0.8rem', color: '#065f46', fontWeight: 700 }}>
                      💬 Admin Feedback: {r.adminFeedback}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MEMBERS TABLE */}
      {subTab === 'members' && (
        <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '10px 12px', width: '50px' }}>S.No</th>
                  <th style={{ padding: '10px 12px' }}>IT Member</th>
                  <th style={{ padding: '10px 12px' }}>Code</th>
                  <th style={{ padding: '10px 12px' }}>Designation</th>
                  <th style={{ padding: '10px 12px' }}>Branch</th>
                  <th style={{ padding: '10px 12px' }}>Base Salary</th>
                  <th style={{ padding: '10px 12px' }}>Contact</th>
                  <th style={{ padding: '10px 12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No IT Team accounts yet. Click "+ Add IT Member" above!</td></tr>
                ) : (
                  filteredMembers.map((m, idx) => (
                    <tr key={m.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>{m.name}</td>
                      <td style={{ padding: '10px 12px' }}><span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: '8px', fontWeight: 700, fontSize: '0.76rem' }}>{m.referralCode || 'IT'}</span></td>
                      <td style={{ padding: '10px 12px' }}>{m.designation || 'Developer'}</td>
                      <td style={{ padding: '10px 12px' }}>{m.branch || 'N/A'}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>₹{(Number(m.baseSalary) || 0).toLocaleString('en-IN')}</td>
                      <td style={{ padding: '10px 12px', fontSize: '0.78rem', color: '#475569' }}>
                        <div>{m.email}</div>
                        <div>{m.mobile}</div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button type="button" onClick={() => handleOpenEditMember(m)} style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}><Edit size={13} /></button>
                          <button type="button" onClick={() => handleDeleteMember(m)} style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}><Trash2 size={13} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT IT MEMBER MODAL */}
      {memberModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '460px', width: '100%', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>{editingMember ? 'Edit IT Member Account' : 'Add IT Team Account'}</h3>
              <button type="button" onClick={() => setMemberModalOpen(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveMember} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input type="text" required placeholder="Full Name *" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input type="email" required placeholder="Email Address *" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input type="text" placeholder="Mobile Number" value={memberForm.mobile} onChange={(e) => setMemberForm({ ...memberForm, mobile: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input type="password" required={!editingMember} placeholder={editingMember ? 'New Password (leave blank to keep)' : 'Password *'} value={memberForm.password} onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <select value={memberForm.designation} onChange={(e) => setMemberForm({ ...memberForm, designation: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
                {DESIGNATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select disabled={Boolean(lockedBranch)} value={memberForm.branch} onChange={(e) => setMemberForm({ ...memberForm, branch: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
                {branches.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
              <input type="number" min="0" placeholder="Monthly Base Salary (₹)" value={memberForm.baseSalary} onChange={(e) => setMemberForm({ ...memberForm, baseSalary: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }} />
              <button type="submit" disabled={savingMember} style={{ padding: '11px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                {savingMember ? 'Saving...' : (editingMember ? 'Update IT Account' : 'Create IT Account')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REVIEW REPORT MODAL */}
      {reviewModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setReviewModal(null)}>
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '540px', width: '100%', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>Review IT Report • {reviewModal.itUserName}</h3>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
                  {formatReportDate(reviewModal.date)} • {reviewModal.projectName} ({reviewModal.taskStatus})
                </div>
              </div>
              <button type="button" onClick={() => setReviewModal(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            {reviewModal.tasksCompleted && (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px', fontSize: '0.83rem', lineHeight: 1.55, color: '#334155', whiteSpace: 'pre-wrap', maxHeight: '220px', overflowY: 'auto', marginBottom: '12px' }}>
                {reviewModal.tasksCompleted}
              </div>
            )}
            <form onSubmit={handleSaveReview} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <select value={reviewModal.reviewStatus} onChange={(e) => setReviewModal({ ...reviewModal, reviewStatus: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
                <option value="Reviewed">Reviewed (Approved)</option>
                <option value="Needs Changes">Needs Changes</option>
                <option value="Submitted">Submitted</option>
              </select>
              <textarea rows={3} value={reviewModal.adminFeedback || ''} onChange={(e) => setReviewModal({ ...reviewModal, adminFeedback: e.target.value })} placeholder="Admin / Manager feedback note..." style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <button type="submit" disabled={savingReview} style={{ padding: '10px', borderRadius: '10px', border: 'none', background: '#059669', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                {savingReview ? 'Saving...' : 'Save Review'}
              </button>
            </form>
          </div>
        </div>
      )}

      {previewImg && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setPreviewImg('')}>
          <div style={{ background: '#fff', borderRadius: '14px', padding: '1rem', maxWidth: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <img src={previewImg} alt="IT Report Proof" style={{ maxWidth: '100%', maxHeight: '75vh', borderRadius: '8px' }} />
          </div>
        </div>
      )}
    </div>
  );
}
