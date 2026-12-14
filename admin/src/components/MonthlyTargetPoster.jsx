import React from 'react';
import { Award, Calendar, Gift, Megaphone, Save, Target, Users } from 'lucide-react';

function resolveLogoUrl(logo, API_URL) {
  if (!logo) return '/logo.png';
  if (logo.startsWith('http') || logo.startsWith('data:')) return logo;
  if (logo.startsWith('/logos/') || logo === '/logo.png') return logo;
  return `${API_URL}${logo.startsWith('/') ? '' : '/'}${logo}`;
}

export default function MonthlyTargetPoster({
  API_URL,
  rows = [],
  meta = {},
  editable = false,
  disableLabelEdit = false,
  targetHrLabel = '',
  jobDrafts = {},
  onChangeJobDraft,
  onSaveAll,
  saving = false,
  showProgressCol = true,
  isHrPersonal = false,
}) {
  const titleText = meta.title || 'THIS MONTH TARGET';
  const subtitleText = meta.subtitle || "Let's Hit Our Goal Together!";
  const deadlineText = meta.posterDeadline || '31 DEC';
  const rewardTitle = meta.posterRewardTitle || 'Goa Trip!';
  const rewardSub = meta.posterRewardSubtitle || 'for Our Winning Team';
  const footerText = meta.posterFooterText || "Let's Rock This Month!";
  const minClosers = Number(meta.minTargetClosers || 24);

  const visibleRows = editable
    ? rows
    : rows.filter((r) => (isHrPersonal ? r.myShowInPoster !== false : r.showInPoster !== false));

  const totalTarget = visibleRows.reduce((sum, r) => {
    if (editable) {
      const draft = jobDrafts[r.jobId];
      const included = draft?.showInPoster !== undefined ? draft.showInPoster : (r.showInPoster !== false);
      if (!included) return sum;
      return sum + Number(draft?.targetCount ?? r.targetCount ?? 0);
    }
    const tVal = isHrPersonal ? (r.myTargetCount ?? r.targetCount ?? 0) : (r.targetCount ?? 0);
    return sum + Number(tVal || 0);
  }, 0);

  return (
    <div
      style={{
        borderRadius: '22px',
        overflow: 'hidden',
        border: '3px solid #1e3a8a',
        boxShadow: '0 20px 50px rgba(15, 23, 42, 0.22)',
        background: 'linear-gradient(180deg, #ffffff 0%, #e0f2fe 16%, #bae6fd 58%, #38bdf8 86%, #fbbf24 100%)',
        marginBottom: '1.5rem',
      }}
    >
      {/* Top Company Branding Header */}
      <div
        style={{
          background: '#ffffff',
          padding: '12px 20px',
          borderBottom: '2px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <img
            src="/logo.png"
            alt="Forge India Connect"
            style={{ width: '42px', height: '42px', borderRadius: '10px', objectFit: 'cover', border: '2px solid #f59e0b' }}
          />
          <div>
            <div style={{ fontWeight: 900, fontSize: '1.05rem', color: '#0f296b', letterSpacing: '0.4px' }}>
              FORGE INDIA <span style={{ color: '#f59e0b' }}>CONNECT PVT LTD</span>
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569', letterSpacing: '0.5px' }}>
              IT SOLUTIONS | BPO SERVICES | BANK RECRUITMENT
            </div>
          </div>
        </div>

        <div style={{ fontStyle: 'italic', fontWeight: 900, fontSize: '1rem', color: '#0f296b' }}>
          Dream Big... Achieve Bigger...!
        </div>
      </div>

      {/* Ribbon Banner */}
      <div style={{ padding: '18px 20px 10px', textAlign: 'center', position: 'relative' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: '#ffffff',
              border: '2px solid #ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 14px rgba(239, 68, 68, 0.25)',
            }}
          >
            <Megaphone size={24} color="#dc2626" />
          </div>

          <div
            style={{
              background: 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #991b1b 100%)',
              color: '#ffffff',
              padding: '8px 28px',
              borderRadius: '14px',
              border: '3px solid #fde047',
              boxShadow: '0 10px 24px rgba(185, 28, 28, 0.35)',
            }}
          >
            <div style={{ fontSize: '1.35rem', fontWeight: 900, letterSpacing: '1px', textShadow: '0 2px 4px rgba(0,0,0,0.35)' }}>
              {titleText}
            </div>
            <div
              style={{
                display: 'inline-block',
                marginTop: '4px',
                background: 'linear-gradient(135deg, #fde047 0%, #f59e0b 100%)',
                color: '#7f1d1d',
                padding: '2px 14px',
                borderRadius: '999px',
                fontSize: '0.82rem',
                fontWeight: 900,
              }}
            >
              {subtitleText}
            </div>
            {targetHrLabel && (
              <div
                style={{
                  marginTop: '6px',
                  background: '#0f172a',
                  color: '#fde047',
                  padding: '3px 12px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 900,
                  border: '1px solid #fde047',
                }}
              >
                👤 TARGET FOR: {targetHrLabel}
              </div>
            )}
          </div>

          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: '#ffffff',
              border: '2px solid #dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 14px rgba(220, 38, 38, 0.25)',
            }}
          >
            <Target size={26} color="#dc2626" />
          </div>
        </div>
      </div>

      {/* Main Poster Body: Table + Side Callouts */}
      <div
        style={{
          padding: '12px 20px 18px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '18px',
          alignItems: 'start',
        }}
      >
        {/* Centerpiece Table */}
        <div style={{ gridColumn: 'span 2', minWidth: 0 }}>
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '3px solid #0f296b',
              overflowX: 'auto',
              boxShadow: '0 12px 28px rgba(15, 23, 42, 0.16)',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: editable ? '640px' : '460px' }}>
              <thead>
                <tr
                  style={{
                    background: 'linear-gradient(180deg, #1e3a8a 0%, #0f296b 100%)',
                    color: '#ffffff',
                    fontSize: '0.92rem',
                    fontWeight: 900,
                  }}
                >
                  {editable && (
                    <th style={{ padding: '11px 10px', textAlign: 'center', width: '64px' }}>Show</th>
                  )}
                  <th style={{ padding: '11px 12px', textAlign: 'center', width: '64px' }}>S.No</th>
                  <th style={{ padding: '11px 14px', textAlign: 'left' }}>Bank / Role</th>
                  <th style={{ padding: '11px 14px', textAlign: 'center', width: editable ? '130px' : '110px' }}>Target</th>
                  {showProgressCol && (
                    <th style={{ padding: '11px 12px', textAlign: 'center', width: '130px' }}>
                      {isHrPersonal ? 'My Closed / App' : 'Closed / Applied'}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={editable ? 5 : (showProgressCol ? 4 : 3)} style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>
                      No jobs selected for this month&apos;s target poster yet.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row, index) => {
                    const draft = jobDrafts[row.jobId] || {};
                    const isIncluded = editable
                      ? (draft.showInPoster !== undefined ? draft.showInPoster : row.showInPoster !== false)
                      : true;
                    const labelVal = editable
                      ? (draft.displayLabel !== undefined ? draft.displayLabel : row.displayLabel)
                      : (row.displayLabel || `${row.bankName} (${row.jobTitle})`);
                    const targetVal = editable
                      ? (draft.targetCount ?? row.targetCount ?? 0)
                      : (isHrPersonal ? (row.myTargetCount ?? row.targetCount ?? 0) : (row.targetCount ?? 0));

                    const closedCount = isHrPersonal ? (row.myClosedCount || 0) : (row.teamClosedCount || 0);
                    const appliedCount = isHrPersonal ? (row.myAppliedCount || 0) : (row.teamAppliedCount || 0);
                    const isHold = String(row.status || '').toLowerCase().includes('hold');

                    return (
                      <tr
                        key={row.jobId}
                        style={{
                          borderBottom: '1px solid #cbd5e1',
                          background: !isIncluded ? '#f1f5f9' : index % 2 === 0 ? '#ffffff' : '#f8fafc',
                          opacity: !isIncluded ? 0.55 : 1,
                        }}
                      >
                        {editable && (
                          <td style={{ padding: '9px 10px', textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={isIncluded}
                              onChange={(e) => onChangeJobDraft && onChangeJobDraft(row.jobId, 'showInPoster', e.target.checked)}
                              style={{ width: '17px', height: '17px', cursor: 'pointer' }}
                            />
                          </td>
                        )}
                        <td style={{ padding: '9px 10px', textAlign: 'center' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              background: '#0f172a',
                              color: '#ffffff',
                              fontWeight: 900,
                              fontSize: '0.82rem',
                            }}
                          >
                            {index + 1}
                          </span>
                        </td>

                        <td style={{ padding: '9px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <img
                              src={resolveLogoUrl(row.companyLogo, API_URL)}
                              alt={row.bankName}
                              onError={(e) => { e.currentTarget.src = '/logo.png'; }}
                              style={{
                                width: '36px',
                                height: '26px',
                                objectFit: 'contain',
                                borderRadius: '6px',
                                border: '1px solid #e2e8f0',
                                background: '#ffffff',
                                padding: '2px',
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              {editable && !disableLabelEdit ? (
                                <input
                                  type="text"
                                  value={labelVal}
                                  onChange={(e) => onChangeJobDraft && onChangeJobDraft(row.jobId, 'displayLabel', e.target.value)}
                                  style={{
                                    width: '100%',
                                    padding: '5px 8px',
                                    borderRadius: '7px',
                                    border: '1px solid #cbd5e1',
                                    fontWeight: 700,
                                    fontSize: '0.86rem',
                                    color: '#0f172a',
                                    background: '#ffffff',
                                  }}
                                />
                              ) : (
                                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  <span>{labelVal}</span>
                                  {isHold && (
                                    <span style={{ fontSize: '0.66rem', background: '#fef3c7', color: '#92400e', padding: '1px 6px', borderRadius: '6px', fontWeight: 800 }}>
                                      Hold On
                                    </span>
                                  )}
                                </div>
                              )}
                              {row.rewardText && (
                                <div style={{ fontSize: '0.72rem', color: '#c2410c', fontWeight: 700, marginTop: '2px' }}>
                                  🎁 {row.rewardText}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '9px 12px', textAlign: 'center' }}>
                          {editable ? (
                            <input
                              type="number"
                              min="0"
                              value={targetVal}
                              onChange={(e) => onChangeJobDraft && onChangeJobDraft(row.jobId, 'targetCount', e.target.value)}
                              style={{
                                width: '88px',
                                padding: '6px 8px',
                                borderRadius: '8px',
                                border: '2px solid #dc2626',
                                textAlign: 'center',
                                fontWeight: 900,
                                fontSize: '1.05rem',
                                color: '#dc2626',
                                background: '#fff',
                              }}
                            />
                          ) : (
                            <span style={{ fontWeight: 900, fontSize: '1.22rem', color: '#dc2626' }}>
                              {targetVal}
                            </span>
                          )}
                        </td>

                        {showProgressCol && (
                          <td style={{ padding: '9px 12px', textAlign: 'center' }}>
                            <span style={{ fontWeight: 900, fontSize: '0.86rem', color: '#059669' }}>
                              {closedCount}
                            </span>
                            <span style={{ color: '#94a3b8', margin: '0 4px' }}>/</span>
                            <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#2563eb' }}>
                              {appliedCount}
                            </span>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Total Target Gold Pill Banner */}
          <div
            style={{
              marginTop: '14px',
              background: 'linear-gradient(135deg, #fef08a 0%, #facc15 55%, #f59e0b 100%)',
              borderRadius: '999px',
              border: '3px solid #ffffff',
              padding: '10px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              boxShadow: '0 10px 22px rgba(245, 158, 11, 0.35)',
            }}
          >
            <Target size={26} color="#dc2626" />
            <span style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f296b' }}>
              Total Target :
            </span>
            <span style={{ fontSize: '1.75rem', fontWeight: 900, color: '#dc2626', lineHeight: 1 }}>
              {totalTarget}
            </span>
            <span style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f296b' }}>
              Candidates
            </span>

            {editable && onSaveAll && (
              <button
                type="button"
                disabled={saving}
                onClick={onSaveAll}
                style={{
                  marginLeft: '10px',
                  background: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '999px',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Save size={14} /> {saving ? 'Saving...' : 'Save Poster Targets'}
              </button>
            )}
          </div>
        </div>

        {/* Side Motivational Callouts (Matches Goa / Deadline Poster) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)',
              color: '#fde047',
              borderRadius: '18px',
              padding: '14px 16px',
              textAlign: 'center',
              border: '3px solid #ffffff',
              boxShadow: '0 10px 20px rgba(30, 58, 138, 0.25)',
            }}
          >
            <div style={{ fontSize: '1.35rem', fontWeight: 900, lineHeight: 1.15, fontStyle: 'italic' }}>
              Together We Can Do It!
            </div>
          </div>

          <div
            style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              color: '#ffffff',
              borderRadius: '18px',
              padding: '12px 14px',
              textAlign: 'center',
              border: '3px solid #fde047',
              boxShadow: '0 10px 20px rgba(5, 150, 105, 0.28)',
            }}
          >
            <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#d1fae5', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
              🔥 Monthly Qualifying Rule
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#fef08a', marginTop: '2px' }}>
              Minimum {minClosers} Closers
            </div>
          </div>

          <div
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              overflow: 'hidden',
              border: '3px solid #0f296b',
              textAlign: 'center',
              boxShadow: '0 10px 20px rgba(15, 23, 42, 0.16)',
            }}
          >
            <div style={{ background: '#dc2626', color: '#ffffff', padding: '7px 12px', fontWeight: 900, fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <Calendar size={14} /> Target Deadline
            </div>
            <div style={{ padding: '14px 12px', fontSize: '1.85rem', fontWeight: 900, color: '#0f296b', letterSpacing: '0.5px' }}>
              {deadlineText}
            </div>
          </div>

          <div
            style={{
              background: 'linear-gradient(135deg, #78350f 0%, #92400e 60%, #b45309 100%)',
              borderRadius: '18px',
              padding: '16px 14px',
              textAlign: 'center',
              color: '#ffffff',
              border: '3px solid #fde047',
              boxShadow: '0 10px 22px rgba(146, 64, 14, 0.32)',
            }}
          >
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#fef08a' }}>
              🏖️ {rewardTitle}
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fde68a', marginTop: '3px' }}>
              {rewardSub}
            </div>
            <div
              style={{
                marginTop: '10px',
                display: 'inline-block',
                background: '#dc2626',
                color: '#ffffff',
                padding: '4px 14px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: 900,
              }}
            >
              {footerText}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 3 Motivation Badges */}
      <div
        style={{
          padding: '4px 20px 18px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '10px',
        }}
      >
        <div style={{ background: 'linear-gradient(135deg, #fef08a 0%, #facc15 100%)', borderRadius: '14px', padding: '10px 14px', border: '2px solid #ffffff', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 900, color: '#0f296b', fontSize: '0.88rem' }}>
          <Award size={22} color="#b45309" />
          <span>Achieve Your Target</span>
        </div>
        <div style={{ background: 'linear-gradient(135deg, #fef08a 0%, #facc15 100%)', borderRadius: '14px', padding: '10px 14px', border: '2px solid #ffffff', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 900, color: '#0f296b', fontSize: '0.88rem' }}>
          <Users size={22} color="#0f296b" />
          <span>Grow Together</span>
        </div>
        <div style={{ background: 'linear-gradient(135deg, #fef08a 0%, #facc15 100%)', borderRadius: '14px', padding: '10px 14px', border: '2px solid #ffffff', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 900, color: '#0f296b', fontSize: '0.88rem' }}>
          <Gift size={22} color="#dc2626" />
          <span>Win Big Rewards</span>
        </div>
      </div>
    </div>
  );
}
