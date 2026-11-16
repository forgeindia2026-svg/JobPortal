import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, UserCheck, Phone, CheckCircle2, Clock, Search, Filter,
  PhoneCall, Calendar, MessageSquare, AlertCircle, RefreshCw, ChevronRight,
  ShieldCheck, Lock, Unlock, X, ExternalLink, ArrowRight
} from 'lucide-react';

export default function FollowUpCentralManager({ API_URL, currentUser }) {
  const resolvedApi = API_URL || import.meta.env.VITE_API_URL || '';
  const isAdmin = currentUser?.role === 'admin' || !currentUser?.role || currentUser?.role === 'superadmin';
  const isHr = currentUser?.role === 'hr';

  // Sub-tab: 'pool' (All Shared Unclaimed & Follow-up Applications) | 'my' (Claimed by Me) | 'all' (Admin overview)
  const [activeSubTab, setActiveSubTab] = useState(isHr ? 'my' : 'pool');
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState({ total: 0, unclaimed: 0, myFollowUps: 0 });
  const [serverSources, setServerSources] = useState([]);
  const [assignedSources, setAssignedSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [hrFilter, setHrFilter] = useState('all');

  // Status update modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [newStatus, setNewStatus] = useState('In Follow-up');
  const [followUpNote, setFollowUpNote] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [actionError, setActionError] = useState('');

  // Fetch applications with fallback to standard /api/applications if /api/follow-ups/pool is 404
  const fetchFollowUps = useCallback(async () => {
    try {
      setLoading(true);
      const scope = activeSubTab === 'my' ? 'my' : activeSubTab === 'unclaimed' ? 'unclaimed' : 'all';
      const userParam = currentUser?.id || currentUser?._id || currentUser?.referralCode || currentUser?.email || '';
      const hrIdParam = userParam ? `&hrId=${encodeURIComponent(userParam)}` : '';
      
      let poolLoaded = false;
      try {
        const res = await fetch(`${resolvedApi}/api/follow-ups/pool?scope=${scope}${hrIdParam}`);
        if (res.ok) {
          const data = await res.json();
          setApplications(Array.isArray(data.applications) ? data.applications : []);
          if (data.counts) setCounts(data.counts);
          if (Array.isArray(data.sourcesList)) setServerSources(data.sourcesList);
          if (Array.isArray(data.assignedSources)) setAssignedSources(data.assignedSources);
          poolLoaded = true;
        }
      } catch (e) {
        console.warn('Follow-up pool route failed, falling back to direct applications');
      }

      // Seamless client-side fallback if remote endpoint returns 404
      if (!poolLoaded) {
        const [appsRes, hrsRes] = await Promise.all([
          fetch(`${resolvedApi}/api/applications`).then(r => r.json()).catch(() => []),
          fetch(`${resolvedApi}/api/users/hr`).then(r => r.json()).catch(() => [])
        ]);

        const rawApps = Array.isArray(appsRes) ? appsRes : [];
        const hrMap = Object.fromEntries((Array.isArray(hrsRes) ? hrsRes : []).map(h => [String(h.referralCode || '').toLowerCase().trim(), h]));

        // Read local claim storage
        const localClaims = (() => {
          try { return JSON.parse(localStorage.getItem('fic_follow_up_claims') || '{}'); } catch { return {}; }
        })();

        // STRICT FILTER: Only processing candidates (no selected, no rejected)
        const isFollowUpProcessingStatus = (status) => {
          if (!status) return true;
          const s = String(status).toLowerCase().trim();
          if (s === 'payment pending' || s === 'unpaid') return false;
          if (s.includes('reject') || s.includes('not interest') || s.includes('cancel')) return false;
          if (s.includes('select') || s.includes('join') || s.includes('convert') || s.includes('hire') || s.includes('closed') || s.includes('enroll')) return false;
          return true;
        };

        const validApps = rawApps.filter(a => isFollowUpProcessingStatus(a.status)).map(a => {
          const claim = localClaims[a.id] || {};
          const assignedId = a.followUpAssignedTo || claim.assignedTo || null;
          const assignedName = a.followUpAssignedName || claim.assignedName || null;
          const assignedStatus = a.followUpStatus || claim.status || (assignedId ? 'In Follow-up' : 'Unclaimed');
          const notes = a.followUpNotes || claim.notes || [];

          const refCode = String(a.referredBy || '').toLowerCase().trim();
          const refHr = hrMap[refCode];
          const isAgent = refHr?.role === 'agent' || Boolean(a.isPartnerReferral || a.partnerName) || refCode.startsWith('ag-');
          const sourceName = isAgent ? (refHr?.name || a.partnerName || 'Agent Referral') : (refHr ? refHr.name : (a.hrName || a.referredBy || 'Direct Sourced'));
          const sourceType = isAgent ? 'Agent' : 'HR';

          return {
            ...a,
            candidateName: a.candidateName || a.candidateDetails?.name || 'Applicant',
            candidateEmail: a.candidateEmail || a.candidateDetails?.email || '',
            candidateMobile: a.candidateMobile || a.candidateDetails?.mobile || '',
            candidateLocation: a.candidateLocation || a.candidateDetails?.location || '',
            candidateQualification: a.candidateQualification || a.candidateDetails?.qualification || '',
            candidateExperience: a.candidateExperience || a.candidateDetails?.experience || '',
            candidateResumeUrl: a.candidateResumeUrl || a.resumeUrl || '',
            jobTitle: a.jobTitle || 'Job Opening',
            companyName: a.companyName || 'Corporate Partner',
            hrName: sourceName,
            sourceName: sourceName,
            sourceType: sourceType,
            hrCode: refHr ? refHr.referralCode : (a.referredBy || ''),
            partnerName: isAgent ? (refHr?.name || a.partnerName || 'Agent') : (a.partnerName || null),
            isPartnerReferral: isAgent || Boolean(a.isPartnerReferral || a.partnerName),
            followUpAssignedTo: assignedId,
            followUpAssignedName: assignedName,
            followUpStatus: assignedStatus,
            followUpNotes: notes
          };
        });

        // Filter based on scope with robust identifier matching
        const isMyClaimFallback = (a) => {
          if (!currentUser) return false;
          const assigned = String(a.followUpAssignedTo || '').trim().toLowerCase();
          const assignedName = String(a.followUpAssignedName || '').trim().toLowerCase();
          const myId = String(currentUser.id || '').trim().toLowerCase();
          const myCode = String(currentUser.referralCode || '').trim().toLowerCase();
          const myName = String(currentUser.name || '').trim().toLowerCase();
          return (
            (myId && assigned === myId) ||
            (myCode && assigned === myCode) ||
            (myName && assignedName === myName)
          );
        };

        let filtered = validApps;
        if (scope === 'my') {
          filtered = validApps.filter(isMyClaimFallback);
        } else if (scope === 'unclaimed') {
          filtered = validApps.filter(a => !a.followUpAssignedTo);
        }

        setApplications(filtered);
        setCounts({
          total: validApps.length,
          unclaimed: validApps.filter(a => !a.followUpAssignedTo).length,
          myFollowUps: validApps.filter(isMyClaimFallback).length
        });
      }
    } catch (err) {
      console.error('Error fetching follow-up applications:', err);
    } finally {
      setLoading(false);
    }
  }, [resolvedApi, activeSubTab, currentUser?.id, currentUser?.referralCode, currentUser?.name]);

  useEffect(() => {
    fetchFollowUps();
  }, [fetchFollowUps]);

  // If HR has 0 active follow-ups, switch tab to unclaimed pool so they immediately see available candidates
  useEffect(() => {
    if (activeSubTab === 'my' && counts.myFollowUps === 0 && counts.unclaimed > 0) {
      setActiveSubTab('unclaimed');
    }
  }, [counts.myFollowUps, counts.unclaimed]);

  // Claim application (Pick to My Follow-ups) with backend sync
  const handleClaim = async (app) => {
    if (!currentUser?.id && !currentUser?.referralCode) return;

    // Safety Prompt if the referring HR has already closed this candidate
    const st = String(app.status || '').toLowerCase();
    if (st.includes('select') || st.includes('join') || st.includes('convert')) {
      const confirmClaim = window.confirm(
        `⚠️ Warning: This candidate is already marked as "${app.status}" by HR Ref: ${app.hrName || app.referredBy}.\n\nAre you sure you want to pick this candidate for follow-up?`
      );
      if (!confirmClaim) return;
    }
    try {
      const myId = currentUser.id || currentUser.referralCode;
      const myName = currentUser.name || 'HR';
      const targetAppId = app.id || app._id;

      try {
        const res = await fetch(`${resolvedApi}/api/follow-ups/${targetAppId}/claim`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hrId: myId,
            hrName: myName
          })
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          alert(errData.error || 'Failed to claim application');
        }
      } catch (e) {
        console.warn('Network call failed, sync locally:', e);
      }

      // Always save locally so it works even if offline
      try {
        const localClaims = JSON.parse(localStorage.getItem('fic_follow_up_claims') || '{}');
        localClaims[targetAppId] = {
          assignedTo: myId,
          assignedName: myName,
          assignedAt: new Date().toISOString(),
          status: 'In Follow-up',
          notes: [
            {
              note: `Claimed by ${myName} for follow-up`,
              updatedBy: myName,
              updatedAt: new Date().toISOString()
            },
            ...(app.followUpNotes || [])
          ]
        };
        localStorage.setItem('fic_follow_up_claims', JSON.stringify(localClaims));
      } catch (e) {}

      await fetchFollowUps();
    } catch (err) {
      console.error('Claim error:', err);
      alert('Error claiming application');
    }
  };

  // Release application back to central pool
  const handleRelease = async (app) => {
    if (!window.confirm(`Release candidate "${app.candidateName}" back to the shared pool?`)) return;
    try {
      const targetAppId = app.id || app._id;
      const myId = currentUser?.id || currentUser?.referralCode;
      const myName = currentUser?.name || 'HR';

      try {
        await fetch(`${resolvedApi}/api/follow-ups/${targetAppId}/release`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hrId: myId,
            hrName: myName,
            reason: 'Released by HR'
          })
        });
      } catch (e) {}

      try {
        const localClaims = JSON.parse(localStorage.getItem('fic_follow_up_claims') || '{}');
        delete localClaims[targetAppId];
        delete localClaims[app.id];
        delete localClaims[app._id];
        localStorage.setItem('fic_follow_up_claims', JSON.stringify(localClaims));
      } catch (e) {}

      await fetchFollowUps();
    } catch (err) {
      console.error('Release error:', err);
    }
  };

  // Save follow-up status & notes
  const handleSaveStatus = async () => {
    if (!selectedApp) return;
    setSavingStatus(true);
    setActionError('');
    try {
      const targetAppId = selectedApp.id || selectedApp._id;
      const myId = currentUser?.id || currentUser?.referralCode;
      const myName = currentUser?.name || 'Follow-up HR';

      try {
        await fetch(`${resolvedApi}/api/follow-ups/${targetAppId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hrId: myId,
            hrName: myName,
            followUpStatus: newStatus,
            note: followUpNote,
            nextFollowUpDate: nextFollowUpDate
          })
        });
      } catch (e) {}

      // Save locally
      try {
        const localClaims = JSON.parse(localStorage.getItem('fic_follow_up_claims') || '{}');
        const current = localClaims[targetAppId] || {
          assignedTo: myId,
          assignedName: myName
        };
        current.status = newStatus;
        current.nextFollowUpDate = nextFollowUpDate;
        const newNotes = Array.isArray(current.notes) ? current.notes : [];
        if (followUpNote && followUpNote.trim()) {
          newNotes.unshift({
            note: followUpNote.trim(),
            status: newStatus,
            nextDate: nextFollowUpDate,
            updatedBy: myName,
            updatedAt: new Date().toISOString()
          });
        }
        current.notes = newNotes;
        localClaims[targetAppId] = current;
        localStorage.setItem('fic_follow_up_claims', JSON.stringify(localClaims));
      } catch (e) {}

      setSelectedApp(null);
      setFollowUpNote('');
      setNextFollowUpDate('');
      await fetchFollowUps();
    } catch (err) {
      console.error('Status error:', err);
      setActionError('Error saving status update');
    } finally {
      setSavingStatus(false);
    }
  };

  // Distinct HR Application Status Badge (Selected, Shortlisted, Interview, Applied, etc.)
  const renderHrStatusBadge = (status) => {
    const raw = status || 'Applied';
    const lower = String(raw).toLowerCase();
    const isClosed = lower.includes('select') || lower.includes('join') || lower.includes('convert');
    const isInterview = lower.includes('interview');
    const isReject = lower.includes('reject') || lower.includes('not interest');
    const isApplied = lower === 'applied' || lower === 'payment pending';

    let bg = '#f8fafc', color = '#475569', border = '#cbd5e1', icon = '📌';
    if (isClosed) {
      bg = '#ecfdf5'; color = '#047857'; border = '#10b981'; icon = '🎉';
    } else if (isInterview) {
      bg = '#fef3c7'; color = '#b45309'; border = '#f59e0b'; icon = '📅';
    } else if (isReject) {
      bg = '#fef2f2'; color = '#b91c1c'; border = '#f87171'; icon = '✕';
    } else if (isApplied) {
      bg = '#f1f5f9'; color = '#334155'; border = '#94a3b8'; icon = '📝';
    }

    return (
      <span style={{
        marginLeft: '6px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        background: bg,
        color: color,
        border: `1.5px solid ${border}`,
        padding: '2px 8px',
        borderRadius: '6px',
        fontSize: '0.72rem',
        fontWeight: 800,
        boxShadow: isClosed ? '0 1px 3px rgba(16, 185, 129, 0.2)' : 'none'
      }}>
        {icon} HR Status: {raw}
      </span>
    );
  };

  // Derive effective assigned sources for this user (if restricted to specific HRs/Agents)
  const effectiveAssigned = React.useMemo(() => {
    if (Array.isArray(assignedSources) && assignedSources.length > 0) {
      const filtered = assignedSources.map(s => String(s || '').trim().toLowerCase()).filter(s => s && s !== 'all');
      if (filtered.length > 0) return filtered;
      if (assignedSources.includes('all')) return [];
    }
    if (Array.isArray(currentUser?.followUpAssignedSources) && currentUser.followUpAssignedSources.length > 0) {
      const filtered = currentUser.followUpAssignedSources.map(s => String(s || '').trim().toLowerCase()).filter(s => s && s !== 'all');
      if (filtered.length > 0) return filtered;
      if (currentUser.followUpAssignedSources.includes('all')) return [];
    }
    try {
      const stored = JSON.parse(localStorage.getItem('fic_follow_up_hrs') || '{}');
      const myCfg = stored[currentUser?.id] || stored[currentUser?.referralCode] || stored[currentUser?._id];
      if (myCfg && Array.isArray(myCfg.sources)) {
        const filtered = myCfg.sources.map(s => String(s || '').trim().toLowerCase()).filter(s => s && s !== 'all');
        if (filtered.length > 0) return filtered;
      }
    } catch (e) {}

    return [];
  }, [assignedSources, currentUser]);

  // Scoped applications strictly restricted to assigned sources (if any)
  const scopedApplications = React.useMemo(() => {
    if (effectiveAssigned.length === 0) return applications;
    return applications.filter(a => {
      const hName = String(a.hrName || '').toLowerCase().trim();
      const sName = String(a.sourceName || '').toLowerCase().trim();
      const pName = String(a.partnerName || '').toLowerCase().trim();
      const hCode = String(a.hrCode || '').toLowerCase().trim();
      const refBy = String(a.referredBy || '').toLowerCase().trim();
      return effectiveAssigned.some(target =>
        hName === target || sName === target || pName === target || hCode === target || refBy === target
      );
    });
  }, [applications, effectiveAssigned]);

  const sourcesList = React.useMemo(() => {
    // If the server provided sourcesList computed from the complete assigned processing pool, use it directly!
    if (Array.isArray(serverSources) && serverSources.length > 0) {
      if (effectiveAssigned.length > 0) {
        return serverSources.filter(src => {
          const sName = String(src.name || '').toLowerCase().trim();
          const sCode = String(src.code || '').toLowerCase().trim();
          return effectiveAssigned.some(t => t === sName || t === sCode);
        });
      }
      return serverSources;
    }

    const map = {};
    scopedApplications.forEach(a => {
      const name = (a.sourceName || a.hrName || a.referredBy || 'Direct Sourced').trim();
      const type = a.sourceType || (a.isPartnerReferral ? 'Agent' : 'HR');
      const code = a.hrCode || a.referredBy || '';
      const key = `${type}:::${name.toLowerCase()}`;
      if (!map[key]) {
        map[key] = { name, type, code, count: 0 };
      }
      map[key].count += 1;
    });

    // If assigned to specific sources but some have 0 active processing apps, still show their pill with 0 count
    if (effectiveAssigned.length > 0) {
      effectiveAssigned.forEach(assignedName => {
        const exists = Object.keys(map).some(k => k.split(':::')[1] === assignedName);
        if (!exists) {
          map[`HR:::${assignedName}`] = {
            name: assignedName.charAt(0).toUpperCase() + assignedName.slice(1),
            type: 'HR',
            code: '',
            count: 0
          };
        }
      });
    }

    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [serverSources, scopedApplications, effectiveAssigned]);

  // Backward compatibility alias
  const hrList = sourcesList;

  const displayTotalCount = counts.total !== undefined ? counts.total : scopedApplications.length;
  const displayUnclaimedCount = counts.unclaimed !== undefined ? counts.unclaimed : scopedApplications.filter(a => !a.followUpAssignedTo).length;

  const filteredApps = scopedApplications.filter(a => {
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (a.candidateName || '').toLowerCase().includes(q) ||
      (a.candidateMobile || '').includes(q) ||
      (a.jobTitle || '').toLowerCase().includes(q) ||
      (a.companyName || '').toLowerCase().includes(q) ||
      (a.hrName || '').toLowerCase().includes(q) ||
      (a.sourceName || '').toLowerCase().includes(q) ||
      (a.partnerName || '').toLowerCase().includes(q) ||
      (a.referredBy || '').toLowerCase().includes(q) ||
      (a.followUpAssignedName || '').toLowerCase().includes(q);

    const hrStatusLower = String(a.status || '').toLowerCase();
    const isHrClosed = hrStatusLower.includes('select') || hrStatusLower.includes('join') || hrStatusLower.includes('convert');

    let matchesStatus = true;
    if (statusFilter === 'hide_closed') {
      matchesStatus = !isHrClosed;
    } else if (statusFilter === 'closed_only') {
      matchesStatus = isHrClosed;
    } else if (statusFilter !== 'all') {
      matchesStatus = String(a.followUpStatus || 'Unclaimed').toLowerCase() === statusFilter.toLowerCase();
    }

    const targetFilter = hrFilter.toLowerCase().trim();
    const matchesHr =
      hrFilter === 'all' ||
      String(a.hrName || '').toLowerCase().trim() === targetFilter ||
      String(a.sourceName || '').toLowerCase().trim() === targetFilter ||
      String(a.partnerName || '').toLowerCase().trim() === targetFilter ||
      String(a.hrCode || '').toLowerCase().trim() === targetFilter ||
      String(a.referredBy || '').toLowerCase().trim() === targetFilter ||
      String(a.followUpAssignedName || '').toLowerCase().trim() === targetFilter;

    return matchesSearch && matchesStatus && matchesHr;
  });

  return (
    <div style={{ padding: '0 0 2rem 0' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            🎧 Follow-up Central Pipeline
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
            Shared candidate pipeline for follow-up HRs to claim, call, and track conversions.
          </p>
        </div>
        <button
          onClick={fetchFollowUps}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 14px', fontSize: '0.85rem', fontWeight: 600, color: '#334155', cursor: 'pointer' }}
        >
          <RefreshCw size={14} /> Refresh Pool
        </button>
      </div>

      {/* KPI Stats Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '1.5rem' }}>
        <div style={{ background: '#fff', padding: '14px 16px', borderRadius: '12px', border: '1.5px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>All Applications</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a', marginTop: '4px' }}>{displayTotalCount}</div>
          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Direct + Partner Leads</div>
        </div>

        <div style={{ background: '#fef3c7', padding: '14px 16px', borderRadius: '12px', border: '1.5px solid #fde68a' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>Unclaimed In Pool</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#92400e', marginTop: '4px' }}>{displayUnclaimedCount}</div>
          <div style={{ fontSize: '0.72rem', color: '#b45309' }}>Available for follow-up HRs to pick</div>
        </div>

        {isHr && (
          <div style={{ background: '#ecfdf5', padding: '14px 16px', borderRadius: '12px', border: '1.5px solid #a7f3d0' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>My Active Follow-ups</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#065f46', marginTop: '4px' }}>{counts.myFollowUps}</div>
            <div style={{ fontSize: '0.72rem', color: '#047857' }}>Currently assigned to you</div>
          </div>
        )}
      </div>

      {/* Tabs Switcher: 'pool' vs 'my' vs 'unclaimed' */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', flexWrap: 'wrap' }}>
        {isHr && (
          <button
            onClick={() => setActiveSubTab('my')}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '0.875rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: 'none',
              background: activeSubTab === 'my' ? '#059669' : '#f1f5f9',
              color: activeSubTab === 'my' ? '#fff' : '#475569'
            }}
          >
            📌 My Follow-ups ({counts.myFollowUps})
          </button>
        )}

        <button
          onClick={() => setActiveSubTab('unclaimed')}
          style={{
            padding: '8px 16px',
            borderRadius: '20px',
            fontSize: '0.875rem',
            fontWeight: 700,
            cursor: 'pointer',
            border: 'none',
            background: activeSubTab === 'unclaimed' ? '#d97706' : '#f1f5f9',
            color: activeSubTab === 'unclaimed' ? '#fff' : '#475569'
          }}
        >
          ⚡ Unclaimed Pool ({displayUnclaimedCount})
        </button>

        <button
          onClick={() => setActiveSubTab('all')}
          style={{
            padding: '8px 16px',
            borderRadius: '20px',
            fontSize: '0.875rem',
            fontWeight: 700,
            cursor: 'pointer',
            border: 'none',
            background: activeSubTab === 'all' ? '#2563eb' : '#f1f5f9',
            color: activeSubTab === 'all' ? '#fff' : '#475569'
          }}
        >
          🌐 All Applications ({displayTotalCount})
        </button>
      </div>

      {/* HR & Agent Source Filter Bar (Pill selector) */}
      <div style={{
        background: '#ffffff',
        border: '1.5px solid #e2e8f0',
        borderRadius: '12px',
        padding: '10px 14px',
        marginBottom: '1.25rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>🎯 Filter by HR / Agent Source:</span>
            <span style={{ fontSize: '0.72rem', color: '#059669', background: '#ecfdf5', padding: '2px 8px', borderRadius: '6px', fontWeight: 700 }}>
              Processing Only (No Selected/Rejected)
            </span>
          </div>
          {hrFilter !== 'all' && (
            <button
              onClick={() => setHrFilter('all')}
              style={{
                background: '#fee2e2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                padding: '3px 10px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              ✕ Show All Sources
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          <button
            onClick={() => setHrFilter('all')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              border: hrFilter === 'all' ? '2px solid #2563eb' : '1px solid #cbd5e1',
              background: hrFilter === 'all' ? '#eff6ff' : '#f8fafc',
              color: hrFilter === 'all' ? '#1d4ed8' : '#475569',
              boxShadow: hrFilter === 'all' ? '0 1px 3px rgba(37,99,235,0.15)' : 'none'
            }}
          >
            👥 All Sources ({displayTotalCount})
          </button>

          {sourcesList.map(src => {
            const isSelected = hrFilter.toLowerCase() === src.name.toLowerCase() || (src.code && hrFilter.toLowerCase() === src.code.toLowerCase());
            const isAgent = src.type === 'Agent';
            return (
              <button
                key={`${src.type}-${src.name}`}
                onClick={() => setHrFilter(isSelected ? 'all' : src.name)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  border: isSelected
                    ? (isAgent ? '2px solid #d97706' : '2px solid #2563eb')
                    : '1px solid #cbd5e1',
                  background: isSelected
                    ? (isAgent ? '#fef3c7' : '#eff6ff')
                    : '#ffffff',
                  color: isSelected
                    ? (isAgent ? '#92400e' : '#1d4ed8')
                    : '#334155',
                  boxShadow: isSelected ? '0 2px 4px rgba(0,0,0,0.06)' : 'none'
                }}
              >
                <span>{isAgent ? '🤝 Agent:' : '👤 HR:'}</span>
                <span style={{ fontWeight: 800 }}>{src.name}</span>
                <span style={{
                  background: isSelected ? (isAgent ? '#fbbf24' : '#93c5fd') : '#f1f5f9',
                  color: isSelected ? (isAgent ? '#78350f' : '#1e3a8a') : '#475569',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '0.72rem',
                  fontWeight: 800
                }}>
                  {src.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Status Filter */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '220px', position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '10px', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search candidate name, mobile, job, or assigned HR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '8px 12px 8px 36px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#fff' }}
        >
          <option value="all">All Statuses</option>
          <option value="hide_closed">⚡ Active Only (Hide Placed/Selected)</option>
          <option value="closed_only">🎉 Placed / Selected by HR</option>
          <option value="Unclaimed">Unclaimed</option>
          <option value="In Follow-up">In Follow-up</option>
          <option value="Call Later">Call Later / Follow-up</option>
          <option value="Interested">Interested</option>
          <option value="Documents Requested">Documents Requested</option>
          <option value="Interview Scheduled">Interview Scheduled</option>
          <option value="Ready to Pay">Ready to Pay</option>
          <option value="Converted">Converted / Placed</option>
          <option value="Not Interested">Not Interested</option>
        </select>

        {/* HR & Agent Filter Dropdown */}
        <select
          value={hrFilter}
          onChange={(e) => setHrFilter(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1.5px solid #cbd5e1',
            fontSize: '0.85rem',
            background: hrFilter !== 'all' ? '#eff6ff' : '#fff',
            color: hrFilter !== 'all' ? '#1d4ed8' : '#334155',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <option value="all">👥 All HRs & Agents ({displayTotalCount})</option>
          {sourcesList.map(src => (
            <option key={`${src.type}-${src.name}`} value={src.name}>
              {src.type === 'Agent' ? '🤝 Agent:' : '👤 HR:'} {src.name} {src.code ? `(${src.code})` : ''} — {src.count} processing
            </option>
          ))}
        </select>
      </div>

      {/* Applications Table / Cards */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
          <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px' }} />
          <div>Loading follow-up applications...</div>
        </div>
      ) : filteredApps.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: '12px', padding: '3rem', textAlign: 'center', border: '1px solid #e2e8f0', color: '#64748b' }}>
          <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📂</div>
          <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '1.1rem' }}>No Applications Found</div>
          <div style={{ fontSize: '0.85rem', marginTop: '4px' }}>
            {activeSubTab === 'my'
              ? 'You have not claimed any applications yet. Switch to "Unclaimed Pool" to pick candidates.'
              : 'No applications match your search or filter.'}
          </div>
          {activeSubTab === 'my' && displayUnclaimedCount > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <button
                onClick={() => setActiveSubTab('unclaimed')}
                style={{
                  background: '#d97706',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 18px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(217,119,6,0.2)'
                }}
              >
                ⚡ Go to Unclaimed Pool ({displayUnclaimedCount})
              </button>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredApps.map((app) => {
            const isClaimedByMe = Boolean(
              currentUser && (
                app.followUpAssignedTo === currentUser.id ||
                app.followUpAssignedTo === currentUser.referralCode ||
                app.followUpAssignedTo === currentUser._id ||
                (currentUser.name && String(app.followUpAssignedName || '').trim().toLowerCase() === String(currentUser.name).trim().toLowerCase())
              )
            );
            const isClaimedByOther = Boolean(app.followUpAssignedTo && !isClaimedByMe);
            const appStatusLower = String(app.status || '').toLowerCase();
            const isCandidateClosed = appStatusLower.includes('select') || appStatusLower.includes('join') || appStatusLower.includes('convert');

            return (
              <div
                key={app.id}
                style={{
                  background: isCandidateClosed ? '#f0fdf4' : '#ffffff',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  border: isCandidateClosed ? '1.5px solid #86efac' : isClaimedByMe ? '1.5px solid #10b981' : isClaimedByOther ? '1px solid #e2e8f0' : '1.5px solid #fde68a',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                {/* Top Row: Candidate details & Claimed badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>
                        {app.candidateName}
                      </span>
                      {app.candidateMobile && (
                        <a
                          href={`tel:${app.candidateMobile}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: '#ecfdf5',
                            color: '#047857',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            textDecoration: 'none'
                          }}
                        >
                          <Phone size={12} /> {app.candidateMobile}
                        </a>
                      )}
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Applied: {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('en-GB') : 'Recent'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                      💼 <strong>{app.jobTitle}</strong> • {app.companyName}
                      {app.isPartnerReferral && (
                        <span style={{ marginLeft: '6px', background: '#eff6ff', color: '#1d4ed8', padding: '1px 6px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                          Partner: {app.partnerName || app.referringAgentCode || 'Agent'}
                        </span>
                      )}
                      {!app.isPartnerReferral && app.referredBy && (
                        <>
                          <span style={{ marginLeft: '6px', background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: '4px', fontSize: '0.74rem', fontWeight: 700, border: '1px solid #fde68a' }}>
                            👤 HR Ref: {app.hrName || app.referredBy}
                          </span>
                          {renderHrStatusBadge(app.status)}
                        </>
                      )}
                      {app.isPartnerReferral && renderHrStatusBadge(app.status)}
                    </div>
                  </div>

                  {/* Follow-up Assignment Badge */}
                  <div style={{ textAlign: 'right' }}>
                    {app.followUpAssignedTo ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                        <span style={{
                          background: isClaimedByMe ? '#ecfdf5' : '#f1f5f9',
                          color: isClaimedByMe ? '#047857' : '#475569',
                          border: `1px solid ${isClaimedByMe ? '#a7f3d0' : '#cbd5e1'}`,
                          padding: '3px 8px',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          fontWeight: 700
                        }}>
                          🎧 Follow-up: {isClaimedByMe ? 'Claimed by You' : app.followUpAssignedName}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                          Status: <strong style={{ color: '#2563eb' }}>{app.followUpStatus || 'In Progress'}</strong>
                        </span>
                      </div>
                    ) : (
                      <span style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '3px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700 }}>
                        ⚡ Unclaimed Lead
                      </span>
                    )}
                  </div>
                </div>

                {/* Latest Follow-up Note */}
                {Array.isArray(app.followUpNotes) && app.followUpNotes.length > 0 && (
                  <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '8px', borderLeft: '3px solid #3b82f6', fontSize: '0.78rem', color: '#334155' }}>
                    <strong>Latest Note ({app.followUpNotes[0].updatedBy}):</strong> {app.followUpNotes[0].note}
                    {app.followUpNotes[0].nextDate && (
                      <span style={{ marginLeft: '8px', color: '#b45309', fontWeight: 600 }}>
                        ⏰ Next: {app.followUpNotes[0].nextDate}
                      </span>
                    )}
                  </div>
                )}

                {/* Bottom Actions Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {app.candidateEmail && (
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        ✉️ {app.candidateEmail}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {/* If unclaimed: Claim Button */}
                    {!app.followUpAssignedTo && (
                      <button
                        onClick={() => handleClaim(app)}
                        style={{
                          background: '#059669',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '6px 12px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        📌 Pick to My Follow-up
                      </button>
                    )}

                    {/* If claimed by current HR or Admin: Update Status Button */}
                    {(isClaimedByMe || isAdmin) && (
                      <button
                        onClick={() => {
                          setSelectedApp(app);
                          setNewStatus(app.followUpStatus || 'Interested');
                          setFollowUpNote('');
                          setNextFollowUpDate(app.nextFollowUpDate || '');
                          setActionError('');
                        }}
                        style={{
                          background: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1px solid #bfdbfe',
                          borderRadius: '6px',
                          padding: '6px 12px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <PhoneCall size={12} /> Log Call / Update Status
                      </button>
                    )}

                    {/* Release Button */}
                    {(isClaimedByMe || isAdmin) && app.followUpAssignedTo && (
                      <button
                        onClick={() => handleRelease(app)}
                        style={{
                          background: '#f8fafc',
                          color: '#64748b',
                          border: '1px solid #cbd5e1',
                          borderRadius: '6px',
                          padding: '6px 10px',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        title="Release back to shared pool"
                      >
                        Release
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Log Call & Update Follow-up Status */}
      {selectedApp && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '14px' }}>
          <div style={{ background: '#fff', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '460px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                📞 Update Follow-up: {selectedApp.candidateName}
              </h3>
              <button onClick={() => setSelectedApp(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>

            {actionError && (
              <div style={{ background: '#fef2f2', color: '#dc2626', padding: '8px 12px', borderRadius: '8px', fontSize: '0.8rem', marginBottom: '10px' }}>
                {actionError}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Call / Follow-up Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                >
                  <option value="In Follow-up">⏳ In Follow-up</option>
                  <option value="Call Later">⏰ Call Later / Re-attempt</option>
                  <option value="Interested">👍 Interested & Explained</option>
                  <option value="Documents Requested">📄 Documents Requested</option>
                  <option value="Interview Scheduled">📅 Interview Scheduled</option>
                  <option value="Ready to Pay">💳 Ready to Pay Fee</option>
                  <option value="Converted">🎉 Converted / Placed</option>
                  <option value="Not Interested">❌ Not Interested</option>
                  <option value="Wrong Number">📵 Wrong Number / Not Reachable</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Next Follow-up Reminder (Optional)
                </label>
                <input
                  type="date"
                  value={nextFollowUpDate}
                  onChange={(e) => setNextFollowUpDate(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  Call Notes / Candidate Remarks *
                </label>
                <textarea
                  placeholder="e.g. Spoke with candidate, interested in Axis Bank role, asked to call tomorrow at 4 PM..."
                  rows={3}
                  value={followUpNote}
                  onChange={(e) => setFollowUpNote(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <button
                  onClick={() => setSelectedApp(null)}
                  style={{ flex: 1, padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', color: '#475569' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveStatus}
                  disabled={savingStatus}
                  style={{ flex: 1, padding: '9px', borderRadius: '8px', border: 'none', background: '#059669', color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  {savingStatus ? 'Saving...' : 'Save Follow-up'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

