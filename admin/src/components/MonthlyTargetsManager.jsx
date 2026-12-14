import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2, Calendar, CheckCircle2, Edit3, Eye, RefreshCw, Save, Search, Sparkles, Target, Users, X,
} from 'lucide-react';
import MonthlyTargetPoster from './MonthlyTargetPoster';

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default function MonthlyTargetsManager({ API_URL }) {
  const [month, setMonth] = useState(getCurrentMonth);
  const [section, setSection] = useState('poster'); // 'poster' | 'jobs' | 'hrs'
  const [posterPreviewOnly, setPosterPreviewOnly] = useState(false);
  const [selectedPosterHrId, setSelectedPosterHrId] = useState('ALL'); // 'ALL' | specific hrId
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [data, setData] = useState({
    banks: [],
    jobs: [],
    posterRows: [],
    hrs: [],
    title: 'THIS MONTH TARGET',
    subtitle: "Let's Hit Our Goal Together!",
    posterDeadline: '31 DEC',
    posterRewardTitle: 'Goa Trip!',
    posterRewardSubtitle: 'for Our Winning Team',
    posterFooterText: "Let's Rock This Month!",
    minTargetClosers: 24,
    totalJobsCount: 0,
    totalConfiguredJobTargets: 0,
    totalPosterTarget: 0,
    totalMonthApplied: 0,
    totalMonthClosed: 0,
  });

  const [posterMeta, setPosterMeta] = useState({
    title: 'THIS MONTH TARGET',
    subtitle: "Let's Hit Our Goal Together!",
    posterDeadline: '31 DEC',
    posterRewardTitle: 'Goa Trip!',
    posterRewardSubtitle: 'for Our Winning Team',
    posterFooterText: "Let's Rock This Month!",
    minTargetClosers: 24,
  });

  // Bank & Job filters & draft edits
  const [selectedBank, setSelectedBank] = useState('ALL');
  const [jobSearch, setJobSearch] = useState('');
  const [jobDrafts, setJobDrafts] = useState({}); // { [jobId]: { targetCount, rewardText, note } }
  const [hrPosterDrafts, setHrPosterDrafts] = useState({}); // { [jobId]: { targetCount, showInPoster, displayLabel } }

  // HR filters & draft edits
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [hrSearch, setHrSearch] = useState('');
  const [hrDrafts, setHrDrafts] = useState({}); // { [hrId]: { overallTarget, candidateTarget, note, jobOverrides } }

  // Per-HR Job Breakdown modal
  const [editingHr, setEditingHr] = useState(null);
  const [hrModalOverrides, setHrModalOverrides] = useState({});
  const [hrModalSearch, setHrModalSearch] = useState('');

  const loadData = async (targetMonth = month, targetHrId = selectedPosterHrId) => {
    try {
      setLoading(true);
      const hrQuery = targetHrId && targetHrId !== 'ALL' ? `&hrId=${encodeURIComponent(targetHrId)}` : '';
      const res = await fetch(`${API_URL}/api/monthly-targets?month=${encodeURIComponent(targetMonth)}${hrQuery}`);
      if (!res.ok) throw new Error('Failed to load monthly targets.');
      const json = await res.json();
      setData(json);
      setPosterMeta({
        title: json.title || 'THIS MONTH TARGET',
        subtitle: json.subtitle || "Let's Hit Our Goal Together!",
        posterDeadline: json.posterDeadline || '31 DEC',
        posterRewardTitle: json.posterRewardTitle || 'Goa Trip!',
        posterRewardSubtitle: json.posterRewardSubtitle || 'for Our Winning Team',
        posterFooterText: json.posterFooterText || "Let's Rock This Month!",
        minTargetClosers: Number(json.minTargetClosers || 24),
      });

      const jDraft = {};
      const hrPDraft = {};
      (json.jobs || []).forEach((j) => {
        jDraft[j.jobId] = {
          targetCount: j.targetCount ?? 0,
          displayLabel: j.displayLabel || `${j.bankName} (${j.jobTitle})`,
          showInPoster: j.showInPoster !== false,
          rewardText: j.rewardText || '',
          note: j.note || '',
        };
        hrPDraft[j.jobId] = {
          targetCount: j.myTargetCount ?? j.targetCount ?? 0,
          displayLabel: j.displayLabel || `${j.bankName} (${j.jobTitle})`,
          showInPoster: j.myShowInPoster !== false,
        };
      });
      setJobDrafts(jDraft);
      setHrPosterDrafts(hrPDraft);

      const hDraft = {};
      (json.hrs || []).forEach((h) => {
        hDraft[h.hrId] = {
          overallTarget: h.overallTarget ?? 0,
          candidateTarget: h.candidateTarget ?? 0,
          note: h.note || '',
          jobOverrides: h.jobOverrides || {},
        };
      });
      setHrDrafts(hDraft);
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Error loading monthly targets.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(month, selectedPosterHrId);
  }, [API_URL, month, selectedPosterHrId]);

  const showNotice = (text, type = 'success') => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4500);
  };

  const updateHrPosterDraft = (jobId, field, value) => {
    setHrPosterDrafts((prev) => ({
      ...prev,
      [jobId]: {
        ...(prev[jobId] || { targetCount: 0, showInPoster: true, displayLabel: '' }),
        [field]: value,
      },
    }));
  };

  const saveSelectedHrPoster = async (resetToGlobal = false) => {
    if (!selectedPosterHrId || selectedPosterHrId === 'ALL') return;
    const targetHrObj = (data.hrs || []).find((h) => String(h.hrId) === String(selectedPosterHrId));
    try {
      setSaving(true);
      const jobOverrides = {};
      const jobVisibilityOverrides = {};
      if (!resetToGlobal) {
        (data.jobs || []).forEach((j) => {
          const d = hrPosterDrafts[j.jobId] || {};
          jobOverrides[j.jobId] = Math.max(0, Number(d.targetCount ?? j.targetCount ?? 0));
          jobVisibilityOverrides[j.jobId] = d.showInPoster !== false;
        });
      }
      const res = await fetch(`${API_URL}/api/monthly-targets/hrs`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          month,
          updates: [{ hrId: selectedPosterHrId, jobOverrides, jobVisibilityOverrides }],
        }),
      });
      if (!res.ok) throw new Error('Failed to save HR poster targets.');
      showNotice(
        resetToGlobal
          ? `✅ Reset ${targetHrObj?.name || 'HR'} to Global Poster targets!`
          : `✅ Saved custom Poster targets for ${targetHrObj?.name || 'HR'}!`
      );
      await loadData(month, selectedPosterHrId);
    } catch (err) {
      showNotice(err.message || 'Failed to save.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateJobDraft = (jobId, field, value) => {
    setJobDrafts((prev) => ({
      ...prev,
      [jobId]: {
        ...(prev[jobId] || { targetCount: 0, rewardText: '', note: '' }),
        [field]: value,
      },
    }));
  };

  const updateHrDraft = (hrId, field, value) => {
    setHrDrafts((prev) => ({
      ...prev,
      [hrId]: {
        ...(prev[hrId] || { overallTarget: 0, candidateTarget: 0, note: '', jobOverrides: {} }),
        [field]: value,
      },
    }));
  };

  const saveJobUpdates = async (jobIds, label, includeMeta = false) => {
    try {
      setSaving(true);
      const updates = jobIds.map((jobId) => ({
        jobId,
        targetCount: Number(jobDrafts[jobId]?.targetCount || 0),
        displayLabel: jobDrafts[jobId]?.displayLabel,
        showInPoster: jobDrafts[jobId]?.showInPoster !== false,
        rewardText: jobDrafts[jobId]?.rewardText || '',
        note: jobDrafts[jobId]?.note || '',
      }));
      const reqs = [
        fetch(`${API_URL}/api/monthly-targets/jobs`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ month, updates }),
        }),
      ];
      if (includeMeta) {
        reqs.push(
          fetch(`${API_URL}/api/monthly-targets/meta`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ month, ...posterMeta }),
          })
        );
      }
      const results = await Promise.all(reqs);
      if (results.some((r) => !r.ok)) throw new Error('Failed to save job targets.');
      showNotice(`✅ ${label} saved for ${month}!`);
      await loadData(month);
    } catch (err) {
      showNotice(err.message || 'Failed to save.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveHrUpdates = async (hrIds, label) => {
    try {
      setSaving(true);
      const updates = hrIds.map((hrId) => ({
        hrId,
        overallTarget: Number(hrDrafts[hrId]?.overallTarget || 0),
        candidateTarget: Number(hrDrafts[hrId]?.candidateTarget || 0),
        note: hrDrafts[hrId]?.note || '',
        jobOverrides: hrDrafts[hrId]?.jobOverrides || {},
      }));
      const res = await fetch(`${API_URL}/api/monthly-targets/hrs`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, updates }),
      });
      if (!res.ok) throw new Error('Failed to save HR targets.');
      showNotice(`✅ ${label} saved for ${month}!`);
      await loadData(month);
    } catch (err) {
      showNotice(err.message || 'Failed to save HR targets.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openHrJobModal = (hr) => {
    setEditingHr(hr);
    setHrModalSearch('');
    setHrModalOverrides({ ...(hrDrafts[hr.hrId]?.jobOverrides || hr.jobOverrides || {}) });
  };

  const saveHrJobOverridesModal = async () => {
    if (!editingHr) return;
    const clean = {};
    Object.entries(hrModalOverrides).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined && Number(v) >= 0) {
        clean[k] = Number(v);
      }
    });
    const updatedDraft = {
      ...(hrDrafts[editingHr.hrId] || { overallTarget: 0, candidateTarget: 0, note: '' }),
      jobOverrides: clean,
    };
    setHrDrafts((prev) => ({ ...prev, [editingHr.hrId]: updatedDraft }));
    try {
      setSaving(true);
      const res = await fetch(`${API_URL}/api/monthly-targets/hrs`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          month,
          updates: [{ hrId: editingHr.hrId, ...updatedDraft }],
        }),
      });
      if (!res.ok) throw new Error('Failed to save per-job breakdown.');
      showNotice(`✅ Job-wise targets saved for ${editingHr.name}!`);
      setEditingHr(null);
      await loadData(month);
    } catch (err) {
      showNotice(err.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredBanks = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return (data.banks || [])
      .filter((b) => selectedBank === 'ALL' || b.bankName === selectedBank)
      .map((b) => ({
        ...b,
        jobs: (b.jobs || []).filter(
          (j) =>
            !q ||
            j.jobTitle.toLowerCase().includes(q) ||
            j.bankName.toLowerCase().includes(q)
        ),
      }))
      .filter((b) => b.jobs.length > 0);
  }, [data.banks, selectedBank, jobSearch]);

  const visibleJobIds = useMemo(
    () => filteredBanks.flatMap((b) => b.jobs.map((j) => j.jobId)),
    [filteredBanks]
  );

  const branchOptions = useMemo(() => {
    const set = new Set(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
    (data.hrs || []).forEach((h) => {
      if (h.branch) set.add(h.branch);
    });
    return Array.from(set);
  }, [data.hrs]);

  const filteredHrs = useMemo(() => {
    const q = hrSearch.trim().toLowerCase();
    return (data.hrs || []).filter((h) => {
      const matchBranch = branchFilter === 'ALL' || String(h.branch || '').toLowerCase() === branchFilter.toLowerCase();
      const matchQ =
        !q ||
        h.name.toLowerCase().includes(q) ||
        String(h.referralCode || '').toLowerCase().includes(q) ||
        String(h.branch || '').toLowerCase().includes(q);
      return matchBranch && matchQ;
    });
  }, [data.hrs, branchFilter, hrSearch]);

  const monthLabel = useMemo(() => {
    const [y, m] = String(month || '').split('-').map(Number);
    if (!y || !m) return month;
    return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }, [month]);

  return (
    <div style={{ paddingBottom: '2rem' }}>
      {/* Top Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #0369a1 100%)',
          borderRadius: '18px',
          padding: '1.35rem 1.6rem',
          color: '#ffffff',
          marginBottom: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: '0 10px 25px rgba(15, 23, 42, 0.18)',
        }}
      >
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#fde047', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🎯 Monthly Targets Control — {monthLabel}
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 900, color: '#ffffff' }}>
            This Month Target (Bank-Wise, 24 Jobs & Per-HR Targets)
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#cbd5e1' }}>
            Assign separate monthly targets for every Bank &amp; each of the {data.totalJobsCount} Job Openings, plus individual targets for every HR. Visible directly in HR &ldquo;This Month Target&rdquo;.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.14)', padding: '6px 10px', borderRadius: '10px' }}>
            <Calendar size={15} color="#fde047" />
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.86rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => loadData(month)}
            style={{
              background: 'rgba(255,255,255,0.16)',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#ffffff',
              padding: '8px 13px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
        <div style={{ background: '#ffffff', borderRadius: '14px', padding: '14px 16px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>Total Job Openings</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a', marginTop: '4px' }}>{data.totalJobsCount}</div>
        </div>
        <div style={{ background: '#fff7ed', borderRadius: '14px', padding: '14px 16px', border: '1px solid #fed7aa' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#c2410c' }}>Total Monthly Job Targets</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#ea580c', marginTop: '4px' }}>{data.totalConfiguredJobTargets}</div>
        </div>
        <div style={{ background: '#eff6ff', borderRadius: '14px', padding: '14px 16px', border: '1px solid #bfdbfe' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1d4ed8' }}>Sourced Candidates ({monthLabel})</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1e40af', marginTop: '4px' }}>{data.totalMonthApplied}</div>
        </div>
        <div style={{ background: '#ecfdf5', borderRadius: '14px', padding: '14px 16px', border: '1px solid #a7f3d0' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857' }}>Closed ({monthLabel})</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#059669', marginTop: '4px' }}>{data.totalMonthClosed}</div>
        </div>
      </div>

      {msg.text && (
        <div
          style={{
            marginBottom: '1rem',
            padding: '10px 14px',
            borderRadius: '10px',
            background: msg.type === 'error' ? '#fef2f2' : '#ecfdf5',
            border: `1px solid ${msg.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
            color: msg.type === 'error' ? '#b91c1c' : '#065f46',
            fontWeight: 700,
            fontSize: '0.88rem',
          }}
        >
          {msg.text}
        </div>
      )}

      {/* Inner Switcher: Poster View vs Bank & Job Targets vs Per-HR Targets */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <button
          type="button"
          onClick={() => setSection('poster')}
          style={{
            padding: '10px 18px',
            borderRadius: '12px',
            border: section === 'poster' ? '2px solid #dc2626' : '1px solid #cbd5e1',
            background: section === 'poster' ? '#fef2f2' : '#ffffff',
            color: section === 'poster' ? '#b91c1c' : '#475569',
            fontWeight: 800,
            fontSize: '0.88rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Sparkles size={16} /> Poster Board (This Month Target)
        </button>

        <button
          type="button"
          onClick={() => setSection('jobs')}
          style={{
            padding: '10px 18px',
            borderRadius: '12px',
            border: section === 'jobs' ? '2px solid #2563eb' : '1px solid #cbd5e1',
            background: section === 'jobs' ? '#eff6ff' : '#ffffff',
            color: section === 'jobs' ? '#1d4ed8' : '#475569',
            fontWeight: 800,
            fontSize: '0.88rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Building2 size={16} /> Bank &amp; Job-Wise Cards ({data.totalJobsCount} Jobs)
        </button>

        <button
          type="button"
          onClick={() => setSection('hrs')}
          style={{
            padding: '10px 18px',
            borderRadius: '12px',
            border: section === 'hrs' ? '2px solid #7c3aed' : '1px solid #cbd5e1',
            background: section === 'hrs' ? '#f5f3ff' : '#ffffff',
            color: section === 'hrs' ? '#6d28d9' : '#475569',
            fontWeight: 800,
            fontSize: '0.88rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Users size={16} /> Per-HR / Candidate Targets ({data.hrs.length} HRs)
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', color: '#64748b' }}>
          Loading {monthLabel} targets...
        </div>
      ) : section === 'poster' ? (() => {
        const selectedHrObj = selectedPosterHrId !== 'ALL'
          ? (data.hrs || []).find((h) => String(h.hrId) === String(selectedPosterHrId)) || null
          : null;
        const isParticularHr = Boolean(selectedHrObj);

        return (
        <div>
          {/* Poster Settings + HR Name Selector + Preview Toggle */}
          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1.5px solid #cbd5e1', padding: '14px 16px', marginBottom: '1.1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div style={{ fontWeight: 900, fontSize: '0.96rem', color: '#0f172a' }}>
                🎯 Customize Poster Banner &amp; Target Numbers ({isParticularHr ? `Custom for ${selectedHrObj.name}` : 'Common for All HRs'})
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setPosterPreviewOnly((p) => !p)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '9px',
                    border: '1.5px solid #0f172a',
                    background: posterPreviewOnly ? '#0f172a' : '#ffffff',
                    color: posterPreviewOnly ? '#ffffff' : '#0f172a',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Eye size={14} /> {posterPreviewOnly ? 'Switch to Edit Mode' : 'Preview HR View'}
                </button>
                {isParticularHr && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveSelectedHrPoster(true)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '9px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      color: '#475569',
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                  >
                    Reset to All HRs Default
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    isParticularHr
                      ? saveSelectedHrPoster(false)
                      : saveJobUpdates((data.jobs || []).map((j) => j.jobId), 'Poster & all job targets', true)
                  }
                  style={{
                    padding: '8px 16px',
                    borderRadius: '9px',
                    border: 'none',
                    background: isParticularHr
                      ? 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)'
                      : 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Save size={14} />{' '}
                  {saving ? 'Saving...' : isParticularHr ? `Save Poster for ${selectedHrObj.name}` : 'Save Poster & All Targets'}
                </button>
              </div>
            </div>

            {/* HR Name Selector Box */}
            <div
              style={{
                background: isParticularHr ? '#f5f3ff' : '#eff6ff',
                border: `1.5px solid ${isParticularHr ? '#c4b5fd' : '#bfdbfe'}`,
                borderRadius: '12px',
                padding: '10px 14px',
                marginBottom: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontWeight: 900, fontSize: '0.86rem', color: isParticularHr ? '#5b21b6' : '#1e3a8a' }}>
                  👤 Select HR Name (Assign Target to Particular HR or All HRs)
                </div>
                <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '2px' }}>
                  {isParticularHr
                    ? `Editing custom targets specifically for ${selectedHrObj.name} (${selectedHrObj.referralCode || ''}) • ${selectedHrObj.branch || 'Branch'}`
                    : 'Currently editing the common target poster for all HRs. Pick any HR name to assign personal job targets.'}
                </div>
              </div>
              <select
                value={selectedPosterHrId}
                onChange={(e) => setSelectedPosterHrId(e.target.value)}
                style={{
                  minWidth: '260px',
                  padding: '8px 12px',
                  borderRadius: '9px',
                  border: `2px solid ${isParticularHr ? '#7c3aed' : '#2563eb'}`,
                  background: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  color: '#0f172a',
                  cursor: 'pointer',
                }}
              >
                <option value="ALL">🌐 All HRs (Common Poster)</option>
                {(data.hrs || []).map((h) => (
                  <option key={h.hrId} value={h.hrId}>
                    👤 {h.name} ({h.referralCode || h.hrId}) — {h.branch || 'Branch'}
                  </option>
                ))}
              </select>
            </div>

            {!posterPreviewOnly && !isParticularHr && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>Poster Headline</label>
                  <input type="text" value={posterMeta.title} onChange={(e) => setPosterMeta({ ...posterMeta, title: e.target.value })} style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>Ribbon Subtext</label>
                  <input type="text" value={posterMeta.subtitle} onChange={(e) => setPosterMeta({ ...posterMeta, subtitle: e.target.value })} style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>Target Deadline</label>
                  <input type="text" value={posterMeta.posterDeadline} onChange={(e) => setPosterMeta({ ...posterMeta, posterDeadline: e.target.value })} placeholder="31 DEC" style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid #fca5a5', fontSize: '0.82rem', fontWeight: 800, color: '#dc2626' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>Winning Team Reward</label>
                  <input type="text" value={posterMeta.posterRewardTitle} onChange={(e) => setPosterMeta({ ...posterMeta, posterRewardTitle: e.target.value })} placeholder="Goa Trip!" style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid #fcd34d', fontSize: '0.82rem', fontWeight: 800, color: '#92400e' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>Reward Subtitle</label>
                  <input type="text" value={posterMeta.posterRewardSubtitle} onChange={(e) => setPosterMeta({ ...posterMeta, posterRewardSubtitle: e.target.value })} style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>Footer Callout</label>
                  <input type="text" value={posterMeta.posterFooterText} onChange={(e) => setPosterMeta({ ...posterMeta, posterFooterText: e.target.value })} style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#047857', marginBottom: '3px' }}>Minimum Target (Closers)</label>
                  <input type="number" min="1" value={posterMeta.minTargetClosers} onChange={(e) => setPosterMeta({ ...posterMeta, minTargetClosers: Number(e.target.value || 24) })} style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1.5px solid #6ee7b7', fontSize: '0.84rem', fontWeight: 900, color: '#047857' }} />
                </div>
              </div>
            )}
          </div>

          <MonthlyTargetPoster
            API_URL={API_URL}
            rows={data.jobs || []}
            meta={posterMeta}
            editable={!posterPreviewOnly}
            disableLabelEdit={isParticularHr}
            targetHrLabel={isParticularHr ? `${selectedHrObj.name} (${selectedHrObj.referralCode || ''})` : ''}
            isHrPersonal={isParticularHr}
            jobDrafts={isParticularHr ? hrPosterDrafts : jobDrafts}
            onChangeJobDraft={isParticularHr ? updateHrPosterDraft : updateJobDraft}
            onSaveAll={() =>
              isParticularHr
                ? saveSelectedHrPoster(false)
                : saveJobUpdates((data.jobs || []).map((j) => j.jobId), 'Poster & all job targets', true)
            }
            saving={saving}
            showProgressCol={true}
          />
        </div>
        );
      })() : section === 'jobs' ? (
        <div>
          {/* Filters + Save All */}
          <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '14px 16px', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
              <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '420px' }}>
                <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  placeholder="Search bank or job title (all 24 openings)..."
                  style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                />
              </div>

              <button
                type="button"
                disabled={saving || visibleJobIds.length === 0}
                onClick={() => saveJobUpdates(visibleJobIds, `All ${visibleJobIds.length} job targets`)}
                style={{
                  background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '9px 18px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  opacity: saving ? 0.65 : 1,
                }}
              >
                <Save size={15} /> {saving ? 'Saving...' : `Save All Visible (${visibleJobIds.length} Jobs)`}
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
              <button
                type="button"
                onClick={() => setSelectedBank('ALL')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  border: selectedBank === 'ALL' ? '2px solid #0f172a' : '1px solid #cbd5e1',
                  background: selectedBank === 'ALL' ? '#0f172a' : '#f8fafc',
                  color: selectedBank === 'ALL' ? '#ffffff' : '#334155',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                All Banks ({data.totalJobsCount})
              </button>
              {(data.banks || []).map((b) => (
                <button
                  key={b.bankName}
                  type="button"
                  onClick={() => setSelectedBank(b.bankName)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '999px',
                    border: selectedBank === b.bankName ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    background: selectedBank === b.bankName ? '#2563eb' : '#f8fafc',
                    color: selectedBank === b.bankName ? '#ffffff' : '#334155',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {b.bankName} ({b.totalJobs})
                </button>
              ))}
            </div>
          </div>

          {/* Bank-grouped Job Targets */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {filteredBanks.map((bank) => {
              const bankJobIds = bank.jobs.map((j) => j.jobId);
              const draftBankTotal = bankJobIds.reduce((sum, id) => sum + Number(jobDrafts[id]?.targetCount || 0), 0);
              return (
                <div
                  key={bank.bankName}
                  style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1.5px solid #cbd5e1',
                    overflow: 'hidden',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
                  }}
                >
                  <div
                    style={{
                      padding: '12px 16px',
                      background: '#f8fafc',
                      borderBottom: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <Building2 size={18} color="#2563eb" />
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#0f172a' }}>{bank.bankName}</h3>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, background: '#e0f2fe', color: '#0369a1', padding: '3px 9px', borderRadius: '999px' }}>
                        {bank.jobs.length} Job Openings
                      </span>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, background: '#fff7ed', color: '#c2410c', padding: '3px 9px', borderRadius: '999px' }}>
                        Target Sum: {draftBankTotal}
                      </span>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, background: '#ecfdf5', color: '#047857', padding: '3px 9px', borderRadius: '999px' }}>
                        Closed: {bank.totalClosed} • Applied: {bank.totalApplied}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveJobUpdates(bankJobIds, `${bank.bankName} targets`)}
                      style={{
                        background: '#0f172a',
                        color: '#ffffff',
                        border: 'none',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <Save size={13} /> Save {bank.bankName}
                    </button>
                  </div>

                  <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {bank.jobs.map((job) => {
                      const draft = jobDrafts[job.jobId] || { targetCount: 0, rewardText: '', note: '' };
                      const statusHold = String(job.status || '').toLowerCase().includes('hold');
                      return (
                        <div
                          key={job.jobId}
                          style={{
                            padding: '12px 14px',
                            borderRadius: '12px',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            display: 'grid',
                            gridTemplateColumns: 'minmax(220px, 2fr) minmax(110px, 0.8fr) minmax(150px, 1.2fr) minmax(150px, 1.2fr) auto',
                            gap: '10px',
                            alignItems: 'center',
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>{job.jobTitle}</span>
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  padding: '2px 7px',
                                  borderRadius: '6px',
                                  background: statusHold ? '#fef3c7' : '#dcfce7',
                                  color: statusHold ? '#92400e' : '#166534',
                                }}
                              >
                                {job.status || 'Active'}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '3px' }}>
                              {job.salary ? `${job.salary} • ` : ''}Applied: <b>{job.teamAppliedCount}</b> • Closed: <b>{job.teamClosedCount}</b>
                            </div>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>
                              Monthly Target
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={draft.targetCount}
                              onChange={(e) => updateJobDraft(job.jobId, 'targetCount', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '7px 10px',
                                borderRadius: '8px',
                                border: '1.5px solid #93c5fd',
                                fontWeight: 900,
                                fontSize: '0.9rem',
                                color: '#1d4ed8',
                                background: '#ffffff',
                              }}
                            />
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>
                              Reward / Bonus (Optional)
                            </label>
                            <input
                              type="text"
                              value={draft.rewardText}
                              onChange={(e) => updateJobDraft(job.jobId, 'rewardText', e.target.value)}
                              placeholder="e.g. ₹5,000 Bonus"
                              style={{
                                width: '100%',
                                padding: '7px 10px',
                                borderRadius: '8px',
                                border: '1px solid #cbd5e1',
                                fontSize: '0.8rem',
                                background: '#ffffff',
                              }}
                            />
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 800, color: '#475569', marginBottom: '3px' }}>
                              Note (Optional)
                            </label>
                            <input
                              type="text"
                              value={draft.note}
                              onChange={(e) => updateJobDraft(job.jobId, 'note', e.target.value)}
                              placeholder="Priority / instructions"
                              style={{
                                width: '100%',
                                padding: '7px 10px',
                                borderRadius: '8px',
                                border: '1px solid #cbd5e1',
                                fontSize: '0.8rem',
                                background: '#ffffff',
                              }}
                            />
                          </div>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => saveJobUpdates([job.jobId], job.jobTitle)}
                            style={{
                              background: '#2563eb',
                              color: '#ffffff',
                              border: 'none',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              fontWeight: 800,
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                              marginTop: '14px',
                            }}
                          >
                            Save
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div>
          {/* HR Filters + Save All HRs */}
          <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '14px 16px', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
                <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '340px' }}>
                  <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={hrSearch}
                    onChange={(e) => setHrSearch(e.target.value)}
                    placeholder="Search HR name, code or branch..."
                    style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  style={{ padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontWeight: 700, fontSize: '0.84rem' }}
                >
                  <option value="ALL">All Branches</option>
                  {branchOptions.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={saving || filteredHrs.length === 0}
                onClick={() => saveHrUpdates(filteredHrs.map((h) => h.hrId), `All ${filteredHrs.length} HR targets`)}
                style={{
                  background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '9px 18px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Save size={15} /> Save All HR Targets ({filteredHrs.length})
              </button>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '860px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', fontSize: '0.76rem', color: '#475569' }}>
                  <th style={{ padding: '12px 14px' }}>HR / Staff</th>
                  <th style={{ padding: '12px 14px' }}>This Month Progress</th>
                  <th style={{ padding: '12px 14px' }}>Closing Target</th>
                  <th style={{ padding: '12px 14px' }}>Sourcing Candidate Target</th>
                  <th style={{ padding: '12px 14px' }}>Admin Note</th>
                  <th style={{ padding: '12px 14px' }}>24 Jobs Custom</th>
                  <th style={{ padding: '12px 14px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredHrs.map((hr) => {
                  const draft = hrDrafts[hr.hrId] || { overallTarget: 0, candidateTarget: 0, note: '', jobOverrides: {} };
                  const overrideCount = Object.keys(draft.jobOverrides || {}).length;
                  return (
                    <tr key={hr.hrId} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '0.86rem' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{hr.name}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                          {hr.referralCode} • {hr.branch || '—'} ({hr.role === 'wfh_hr' ? 'WFH' : hr.processType})
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 800, color: '#059669' }}>{hr.closedThisMonth} Closed</div>
                        <div style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 700 }}>{hr.appliedThisMonth} Candidates</div>
                      </td>
                      <td style={{ padding: '12px 14px', width: '130px' }}>
                        <input
                          type="number"
                          min="0"
                          value={draft.overallTarget}
                          onChange={(e) => updateHrDraft(hr.hrId, 'overallTarget', e.target.value)}
                          style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1.5px solid #c4b5fd', fontWeight: 800, color: '#6d28d9' }}
                        />
                      </td>
                      <td style={{ padding: '12px 14px', width: '145px' }}>
                        <input
                          type="number"
                          min="0"
                          value={draft.candidateTarget}
                          onChange={(e) => updateHrDraft(hr.hrId, 'candidateTarget', e.target.value)}
                          style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1.5px solid #93c5fd', fontWeight: 800, color: '#1d4ed8' }}
                        />
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <input
                          type="text"
                          value={draft.note}
                          onChange={(e) => updateHrDraft(hr.hrId, 'note', e.target.value)}
                          placeholder="Target note..."
                          style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                        />
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <button
                          type="button"
                          onClick={() => openHrJobModal(hr)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: overrideCount > 0 ? '#eff6ff' : '#f8fafc',
                            color: overrideCount > 0 ? '#1d4ed8' : '#334155',
                            fontWeight: 700,
                            fontSize: '0.76rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Edit3 size={12} /> {overrideCount > 0 ? `${overrideCount} Custom Jobs` : 'Set Per-Job'}
                        </button>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => saveHrUpdates([hr.hrId], `${hr.name} target`)}
                          style={{
                            background: '#7c3aed',
                            color: '#ffffff',
                            border: 'none',
                            padding: '7px 12px',
                            borderRadius: '8px',
                            fontWeight: 800,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                          }}
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Per-HR 24 Jobs Override Modal */}
      {editingHr && (
        <div
          onClick={() => setEditingHr(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '760px',
              maxHeight: '88vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 50px rgba(15, 23, 42, 0.35)',
            }}
          >
            <div style={{ padding: '14px 18px', background: '#0f172a', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: '1.05rem' }}>🎯 Job-Wise Target for {editingHr.name}</div>
                <div style={{ fontSize: '0.76rem', color: '#cbd5e1', marginTop: '2px' }}>
                  Every Bank &amp; all {data.totalJobsCount} Job Openings — enter custom monthly target for {editingHr.name} (blank = default job target).
                </div>
              </div>
              <button type="button" onClick={() => setEditingHr(null)} style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '10px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', flexShrink: 0 }}>
              <input
                type="text"
                value={hrModalSearch}
                onChange={(e) => setHrModalSearch(e.target.value)}
                placeholder="🔍 Filter by bank or job name..."
                style={{ width: '100%', padding: '8px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '0.84rem', background: '#ffffff' }}
              />
            </div>

            <div style={{ padding: '16px', overflowY: 'auto', flex: '1 1 auto', minHeight: 0, display: 'block', background: '#f1f5f9' }}>
              {(data.banks || [])
                .map((bank) => ({
                  ...bank,
                  jobs: (bank.jobs || []).filter(
                    (j) =>
                      !hrModalSearch.trim() ||
                      j.jobTitle.toLowerCase().includes(hrModalSearch.toLowerCase()) ||
                      bank.bankName.toLowerCase().includes(hrModalSearch.toLowerCase())
                  ),
                }))
                .filter((bank) => bank.jobs.length > 0)
                .map((bank) => (
                  <div
                    key={bank.bankName}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: '12px',
                      marginBottom: '12px',
                    }}
                  >
                    <div
                      style={{
                        padding: '10px 14px',
                        background: '#eff6ff',
                        borderBottom: '1px solid #dbeafe',
                        borderTopLeftRadius: '11px',
                        borderTopRightRadius: '11px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontWeight: 900, fontSize: '0.9rem', color: '#1e3a8a' }}>
                        🏦 {bank.bankName}
                      </span>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1d4ed8', background: '#dbeafe', padding: '2px 8px', borderRadius: '999px' }}>
                        {bank.jobs.length} {bank.jobs.length === 1 ? 'Job' : 'Jobs'}
                      </span>
                    </div>

                    <div style={{ padding: '10px 14px' }}>
                      {bank.jobs.map((job, idx) => {
                        const statusHold = String(job.status || '').toLowerCase().includes('hold');
                        return (
                          <div
                            key={job.jobId}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '12px',
                              padding: '8px 0',
                              borderBottom: idx === bank.jobs.length - 1 ? 'none' : '1px solid #f1f5f9',
                            }}
                          >
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a' }}>{job.jobTitle}</span>
                                <span
                                  style={{
                                    fontSize: '0.66rem',
                                    fontWeight: 800,
                                    padding: '2px 6px',
                                    borderRadius: '6px',
                                    background: statusHold ? '#fef3c7' : '#dcfce7',
                                    color: statusHold ? '#92400e' : '#166534',
                                  }}
                                >
                                  {job.status || 'Active'}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                Default Job Target: <b>{job.targetCount}</b> • Team Closed: <b>{job.teamClosedCount}</b>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                              <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>Target:</span>
                              <input
                                type="number"
                                min="0"
                                placeholder={String(job.targetCount)}
                                value={hrModalOverrides[job.jobId] ?? ''}
                                onChange={(e) => setHrModalOverrides((prev) => ({ ...prev, [job.jobId]: e.target.value }))}
                                style={{
                                  width: '90px',
                                  padding: '7px 10px',
                                  borderRadius: '8px',
                                  border: '1.5px solid #93c5fd',
                                  fontWeight: 800,
                                  fontSize: '0.88rem',
                                  color: '#1d4ed8',
                                  textAlign: 'center',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #e2e8f0', background: '#ffffff', display: 'flex', justifyContent: 'flex-end', gap: '10px', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setEditingHr(null)}
                style={{ padding: '8px 16px', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={saveHrJobOverridesModal}
                style={{ padding: '8px 18px', borderRadius: '9px', border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
              >
                {saving ? 'Saving...' : 'Save Custom Breakdown'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
