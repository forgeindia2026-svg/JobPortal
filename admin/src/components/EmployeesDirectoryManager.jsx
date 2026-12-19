import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users, Plus, Search, Edit, Trash2, Building2, Mail, Phone, Shield, X, RefreshCw, Briefcase
} from 'lucide-react';

export const EMPLOYEE_ROLE_META = [
  { id: 'hr', label: 'HR', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', icon: '👤', defaultDesig: 'HR Executive' },
  { id: 'wfh_hr', label: 'WFH HR', color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4', icon: '🏠', defaultDesig: 'WFH HR Executive' },
  { id: 'it_team', label: 'IT', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', icon: '💻', defaultDesig: 'Software Developer' },
  { id: 'branch_manager', label: 'Branch Manager', color: '#b45309', bg: '#fef3c7', border: '#fde68a', icon: '👔', defaultDesig: 'Branch Manager' },
  { id: 'branch_operation_manager', label: 'Branch Operation Manager', color: '#4338ca', bg: '#eef2ff', border: '#c7d2fe', icon: '⚙️', defaultDesig: 'Branch Operation Manager' },
  { id: 'branch_admin', label: 'Branch Admin', color: '#047857', bg: '#ecfdf5', border: '#a7f3d0', icon: '🏢', defaultDesig: 'Branch Admin' },
  { id: 'security', label: 'Security', color: '#334155', bg: '#f1f5f9', border: '#cbd5e1', icon: '🛡️', defaultDesig: 'Security Officer' },
  { id: 'hr_manager', label: 'HR Manager', color: '#be185d', bg: '#fdf2f8', border: '#fbcfe8', icon: '👑', defaultDesig: 'HR Manager' },
  { id: 'team_leader', label: 'Team Leader', color: '#0284c7', bg: '#e0f2fe', border: '#bae6fd', icon: '⭐', defaultDesig: 'Team Leader' },
];

const BRANCH_SUGGESTIONS = ['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Chennai', 'Work From Home'];

const getRoleMeta = (roleId) =>
  EMPLOYEE_ROLE_META.find((r) => r.id === String(roleId || '').toLowerCase().trim()) || {
    id: roleId,
    label: roleId || 'Employee',
    color: '#475569',
    bg: '#f8fafc',
    border: '#cbd5e1',
    icon: '👤',
    defaultDesig: 'Employee',
  };

export default function EmployeesDirectoryManager({ API_URL, onDataChanged }) {
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState({ total: 0, byBranch: {}, byRole: {} });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [branchFilter, setBranchFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    role: 'hr',
    branch: 'Krishnagiri',
    customBranch: '',
    designation: 'HR Executive',
    baseSalary: '',
    hrPayType: 'training',
    canAccessAttendance: false,
  });

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/users/employees`);
      if (res.ok) {
        const data = await res.json();
        setEmployees(Array.isArray(data.employees) ? data.employees : []);
        setSummary(data.summary || { total: 0, byBranch: {}, byRole: {} });
      }
    } catch (err) {
      console.error('Error loading employees:', err);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const branchEntries = useMemo(() => {
    const entries = Object.entries(summary.byBranch || {});
    return entries.sort((a, b) => b[1] - a[1]);
  }, [summary]);

  const availableBranches = useMemo(() => {
    const set = new Set([...BRANCH_SUGGESTIONS, ...Object.keys(summary.byBranch || {})]);
    return Array.from(set).filter(Boolean);
  }, [summary]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (branchFilter !== 'all' && String(emp.branch || '').toLowerCase() !== branchFilter.toLowerCase()) {
        return false;
      }
      if (roleFilter !== 'all' && String(emp.role || '').toLowerCase() !== roleFilter.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const hit =
          String(emp.name || '').toLowerCase().includes(q) ||
          String(emp.email || '').toLowerCase().includes(q) ||
          String(emp.mobile || '').toLowerCase().includes(q) ||
          String(emp.referralCode || '').toLowerCase().includes(q) ||
          String(emp.branch || '').toLowerCase().includes(q) ||
          String(emp.designation || '').toLowerCase().includes(q) ||
          getRoleMeta(emp.role).label.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [employees, branchFilter, roleFilter, searchQuery]);

  const openAddModal = () => {
    setEditingEmp(null);
    setFormError('');
    setForm({
      name: '',
      email: '',
      mobile: '',
      password: '',
      role: roleFilter !== 'all' ? roleFilter : 'hr',
      branch: branchFilter !== 'all' ? branchFilter : 'Krishnagiri',
      customBranch: '',
      designation: getRoleMeta(roleFilter !== 'all' ? roleFilter : 'hr').defaultDesig,
      baseSalary: '',
      hrPayType: 'training',
      canAccessAttendance: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (emp) => {
    const knownBranch = availableBranches.find(
      (b) => b.toLowerCase() === String(emp.branch || '').toLowerCase()
    );
    setEditingEmp(emp);
    setFormError('');
    setForm({
      name: emp.name || '',
      email: emp.email || '',
      mobile: emp.mobile || '',
      password: '',
      role: emp.role || 'hr',
      branch: knownBranch || '__CUSTOM__',
      customBranch: knownBranch ? '' : (emp.branch || ''),
      designation: emp.designation || getRoleMeta(emp.role).defaultDesig,
      baseSalary: emp.baseSalary ? String(emp.baseSalary) : '',
      hrPayType: emp.hrPayType === 'salary' ? 'salary' : 'training',
      canAccessAttendance: Boolean(emp.canAccessAttendance),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    const resolvedBranch = form.branch === '__CUSTOM__' ? form.customBranch.trim() : form.branch;
    if (!form.name.trim() || !form.email.trim()) {
      setFormError('Name and Email are required.');
      return;
    }
    if (!editingEmp && !form.password.trim()) {
      setFormError('Password is required for a new employee.');
      return;
    }
    if (!resolvedBranch) {
      setFormError('Please select or enter a branch.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        role: form.role,
        branch: resolvedBranch,
        designation: form.designation.trim() || getRoleMeta(form.role).defaultDesig,
        baseSalary: Number(form.baseSalary) || 0,
        hrPayType: ['hr', 'wfh_hr'].includes(form.role) ? form.hrPayType : 'salary',
        canAccessAttendance: Boolean(form.canAccessAttendance),
      };
      if (form.password.trim()) payload.password = form.password.trim();

      const url = editingEmp
        ? `${API_URL}/api/users/employees/${editingEmp.id}`
        : `${API_URL}/api/users/employees`;
      const method = editingEmp ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save employee');
      }
      setModalOpen(false);
      await loadEmployees();
      if (typeof onDataChanged === 'function') onDataChanged();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(`Remove employee "${emp.name}" (${getRoleMeta(emp.role).label})?`)) return;
    try {
      const res = await fetch(`${API_URL}/api/users/employees/${emp.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to delete employee');
      }
      await loadEmployees();
      if (typeof onDataChanged === 'function') onDataChanged();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleAttendanceAccess = async (emp) => {
    const nextVal = !emp.canAccessAttendance;
    try {
      const res = await fetch(`${API_URL}/api/users/employees/${emp.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ canAccessAttendance: nextVal }),
      });
      if (!res.ok) throw new Error('Failed to update attendance access');
      setEmployees((prev) => prev.map((e) => (e.id === emp.id ? { ...e, canAccessAttendance: nextVal } : e)));
      if (typeof onDataChanged === 'function') onDataChanged();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div>
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={24} color="#2563eb" /> All Employees Directory ({summary.total})
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '4px 0 0 0' }}>
            Add & manage all staff across every branch & role — HR, IT, Branch Manager, Branch Operation Manager, Branch Admin, Security, HR Manager & Team Leader.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={loadEmployees}
            style={{ padding: '9px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            type="button"
            onClick={openAddModal}
            style={{ padding: '10px 18px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#fff', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 4px 12px rgba(37, 99, 235, 0.28)' }}
          >
            <Plus size={18} /> Add Employee
          </button>
        </div>
      </div>

      {/* Branch Count Summary Cards */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px', marginBottom: '12px' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Building2 size={14} color="#2563eb" /> Branch-wise Employee Strength
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setBranchFilter('all')}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: branchFilter === 'all' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
              background: branchFilter === 'all' ? '#0f172a' : '#f8fafc',
              color: branchFilter === 'all' ? '#fff' : '#334155',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            🌐 All Branches ({summary.total})
          </button>
          {branchEntries.map(([bName, bCount]) => {
            const active = branchFilter.toLowerCase() === bName.toLowerCase();
            return (
              <button
                key={bName}
                type="button"
                onClick={() => setBranchFilter(bName)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: active ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                  background: active ? '#eff6ff' : '#ffffff',
                  color: active ? '#1d4ed8' : '#0f172a',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                📍 {bName} <span style={{ marginLeft: '4px', padding: '1px 7px', borderRadius: '999px', background: active ? '#dbeafe' : '#f1f5f9', fontSize: '0.78rem', fontWeight: 800 }}>{bCount}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Role Filter Pills + Search */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '12px' }}>
          <button
            type="button"
            onClick={() => setRoleFilter('all')}
            style={{
              padding: '6px 12px',
              borderRadius: '999px',
              border: roleFilter === 'all' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
              background: roleFilter === 'all' ? '#0f172a' : '#f8fafc',
              color: roleFilter === 'all' ? '#fff' : '#475569',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            All Roles ({summary.total})
          </button>
          {EMPLOYEE_ROLE_META.map((rm) => {
            const cnt = summary.byRole?.[rm.id] || 0;
            const active = roleFilter === rm.id;
            return (
              <button
                key={rm.id}
                type="button"
                onClick={() => setRoleFilter(rm.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: `1.5px solid ${active ? rm.color : '#e2e8f0'}`,
                  background: active ? rm.bg : '#ffffff',
                  color: active ? rm.color : '#475569',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                {rm.icon} {rm.label} ({cnt})
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative' }}>
          <Search size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by employee name, code (HR-/IT-/BOM-/SEC-), email, phone, branch or role..."
            style={{ width: '100%', padding: '10px 12px 10px 38px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      {/* Employees Table */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>Loading employees...</div>
        ) : filteredEmployees.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>👥</div>
            <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>No employees match the current filters</div>
            <div style={{ fontSize: '0.86rem' }}>Try clearing search/filters or click &quot;+ Add Employee&quot;.</div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '820px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', fontSize: '0.76rem', color: '#64748b', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 14px' }}>#</th>
                  <th style={{ padding: '12px 14px' }}>Employee &amp; Code</th>
                  <th style={{ padding: '12px 14px' }}>Role &amp; Designation</th>
                  <th style={{ padding: '12px 14px' }}>Branch</th>
                  <th style={{ padding: '12px 14px' }}>Contact</th>
                  <th style={{ padding: '12px 14px' }}>Salary / Pay Mode</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp, idx) => {
                  const rm = getRoleMeta(emp.role);
                  return (
                    <tr key={emp.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{emp.name}</div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#2563eb' }}>{emp.referralCode || emp.id}</div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          background: rm.bg,
                          color: rm.color,
                          border: `1px solid ${rm.border}`,
                          fontWeight: 800,
                          fontSize: '0.78rem',
                        }}>
                          {rm.icon} {rm.label}
                        </span>
                        {emp.designation && emp.designation !== rm.label && (
                          <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '3px' }}>{emp.designation}</div>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ padding: '4px 10px', borderRadius: '8px', background: '#f1f5f9', color: '#0f172a', fontWeight: 700, fontSize: '0.82rem' }}>
                          📍 {emp.branch || 'Krishnagiri'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '0.84rem', color: '#334155' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Mail size={13} color="#64748b" /> {emp.email}</div>
                        {emp.mobile && <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}><Phone size={13} color="#64748b" /> {emp.mobile}</div>}
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '0.84rem' }}>
                        <div style={{ fontWeight: 800, color: '#047857' }}>₹{(Number(emp.baseSalary) || 0).toLocaleString('en-IN')}</div>
                        {['hr', 'wfh_hr'].includes(emp.role) && (
                          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                            {emp.hrPayType === 'salary' ? '💰 Salary HR' : '🎓 Training HR'}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleAttendanceAccess(emp)}
                            title={emp.canAccessAttendance ? 'Click to revoke Attendance Access' : 'Click to grant Attendance Access'}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '8px',
                              border: `1px solid ${emp.canAccessAttendance ? '#86efac' : '#cbd5e1'}`,
                              background: emp.canAccessAttendance ? '#dcfce7' : '#f8fafc',
                              color: emp.canAccessAttendance ? '#15803d' : '#64748b',
                              cursor: 'pointer',
                              fontWeight: 800,
                              fontSize: '0.76rem'
                            }}
                          >
                            {emp.canAccessAttendance ? '📅 Attendance ✓' : '📅 Attendance Off'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(emp)}
                            title="Edit Employee"
                            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700, fontSize: '0.78rem' }}
                          >
                            <Edit size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(emp)}
                            title="Delete Employee"
                            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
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
        )}
      </div>

      {/* Add / Edit Employee Modal */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.58)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '540px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '22px', boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Briefcase size={20} color="#2563eb" />
                {editingEmp ? `Edit Employee: ${editingEmp.name}` : 'Add New Employee'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 12px', borderRadius: '10px', marginBottom: '14px', fontSize: '0.86rem', fontWeight: 700 }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>
                  <Shield size={13} style={{ verticalAlign: 'middle' }} /> Employee Role *
                </label>
                <select
                  value={form.role}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      role: nextRole,
                      designation: getRoleMeta(nextRole).defaultDesig,
                      branch: nextRole === 'wfh_hr' ? 'Work From Home' : (prev.branch === 'Work From Home' ? 'Krishnagiri' : prev.branch),
                    }));
                  }}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.92rem' }}
                >
                  {EMPLOYEE_ROLE_META.map((rm) => (
                    <option key={rm.id} value={rm.id}>{rm.icon} {rm.label}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Employee name"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>Mobile Number</label>
                  <input
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
                    placeholder="10-digit mobile"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="name@forgeindiaconnect.in"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>
                    {editingEmp ? 'New Password (optional)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    required={!editingEmp}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder={editingEmp ? 'Leave blank to keep' : 'Set login password'}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>Branch *</label>
                  <select
                    value={form.branch}
                    onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 600 }}
                  >
                    {availableBranches.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                    <option value="__CUSTOM__">+ Other Branch...</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>Designation</label>
                  <input
                    type="text"
                    value={form.designation}
                    onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
                    placeholder="e.g. Full Stack Developer"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {form.branch === '__CUSTOM__' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>Custom Branch Name *</label>
                  <input
                    type="text"
                    value={form.customBranch}
                    onChange={(e) => setForm((p) => ({ ...p, customBranch: e.target.value }))}
                    placeholder="Enter branch city/name"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: ['hr', 'wfh_hr'].includes(form.role) ? '1fr 1fr' : '1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>Monthly Base Salary (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.baseSalary}
                    onChange={(e) => setForm((p) => ({ ...p, baseSalary: e.target.value }))}
                    placeholder="0"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
                {['hr', 'wfh_hr'].includes(form.role) && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>HR Pay Mode</label>
                    <select
                      value={form.hrPayType}
                      onChange={(e) => setForm((p) => ({ ...p, hrPayType: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 600 }}
                    >
                      <option value="training">🎓 Training HR (Incentives)</option>
                      <option value="salary">💰 Salary HR (Fixed Pay)</option>
                    </select>
                  </div>
                )}
              </div>

              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: '10px',
                border: `1.5px solid ${form.canAccessAttendance ? '#22c55e' : '#e2e8f0'}`,
                background: form.canAccessAttendance ? '#f0fdf4' : '#f8fafc',
                cursor: 'pointer',
                fontSize: '0.86rem',
                fontWeight: 700,
                color: form.canAccessAttendance ? '#15803d' : '#334155'
              }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.canAccessAttendance)}
                  onChange={(e) => setForm((p) => ({ ...p, canAccessAttendance: e.target.checked }))}
                />
                <span>📅 Grant Attendance Access (Show in Attendance Sheet &amp; Allow Login)</span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{ padding: '10px 18px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: '10px 22px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
                >
                  {saving ? 'Saving...' : editingEmp ? 'Save Changes' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
