import React, { useState, useEffect, useCallback } from 'react';
import { Briefcase, Calendar, CheckCircle, RefreshCw, Search, Phone, FileCheck, UserCheck, ExternalLink, AlertCircle, MapPin } from 'lucide-react';

const DOC_SUB_STAGES = [
  'document submission',
  'document submitted',
  'documents submitted',
  'documents submission',
  'document verification',
  'crm applied',
  'crm not applied',
  'l1 finished',
  'l1 fininshed',
  'l1 result waiting',
  'l1 reject',
  'l1 rejected',
  'l2 finished',
  'l2 fininshed',
  'l2 result waiting',
  'l2 reject',
  'l2 rejected',
  'enrollment waiting',
  'enrollement waiting',
];

const SELECTED_STATUSES = [
  'selected',
  'final selected',
  'loan process finished',
  'joined in manipal training',
  'joined in cracket training',
  'joined in cracked training',
  'closed',
  'joined manipal',
  'joined',
  'hired',
  'converted',
];

export default function CandidateDashboard({ candidate, API_URL, initialMobile = '', onBrowseJobs }) {
  const [phoneInput, setPhoneInput] = useState(() => {
    const passed = String(initialMobile || candidate?.mobile || '').replace(/\D/g, '').slice(-10);
    if (passed.length === 10) return passed;
    try {
      return localStorage.getItem('fic_last_applied_mobile') || '';
    } catch {
      return '';
    }
  });
  const [searchedMobile, setSearchedMobile] = useState('');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [requestingAppId, setRequestingAppId] = useState('');
  const [callReqFeedback, setCallReqFeedback] = useState({});

  const handleCallRequest = async (app) => {
    if (!app?.id) return;
    setRequestingAppId(app.id);
    setCallReqFeedback((prev) => ({ ...prev, [app.id]: null }));
    try {
      const res = await fetch(`${API_URL}/api/applications/${encodeURIComponent(app.id)}/call-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: 'Requested a callback from Candidate Status Portal' })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send call request');
      }
      if (data.callRequest) {
        setApplications((prev) =>
          prev.map((item) =>
            item.id === app.id
              ? { ...item, callRequest: data.callRequest }
              : item
          )
        );
      }
      setCallReqFeedback((prev) => ({
        ...prev,
        [app.id]: {
          type: 'success',
          text: data.alreadyPending
            ? 'Call request is already active. Your HR will call you shortly.'
            : 'Call Request sent! Your HR has been notified.'
        }
      }));
    } catch (err) {
      setCallReqFeedback((prev) => ({
        ...prev,
        [app.id]: {
          type: 'error',
          text: err.message || 'Unable to send call request right now.'
        }
      }));
    } finally {
      setRequestingAppId('');
    }
  };

  const trackByPhone = useCallback(async (mobileToSearch) => {
    const digits = String(mobileToSearch || '').replace(/\D/g, '').slice(-10);
    if (digits.length < 10) {
      setError('Please enter your 10-digit mobile number.');
      return;
    }

    setError('');
    setLoading(true);
    setHasSearched(true);
    setSearchedMobile(digits);

    try {
      localStorage.setItem('fic_last_applied_mobile', digits);
    } catch {
      // ignore storage errors
    }

    try {
      const res = await fetch(`${API_URL}/api/applications/track?mobile=${encodeURIComponent(digits)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch application status.');
      }
      setApplications(Array.isArray(data.applications) ? data.applications : []);
    } catch (err) {
      setError(err.message || 'Unable to check status right now.');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    if (phoneInput && phoneInput.length === 10) {
      trackByPhone(phoneInput);
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    trackByPhone(phoneInput);
  };

  const getStatusMeta = (rawStatus) => {
    const s = String(rawStatus || 'Applied').trim();
    const low = s.toLowerCase();

    if (['rejected', 'not interested', 'cancelled'].includes(low) || low.includes('reject')) {
      return { label: s, bg: '#fef2f2', color: '#b91c1c', border: '#fecaca', icon: '✕', percent: 100, isNegative: true };
    }
    if (low.includes('drop')) {
      return { label: s, bg: '#fff7ed', color: '#c2410c', border: '#fdba74', icon: '⚠️', percent: 65, isNegative: true };
    }
    if (['joined in manipal training', 'joined in cracket training', 'joined in cracked training', 'closed', 'joined manipal', 'joined', 'hired', 'converted'].includes(low)) {
      return { label: s, bg: '#ecfdf5', color: '#047857', border: '#6ee7b7', icon: '🎉', percent: 100, isNegative: false };
    }
    if (['selected', 'final selected', 'loan process finished'].includes(low) || (low.includes('select') && !low.includes('l1') && !low.includes('l2'))) {
      return { label: s, bg: '#ecfdf5', color: '#059669', border: '#a7f3d0', icon: '✅', percent: 90, isNegative: false };
    }
    if (low === 'enrollment') {
      return { label: s, bg: '#eef2ff', color: '#4338ca', border: '#a5b4fc', icon: '📝', percent: 80, isNegative: false };
    }
    if (DOC_SUB_STAGES.includes(low) || low.includes('document')) {
      const stagePercent =
        low === 'crm applied' ? 60
        : low === 'crm not applied' ? 55
        : low.startsWith('l1') ? 68
        : low.startsWith('l2') ? 74
        : low.includes('waiting') ? 78
        : 55;
      return { label: s, bg: '#ecfeff', color: '#0e7490', border: '#67e8f9', icon: '📄', percent: stagePercent, isNegative: false, isDoc: true };
    }
    if (low.includes('interview') || low.includes('l1') || low.includes('l2')) {
      return { label: s, bg: '#fffbeb', color: '#b45309', border: '#fde68a', icon: '📅', percent: 45, isNegative: false };
    }
    if (low === 'shortlisted' || low === 'hr screening') {
      return { label: s, bg: '#f0f9ff', color: '#0369a1', border: '#bae6fd', icon: '★', percent: 35, isNegative: false };
    }
    return { label: s, bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', icon: '●', percent: 20, isNegative: false };
  };

  const totalInterviews = applications.reduce((sum, a) => sum + (Array.isArray(a.interviews) ? a.interviews.length : 0), 0);
  const selectedCount = applications.filter((a) => SELECTED_STATUSES.includes(String(a.status || '').toLowerCase().trim())).length;

  return (
    <div className="track-container animate-fade">
      {/* Hero Phone Search Card */}
      <div className="track-hero-card">
        <div className="track-hero-top">
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="track-hero-title">Check Application Status</h2>
            <p className="track-hero-sub">
              Enter the 10-digit mobile number you used when applying via HR link
            </p>
          </div>
          {searchedMobile && (
            <button
              type="button"
              onClick={() => trackByPhone(searchedMobile)}
              disabled={loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'rgba(255,255,255,0.16)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '8px',
                padding: '6px 10px',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              <RefreshCw size={13} /> Refresh
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="track-form-row">
          <div className="track-input-wrap">
            <Phone size={17} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className="track-phone-input"
              placeholder="10-digit mobile (e.g. 9876543210)"
              value={phoneInput}
              onChange={(e) => {
                setError('');
                setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10));
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="track-submit-btn"
            style={{ cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            <Search size={16} />
            <span>{loading ? 'Checking...' : 'Check Status'}</span>
          </button>
        </form>

        {error && (
          <div style={{
            marginTop: '12px',
            background: 'rgba(239, 68, 68, 0.18)',
            border: '1px solid rgba(252, 165, 165, 0.6)',
            color: '#fee2e2',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '0.86rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}
      </div>

      {/* Results Area */}
      {hasSearched && !loading && (
        <>
          {applications.length > 0 && (
            <div className="track-kpi-grid">
              <div className="track-kpi-card">
                <div className="track-kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                  <Briefcase size={20} />
                </div>
                <div>
                  <div className="track-kpi-val">{applications.length}</div>
                  <div className="track-kpi-lbl">Applied</div>
                </div>
              </div>
              <div className="track-kpi-card">
                <div className="track-kpi-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
                  <Calendar size={20} />
                </div>
                <div>
                  <div className="track-kpi-val">{totalInterviews}</div>
                  <div className="track-kpi-lbl">Interviews</div>
                </div>
              </div>
              <div className="track-kpi-card">
                <div className="track-kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                  <CheckCircle size={20} />
                </div>
                <div>
                  <div className="track-kpi-val">{selectedCount}</div>
                  <div className="track-kpi-lbl">Selected</div>
                </div>
              </div>
            </div>
          )}

          {applications.length === 0 ? (
            <div style={{
              background: '#ffffff',
              border: '1px solid var(--border-color)',
              borderRadius: '14px',
              padding: '2.5rem 1.5rem',
              textAlign: 'center'
            }}>
              <Briefcase size={46} color="#94a3b8" style={{ marginBottom: '12px' }} />
              <h4 style={{ color: '#0f172a', marginBottom: '6px', fontSize: '1.15rem' }}>
                No Applications Found for {searchedMobile}
              </h4>
              <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                Please verify the 10-digit mobile number you entered while submitting your application.
              </p>
              <button className="btn-primary" onClick={onBrowseJobs} style={{ padding: '10px 22px' }}>
                Browse Open Jobs
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {applications.map((app) => {
                const meta = getStatusMeta(app.status);
                const fallbackMap = {
                  'Axis Bank': '/logos/axis_bank.svg',
                  'IDFC First Bank': '/logos/idfc_first_bank.svg',
                  'Kotak Mahindra Bank': '/logos/kotak_bank.png',
                  'Bandhan Bank': '/logos/bandhan_bank.png',
                  'Aditya Birla Capital': '/logos/aditya_birla.jpg',
                  'Mahindra Finance': '/logos/mahindra_finance.svg',
                  'Tech Mahindra': '/logos/tech_mahindra.svg',
                  'HDFC Life': '/logos/Hdfc.jpg',
                  'HDFC Bank': '/logos/Hdfc.jpg',
                  'TATA AIG': '/logos/tata_aig.png',
                  'YES Bank': '/logos/Yes_Bank_Logo.jpg',
                  'Suryoday Small Finance Bank': '/logos/suryoday.webp'
                };
                const logoSrc =
                  fallbackMap[app.companyName] ||
                  (app.companyLogo && app.companyLogo.includes('/logos/')
                    ? `/logos/${app.companyLogo.split('/').pop()}`
                    : app.companyLogo);

                return (
                  <div key={app.id} className="track-app-card">
                    <div className="track-app-header">
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
                        {logoSrc ? (
                          <img
                            src={logoSrc}
                            alt={app.companyName}
                            style={{ width: '52px', height: '42px', borderRadius: '8px', objectFit: 'cover', border: '1.5px solid #e2e8f0' }}
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        ) : (
                          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Briefcase size={20} color="#64748b" />
                          </div>
                        )}
                        <div>
                          <h4 style={{ fontSize: '1.1rem', color: '#0f172a', margin: 0 }}>{app.jobTitle}</h4>
                          <div style={{ fontSize: '0.86rem', color: '#64748b', fontWeight: 500, marginTop: '2px' }}>
                            {app.companyName} • Applied on {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-IN') : 'N/A'}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px', fontSize: '0.78rem', color: '#475569' }}>
                            <span><strong>Candidate:</strong> {app.candidateName}</span>
                            {app.applicationNumber && (
                              <span style={{ background: '#f1f5f9', padding: '1px 7px', borderRadius: '6px', fontWeight: 700, color: '#1e40af' }}>
                                ID: {app.applicationNumber}
                              </span>
                            )}
                            {app.referredHrName && app.referredHrName !== 'Direct' && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#047857', fontWeight: 600 }}>
                                <UserCheck size={13} /> HR: {app.referredHrName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '999px',
                        background: meta.bg,
                        color: meta.color,
                        border: `1px solid ${meta.border}`,
                        fontSize: '0.85rem',
                        fontWeight: 800
                      }}>
                        <span>{meta.icon}</span>
                        <span>{meta.label}</span>
                      </div>
                    </div>

                    {/* Candidate Call Request Action (Notifies referring HR directly) */}
                    <div
                      style={{
                        marginTop: '0.85rem',
                        paddingTop: '0.75rem',
                        borderTop: '1px dashed #e2e8f0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px'
                      }}
                    >
                      {app.callRequest?.status === 'Pending' ? (
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          background: '#ecfdf5',
                          border: '1px solid #6ee7b7',
                          color: '#047857',
                          padding: '8px 14px',
                          borderRadius: '10px',
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          width: '100%',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap'
                        }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <CheckCircle size={16} />
                            Call Requested — Waiting for HR Callback
                          </span>
                          {app.callRequest.createdAt && (
                            <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>
                              {new Date(app.callRequest.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                      ) : (
                        <>
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                            {app.callRequest?.status === 'Called' && app.callRequest.resolvedAt
                              ? `Previous call completed on ${new Date(app.callRequest.resolvedAt).toLocaleDateString('en-IN')}`
                              : 'Need a status update from your HR?'}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCallRequest(app)}
                            disabled={requestingAppId === app.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '7px',
                              background: requestingAppId === app.id
                                ? '#94a3b8'
                                : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                              color: '#ffffff',
                              border: 'none',
                              padding: '9px 16px',
                              borderRadius: '10px',
                              fontSize: '0.86rem',
                              fontWeight: 700,
                              cursor: requestingAppId === app.id ? 'not-allowed' : 'pointer',
                              boxShadow: '0 4px 10px rgba(37, 99, 235, 0.25)',
                              transition: 'transform 0.15s ease'
                            }}
                          >
                            <Phone size={15} />
                            {requestingAppId === app.id ? 'Sending Request...' : 'Call Request'}
                          </button>
                        </>
                      )}

                      {callReqFeedback[app.id]?.text && app.callRequest?.status !== 'Pending' && (
                        <div style={{
                          width: '100%',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: callReqFeedback[app.id].type === 'error' ? '#dc2626' : '#059669'
                        }}>
                          {callReqFeedback[app.id].text}
                        </div>
                      )}
                    </div>

                    {app.rejectionReason && (
                      <div style={{
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        color: '#b91c1c',
                        marginTop: '0.75rem'
                      }}>
                        <strong>Update Note:</strong> {app.rejectionReason}
                      </div>
                    )}

                    {app.adminNotes && (
                      <div style={{
                        background: '#fffbeb',
                        border: '1px solid #fde68a',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        color: '#b45309',
                        marginTop: '0.75rem'
                      }}>
                        <strong>Recruiter Note:</strong> {app.adminNotes}
                      </div>
                    )}

                    {app.offerLetterUrl && (
                      <div style={{
                        marginTop: '0.75rem',
                        background: '#ecfdf5',
                        border: '1px solid #6ee7b7',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px'
                      }}>
                        <div style={{ fontSize: '0.86rem', color: '#065f46', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <FileCheck size={16} />
                          Offer Details Ready {app.offeredCtc ? `• CTC: ${app.offeredCtc}` : ''} {app.offerJoiningDate ? `• Joining: ${app.offerJoiningDate}` : ''}
                        </div>
                        <a
                          href={app.offerLetterUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: '#059669',
                            color: '#ffffff',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            textDecoration: 'none'
                          }}
                        >
                          View Offer <ExternalLink size={14} />
                        </a>
                      </div>
                    )}

                    {(app.interviews || []).map((int) => (
                      <div
                        key={int.id}
                        style={{
                          marginTop: '0.9rem',
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          padding: '1rem',
                          borderRadius: '10px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#1d4ed8', marginBottom: '6px' }}>
                          <Calendar size={17} /> Interview Scheduled: {int.round}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px', fontSize: '0.84rem', color: '#1e3a8a' }}>
                          <div><strong>Date & Time:</strong> {int.date} {int.time ? `at ${int.time}` : ''}</div>
                          <div><strong>Mode:</strong> {int.mode}</div>
                          <div><strong>Interviewer:</strong> {int.interviewer}</div>
                          {int.meetingLink && (
                            <div style={{ gridColumn: '1 / -1' }}>
                              <strong>Meeting Link:</strong>{' '}
                              <a href={int.meetingLink} target="_blank" rel="noreferrer" style={{ color: '#2563eb' }}>
                                {int.meetingLink}
                              </a>
                            </div>
                          )}
                          {int.location && (
                            <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <MapPin size={14} /> <strong>Location:</strong> {int.location}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
