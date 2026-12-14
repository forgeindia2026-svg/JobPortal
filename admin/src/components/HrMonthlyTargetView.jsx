import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, Building2, Calendar, CheckCircle2, RefreshCw, Search, Sparkles, Target, Users,
} from 'lucide-react';
import HrAdvertisementBanner from './HrAdvertisementBanner';
import MonthlyTargetPoster from './MonthlyTargetPoster';

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default function HrMonthlyTargetView({ API_URL, currentUser, onBack }) {
  const [month, setMonth] = useState(getCurrentMonth);
  const [innerTab, setInnerTab] = useState('poster'); // 'poster' | 'jobs' | 'hrs'
  const [posterScope, setPosterScope] = useState('auto'); // 'auto' | 'personal' | 'team'
  const [loading, setLoading] = useState(true);
  const [selectedBank, setSelectedBank] = useState('ALL');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({
    banks: [],
    jobs: [],
    posterRows: [],
    hrs: [],
    myTarget: null,
    totalJobsCount: 0,
    totalConfiguredJobTargets: 0,
    totalPosterTarget: 0,
    totalMonthApplied: 0,
    totalMonthClosed: 0,
  });

  const loadData = async (targetMonth = month) => {
    try {
      setLoading(true);
      const hrParam = encodeURIComponent(currentUser?.id || currentUser?.referralCode || '');
      const res = await fetch(`${API_URL}/api/monthly-targets?month=${encodeURIComponent(targetMonth)}&hrId=${hrParam}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Error loading HR monthly targets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(month);
  }, [API_URL, month, currentUser?.id]);

  const filteredBanks = useMemo(() => {
    const q = search.trim().toLowerCase();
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
  }, [data.banks, selectedBank, search]);

  const monthLabel = useMemo(() => {
    const [y, m] = String(month || '').split('-').map(Number);
    if (!y || !m) return month;
    return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }, [month]);

  const myTarget = data.myTarget;

  return (
    <div style={{ paddingBottom: '2.5rem' }}>
      {/* Top Action Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem' }}>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              color: '#0f172a',
              padding: '8px 14px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={15} /> Back to Overview
          </button>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#ffffff', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: '10px' }}>
            <Calendar size={15} color="#2563eb" />
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              style={{ border: 'none', fontWeight: 800, fontSize: '0.84rem', color: '#0f172a', outline: 'none' }}
            />
          </div>
          <button
            type="button"
            onClick={() => loadData(month)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              background: '#0f172a',
              color: '#ffffff',
              border: 'none',
              padding: '8px 13px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Advertisement Hero Strip (without re-triggering popup) */}
      <HrAdvertisementBanner API_URL={API_URL} currentUser={currentUser} disablePopup />

      {/* My Admin Target Highlight Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 58%, #2563eb 100%)',
          borderRadius: '18px',
          padding: '1.35rem 1.5rem',
          color: '#ffffff',
          marginBottom: '1.25rem',
          boxShadow: '0 12px 26px rgba(30, 58, 138, 0.25)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#fde047', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              🎯 This Month Target • {monthLabel}
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 900, color: '#ffffff' }}>
              {currentUser?.name || 'HR Executive'} — Admin Assigned Monthly Targets
            </h2>
            {myTarget?.note && (
              <div style={{ marginTop: '6px', background: 'rgba(255,255,255,0.14)', padding: '6px 10px', borderRadius: '8px', fontSize: '0.82rem', color: '#fef08a' }}>
                📌 Admin Note: {myTarget.note}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(255,255,255,0.14)', padding: '10px 14px', borderRadius: '12px', minWidth: '150px' }}>
              <div style={{ fontSize: '0.7rem', color: '#bfdbfe', fontWeight: 700 }}>MY CLOSING TARGET (MIN {data.minTargetClosers || 24})</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#fde047', marginTop: '2px' }}>
                {myTarget?.closedThisMonth ?? 0} / {myTarget?.overallTarget || data.minTargetClosers || 24}
              </div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.14)', padding: '10px 14px', borderRadius: '12px', minWidth: '145px' }}>
              <div style={{ fontSize: '0.7rem', color: '#bfdbfe', fontWeight: 700 }}>MY CANDIDATE TARGET</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#6ee7b7', marginTop: '2px' }}>
                {myTarget?.appliedThisMonth ?? 0} / {myTarget?.candidateTarget || 0}
              </div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.14)', padding: '10px 14px', borderRadius: '12px', minWidth: '130px' }}>
              <div style={{ fontSize: '0.7rem', color: '#bfdbfe', fontWeight: 700 }}>ALL {data.totalJobsCount} JOBS TARGET</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#ffffff', marginTop: '2px' }}>
                {data.totalConfiguredJobTargets}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={() => setInnerTab('poster')}
          style={{
            padding: '10px 16px',
            borderRadius: '12px',
            border: innerTab === 'poster' ? '2px solid #dc2626' : '1px solid #cbd5e1',
            background: innerTab === 'poster' ? '#fef2f2' : '#ffffff',
            color: innerTab === 'poster' ? '#b91c1c' : '#475569',
            fontWeight: 800,
            fontSize: '0.86rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Sparkles size={16} /> This Month Target Poster 🎯
        </button>

        <button
          type="button"
          onClick={() => setInnerTab('jobs')}
          style={{
            padding: '10px 16px',
            borderRadius: '12px',
            border: innerTab === 'jobs' ? '2px solid #2563eb' : '1px solid #cbd5e1',
            background: innerTab === 'jobs' ? '#eff6ff' : '#ffffff',
            color: innerTab === 'jobs' ? '#1d4ed8' : '#475569',
            fontWeight: 800,
            fontSize: '0.86rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Building2 size={16} /> Bank &amp; Job-Wise Cards ({data.totalJobsCount} Openings)
        </button>

        <button
          type="button"
          onClick={() => setInnerTab('hrs')}
          style={{
            padding: '10px 16px',
            borderRadius: '12px',
            border: innerTab === 'hrs' ? '2px solid #7c3aed' : '1px solid #cbd5e1',
            background: innerTab === 'hrs' ? '#f5f3ff' : '#ffffff',
            color: innerTab === 'hrs' ? '#6d28d9' : '#475569',
            fontWeight: 800,
            fontSize: '0.86rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Users size={16} /> Candidate / HR Targets ({data.hrs.length})
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', color: '#64748b' }}>
          Loading targets for {monthLabel}...
        </div>
      ) : innerTab === 'poster' ? (() => {
        const usePersonal = posterScope === 'personal' || (posterScope === 'auto' && data.selectedHrHasCustomPoster);
        return (
          <div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <button
                type="button"
                onClick={() => setPosterScope('personal')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: usePersonal ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                  background: usePersonal ? '#7c3aed' : '#ffffff',
                  color: usePersonal ? '#ffffff' : '#334155',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                👤 My Personal Target Poster ({currentUser?.name || 'You'})
              </button>
              <button
                type="button"
                onClick={() => setPosterScope('team')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: !usePersonal ? '2px solid #0f296b' : '1px solid #cbd5e1',
                  background: !usePersonal ? '#0f296b' : '#ffffff',
                  color: !usePersonal ? '#ffffff' : '#334155',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                🌐 Common Team Target Poster
              </button>
            </div>

            <MonthlyTargetPoster
              API_URL={API_URL}
              rows={usePersonal ? (data.myPosterRows || data.jobs || []) : (data.posterRows || data.jobs || [])}
              meta={data}
              editable={false}
              isHrPersonal={usePersonal}
              targetHrLabel={usePersonal ? `${currentUser?.name || 'HR'} (${currentUser?.referralCode || ''})` : ''}
              showProgressCol={true}
            />
          </div>
        );
      })() : innerTab === 'jobs' ? (
        <div>
          {/* Filter Bar */}
          <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '12px 14px', marginBottom: '1rem' }}>
            <div style={{ position: 'relative', maxWidth: '420px', marginBottom: '10px' }}>
              <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any of the 24 jobs or bank..."
                style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
              />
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredBanks.map((bank) => (
              <div
                key={bank.bankName}
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: '1.5px solid #cbd5e1',
                  overflow: 'hidden',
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
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <Building2 size={18} color="#2563eb" />
                    <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 900, color: '#0f172a' }}>{bank.bankName}</h3>
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, background: '#e0f2fe', color: '#0369a1', padding: '2px 9px', borderRadius: '999px' }}>
                      {bank.jobs.length} Jobs
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.76rem', fontWeight: 800 }}>
                    <span style={{ background: '#fff7ed', color: '#c2410c', padding: '3px 9px', borderRadius: '999px' }}>
                      Target: {bank.myTotalTarget}
                    </span>
                    <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '3px 9px', borderRadius: '999px' }}>
                      My Applied: {bank.myApplied} (Team: {bank.totalApplied})
                    </span>
                    <span style={{ background: '#ecfdf5', color: '#047857', padding: '3px 9px', borderRadius: '999px' }}>
                      My Closed: {bank.myClosed} (Team: {bank.totalClosed})
                    </span>
                  </div>
                </div>

                <div style={{ padding: '12px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '10px' }}>
                  {bank.jobs.map((job) => {
                    const targetVal = job.myTargetCount || job.targetCount || 0;
                    const pct = targetVal > 0 ? Math.min(100, Math.round((job.myClosedCount / targetVal) * 100)) : 0;
                    const statusHold = String(job.status || '').toLowerCase().includes('hold');
                    return (
                      <div
                        key={job.jobId}
                        style={{
                          background: '#f8fafc',
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          padding: '12px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                            <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>{job.jobTitle}</div>
                            <span
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background: statusHold ? '#fef3c7' : '#dcfce7',
                                color: statusHold ? '#92400e' : '#166534',
                                flexShrink: 0,
                              }}
                            >
                              {job.status || 'Active'}
                            </span>
                          </div>
                          {job.salary && (
                            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>{job.salary}</div>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ffffff', padding: '8px 10px', borderRadius: '9px', border: '1px solid #e2e8f0' }}>
                          <div>
                            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>MONTHLY TARGET</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#1d4ed8' }}>{targetVal}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#059669' }}>
                              My Closed: {job.myClosedCount} • Team: {job.teamClosedCount}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                              My Applied: {job.myAppliedCount} • Team: {job.teamAppliedCount}
                            </div>
                          </div>
                        </div>

                        {targetVal > 0 && (
                          <div>
                            <div style={{ height: '7px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#10b981' : '#2563eb' }} />
                            </div>
                          </div>
                        )}

                        {(job.rewardText || job.note) && (
                          <div style={{ fontSize: '0.74rem', color: '#9a3412', background: '#fff7ed', padding: '5px 8px', borderRadius: '7px', fontWeight: 700 }}>
                            {job.rewardText ? `🎁 ${job.rewardText}` : ''}
                            {job.rewardText && job.note ? ' • ' : ''}
                            {job.note || ''}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '680px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', fontSize: '0.76rem', color: '#475569' }}>
                <th style={{ padding: '12px 14px' }}>HR Executive</th>
                <th style={{ padding: '12px 14px' }}>Branch</th>
                <th style={{ padding: '12px 14px' }}>Closing Target</th>
                <th style={{ padding: '12px 14px' }}>Candidate Sourcing Target</th>
                <th style={{ padding: '12px 14px' }}>Admin Note</th>
              </tr>
            </thead>
            <tbody>
              {(data.hrs || []).map((hr) => {
                const isMe = currentUser && (String(hr.hrId) === String(currentUser.id) || String(hr.referralCode || '').toLowerCase() === String(currentUser.referralCode || '').toLowerCase());
                return (
                  <tr key={hr.hrId} style={{ borderBottom: '1px solid #f1f5f9', background: isMe ? '#eff6ff' : '#ffffff', fontSize: '0.86rem' }}>
                    <td style={{ padding: '12px 14px', fontWeight: isMe ? 900 : 700, color: '#0f172a' }}>
                      {hr.name} {isMe ? <span style={{ color: '#2563eb', fontSize: '0.75rem' }}>(You)</span> : null}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{hr.branch || '—'}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 800, color: '#059669' }}>
                      {hr.closedThisMonth} / {hr.overallTarget}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 800, color: '#1d4ed8' }}>
                      {hr.appliedThisMonth} / {hr.candidateTarget}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#475569', fontSize: '0.8rem' }}>{hr.note || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
