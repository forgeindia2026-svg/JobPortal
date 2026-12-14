import React, { useEffect, useMemo, useState } from 'react';
import { Edit3, History, Save, Trophy, X } from 'lucide-react';

export function getLastWeekMonToSatRange(nowInput = new Date()) {
  const d = new Date(nowInput);
  const day = d.getDay();
  const diffToCurrMon = day === 0 ? -6 : 1 - day;
  const lastMon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToCurrMon - 7, 0, 0, 0, 0);
  const lastSat = new Date(lastMon.getFullYear(), lastMon.getMonth(), lastMon.getDate() + 5, 23, 59, 59, 999);
  const fmt = (dt) => dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  const shortLabel = `${fmt(lastMon)} - ${fmt(lastSat)}`;
  const weekKey = `${lastMon.getFullYear()}-${String(lastMon.getMonth() + 1).padStart(2, '0')}-${String(lastMon.getDate()).padStart(2, '0')}`;
  return {
    weekKey,
    start: lastMon,
    end: lastSat,
    shortLabel,
    label: `${shortLabel} ${lastSat.getFullYear()}`,
  };
}

function normalizeBranch(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/bangalore|bengaluru/i.test(s)) return 'Bengaluru';
  if (/krishnagiri/i.test(s)) return 'Krishnagiri';
  if (/tirupattur|thirupattur/i.test(s)) return 'Tirupattur';
  if (/wfh|work\s*from\s*home/i.test(s)) return 'Work From Home';
  return s;
}

