import React, { useState } from 'react';
import { X, Upload, CheckCircle2, Clock, FileText, Mail, Lock } from 'lucide-react';

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export default function AutoLogoutUnlockModal({
  open,
  onClose,
  API_URL,
  currentUser,
  autoLogoutLock,
  showToast,
  onSubmitted
}) {
  const [letterPhotoBase64, setLetterPhotoBase64] = useState('');
  const [emailProofBase64, setEmailProofBase64] = useState('');
  const [emailNote, setEmailNote] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open || !autoLogoutLock?.isLocked) return null;

  const req = autoLogoutLock.unlockRequest;
  const reqStatus = req?.status || '';
  const isBmSelf = currentUser?.role === 'branch_manager';

  const handleFilePick = async (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await readFileAsBase64(file);
      setter(b64);
    } catch (err) {
      if (showToast) showToast(err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!letterPhotoBase64) {
      if (showToast) showToast('Please upload the Branch Manager signed letter photo.', 'error');
      return;
    }
    if (!emailProofBase64) {
      if (showToast) showToast('Please upload your Email Sent proof screenshot/photo.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/hr-ops/attendance/unlock-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hrId: currentUser?.id || currentUser?._id,
          hrName: currentUser?.name,
          hrRole: currentUser?.role,
          branch: currentUser?.branch,
          referralCode: currentUser?.referralCode,
          letterPhotoBase64,
          emailProofBase64,
          emailNote,
          reason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit unlock request');
      setLetterPhotoBase64('');
      setEmailProofBase64('');
      setEmailNote('');
      setReason('');
      if (showToast) {
        showToast(
          isBmSelf
            ? 'Signed letter & email proof sent to Super Admin for Half-Day Check-In approval!'
            : 'Signed letter & email proof submitted! Sent to Branch Manager for approval.',
          'success'
        );
      }
      window.dispatchEvent(new Event('fic-attendance-updated'));
      if (onSubmitted) await onSubmitted(data.request);
      onClose();
    } catch (err) {
      if (showToast) showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    {
      label: '1. Letter + Email',
      done: ['pending_bm', 'pending_admin', 'approved', 'consumed'].includes(reqStatus)
    },
    ...(!isBmSelf
      ? [{ label: '2. BM Approval', done: ['pending_admin', 'approved', 'consumed'].includes(reqStatus) }]
      : []),
    {
      label: isBmSelf ? '2. Admin Approval' : '3. Admin Approval',
      done: ['approved', 'consumed'].includes(reqStatus)
    },
    {
      label: isBmSelf ? '3. Check-In (1 PM+)' : '4. Check-In (1 PM+)',
      done: Boolean(autoLogoutLock.canCheckInNow || reqStatus === 'consumed')
    }
  ];

  const canUploadNew = !req || reqStatus === 'rejected';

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
        maxWidth: '560px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 24px 50px rgba(15, 23, 42, 0.35)'
      }}>
        <div style={{
          padding: '1rem 1.25rem',
          background: 'linear-gradient(135deg, #991b1b 0%, #dc2626 100%)',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTopLeftRadius: '18px',
          borderTopRightRadius: '18px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 900, fontSize: '1rem' }}>
            <Lock size={18} />
            <span>9:00 PM Auto-Logout Penalty • Half-Day Unlock</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: 'rgba(255,255,255,0.2)', color: '#fff', borderRadius: '8px', padding: '5px', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '1.25rem' }}>
          <div style={{
            padding: '12px 14px',
            borderRadius: '12px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            fontSize: '0.84rem',
            fontWeight: 700,
            marginBottom: '1rem'
          }}>
            <div>⏰ Forgot Check-Out Date: <strong>{autoLogoutLock.autoLogoutDate}</strong> (Marked Absent)</div>
            <div style={{ marginTop: '4px', fontWeight: 600, color: '#7f1d1d' }}>
              Next working day Check-In opens only as <strong>Half Day (after 1:00 PM IST)</strong> after uploading a <strong>Branch Manager signed letter</strong> &amp; <strong>Email proof</strong> and getting Branch Manager + Super Admin approval.
            </div>
          </div>

          {/* 4-Step Approval Progress */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '1rem' }}>
            {steps.map((st, idx) => (
              <div
                key={idx}
                style={{
                  flex: '1 1 110px',
                  padding: '7px 8px',
                  borderRadius: '10px',
                  border: `1px solid ${st.done ? '#86efac' : '#e2e8f0'}`,
                  background: st.done ? '#f0fdf4' : '#f8fafc',
                  color: st.done ? '#15803d' : '#64748b',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                {st.done ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                <span>{st.label}</span>
              </div>
            ))}
          </div>

          {!canUploadNew ? (
            <div style={{
              padding: '14px',
              borderRadius: '12px',
              background: reqStatus === 'approved' ? '#ecfdf5' : '#fffbeb',
              border: `1px solid ${reqStatus === 'approved' ? '#a7f3d0' : '#fde68a'}`,
              color: reqStatus === 'approved' ? '#065f46' : '#92400e',
              fontSize: '0.86rem',
              fontWeight: 700
            }}>
              <div>{autoLogoutLock.lockReason}</div>
              {req?.bmApprovedBy && (
                <div style={{ marginTop: '6px', fontSize: '0.78rem' }}>
                  ✓ BM Approved by: <strong>{req.bmApprovedBy}</strong>
                </div>
              )}
              {req?.adminApprovedBy && (
                <div style={{ marginTop: '4px', fontSize: '0.78rem' }}>
                  ✓ Super Admin Approved by: <strong>{req.adminApprovedBy}</strong> (Check-In opens at 1:00 PM IST)
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reqStatus === 'rejected' && (
                <div style={{ padding: '10px', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.8rem', fontWeight: 700 }}>
                  Previous request rejected{req?.rejectionReason ? `: ${req.rejectionReason}` : ''}. Please re-submit clear proofs.
                </div>
              )}

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '5px' }}>
                  <FileText size={15} color="#2563eb" />
                  <span>1. Branch Manager Signed Letter Photo *</span>
                </label>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1.5px dashed #94a3b8',
                  background: '#f8fafc',
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#334155'
                }}>
                  <Upload size={16} />
                  <span>{letterPhotoBase64 ? 'Signed Letter Selected ✓ (Click to change)' : 'Upload BM Signed Letter Photo'}</span>
                  <input type="file" accept="image/*" onChange={(e) => handleFilePick(e, setLetterPhotoBase64)} style={{ display: 'none' }} />
                </label>
                {letterPhotoBase64 && (
                  <img src={letterPhotoBase64} alt="Signed Letter" style={{ marginTop: '8px', maxHeight: '140px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                )}
              </div>

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '5px' }}>
                  <Mail size={15} color="#059669" />
                  <span>2. Email Sent Proof Screenshot / Photo *</span>
                </label>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1.5px dashed #94a3b8',
                  background: '#f8fafc',
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#334155'
                }}>
                  <Upload size={16} />
                  <span>{emailProofBase64 ? 'Email Proof Selected ✓ (Click to change)' : 'Upload Email Sent Proof Screenshot'}</span>
                  <input type="file" accept="image/*" onChange={(e) => handleFilePick(e, setEmailProofBase64)} style={{ display: 'none' }} />
                </label>
                {emailProofBase64 && (
                  <img src={emailProofBase64} alt="Email Proof" style={{ marginTop: '8px', maxHeight: '140px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Email Subject / Sent Details (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Sent apology mail to hr@forgeindiaconnect.in at 9:15 AM"
                  value={emailNote}
                  onChange={(e) => setEmailNote(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Reason for Missing 9:00 PM Check-Out
                </label>
                <textarea
                  rows={2}
                  placeholder="Briefly explain why check-out was missed..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                  color: '#ffffff',
                  fontWeight: 900,
                  fontSize: '0.92rem',
                  cursor: submitting ? 'not-allowed' : 'pointer'
                }}
              >
                {submitting ? 'Submitting Proofs...' : '📤 Submit Signed Letter & Email Proof'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
