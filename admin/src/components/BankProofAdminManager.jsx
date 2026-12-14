import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2, CheckCircle2, Clock, XCircle, Search,
  Eye, Copy, Check, RefreshCw, AlertCircle, FileText, Image as ImageIcon,
  CheckCheck, X, Filter, Download, Trash2
} from 'lucide-react';

export const isKgBmApproved = (p) => {
  if (p.status !== 'approved') return false;
  const isBm = p.verifiedByRole === 'branch_manager' || /branch manager/i.test(p.verifiedByName || '');
  if (!isBm) return false;
  const vb = `${p.verifiedBranch || ''} ${p.verifiedByName || ''} ${p.branch || ''}`.toLowerCase();
  return !vb.includes('bengaluru') && !vb.includes('bangalore');
};

export const isBlrBmApproved = (p) => {
  if (p.status !== 'approved') return false;
  const isBm = p.verifiedByRole === 'branch_manager' || /branch manager/i.test(p.verifiedByName || '');
  if (!isBm) return false;
  const vb = `${p.verifiedBranch || ''} ${p.verifiedByName || ''} ${p.branch || ''}`.toLowerCase();
  return vb.includes('bengaluru') || vb.includes('bangalore');
};

export const isAdminApproved = (p) => {
  if (p.status !== 'approved') return false;
  return !isKgBmApproved(p) && !isBlrBmApproved(p);
};

