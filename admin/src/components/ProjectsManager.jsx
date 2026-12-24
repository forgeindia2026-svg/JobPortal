import React, { useState, useEffect, useMemo } from 'react';
import {
  FolderKanban, Plus, Search, ExternalLink, Copy, Check, Eye, EyeOff,
  Edit2, Trash2, X, ShieldCheck, CheckCircle2, XCircle, Code,
  Download, RefreshCw, Layers, User, ChevronDown, ChevronUp, Clock
} from 'lucide-react';

const PROJECT_STATUSES = [
  'Planning',
  'In Progress',
  'Testing',
  'Pending Review',
  'Completed',
  'Live',
  'On Hold',
];

const PROJECT_LEVEL_PRESETS = [
  'Planning',
  'Design',
  'Development',
  'Testing & QA',
  'UAT / Review',
  'Production / Live',
];

const formatLevelLabel = (val = '') =>
  String(val || '').replace(/^Level\s*\d+\s*[-:]\s*/i, '').trim() || 'Development';

const BRANCH_OPTIONS = [
  'All Branches',
  'Krishnagiri',
  'Bengaluru',
  'Tirupattur',
  'Work From Home',
];

const EMPTY_LINK = (linkType = 'website') => ({
  id: `lnk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  linkType,
  label: '',
  url: '',
  loginId: '',
  password: '',
});

const getStatusBadgeStyle = (status = '') => {
  const s = String(status).toLowerCase();
  if (s === 'live' || s === 'completed') {
    return { bg: '#dcfce7', color: '#15803d', border: '#86efac' };
  }
  if (s === 'testing' || s === 'pending review') {
    return { bg: '#fef3c7', color: '#b45309', border: '#fde68a' };
  }
  if (s === 'on hold') {
    return { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' };
  }
  return { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd' };
};

const getApprovalBadgeStyle = (status = 'Pending') => {
  if (status === 'Approved') {
    return { bg: '#dcfce7', color: '#15803d', border: '#86efac', label: '✅ Approved' };
  }
  if (status === 'Rejected') {
    return { bg: '#fee2e2', color: '#b91c1c', border: '#fca5a5', label: '❌ Rejected / Changes' };
  }
  return { bg: '#fef3c7', color: '#b45309', border: '#fde68a', label: '⏳ Pending Approval' };
};

const getLinkTypeMeta = (linkType = 'website') => {
  const t = String(linkType || 'website').toLowerCase();
  if (t === 'app') {
    return { label: 'App Link', icon: '📱', actionText: 'Open App Link', bg: '#f3e8ff', color: '#7e22ce', border: '#d8b4fe' };
  }
  if (t === 'apk') {
    return { label: 'APK Link', icon: '📦', actionText: 'Download APK', bg: '#ecfdf5', color: '#047857', border: '#6ee7b7' };
  }
  return { label: 'Website Link', icon: '🌐', actionText: 'Open Website', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
};

export default function ProjectsManager({
  API_URL,
  currentUser = {},
  userRole = 'admin',
  lockedBranch = '',
}) {
  const resolvedApi = API_URL || import.meta.env.VITE_API_URL || '';
  const isBranchManager = userRole === 'branch_manager' || currentUser?.role === 'branch_manager';
  const isAdmin = !isBranchManager;

  const [projects, setProjects] = useState([]);
  const [itMembers, setItMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [approvalFilter, setApprovalFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState(lockedBranch || 'all');
  const [toast, setToast] = useState({ type: '', text: '' });

  // Inline Expanded Details Panel per project card
  const [expandedDetailsIds, setExpandedDetailsIds] = useState({});
  const [revealedPasswords, setRevealedPasswords] = useState({});
  const [copiedKey, setCopiedKey] = useState('');

  // Add / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingProj, setEditingProj] = useState(null);
  const [saving, setSaving] = useState(false);
  const [devInput, setDevInput] = useState('');
  const [form, setForm] = useState({
    projectName: '',
    description: '',
    branch: lockedBranch || 'All Branches',
    status: 'In Progress',
    level: 'Development',
    developers: [],
    links: [EMPTY_LINK('website')],
    apkLink: '',
  });

  // Status & Level Update Modal (Admin + Branch Manager)
  const [statusModalProj, setStatusModalProj] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: 'In Progress', level: '', note: '' });
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Branch Manager Approval Modal
  const [approvalModalProj, setApprovalModalProj] = useState(null);
  const [approvalForm, setApprovalForm] = useState({
    bmApprovalStatus: 'Approved',
    bmApprovalNote: '',
    status: '',
    level: '',
  });
  const [savingApproval, setSavingApproval] = useState(false);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 3500);
  };

  const toggleDetails = (projId) => {
    setExpandedDetailsIds((prev) => ({ ...prev, [projId]: !prev[projId] }));
  };

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const qs = new URLSearchParams();
      const effectiveBranch = lockedBranch || (branchFilter !== 'all' ? branchFilter : '');
      if (effectiveBranch) qs.set('branch', effectiveBranch);
      const url = `${resolvedApi}/api/projects${qs.toString() ? `?${qs.toString()}` : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setProjects(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error fetching projects:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchItMembers = async () => {
    try {
      const res = await fetch(`${resolvedApi}/api/it-team/members`);
      if (res.ok) {
        const data = await res.json();
        setItMembers(Array.isArray(data) ? data : []);
      }
    } catch {
      // optional
    }
  };

  useEffect(() => {
    fetchProjects();
    fetchItMembers();
  }, [resolvedApi, lockedBranch, branchFilter]);

  const filteredProjects = useMemo(() => {
    const q = search.toLowerCase().trim();
    return (projects || []).filter((p) => {
      if (statusFilter !== 'all' && String(p.status || '').toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (approvalFilter !== 'all' && String(p.bmApprovalStatus || 'Pending') !== approvalFilter) {
        return false;
      }
      if (!q) return true;
      const inName = String(p.projectName || '').toLowerCase().includes(q);
      const inDesc = String(p.description || '').toLowerCase().includes(q);
      const inDevs = (p.developers || []).some((d) => String(d).toLowerCase().includes(q));
      const inLinks = (p.links || []).some(
        (l) =>
          String(l.url || '').toLowerCase().includes(q) ||
          String(l.label || '').toLowerCase().includes(q)
      );
      const inApk = String(p.apkLink || '').toLowerCase().includes(q);
      return inName || inDesc || inDevs || inLinks || inApk;
    });
  }, [projects, search, statusFilter, approvalFilter]);

  const kpis = useMemo(() => {
    const total = projects.length;
    const approved = projects.filter((p) => p.bmApprovalStatus === 'Approved').length;
    const pending = projects.filter((p) => !p.bmApprovalStatus || p.bmApprovalStatus === 'Pending').length;
    const liveOrDone = projects.filter((p) =>
      ['live', 'completed'].includes(String(p.status || '').toLowerCase())
    ).length;
    return { total, approved, pending, liveOrDone };
  }, [projects]);

  const copyText = (key, text) => {
    if (!text) return;
    navigator.clipboard?.writeText(String(text)).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const openAddModal = () => {
    setEditingProj(null);
    setDevInput('');
    setForm({
      projectName: '',
      description: '',
      branch: lockedBranch || 'All Branches',
      status: 'In Progress',
      level: 'Development',
      developers: [],
      links: [EMPTY_LINK('website')],
      apkLink: '',
    });
    setFormOpen(true);
  };

  const openEditModal = (proj) => {
    setEditingProj(proj);
    setDevInput('');
    setForm({
      projectName: proj.projectName || '',
      description: proj.description || '',
      branch: proj.branch || lockedBranch || 'All Branches',
      status: proj.status || 'In Progress',
      level: formatLevelLabel(proj.level),
      developers: Array.isArray(proj.developers) ? [...proj.developers] : [],
      links: Array.isArray(proj.links) && proj.links.length > 0
        ? proj.links.map((l) => ({ ...EMPTY_LINK(), ...l }))
        : [EMPTY_LINK('website')],
      apkLink: proj.apkLink || '',
    });
    setFormOpen(true);
  };

  const addDeveloperName = (nameRaw) => {
    const clean = String(nameRaw || '').trim();
    if (!clean) return;
    if (!form.developers.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setForm((prev) => ({ ...prev, developers: [...prev.developers, clean] }));
    }
    setDevInput('');
  };

  const removeDeveloperName = (name) => {
    setForm((prev) => ({
      ...prev,
      developers: prev.developers.filter((d) => d !== name),
    }));
  };

  const updateLinkRow = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.links];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, links: next };
    });
  };

  const addLinkRow = (presetType = 'website') => {
    setForm((prev) => ({
      ...prev,
      links: [...prev.links, EMPTY_LINK(presetType)],
    }));
  };

  const removeLinkRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!form.projectName.trim()) {
      showToast('error', 'Project Name is required');
      return;
    }

    const pendingDev = devInput.trim();
    const finalDevelopers = pendingDev && !form.developers.includes(pendingDev)
      ? [...form.developers, pendingDev]
      : form.developers;

    const cleanLinks = (form.links || []).filter((l) => String(l.url || '').trim());

    setSaving(true);
    try {
      const endpoint = editingProj
        ? `${resolvedApi}/api/projects/${encodeURIComponent(editingProj.id)}`
        : `${resolvedApi}/api/projects`;
      const method = editingProj ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName: form.projectName.trim(),
          description: form.description.trim(),
          branch: form.branch || 'All Branches',
          developers: finalDevelopers,
          links: cleanLinks,
          apkLink: form.apkLink.trim(),
          status: form.status,
          level: formatLevelLabel(form.level),
          createdByName: currentUser?.name || (isAdmin ? 'Admin' : 'Branch Manager'),
          createdByRole: userRole || currentUser?.role || 'admin',
          updatedByName: currentUser?.name || (isAdmin ? 'Admin' : 'Branch Manager'),
          updatedByRole: userRole || currentUser?.role || 'admin',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save project');

      setFormOpen(false);
      showToast('success', editingProj ? 'Project updated!' : 'Project added successfully!');
      await fetchProjects();
      if (data?.id) {
        setExpandedDetailsIds((prev) => ({ ...prev, [data.id]: true }));
      }
    } catch (err) {
      showToast('error', err.message || 'Error saving project');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (proj) => {
    if (!window.confirm(`Delete project "${proj.projectName}"?`)) return;
    try {
      const res = await fetch(`${resolvedApi}/api/projects/${encodeURIComponent(proj.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete');
      showToast('success', 'Project deleted');
      fetchProjects();
    } catch (err) {
      showToast('error', err.message || 'Delete failed');
    }
  };

  const openStatusModal = (proj) => {
    setStatusModalProj(proj);
    setStatusForm({
      status: proj.status || 'In Progress',
      level: formatLevelLabel(proj.level),
      note: '',
    });
  };

  const handleSaveStatusLevel = async (e) => {
    e.preventDefault();
    if (!statusModalProj) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(
        `${resolvedApi}/api/projects/${encodeURIComponent(statusModalProj.id)}/status-level`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: statusForm.status,
            level: statusForm.level.trim() || statusModalProj.level,
            note: statusForm.note.trim(),
            updatedByName: currentUser?.name || (isAdmin ? 'Admin' : 'Branch Manager'),
            updatedByRole: userRole || currentUser?.role || 'admin',
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      setStatusModalProj(null);
      showToast('success', 'Status & Level updated!');
      await fetchProjects();
    } catch (err) {
      showToast('error', err.message || 'Failed to update');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const openApprovalModal = (proj, preset = 'Approved') => {
    setApprovalModalProj(proj);
    setApprovalForm({
      bmApprovalStatus: preset,
      bmApprovalNote: proj.bmApprovalNote || '',
      status: proj.status || 'In Progress',
      level: formatLevelLabel(proj.level),
    });
  };

  const handleSaveBmApproval = async (e) => {
    e.preventDefault();
    if (!approvalModalProj) return;
    setSavingApproval(true);
    try {
      const res = await fetch(
        `${resolvedApi}/api/projects/${encodeURIComponent(approvalModalProj.id)}/bm-approval`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bmApprovalStatus: approvalForm.bmApprovalStatus,
            bmApprovalNote: approvalForm.bmApprovalNote.trim(),
            status: approvalForm.status,
            level: approvalForm.level.trim(),
            approvedByName: currentUser?.name || 'Branch Manager',
            approvedByRole: userRole || currentUser?.role || 'branch_manager',
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save approval');
      setApprovalModalProj(null);
      showToast('success', `Project marked ${approvalForm.bmApprovalStatus}!`);
      await fetchProjects();
    } catch (err) {
      showToast('error', err.message || 'Approval update failed');
    } finally {
      setSavingApproval(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', background: '#ffffff', padding: '1.15rem 1.35rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FolderKanban size={22} color="#2563eb" /> Projects Management 🚀
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
            Project Name, Website / App / APK Links, Login Credentials, Developed By, Levels &amp; Branch Manager Approvals
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={fetchProjects}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 14px', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            type="button"
            onClick={openAddModal}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', color: '#ffffff', border: 'none', borderRadius: '10px', padding: '9px 16px', fontWeight: 800, fontSize: '0.86rem', cursor: 'pointer', boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)' }}
          >
            <Plus size={16} /> Add Project
          </button>
        </div>
      </div>

      {toast.text && (
        <div style={{
          padding: '10px 14px',
          borderRadius: '10px',
          fontWeight: 700,
          fontSize: '0.85rem',
          background: toast.type === 'error' ? '#fef2f2' : '#ecfdf5',
          color: toast.type === 'error' ? '#b91c1c' : '#047857',
          border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
        }}>
          {toast.text}
        </div>
      )}

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
        {[
          { label: 'Total Projects', value: kpis.total, bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
          { label: 'BM Approved', value: kpis.approved, bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
          { label: 'Pending Approval', value: kpis.pending, bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
          { label: 'Live / Completed', value: kpis.liveOrDone, bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' },
        ].map((card) => (
          <div key={card.label} style={{ background: card.bg, border: `1px solid ${card.border}`, borderRadius: '12px', padding: '14px 16px' }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: card.color, textTransform: 'uppercase' }}>{card.label}</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a', marginTop: '4px' }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Filters Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', background: '#ffffff', padding: '0.9rem 1rem', borderRadius: '12px', border: '1px solid #e2e8f0', alignItems: 'center' }}>
        <div style={{ flex: '1 1 240px', position: 'relative' }}>
          <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search project, developer name, website/app/APK link..."
            style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', outline: 'none' }}
          />
        </div>

        {!lockedBranch && (
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', background: '#fff' }}
          >
            <option value="all">All Branches</option>
            {BRANCH_OPTIONS.filter((b) => b !== 'All Branches').map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        )}

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', background: '#fff' }}
        >
          <option value="all">All Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={approvalFilter}
          onChange={(e) => setApprovalFilter(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', background: '#fff' }}
        >
          <option value="all">All BM Approvals</option>
          <option value="Pending">⏳ Pending Approval</option>
          <option value="Approved">✅ Approved</option>
          <option value="Rejected">❌ Changes Requested</option>
        </select>
      </div>

      {/* Projects List (Clean Structured Cards) */}
      {loading ? (
        <div style={{ background: '#ffffff', padding: '2.5rem', borderRadius: '14px', textAlign: 'center', color: '#64748b' }}>
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div style={{ background: '#ffffff', padding: '3rem', borderRadius: '14px', textAlign: 'center', border: '1px dashed #cbd5e1' }}>
          <div style={{ fontSize: '2.2rem', marginBottom: '8px' }}>🚀</div>
          <h3 style={{ margin: '0 0 6px', color: '#0f172a' }}>No Projects Found</h3>
          <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: '0.86rem' }}>
            Click <strong>+ Add Project</strong> to add project name, website/app/APK links, login credentials, and developers.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
          >
            + Add First Project
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '16px' }}>
          {filteredProjects.map((proj, projIdx) => {
            const stStyle = getStatusBadgeStyle(proj.status);
            const appBadge = getApprovalBadgeStyle(proj.bmApprovalStatus);
            const links = Array.isArray(proj.links) ? proj.links : [];
            const devs = Array.isArray(proj.developers) ? proj.developers : [];
            const isExpanded = Boolean(expandedDetailsIds[proj.id]);

            return (
              <div
                key={proj.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '14px',
                  padding: '1.25rem 1.35rem',
                  boxShadow: '0 3px 10px rgba(15,23,42,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                {/* 1) Project Title + Status Pill (Exact sketch row) */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a' }}>
                    {projIdx + 1}) {proj.projectName}
                  </div>
                  <span
                    style={{
                      background: stStyle.bg,
                      color: stStyle.color,
                      border: `1.5px solid ${stStyle.border}`,
                      padding: '4px 12px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {proj.status || 'In Progress'}
                  </span>
                </div>

                {/* 2) Clean Website / App / APK Links Box(es) */}
                {(links.length > 0 || proj.apkLink) && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {links.map((lnk, idx) => {
                      const meta = getLinkTypeMeta(lnk.linkType);
                      return (
                        <div key={lnk.id || idx} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', textAlign: 'center' }}>
                            {meta.label}{lnk.label ? ` (${lnk.label})` : ''}
                          </div>
                          <a
                            href={lnk.url}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              border: '1.5px solid #94a3b8',
                              borderRadius: '8px',
                              padding: '8px 12px',
                              background: '#f8fafc',
                              color: '#1d4ed8',
                              fontSize: '0.84rem',
                              fontWeight: 600,
                              textDecoration: 'none',
                              wordBreak: 'break-all',
                            }}
                          >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {lnk.url}
                            </span>
                            <ExternalLink size={14} style={{ flexShrink: 0 }} />
                          </a>
                        </div>
                      );
                    })}

                    {proj.apkLink && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#047857', textAlign: 'center' }}>
                          APK Link
                        </div>
                        <a
                          href={proj.apkLink}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            border: '1.5px solid #6ee7b7',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            background: '#ecfdf5',
                            color: '#047857',
                            fontSize: '0.84rem',
                            fontWeight: 700,
                            textDecoration: 'none',
                          }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {proj.apkLink}
                          </span>
                          <Download size={14} style={{ flexShrink: 0 }} />
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* 3) Branch Manager Notes Section (Exact sketch section) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#334155' }}>
                      Branch Manager Notes :-
                    </span>
                    <span style={{
                      background: appBadge.bg,
                      color: appBadge.color,
                      border: `1px solid ${appBadge.border}`,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                    }}>
                      {appBadge.label}
                    </span>
                  </div>
                  <div style={{
                    paddingLeft: '14px',
                    fontSize: '0.88rem',
                    color: proj.bmApprovalNote ? '#0f172a' : '#64748b',
                    lineHeight: 1.5,
                    fontStyle: proj.bmApprovalNote ? 'normal' : 'italic',
                  }}>
                    {proj.bmApprovalNote || 'Waiting for Branch Manager review note...'}
                  </div>
                </div>

                {/* 4) Bottom Details Button + Subtle Action Triggers */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', paddingTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => toggleDetails(proj.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: isExpanded ? '#1e3a8a' : '#ffffff',
                      color: isExpanded ? '#ffffff' : '#0f172a',
                      border: '1.5px solid #0f172a',
                      padding: '7px 18px',
                      borderRadius: '8px',
                      fontSize: '0.86rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Details {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => openStatusModal(proj)}
                      style={{ background: '#f8fafc', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '5px 10px', borderRadius: '7px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Status / Level
                    </button>

                    {isBranchManager ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openApprovalModal(proj, 'Approved')}
                          style={{ background: '#10b981', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '7px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => openApprovalModal(proj, 'Rejected')}
                          style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', padding: '5px 10px', borderRadius: '7px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openApprovalModal(proj, proj.bmApprovalStatus || 'Approved')}
                        style={{ background: '#f8fafc', color: '#047857', border: '1px solid #a7f3d0', padding: '5px 10px', borderRadius: '7px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        BM Approval
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(proj)}
                      style={{ background: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1', padding: '5px 9px', borderRadius: '7px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Edit
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(proj)}
                        style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', padding: '5px 8px', borderRadius: '7px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* 5) EXPANDED DETAILS VIEW (Opened when clicking Details button) */}
                {isExpanded && (
                  <div style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}>
                    {/* Developed By */}
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#1e3a8a', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Code size={15} /> Developed By
                      </div>
                      {devs.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {devs.map((dev, idx) => (
                            <span
                              key={idx}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#ffffff', border: '1px solid #93c5fd', color: '#1e40af', padding: '4px 11px', borderRadius: '999px', fontSize: '0.82rem', fontWeight: 800 }}
                            >
                              <User size={13} /> {dev}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>No developer names added yet.</span>
                      )}
                    </div>

                    {/* Branch & Project Level */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '0.8rem', color: '#334155' }}>
                      <span><strong>Branch:</strong> {proj.branch || 'All Branches'}</span>
                      <span><strong>Level:</strong> {formatLevelLabel(proj.level)}</span>
                      <span><strong>Added:</strong> {proj.createdAt ? new Date(proj.createdAt).toLocaleDateString('en-IN') : '-'}</span>
                    </div>

                    {/* Login Credentials per Link */}
                    {links.some((l) => l.loginId || l.password) && (
                      <div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#475569', marginBottom: '5px' }}>
                          🔐 Login Credentials
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {links.filter((l) => l.loginId || l.password).map((lnk, idx) => {
                            const pwKey = `det_${proj.id}_${lnk.id || idx}`;
                            const showPw = Boolean(revealedPasswords[pwKey]);
                            return (
                              <div key={lnk.id || idx} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px', fontSize: '0.8rem' }}>
                                <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                                  {getLinkTypeMeta(lnk.linkType).label}{lnk.label ? ` — ${lnk.label}` : ''}
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <span style={{ color: '#64748b' }}>Login ID:</span>
                                    <strong>{lnk.loginId || '-'}</strong>
                                    {lnk.loginId && (
                                      <button type="button" onClick={() => copyText(`${pwKey}_id`, lnk.loginId)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '4px', padding: '2px 5px', cursor: 'pointer' }}>
                                        {copiedKey === `${pwKey}_id` ? <Check size={12} color="#059669" /> : <Copy size={12} color="#475569" />}
                                      </button>
                                    )}
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <span style={{ color: '#64748b' }}>Password:</span>
                                    <strong>{lnk.password ? (showPw ? lnk.password : '••••••••') : '-'}</strong>
                                    {lnk.password && (
                                      <>
                                        <button type="button" onClick={() => setRevealedPasswords((p) => ({ ...p, [pwKey]: !p[pwKey] }))} style={{ background: '#f1f5f9', border: 'none', borderRadius: '4px', padding: '2px 5px', cursor: 'pointer' }}>
                                          {showPw ? <EyeOff size={12} color="#475569" /> : <Eye size={12} color="#475569" />}
                                        </button>
                                        <button type="button" onClick={() => copyText(`${pwKey}_pw`, lnk.password)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '4px', padding: '2px 5px', cursor: 'pointer' }}>
                                          {copiedKey === `${pwKey}_pw` ? <Check size={12} color="#059669" /> : <Copy size={12} color="#475569" />}
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {proj.description && (
                      <div style={{ fontSize: '0.8rem', color: '#334155' }}>
                        <strong>Description:</strong> {proj.description}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== MODAL 1: ADD / EDIT PROJECT ==================== */}
      {formOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ padding: '1rem 1.25rem', background: '#0f172a', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 5 }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                {editingProj ? '✏️ Edit Project' : '🚀 Add New Project'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)} style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProject} style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Project Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.projectName}
                    onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                    placeholder="e.g. FIC RecruitPro Portal"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Branch
                  </label>
                  <select
                    value={form.branch}
                    disabled={Boolean(lockedBranch)}
                    onChange={(e) => setForm({ ...form, branch: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', background: '#fff' }}
                  >
                    {BRANCH_OPTIONS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Project Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', background: '#fff' }}
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Project Level
                  </label>
                  <input
                    type="text"
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    placeholder="e.g. Development"
                    list="fic-project-levels"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                  />
                  <datalist id="fic-project-levels">
                    {PROJECT_LEVEL_PRESETS.map((lv) => (
                      <option key={lv} value={lv} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Developers Section */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                  👨‍💻 Developed By (Developers Name - Shown inside Details)
                </label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <input
                    type="text"
                    value={devInput}
                    onChange={(e) => setDevInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addDeveloperName(devInput);
                      }
                    }}
                    placeholder="Type developer name & click Add"
                    style={{ flex: 1, padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => addDeveloperName(devInput)}
                    style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '8px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    + Add
                  </button>
                </div>

                {itMembers.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.72rem', color: '#64748b', alignSelf: 'center', marginRight: '4px' }}>Quick pick IT Team:</span>
                    {itMembers.map((m) => (
                      <button
                        key={m.id || m.name}
                        type="button"
                        onClick={() => addDeveloperName(m.name)}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '999px',
                          padding: '2px 9px',
                          fontSize: '0.74rem',
                          color: '#334155',
                          cursor: 'pointer',
                        }}
                      >
                        + {m.name}
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {form.developers.length === 0 ? (
                    <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>No developers added yet</span>
                  ) : (
                    form.developers.map((dev) => (
                      <span
                        key={dev}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#dbeafe', color: '#1e40af', padding: '3px 10px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700 }}
                      >
                        {dev}
                        <X size={13} style={{ cursor: 'pointer' }} onClick={() => removeDeveloperName(dev)} />
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Multiple Project Links Section */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a' }}>
                    🔗 Project Links &amp; Login Credentials (Multiple Website / App / APK Links)
                  </label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" onClick={() => addLinkRow('website')} style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '7px', padding: '4px 10px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                      + Website Link
                    </button>
                    <button type="button" onClick={() => addLinkRow('app')} style={{ background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe', borderRadius: '7px', padding: '4px 10px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                      + App Link
                    </button>
                    <button type="button" onClick={() => addLinkRow('apk')} style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #6ee7b7', borderRadius: '7px', padding: '4px 10px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                      + APK Link
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {form.links.map((lnk, idx) => (
                    <div key={lnk.id || idx} style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '9px', padding: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#475569' }}>Link #{idx + 1}</span>
                        {form.links.length > 1 && (
                          <button type="button" onClick={() => removeLinkRow(idx)} style={{ background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '3px 8px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                            Remove
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', marginBottom: '8px' }}>
                        <select
                          value={lnk.linkType || 'website'}
                          onChange={(e) => updateLinkRow(idx, 'linkType', e.target.value)}
                          style={{ padding: '7px 9px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.8rem', fontWeight: 700, background: '#fff' }}
                        >
                          <option value="website">🌐 Website Link</option>
                          <option value="app">📱 App Link</option>
                          <option value="apk">📦 APK Link</option>
                        </select>

                        <input
                          type="text"
                          value={lnk.label}
                          onChange={(e) => updateLinkRow(idx, 'label', e.target.value)}
                          placeholder="Label (e.g. Customer Portal)"
                          style={{ padding: '7px 9px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                        />
                      </div>

                      <input
                        type="text"
                        value={lnk.url}
                        onChange={(e) => updateLinkRow(idx, 'url', e.target.value)}
                        placeholder="https://... (Website URL, App Link, or APK URL)"
                        style={{ width: '100%', padding: '7px 9px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.8rem', marginBottom: '8px' }}
                      />

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
                        <input
                          type="text"
                          value={lnk.loginId}
                          onChange={(e) => updateLinkRow(idx, 'loginId', e.target.value)}
                          placeholder="Login ID / Username (Optional)"
                          style={{ padding: '7px 9px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                        />
                        <input
                          type="text"
                          value={lnk.password}
                          onChange={(e) => updateLinkRow(idx, 'password', e.target.value)}
                          placeholder="Password (Optional)"
                          style={{ padding: '7px 9px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dedicated APK Download Link */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#047857', marginBottom: '4px' }}>
                  📦 Direct APK Link (Optional Dedicated APK Download URL)
                </label>
                <input
                  type="text"
                  value={form.apkLink}
                  onChange={(e) => setForm({ ...form, apkLink: e.target.value })}
                  placeholder="https://.../app-release.apk"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #a7f3d0', background: '#ecfdf5', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Description / Project Overview
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short details about modules, scope, or deployment notes..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '6px' }}>
                <button type="button" onClick={() => setFormOpen(false)} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', background: saving ? '#94a3b8' : '#2563eb', color: '#fff', fontWeight: 800, cursor: saving ? 'not-allowed' : 'pointer' }}>
                  {saving ? 'Saving...' : editingProj ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: UPDATE STATUS & LEVEL ==================== */}
      {statusModalProj && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '460px', overflow: 'hidden', boxShadow: '0 20px 45px rgba(0,0,0,0.25)' }}>
            <div style={{ padding: '1rem 1.25rem', background: '#1e3a8a', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontWeight: 800 }}>⚙️ Update Status &amp; Level</h4>
              <X size={18} style={{ cursor: 'pointer' }} onClick={() => setStatusModalProj(null)} />
            </div>
            <form onSubmit={handleSaveStatusLevel} style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>{statusModalProj.projectName}</div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Status</label>
                <select value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}>
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Current Project Level</label>
                <input type="text" value={statusForm.level} onChange={(e) => setStatusForm({ ...statusForm, level: e.target.value })} placeholder="e.g. Testing & QA" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '6px' }}>
                  {PROJECT_LEVEL_PRESETS.map((lv) => (
                    <button key={lv} type="button" onClick={() => setStatusForm({ ...statusForm, level: lv })} style={{ background: statusForm.level === lv ? '#2563eb' : '#f1f5f9', color: statusForm.level === lv ? '#fff' : '#334155', border: 'none', borderRadius: '6px', padding: '3px 8px', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}>
                      {lv}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Update Note / Progress Remark</label>
                <textarea rows={2} value={statusForm.note} onChange={(e) => setStatusForm({ ...statusForm, note: e.target.value })} placeholder="What is updated at this level?" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setStatusModalProj(null)} style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={updatingStatus} style={{ padding: '7px 16px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                  {updatingStatus ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 3: BRANCH MANAGER APPROVAL ==================== */}
      {approvalModalProj && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '14px', width: '100%', maxWidth: '460px', overflow: 'hidden', boxShadow: '0 20px 45px rgba(0,0,0,0.25)' }}>
            <div style={{ padding: '1rem 1.25rem', background: '#065f46', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontWeight: 800 }}>🛡️ Branch Manager Approval</h4>
              <X size={18} style={{ cursor: 'pointer' }} onClick={() => setApprovalModalProj(null)} />
            </div>
            <form onSubmit={handleSaveBmApproval} style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a' }}>{approvalModalProj.projectName}</div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Approval Decision</label>
                <select value={approvalForm.bmApprovalStatus} onChange={(e) => setApprovalForm({ ...approvalForm, bmApprovalStatus: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700 }}>
                  <option value="Approved">✅ Approved</option>
                  <option value="Rejected">❌ Rejected / Changes Needed</option>
                  <option value="Pending">⏳ Pending Review</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Status</label>
                  <select value={approvalForm.status} onChange={(e) => setApprovalForm({ ...approvalForm, status: e.target.value })} style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}>
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Level</label>
                  <input type="text" value={approvalForm.level} onChange={(e) => setApprovalForm({ ...approvalForm, level: e.target.value })} style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Branch Manager Approval Note</label>
                <textarea rows={2} value={approvalForm.bmApprovalNote} onChange={(e) => setApprovalForm({ ...approvalForm, bmApprovalNote: e.target.value })} placeholder="Approval feedback, changes required, or deployment sign-off note..." style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setApprovalModalProj(null)} style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={savingApproval} style={{ padding: '7px 16px', borderRadius: '8px', border: 'none', background: '#059669', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                  {savingApproval ? 'Saving...' : 'Save Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
