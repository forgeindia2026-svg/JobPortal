import React from 'react';

export function getOfferCountdownInfo(endDateStr) {
  const clean = String(endDateStr || '').trim();
  if (!clean) return { hasEndDate: false, isExpired: false, daysLeft: null, badgeText: '', formattedEnd: '' };
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return { hasEndDate: false, isExpired: false, daysLeft: null, badgeText: '', formattedEnd: '' };

  const istNow = new Date(Date.now() + 330 * 60 * 1000);
  const todayStr = `${istNow.getUTCFullYear()}-${String(istNow.getUTCMonth() + 1).padStart(2, '0')}-${String(istNow.getUTCDate()).padStart(2, '0')}`;
  const endMs = Date.parse(`${match[0]}T00:00:00+05:30`);
  const todayMs = Date.parse(`${todayStr}T00:00:00+05:30`);
  if (isNaN(endMs) || isNaN(todayMs)) {
    return { hasEndDate: false, isExpired: false, daysLeft: null, badgeText: '', formattedEnd: '' };
  }

  const daysLeft = Math.round((endMs - todayMs) / 86400000);
  const formattedEnd = new Date(endMs).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  });

  if (daysLeft < 0) {
    return { hasEndDate: true, isExpired: true, daysLeft, badgeText: 'Offer Ended', formattedEnd };
  }
  if (daysLeft === 0) {
    return {
      hasEndDate: true,
      isExpired: false,
      daysLeft: 0,
      badgeText: `⏳ Ends Today (${formattedEnd})`,
      formattedEnd
    };
  }
  if (daysLeft === 1) {
    return {
      hasEndDate: true,
      isExpired: false,
      daysLeft: 1,
      badgeText: `⏳ 1 Day Left • Ends ${formattedEnd}`,
      formattedEnd
    };
  }
  return {
    hasEndDate: true,
    isExpired: false,
    daysLeft,
    badgeText: `⏳ ${daysLeft} Days Left • Ends ${formattedEnd}`,
    formattedEnd
  };
}

export default function FicTrainingCostDisplay({ job, fallbackCost = '2,20,000', valueStyle = {} }) {
  const baseCost = job?.interviewCrackFee || job?.trainingFee || fallbackCost || '2,20,000';
  const countdown = getOfferCountdownInfo(job?.ficTrainingOfferEndDate);
  const hasOffer = Boolean(
    job?.ficTrainingOfferEnabled &&
    String(job?.ficTrainingOfferFee || '').trim() &&
    !countdown.isExpired
  );

  if (!hasOffer) {
    return <span style={valueStyle}>{baseCost}</span>;
  }

  const offerLabel = String(job?.ficTrainingOfferLabel || '').trim() || 'Special Offer';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '2px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
        <span
          style={{
            display: 'inline-block',
            background: 'linear-gradient(135deg, #ea580c, #c2410c)',
            color: '#ffffff',
            padding: '2px 7px',
            borderRadius: '999px',
            fontSize: '0.66rem',
            fontWeight: 800,
            letterSpacing: '0.02em'
          }}
        >
          🎁 {offerLabel}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.84rem', color: '#64748b', textDecoration: 'line-through', fontWeight: 700 }}>
          {baseCost}
        </span>
        <span style={{ ...valueStyle, color: '#15803d', marginTop: 0 }}>
          {job.ficTrainingOfferFee}
        </span>
      </div>
      {countdown.hasEndDate && (
        <div>
          <span
            style={{
              display: 'inline-block',
              background: countdown.daysLeft <= 1 ? '#fef2f2' : '#fffbeb',
              color: countdown.daysLeft <= 1 ? '#dc2626' : '#b45309',
              border: `1px solid ${countdown.daysLeft <= 1 ? '#fecaca' : '#fde68a'}`,
              padding: '2px 8px',
              borderRadius: '6px',
              fontSize: '0.68rem',
              fontWeight: 800
            }}
          >
            {countdown.badgeText}
          </span>
        </div>
      )}
    </div>
  );
}
