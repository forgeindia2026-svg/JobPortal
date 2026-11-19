import React, { useState, useEffect } from 'react';
import {
  Building2, CheckCircle2, Clock, XCircle, Search,
  Eye, Copy, Check, RefreshCw, AlertCircle, FileText, Image as ImageIcon,
  CheckCheck, X, Filter, Download
} from 'lucide-react';

export default function BankProofAdminManager({ API_URL, currentUser }) {
  const [proofs, setProofs] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, approvedAmount: 0, pendingAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedImage, setSelectedImage] = useState(null);
  const [copiedUtr, setCopiedUtr] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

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

      const res = await fetch(`${API_URL}/api/bank-proofs/admin/all?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProofs(data.proofs || []);
        setStats(data.stats || { total: 0, pending: 0, approved: 0, rejected: 0, approvedAmount: 0, pendingAmount: 0 });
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
  }, [API_URL, statusFilter]);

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

      const res = await fetch(`${API_URL}/api/bank-proofs/verify/${proofId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          adminNote,
          verifiedBy: currentUser?.id || currentUser?._id || 'Admin',
          verifiedByName: currentUser?.name || 'Admin Management'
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

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedUtr(text);
    setTimeout(() => setCopiedUtr(''), 2000);
  };

  return (
    <div style={{ padding: '1.25rem', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Hero Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 50%, #0c4a6e 100%)',
        borderRadius: '20px',
        padding: '1.75rem',
        color: '#ffffff',
        marginBottom: '1.5rem',
        boxShadow: '0 10px 25px -5px rgba(2, 132, 199, 0.4)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div style={{ background: 'rgba(255, 255, 255, 0.2)', padding: '8px', borderRadius: '12px' }}>
              <Building2 size={26} color="#ffffff" />
            </div>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900 }}>
              FIC Bank Payment Proofs Central 💳
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#e0f2fe', maxWidth: '800px', lineHeight: 1.5 }}>
            Verify candidate fees (₹5,000, ₹6,000, etc.) transferred directly to company accounts. Enter UTR Number or Amount in the search bar below to instantly identify the HR, Candidate & Payer Account!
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
            padding: '10px 20px',
            borderRadius: '12px',
            fontSize: '0.9rem',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* KPI Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#ffffff', borderRadius: '16px', border: '1.5px solid #e2e8f0', padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>Total Proofs Submitted</div>
          <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#0f172a' }}>{stats.total}</div>
        </div>

        <div style={{ background: '#fffbeb', borderRadius: '16px', border: '2px solid #f59e0b', padding: '1.25rem', boxShadow: '0 4px 14px rgba(245, 158, 11, 0.15)' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#b45309', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Clock size={16} /> Pending Verification
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#d97706' }}>
            {stats.pending}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#92400e', fontWeight: 700, marginTop: '2px' }}>
            ₹{stats.pendingAmount?.toLocaleString('en-IN') || 0} Pending Confirmation
          </div>
        </div>

        <div style={{ background: '#f0fdf4', borderRadius: '16px', border: '1.5px solid #86efac', padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#15803d', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={16} /> Total Verified / Confirmed
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#16a34a' }}>{stats.approved}</div>
          <div style={{ fontSize: '0.74rem', color: '#15803d', fontWeight: 700, marginTop: '2px' }}>
            ₹{stats.approvedAmount?.toLocaleString('en-IN') || 0} Verified in Bank
          </div>
        </div>

        <div style={{ background: '#fef2f2', borderRadius: '16px', border: '1.5px solid #fca5a5', padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#b91c1c', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <XCircle size={16} /> Rejected Proofs
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#dc2626' }}>{stats.rejected}</div>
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
      <div style={{ background: '#ffffff', borderRadius: '16px', border: '1.5px solid #cbd5e1', padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          {/* Status Pills */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All (${stats.total})` },
              { id: 'pending', label: `⏳ Pending (${stats.pending})` },
              { id: 'approved', label: `✅ Approved (${stats.approved})` },
              { id: 'rejected', label: `❌ Rejected (${stats.rejected})` }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: '7px 16px',
                  borderRadius: '20px',
                  border: statusFilter === tab.id ? '2px solid #0284c7' : '1px solid #cbd5e1',
                  background: statusFilter === tab.id ? '#0284c7' : '#ffffff',
                  color: statusFilter === tab.id ? '#ffffff' : '#334155',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ minWidth: '320px', flex: 1, maxWidth: '500px' }}>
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
                fontSize: '0.9rem',
                fontWeight: 700,
                background: '#ffffff',
                boxShadow: '0 2px 6px rgba(2, 132, 199, 0.08)'
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#64748b' }}>
          <RefreshCw size={32} className="animate-spin" style={{ margin: '0 auto 10px' }} />
          <p style={{ fontWeight: 800 }}>Loading payment proofs from database...</p>
        </div>
      ) : proofs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', background: '#f8fafc', borderRadius: '18px', border: '1.5px dashed #cbd5e1', color: '#64748b' }}>
          <AlertCircle size={40} color="#94a3b8" style={{ marginBottom: '10px' }} />
          <h4 style={{ margin: '0 0 6px', fontWeight: 800, fontSize: '1.1rem', color: '#334155' }}>
            No Bank Proofs Found
          </h4>
          <p style={{ margin: 0, fontSize: '0.86rem' }}>
            No payment records match the current status filter or search query.
          </p>
        </div>
      ) : (
        <div style={{ background: '#ffffff', borderRadius: '18px', border: '1.5px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#334155', fontWeight: 800 }}>
                  <th style={{ padding: '14px 16px' }}>Date</th>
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
                {proofs.map((p, idx) => {
                  const isActionLoading = actionLoadingId === p.id;
                  return (
                    <tr key={p.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '14px 16px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.paymentDate || p.createdAt?.split('T')[0]}</div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{p.createdAt ? new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</div>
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
                        {p.screenshotUrl ? (
                          <button
                            type="button"
                            onClick={() => setSelectedImage(p.screenshotUrl)}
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
                            <span>View Proof</span>
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>No receipt</span>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        {p.status === 'approved' ? (
                          <div>
                            <span style={{ background: '#dcfce7', color: '#15803d', padding: '4px 10px', borderRadius: '12px', fontSize: '0.76rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle2 size={13} /> Verified
                            </span>
                            {p.verifiedAt && <div style={{ fontSize: '0.7rem', color: '#15803d', marginTop: '3px' }}>on {p.verifiedAt.split('T')[0]}</div>}
                          </div>
                        ) : p.status === 'rejected' ? (
                          <div>
                            <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: '12px', fontSize: '0.76rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <XCircle size={13} /> Rejected
                            </span>
                            {p.adminNote && <div style={{ fontSize: '0.72rem', color: '#b91c1c', marginTop: '2px', maxWidth: '140px' }}>{p.adminNote}</div>}
                          </div>
                        ) : (
                          <span style={{ background: '#fef3c7', color: '#b45309', padding: '4px 10px', borderRadius: '12px', fontSize: '0.76rem', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={13} /> Pending
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        {p.status === 'pending' ? (
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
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
                          </div>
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

      {/* FULL IMAGE LIGHTBOX MODAL */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.88)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10001,
            padding: '2rem'
          }}
        >
          <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }}>
            <button
              onClick={() => setSelectedImage(null)}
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
            <img
              src={selectedImage.startsWith('http') ? selectedImage : `${API_URL}${selectedImage}`}
              alt="Payment Receipt"
              style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: '12px', border: '2px solid #ffffff' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
