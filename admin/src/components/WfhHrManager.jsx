import React, { useState, useEffect, useMemo } from 'react';
import {
  Home, UserPlus, Search, MapPin, Mail, Phone, Award, Trash2, Edit2, X, RefreshCw, Users, CheckCircle2, FileText
} from 'lucide-react';

const DEFAULT_BRANCHES = ['Krishnagiri', 'Bengaluru', 'Chennai', 'Hosur', 'Salem', 'Other'];

const isClosedStatus = (s) => {
  const st = String(s || '').toLowerCase().trim();
  return ['selected', 'closed', 'joined', 'joined manipal', 'hired', 'converted'].includes(st);
};

export default function WfhHrManager({ API_URL, currentUser }) {
  const [wfhHrs, setWfhHrs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHr, setEditingHr] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '', branch: 'Krishnagiri' });
  const [customBranch, setCustomBranch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [hrsRes, appsRes] = await Promise.all([
        fetch(`${API_URL}/api/users/hr?role=wfh_hr`),
        fetch(`${API_URL}/api/applications`)
      ]);
      const hrsData = hrsRes.ok ? await hrsRes.json() : [];
      const appsData = appsRes.ok ? await appsRes.json() : [];
      setWfhHrs(Array.isArray(hrsData) ? hrsData : []);
      setApplications(Array.isArray(appsData) ? appsData : []);
    } catch (err) {
      console.error('Error loading WFH HRs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [API_URL]);

  const statsMap = useMemo(() => {
    const map = {};
    applications.forEach((app) => {
      if (app.status === 'Payment Pending') return;
      const code = String(app.referredBy || '').toLowerCase().trim();
      if (!code) return;
      if (!map[code]) map[code] = { applied: 0, closed: 0, incentive: 0 };
      map[code].applied += 1;
      if (isClosedStatus(app.status)) map[code].closed += 1;
      map[code].incentive += Number(app.incentiveAmount || 0);
    });
    return map;
  }, [applications]);

  const availableBranches = useMemo(() => {
    const set = new Set(['Krishnagiri', 'Bengaluru']);
    wfhHrs.forEach((h) => {
      if (h.branch && h.branch.trim()) set.add(h.branch.trim());
    });
    return Array.from(set);
  }, [wfhHrs]);

  const filteredHrs = useMemo(() => {
    const q = search.toLowerCase().trim();
    return wfhHrs.filter((h) => {
      const matchesBranch =
        branchFilter === 'all' ||
        String(h.branch || '').toLowerCase().trim() === branchFilter.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (h.name || '').toLowerCase().includes(q) ||
        (h.email || '').toLowerCase().includes(q) ||
        (h.mobile || '').includes(q) ||
        (h.referralCode || '').toLowerCase().includes(q) ||
        (h.branch || '').toLowerCase().includes(q);
      return matchesBranch && matchesSearch;
    });
  }, [wfhHrs, search, branchFilter]);

  const openCreateModal = () => {
    setEditingHr(null);
    setForm({
      name: '',
      email: '',
      mobile: '',
      password: '',
      branch: currentUser?.branch || 'Krishnagiri'
    });
    setCustomBranch('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (hr) => {
    setEditingHr(hr);
    const br = hr.branch || 'Krishnagiri';
    const isStandard = DEFAULT_BRANCHES.includes(br);
    setForm({
      name: hr.name || '',
      email: hr.email || '',
      mobile: hr.mobile || '',
      password: '',
      branch: isStandard ? br : 'Other'
    });
    setCustomBranch(isStandard ? '' : br);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccessMsg('');
    const finalBranch = form.branch === 'Other' ? (customBranch.trim() || 'Other') : form.branch;

    try {
      if (editingHr) {
        const res = await fetch(`${API_URL}/api/users/hr/${editingHr.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            mobile: form.mobile,
            branch: finalBranch,
            ...(form.password.trim() ? { password: form.password.trim() } : {})
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update WFH HR');
        setSuccessMsg(`Updated WFH HR "${data.name}" (${finalBranch})`);
      } else {
        const res = await fetch(`${API_URL}/api/users/hr`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            mobile: form.mobile,
            password: form.password,
            branch: finalBranch,
            role: 'wfh_hr',
            branchManagerId: currentUser?.role === 'branch_manager' ? currentUser.id : undefined,
            teamLeaderId: currentUser?.role === 'team_leader' ? currentUser.id : undefined
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create WFH HR');
        setSuccessMsg(`WFH HR "${data.name}" created for ${finalBranch}! Referral Code: ${data.referralCode}`);
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (hr) => {
    if (!window.confirm(`Remove Work From HR "${hr.name}"?`)) return;
    try {
      const res = await fetch(`${API_URL}/api/users/hr/${hr.id}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg(`Removed WFH HR "${hr.name}"`);
        fetchData();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to delete WFH HR');
      }
    } catch (err) {
      alert('Network error deleting WFH HR');
    }
  };

  const totalApplied = filteredHrs.reduce((s, h) => s + (statsMap[String(h.referralCode || '').toLowerCase()]?.applied || 0), 0);
  const totalClosed = filteredHrs.reduce((s, h) => s + (statsMap[String(h.referralCode || '').toLowerCase()]?.closed || 0), 0);

  return (
    <div style={{ padding: '0.25rem 0' }}>
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
        borderRadius: '16px',
        padding: '1.5rem',
        color: '#fff',
        marginBottom: '1.25rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: 'rgba(56,189,248,0.2)', padding: '10px', borderRadius: '12px' }}>
              <Home size={22} color="#38bdf8" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800 }}>Work From Home (WFH) HRs</h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#cbd5e1' }}>
                Manage remote WFH HRs across branches • Same HR incentives & tracking
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={fetchData}
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff',
              padding: '9px 14px',
              borderRadius: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 600,
              fontSize: '0.85rem'
            }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            onClick={openCreateModal}
            style={{
              background: '#2563eb',
              border: 'none',
              color: '#fff',
              padding: '10px 18px',
              borderRadius: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 700,
              fontSize: '0.88rem',
              boxShadow: '0 4px 12px rgba(37,99,235,0.35)'
            }}
          >
            <UserPlus size={16} /> Add WFH HR
          </button>
        </div>
      </div>

      {successMsg && (
        <div style={{
          background: '#ecfdf5',
          border: '1px solid #86efac',
          color: '#065f46',
          padding: '10px 14px',
          borderRadius: '10px',
          marginBottom: '1rem',
          fontSize: '0.88rem',
          fontWeight: 600,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>✅ {successMsg}</span>
          <button onClick={() => setSuccessMsg('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065f46' }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
        <div style={{ background: '#fff', padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Total WFH HRs</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{filteredHrs.length}</div>
        </div>
        <div style={{ background: '#fff', padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Total Applied</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>{totalApplied}</div>
        </div>
        <div style={{ background: '#fff', padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Total Closed / Selected</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>{totalClosed}</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{
        background: '#fff',
        padding: '1rem',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        marginBottom: '1.25rem',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '12px',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            onClick={() => setBranchFilter('all')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: '1px solid',
              borderColor: branchFilter === 'all' ? '#2563eb' : '#cbd5e1',
              background: branchFilter === 'all' ? '#2563eb' : '#f8fafc',
              color: branchFilter === 'all' ? '#fff' : '#475569',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            All Branches ({wfhHrs.length})
          </button>
          {availableBranches.map((br) => {
            const count = wfhHrs.filter((h) => String(h.branch || '').toLowerCase().trim() === br.toLowerCase().trim()).length;
            const active = branchFilter.toLowerCase() === br.toLowerCase();
            return (
              <button
                key={br}
                onClick={() => setBranchFilter(br)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  border: '1px solid',
                  borderColor: active ? '#2563eb' : '#cbd5e1',
                  background: active ? '#2563eb' : '#f8fafc',
                  color: active ? '#fff' : '#475569',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                🏢 {br} ({count})
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', minWidth: '240px', flex: '0 1 300px' }}>
          <Search size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search WFH HR, branch, code..."
            style={{
              width: '100%',
              padding: '8px 12px 8px 36px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* WFH HRs Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>Loading WFH HRs...</div>
      ) : filteredHrs.length === 0 ? (
        <div style={{
          background: '#fff',
          borderRadius: '14px',
          padding: '3rem 1.5rem',
          textAlign: 'center',
          border: '1px dashed #cbd5e1'
        }}>
          <Home size={40} color="#94a3b8" style={{ marginBottom: '10px' }} />
          <h3 style={{ margin: '0 0 6px 0', color: '#1e293b' }}>No Work From HRs Found</h3>
          <p style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.88rem' }}>
            Click "Add WFH HR" to create a Work From Home HR and assign their branch.
          </p>
          <button
            onClick={openCreateModal}
            style={{
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              padding: '9px 18px',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            + Add WFH HR
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '14px' }}>
          {filteredHrs.map((hr) => {
            const st = statsMap[String(hr.referralCode || '').toLowerCase().trim()] || { applied: 0, closed: 0, incentive: 0 };
            return (
              <div
                key={hr.id}
                style={{
                  background: '#fff',
                  borderRadius: '14px',
                  padding: '1.15rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 6px rgba(15,23,42,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.02rem', color: '#0f172a' }}>{hr.name}</span>
                      <span style={{
                        background: '#eff6ff',
                        color: '#1d4ed8',
                        border: '1px solid #bfdbfe',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '12px'
                      }}>
                        🏠 Work From HR
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                      <span style={{
                        background: '#fef3c7',
                        color: '#92400e',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '6px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <MapPin size={12} /> Branch: {hr.branch || 'Unassigned'}
                      </span>
                      <span style={{
                        background: '#f1f5f9',
                        color: '#334155',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '6px'
                      }}>
                        {hr.referralCode}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => openEditModal(hr)}
                      title="Edit WFH HR"
                      style={{
                        background: '#f1f5f9',
                        border: 'none',
                        padding: '6px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        color: '#334155'
                      }}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(hr)}
                      title="Delete WFH HR"
                      style={{
                        background: '#fee2e2',
                        border: 'none',
                        padding: '6px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        color: '#dc2626'
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.8rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Mail size={13} color="#64748b" /> {hr.email}
                  </div>
                  {hr.mobile && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Phone size={13} color="#64748b" /> {hr.mobile}
                    </div>
                  )}
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '8px',
                  background: '#f8fafc',
                  padding: '8px 10px',
                  borderRadius: '10px',
                  marginTop: '4px'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>Applied</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#2563eb' }}>{st.applied}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>Closed</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#16a34a' }}>{st.closed}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>Incentive</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>₹{st.incentive}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15,23,42,0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '1.5rem',
            width: '100%',
            maxWidth: '440px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                {editingHr ? 'Edit Work From HR' : 'Add New Work From HR'}
              </h3>
              <button onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            {error && (
              <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '8px 12px', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '12px' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter HR Name"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="wfh.hr@example.com"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>Mobile Number</label>
                <input
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="10-digit mobile"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Branch *
                </label>
                <select
                  value={form.branch}
                  onChange={(e) => setForm({ ...form, branch: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', background: '#fff' }}
                >
                  {DEFAULT_BRANCHES.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              {form.branch === 'Other' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>Custom Branch Name *</label>
                  <input
                    type="text"
                    required
                    value={customBranch}
                    onChange={(e) => setCustomBranch(e.target.value)}
                    placeholder="Enter branch name"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  {editingHr ? 'New Password (leave blank to keep current)' : 'Password *'}
                </label>
                <input
                  type="password"
                  required={!editingHr}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  {saving ? 'Saving...' : editingHr ? 'Update WFH HR' : 'Create WFH HR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
