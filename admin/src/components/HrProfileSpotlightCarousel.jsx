import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Trophy, Flame, Clock, MapPin } from 'lucide-react';
import { getApplicationDate, getApplicationClosedDate } from '../utils/leaderboardDateFilter';

const CLOSED_LIST = ['selected', 'final selected', 'closed', 'joined', 'joined manipal', 'converted', 'hired'];

const isClosedApp = (app) => {
  const s = String(app?.status || '').toLowerCase().trim();
  if (['payment pending', 'unpaid', 'rejected', 'not interested', 'cancelled', 'enrollment'].includes(s)) {
    return false;
  }
  if (s.includes('l1') || s.includes('l2')) return false;
  return (
    CLOSED_LIST.includes(s) ||
    s.includes('select') ||
    s.includes('closed') ||
    s.includes('joined') ||
    s.includes('hired')
  );
};

const isDocSubmittedApp = (app) => {
  const s = String(app?.status || '').toLowerCase().trim();
  return (
    ['document submission', 'document submitted', 'documents submitted', 'documents submission', 'document verification'].includes(s) ||
    s.includes('document')
  );
};

const isEnrollmentApp = (app) => {
  const s = String(app?.status || '').toLowerCase().trim();
  return s === 'enrollment';
};

const normalizeBranch = (b) => {
  const s = String(b || '').toLowerCase().trim();
  if (!s) return '';
  if (s.includes('bengaluru') || s.includes('bangalore')) return 'bengaluru';
  if (s.includes('krishnagiri')) return 'krishnagiri';
  return s;
};

const formatBranchDisplay = (b) => {
  const norm = normalizeBranch(b);
  if (norm === 'bengaluru') return 'Bengaluru';
  if (norm === 'krishnagiri') return 'Krishnagiri';
  return b || 'Branch';
};

const pad2 = (n) => String(Number(n) || 0).padStart(2, '0');

const SLIDE_GRADIENTS = [
  'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
  'linear-gradient(135deg, #0f172a 0%, #0f766e 100%)',
  'linear-gradient(135deg, #1e1b4b 0%, #4338ca 100%)',
  'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
];