export default function LastWeekTopPerformersCard({
  API_URL,
  hrs = [],
  branchManagers = [],
  currentUser = null,
  isAdmin = false,
  processFilter = 'all',
  onSelectHr = null,
}) {
  const defaultWeek = useMemo(() => getLastWeekMonToSatRange(new Date()), []);
  const [data, setData] = useState({
    weekKey: defaultWeek.weekKey,
    weekLabel: defaultWeek.shortLabel,
    fullWeekLabel: defaultWeek.label,
    winners: [],
    history: [],
  });
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editWeekLabel, setEditWeekLabel] = useState(defaultWeek.shortLabel);
  const [branchSelections, setBranchSelections] = useState({}); // { [branchName]: { hrId, badgeTitle } }

  const loadTopPerformers = async () => {
    if (!API_URL) return;
    try {
      const res = await fetch(`${API_URL}/api/users/top-performers`);
      if (res.ok) {
        const json = await res.json();
        setData({
          weekKey: json.weekKey || defaultWeek.weekKey,
          weekLabel: json.weekLabel || defaultWeek.shortLabel,
          fullWeekLabel: json.fullWeekLabel || defaultWeek.label,
          winners: Array.isArray(json.winners) ? json.winners : [],
          history: Array.isArray(json.history) ? json.history : [],
        });
      }
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    loadTopPerformers();
  }, [API_URL]);

  const cleanHrs = useMemo(
    () =>
      (hrs || []).filter(
        (h) => h && h.name !== '__FOLLOW_UP_HR_MARKER__' && !String(h.email || '').startsWith('fu_')
      ),
    [hrs]
  );

  const allBranches = useMemo(() => {
    const set = new Set(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
    (branchManagers || []).forEach((bm) => {
      const b = normalizeBranch(bm?.branch || bm?.location);
      if (b) set.add(b);
    });
    cleanHrs.forEach((h) => {
      const b = normalizeBranch(h?.branch || (h?.role === 'wfh_hr' ? 'Work From Home' : ''));
      if (b) set.add(b);
    });
    (data.winners || []).forEach((w) => {
      const b = normalizeBranch(w?.branch);
      if (b) set.add(b);
    });
    return Array.from(set);
  }, [branchManagers, cleanHrs, data.winners]);

  const openPickerModal = () => {
    const map = {};
    allBranches.forEach((b) => {
      const existingList = (data.winners || []).filter(
        (w) => normalizeBranch(w.branch).toLowerCase() === b.toLowerCase()
      );
      map[b] = {
        hrIds: existingList.map((w) => String(w.hrId || '')).filter(Boolean),
        badgeTitle: existingList[0]?.badgeTitle || '🌟 Top Performer',
      };
    });
    setBranchSelections(map);
    setEditWeekLabel(defaultWeek.shortLabel);
    setShowPickerModal(true);
  };

  const handleToggleBranchHr = (branchName, hrId) => {
    const idStr = String(hrId);
    setBranchSelections((prev) => {
      const current = prev[branchName] || { hrIds: [], badgeTitle: '🌟 Top Performer' };
      const list = Array.isArray(current.hrIds) ? current.hrIds : [];
      const exists = list.includes(idStr);
      return {
        ...prev,
        [branchName]: {
          ...current,
          hrIds: exists ? list.filter((id) => id !== idStr) : [...list, idStr],
        },
      };
    });
  };

  const handleSaveSelections = async (e) => {
    e && e.preventDefault && e.preventDefault();
    try {
      setSaving(true);
      const winners = [];
      allBranches.forEach((branchName) => {
        const sel = branchSelections[branchName];
        const hrIds = Array.isArray(sel?.hrIds) ? sel.hrIds : [];
        hrIds.forEach((hrId) => {
          const hrDoc = cleanHrs.find((h) => String(h.id) === String(hrId));
          if (!hrDoc) return;
          winners.push({
            branch: branchName,
            hrId: hrDoc.id,
            name: hrDoc.name || 'HR Executive',
            referralCode: hrDoc.referralCode || '',
            profilePhoto: hrDoc.profilePhoto || '',
            processType: hrDoc.processType || 'regular',
            badgeTitle: sel.badgeTitle || '🌟 Top Performer',
          });
        });
      });

      const res = await fetch(`${API_URL}/api/users/top-performers`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekKey: defaultWeek.weekKey,
          weekLabel: editWeekLabel.trim() || defaultWeek.shortLabel,
          fullWeekLabel: defaultWeek.label,
          winners,
        }),
      });
      if (!res.ok) throw new Error('Failed to save');
      setShowPickerModal(false);
      await loadTopPerformers();
    } catch (err) {
      alert(err?.message || 'Failed to save Last Week Top Performers.');
    } finally {
      setSaving(false);
    }
  };

  const visibleWinners = useMemo(() => {
    return (data.winners || []).filter((w) => {
      if (!processFilter || processFilter === 'all') return true;
      return (w.processType || 'regular') === processFilter;
    });
  }, [data.winners, processFilter]);

  return (
    <>
      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '1.25rem',
          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
          border: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            🌟 Last Week Top Performers
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.72rem',
                background: '#fef3c7',
                color: '#92400e',
                border: '1px solid #fcd34d',
                padding: '2px 8px',
                borderRadius: '20px',
                fontWeight: 800,
                whiteSpace: 'nowrap',
              }}
            >
              📅 {data.weekLabel} (Mon–Sat)
            </span>

            {isAdmin && (
              <button
                type="button"
                onClick={openPickerModal}
                style={{
                  fontSize: '0.72rem',
                  background: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Edit3 size={12} /> Choose Winners
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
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
              }}
            >
              🕒 History →
            </button>
          </div>
        </div>

        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0', marginBottom: '1rem' }}>
          Multiple Top Performers allowed per Branch • Selected by Admin
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
          {visibleWinners.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
              {isAdmin
                ? 'No winners chosen yet. Click "Choose Winners" to select Top Performers from each branch!'
                : 'Last week top performers not announced yet.'}
            </div>
          ) : (
            visibleWinners.map((winner, idx) => {
              const cardGradient = idx === 0
                ? 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)'
                : idx === 1
                  ? 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)'
                  : idx === 2
                    ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                    : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)';
              const cardShadow = idx === 0
                ? '0 6px 18px rgba(37, 99, 235, 0.3)'
                : idx === 1
                  ? '0 6px 18px rgba(124, 58, 237, 0.3)'
                  : '0 4px 12px rgba(15, 23, 42, 0.25)';

              const isMe = Boolean(
                currentUser &&
                  ((winner.hrId && String(winner.hrId) === String(currentUser.id)) ||
                    (winner.referralCode &&
                      String(winner.referralCode).toLowerCase() === String(currentUser.referralCode || '').toLowerCase()))
              );

              return (
                <div
                  key={`${winner.branch}_${winner.hrId || idx}`}
                  onClick={() => onSelectHr && winner.hrId && onSelectHr({ id: winner.hrId, name: winner.name, referralCode: winner.referralCode })}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    background: cardGradient,
                    border: isMe ? '2px solid #facc15' : '1px solid rgba(255, 255, 255, 0.22)',
                    borderRadius: '14px',
                    boxShadow: cardShadow,
                    color: '#ffffff',
                    gap: '10px',
                    cursor: onSelectHr && winner.hrId ? 'pointer' : 'default',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                    <div
                      style={{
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
                        boxShadow: '0 3px 8px rgba(0,0,0,0.22)',
                      }}
                    >
                      {winner.profilePhoto ? (
                        <img src={winner.profilePhoto} alt={winner.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        String(winner.name || 'T').charAt(0).toUpperCase()
                      )}
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '800', color: '#ffffff', fontSize: '1.02rem', textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>
                          {winner.name}
                        </span>
                        <span style={{ fontSize: '0.68rem', background: '#facc15', color: '#0f172a', padding: '2px 8px', borderRadius: '10px', fontWeight: 900 }}>
                          {winner.badgeTitle || '🌟 Top Performer'}
                        </span>
                        {isMe && (
                          <span style={{ fontSize: '0.68rem', background: '#10b981', color: '#ffffff', padding: '2px 8px', borderRadius: '10px', fontWeight: 900 }}>
                            ★ You
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '8px',
                            background: 'rgba(255, 255, 255, 0.22)',
                            color: '#ffffff',
                            border: '1px solid rgba(255, 255, 255, 0.35)',
                          }}
                        >
                          📍 {winner.branch}
                        </span>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: '8px',
                            background: winner.processType === 'training' ? 'rgba(250, 204, 21, 0.28)' : 'rgba(255, 255, 255, 0.18)',
                            color: winner.processType === 'training' ? '#fef08a' : '#e0f2fe',
                            border: '1px solid rgba(255, 255, 255, 0.3)',
                          }}
                        >
                          {winner.processType === 'training' ? '🎓 Training' : '💼 Regular'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      textAlign: 'center',
                      background: 'rgba(255, 255, 255, 0.22)',
                      backdropFilter: 'blur(6px)',
                      border: '1px solid rgba(255, 255, 255, 0.35)',
                      padding: '8px 11px',
                      borderRadius: '12px',
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ fontSize: '1.15rem', lineHeight: 1 }}>🏆</div>
                    <div style={{ fontSize: '0.6rem', fontWeight: 900, color: '#fef08a', letterSpacing: '0.5px', marginTop: '2px' }}>
                      TOP
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Admin Picker Modal (1 Person per Branch) */}
      {showPickerModal && isAdmin && (
        <div
          onClick={() => setShowPickerModal(false)}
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
              maxWidth: '580px',
              maxHeight: '88vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 50px rgba(15, 23, 42, 0.35)',
            }}
          >
            <div style={{ padding: '14px 18px', background: '#0f172a', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: '1.02rem' }}>🌟 Choose Last Week Top Performers</div>
                <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '2px' }}>
                  Select one or multiple Top Performers from each branch (only name &amp; branch will be shown).
                </div>
              </div>
              <button type="button" onClick={() => setShowPickerModal(false)} style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveSelections} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div style={{ padding: '16px', overflowY: 'auto', flex: '1 1 auto', minHeight: 0, display: 'block' }}>
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>
                    Last Week Date Label (Mon–Sat)
                  </label>
                  <input
                    type="text"
                    value={editWeekLabel}
                    onChange={(e) => setEditWeekLabel(e.target.value)}
                    placeholder="e.g. 30 Nov - 05 Dec"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontWeight: 700, fontSize: '0.86rem' }}
                  />
                </div>

                {allBranches.map((branchName) => {
                  const branchHrs = cleanHrs.filter(
                    (h) =>
                      normalizeBranch(h.branch || (h.role === 'wfh_hr' ? 'Work From Home' : '')).toLowerCase() ===
                      branchName.toLowerCase()
                  );
                  const optionsList = branchHrs.length > 0 ? branchHrs : cleanHrs;
                  const sel = branchSelections[branchName] || { hrIds: [], badgeTitle: '🌟 Top Performer' };
                  const selectedIds = Array.isArray(sel.hrIds) ? sel.hrIds : [];

                  return (
                    <div
                      key={branchName}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        borderRadius: '12px',
                        padding: '12px 14px',
                        marginBottom: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        <div style={{ fontWeight: 900, fontSize: '0.9rem', color: '#0f172a' }}>
                          📍 {branchName} Branch Winners{' '}
                          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#059669' }}>
                            ({selectedIds.length} selected)
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <input
                            type="text"
                            value={sel.badgeTitle}
                            onChange={(e) =>
                              setBranchSelections((prev) => ({
                                ...prev,
                                [branchName]: { ...sel, badgeTitle: e.target.value },
                              }))
                            }
                            placeholder="🌟 Top Performer"
                            style={{ width: '165px', padding: '5px 8px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 700, background: '#ffffff' }}
                          />
                          {selectedIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setBranchSelections((prev) => ({
                                  ...prev,
                                  [branchName]: { ...sel, hrIds: [] },
                                }))
                              }
                              style={{ padding: '5px 8px', borderRadius: '7px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer' }}
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {optionsList.map((h) => {
                          const active = selectedIds.includes(String(h.id));
                          return (
                            <button
                              key={h.id}
                              type="button"
                              onClick={() => handleToggleBranchHr(branchName, h.id)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '999px',
                                border: active ? '1.5px solid #059669' : '1px solid #cbd5e1',
                                background: active ? '#dcfce7' : '#ffffff',
                                color: active ? '#065f46' : '#334155',
                                fontWeight: active ? 800 : 600,
                                fontSize: '0.78rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <span>{active ? '✅' : '➕'}</span>
                              <span>{h.name}</span>
                              {h.referralCode && <span style={{ opacity: 0.7, fontSize: '0.7rem' }}>({h.referralCode})</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ padding: '12px 18px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '10px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setShowPickerModal(false)}
                  style={{ padding: '8px 16px', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: '8px 18px', borderRadius: '9px', border: 'none', background: '#059669', color: '#fff', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Save size={14} /> {saving ? 'Saving...' : 'Save Top Performers'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Past Weeks Top Performers History Modal */}
      {showHistoryModal && (
        <div
          onClick={() => setShowHistoryModal(false)}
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
              maxWidth: '540px',
              maxHeight: '85vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ padding: '14px 18px', background: '#0f172a', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ fontWeight: 900, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <History size={18} color="#fde047" /> Weekly Top Performers History
              </div>
              <button type="button" onClick={() => setShowHistoryModal(false)} style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '16px', overflowY: 'auto', flex: '1 1 auto', minHeight: 0, display: 'block' }}>
              {(data.history || []).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b', fontSize: '0.86rem' }}>
                  No saved weekly top performer history yet.
                </div>
              ) : (
                (data.history || []).map((wk, wIdx) => (
                  <div key={wk.weekKey || wIdx} style={{ border: '1px solid #cbd5e1', borderRadius: '12px', marginBottom: '12px' }}>
                    <div style={{ padding: '9px 12px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '0.84rem', color: '#0f172a' }}>
                      📅 {wk.weekLabel || wk.weekKey} (Mon–Sat)
                    </div>
                    <div style={{ padding: '8px 12px' }}>
                      {(wk.winners || []).map((w, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: idx === wk.winners.length - 1 ? 'none' : '1px solid #f1f5f9' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>
                            🌟 {w.name}
                          </div>
                          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#1d4ed8', background: '#eff6ff', padding: '2px 8px', borderRadius: '999px' }}>
                            📍 {w.branch}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
