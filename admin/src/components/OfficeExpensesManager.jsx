import React, { useState, useEffect, useMemo } from 'react';
import {
  Receipt, Plus, Search, RefreshCw, CheckCircle2, XCircle, Trash2, Edit, Eye, Upload, X
} from 'lucide-react';

const EXPENSE_CATEGORIES = [
  'Office Supplies',
  'Travel',
  'Utilities & Internet',
  'Food & Refreshments',
  'Maintenance',
  'Rent',
  'Marketing / Ads',
  'Salary Advance',
  'Other'
];

const INCOME_CATEGORIES = [
  'Candidate Fee',
  'Client / Placement Commission',
  'Branch Fund Received',
  'Training / Registration Fee',
  'Refund / Adjustment',
  'Other Income'
];

const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Card'];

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

const getCurrentMonthIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}`;
};

const getTodayDateIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${String(ist.getUTCDate()).padStart(2, '0')}`;
};

const STATUS_STYLE = {
  Pending: { bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  Approved: { bg: '#dbeafe', color: '#1d4ed8', border: '#bfdbfe' },
  Paid: { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  Rejected: { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' }
};

export default function OfficeExpensesManager({ API_URL, currentUser, userRole = 'hr', branch = '' }) {
  const isAdmin = userRole === 'admin';
  const isBranchManager = userRole === 'branch_manager';
  const isAdminOrBm = isAdmin || isBranchManager;
  const lockedBranch = isBranchManager && branch ? normalizeBranch(branch) : '';

  const [expenses, setExpenses] = useState([]);
  const [stats, setStats] = useState({ count: 0, totalAmount: 0, totalIncome: 0, totalExpense: 0, netBalance: 0, approvedAmount: 0, pendingAmount: 0, paidAmount: 0 });
  const [branches, setBranches] = useState(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
  const [loading, setLoading] = useState(true);

  const [monthFilter, setMonthFilter] = useState(getCurrentMonthIst());
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'income' | 'expense'
  const [branchFilter, setBranchFilter] = useState(lockedBranch || 'all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [previewReceipt, setPreviewReceipt] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    entryType: 'expense',
    title: '',
    category: 'Office Supplies',
    amount: '',
    expenseDate: getTodayDateIst(),
    branch: lockedBranch || normalizeBranch(currentUser?.branch) || (currentUser?.role === 'wfh_hr' ? 'Work From Home' : 'Krishnagiri'),
    paymentMode: 'Cash',
    description: '',
    receiptImage: '',
    receiptUrl: ''
  });

  const showToast = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (monthFilter) params.append('month', monthFilter);
      if (typeFilter && typeFilter !== 'all') params.append('entryType', typeFilter);
      const effectiveBranch = lockedBranch || branchFilter;
      if (effectiveBranch && effectiveBranch !== 'all') params.append('branch', effectiveBranch);
      if (categoryFilter && categoryFilter !== 'all') params.append('category', categoryFilter);
      if (statusFilter && statusFilter !== 'all') params.append('status', statusFilter);
      if (!isAdminOrBm && currentUser?.id) params.append('addedById', currentUser.id);

      const [expRes, bmRes] = await Promise.all([
        fetch(`${API_URL}/api/hr-ops/expenses?${params.toString()}`),
        fetch(`${API_URL}/api/users/branch-managers`).catch(() => null)
      ]);
      if (expRes.ok) {
        const data = await expRes.json();
        setExpenses(data.expenses || []);
        setStats(data.stats || {});
      }
      if (bmRes && bmRes.ok) {
        const bms = await bmRes.json();
        if (Array.isArray(bms)) {
          const setB = new Set(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
          bms.forEach((b) => b.branch && setB.add(normalizeBranch(b.branch)));
          setBranches(Array.from(setB));
        }
      }
    } catch (err) {
      console.error('Error loading expenses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, [monthFilter, typeFilter, branchFilter, categoryFilter, statusFilter, isAdminOrBm, currentUser?.id]);

  const handleOpenAdd = (defaultType = 'expense') => {
    const isInc = defaultType === 'income';
    setEditingExpense(null);
    setFormData({
      entryType: isInc ? 'income' : 'expense',
      title: '',
      category: isInc ? 'Candidate Fee' : 'Office Supplies',
      amount: '',
      expenseDate: getTodayDateIst(),
      branch: lockedBranch || normalizeBranch(currentUser?.branch) || (currentUser?.role === 'wfh_hr' ? 'Work From Home' : 'Krishnagiri'),
      paymentMode: 'Cash',
      description: '',
      receiptImage: '',
      receiptUrl: ''
    });
    setShowModal(true);
  };

  const handleOpenEdit = (exp) => {
    const expType = String(exp.entryType || 'expense').toLowerCase() === 'income' ? 'income' : 'expense';
    setEditingExpense(exp);
    setFormData({
      entryType: expType,
      title: exp.title || '',
      category: exp.category || (expType === 'income' ? 'Candidate Fee' : 'Office Supplies'),
      amount: exp.amount || '',
      expenseDate: exp.expenseDate || getTodayDateIst(),
      branch: exp.branch || lockedBranch || 'Krishnagiri',
      paymentMode: exp.paymentMode || 'Cash',
      description: exp.description || '',
      receiptImage: '',
      receiptUrl: exp.receiptUrl || ''
    });
    setShowModal(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({ ...prev, receiptImage: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.amount) return;
    setSubmitting(true);
    try {
      const url = editingExpense
        ? `${API_URL}/api/hr-ops/expenses/${editingExpense.id || editingExpense._id}`
        : `${API_URL}/api/hr-ops/expenses`;
      const method = editingExpense ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          amount: Number(formData.amount) || 0,
          addedById: currentUser?.id || currentUser?._id || '',
          addedByName: currentUser?.name || 'Staff',
          addedByRole: userRole
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save expense');
      setShowModal(false);
      const isInc = formData.entryType === 'income';
      showToast('success', editingExpense ? `${isInc ? 'Income' : 'Expense'} updated!` : `${isInc ? 'Office Income' : 'Office Expense'} added!`);
      await loadExpenses();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (exp, newStatus) => {
    let rejectionReason = '';
    if (newStatus === 'Rejected') {
      rejectionReason = window.prompt('Enter rejection reason (optional):') || '';
    }
    try {
      const res = await fetch(`${API_URL}/api/hr-ops/expenses/${exp.id || exp._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          reviewedBy: currentUser?.name || userRole,
          rejectionReason
        })
      });
      if (!res.ok) throw new Error('Failed to update status');
      showToast('success', `Expense marked as ${newStatus}`);
      await loadExpenses();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const handleDelete = async (exp) => {
    if (!window.confirm(`Delete expense "${exp.title}" (₹${exp.amount})?`)) return;
    try {
      const res = await fetch(`${API_URL}/api/hr-ops/expenses/${exp.id || exp._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete expense');
      showToast('success', 'Expense deleted.');
      await loadExpenses();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (expenses || []).filter((e) => {
      if (!q) return true;
      return (
        String(e.title || '').toLowerCase().includes(q) ||
        String(e.category || '').toLowerCase().includes(q) ||
        String(e.addedByName || '').toLowerCase().includes(q) ||
        String(e.branch || '').toLowerCase().includes(q)
      );
    });
  }, [expenses, searchQuery]);

  return (
    <div style={{ padding: '0.25rem 0' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '1.25rem',
        background: '#ffffff',
        padding: '1rem 1.25rem',
        borderRadius: '14px',
        border: '1px solid #e2e8f0'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Receipt size={22} color="#ea580c" /> Office Income &amp; Expenses {lockedBranch ? `(${lockedBranch})` : ''}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
            {isAdminOrBm
              ? 'Add branch Income & Expenses, review HR bills, approve & track net balance.'
              : 'Submit office income/expenses with receipt photo and track approval status.'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.84rem' }}
          />
          <button
            type="button"
            onClick={() => setMonthFilter('')}
            style={{
              padding: '8px 10px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: !monthFilter ? '#1e293b' : '#ffffff',
              color: !monthFilter ? '#ffffff' : '#475569',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            All Months
          </button>
          <button
            type="button"
            onClick={() => handleOpenAdd('income')}
            style={{
              padding: '9px 15px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.86rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Plus size={16} /> Add Income
          </button>
          <button
            type="button"
            onClick={() => handleOpenAdd('expense')}
            style={{
              padding: '9px 15px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.86rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Plus size={16} /> Add Expense
          </button>
        </div>
      </div>

      {message.text && (
        <div style={{
          marginBottom: '1rem',
          padding: '10px 14px',
          borderRadius: '10px',
          background: message.type === 'error' ? '#fef2f2' : '#ecfdf5',
          border: `1px solid ${message.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
          color: message.type === 'error' ? '#b91c1c' : '#047857',
          fontWeight: 700,
          fontSize: '0.88rem'
        }}>
          {message.text}
        </div>
      )}

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
        <div style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 700 }}>💰 Total Income ({stats.incomeCount || 0})</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#065f46' }}>+₹{(stats.totalIncome || 0).toLocaleString('en-IN')}</div>
        </div>
        <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#c2410c', fontWeight: 700 }}>🧾 Total Expenses ({stats.expenseCount || 0})</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#9a3412' }}>-₹{(stats.totalExpense ?? stats.totalAmount ?? 0).toLocaleString('en-IN')}</div>
        </div>
        <div style={{
          background: (stats.netBalance || 0) >= 0 ? '#eff6ff' : '#fef2f2',
          border: `1px solid ${(stats.netBalance || 0) >= 0 ? '#93c5fd' : '#fecaca'}`,
          borderRadius: '12px',
          padding: '1rem'
        }}>
          <div style={{ fontSize: '0.78rem', color: (stats.netBalance || 0) >= 0 ? '#1d4ed8' : '#b91c1c', fontWeight: 700 }}>📊 Net Balance</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: (stats.netBalance || 0) >= 0 ? '#1e3a8a' : '#991b1b' }}>
            {(stats.netBalance || 0) < 0 ? '-' : ''}₹{Math.abs(stats.netBalance || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 700 }}>⏳ Pending Approval</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#92400e' }}>₹{(stats.pendingAmount || 0).toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search income/expense title, category, staff..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
          <option value="all">All (Income + Expense)</option>
          <option value="income">💰 Income Only</option>
          <option value="expense">🧾 Expense Only</option>
        </select>
        {!lockedBranch && (
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        )}
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
          <option value="all">All Categories</option>
          {INCOME_CATEGORIES.map((c) => <option key={`inc_${c}`} value={c}>💰 {c}</option>)}
          {EXPENSE_CATEGORIES.map((c) => <option key={`exp_${c}`} value={c}>🧾 {c}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
          <option value="all">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Paid">Paid</option>
          <option value="Rejected">Rejected</option>
        </select>
        <button type="button" onClick={loadExpenses} style={{ padding: '8px 10px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>
          <RefreshCw size={16} color="#475569" />
        </button>
      </div>

      {/* Table */}
      <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '10px 12px', width: '52px' }}>S.No</th>
                <th style={{ padding: '10px 12px' }}>Type</th>
                <th style={{ padding: '10px 12px' }}>Date</th>
                <th style={{ padding: '10px 12px' }}>Title & Category</th>
                <th style={{ padding: '10px 12px' }}>Branch & Added By</th>
                <th style={{ padding: '10px 12px' }}>Mode</th>
                <th style={{ padding: '10px 12px' }}>Bill</th>
                <th style={{ padding: '10px 12px' }}>Amount</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading entries...</td></tr>
              ) : filteredExpenses.length === 0 ? (
                <tr><td colSpan={10} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No income or expense entries found.</td></tr>
              ) : (
                filteredExpenses.map((exp, idx) => {
                  const st = STATUS_STYLE[exp.status] || STATUS_STYLE.Pending;
                  const isInc = String(exp.entryType || 'expense').toLowerCase() === 'income';
                  const canEditSelf = exp.addedById === currentUser?.id && exp.status === 'Pending';
                  const fullReceiptUrl = exp.receiptUrl
                    ? (exp.receiptUrl.startsWith('http') || exp.receiptUrl.startsWith('data:') ? exp.receiptUrl : `${API_URL}${exp.receiptUrl}`)
                    : '';
                  return (
                    <tr key={exp.id || idx} style={{ borderBottom: '1px solid #f1f5f9', background: isInc ? '#f0fdf4' : undefined }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '3px 9px',
                          borderRadius: '999px',
                          fontSize: '0.73rem',
                          fontWeight: 800,
                          background: isInc ? '#dcfce7' : '#ffedd5',
                          color: isInc ? '#047857' : '#c2410c',
                          border: `1px solid ${isInc ? '#6ee7b7' : '#fdba74'}`,
                          whiteSpace: 'nowrap'
                        }}>
                          {isInc ? '💰 Income' : '🧾 Expense'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{exp.expenseDate}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{exp.title}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{exp.category} {exp.description ? `• ${exp.description}` : ''}</div>
                        {exp.rejectionReason && (
                          <div style={{ fontSize: '0.72rem', color: '#b91c1c', marginTop: '2px' }}>Reason: {exp.rejectionReason}</div>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 600 }}>{exp.branch || 'N/A'}</div>
                        <div style={{ fontSize: '0.73rem', color: '#64748b' }}>{exp.addedByName}</div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>{exp.paymentMode || 'Cash'}</td>
                      <td style={{ padding: '10px 12px' }}>
                        {fullReceiptUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewReceipt(fullReceiptUrl)}
                            style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Eye size={13} /> View
                          </button>
                        ) : <span style={{ color: '#cbd5e1' }}>—</span>}
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 900, color: isInc ? '#047857' : '#c2410c' }}>
                        {isInc ? '+' : '-'}₹{(Number(exp.amount) || 0).toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '3px 10px',
                          borderRadius: '20px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          background: st.bg,
                          color: st.color,
                          border: `1px solid ${st.border}`
                        }}>
                          {exp.status}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {isAdminOrBm && exp.status === 'Pending' && (
                            <>
                              <button type="button" onClick={() => handleUpdateStatus(exp, 'Approved')} style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#2563eb', color: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>Approve</button>
                              <button type="button" onClick={() => handleUpdateStatus(exp, 'Rejected')} style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#ef4444', color: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>Reject</button>
                            </>
                          )}
                          {isAdminOrBm && exp.status === 'Approved' && (
                            <button type="button" onClick={() => handleUpdateStatus(exp, 'Paid')} style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#16a34a', color: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>Mark Paid</button>
                          )}
                          {(isAdminOrBm || canEditSelf) && (
                            <>
                              <button type="button" onClick={() => handleOpenEdit(exp)} style={{ padding: '4px 7px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }} title="Edit"><Edit size={13} /></button>
                              <button type="button" onClick={() => handleDelete(exp)} style={{ padding: '4px 7px', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }} title="Delete"><Trash2 size={13} /></button>
                            </>
                          )}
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

      {/* ADD / EDIT INCOME OR EXPENSE MODAL */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '480px', width: '100%', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>
                {editingExpense
                  ? (formData.entryType === 'income' ? 'Edit Income Entry' : 'Edit Office Expense')
                  : (formData.entryType === 'income' ? '💰 Add Office Income' : '🧾 Add Office Expense')}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
                <button
                  type="button"
                  onClick={() => setFormData((p) => ({ ...p, entryType: 'income', category: INCOME_CATEGORIES[0] }))}
                  style={{
                    padding: '8px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    background: formData.entryType === 'income' ? '#10b981' : 'transparent',
                    color: formData.entryType === 'income' ? '#ffffff' : '#475569'
                  }}
                >
                  💰 Income (Money In)
                </button>
                <button
                  type="button"
                  onClick={() => setFormData((p) => ({ ...p, entryType: 'expense', category: EXPENSE_CATEGORIES[0] }))}
                  style={{
                    padding: '8px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    background: formData.entryType !== 'income' ? '#ea580c' : 'transparent',
                    color: formData.entryType !== 'income' ? '#ffffff' : '#475569'
                  }}
                >
                  🧾 Expense (Money Out)
                </button>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>
                  {formData.entryType === 'income' ? 'Income Title *' : 'Expense Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder={formData.entryType === 'income' ? 'e.g. Candidate Registration Fee, Client Commission' : 'e.g. Office Wi-Fi Bill, Tea & Snacks, Stationery'}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Category</label>
                  <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                    {(formData.entryType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="500"
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Date</label>
                  <input
                    type="date"
                    required
                    value={formData.expenseDate}
                    onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Branch</label>
                  <select
                    value={formData.branch}
                    disabled={Boolean(lockedBranch)}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  >
                    {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Payment Mode</label>
                <select value={formData.paymentMode} onChange={(e) => setFormData({ ...formData, paymentMode: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Description / Remarks</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Optional details..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Bill / Receipt Photo (Optional)</label>
                <input type="file" accept="image/*" onChange={handleFileChange} style={{ fontSize: '0.82rem' }} />
              </div>
              <button
                type="submit"
                disabled={submitting}
                style={{ padding: '11px', borderRadius: '10px', border: 'none', background: formData.entryType === 'income' ? '#059669' : '#ea580c', color: '#fff', fontWeight: 800, cursor: 'pointer', fontSize: '0.95rem' }}
              >
                {submitting ? 'Saving...' : (editingExpense ? 'Update Entry' : (formData.entryType === 'income' ? 'Submit Income' : 'Submit Expense'))}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* RECEIPT PREVIEW MODAL */}
      {previewReceipt && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setPreviewReceipt(null)}>
          <div style={{ background: '#fff', borderRadius: '14px', padding: '1rem', maxWidth: '90vw', maxHeight: '85vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <strong>Expense Bill Receipt</strong>
              <button type="button" onClick={() => setPreviewReceipt(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <img src={previewReceipt} alt="Receipt" style={{ maxWidth: '100%', maxHeight: '70vh', borderRadius: '8px' }} />
          </div>
        </div>
      )}
    </div>
  );
}
