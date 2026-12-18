import React, { useState, useEffect, useMemo } from 'react';
import {
  Code, FileText, Clock, DollarSign, Receipt, LayoutDashboard, Plus,
  CheckCircle2, ExternalLink, Copy, RefreshCw, X, Eye, LogOut, Trash2, Edit
} from 'lucide-react';
import HrAttendanceSalaryManager from './HrAttendanceSalaryManager';
import OfficeExpensesManager from './OfficeExpensesManager';
import QuickAttendanceBar from './QuickAttendanceBar';

const getCurrentMonthIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}`;
};

const getTodayDateIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${String(ist.getUTCDate()).padStart(2, '0')}`;
};

const REVIEW_BADGE = {
  Submitted: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  Reviewed: { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  'Needs Changes': { bg: '#fef3c7', color: '#b45309', border: '#fde68a' }
};

export default function ItTeamDashboard({ API_URL, currentUser, sidebarOpen, setSidebarOpen, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'daily_report' | 'attendance' | 'salary' | 'expenses'
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthIst());
  const [loading, setLoading] = useState(true);
  const [myProjects, setMyProjects] = useState([]);
  const [projectOptions, setProjectOptions] = useState([]);
  const [reports, setReports] = useState([]);
  const [attSummary, setAttSummary] = useState(null);
  const [salarySummary, setSalarySummary] = useState(null);
  const [toast, setToast] = useState({ type: '', text: '' });
  const [previewImg, setPreviewImg] = useState('');

  // Report Form State
  const [editingReport, setEditingReport] = useState(null);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportForm, setReportForm] = useState({
    date: getTodayDateIst(),
    projectName: '',
    customProject: '',
    taskStatus: 'In Progress',
    hoursWorked: '8',
    tasksCompleted: '',
    blockers: '',
    demoOrCommitLink: '',
    proofImage: ''
  });

  // Project Status Modal
  const [editingProj, setEditingProj] = useState(null);
  const [savingProj, setSavingProj] = useState(false);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 4000);
  };

  const loadItData = async () => {
    try {
      setLoading(true);
      const uid = currentUser?.id || currentUser?._id;
      const [projRes, repRes, attRes, salRes] = await Promise.all([
        fetch(`${API_URL}/api/it-team/projects?itUserId=${encodeURIComponent(uid)}&memberName=${encodeURIComponent(currentUser?.name || '')}&branch=${encodeURIComponent(currentUser?.branch || '')}`).catch(() => null),
        fetch(`${API_URL}/api/it-team/reports?month=${selectedMonth}&itUserId=${encodeURIComponent(uid)}`).catch(() => null),
        fetch(`${API_URL}/api/hr-ops/attendance/status?hrId=${encodeURIComponent(uid)}&month=${selectedMonth}`).catch(() => null),
        fetch(`${API_URL}/api/hr-ops/salary/calculate?month=${selectedMonth}&hrId=${encodeURIComponent(uid)}`).catch(() => null)
      ]);

      if (projRes && projRes.ok) {
        const pData = await projRes.json();
        setMyProjects(pData.myProjects || []);
        const opts = pData.projectOptions || [];
        setProjectOptions(opts);
        setReportForm((prev) => ({
          ...prev,
          projectName: prev.projectName || opts[0] || 'General IT Work'
        }));
      }
      if (repRes && repRes.ok) {
        const rData = await repRes.json();
        setReports(rData.reports || []);
      }
      if (attRes && attRes.ok) {
        setAttSummary(await attRes.json());
      }
      if (salRes && salRes.ok) {
        const sData = await salRes.json();
        setSalarySummary(sData?.records?.[0] || null);
      }
    } catch (err) {
      console.error('Error loading IT Team dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItData();
    const onAttUpdate = () => loadItData();
    window.addEventListener('fic-attendance-updated', onAttUpdate);
    return () => window.removeEventListener('fic-attendance-updated', onAttUpdate);
  }, [selectedMonth, currentUser?.id]);

  const handleFileProof = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setReportForm((p) => ({ ...p, proofImage: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    const resolvedProj = reportForm.projectName === '__CUSTOM__' ? reportForm.customProject : reportForm.projectName;
    if (!resolvedProj?.trim() || !reportForm.tasksCompleted.trim()) {
      showToast('error', 'Please select Project Name and enter Tasks Completed.');
      return;
    }
    setSubmittingReport(true);
    try {
      const url = editingReport
        ? `${API_URL}/api/it-team/reports/${editingReport.id || editingReport._id}`
        : `${API_URL}/api/it-team/reports`;
      const method = editingReport ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itUserId: currentUser?.id || currentUser?._id,
          itUserName: currentUser?.name,
          designation: currentUser?.designation || 'Developer',
          employeeCode: currentUser?.referralCode || '',
          branch: currentUser?.branch || 'Krishnagiri',
          date: reportForm.date,
          projectName: resolvedProj.trim(),
          taskStatus: reportForm.taskStatus,
          hoursWorked: Number(reportForm.hoursWorked) || 8,
          tasksCompleted: reportForm.tasksCompleted.trim(),
          blockers: reportForm.blockers.trim(),
          demoOrCommitLink: reportForm.demoOrCommitLink.trim(),
          proofImage: reportForm.proofImage
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit report');
      setEditingReport(null);
      setReportForm({
        date: getTodayDateIst(),
        projectName: projectOptions[0] || 'General IT Work',
        customProject: '',
        taskStatus: 'In Progress',
        hoursWorked: '8',
        tasksCompleted: '',
        blockers: '',
        demoOrCommitLink: '',
        proofImage: ''
      });
      showToast('success', editingReport ? 'IT Daily Report updated!' : 'IT Daily Report submitted!');
      window.dispatchEvent(new Event('fic-attendance-updated'));
      await loadItData();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleCopyWhatsAppReport = (rep) => {
    const r = rep || {
      date: reportForm.date,
      itUserName: currentUser?.name,
      designation: currentUser?.designation || 'IT Team',
      branch: currentUser?.branch || '',
      projectName: reportForm.projectName === '__CUSTOM__' ? reportForm.customProject : reportForm.projectName,
      taskStatus: reportForm.taskStatus,
      tasksCompleted: reportForm.tasksCompleted,
      demoOrCommitLink: reportForm.demoOrCommitLink
    };
    const msg = [
      `💻 *IT DAILY WORK REPORT*`,
      `📅 Date: ${r.date}`,
      `👤 Name: ${r.itUserName} (${r.designation || 'IT'})`,
      r.branch ? `📍 Branch: ${r.branch}` : '',
      `📁 Project: ${r.projectName} [${r.taskStatus}]`,
      `✅ *Tasks Completed:*\n${r.tasksCompleted || '-'}`,
      r.demoOrCommitLink ? `🔗 Link: ${r.demoOrCommitLink}` : ''
    ].filter(Boolean).join('\n');
    navigator.clipboard.writeText(msg).then(() => showToast('success', 'Formatted report copied for WhatsApp!'));
  };

  const handleSaveProjectStatus = async (e) => {
    e.preventDefault();
    if (!editingProj) return;
    setSavingProj(true);
    try {
      const res = await fetch(`${API_URL}/api/it-team/projects/${editingProj.id || editingProj._id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editingProj.status,
          projectLink: editingProj.projectLink,
          notes: editingProj.notes
        })
      });
      if (!res.ok) throw new Error('Failed to update project');
      setEditingProj(null);
      showToast('success', 'Project status updated!');
      await loadItData();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSavingProj(false);
    }
  };

  const todaySubmitted = useMemo(() => {
    const today = getTodayDateIst();
    return reports.some((r) => r.date === today);
  }, [reports]);

  return (
    <div className="admin-layout">
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen && setSidebarOpen(false)} />}

      <aside className={`admin-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div style={{ padding: '0 8px 1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '0.75rem' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            💻 IT TEAM PORTAL
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 800, color: '#ffffff', marginTop: '4px' }}>
            {currentUser?.name}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            {currentUser?.designation || 'IT Developer'} • {currentUser?.branch || 'FIC'}
          </div>
          {currentUser?.referralCode && (
            <div style={{ display: 'inline-block', marginTop: '6px', background: 'rgba(56,189,248,0.18)', color: '#7dd3fc', padding: '2px 8px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: 700 }}>
              {currentUser.referralCode}
            </div>
          )}
        </div>

        <button className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => { setActiveTab('overview'); setSidebarOpen && setSidebarOpen(false); }}>
          <LayoutDashboard size={18} /> <span>Overview & Projects</span>
        </button>

        <button
          className={`nav-item ${activeTab === 'daily_report' ? 'active' : ''}`}
          onClick={() => { setActiveTab('daily_report'); setSidebarOpen && setSidebarOpen(false); }}
          style={{
            background: activeTab === 'daily_report' ? 'rgba(37, 99, 235, 0.16)' : undefined,
            color: activeTab === 'daily_report' ? '#60a5fa' : undefined,
            fontWeight: activeTab === 'daily_report' ? 700 : undefined
          }}
        >
          <FileText size={18} /> <span>IT Daily Report 📝</span>
        </button>

        <button className={`nav-item ${activeTab === 'attendance' ? 'active' : ''}`} onClick={() => { setActiveTab('attendance'); setSidebarOpen && setSidebarOpen(false); }}>
          <Clock size={18} /> <span>Login / Attendance ⏰</span>
        </button>

        <button className={`nav-item ${activeTab === 'salary' ? 'active' : ''}`} onClick={() => { setActiveTab('salary'); setSidebarOpen && setSidebarOpen(false); }}>
          <DollarSign size={18} /> <span>Salary Calculation 💰</span>
        </button>

        <button className={`nav-item ${activeTab === 'expenses' ? 'active' : ''}`} onClick={() => { setActiveTab('expenses'); setSidebarOpen && setSidebarOpen(false); }}>
          <Receipt size={18} /> <span>Office Expenses 🧾</span>
        </button>

        {onLogout && (
          <button
            className="nav-item logout-nav-item"
            onClick={() => { setSidebarOpen && setSidebarOpen(false); onLogout(); }}
            style={{ marginTop: '1.25rem', color: '#f87171', fontWeight: 700 }}
          >
            <LogOut size={18} /> <span>Logout</span>
          </button>
        )}
      </aside>

      <main className="admin-main" style={{ padding: '1.5rem' }}>
        {activeTab === 'overview' && (
          <QuickAttendanceBar
            API_URL={API_URL}
            currentUser={currentUser}
            showToast={(msg, type = 'success') => {
              setToast({ type, text: msg });
              setTimeout(() => setToast({ type: '', text: '' }), 3500);
            }}
            onOpenFullAttendance={() => setActiveTab('attendance')}
          />
        )}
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

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div>
            <div style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
              borderRadius: '16px',
              padding: '1.5rem',
              color: '#ffffff',
              marginBottom: '1.25rem',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '14px'
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900 }}>Welcome, {currentUser?.name} 👋</h2>
                <div style={{ color: '#bfdbfe', fontSize: '0.88rem', marginTop: '4px' }}>
                  {currentUser?.designation || 'IT Team Member'} • Branch: {currentUser?.branch || 'Main'} • {getTodayDateIst()}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('daily_report')}
                  style={{ padding: '10px 16px', borderRadius: '10px', border: 'none', background: '#22c55e', color: '#052e16', fontWeight: 900, cursor: 'pointer' }}
                >
                  {todaySubmitted ? '✅ Today Report Submitted' : '📝 Submit Today Daily Report'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('attendance')}
                  style={{ padding: '10px 16px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.14)', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
                >
                  {attSummary?.checkedIn ? '🟢 Checked In' : (attSummary?.checkedOut || attSummary?.todayRecord?.checkOutAt) ? '🔴 Checked Out' : '📸 Login / Attendance'}
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '1.5rem' }}>
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem' }}>
                <div style={{ fontSize: '0.78rem', color: '#1d4ed8', fontWeight: 700 }}>Assigned Projects</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#1e3a8a' }}>{myProjects.length}</div>
              </div>
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1rem', cursor: 'pointer' }} onClick={() => setActiveTab('daily_report')}>
                <div style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 700 }}>Daily Reports ({selectedMonth})</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#065f46' }}>{reports.length}</div>
              </div>
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '1rem', cursor: 'pointer' }} onClick={() => setActiveTab('attendance')}>
                <div style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 700 }}>Present Days ({selectedMonth})</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#92400e' }}>{attSummary?.summary?.effectiveDays || 0}</div>
              </div>
              <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '12px', padding: '1rem', cursor: 'pointer' }} onClick={() => setActiveTab('salary')}>
                <div style={{ fontSize: '0.78rem', color: '#6d28d9', fontWeight: 700 }}>Est. Net Salary</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#4c1d95' }}>₹{(salarySummary?.netSalary || 0).toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>💻 My Assigned IT Projects</h3>
                <button type="button" onClick={loadItData} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer' }}>
                  <RefreshCw size={15} />
                </button>
              </div>
              {myProjects.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8' }}>
                  No specific project assigned under your name yet. You can still submit Daily Reports for any project in the <strong>IT Daily Report</strong> tab!
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
                  {myProjects.map((p, idx) => (
                    <div key={p.id || idx} style={{ padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <strong style={{ color: '#0f172a', fontSize: '1rem' }}>{p.projectName}</strong>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '2px 8px', borderRadius: '12px', background: p.status === 'Completed' ? '#dcfce7' : '#dbeafe', color: p.status === 'Completed' ? '#15803d' : '#1d4ed8' }}>
                          {p.status || 'In Progress'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: '6px' }}>{p.memberRole} • Deadline: {p.deadline || 'N/A'}</div>
                      {p.description && <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '8px' }}>{p.description}</div>}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {p.projectLink && (
                          <a href={p.projectLink} target="_blank" rel="noreferrer" style={{ fontSize: '0.76rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>🔗 Open Link</a>
                        )}
                        <button type="button" onClick={() => setEditingProj({ ...p })} style={{ padding: '4px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
                          Update Status
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* DAILY REPORT TAB */}
        {activeTab === 'daily_report' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  📝 {editingReport ? 'Edit IT Daily Report' : 'Submit IT Daily Work Report'}
                </h2>
                <button type="button" onClick={() => handleCopyWhatsAppReport(null)} style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #16a34a', background: '#ecfdf5', color: '#15803d', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Copy size={14} /> Copy for WhatsApp
                </button>
              </div>

              <form onSubmit={handleSubmitReport} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Date *</label>
                    <input type="date" required value={reportForm.date} onChange={(e) => setReportForm({ ...reportForm, date: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Project Name *</label>
                    <select value={reportForm.projectName} onChange={(e) => setReportForm({ ...reportForm, projectName: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
                      {projectOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                      <option value="General IT Work">General IT Work</option>
                      <option value="__CUSTOM__">+ Enter Custom Project</option>
                    </select>
                  </div>
                  {reportForm.projectName === '__CUSTOM__' && (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Custom Project Name *</label>
                      <input type="text" required value={reportForm.customProject} onChange={(e) => setReportForm({ ...reportForm, customProject: e.target.value })} placeholder="Project name..." style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                    </div>
                  )}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Task Status</label>
                    <select value={reportForm.taskStatus} onChange={(e) => setReportForm({ ...reportForm, taskStatus: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
                      <option value="In Progress">In Progress</option>
                      <option value="Testing">Testing</option>
                      <option value="Completed">Completed</option>
                      <option value="Blocked">Blocked</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Tasks Completed Today *</label>
                  <textarea rows={3} required value={reportForm.tasksCompleted} onChange={(e) => setReportForm({ ...reportForm, tasksCompleted: e.target.value })} placeholder="List features built, bugs fixed, APIs updated..." style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Git Commit / Demo URL (Optional)</label>
                  <input type="text" value={reportForm.demoOrCommitLink} onChange={(e) => setReportForm({ ...reportForm, demoOrCommitLink: e.target.value })} placeholder="https://..." style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" disabled={submittingReport} style={{ padding: '11px 20px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                    {submittingReport ? 'Submitting...' : (editingReport ? 'Update Daily Report' : '✅ Submit Daily Report')}
                  </button>
                  {editingReport && (
                    <button type="button" onClick={() => setEditingReport(null)} style={{ padding: '11px 16px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Report History */}
            <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#0f172a' }}>My Submitted Daily Reports ({reports.length})</strong>
                <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }} />
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '10px 12px', width: '50px' }}>S.No</th>
                      <th style={{ padding: '10px 12px' }}>Date</th>
                      <th style={{ padding: '10px 12px' }}>Project & Status</th>
                      <th style={{ padding: '10px 12px' }}>Tasks Completed</th>
                      <th style={{ padding: '10px 12px' }}>Link</th>
                      <th style={{ padding: '10px 12px' }}>Review</th>
                      <th style={{ padding: '10px 12px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.length === 0 ? (
                      <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No daily reports submitted for {selectedMonth}.</td></tr>
                    ) : (
                      reports.map((r, idx) => {
                        const rb = REVIEW_BADGE[r.reviewStatus] || REVIEW_BADGE.Submitted;
                        return (
                          <tr key={r.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                            <td style={{ padding: '10px 12px', fontWeight: 700 }}>{r.date}</td>
                            <td style={{ padding: '10px 12px' }}>
                              <div style={{ fontWeight: 700 }}>{r.projectName}</div>
                              <div style={{ fontSize: '0.74rem', color: '#2563eb' }}>{r.taskStatus}</div>
                            </td>
                            <td style={{ padding: '10px 12px', maxWidth: '300px', whiteSpace: 'pre-wrap' }}>
                              {r.tasksCompleted}
                              {r.adminFeedback && <div style={{ marginTop: '4px', fontSize: '0.76rem', color: '#047857', fontWeight: 700 }}>Admin Feedback: {r.adminFeedback}</div>}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              {r.demoOrCommitLink ? <a href={r.demoOrCommitLink} target="_blank" rel="noreferrer" style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 700 }}>🔗 Open</a> : <span style={{ color: '#cbd5e1' }}>—</span>}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <span style={{ padding: '3px 9px', borderRadius: '14px', fontSize: '0.73rem', fontWeight: 700, background: rb.bg, color: rb.color, border: `1px solid ${rb.border}` }}>
                                {r.reviewStatus || 'Submitted'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button type="button" onClick={() => handleCopyWhatsAppReport(r)} style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.74rem', cursor: 'pointer' }} title="Copy WhatsApp"><Copy size={13} /></button>
                                <button type="button" onClick={() => {
                                  setEditingReport(r);
                                  setReportForm({
                                    date: r.date,
                                    projectName: projectOptions.includes(r.projectName) ? r.projectName : '__CUSTOM__',
                                    customProject: projectOptions.includes(r.projectName) ? '' : r.projectName,
                                    taskStatus: r.taskStatus || 'In Progress',
                                    hoursWorked: String(r.hoursWorked || 8),
                                    tasksCompleted: r.tasksCompleted || '',
                                    blockers: '',
                                    demoOrCommitLink: r.demoOrCommitLink || '',
                                    proofImage: ''
                                  });
                                }} style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }} title="Edit"><Edit size={13} /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {(activeTab === 'attendance' || activeTab === 'salary') && (
          <HrAttendanceSalaryManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="it_team"
            defaultSection={activeTab}
          />
        )}

        {activeTab === 'expenses' && (
          <OfficeExpensesManager
            API_URL={API_URL}
            currentUser={currentUser}
            userRole="it_team"
            branch={currentUser?.branch || ''}
          />
        )}
      </main>

      {/* Update Project Modal */}
      {editingProj && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '420px', width: '100%', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>Update Project • {editingProj.projectName}</h3>
              <button type="button" onClick={() => setEditingProj(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveProjectStatus} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <select value={editingProj.status || 'In Progress'} onChange={(e) => setEditingProj({ ...editingProj, status: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
                <option value="In Progress">In Progress</option>
                <option value="Testing">Testing</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
              </select>
              <input type="text" value={editingProj.projectLink || ''} onChange={(e) => setEditingProj({ ...editingProj, projectLink: e.target.value })} placeholder="Project Live / Git URL" style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <textarea rows={2} value={editingProj.notes || ''} onChange={(e) => setEditingProj({ ...editingProj, notes: e.target.value })} placeholder="Notes..." style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <button type="submit" disabled={savingProj} style={{ padding: '10px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                {savingProj ? 'Saving...' : 'Save Status'}
              </button>
            </form>
          </div>
        </div>
      )}

      {previewImg && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setPreviewImg('')}>
          <div style={{ background: '#fff', borderRadius: '14px', padding: '1rem', maxWidth: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <img src={previewImg} alt="Proof" style={{ maxWidth: '100%', maxHeight: '75vh', borderRadius: '8px' }} />
          </div>
        </div>
      )}
    </div>
  );
}