export default function HrProfileSpotlightCarousel({ hrs = [], allApplications = [], currentUser = null, showAllBranches = false, autoPlay = true }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const { branchLabel, lastMonthName, curMonthName, branchHrSlides } = useMemo(() => {
    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const lastMonthDate = new Date(curYear, curMonth - 1, 1);
    const lmMonth = lastMonthDate.getMonth();
    const lmYear = lastMonthDate.getFullYear();

    const lmName = lastMonthDate.toLocaleString('en-IN', { month: 'long' });
    const cmName = now.toLocaleString('en-IN', { month: 'long' });

    const myBranchNorm = normalizeBranch(currentUser?.branch);
    const cleanHrs = (hrs || []).filter(
      (h) => h && h.name !== '__FOLLOW_UP_HR_MARKER__' && !String(h.email || '').startsWith('fu_')
    );

    // If showAllBranches (Admin view), include ALL HRs across all branches; otherwise filter to logged-in HR's branch
    let branchHrs = showAllBranches
      ? cleanHrs
      : (myBranchNorm ? cleanHrs.filter((h) => normalizeBranch(h.branch) === myBranchNorm) : cleanHrs);

    // Ensure currentUser is included for HR view (skip adding Admin as an HR slide)
    const myId = String(currentUser?.id || currentUser?._id || '');
    const myCode = String(currentUser?.referralCode || '').toLowerCase().trim();
    if (!showAllBranches && currentUser) {
      const hasMe = branchHrs.some(
        (h) =>
          (myId && String(h.id || h._id) === myId) ||
          (myCode && String(h.referralCode || '').toLowerCase().trim() === myCode)
      );
      if (!hasMe) {
        branchHrs = [currentUser, ...branchHrs];
      }
    }

    const validApps = (allApplications || []).filter((a) => a && a.status !== 'Payment Pending');

    const slides = branchHrs.map((hr) => {
      const code = String(hr.referralCode || '').toLowerCase().trim();
      const isMe =
        (myId && String(hr.id || hr._id) === myId) ||
        (myCode && code === myCode);

      let lastMonthClosed = 0;
      let thisMonthClosed = 0;
      let docCount = 0;
      let enrollCount = 0;

      if (code) {
        validApps.forEach((app) => {
          if (String(app.referredBy || '').toLowerCase().trim() !== code) return;

          if (isClosedApp(app)) {
            const cd = getApplicationClosedDate(app) || getApplicationDate(app);
            if (cd) {
              if (cd.getMonth() === lmMonth && cd.getFullYear() === lmYear) lastMonthClosed += 1;
              if (cd.getMonth() === curMonth && cd.getFullYear() === curYear) thisMonthClosed += 1;
            }
          }

          if (isDocSubmittedApp(app)) {
            docCount += 1;
          } else if (isEnrollmentApp(app)) {
            enrollCount += 1;
          }
        });
      }

      return {
        id: hr.id || hr._id || code || hr.name,
        name: hr.name || 'HR',
        role: hr.role || 'hr',
        branch: formatBranchDisplay(hr.branch || currentUser?.branch),
        referralCode: hr.referralCode || '',
        profilePhoto: hr.profilePhoto || '',
        isMe,
        lastMonthClosed,
        thisMonthClosed,
        docCount,
        enrollCount,
        upcomingTotal: docCount + enrollCount,
        branchDisplay: formatBranchDisplay(hr.branch || hr.teamLeaderBranch),
      };
    });

    // Put logged-in HR FIRST, then sort remaining branch HRs by activity / name
    slides.sort((a, b) => {
      if (a.isMe && !b.isMe) return -1;
      if (!a.isMe && b.isMe) return 1;
      const scoreA = a.lastMonthClosed + a.thisMonthClosed + a.upcomingTotal;
      const scoreB = b.lastMonthClosed + b.thisMonthClosed + b.upcomingTotal;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a.name.localeCompare(b.name);
    });

    return {
      branchLabel: formatBranchDisplay(currentUser?.branch),
      lastMonthName: lmName,
      curMonthName: cmName,
      branchHrSlides: slides,
    };
  }, [hrs, allApplications, currentUser, showAllBranches]);

  useEffect(() => {
    if (!autoPlay || branchHrSlides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % branchHrSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [branchHrSlides.length, autoPlay]);

  useEffect(() => {
    if (activeIndex >= branchHrSlides.length) {
      setActiveIndex(0);
    }
  }, [branchHrSlides.length, activeIndex]);

  if (branchHrSlides.length === 0) return null;

  const slide = branchHrSlides[activeIndex] || branchHrSlides[0];
  const bg = slide.isMe
    ? 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%)'
    : SLIDE_GRADIENTS[activeIndex % SLIDE_GRADIENTS.length];

  const initials = (slide.name || 'HR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <div
      style={{
        background: bg,
        borderRadius: '14px',
        padding: '0.85rem 1rem',
        color: '#ffffff',
        marginBottom: '1rem',
        boxShadow: '0 8px 20px -6px rgba(15, 23, 42, 0.28)',
        transition: 'background 0.4s ease',
      }}
    >
      {/* Top Bar: Branch Team Spotlight + Slide Counter + Arrows */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{
            background: 'rgba(255,255,255,0.16)',
            padding: '3px 8px',
            borderRadius: '16px',
            fontSize: '0.68rem',
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}>
            <MapPin size={11} /> {showAllBranches ? (slide.branchDisplay || 'Branch') : branchLabel} ({activeIndex + 1}/{branchHrSlides.length})
          </span>
          {slide.isMe && (
            <span style={{
              background: '#facc15',
              color: '#0f172a',
              padding: '2px 8px',
              borderRadius: '16px',
              fontSize: '0.66rem',
              fontWeight: 900,
            }}>
              ⭐ YOU
            </span>
          )}
        </div>

        {branchHrSlides.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev - 1 + branchHrSlides.length) % branchHrSlides.length)}
              style={{
                background: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#fff',
                width: '26px',
                height: '26px',
                borderRadius: '7px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % branchHrSlides.length)}
              style={{
                background: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#fff',
                width: '26px',
                height: '26px',
                borderRadius: '7px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Main Profile + 3 Stats Layout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
        {/* Left: Profile Photo + Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '185px', flex: '1 1 200px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '50%',
            border: '2px solid #facc15',
            background: '#1e293b',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 4px 10px rgba(0,0,0,0.28)',
          }}>
            {slide.profilePhoto ? (
              <img
                src={slide.profilePhoto}
                alt={slide.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span style={{ fontSize: '1.1rem', fontWeight: 900, color: '#facc15' }}>{initials}</span>
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900, color: '#ffffff', lineHeight: 1.2 }}>
              {slide.name}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '4px', flexWrap: 'wrap' }}>
              <span style={{
                background: 'rgba(255,255,255,0.16)',
                padding: '1px 6px',
                borderRadius: '5px',
                fontSize: '0.66rem',
                fontWeight: 700,
              }}>
                {slide.role === 'wfh_hr' ? '🏠 Work From HR' : '🏢 HR Executive'}
              </span>
              {slide.referralCode && (
                <span style={{
                  background: 'rgba(255,255,255,0.12)',
                  padding: '1px 6px',
                  borderRadius: '5px',
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  color: '#e2e8f0',
                }}>
                  {slide.referralCode}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: 3 Key Stats in 1 single compact row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '7px',
          flex: '2 1 320px',
          width: '100%',
        }}>
          {/* 1. Last Month Closer */}
          <div style={{
            background: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(250,204,21,0.45)',
            borderRadius: '10px',
            padding: '7px 8px',
            textAlign: 'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '0.66rem', color: '#fef08a', fontWeight: 700, whiteSpace: 'nowrap' }}>
              <Trophy size={11} /> {lastMonthName.slice(0, 3)} Close
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#ffffff', marginTop: '2px', lineHeight: 1.1 }}>
              {pad2(slide.lastMonthClosed)}
            </div>
            <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.78)', marginTop: '1px' }}>
              Last Month
            </div>
          </div>

          {/* 2. This Month Closer */}
          <div style={{
            background: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(110,231,183,0.45)',
            borderRadius: '10px',
            padding: '7px 8px',
            textAlign: 'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '0.66rem', color: '#a7f3d0', fontWeight: 700, whiteSpace: 'nowrap' }}>
              <Flame size={11} /> {curMonthName.slice(0, 3)} Close
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#ffffff', marginTop: '2px', lineHeight: 1.1 }}>
              {pad2(slide.thisMonthClosed)}
            </div>
            <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.78)', marginTop: '1px' }}>
              This Month
            </div>
          </div>

          {/* 3. Upcoming Closer */}
          <div style={{
            background: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(56,189,248,0.5)',
            borderRadius: '10px',
            padding: '7px 8px',
            textAlign: 'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '0.66rem', color: '#bae6fd', fontWeight: 700, whiteSpace: 'nowrap' }}>
              <Clock size={11} /> Upcoming
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#ffffff', marginTop: '2px', lineHeight: 1.1 }}>
              {pad2(slide.upcomingTotal)}
            </div>
            <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.85)', marginTop: '1px', fontWeight: 600 }}>
              D:{slide.docCount} • E:{slide.enrollCount}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
