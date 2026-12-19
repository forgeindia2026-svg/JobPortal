import React, { useState } from 'react';
import { CheckCircle2, XCircle, Lock, Clock, FileText, Mail } from 'lucide-react';

const STATUS_STYLES = {
  pending_bm: { label: 'Pending BM Approval', bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  pending_admin: { label: 'BM Approved • Pending Admin', bg: '#dbeafe', color: '#1d4ed8', border: '#bfdbfe' },
  approved: { label: 'Approved (1 PM+ Open)', bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  consumed: { label: 'Half-Day Checked In ✓', bg: '#e2e8f0', color: '#334155', border: '#cbd5e1' },
  rejected: { label: 'Rejected', bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' }
};

export default function UnlockApprovalsPanel({
  API_URL,
  requests = [],
  userRole = 'admin',
  currentUser,
  showToast,
  onRefresh,
  onOpenProof
}) {
  const [busyId, setBusyId] = useState('');
  const [showAll, setShowAll] = useState(false);

  const isAdmin = userRole === 'admin';
  const isBm = userRole === 'branch_manager';

  const pendingList = requests.filter((r) => ['pending_bm', 'pending_admin'].includes(r.status));
  const visibleList = showAll ? requests : (pendingList.length > 0 ? pendingList : requests.slice(0, 3));

  if (!requests || requests.length === 0) return null;

  const mediaUrl = (u) => {
    if (!u) return '';
    return u.startsWith('http') || u.startsWith('data:') ? u : `${API_URL}${u}`;
  };

  const handleAction = async (id, action) => {
    let rejectionReason = '';
    if (action === 'reject') {
      rejectionReason = window.prompt('Enter reason for rejecting this unlock request:', 'Signed letter or email proof unclear') || '';
      if (!rejectionReason.trim()) return;
    }

    setBusyId(id);
    try {
      const endpoint = action === 'bm-approve'
        ? `/api/hr-ops/attendance/unlock-requests/${id}/bm-approve`
        : action === 'admin-approve'
          ? `/api/hr-ops/attendance/unlock-requests/${id}/admin-approve`
          : `/api/hr-ops/attendance/unlock-requests/${id}/reject`;

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          action === 'reject'
            ? { rejectedBy: currentUser?.name || userRole, rejectionReason }
            : { approvedBy: currentUser?.name || (isBm ? 'Branch Manager' : 'Super Admin') }
        )
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');
      if (showToast) {
        showToast(
          action === 'bm-approve'
            ? 'Approved by Branch Manager & notified Super Admin!'
            : action === 'admin-approve'
              ? 'Half-Day Check-In access granted (opens at 1:00 PM IST)!'
              : 'Request rejected.',
          'success'
        );
      }
      if (onRefresh) await onRefresh();
    } catch (err) {
      if (showToast) showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div style={{
      background: pendingList.length > 0 ? '#fffbeb' : '#ffffff',
      border: `1.5px solid ${pendingList.length > 0 ? '#f59e0b' : '#e2e8f0'}`,
      borderRadius: '14px',
      padding: '1rem 1.15rem',
      marginBottom: '1.25rem'
    }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 900, color: '#0f172a', fontSize: '0.96rem' }}>
          <Lock size={17} color="#d97706" />
          <span>9:00 PM Auto-Logout Half-Day Unlock Approvals</span>
          {pendingList.length > 0 && (
            <span style={{ padding: '2px 9px', borderRadius: '999px', background: '#dc2626', color: '#fff', fontSize: '0.72rem', fontWeight: 800 }}>
              {pendingList.length} Pending
            </span>
          )}
        </div>
        {requests.length > pendingList.length && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: '8px', padding: '4px 10px', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', color: '#334155' }}
          >
            {showAll ? 'Show Pending Only' : `Show History (${requests.length})`}
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {visibleList.map((r) => {
          const st = STATUS_STYLES[r.status] || STATUS_STYLES.pending_bm;
          const canBmApprove = isBm && r.status === 'pending_bm';
          const canAdminApprove = isAdmin && (r.status === 'pending_admin' || r.status === 'pending_bm');
          const canReject = (isBm && r.status === 'pending_bm') || (isAdmin && ['pending_bm', 'pending_admin'].includes(r.status));

          return (
            <div key={r.id} style={{
              background: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '12px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px'
            }}>
              <div style={{ flex: '1 1 280px' }}>
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.92rem' }}>{r.hrName}</span>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>
                    {r.referralCode || r.hrRole} • {r.branch || 'N/A'}
                  </span>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    background: st.bg,
                    color: st.color,
                    border: `1px solid ${st.border}`
                  }}>
                    {st.label}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px', fontWeight: 600 }}>
                  ⏰ Auto-Logout Date: <strong>{r.autoLogoutDate}</strong> • Report:{' '}
                  {r.autoLogoutReportSubmitted === true
                    ? <span style={{ color: '#15803d', fontWeight: 800 }}>Submitted ✓</span>
                    : r.autoLogoutReportSubmitted === false
                      ? <span style={{ color: '#dc2626', fontWeight: 800 }}>NOT Submitted ✕</span>
                      : <span>N/A</span>}
                </div>
                {r.emailNote && <div style={{ fontSize: '0.76rem', color: '#334155', marginTop: '3px' }}>📧 {r.emailNote}</div>}
                {r.reason && <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '2px' }}>📝 {r.reason}</div>}
                {r.bmApprovedBy && (
                  <div style={{ fontSize: '0.74rem', color: '#1d4ed8', fontWeight: 700, marginTop: '3px' }}>
                    ✓ BM Approved by {r.bmApprovedBy}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {r.letterPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => onOpenProof && onOpenProof({ title: `${r.hrName} • BM Signed Letter`, photoUrl: r.letterPhotoUrl, time: r.autoLogoutDate, address: r.reason || 'Signed Letter Proof' })}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    <FileText size={14} /> View Letter
                  </button>
                )}
                {r.emailProofUrl && (
                  <button
                    type="button"
                    onClick={() => onOpenProof && onOpenProof({ title: `${r.hrName} • Email Sent Proof`, photoUrl: r.emailProofUrl, time: r.autoLogoutDate, address: r.emailNote || 'Email Sent Proof' })}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #a7f3d0', background: '#ecfdf5', color: '#047857', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    <Mail size={14} /> View Email
                  </button>
                )}
                {!r.letterPhotoUrl && mediaUrl('') === '' && null}

                {canBmApprove && (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => handleAction(r.id, 'bm-approve')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 12px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    <CheckCircle2 size={14} /> Approve Letter → Send Admin
                  </button>
                )}
                {canAdminApprove && (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => handleAction(r.id, 'admin-approve')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 12px', borderRadius: '8px', border: 'none', background: '#059669', color: '#fff', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    <Clock size={14} /> {r.status === 'pending_bm' ? 'Admin Approve (1 PM+)' : 'Grant Half-Day Check-In'}
                  </button>
                )}
                {canReject && (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => handleAction(r.id, 'reject')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    <XCircle size={14} /> Reject
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