export default function BankProofAdminManager({ API_URL, currentUser, branch }) {
  const [proofs, setProofs] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, approvedAmount: 0, pendingAmount: 0 });
  const [todayBranchStats, setTodayBranchStats] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState('all'); // 'all' | 'Krishnagiri' | 'Bengaluru'
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [approvalFilter, setApprovalFilter] = useState('all'); // 'all' | 'kg_bm' | 'blr_bm' | 'admin'
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImages, setSelectedImages] = useState([]);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  const getProofScreenshots = (p) => {
    if (Array.isArray(p?.screenshotUrls) && p.screenshotUrls.length > 0) {
      return p.screenshotUrls.filter(Boolean);
    }
    return p?.screenshotUrl ? [p.screenshotUrl] : [];
  };

  const openReceiptModal = (p) => {
    const imgs = getProofScreenshots(p);
    if (imgs.length > 0) {
      setSelectedImages(imgs);
      setSelectedImageIdx(0);
      setSelectedImage(imgs[0]);
    }
  };
  const [copiedUtr, setCopiedUtr] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const effectiveBranch = branch || (selectedBranch !== 'all' ? selectedBranch : undefined);
  const isBranchManager = currentUser?.role === 'branch_manager' || !!branch;

  // Strict Branch & Approval Filtering
  const filteredProofs = useMemo(() => {
    let list = proofs;
    if (effectiveBranch && effectiveBranch !== 'all') {
      const isBlr = /(bengaluru|bangalore)/i.test(effectiveBranch);
      list = list.filter(p => {
        const pb = (p.branch || '').toLowerCase();
        if (isBlr) {
          return pb.includes('bengaluru') || pb.includes('bangalore');
        }
        return !pb.includes('bengaluru') && !pb.includes('bangalore');
      });
    }

    if (approvalFilter === 'kg_bm') {
      list = list.filter(isKgBmApproved);
    } else if (approvalFilter === 'blr_bm') {
      list = list.filter(isBlrBmApproved);
    } else if (approvalFilter === 'admin') {
      list = list.filter(isAdminApproved);
    }

    return list;
  }, [proofs, effectiveBranch, approvalFilter]);

  const displayStats = useMemo(() => {
    let baseList = proofs;
    if (effectiveBranch && effectiveBranch !== 'all') {
      const isBlr = /(bengaluru|bangalore)/i.test(effectiveBranch);
      baseList = baseList.filter(p => {
        const pb = (p.branch || '').toLowerCase();
        if (isBlr) {
          return pb.includes('bengaluru') || pb.includes('bangalore');
        }
        return !pb.includes('bengaluru') && !pb.includes('bangalore');
      });
    }

    const approvedList = baseList.filter(p => p.status === 'approved');
    const kgBmApprovedList = approvedList.filter(isKgBmApproved);
    const blrBmApprovedList = approvedList.filter(isBlrBmApproved);
    const adminApprovedList = approvedList.filter(isAdminApproved);

    return {
      total: baseList.length,
      pending: baseList.filter(p => p.status === 'pending').length,
      approved: approvedList.length,
      rejected: baseList.filter(p => p.status === 'rejected').length,
      approvedAmount: approvedList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      pendingAmount: baseList.filter(p => p.status === 'pending').reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      krishnagiriBmApproved: kgBmApprovedList.length,
      krishnagiriBmApprovedAmount: kgBmApprovedList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      bengaluruBmApproved: blrBmApprovedList.length,
      bengaluruBmApprovedAmount: blrBmApprovedList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
      adminApproved: adminApprovedList.length,
      adminApprovedAmount: adminApprovedList.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    };
  }, [proofs, effectiveBranch]);

  // Mobile detection
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Rejection Modal State
  const [rejectModalProof, setRejectModalProof] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (searchQuery.trim()) params.append('q', searchQuery.trim());
      if (effectiveBranch) params.append('branch', effectiveBranch);

      const [res, hrRes] = await Promise.all([
        fetch(`${API_URL}/api/bank-proofs/admin/all?${params.toString()}`),
        fetch(`${API_URL}/api/users/hr`).catch(() => null)
      ]);
      const hrList = hrRes && hrRes.ok ? await hrRes.json().catch(() => []) : [];
      const hrBranchById = {};
      const hrBranchByCode = {};
      if (Array.isArray(hrList)) {
        hrList.forEach(h => {
          const b = h.teamLeaderBranch || h.branch || '';
          if (b) {
            const norm = /(bengaluru|bangalore)/i.test(b) ? 'Bengaluru' : 'Krishnagiri';
            if (h.id) hrBranchById[h.id] = norm;
            if (h.referralCode) hrBranchByCode[String(h.referralCode).toLowerCase()] = norm;
          }
        });
      }

      if (res.ok) {
        const data = await res.json();
        const enrichedProofs = (data.proofs || []).map(p => {
          if (p.branch) return p;
          const resolved = (p.hrId && hrBranchById[p.hrId]) || (p.hrCode && hrBranchByCode[String(p.hrCode).toLowerCase()]) || '';
          return resolved ? { ...p, branch: resolved } : p;
        });
        setProofs(enrichedProofs);
        setStats(data.stats || { total: 0, pending: 0, approved: 0, rejected: 0, approvedAmount: 0, pendingAmount: 0 });
        setTodayBranchStats(data.todayBranchStats || null);
      } else {
        setErrorMsg('Failed to load bank payment proofs.');
      }
    } catch (err) {
      console.error('Error fetching admin bank proofs:', err);
      setErrorMsg('Network error while loading bank proofs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [API_URL, statusFilter, effectiveBranch]);

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      loadData();
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const handleVerify = async (proofId, status, adminNote = '') => {
    try {
      setActionLoadingId(proofId);
      setErrorMsg('');
      setSuccessMsg('');

      const resolvedBranch = effectiveBranch || (currentUser?.branch ? (/(bengaluru|bangalore)/i.test(currentUser.branch) ? 'Bengaluru' : 'Krishnagiri') : '');
      const bmTitle = resolvedBranch ? `${resolvedBranch} Branch Manager` : 'Branch Manager';
      const verifiedByName = currentUser?.name
        ? `${currentUser.name} (${isBranchManager ? bmTitle : 'Super Admin'})`
        : (isBranchManager ? bmTitle : 'Super Admin Management');
      const verifiedByRole = isBranchManager ? 'branch_manager' : 'admin';
      const verifiedBranch = isBranchManager ? (resolvedBranch || 'Krishnagiri') : '';

      const res = await fetch(`${API_URL}/api/bank-proofs/verify/${proofId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          adminNote,
          verifiedBy: currentUser?.id || currentUser?._id || (isBranchManager ? 'branch_manager' : 'Admin'),
          verifiedByName,
          verifiedByRole,
          verifiedBranch
        })
      });

      if (res.ok) {
        setSuccessMsg(`✅ Payment proof marked as ${status.toUpperCase()}!`);
        setRejectModalProof(null);
        setRejectReason('');
        await loadData();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg('Failed to update payment proof status.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while verifying payment.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteProof = async (proof) => {
    if (!proof) return;
    const confirmDelete = window.confirm(`Are you sure you want to delete payment proof for ${proof.candidateName || 'this candidate'} (${proof.accountHolderName || ''})? This cannot be undone.`);
    if (!confirmDelete) return;

    try {
      setActionLoadingId(proof.id);
      const res = await fetch(`${API_URL}/api/bank-proofs/${proof.id}`, { method: 'DELETE' });
      if (res.ok) {
        setProofs(prev => prev.filter(p => p.id !== proof.id));
        setSuccessMsg('✅ Payment proof deleted successfully.');
        await loadData();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg('Failed to delete payment proof.');
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Error deleting payment proof.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedUtr(text);
    setTimeout(() => setCopiedUtr(''), 2000);
  };

  return (
    <div style={{ padding: isMobile ? '0.75rem' : '1.25rem', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Hero Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 50%, #0c4a6e 100%)',
        borderRadius: isMobile ? '16px' : '20px',
        padding: isMobile ? '1.2rem' : '1.75rem',
        color: '#ffffff',
        marginBottom: '1.25rem',
        boxShadow: '0 10px 25px -5px rgba(2, 132, 199, 0.4)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ flex: 1, minWidth: '260px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div style={{ background: 'rgba(255, 255, 255, 0.2)', padding: '8px', borderRadius: '12px' }}>
              <Building2 size={isMobile ? 22 : 26} color="#ffffff" />
            </div>
            <h2 style={{ margin: 0, fontSize: isMobile ? '1.25rem' : '1.5rem', fontWeight: 900 }}>
              {effectiveBranch ? `FIC Bank Payment Proofs - ${effectiveBranch} Branch 💳` : 'FIC Bank Payment Proofs Central 💳'}
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: isMobile ? '0.82rem' : '0.9rem', color: '#e0f2fe', maxWidth: '800px', lineHeight: 1.5 }}>
            {effectiveBranch
              ? `Verify candidate direct fee payments (₹5,000, ₹6,000, etc.) submitted by ${effectiveBranch} branch HRs transferred to company accounts.`
              : 'Verify candidate fees (₹5,000, ₹6,000, etc.) transferred directly to company accounts. Enter UTR Number or Amount to instantly identify HR & Candidate! Track Krishnagiri & Bengaluru Branch approvals live.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(255,255,255,0.15)',
            color: '#ffffff',
            border: '1.5px solid rgba(255,255,255,0.3)',
            padding: isMobile ? '8px 14px' : '10px 20px',
            borderRadius: '12px',
            fontSize: isMobile ? '0.82rem' : '0.9rem',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Today's Branch Manager Approvals Widget (Super Admin View) */}
      {!branch && todayBranchStats && (
        <div style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1.5px solid #cbd5e1',
          padding: isMobile ? '1rem' : '1.25rem',
          marginBottom: '1.25rem',
          boxShadow: '0 4px 14px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: isMobile ? '1rem' : '1.12rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🏢 Today's Branch Manager Approvals</span>
                <span style={{ fontSize: '0.74rem', background: '#e0f2fe', color: '#0369a1', padding: '3px 9px', borderRadius: '12px', fontWeight: 800 }}>
                  Live IST ({todayBranchStats.todayDate || 'Today'})
                </span>
              </h3>
              <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                Direct branch-wise tracking for today's candidate payment approvals by Branch Managers.
              </p>
            </div>
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #86efac',
              borderRadius: '10px',
              padding: '6px 12px',
              fontSize: '0.82rem',
              fontWeight: 800,
              color: '#15803d'
            }}>
              Today Total Approved: {todayBranchStats.todayTotalApprovedCount || 0} proofs (₹{(todayBranchStats.todayTotalApprovedAmount || 0).toLocaleString('en-IN')})
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
            gap: '12px'
          }}>
            {/* Krishnagiri Card */}
            <div style={{
              background: 'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)',
              border: '2px solid #5eead4',
              borderRadius: '14px',
              padding: isMobile ? '1rem' : '1.15rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1rem', fontWeight: 900, color: '#0f766e' }}>📍 Krishnagiri Branch</span>
                    <span style={{ fontSize: '0.72rem', background: '#0f766e', color: '#ffffff', padding: '2px 8px', borderRadius: '10px', fontWeight: 800 }}>
                      Manager: Agila
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBranch(selectedBranch === 'Krishnagiri' ? 'all' : 'Krishnagiri')}
                  style={{
                    background: selectedBranch === 'Krishnagiri' ? '#0f766e' : '#ffffff',
                    color: selectedBranch === 'Krishnagiri' ? '#ffffff' : '#0f766e',
                    border: '1px solid #0f766e',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {selectedBranch === 'Krishnagiri' ? '✓ Filtering' : 'Filter This'}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginTop: '10px' }}>
                <div style={{ background: '#ffffff', borderRadius: '10px', padding: '8px 10px', border: '1px solid #99f6e4' }}>
                  <div style={{ fontSize: '0.7rem', color: '#0f766e', fontWeight: 800 }}>TODAY APPROVED</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f766e', marginTop: '2px' }}>
                    {todayBranchStats.krishnagiri?.todayApprovedCount || 0} proofs
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#047857' }}>
                    ₹{(todayBranchStats.krishnagiri?.todayApprovedAmount || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div style={{ background: '#ffffff', borderRadius: '10px', padding: '8px 10px', border: '1px solid #fde68a' }}>
                  <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 800 }}>PENDING IN QUEUE</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#d97706', marginTop: '2px' }}>
                    {todayBranchStats.krishnagiri?.pendingCount || 0} proofs
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#b45309' }}>
                    ₹{(todayBranchStats.krishnagiri?.pendingAmount || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '8px', fontSize: '0.74rem', color: '#134e4a', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
                <span>Total All-Time Approved in Bank:</span>
                <span style={{ fontWeight: 900 }}>₹{(todayBranchStats.krishnagiri?.totalApprovedAmount || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Bengaluru Card */}
            <div style={{
              background: 'linear-gradient(135deg, #fdf4ff 0%, #fae8ff 100%)',
              border: '2px solid #f0abfc',
              borderRadius: '14px',
              padding: isMobile ? '1rem' : '1.15rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1rem', fontWeight: 900, color: '#86198f' }}>📍 Bengaluru Branch</span>
                    <span style={{ fontSize: '0.72rem', background: '#86198f', color: '#ffffff', padding: '2px 8px', borderRadius: '10px', fontWeight: 800 }}>
                      Manager: Dhanush
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBranch(selectedBranch === 'Bengaluru' ? 'all' : 'Bengaluru')}
                  style={{
                    background: selectedBranch === 'Bengaluru' ? '#86198f' : '#ffffff',
                    color: selectedBranch === 'Bengaluru' ? '#ffffff' : '#86198f',
                    border: '1px solid #86198f',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {selectedBranch === 'Bengaluru' ? '✓ Filtering' : 'Filter This'}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginTop: '10px' }}>
                <div style={{ background: '#ffffff', borderRadius: '10px', padding: '8px 10px', border: '1px solid #f5d0fe' }}>
                  <div style={{ fontSize: '0.7rem', color: '#86198f', fontWeight: 800 }}>TODAY APPROVED</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#86198f', marginTop: '2px' }}>
                    {todayBranchStats.bengaluru?.todayApprovedCount || 0} proofs
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#047857' }}>
                    ₹{(todayBranchStats.bengaluru?.todayApprovedAmount || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div style={{ background: '#ffffff', borderRadius: '10px', padding: '8px 10px', border: '1px solid #fde68a' }}>
                  <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 800 }}>PENDING IN QUEUE</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#d97706', marginTop: '2px' }}>
                    {todayBranchStats.bengaluru?.pendingCount || 0} proofs
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#b45309' }}>
                    ₹{(todayBranchStats.bengaluru?.pendingAmount || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '8px', fontSize: '0.74rem', color: '#701a75', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
                <span>Total All-Time Approved in Bank:</span>
                <span style={{ fontWeight: 900 }}>₹{(todayBranchStats.bengaluru?.totalApprovedAmount || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI Stats Cards (2x2 on Mobile, 4 columns on Desktop) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: isMobile ? '0.65rem' : '1rem',
        marginBottom: '1.25rem'
      }}>
        <div style={{ background: '#ffffff', borderRadius: '14px', border: '1.5px solid #e2e8f0', padding: isMobile ? '0.85rem' : '1.25rem' }}>
          <div style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>Total Proofs</div>
          <div style={{ fontSize: isMobile ? '1.5rem' : '1.85rem', fontWeight: 900, color: '#0f172a' }}>{displayStats.total}</div>
        </div>

        <div style={{ background: '#fffbeb', borderRadius: '14px', border: '2px solid #f59e0b', padding: isMobile ? '0.85rem' : '1.25rem', boxShadow: '0 4px 14px rgba(245, 158, 11, 0.12)' }}>
          <div style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 800, color: '#b45309', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Clock size={isMobile ? 14 : 16} /> Pending
          </div>
          <div style={{ fontSize: isMobile ? '1.5rem' : '1.85rem', fontWeight: 900, color: '#d97706' }}>
            {displayStats.pending}
          </div>
          <div style={{ fontSize: isMobile ? '0.68rem' : '0.74rem', color: '#92400e', fontWeight: 700, marginTop: '2px' }}>
            ₹{displayStats.pendingAmount?.toLocaleString('en-IN') || 0} Pending
          </div>
        </div>

        <div style={{ background: '#f0fdf4', borderRadius: '14px', border: '1.5px solid #86efac', padding: isMobile ? '0.85rem' : '1.25rem' }}>
          <div style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 800, color: '#15803d', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <CheckCircle2 size={isMobile ? 14 : 16} /> Verified
          </div>
          <div style={{ fontSize: isMobile ? '1.5rem' : '1.85rem', fontWeight: 900, color: '#16a34a' }}>{displayStats.approved}</div>
          <div style={{ fontSize: isMobile ? '0.68rem' : '0.74rem', color: '#15803d', fontWeight: 700, marginTop: '2px' }}>
            ₹{displayStats.approvedAmount?.toLocaleString('en-IN') || 0} in Bank
          </div>
        </div>

        <div style={{ background: '#fef2f2', borderRadius: '14px', border: '1.5px solid #fca5a5', padding: isMobile ? '0.85rem' : '1.25rem' }}>
          <div style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 800, color: '#b91c1c', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <XCircle size={isMobile ? 14 : 16} /> Rejected
          </div>
          <div style={{ fontSize: isMobile ? '1.5rem' : '1.85rem', fontWeight: 900, color: '#dc2626' }}>{displayStats.rejected}</div>
        </div>
      </div>

      {/* Approval Authorities Breakdown KPI Cards */}
      <div style={{ marginBottom: '1.25rem' }}>
        <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#475569', marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>🏢 Approval Authority Breakdown</span>
          </div>
          {approvalFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setApprovalFilter('all')}
              style={{ fontSize: '0.72rem', background: '#e2e8f0', color: '#334155', border: 'none', borderRadius: '6px', padding: '3px 9px', cursor: 'pointer', fontWeight: 800 }}
            >
              Clear Filter ✕
            </button>
          )}
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
          gap: isMobile ? '0.65rem' : '1rem'
        }}>
          {/* Krishnagiri BM Approval Card */}
          <div
            onClick={() => setApprovalFilter(approvalFilter === 'kg_bm' ? 'all' : 'kg_bm')}
            style={{
              background: '#f0fdfa',
              borderRadius: '14px',
              border: approvalFilter === 'kg_bm' ? '2.5px solid #0d9488' : '1.5px solid #99f6e4',
              padding: isMobile ? '0.85rem' : '1.15rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: approvalFilter === 'kg_bm' ? '0 4px 14px rgba(13, 148, 136, 0.2)' : 'none'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: isMobile ? '0.74rem' : '0.8rem', fontWeight: 800, color: '#0f766e' }}>
                📍 Krishnagiri BM Approval
              </span>
              {approvalFilter === 'kg_bm' && (
                <span style={{ fontSize: '0.65rem', background: '#0d9488', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>ACTIVE</span>
              )}
            </div>
            <div style={{ fontSize: isMobile ? '1.5rem' : '1.85rem', fontWeight: 900, color: '#0f766e' }}>
              {displayStats.krishnagiriBmApproved}
            </div>
            <div style={{ fontSize: isMobile ? '0.7rem' : '0.75rem', fontWeight: 800, color: '#047857', marginTop: '2px' }}>
              ₹{(displayStats.krishnagiriBmApprovedAmount || 0).toLocaleString('en-IN')} approved
            </div>
          </div>

          {/* Bengaluru BM Approval Card */}
          <div
            onClick={() => setApprovalFilter(approvalFilter === 'blr_bm' ? 'all' : 'blr_bm')}
            style={{
              background: '#fdf4ff',
              borderRadius: '14px',
              border: approvalFilter === 'blr_bm' ? '2.5px solid #c026d3' : '1.5px solid #f0abfc',
              padding: isMobile ? '0.85rem' : '1.15rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: approvalFilter === 'blr_bm' ? '0 4px 14px rgba(192, 38, 211, 0.2)' : 'none'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: isMobile ? '0.74rem' : '0.8rem', fontWeight: 800, color: '#86198f' }}>
                📍 Bengaluru BM Approval
              </span>
              {approvalFilter === 'blr_bm' && (
                <span style={{ fontSize: '0.65rem', background: '#c026d3', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>ACTIVE</span>
              )}
            </div>
            <div style={{ fontSize: isMobile ? '1.5rem' : '1.85rem', fontWeight: 900, color: '#86198f' }}>
              {displayStats.bengaluruBmApproved}
            </div>
            <div style={{ fontSize: isMobile ? '0.7rem' : '0.75rem', fontWeight: 800, color: '#047857', marginTop: '2px' }}>
              ₹{(displayStats.bengaluruBmApprovedAmount || 0).toLocaleString('en-IN')} approved
            </div>
          </div>

          {/* Admin Approval Card */}
          <div
            onClick={() => setApprovalFilter(approvalFilter === 'admin' ? 'all' : 'admin')}
            style={{
              background: '#eff6ff',
              borderRadius: '14px',
              border: approvalFilter === 'admin' ? '2.5px solid #2563eb' : '1.5px solid #93c5fd',
              padding: isMobile ? '0.85rem' : '1.15rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: approvalFilter === 'admin' ? '0 4px 14px rgba(37, 99, 235, 0.2)' : 'none'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: isMobile ? '0.74rem' : '0.8rem', fontWeight: 800, color: '#1e40af' }}>
                👑 Admin Approval
              </span>
              {approvalFilter === 'admin' && (
                <span style={{ fontSize: '0.65rem', background: '#2563eb', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>ACTIVE</span>
              )}
            </div>
            <div style={{ fontSize: isMobile ? '1.5rem' : '1.85rem', fontWeight: 900, color: '#1d4ed8' }}>
              {displayStats.adminApproved}
            </div>
            <div style={{ fontSize: isMobile ? '0.7rem' : '0.75rem', fontWeight: 800, color: '#047857', marginTop: '2px' }}>
              ₹{(displayStats.adminApprovedAmount || 0).toLocaleString('en-IN')} approved
            </div>
          </div>
        </div>
      </div>

      {successMsg && (
        <div style={{ background: '#dcfce7', border: '1.5px solid #86efac', color: '#15803d', padding: '12px 18px', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 800 }}>
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div style={{ background: '#fee2e2', border: '1.5px solid #fca5a5', color: '#b91c1c', padding: '12px 18px', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 800 }}>
          {errorMsg}
        </div>
      )}

      {/* Filter and Live Search Controls */}
      <div style={{ background: '#ffffff', borderRadius: '16px', border: '1.5px solid #cbd5e1', padding: isMobile ? '1rem' : '1.25rem', marginBottom: '1.25rem' }}>
        {!branch && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', paddingBottom: '10px', borderBottom: '1px solid #f1f5f9' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>📍 Select Branch:</span>
            {[
              { id: 'all', label: 'All Branches' },
              { id: 'Krishnagiri', label: '📍 Krishnagiri' },
              { id: 'Bengaluru', label: '📍 Bengaluru' }
            ].map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBranch(b.id)}
                style={{
                  padding: isMobile ? '5px 12px' : '6px 14px',
                  borderRadius: '16px',
                  border: selectedBranch === b.id ? '2px solid #0284c7' : '1px solid #cbd5e1',
                  background: selectedBranch === b.id ? '#e0f2fe' : '#ffffff',
                  color: selectedBranch === b.id ? '#0369a1' : '#475569',
                  fontSize: isMobile ? '0.78rem' : '0.84rem',
                  fontWeight: selectedBranch === b.id ? 900 : 700,
                  cursor: 'pointer'
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
        )}

        <div style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: '12px'
        }}>
          {/* Status Pills */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All (${displayStats.total})` },
              { id: 'pending', label: `⏳ Pending (${displayStats.pending})` },
              { id: 'approved', label: `✅ Approved (${displayStats.approved})` },
              { id: 'rejected', label: `❌ Rejected (${displayStats.rejected})` }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: isMobile ? '6px 12px' : '7px 16px',
                  borderRadius: '20px',
                  border: statusFilter === tab.id ? '2px solid #0284c7' : '1px solid #cbd5e1',
                  background: statusFilter === tab.id ? '#0284c7' : '#ffffff',
                  color: statusFilter === tab.id ? '#ffffff' : '#334155',
                  fontSize: isMobile ? '0.78rem' : '0.84rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ width: isMobile ? '100%' : 'auto', minWidth: isMobile ? '100%' : '320px', flex: 1, maxWidth: isMobile ? '100%' : '500px' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="🔍 Search UTR Number, 5000, Candidate, Payer, HR..."
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1.5px solid #0284c7',
                fontSize: '0.88rem',
                fontWeight: 700,
                background: '#ffffff',
                boxShadow: '0 2px 6px rgba(2, 132, 199, 0.08)'
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Content: Responsive Cards on Mobile, Wide Table on Desktop */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#64748b' }}>
          <RefreshCw size={32} className="animate-spin" style={{ margin: '0 auto 10px' }} />
          <p style={{ fontWeight: 800 }}>Loading payment proofs from database...</p>
        </div>
      ) : filteredProofs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', background: '#f8fafc', borderRadius: '18px', border: '1.5px dashed #cbd5e1', color: '#64748b' }}>
          <AlertCircle size={40} color="#94a3b8" style={{ marginBottom: '10px' }} />
          <h4 style={{ margin: '0 0 6px', fontWeight: 800, fontSize: '1.1rem', color: '#334155' }}>
            No Bank Proofs Found
          </h4>
          <p style={{ margin: 0, fontSize: '0.86rem' }}>
            No payment records match the current status filter or search query for {effectiveBranch ? `${effectiveBranch} Branch` : 'the selected criteria'}.
          </p>
        </div>
      ) : isMobile ? (
        /* ================= MOBILE RESPONSIVE CARDS ================= */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {filteredProofs.map((p, idx) => {
            const isActionLoading = actionLoadingId === p.id;
            const isApproved = p.status === 'approved';
            const isRejected = p.status === 'rejected';

            return (
              <div
                key={p.id || idx}
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: isApproved ? '1.5px solid #86efac' : isRejected ? '1.5px solid #fca5a5' : '2px solid #f59e0b',
                  padding: '1rem',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.04)'
                }}
              >
                {/* Header Row: Candidate & Status Pill */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#0f172a' }}>
                      <span style={{ color: '#64748b', fontSize: '0.88rem', marginRight: '6px' }}>#{idx + 1}</span>
                      {p.candidateName}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                      📅 {p.paymentDate || p.createdAt?.split('T')[0]} {p.createdAt ? `• ${new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                    </div>
                  </div>

                  <div>
                    {isApproved ? (
                      <span style={{ background: '#dcfce7', color: '#15803d', padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={13} /> Verified
                      </span>
                    ) : isRejected ? (
                      <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <XCircle size={13} /> Rejected
                      </span>
                    ) : (
                      <span style={{ background: '#fef3c7', color: '#b45309', padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={13} /> Pending
                      </span>
                    )}
                  </div>
                </div>

                {/* Candidate & HR Metadata Tags */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <span style={{
                    fontSize: '0.74rem',
                    background: p.branch === 'Bengaluru' ? '#fdf4ff' : '#f0fdfa',
                    color: p.branch === 'Bengaluru' ? '#86198f' : '#0f766e',
                    border: p.branch === 'Bengaluru' ? '1px solid #f0abfc' : '1px solid #99f6e4',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    fontWeight: 800
                  }}>
                    📍 {p.branch || 'Krishnagiri'}
                  </span>
                  <span style={{ fontSize: '0.74rem', background: '#e0f2fe', color: '#0369a1', padding: '3px 8px', borderRadius: '6px', fontWeight: 800 }}>
                    HR: {p.hrName || 'HR'} {p.hrCode ? `(${p.hrCode})` : ''}
                  </span>
                  {p.candidatePhone && (
                    <span style={{ fontSize: '0.74rem', background: '#f1f5f9', color: '#334155', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                      📞 {p.candidatePhone}
                    </span>
                  )}
                  {p.jobTitle && (
                    <span style={{ fontSize: '0.74rem', background: '#f8fafc', color: '#0284c7', border: '1px solid #bae6fd', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                      💼 {p.jobTitle}
                    </span>
                  )}
                </div>

                {/* Payer Account & Amount Box */}
                <div style={{
                  background: '#f8fafc',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '10px 12px',
                  marginBottom: '10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase' }}>
                      Payer (Account Holder)
                    </div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#0f172a', marginTop: '2px' }}>
                      {p.accountHolderName}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '1px' }}>
                      Mode: {p.paymentMode || 'UPI'}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.7rem', color: '#047857', fontWeight: 800, textTransform: 'uppercase' }}>
                      Amount
                    </div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#047857' }}>
                      ₹{(Number(p.amount) || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* UTR & Screenshot Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    padding: '5px 10px',
                    borderRadius: '8px',
                    fontFamily: 'monospace',
                    fontWeight: 800,
                    fontSize: '0.82rem'
                  }}>
                    <span>UTR: {p.utrNumber}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(p.utrNumber)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                      title="Copy UTR"
                    >
                      {copiedUtr === p.utrNumber ? <Check size={14} color="#059669" /> : <Copy size={14} color="#64748b" />}
                    </button>
                  </div>

                  {getProofScreenshots(p).length > 0 ? (
                    <button
                      type="button"
                      onClick={() => openReceiptModal(p)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#eff6ff',
                        border: '1.5px solid #bfdbfe',
                        color: '#1d4ed8',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      <Eye size={14} />
                      <span>{getProofScreenshots(p).length > 1 ? `View Receipts (${getProofScreenshots(p).length})` : 'View Receipt'}</span>
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>No receipt</span>
                  )}
                </div>

                {/* Action Buttons for Mobile */}
                {p.status === 'pending' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '8px', paddingTop: '4px', borderTop: '1px dashed #e2e8f0' }}>
                    <button
                      type="button"
                      onClick={() => handleVerify(p.id, 'approved')}
                      disabled={isActionLoading}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        background: '#16a34a',
                        color: '#ffffff',
                        border: 'none',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        fontSize: '0.85rem',
                        fontWeight: 900,
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(22, 163, 74, 0.3)'
                      }}
                    >
                      <CheckCircle2 size={16} />
                      <span>{isActionLoading ? 'Processing...' : 'Approve'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRejectModalProof(p)}
                      disabled={isActionLoading}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        background: '#fee2e2',
                        color: '#b91c1c',
                        border: '1.5px solid #fca5a5',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        fontSize: '0.85rem',
                        fontWeight: 900,
                        cursor: 'pointer'
                      }}
                    >
                      <X size={16} />
                      <span>Reject</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteProof(p)}
                      disabled={isActionLoading}
                      title="Delete Payment Proof"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#fef2f2',
                        color: '#dc2626',
                        border: '1px solid #fca5a5',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px dashed #e2e8f0', flexWrap: 'wrap', gap: '6px' }}>
                    <div style={{ fontSize: '0.74rem', color: isApproved ? '#15803d' : '#b91c1c', fontWeight: 700 }}>
                      {isApproved ? (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                            {isKgBmApproved(p) && (
                              <span style={{ fontSize: '0.68rem', background: '#0f766e', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                                📍 Krishnagiri BM Approved
                              </span>
                            )}
                            {isBlrBmApproved(p) && (
                              <span style={{ fontSize: '0.68rem', background: '#86198f', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                                📍 Bengaluru BM Approved
                              </span>
                            )}
                            {isAdminApproved(p) && (
                              <span style={{ fontSize: '0.68rem', background: '#1d4ed8', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                                👑 Admin Approved
                              </span>
                            )}
                          </div>
                          <div>✓ Verified in bank statement{p.verifiedAt ? ` on ${p.verifiedAt.split('T')[0]}` : ''}</div>
                          {p.verifiedByName && (
                            <div style={{ fontSize: '0.7rem', color: '#047857', marginTop: '2px', fontWeight: 800 }}>
                              Approved by: {p.verifiedByName}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div>Rejected: {p.adminNote || 'UTR not verified'}</div>
                          {p.verifiedByName && (
                            <div style={{ fontSize: '0.7rem', color: '#b91c1c', marginTop: '2px', fontWeight: 800 }}>
                              By: {p.verifiedByName}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handleVerify(p.id, 'pending')}
                        disabled={isActionLoading}
                        style={{
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          color: '#64748b',
                          padding: '5px 10px',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProof(p)}
                        disabled={isActionLoading}
                        title="Delete Payment Proof"
                        style={{
                          border: '1px solid #fca5a5',
                          background: '#fef2f2',
                          color: '#dc2626',
                          padding: '5px 8px',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ================= DESKTOP WIDE TABLE ================= */
        <div style={{ background: '#ffffff', borderRadius: '18px', border: '1.5px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#334155', fontWeight: 800 }}>
                  <th style={{ padding: '14px 12px', textAlign: 'center', width: '56px' }}>S.No</th>
                  <th style={{ padding: '14px 16px' }}>Date</th>
                  <th style={{ padding: '14px 16px' }}>Branch</th>
                  <th style={{ padding: '14px 16px' }}>HR Referrer</th>
                  <th style={{ padding: '14px 16px' }}>Candidate Details</th>
                  <th style={{ padding: '14px 16px' }}>Payer (Account Holder)</th>
                  <th style={{ padding: '14px 16px' }}>Amount (₹)</th>
                  <th style={{ padding: '14px 16px' }}>UTR / Ref No</th>
                  <th style={{ padding: '14px 16px' }}>Screenshot</th>
                  <th style={{ padding: '14px 16px' }}>Status</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center' }}>Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredProofs.map((p, idx) => {
                  const isActionLoading = actionLoadingId === p.id;
                  return (
                    <tr key={p.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '14px 12px', textAlign: 'center', fontWeight: 800, color: '#64748b' }}>
                        {idx + 1}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.paymentDate || p.createdAt?.split('T')[0]}</div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{p.createdAt ? new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</div>
                      </td>

                      <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                        <span style={{
                          fontSize: '0.76rem',
                          background: p.branch === 'Bengaluru' ? '#fdf4ff' : '#f0fdfa',
                          color: p.branch === 'Bengaluru' ? '#86198f' : '#0f766e',
                          border: p.branch === 'Bengaluru' ? '1px solid #f0abfc' : '1px solid #99f6e4',
                          padding: '3px 9px',
                          borderRadius: '6px',
                          fontWeight: 800
                        }}>
                          📍 {p.branch || 'Krishnagiri'}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{p.hrName || 'HR Member'}</div>
                        {p.hrCode && (
                          <span style={{ fontSize: '0.74rem', color: '#0369a1', background: '#e0f2fe', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                            {p.hrCode}
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 900, color: '#0f172a' }}>{p.candidateName}</div>
                        {p.candidatePhone && <div style={{ fontSize: '0.76rem', color: '#64748b' }}>📞 {p.candidatePhone}</div>}
                        {p.jobTitle && <div style={{ fontSize: '0.74rem', color: '#0284c7', fontWeight: 700 }}>{p.jobTitle}</div>}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{
                          fontWeight: 900,
                          color: '#1e293b',
                          background: '#f1f5f9',
                          border: '1px solid #cbd5e1',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          display: 'inline-block'
                        }}>
                          {p.accountHolderName}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                          Mode: {p.paymentMode}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#047857' }}>
                          ₹{(Number(p.amount) || 0).toLocaleString('en-IN')}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          fontFamily: 'monospace',
                          fontWeight: 800,
                          fontSize: '0.84rem'
                        }}>
                          <span>{p.utrNumber}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(p.utrNumber)}
                            style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                            title="Copy UTR"
                          >
                            {copiedUtr === p.utrNumber ? <Check size={14} color="#059669" /> : <Copy size={14} color="#64748b" />}
                          </button>
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        {getProofScreenshots(p).length > 0 ? (
                          <button
                            type="button"
                            onClick={() => openReceiptModal(p)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: '#eff6ff',
                              border: '1.5px solid #bfdbfe',
                              color: '#1d4ed8',
                              padding: '5px 12px',
                              borderRadius: '8px',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            <Eye size={14} />
                            <span>{getProofScreenshots(p).length > 1 ? `View Proofs (${getProofScreenshots(p).length})` : 'View Proof'}</span>
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>No receipt</span>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        {p.status === 'approved' ? (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                              <span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <CheckCircle2 size={13} /> Verified
                              </span>
                              {isKgBmApproved(p) && (
                                <span style={{ fontSize: '0.68rem', background: '#0f766e', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                                  📍 Krishnagiri BM
                                </span>
                              )}
                              {isBlrBmApproved(p) && (
                                <span style={{ fontSize: '0.68rem', background: '#86198f', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                                  📍 Bengaluru BM
                                </span>
                              )}
                              {isAdminApproved(p) && (
                                <span style={{ fontSize: '0.68rem', background: '#1d4ed8', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                                  👑 Admin
                                </span>
                              )}
                            </div>
                            {p.verifiedByName ? (
                              <div style={{ fontSize: '0.72rem', color: '#15803d', fontWeight: 700, marginTop: '3px' }}>
                                Approved by {p.verifiedByName}
                              </div>
                            ) : p.verifiedAt ? (
                              <div style={{ fontSize: '0.7rem', color: '#15803d', marginTop: '3px' }}>on {p.verifiedAt.split('T')[0]}</div>
                            ) : null}
                          </div>
                        ) : p.status === 'rejected' ? (
                          <div>
                            <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: '12px', fontSize: '0.76rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <XCircle size={13} /> Rejected
                            </span>
                            {p.adminNote && <div style={{ fontSize: '0.72rem', color: '#b91c1c', marginTop: '2px', maxWidth: '140px' }}>{p.adminNote}</div>}
                            {p.verifiedByName && <div style={{ fontSize: '0.7rem', color: '#b91c1c', marginTop: '2px' }}>By: {p.verifiedByName}</div>}
                          </div>
                        ) : (
                          <span style={{ background: '#fef3c7', color: '#b45309', padding: '4px 10px', borderRadius: '12px', fontSize: '0.76rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={13} /> Pending
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          {p.status === 'pending' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleVerify(p.id, 'approved')}
                                disabled={isActionLoading}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  background: '#16a34a',
                                  color: '#ffffff',
                                  border: 'none',
                                  padding: '6px 12px',
                                  borderRadius: '8px',
                                  fontSize: '0.78rem',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)'
                                }}
                              >
                                <CheckCircle2 size={14} />
                                <span>{isActionLoading ? '...' : 'Approve'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setRejectModalProof(p)}
                                disabled={isActionLoading}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  background: '#fee2e2',
                                  color: '#b91c1c',
                                  border: '1px solid #fca5a5',
                                  padding: '6px 12px',
                                  borderRadius: '8px',
                                  fontSize: '0.78rem',
                                  fontWeight: 800,
                                  cursor: 'pointer'
                                }}
                              >
                                <X size={14} />
                                <span>Reject</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleVerify(p.id, 'pending')}
                              disabled={isActionLoading}
                              style={{
                                border: '1px solid #cbd5e1',
                                background: '#ffffff',
                                color: '#64748b',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              Reset to Pending
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteProof(p)}
                            disabled={isActionLoading}
                            title="Delete Payment Proof"
                            style={{
                              border: '1px solid #fca5a5',
                              background: '#fef2f2',
                              color: '#dc2626',
                              padding: '5px 8px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center'
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REJECTION REASON MODAL */}
      {rejectModalProof && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '480px',
            width: '100%',
            padding: '1.75rem',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
          }}>
            <h4 style={{ margin: '0 0 10px', fontSize: '1.15rem', fontWeight: 900, color: '#b91c1c' }}>
              Reject Payment Proof
            </h4>
            <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: '#475569' }}>
              Candidate: <strong>{rejectModalProof.candidateName}</strong> | Amount: <strong>₹{rejectModalProof.amount}</strong> | UTR: <strong>{rejectModalProof.utrNumber}</strong>
            </p>

            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#334155', marginBottom: '6px' }}>
              Rejection Reason (will be shown to HR):
            </label>
            <textarea
              rows="3"
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="e.g. UTR not matched in company bank statement / Amount not received"
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1.5px solid #cbd5e1',
                fontSize: '0.86rem',
                marginBottom: '1.25rem'
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setRejectModalProof(null)}
                style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#64748b', fontWeight: 700, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleVerify(rejectModalProof.id, 'rejected', rejectReason || 'UTR not verified in bank statement')}
                style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', background: '#dc2626', color: '#ffffff', fontWeight: 800, cursor: 'pointer' }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL IMAGE LIGHTBOX MODAL (Supports Multiple Photos) */}
      {selectedImage && (
        <div
          onClick={() => { setSelectedImage(null); setSelectedImages([]); }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.88)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10001,
            padding: '2rem'
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', maxWidth: '90vw', maxHeight: '85vh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => { setSelectedImage(null); setSelectedImages([]); }}
              style={{
                position: 'absolute',
                top: '-40px',
                right: '0px',
                background: '#ffffff',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                fontWeight: 900
              }}
            >
              ✕
            </button>
            {selectedImages.length > 1 && (
              <div style={{ color: '#ffffff', fontWeight: 800, fontSize: '0.85rem', background: 'rgba(255,255,255,0.16)', padding: '4px 12px', borderRadius: '999px' }}>
                Photo {selectedImageIdx + 1} of {selectedImages.length}
              </div>
            )}
            <img
              src={(selectedImages[selectedImageIdx] || selectedImage).startsWith('http') ? (selectedImages[selectedImageIdx] || selectedImage) : `${API_URL}${selectedImages[selectedImageIdx] || selectedImage}`}
              alt="Payment Receipt"
              style={{ maxWidth: '100%', maxHeight: '72vh', borderRadius: '12px', border: '2px solid #ffffff' }}
            />
            {selectedImages.length > 1 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {selectedImages.map((img, idx) => (
                  <img
                    key={idx}
                    src={img.startsWith('http') ? img : `${API_URL}${img}`}
                    alt={`Thumb ${idx + 1}`}
                    onClick={() => setSelectedImageIdx(idx)}
                    style={{
                      width: '54px',
                      height: '54px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      border: idx === selectedImageIdx ? '3px solid #38bdf8' : '2px solid rgba(255,255,255,0.4)'
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
