import React from 'react';

export const isCandidateSelectedOnly = (status) => {
  if (!status) return false;
  const s = String(status).toLowerCase().trim();
  if (s.includes('l1') || s.includes('l2') || s.includes('drop') || s.includes('reject') || s.includes('cancel')) return false;
  return ['selected', 'final selected', 'loan process finished'].includes(s) || s.includes('select');
};

export const isCandidateClosed = (status) => {
  if (!status) return false;
  const s = String(status).toLowerCase().trim();
  if (isCandidateSelectedOnly(s) || s.includes('l1') || s.includes('l2') || s.includes('drop') || s.includes('reject') || s.includes('cancel')) return false;
  return (
    s === 'joined in manipal training' ||
    s === 'joined in cracket training' ||
    s === 'joined in cracked training'
  );
};

export const isCandidateSelected = (status) => {
  const s = String(status || '').toLowerCase().trim();
  return isCandidateSelectedOnly(s) || isCandidateClosed(s) || s === 'loan process finished';
};

export const formatSelectedDate = (app) => {
  if (!app) return '';
  const isClosed = isCandidateClosed(app.status);
  const raw = isClosed
    ? (app.closedAt || app.selectedAt || app.statusUpdatedAt || app.updatedAt || app.appliedAt || app.createdAt)
    : (app.selectedAt || app.statusUpdatedAt || app.updatedAt || app.appliedAt || app.createdAt);
  if (!raw) return '';
  try {
    const d = new Date(raw);
    if (isNaN(d.getTime())) return '';
    const day = String(d.getDate()).padStart(2, '0');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${day}-${monthNames[d.getMonth()]}-${d.getFullYear()}`;
  } catch {
    return '';
  }
};

const getClosedStatusPill = (status) => {
  const s = String(status || '').toLowerCase().trim();
  if (!s) return null;
  if (s.includes('cracket') || s.includes('cracked')) {
    return { label: `⚡ ${status}`, bg: '#f5f3ff', color: '#6d28d9', border: '#c4b5fd' };
  }
  if (s.includes('manipal')) {
    return { label: `🎓 ${status}`, bg: '#ecfdf5', color: '#047857', border: '#6ee7b7' };
  }
  if (s.includes('loan process finished') || s.includes('process finished')) {
    return { label: `✅ ${status}`, bg: '#dcfce7', color: '#15803d', border: '#86efac' };
  }
  if (s === 'closed') {
    return { label: `🔒 ${status}`, bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' };
  }
  return { label: `✓ ${status}`, bg: '#eff6ff', color: '#1d4ed8', border: '#93c5fd' };
};

export default function FicClosedSeal({ app, isTable = false, style = {} }) {
  const dateStr = formatSelectedDate(app);
  const isClosed = isCandidateClosed(app?.status);
  const pill = getClosedStatusPill(app?.status);

  if (!isClosed) {
    const p = pill || { label: `✓ ${app?.status || 'Selected'}`, bg: '#eff6ff', color: '#1d4ed8', border: '#93c5fd' };
    return (
      <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: isTable ? 'center' : 'flex-end', gap: '4px', ...style }}>
        <span style={{
          background: p.bg,
          color: p.color,
          border: `1px solid ${p.border}`,
          borderRadius: '999px',
          padding: isTable ? '4px 10px' : '4px 11px',
          fontSize: isTable ? '0.76rem' : '0.75rem',
          fontWeight: 800,
          whiteSpace: 'nowrap',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px'
        }}>
          {p.label}
        </span>
        {dateStr && (
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', whiteSpace: 'nowrap' }}>
            📅 {dateStr}
          </span>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: isTable ? 'center' : 'flex-end', gap: '5px' }}>
      <div
        style={{
          transform: isTable ? 'rotate(-3deg)' : 'rotate(-6deg)',
          background: '#ffffff',
          border: '2px solid #b91c1c',
          borderRadius: '7px',
          padding: '2px',
          boxShadow: '0 2px 6px rgba(185, 28, 28, 0.25)',
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          userSelect: 'none',
          cursor: 'default',
          ...style
        }}
        title={`FIC Closed • ${app?.status || ''} • Stamped ${dateStr || ''}`}
      >
        <div style={{
          border: '1px dashed #dc2626',
          borderRadius: '5px',
          padding: isTable ? '2px 6px' : '3px 8px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#fff8f8'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            color: '#b91c1c',
            fontWeight: 900,
            fontSize: isTable ? '0.72rem' : '0.8rem',
            letterSpacing: '0.6px',
            lineHeight: 1.1
          }}>
            <span style={{ fontSize: '0.65rem' }}>★</span>
            <span>FIC CLOSED</span>
            <span style={{ fontSize: '0.65rem' }}>★</span>
          </div>
          <div style={{
            height: '1px',
            width: '100%',
            background: 'rgba(220, 38, 38, 0.35)',
            margin: '2px 0'
          }} />
          <div style={{
            color: '#7f1d1d',
            fontWeight: 800,
            fontSize: isTable ? '0.66rem' : '0.72rem',
            letterSpacing: '0.3px',
            lineHeight: 1
          }}>
            {dateStr || 'VERIFIED'}
          </div>
        </div>
      </div>
      {pill && (
        <span style={{
          background: pill.bg,
          color: pill.color,
          border: `1px solid ${pill.border}`,
          borderRadius: '999px',
          padding: '2px 8px',
          fontSize: isTable ? '0.72rem' : '0.7rem',
          fontWeight: 800,
          whiteSpace: 'nowrap',
          lineHeight: 1.25
        }}>
          {pill.label}
        </span>
      )}
    </div>
  );
}
