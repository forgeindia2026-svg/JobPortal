import React, { useState, useEffect } from 'react';
import {
  CreditCard, Plus, CheckCircle2, Clock, XCircle, Search,
  Upload, Eye, Copy, Check, RefreshCw, AlertCircle, FileText, Image as ImageIcon, X
} from 'lucide-react';

export default function BankProofHrView({ API_URL, currentUser }) {
  const [proofs, setProofs] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, approvedAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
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
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Mobile detection
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Form State
  const [formData, setFormData] = useState({
    candidateName: '',
    candidatePhone: '',
    jobTitle: '',
    bankName: '',
    accountHolderName: '',
    amount: '',
    utrNumber: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMode: 'Google Pay / UPI',
    screenshotBase64: '',
    screenshotBase64List: []
  });

  const loadProofs = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/bank-proofs/hr/${currentUser?.id || currentUser?._id}`);
      if (res.ok) {
        const data = await res.json();
        setProofs(data.proofs || []);
        setStats(data.stats || { total: 0, pending: 0, approved: 0, rejected: 0, approvedAmount: 0 });
      }
    } catch (err) {
      console.error('Error loading bank proofs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.id || currentUser?._id) {
      loadProofs();
    }
  }, [API_URL, currentUser]);

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = [];
    for (const file of files) {
      if (file.size > 8 * 1024 * 1024) {
        setErrorMsg(`"${file.name}" exceeds 8MB limit and was skipped.`);
        continue;
      }
      validFiles.push(file);
    }
    if (validFiles.length === 0) return;

    Promise.all(
      validFiles.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(file);
          })
      )
    ).then((results) => {
      const cleanResults = results.filter(Boolean);
      setFormData((prev) => {
        const combined = [...(prev.screenshotBase64List || []), ...cleanResults].slice(0, 10);
        return {
          ...prev,
          screenshotBase64List: combined,
          screenshotBase64: combined[0] || ''
        };
      });
    });
    e.target.value = '';
  };

  const removeScreenshot = (idxToRemove) => {
    setFormData((prev) => {
      const updated = (prev.screenshotBase64List || []).filter((_, i) => i !== idxToRemove);
      return {
        ...prev,
        screenshotBase64List: updated,
        screenshotBase64: updated[0] || ''
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!formData.candidateName.trim()) {
      setErrorMsg('Candidate Name is required.');
      return;
    }
    if (!formData.accountHolderName.trim()) {
      setErrorMsg('Account Holder Name (Payer Name) is required.');
      return;
    }
    if (!formData.amount || Number(formData.amount) <= 0) {
      setErrorMsg('Please enter a valid transfer amount.');
      return;
    }
    if (!formData.utrNumber.trim()) {
      setErrorMsg('UTR / Transaction Reference Number is required.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`${API_URL}/api/bank-proofs/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hrId: currentUser?.id || currentUser?._id,
          hrName: currentUser?.name || '',
          hrCode: currentUser?.referralCode || currentUser?.employeeId || '',
          ...formData,
          amount: Number(formData.amount)
        })
      });

      const data = await res.json();
      if (res.ok) {
        setSuccessMsg('✅ Bank payment proof submitted successfully! Admin will verify against bank statement.');
        setShowModal(false);
        setFormData({
          candidateName: '',
          candidatePhone: '',
          jobTitle: '',
          bankName: '',
          accountHolderName: '',
          amount: '',
          utrNumber: '',
          paymentDate: new Date().toISOString().split('T')[0],
          paymentMode: 'Google Pay / UPI',
          screenshotBase64: '',
          screenshotBase64List: []
        });
        loadProofs();
      } else {
        setErrorMsg(data.error || 'Failed to submit payment proof.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while submitting proof.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedUtr(text);
    setTimeout(() => setCopiedUtr(''), 2000);
  };

  const filteredProofs = proofs.filter(p => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q ||
      (p.candidateName || '').toLowerCase().includes(q) ||
      (p.accountHolderName || '').toLowerCase().includes(q) ||
      (p.utrNumber || '').toLowerCase().includes(q) ||
      String(p.amount || '').includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div style={{ padding: isMobile ? '0.75rem' : '1rem', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Header Card */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        borderRadius: isMobile ? '16px' : '20px',
        padding: isMobile ? '1.2rem' : '1.75rem',
        color: '#ffffff',
        marginBottom: '1.25rem',
        boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.3)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ flex: 1, minWidth: '260px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div style={{ background: 'rgba(2, 132, 199, 0.25)', padding: '8px', borderRadius: '12px', border: '1px solid rgba(2, 132, 199, 0.4)' }}>
              <CreditCard size={isMobile ? 22 : 26} color="#38bdf8" />
            </div>
            <h2 style={{ margin: 0, fontSize: isMobile ? '1.25rem' : '1.5rem', fontWeight: 900, color: '#f8fafc' }}>
              Candidate Bank Payment Proofs
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: isMobile ? '0.82rem' : '0.9rem', color: '#94a3b8', maxWidth: '750px', lineHeight: 1.5 }}>
            Did your candidate transfer fees (₹5,000, ₹6,000, etc.) directly to the company bank account? Submit their UTR Number, Payer Account Name & Screenshot here so Admin can verify and credit your placement!
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            color: '#ffffff',
            border: 'none',
            padding: isMobile ? '10px 18px' : '12px 24px',
            borderRadius: '12px',
            fontSize: isMobile ? '0.88rem' : '0.95rem',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(2, 132, 199, 0.4)',
            width: isMobile ? '100%' : 'auto'
          }}
        >
          <Plus size={18} />
          <span>+ Submit New Bank Proof</span>
        </button>
      </div>

      {/* KPI Cards (2x2 on Mobile, 4 columns on Desktop) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: isMobile ? '0.65rem' : '1rem',
        marginBottom: '1.25rem'
      }}>
        <div style={{ background: '#ffffff', borderRadius: '14px', border: '1.5px solid #e2e8f0', padding: isMobile ? '0.85rem' : '1.25rem' }}>
          <div style={{ fontSize: isMobile ? '0.72rem' : '0.82rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>Total Submitted</div>
          <div style={{ fontSize: isMobile ? '1.5rem' : '1.8rem', fontWeight: 900, color: '#0f172a' }}>{stats.total}</div>
        </div>
        <div style={{ background: '#fffbeb', borderRadius: '14px', border: '1.5px solid #fde68a', padding: isMobile ? '0.85rem' : '1.25rem' }}>
          <div style={{ fontSize: isMobile ? '0.72rem' : '0.82rem', fontWeight: 800, color: '#d97706', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Clock size={isMobile ? 14 : 16} /> Pending
          </div>
          <div style={{ fontSize: isMobile ? '1.5rem' : '1.8rem', fontWeight: 900, color: '#b45309' }}>{stats.pending}</div>
        </div>
        <div style={{ background: '#f0fdf4', borderRadius: '14px', border: '1.5px solid #bbf7d0', padding: isMobile ? '0.85rem' : '1.25rem' }}>
          <div style={{ fontSize: isMobile ? '0.72rem' : '0.82rem', fontWeight: 800, color: '#16a34a', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <CheckCircle2 size={isMobile ? 14 : 16} /> Verified
          </div>
          <div style={{ fontSize: isMobile ? '1.5rem' : '1.8rem', fontWeight: 900, color: '#15803d' }}>{stats.approved}</div>
        </div>
        <div style={{ background: '#eff6ff', borderRadius: '14px', border: '1.5px solid #bfdbfe', padding: isMobile ? '0.85rem' : '1.25rem' }}>
          <div style={{ fontSize: isMobile ? '0.72rem' : '0.82rem', fontWeight: 800, color: '#2563eb', marginBottom: '4px' }}>Approved (₹)</div>
          <div style={{ fontSize: isMobile ? '1.35rem' : '1.8rem', fontWeight: 900, color: '#1d4ed8' }}>₹{stats.approvedAmount.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {successMsg && (
        <div style={{ background: '#dcfce7', border: '1.5px solid #86efac', color: '#15803d', padding: '12px 16px', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 700, fontSize: '0.92rem' }}>
          {successMsg}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        border: '1.5px solid #e2e8f0',
        padding: isMobile ? '0.85rem' : '1rem',
        marginBottom: '1.25rem',
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between',
        alignItems: isMobile ? 'stretch' : 'center',
        gap: '10px'
      }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {['all', 'pending', 'approved', 'rejected'].map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={{
                padding: isMobile ? '5px 12px' : '6px 14px',
                borderRadius: '20px',
                border: statusFilter === st ? '2px solid #0284c7' : '1px solid #cbd5e1',
                background: statusFilter === st ? '#0284c7' : '#ffffff',
                color: statusFilter === st ? '#ffffff' : '#475569',
                fontSize: isMobile ? '0.78rem' : '0.82rem',
                fontWeight: 800,
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {st === 'all' ? `All (${proofs.length})` : `${st} (${proofs.filter(p => p.status === st).length})`}
            </button>
          ))}
        </div>

        <div style={{ width: isMobile ? '100%' : 'auto', minWidth: isMobile ? '100%' : '280px', flex: 1, maxWidth: isMobile ? '100%' : '400px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="🔍 Search candidate, UTR, payer, amount..."
            style={{
              width: '100%',
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.86rem',
              fontWeight: 600
            }}
          />
        </div>
      </div>

      {/* Proofs List: Responsive Cards on Mobile, Table on Desktop */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
          <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 10px' }} />
          <p style={{ fontWeight: 700 }}>Loading submitted bank proofs...</p>
        </div>
      ) : filteredProofs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3.5rem', background: '#f8fafc', borderRadius: '16px', border: '1.5px dashed #cbd5e1', color: '#64748b' }}>
          <AlertCircle size={36} color="#94a3b8" style={{ marginBottom: '8px' }} />
          <p style={{ fontWeight: 800, fontSize: '1rem', margin: '0 0 6px' }}>No payment proofs found</p>
          <p style={{ fontSize: '0.85rem', margin: 0 }}>Click <strong>"+ Submit New Bank Proof"</strong> above to register a candidate payment!</p>
        </div>
      ) : isMobile ? (
        /* ================= HR MOBILE RESPONSIVE CARDS ================= */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {filteredProofs.map((p, idx) => {
            const isApproved = p.status === 'approved';
            const isRejected = p.status === 'rejected';

            return (
              <div
                key={p.id || idx}
                style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  border: isApproved ? '1.5px solid #86efac' : isRejected ? '1.5px solid #fca5a5' : '1.5px solid #fde68a',
                  padding: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                }}
              >
                {/* Header: Candidate & Status Pill */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0f172a' }}>
                      {p.candidateName}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                      📅 {p.paymentDate || p.createdAt?.split('T')[0]}
                    </div>
                  </div>

                  <div>
                    {isApproved ? (
                      <span style={{ background: '#dcfce7', color: '#15803d', padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={13} /> Verified
                      </span>
                    ) : isRejected ? (
                      <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <XCircle size={13} /> Rejected
                      </span>
                    ) : (
                      <span style={{ background: '#fef3c7', color: '#b45309', padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={13} /> Pending
                      </span>
                    )}
                  </div>
                </div>

                {/* Candidate Phone and Job */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {p.candidatePhone && (
                    <span style={{ fontSize: '0.74rem', background: '#f1f5f9', color: '#334155', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                      📞 {p.candidatePhone}
                    </span>
                  )}
                  {p.jobTitle && (
                    <span style={{ fontSize: '0.74rem', background: '#f0f9ff', color: '#0284c7', border: '1px solid #bae6fd', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                      💼 {p.jobTitle}
                    </span>
                  )}
                </div>

                {/* Payer Account & Amount Box */}
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  marginBottom: '10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Payer (Account Holder)
                    </div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0369a1', marginTop: '2px' }}>
                      {p.accountHolderName}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '1px' }}>
                      Mode: {p.paymentMode || 'UPI'}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.68rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>
                      Amount
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#047857' }}>
                      ₹{(Number(p.amount) || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* UTR & Screenshot Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: p.adminNote ? '8px' : '0', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#f1f5f9',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fontSize: '0.8rem'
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
                        gap: '4px',
                        background: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#1d4ed8',
                        padding: '5px 10px',
                        borderRadius: '6px',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      <Eye size={13} />
                      <span>{getProofScreenshots(p).length > 1 ? `View Receipts (${getProofScreenshots(p).length})` : 'View Receipt'}</span>
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>No receipt</span>
                  )}
                </div>

                {/* Admin Note if any */}
                {p.adminNote && (
                  <div style={{
                    marginTop: '8px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: isRejected ? '#fef2f2' : '#f0fdf4',
                    border: `1px solid ${isRejected ? '#fca5a5' : '#86efac'}`,
                    fontSize: '0.76rem',
                    color: isRejected ? '#b91c1c' : '#15803d',
                    fontWeight: 700
                  }}>
                    Admin Note: {p.adminNote}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ================= DESKTOP TABLE ================= */
        <div style={{ background: '#ffffff', borderRadius: '16px', border: '1.5px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1.5px solid #e2e8f0', color: '#475569', fontWeight: 800 }}>
                  <th style={{ padding: '12px 16px' }}>Date</th>
                  <th style={{ padding: '12px 16px' }}>Candidate</th>
                  <th style={{ padding: '12px 16px' }}>Payer (Account Holder)</th>
                  <th style={{ padding: '12px 16px' }}>Amount</th>
                  <th style={{ padding: '12px 16px' }}>UTR / Ref No</th>
                  <th style={{ padding: '12px 16px' }}>Screenshot</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Admin Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredProofs.map((p, idx) => (
                  <tr key={p.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {p.paymentDate || p.createdAt?.split('T')[0]}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{p.candidateName}</div>
                      {p.candidatePhone && <div style={{ fontSize: '0.76rem', color: '#64748b' }}>📞 {p.candidatePhone}</div>}
                      {p.jobTitle && <div style={{ fontSize: '0.74rem', color: '#0284c7', fontWeight: 700 }}>{p.jobTitle}</div>}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 800, color: '#0369a1', background: '#e0f2fe', padding: '3px 8px', borderRadius: '6px', display: 'inline-block' }}>
                        {p.accountHolderName}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>{p.paymentMode}</div>
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 900, color: '#047857', fontSize: '0.98rem' }}>
                      ₹{(Number(p.amount) || 0).toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f1f5f9', padding: '4px 8px', borderRadius: '6px', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.82rem' }}>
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
                    <td style={{ padding: '12px 16px' }}>
                      {getProofScreenshots(p).length > 0 ? (
                        <button
                          type="button"
                          onClick={() => openReceiptModal(p)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: '#eff6ff',
                            border: '1px solid #bfdbfe',
                            color: '#1d4ed8',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '0.76rem',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                        >
                          <Eye size={13} />
                          <span>{getProofScreenshots(p).length > 1 ? `View Proofs (${getProofScreenshots(p).length})` : 'View Proof'}</span>
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>No receipt</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {p.status === 'approved' ? (
                        <span style={{ background: '#dcfce7', color: '#15803d', padding: '4px 10px', borderRadius: '12px', fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <CheckCircle2 size={13} /> Verified
                        </span>
                      ) : p.status === 'rejected' ? (
                        <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: '12px', fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <XCircle size={13} /> Rejected
                        </span>
                      ) : (
                        <span style={{ background: '#fef3c7', color: '#b45309', padding: '4px 10px', borderRadius: '12px', fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={13} /> Pending Verification
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: '#64748b' }}>
                      {p.adminNote || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBMISSION MODAL */}
      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.7)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: isMobile ? '16px' : '20px',
            maxWidth: '650px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: isMobile ? '1.25rem' : '2rem',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#64748b'
              }}
            >
              <X size={18} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.85rem' }}>
              <div style={{ background: '#e0f2fe', padding: '8px', borderRadius: '10px' }}>
                <CreditCard size={22} color="#0284c7" />
              </div>
              <h3 style={{ margin: 0, fontSize: isMobile ? '1.1rem' : '1.25rem', fontWeight: 900, color: '#0f172a' }}>
                Submit Candidate Bank Payment Proof
              </h3>
            </div>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.82rem', color: '#64748b' }}>
              Please enter the exact details of the transaction so Admin can verify against the bank statement.
            </p>

            {errorMsg && (
              <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#b91c1c', padding: '10px 14px', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem', fontWeight: 700 }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    Candidate Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.candidateName}
                    onChange={e => setFormData({ ...formData, candidateName: e.target.value })}
                    placeholder="e.g. Ramesh Kumar"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    Candidate Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={formData.candidatePhone}
                    onChange={e => setFormData({ ...formData, candidatePhone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ background: '#f0f9ff', padding: '0.85rem', borderRadius: '12px', border: '1.5px solid #bae6fd', marginBottom: '0.85rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#0369a1', marginBottom: '4px' }}>
                      Account Holder Name (Payer Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.accountHolderName}
                      onChange={e => setFormData({ ...formData, accountHolderName: e.target.value })}
                      placeholder="Name on bank account / UPI used"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #7dd3fc', fontWeight: 800, background: '#ffffff' }}
                    />
                    <span style={{ fontSize: '0.7rem', color: '#0284c7', display: 'block', marginTop: '3px' }}>
                      Yaru account-la irunthu payment vanthathu (Father/Candidate/Self)
                    </span>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#0369a1', marginBottom: '4px' }}>
                      Transferred Amount (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      value={formData.amount}
                      onChange={e => setFormData({ ...formData, amount: e.target.value })}
                      placeholder="e.g. 5000 or 6000"
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #7dd3fc', fontWeight: 900, color: '#047857', background: '#ffffff', fontSize: '1rem' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.2fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    UTR / Transaction Reference Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.utrNumber}
                    onChange={e => setFormData({ ...formData, utrNumber: e.target.value })}
                    placeholder="12-digit UPI Ref or Bank UTR"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 800, fontFamily: 'monospace' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    Payment Mode
                  </label>
                  <select
                    value={formData.paymentMode}
                    onChange={e => setFormData({ ...formData, paymentMode: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}
                  >
                    <option value="Google Pay / UPI">Google Pay / UPI</option>
                    <option value="PhonePe">PhonePe</option>
                    <option value="Paytm UPI">Paytm UPI</option>
                    <option value="IMPS / Net Banking">IMPS / Net Banking</option>
                    <option value="NEFT / RTGS">NEFT / RTGS</option>
                    <option value="Direct Cash Deposit">Direct Cash Deposit</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={formData.paymentDate}
                    onChange={e => setFormData({ ...formData, paymentDate: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    Job Role / Bank (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.jobTitle}
                    onChange={e => setFormData({ ...formData, jobTitle: e.target.value })}
                    placeholder="e.g. Axis Gold Loan or IT Fullstack"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              {/* Screenshot Upload (Multiple) */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '6px' }}>
                  Payment Screenshots / Receipts (Multiple Photos Supported)
                </label>

                {(formData.screenshotBase64List || []).length > 0 && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))',
                    gap: '10px',
                    marginBottom: '10px'
                  }}>
                    {(formData.screenshotBase64List || []).map((imgSrc, idx) => (
                      <div key={idx} style={{ position: 'relative', borderRadius: '8px', border: '1px solid #cbd5e1', overflow: 'hidden', background: '#f8fafc', height: '84px' }}>
                        <img
                          src={imgSrc}
                          alt={`Screenshot ${idx + 1}`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                        <button
                          type="button"
                          onClick={() => removeScreenshot(idx)}
                          title="Remove photo"
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            border: 'none',
                            background: 'rgba(15, 23, 42, 0.85)',
                            color: '#ffffff',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 0
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{
                  border: '2px dashed #cbd5e1',
                  borderRadius: '12px',
                  padding: (formData.screenshotBase64List || []).length > 0 ? '0.85rem' : '1.25rem',
                  textAlign: 'center',
                  background: '#f8fafc',
                  cursor: 'pointer',
                  position: 'relative'
                }}>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    multiple
                    onChange={handleImageUpload}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      opacity: 0,
                      cursor: 'pointer',
                      width: '100%',
                      height: '100%'
                    }}
                  />
                  <div>
                    <Upload size={24} color="#0284c7" style={{ margin: '0 auto 6px' }} />
                    <p style={{ margin: '0 0 4px', fontSize: '0.85rem', fontWeight: 700, color: '#0369a1' }}>
                      {(formData.screenshotBase64List || []).length > 0
                        ? `+ Add More Screenshots (${formData.screenshotBase64List.length}/10 uploaded)`
                        : 'Upload Multiple Screenshots or Receipts'}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.72rem', color: '#64748b' }}>
                      Select 1 or more PNG, JPG or PDF files (max 8MB each, up to 10 photos)
                    </p>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#64748b',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '10px 24px',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(2, 132, 199, 0.3)'
                  }}
                >
                  {submitting ? 'Submitting...' : '💾 Submit Payment Proof'}
                </button>
              </div>
            </form>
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
            zIndex: 10000,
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
