import React, { useState, useEffect, useMemo } from 'react';
import {
  Package, Plus, Edit, Trash2, Search, RefreshCw, Upload, X, Eye, CheckCircle2, Wrench, Box
} from 'lucide-react';

const ASSET_CATEGORIES = [
  'Laptop',
  'Desktop / PC',
  'Mobile Phone',
  'SIM Card',
  'Monitor',
  'Printer / Scanner',
  'Router / Wi-Fi',
  'Furniture',
  'ID Card / Kit',
  'Other'
];

const ASSET_STATUSES = ['In Use', 'Available', 'Under Repair', 'Returned', 'Retired'];
const ASSET_CONDITIONS = ['Good', 'Fair', 'Needs Repair', 'Damaged'];
const ASSIGNEE_ROLES = ['HR', 'Branch Manager', 'HR Manager', 'Team Leader', 'IT Team', 'Telecaller', 'Office / Common', 'Other'];

const normalizeBranch = (b) => {
  const raw = String(b || '').trim();
  const low = raw.toLowerCase();
  if (!low || low.includes('krishnagiri')) return 'Krishnagiri';
  if (low.includes('bengaluru') || low.includes('bangalore') || low.includes('bangaluru')) return 'Bengaluru';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
};

export default function AssetsManager({ API_URL, currentUser, userRole = 'admin', branch = '' }) {
  const isAdmin = userRole === 'admin';
  const isBranchManager = userRole === 'branch_manager';
  const lockedBranch = isBranchManager && branch ? normalizeBranch(branch) : '';

  const [assets, setAssets] = useState([]);
  const [stats, setStats] = useState({ totalItems: 0, totalQty: 0, inUse: 0, available: 0, underRepair: 0, totalValue: 0 });
  const [branches, setBranches] = useState(['Krishnagiri', 'Bengaluru']);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState(lockedBranch || 'all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [showModal, setShowModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [customRoles, setCustomRoles] = useState([]);
  const [showAddRoleInput, setShowAddRoleInput] = useState(false);
  const [customRoleInput, setCustomRoleInput] = useState('');

  const availableRoles = useMemo(() => {
    const roleSet = new Set(ASSIGNEE_ROLES.filter((r) => r !== 'Other'));
    customRoles.forEach((r) => { if (r && r !== 'Other') roleSet.add(r); });
    assets.forEach((a) => {
      const r = String(a.assignedToRole || '').trim();
      if (r && r !== 'Other') roleSet.add(r);
    });
    return [...Array.from(roleSet), 'Other'];
  }, [assets, customRoles]);

  const handleAddCustomRole = () => {
    const clean = customRoleInput.trim();
    if (!clean) return;
    if (!availableRoles.includes(clean)) {
      setCustomRoles((prev) => [...prev, clean]);
    }
    setFormData((prev) => ({ ...prev, assignedToRole: clean }));
    setCustomRoleInput('');
    setShowAddRoleInput(false);
  };

  const [formData, setFormData] = useState({
    assetName: '',
    assetCode: '',
    category: 'Laptop',
    serialNumber: '',
    branch: lockedBranch || 'Krishnagiri',
    assignedToName: '',
    assignedToRole: 'HR',
    quantity: 1,
    purchaseDate: '',
    purchaseValue: '',
    condition: 'Good',
    status: 'In Use',
    notes: '',
    photoBase64: '',
    photoUrl: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const q = lockedBranch ? `?branch=${encodeURIComponent(lockedBranch)}` : '';
      const [assetsRes, bmRes] = await Promise.all([
        fetch(`${API_URL}/api/assets${q}`),
        fetch(`${API_URL}/api/users/branch-managers`).catch(() => null)
      ]);

      if (assetsRes.ok) {
        const data = await assetsRes.json();
        setAssets(Array.isArray(data.assets) ? data.assets : []);
        setStats(data.stats || { totalItems: 0, totalQty: 0, inUse: 0, available: 0, underRepair: 0, totalValue: 0 });
      }
      if (bmRes && bmRes.ok) {
        const bmList = await bmRes.json();
        const setB = new Set(['Krishnagiri', 'Bengaluru']);
        if (lockedBranch) setB.add(lockedBranch);
        (Array.isArray(bmList) ? bmList : []).forEach((bm) => {
          const b = String(bm.branch || bm.location || '').trim();
          if (b) setB.add(normalizeBranch(b));
        });
        setBranches(Array.from(setB));
      }
    } catch (err) {
      console.error('Error loading assets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [API_URL, lockedBranch]);

  const resolveImg = (url) => {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('http')) return url;
    return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((a) => {
      if (branchFilter !== 'all' && normalizeBranch(a.branch) !== branchFilter) return false;
      if (categoryFilter !== 'all' && String(a.category || '') !== categoryFilter) return false;
      if (statusFilter !== 'all' && String(a.status || '') !== statusFilter) return false;
      if (q) {
        const hay = `${a.assetName || ''} ${a.assetCode || ''} ${a.serialNumber || ''} ${a.assignedToName || ''} ${a.branch || ''} ${a.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assets, branchFilter, categoryFilter, statusFilter, searchQuery]);

  const openModal = (asset = null) => {
    setErrorMsg('');
    setShowAddRoleInput(false);
    setCustomRoleInput('');
    if (asset) {
      setEditingAsset(asset);
      setFormData({
        assetName: asset.assetName || '',
        assetCode: asset.assetCode || '',
        category: asset.category || 'Laptop',
        serialNumber: asset.serialNumber || '',
        branch: lockedBranch || normalizeBranch(asset.branch || 'Krishnagiri'),
        assignedToName: asset.assignedToName || '',
        assignedToRole: asset.assignedToRole || 'HR',
        quantity: asset.quantity || 1,
        purchaseDate: asset.purchaseDate || '',
        purchaseValue: asset.purchaseValue !== undefined && asset.purchaseValue !== null ? String(asset.purchaseValue) : '',
        condition: asset.condition || 'Good',
        status: asset.status || 'In Use',
        notes: asset.notes || '',
        photoBase64: '',
        photoUrl: asset.photoUrl || ''
      });
    } else {
      setEditingAsset(null);
      setFormData({
        assetName: '',
        assetCode: '',
        category: 'Laptop',
        serialNumber: '',
        branch: lockedBranch || (branchFilter !== 'all' ? branchFilter : 'Krishnagiri'),
        assignedToName: '',
        assignedToRole: 'HR',
        quantity: 1,
        purchaseDate: new Date().toISOString().split('T')[0],
        purchaseValue: '',
        condition: 'Good',
        status: 'In Use',
        notes: '',
        photoBase64: '',
        photoUrl: ''
      });
    }
    setShowModal(true);
  };

  const handlePhotoPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Photo must be under 6MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, photoBase64: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!formData.assetName.trim()) {
      setErrorMsg('Asset Name is required.');
      return;
    }

    try {
      setSubmitting(true);
      const editId = editingAsset ? (editingAsset.id || editingAsset._id) : null;
      const url = editId ? `${API_URL}/api/assets/${editId}` : `${API_URL}/api/assets`;
      const method = editId ? 'PUT' : 'POST';

      const resolvedRole = (formData.assignedToRole === 'Other' && customRoleInput.trim())
        ? customRoleInput.trim()
        : formData.assignedToRole;

      const payload = {
        assetName: formData.assetName.trim(),
        assetCode: formData.assetCode.trim(),
        category: formData.category,
        serialNumber: formData.serialNumber.trim(),
        branch: lockedBranch || formData.branch,
        assignedToName: formData.assignedToName.trim(),
        assignedToRole: resolvedRole,
        quantity: Math.max(1, Number(formData.quantity) || 1),
        purchaseDate: formData.purchaseDate,
        purchaseValue: Number(formData.purchaseValue) || 0,
        condition: formData.condition,
        status: formData.status,
        notes: formData.notes.trim(),
        createdBy: currentUser?.id || currentUser?._id || '',
        createdByName: currentUser?.name || (isAdmin ? 'Admin' : 'Manager'),
        createdByRole: userRole
      };
      if (formData.photoBase64) {
        payload.photoBase64 = formData.photoBase64;
      } else if (formData.photoUrl) {
        payload.photoUrl = formData.photoUrl;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save asset.');

      setSuccessMsg(editId ? '✅ Asset updated successfully!' : '✅ New asset added successfully!');
      setShowModal(false);
      loadData();
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (asset) => {
    if (!window.confirm(`Delete asset "${asset.assetName}"?`)) return;
    try {
      const id = asset.id || asset._id;
      const res = await fetch(`${API_URL}/api/assets/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg('🗑️ Asset deleted.');
        loadData();
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getStatusBadge = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'in use') return { bg: '#dbeafe', color: '#1d4ed8' };
    if (s === 'available') return { bg: '#dcfce7', color: '#15803d' };
    if (s === 'under repair') return { bg: '#fef3c7', color: '#b45309' };
    if (s === 'returned') return { bg: '#f3e8ff', color: '#7e22ce' };
    return { bg: '#f1f5f9', color: '#475569' };
  };

  return (
    <div style={{ padding: '0.25rem 0 2rem' }}>
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #0369a1 60%, #0284c7 100%)',
        borderRadius: '18px',
        padding: '1.4rem 1.65rem',
        color: '#ffffff',
        marginBottom: '1.35rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: '0 10px 26px rgba(3, 105, 161, 0.25)'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.18)', padding: '3px 10px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800, marginBottom: '6px' }}>
            <Package size={12} /> COMPANY & BRANCH INVENTORY
          </div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900, color: '#ffffff' }}>
            Assets Management {lockedBranch ? `— ${lockedBranch} Branch` : ''}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#e0f2fe' }}>
            Track laptops, mobiles, SIMs, monitors, furniture & office equipment assigned across branches and staff.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={loadData}
            style={{
              background: 'rgba(255,255,255,0.16)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: '#ffffff',
              padding: '9px 14px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => openModal(null)}
            style={{
              background: '#facc15',
              border: 'none',
              color: '#0f172a',
              padding: '9px 16px',
              borderRadius: '10px',
              fontWeight: 900,
              fontSize: '0.86rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Plus size={16} /> Add Asset
          </button>
        </div>
      </div>

      {successMsg && (
        <div style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46', padding: '10px 14px', borderRadius: '10px', fontWeight: 700, fontSize: '0.84rem', marginBottom: '1rem' }}>
          {successMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Total Assets</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0f172a', marginTop: '2px' }}>{stats.totalItems} <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>({stats.totalQty} qty)</span></div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase' }}>In Use</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#1e3a8a', marginTop: '2px' }}>{stats.inUse}</div>
        </div>
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase' }}>Available</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#065f46', marginTop: '2px' }}>{stats.available}</div>
        </div>
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#b45309', textTransform: 'uppercase' }}>Under Repair</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#92400e', marginTop: '2px' }}>{stats.underRepair}</div>
        </div>
        <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6d28d9', textTransform: 'uppercase' }}>Total Value</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#4c1d95', marginTop: '2px' }}>₹{Number(stats.totalValue || 0).toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: '12px 14px',
        marginBottom: '1.25rem',
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap',
        alignItems: 'center'
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '210px' }}>
          <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search asset name, code, serial, assignee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '8px 10px 8px 34px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
          />
        </div>

        {!lockedBranch && (
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
          >
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        )}

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
        >
          <option value="all">All Categories</option>
          {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
        >
          <option value="all">All Statuses</option>
          {ASSET_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Assets Grid */}
      {loading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>Loading assets...</div>
      ) : filteredAssets.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1.5px dashed #cbd5e1', borderRadius: '16px', padding: '3rem 1.5rem', textAlign: 'center' }}>
          <Box size={36} color="#94a3b8" style={{ marginBottom: '10px' }} />
          <h3 style={{ margin: '0 0 6px', color: '#0f172a', fontWeight: 800 }}>No Assets Found</h3>
          <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: '0.86rem' }}>
            Add laptops, mobile phones, SIM cards, monitors, or office items to start tracking.
          </p>
          <button
            type="button"
            onClick={() => openModal(null)}
            style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '9px 18px', borderRadius: '10px', fontWeight: 800, cursor: 'pointer' }}
          >
            + Add First Asset
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
          {filteredAssets.map((a) => {
            const badge = getStatusBadge(a.status);
            return (
              <div
                key={a.id || a._id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '1rem 1.1rem',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, background: '#f1f5f9', color: '#334155', padding: '2px 8px', borderRadius: '6px' }}>
                        {a.category || 'Asset'}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '6px' }}>
                        📍 {normalizeBranch(a.branch)}
                      </span>
                    </div>
                    <h4 style={{ margin: '6px 0 0', fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
                      {a.assetName}
                    </h4>
                    {a.assetCode && (
                      <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700 }}>Code: {a.assetCode}</div>
                    )}
                  </div>
                  <span style={{
                    background: badge.bg,
                    color: badge.color,
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    whiteSpace: 'nowrap'
                  }}>
                    {a.status || 'In Use'}
                  </span>
                </div>

                <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '8px 10px', fontSize: '0.8rem', color: '#334155', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <div><strong style={{ color: '#64748b' }}>Assigned To:</strong><br />{a.assignedToName || 'Unassigned'}</div>
                  <div><strong style={{ color: '#64748b' }}>Role:</strong><br />{a.assignedToRole || 'Office'}</div>
                  <div><strong style={{ color: '#64748b' }}>Qty / Cond:</strong><br />{a.quantity || 1} • {a.condition || 'Good'}</div>
                  <div><strong style={{ color: '#64748b' }}>Value:</strong><br />{Number(a.purchaseValue || 0) > 0 ? `₹${Number(a.purchaseValue).toLocaleString('en-IN')}` : '—'}</div>
                </div>

                {a.serialNumber && (
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}><strong>Serial / IMEI:</strong> {a.serialNumber}</div>
                )}
                {a.notes && (
                  <div style={{ fontSize: '0.76rem', color: '#475569', fontStyle: 'italic' }}>{a.notes}</div>
                )}

                <div style={{ marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {a.photoUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewPhoto(resolveImg(a.photoUrl))}
                      style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Eye size={13} /> Photo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openModal(a)}
                    style={{ flex: 1, padding: '6px 10px', borderRadius: '8px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontWeight: 800, fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                  >
                    <Edit size={13} /> Edit
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(a)}
                      style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 800, fontSize: '0.75rem', cursor: 'pointer' }}
                      title="Delete Asset"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT ASSET MODAL */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '1rem' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#ffffff', borderRadius: '18px', width: '100%', maxWidth: '600px', maxHeight: '92vh', overflowY: 'auto', padding: '1.4rem 1.5rem', boxShadow: '0 24px 50px rgba(15, 23, 42, 0.35)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 900, color: '#0f172a' }}>
                {editingAsset ? 'Edit Asset' : 'Add New Asset'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} />
              </button>
            </div>

            {errorMsg && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '9px 12px', borderRadius: '10px', fontSize: '0.82rem', fontWeight: 700, marginBottom: '12px' }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Asset Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.assetName}
                    onChange={(e) => setFormData({ ...formData, assetName: e.target.value })}
                    placeholder="e.g. HP Pavilion Laptop / Office Mobile"
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Asset Code / Tag</label>
                  <input
                    type="text"
                    value={formData.assetCode}
                    onChange={(e) => setFormData({ ...formData, assetCode: e.target.value })}
                    placeholder="e.g. FIC-LAP-01"
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                  >
                    {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Branch</label>
                  <select
                    value={lockedBranch || formData.branch}
                    disabled={Boolean(lockedBranch)}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem', background: lockedBranch ? '#f1f5f9' : '#ffffff' }}
                  >
                    {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Assigned To (Name)</label>
                  <input
                    type="text"
                    value={formData.assignedToName}
                    onChange={(e) => setFormData({ ...formData, assignedToName: e.target.value })}
                    placeholder="e.g. Rohini / Office Desk 1"
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: 800, color: '#334155', margin: 0 }}>Assigned Role</label>
                    <button
                      type="button"
                      onClick={() => setShowAddRoleInput((prev) => !prev)}
                      style={{
                        border: '1px solid #bfdbfe',
                        background: '#eff6ff',
                        color: '#1d4ed8',
                        borderRadius: '6px',
                        padding: '2px 8px',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      {showAddRoleInput ? 'Cancel' : '+ Add Role'}
                    </button>
                  </div>
                  <select
                    value={formData.assignedToRole}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, assignedToRole: val });
                      if (val === 'Other') setShowAddRoleInput(true);
                    }}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                  >
                    {availableRoles.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                  {(showAddRoleInput || formData.assignedToRole === 'Other') && (
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                      <input
                        type="text"
                        value={customRoleInput}
                        onChange={(e) => setCustomRoleInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomRole();
                          }
                        }}
                        placeholder="Enter role (e.g. Developer, Accountant)"
                        style={{ flex: 1, minWidth: 0, padding: '7px 10px', borderRadius: '8px', border: '1.5px solid #93c5fd', fontSize: '0.82rem', background: '#f8fafc' }}
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomRole}
                        style={{
                          background: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '0 12px',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          flexShrink: 0
                        }}
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.purchaseValue}
                    onChange={(e) => setFormData({ ...formData, purchaseValue: e.target.value })}
                    placeholder="e.g. 35000"
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Purchase Date</label>
                  <input
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.84rem' }}
                  >
                    {ASSET_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Condition</label>
                  <select
                    value={formData.condition}
                    onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.84rem' }}
                  >
                    {ASSET_CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Serial / IMEI</label>
                  <input
                    type="text"
                    value={formData.serialNumber}
                    onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                    placeholder="Optional"
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Notes / Remarks</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Charger included, warranty info, remarks..."
                  style={{ width: '100%', padding: '8px 11px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.84rem', resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>Asset Photo (Optional)</label>
                <div style={{ border: '1.5px dashed #cbd5e1', borderRadius: '10px', padding: '10px', textAlign: 'center', position: 'relative', background: '#f8fafc' }}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoPick}
                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                  />
                  {(formData.photoBase64 || formData.photoUrl) ? (
                    <img src={formData.photoBase64 || resolveImg(formData.photoUrl)} alt="Preview" style={{ maxHeight: '100px', borderRadius: '8px', margin: '0 auto', display: 'block' }} />
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Upload size={15} /> Click to upload asset photo
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ padding: '9px 16px', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ padding: '9px 22px', borderRadius: '9px', border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
                >
                  {submitting ? 'Saving...' : (editingAsset ? 'Update Asset' : 'Save Asset')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Preview Lightbox */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10050, padding: '1.5rem' }}
        >
          <img src={previewPhoto} alt="Asset" style={{ maxWidth: '90vw', maxHeight: '85vh', borderRadius: '12px', border: '2px solid #fff' }} />
        </div>
      )}
    </div>
  );
}
