import React, { useState, useEffect } from 'react';

export const getMonToSatWeekRange = (dateInput = new Date()) => {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return { label: '', shortLabel: '' };
  const day = d.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);
  const sat = new Date(mon);
  sat.setDate(mon.getDate() + 5);
  const fmt = (dt) => dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  const shortLabel = `${fmt(mon)} - ${fmt(sat)}`;
  return { label: `${shortLabel} ${sat.getFullYear()}`, shortLabel };
};

export default function TeamLeadersLeaderboardCard({ hrs = [], hrStats = [], teamLeaders = [], currentUser = null, activeRangeSubtext = 'Showing Today', processFilter = 'all', API_URL, isAdmin = false, onRefresh = null }) {
  const [showTlHistoryModal, setShowTlHistoryModal] = useState(false);
  const [tlHistoryBranchFilter, setTlHistoryBranchFilter] = useState('all');
  const [globalTlHistory, setGlobalTlHistory] = useState([]);
  const [busyTlId, setBusyTlId] = useState(null);
  const [localOverrides, setLocalOverrides] = useState({});

  const canManageTl = Boolean(isAdmin || currentUser?.role === 'admin');

  const handleToggleBadge = async (tlId, nextShow) => {
    if (!API_URL || !tlId) return;
    setBusyTlId(tlId);
    setLocalOverrides((prev) => ({ ...prev, [tlId]: { ...(prev[tlId] || {}), showTlBadge: nextShow } }));
    try {
      const res = await fetch(`${API_URL}/api/users/team-leaders/${tlId}/badge`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showTlBadge: nextShow })
      });
      if (res.ok && typeof onRefresh === 'function') {
        onRefresh();
      }
    } catch {}
    finally {
      setBusyTlId(null);
    }
  };

  const handleUpdateStreak = async (tlId, action, currentWeeks) => {
    if (!API_URL || !tlId) return;
    const optimistic = action === 'decrement' ? Math.max(1, (currentWeeks || 1) - 1) : (currentWeeks || 1) + 1;
    setBusyTlId(tlId);
    setLocalOverrides((prev) => ({ ...prev, [tlId]: { ...(prev[tlId] || {}), streakWeeks: optimistic } }));
    try {
      const res = await fetch(`${API_URL}/api/users/team-leaders/${tlId}/streak`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      if (res.ok && typeof onRefresh === 'function') {
        onRefresh();
      }
    } catch {}
    finally {
      setBusyTlId(null);
    }
  };

  useEffect(() => {
    if (!API_URL) return;
    fetch(`${API_URL}/api/users/tl-history`)
      .then(res => (res.ok ? res.json() : []))
      .then(data => {
        if (Array.isArray(data) && data.length > 0) setGlobalTlHistory(data);
      })
      .catch(() => {});
  }, [API_URL]);

  const currentWeekInfo = getMonToSatWeekRange(new Date());

  const tlMap = {};
  (hrStats || []).forEach(h => {
    if (!h.teamLeaderId && !h.teamLeaderName) return;
    const tlKey = h.teamLeaderId || h.teamLeaderName;
    const rawBranch = String(h.teamLeaderBranch || h.branch || '').trim();
    const normBranch = /bangalore|bengaluru/i.test(rawBranch)
      ? 'Bengaluru'
      : (/krishnagiri/i.test(rawBranch) ? 'Krishnagiri' : (rawBranch || 'Branch'));
    const tn = String(h.teamLeaderName || '').toLowerCase().trim();
    const matchedTlDoc = (teamLeaders || []).find(t => t.id === h.teamLeaderId || String(t.name || '').toLowerCase().trim() === tn);
    const tlProcessType = matchedTlDoc?.processType === 'training'
      ? 'training'
      : (h.teamLeaderProcessType === 'training' ? 'training' : (h.processType === 'training' ? 'training' : 'regular'));

    if (!tlMap[tlKey]) {
      const matchedHrForPhoto = tn ? (hrStats || []).find(x => {
        const xn = String(x.name || '').toLowerCase().trim();
        return x.profilePhoto && (xn === tn || xn.startsWith(tn + ' ') || tn.startsWith(xn + ' '));
      }) : null;
      const realTlId = matchedTlDoc?.id || (String(tlKey).startsWith('tl_') ? tlKey : '');
      const override = realTlId ? localOverrides[realTlId] : null;
      const baseShowBadge = matchedTlDoc ? (matchedTlDoc.showTlBadge !== false) : (h.teamLeaderShowBadge !== false);
      const baseStreak = Number(matchedTlDoc?.tlStreakWeeks || h.teamLeaderStreak) || 1;
      tlMap[tlKey] = {
        id: tlKey,
        realTlId,
        name: h.teamLeaderName || matchedTlDoc?.name || 'Team Leader',
        branch: normBranch,
        processType: tlProcessType,
        photo: h.teamLeaderPhoto || matchedTlDoc?.profilePhoto || matchedHrForPhoto?.profilePhoto || '',
        streakWeeks: override?.streakWeeks !== undefined ? override.streakWeeks : baseStreak,
        showTlBadge: override?.showTlBadge !== undefined ? override.showTlBadge : baseShowBadge,
        hrCount: 0,
        totalSourced: 0,
        totalClosed: 0,
        isMyTl: Boolean(currentUser && (
          String(h.teamLeaderId || '') === String(currentUser?.teamLeaderId || '') ||
          String(h.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase()
        ))
      };
    }
    if (currentUser && String(h.referralCode || '').toLowerCase() === String(currentUser?.referralCode || '').toLowerCase()) {
      tlMap[tlKey].isMyTl = true;
    }
    tlMap[tlKey].hrCount += 1;
    tlMap[tlKey].totalSourced += Number(h.totalSourced || 0);
    tlMap[tlKey].totalClosed += Number(h.totalClosed || 0);
  });

  const tlLeaderboardStats = Object.values(tlMap)
    .filter(tl => {
      if (!processFilter || processFilter === 'all') return true;
      return (tl.processType || 'regular') === processFilter;
    })
    .sort((a, b) => b.totalSourced - a.totalSourced || b.hrCount - a.hrCount);

  return (
    <>
      <div style={{ background: '#fff', borderRadius: '12px', padding: '1.25rem', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            👑 Team Leaders
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{
              fontSize: '0.72rem',
              background: '#fef3c7',
              color: '#92400e',
              border: '1px solid #fcd34d',
              padding: '2px 8px',
              borderRadius: '20px',
              fontWeight: 800,
              whiteSpace: 'nowrap'
            }}>
              📅 {currentWeekInfo.shortLabel} (Mon–Sat)
            </span>
            <button
              type="button"
              onClick={() => setShowTlHistoryModal(true)}
              style={{
                fontSize: '0.72rem',
                background: '#1e3a8a',
                color: '#ffffff',
                border: 'none',
                padding: '4px 10px',
                borderRadius: '20px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                boxShadow: '0 2px 6px rgba(30, 58, 138, 0.25)'
              }}
            >
              🕒 TL History →
            </button>
          </div>
        </div>
        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0', marginBottom: '1rem' }}>
          Active Team Leaders by Branch • {activeRangeSubtext}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
          {tlLeaderboardStats.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
              No Team Leaders assigned for this week yet.
            </div>
          ) : (
            tlLeaderboardStats.map((tl, idx) => {
              const tlGradient = idx === 0
                ? 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)'
                : idx === 1
                ? 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)'
                : idx === 2
                ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)';
              const tlShadow = idx === 0
                ? '0 6px 18px rgba(37, 99, 235, 0.3)'
                : idx === 1
                ? '0 6px 18px rgba(124, 58, 237, 0.3)'
                : '0 4px 12px rgba(15, 23, 42, 0.25)';

              return (
                <div
                  key={tl.id || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    background: tlGradient,
                    border: tl.isMyTl ? '2px solid #facc15' : '1px solid rgba(255, 255, 255, 0.22)',
                    borderRadius: '14px',
                    boxShadow: tlShadow,
                    color: '#ffffff',
                    gap: '10px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      background: '#ffffff',
                      color: idx === 0 ? '#1e40af' : '#5b21b6',
                      border: '2px solid #facc15',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '900',
                      fontSize: '1.1rem',
                      overflow: 'hidden',
                      flexShrink: 0,
                      boxShadow: '0 3px 8px rgba(0,0,0,0.22)'
                    }}>
                      {tl.photo ? (
                        <img src={tl.photo} alt={tl.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        (tl.name || 'TL').charAt(0).toUpperCase()
                      )}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '800', color: '#ffffff', fontSize: '1rem', textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>
                          {tl.name}
                        </span>
                        {tl.showTlBadge !== false && (
                          <>
                            <span style={{ fontSize: '0.68rem', background: '#facc15', color: '#0f172a', padding: '2px 8px', borderRadius: '10px', fontWeight: 900, boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}>
                              👑 TL
                            </span>
                            <span style={{
                              fontSize: '0.68rem',
                              background: (tl.streakWeeks || 1) >= 2 ? 'linear-gradient(135deg, #f97316, #ea580c)' : 'rgba(255,255,255,0.2)',
                              color: '#ffffff',
                              padding: '2px 8px',
                              borderRadius: '10px',
                              fontWeight: 900,
                              border: (tl.streakWeeks || 1) >= 2 ? '1px solid #fed7aa' : '1px solid rgba(255,255,255,0.35)'
                            }}>
                              {(tl.streakWeeks || 1) >= 2 ? `🔥 ${tl.streakWeeks} Weeks Continuous TL` : '⭐ Week 1'}
                            </span>
                          </>
                        )}
                        {tl.isMyTl && (
                          <span style={{ fontSize: '0.68rem', background: '#10b981', color: '#ffffff', padding: '2px 8px', borderRadius: '10px', fontWeight: 900 }}>
                            ★ Your TL
                          </span>
                        )}
                      </div>
                      {canManageTl && tl.realTlId && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            disabled={busyTlId === tl.realTlId}
                            onClick={() => handleToggleBadge(tl.realTlId, !(tl.showTlBadge !== false))}
                            title="Admin: Enable or Hide TL Badge for this Team Leader"
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: '8px',
                              border: tl.showTlBadge !== false ? '1px solid #facc15' : '1px solid rgba(255,255,255,0.35)',
                              background: tl.showTlBadge !== false ? 'rgba(250, 204, 21, 0.25)' : 'rgba(15, 23, 42, 0.45)',
                              color: tl.showTlBadge !== false ? '#fef08a' : '#cbd5e1',
                              cursor: 'pointer'
                            }}
                          >
                            {tl.showTlBadge !== false ? '👑 TL Badge: ON' : 'TL Badge: OFF'}
                          </button>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '8px', padding: '2px 4px', border: '1px solid rgba(255,255,255,0.22)' }}>
                            <button
                              type="button"
                              disabled={busyTlId === tl.realTlId || (tl.streakWeeks || 1) <= 1}
                              onClick={() => handleUpdateStreak(tl.realTlId, 'decrement', tl.streakWeeks)}
                              title="Reduce Continuous TL Weeks (-1)"
                              style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '6px',
                                border: 'none',
                                background: (tl.streakWeeks || 1) <= 1 ? 'rgba(255,255,255,0.1)' : '#ef4444',
                                color: '#ffffff',
                                fontWeight: 900,
                                fontSize: '0.78rem',
                                cursor: (tl.streakWeeks || 1) <= 1 ? 'not-allowed' : 'pointer',
                                lineHeight: 1
                              }}
                            >
                              −
                            </button>
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#ffffff', padding: '0 4px' }}>
                              Wk {tl.streakWeeks || 1}
                            </span>
                            <button
                              type="button"
                              disabled={busyTlId === tl.realTlId}
                              onClick={() => handleUpdateStreak(tl.realTlId, 'increment', tl.streakWeeks)}
                              title="Increase Continuous TL Weeks (+1)"
                              style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '6px',
                                border: 'none',
                                background: '#10b981',
                                color: '#ffffff',
                                fontWeight: 900,
                                fontSize: '0.78rem',
                                cursor: 'pointer',
                                lineHeight: 1
                              }}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '8px',
                          background: 'rgba(255, 255, 255, 0.22)',
                          color: '#ffffff',
                          border: '1px solid rgba(255, 255, 255, 0.35)'
                        }}>
                          📍 {tl.branch}
                        </span>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '8px',
                          background: tl.processType === 'training' ? 'rgba(250, 204, 21, 0.28)' : 'rgba(255, 255, 255, 0.18)',
                          color: tl.processType === 'training' ? '#fef08a' : '#e0f2fe',
                          border: tl.processType === 'training' ? '1px solid rgba(250, 204, 21, 0.55)' : '1px solid rgba(255, 255, 255, 0.3)'
                        }}>
                          {tl.processType === 'training' ? '🎓 Training' : '💼 Regular'}
                        </span>
                        <span style={{ fontSize: '0.73rem', color: 'rgba(255, 255, 255, 0.95)', fontWeight: 700 }}>
                          👥 {tl.hrCount} HRs • 🏆 {tl.totalClosed} Closed
                        </span>
                      </div>
                    </div>
                  </div>
                  <div style={{
                    textAlign: 'center',
                    background: 'rgba(255, 255, 255, 0.22)',
                    backdropFilter: 'blur(6px)',
                    border: '1px solid rgba(255, 255, 255, 0.35)',
                    padding: '6px 10px',
                    borderRadius: '12px',
                    minWidth: '52px',
                    flexShrink: 0
                  }}>
                    <div style={{ fontWeight: 900, fontSize: '1.2rem', color: '#ffffff', lineHeight: 1 }}>
                      {tl.totalSourced}
                    </div>
                    <div style={{ fontSize: '0.62rem', fontWeight: 800, color: 'rgba(255, 255, 255, 0.95)', textTransform: 'uppercase', marginTop: '2px' }}>
                      APPLIED
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Weekly TL History Modal */}
      {showTlHistoryModal && (() => {
        const lastWeekDate = new Date();
        lastWeekDate.setDate(lastWeekDate.getDate() - 7);
        const lastWeekInfo = getMonToSatWeekRange(lastWeekDate);

        const fallbackLastWeek = [
          {
            id: 'tlh_lastweek_blr_dhanush',
            teamLeaderName: 'Dhanush',
            branch: 'Bengaluru',
            photo: 'https://res.cloudinary.com/giteeaam/image/upload/v1794899566/offer_letters/xqc64ozix6oj7gcfhxhl.jpg',
            weekRange: lastWeekInfo.label
          },
          {
            id: 'tlh_lastweek_kg_priya',
            teamLeaderName: 'Priyadharshini',
            branch: 'Krishnagiri',
            photo: 'https://res.cloudinary.com/giteeaam/image/upload/v1791957544/ykmcj9ctroy3lou4qb2n.jpg',
            weekRange: lastWeekInfo.label
          }
        ];

        const rawHistory = globalTlHistory.length > 0 ? globalTlHistory : fallbackLastWeek;
        const filteredHist = rawHistory.filter(item => {
          if (tlHistoryBranchFilter === 'all') return true;
          return String(item.branch || '').toLowerCase().includes(tlHistoryBranchFilter.toLowerCase());
        });
        const lastWeekItems = filteredHist.filter(item => item.weekRange === lastWeekInfo.label);
        const olderItems = filteredHist.filter(item => item.weekRange !== lastWeekInfo.label);
        const currentWeekItems = tlLeaderboardStats
          .filter(t => tlHistoryBranchFilter === 'all' || String(t.branch || '').toLowerCase().includes(tlHistoryBranchFilter.toLowerCase()))
          .map(t => ({ teamLeaderName: t.name, branch: t.branch, photo: t.photo, weekRange: currentWeekInfo.label }));

        const renderHistRow = (item, idx, isCurrent = false) => {
          const isBlr = /bengaluru|bangalore/i.test(item.branch || '');
          return (
            <div key={item.id || idx} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              background: isCurrent
                ? 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)'
                : isBlr
                ? 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)'
                : 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              borderRadius: '12px',
              color: '#ffffff',
              gap: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.12)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: '#ffffff',
                  border: '2px solid #facc15',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  color: '#1e3a8a',
                  flexShrink: 0
                }}>
                  {item.photo ? (
                    <img src={item.photo} alt={item.teamLeaderName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    (item.teamLeaderName || 'TL').charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>👑 {item.teamLeaderName}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.22)', padding: '1px 7px', borderRadius: '8px', fontWeight: 700 }}>
                      📍 {item.branch || 'Branch'}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#fef08a', fontWeight: 700 }}>
                      📅 {item.weekRange} (Mon–Sat)
                    </span>
                  </div>
                </div>
              </div>
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                background: isCurrent ? '#facc15' : 'rgba(255,255,255,0.2)',
                color: isCurrent ? '#0f172a' : '#ffffff',
                padding: '3px 9px',
                borderRadius: '20px',
                whiteSpace: 'nowrap'
              }}>
                {isCurrent ? 'ACTIVE NOW' : 'COMPLETED'}
              </span>
            </div>
          );
        };

        return (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }} onClick={() => setShowTlHistoryModal(false)}>
            <div style={{
              background: '#ffffff',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '580px',
              maxHeight: '85vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              padding: '20px 24px'
            }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#0f172a' }}>
                    🕒 Team Leaders History (Mon – Sat)
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    Last week &amp; past weekly Team Leaders across Bengaluru &amp; Krishnagiri
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTlHistoryModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: '10px', width: '34px', height: '34px', cursor: 'pointer', fontWeight: 800, color: '#475569' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: '🌐 All Branches' },
                  { id: 'Bengaluru', label: '📍 Bengaluru' },
                  { id: 'Krishnagiri', label: '📍 Krishnagiri' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTlHistoryBranchFilter(tab.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      border: tlHistoryBranchFilter === tab.id ? 'none' : '1px solid #cbd5e1',
                      background: tlHistoryBranchFilter === tab.id ? '#1e3a8a' : '#f8fafc',
                      color: tlHistoryBranchFilter === tab.id ? '#ffffff' : '#334155',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {currentWeekItems.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                    ⚡ This Week ({currentWeekInfo.label})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {currentWeekItems.map((it, i) => renderHistRow(it, i, true))}
                  </div>
                </div>
              )}

              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#7c3aed', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                  🔥 Last Week Team Leaders ({lastWeekInfo.label})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {lastWeekItems.length > 0 ? (
                    lastWeekItems.map((it, i) => renderHistRow(it, i, false))
                  ) : (
                    <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', color: '#64748b', fontSize: '0.82rem', textAlign: 'center' }}>
                      No records for Last Week in this branch.
                    </div>
                  )}
                </div>
              </div>

              {olderItems.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                    📜 Earlier Weeks History
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {olderItems.map((it, i) => renderHistRow(it, i, false))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </>
  );
}
