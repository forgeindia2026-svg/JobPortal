import React from 'react';

export const isCandidateSelected = (status) => {
  if (!status) return false;
  const s = String(status).toLowerCase().trim();
  if (s.includes('l1') || s.includes('l2') || s.includes('drop') || s.includes('reject') || s.includes('cancel')) return false;
  return (
    s.includes('select') ||
    s.includes('closed') ||
    s.includes('joined') ||
    s.includes('hired') ||
    s.includes('convert') ||
    s.includes('loan process finished') ||
    s.includes('process finished')
  );
};

export const formatSelectedDate = (app) => {
  if (!app) return '';
  const raw = app.selectedAt || app.closedAt || app.statusUpdatedAt || app.updatedAt || app.appliedAt || app.createdAt;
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

export default function FicClosedSeal({ app, isTable = false, style = {} }) {
  const dateStr = formatSelectedDate(app);

  return (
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
      title={`FIC Closed • Stamped ${dateStr || ''}`}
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
  );
}
