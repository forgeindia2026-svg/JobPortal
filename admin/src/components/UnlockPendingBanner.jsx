import React, { useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import UnlockApprovalsPanel from './UnlockApprovalsPanel';

export default function UnlockPendingBanner({
  API_URL,
  userRole = 'admin',
  branch = '',
  currentUser,
  showToast
}) {
  const [requests, setRequests] = useState([]);
  const [proofModal, setProofModal] = useState(null);

  const loadRequests = useCallback(async () => {
    try {
      const branchQ = userRole === 'branch_manager' && branch
        ? `&branch=${encodeURIComponent(branch)}`
        : '';
      const res = await fetch(`${API_URL}/api/hr-ops/attendance/unlock-requests?status=all${branchQ}`);
      if (res.ok) {
        const data = await res.json();
        setRequests(Array.isArray(data?.requests) ? data.requests : []);
      }
    } catch {}
  }, [API_URL, userRole, branch]);

  useEffect(() => {
    loadRequests();
    const onAtt = () => loadRequests();
    window.addEventListener('fic-attendance-updated', onAtt);
    return () => window.removeEventListener('fic-attendance-updated', onAtt);
  }, [loadRequests]);

  const actionable = requests.filter((r) =>
    userRole === 'branch_manager'
      ? r.status === 'pending_bm'
      : ['pending_admin', 'pending_bm'].includes(r.status)
  );

  if (actionable.length === 0) return null;

  return (
    <>
      <UnlockApprovalsPanel
        API_URL={API_URL}
        requests={actionable}
        userRole={userRole}
        currentUser={currentUser}
        showToast={showToast}
        onRefresh={loadRequests}
        onOpenProof={setProofModal}
      />

      {proofModal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
          onClick={() => setProofModal(null)}
        >
          <div
            style={{ background: '#fff', borderRadius: '16px', maxWidth: '520px', width: '100%', padding: '1.25rem', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>{proofModal.title}</h3>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Date: {proofModal.time}</div>
              </div>
              <button type="button" onClick={() => setProofModal(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            {proofModal.photoUrl && (
              <img
                src={proofModal.photoUrl.startsWith('http') || proofModal.photoUrl.startsWith('data:') ? proofModal.photoUrl : `${API_URL}${proofModal.photoUrl}`}
                alt="Proof"
                style={{ width: '100%', borderRadius: '12px', marginBottom: '10px' }}
              />
            )}
            {proofModal.address && (
              <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                {proofModal.address}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
