import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function ManageAttendanceAccessModal({
  open,
  onClose,
  API_URL,
  branches = [],
  showToast,
  onSaved
}) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [roleGroup, setRoleGroup] = useState('all');
  const [draftMap, setDraftMap] = useState({});

  const loadList = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/hr-ops/attendance/access-list`);
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data.employees) ? data.employees : [];
        setEmployees(list);
        const map = {};
        list.forEach((e) => {
          map[e.hrId] = Boolean(e.canAccessAttendance);
        });
        setDraftMap(map);
      }
    } catch (err) {
      if (showToast) showToast('Failed to load employees list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadList();
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (branchFilter !== 'all' && String(e.branch || '').toLowerCase() !== branchFilter.toLowerCase()) return false;
      if (roleGroup === 'hr' && !['hr', 'wfh_hr'].includes(e.role)) return false;
      if (roleGroup === 'it' && e.role !== 'it_team') return false;
      if (roleGroup === 'tl' && e.role !== 'team_leader') return false;
      if (roleGroup === 'managers' && !['branch_manager', 'hr_manager', 'branch_operation_manager', 'branch_admin'].includes(e.role)) return false;
      if (roleGroup === 'ops' && !['branch_operation_manager', 'branch_admin', 'security'].includes(e.role)) return false;
      if (q) {
        return (
          String(e.name || '').toLowerCase().includes(q) ||
          String(e.referralCode || '').toLowerCase().includes(q) ||
          String(e.branch || '').toLowerCase().includes(q) ||
          String(e.designation || '').toLowerCase().includes(q) ||
          String(e.role || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [employees, branchFilter, roleGroup, search]);

  if (!open) return null;

  const enabledCount = Object.values(draftMap).filter(Boolean).length;

  const toggleOne = (hrId) => {
    setDraftMap((prev) => ({ ...prev, [hrId]: !prev[hrId] }));
  };

  const setFilteredValue = (val) => {
    setDraftMap((prev) => {
      const next = { ...prev };
      filtered.forEach((e) => {
        next[e.hrId] = val;
      });
      return next;
    });
  };

  const enableWithPastLogs = () => {
    setDraftMap((prev) => {
      const next = { ...prev };
      employees.forEach((e) => {
        if (e.logsCount > 0) next[e.hrId] = true;
      });
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates = employees.map((e) => ({
        hrId: e.hrId,
        canAccessAttendance: Boolean(draftMap[e.hrId])
      }));
      const res = await fetch(`${API_URL}/api/hr-ops/attendance/access`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save attendance access');
      if (showToast) showToast(`Attendance access updated (${enabledCount} employees enabled)!`, 'success');
      if (onSaved) await onSaved();
      onClose();
    } catch (err) {
      if (showToast) showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.72)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '16px'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '18px',
        width: '100%',
        maxWidth: '720px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 24px 50px rgba(15, 23, 42, 0.35)'
      }}>
        <div style={{
          padding: '1rem 1.25rem',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTopLeftRadius: '18px',
          borderTopRightRadius: '18px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 900, fontSize: '1.02rem' }}>
            <ShieldCheck size={19} />
            <span>Manage Attendance Access ({enabledCount} / {employees.length} Enabled)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: 'rgba(255,255,255,0.2)', color: '#fff', borderRadius: '8px', padding: '5px', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>
            Select which employees get Attendance Login &amp; Tracking access. Only selected employees will appear in the Attendance sheet on Web &amp; Mobile App.
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Search employee name, code, branch..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: '100%', padding: '8px 10px 8px 32px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <select
              value={roleGroup}
              onChange={(e) => setRoleGroup(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem', fontWeight: 700 }}
            >
              <option value="all">All Roles</option>
              <option value="hr">HR Team</option>
              <option value="tl">Team Leaders</option>
              <option value="managers">Managers</option>
              <option value="ops">Ops &amp; Security</option>
              <option value="it">IT Team</option>
            </select>

            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem', fontWeight: 700 }}
            >
              <option value="all">All Branches</option>
              {branches.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={enableWithPastLogs}
              style={{ padding: '6px 11px', borderRadius: '8px', border: '1px solid #86efac', background: '#f0fdf4', color: '#15803d', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}
            >
              ⚡ Enable Staff With Past Logs
            </button>
            <button
              type="button"
              onClick={() => setFilteredValue(true)}
              style={{ padding: '6px 11px', borderRadius: '8px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}
            >
              ✓ Select All ({filtered.length})
            </button>
            <button
              type="button"
              onClick={() => setFilteredValue(false)}
              style={{ padding: '6px 11px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}
            >
              ✕ Clear Filtered
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 1.25rem' }}>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>Loading employees...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontWeight: 600 }}>No matching employees found.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {filtered.map((emp) => {
                const enabled = Boolean(draftMap[emp.hrId]);
                return (
                  <div
                    key={emp.hrId}
                    onClick={() => toggleOne(emp.hrId)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      border: `1.5px solid ${enabled ? '#22c55e' : '#e2e8f0'}`,
                      background: enabled ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.9rem' }}>
                        {emp.name}
                        {emp.referralCode ? <span style={{ color: '#2563eb', fontSize: '0.78rem', marginLeft: '6px' }}>({emp.referralCode})</span> : null}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px', fontWeight: 600 }}>
                        {emp.designation} • {emp.branch || 'N/A'}
                        {emp.logsCount > 0 ? ` • 📊 ${emp.logsCount} attendance logs` : ' • No logs'}
                      </div>
                    </div>

                    <div style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      background: enabled ? '#16a34a' : '#e2e8f0',
                      color: enabled ? '#ffffff' : '#475569',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}>
                      {enabled && <CheckCircle2 size={13} />}
                      <span>{enabled ? 'Access ON' : 'OFF'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ padding: '12px 1.25rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            style={{ padding: '9px 20px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#ffffff', fontWeight: 900, cursor: 'pointer' }}
          >
            {saving ? 'Saving...' : `✅ Save Attendance Access (${enabledCount})`}
          </button>
        </div>
      </div>
    </div>
  );
}
