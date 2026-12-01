import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Trophy, Clock, Flame, Rocket } from 'lucide-react';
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
  return ['document submission', 'document submitted', 'documents submitted', 'documents submission', 'document verification'].includes(s) || s.includes('document');
};

const isEnrollmentApp = (app) => {
  const s = String(app?.status || '').toLowerCase().trim();
  return s === 'enrollment';
};

const pad2 = (n) => String(Number(n) || 0).padStart(2, '0');

export default function HrHeroCarousel({ hrs = [], allApplications = [], autoPlay = true }) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 4);
    }, 3500);
    return () => clearInterval(timer);
  }, [autoPlay]);

  const cleanHrs = useMemo(() => {
    return (hrs || []).filter(
      (h) => h && h.name !== '__FOLLOW_UP_HR_MARKER__' && !String(h.email || '').startsWith('fu_')
    );
  }, [hrs]);

  const validApps = useMemo(() => {
    return (allApplications || []).filter((a) => a && a.status !== 'Payment Pending');
  }, [allApplications]);

  const { lastMonthLabel, slides } = useMemo(() => {
    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();

    const lastMonthDate = new Date(curYear, curMonth - 1, 1);
    const lmMonth = lastMonthDate.getMonth();
    const lmYear = lastMonthDate.getFullYear();
    const lmName = lastMonthDate.toLocaleString('en-IN', { month: 'long' });
    const curMonthName = now.toLocaleString('en-IN', { month: 'long' });

    const todayStart = new Date(curYear, curMonth, now.getDate(), 0, 0, 0, 0).getTime();
    const todayEnd = new Date(curYear, curMonth, now.getDate(), 23, 59, 59, 999).getTime();

    const codeToHr = {};
    cleanHrs.forEach((h) => {
      const code = String(h.referralCode || '').toLowerCase().trim();
      if (code) codeToHr[code] = h;
    });

    // Build per-HR stats
    const hrStats = {};
    cleanHrs.forEach((h) => {
      const key = String(h.id || h._id || h.referralCode || h.name);
      hrStats[key] = {
        key,
        name: (h.name || 'HR').trim(),
        lastMonthClosed: 0,
        thisMonthClosed: 0,
        docCount: 0,
        enrollCount: 0,
        upcomingTotal: 0,
        todayApplied: 0,
      };
    });

    const findHrKey = (app) => {
      const code = String(app.referredBy || '').toLowerCase().trim();
      const matched = code ? codeToHr[code] : null;
      if (!matched) return null;
      return String(matched.id || matched._id || matched.referralCode || matched.name);
    };

    validApps.forEach((app) => {
      const key = findHrKey(app);
      if (!key || !hrStats[key]) return;

      // 1 & 3: Closed checks
      if (isClosedApp(app)) {
        const cd = getApplicationClosedDate(app) || getApplicationDate(app);
        if (cd) {
          if (cd.getMonth() === lmMonth && cd.getFullYear() === lmYear) {
            hrStats[key].lastMonthClosed += 1;
          }
          if (cd.getMonth() === curMonth && cd.getFullYear() === curYear) {
            hrStats[key].thisMonthClosed += 1;
          }
        }
      }

      // 2: Upcoming Closures (Document Submitted + Enrollment)
      if (isDocSubmittedApp(app)) {
        hrStats[key].docCount += 1;
        hrStats[key].upcomingTotal += 1;
      } else if (isEnrollmentApp(app)) {
        hrStats[key].enrollCount += 1;
        hrStats[key].upcomingTotal += 1;
      }

      // 4: Today Applied
      const ad = getApplicationDate(app);
      if (ad) {
        const t = ad.getTime();
        if (t >= todayStart && t <= todayEnd) {
          hrStats[key].todayApplied += 1;
        }
      }
    });

    const list = Object.values(hrStats);

    const lastMonthSorted = [...list].sort((a, b) => b.lastMonthClosed - a.lastMonthClosed || a.name.localeCompare(b.name));
    const upcomingSorted = [...list].sort((a, b) => b.upcomingTotal - a.upcomingTotal || a.name.localeCompare(b.name));
    const thisMonthSorted = [...list].sort((a, b) => b.thisMonthClosed - a.thisMonthClosed || a.name.localeCompare(b.name));
    const todaySorted = [...list].sort((a, b) => b.todayApplied - a.todayApplied || a.name.localeCompare(b.name));

    const totalLastMonth = lastMonthSorted.reduce((s, x) => s + x.lastMonthClosed, 0);
    const totalUpcoming = upcomingSorted.reduce((s, x) => s + x.upcomingTotal, 0);
    const totalThisMonth = thisMonthSorted.reduce((s, x) => s + x.thisMonthClosed, 0);
    const totalToday = todaySorted.reduce((s, x) => s + x.todayApplied, 0);

    return {
      lastMonthLabel: lmName,
      slides: [
        {
          id: 'last_month',
          title: `🏆 Last Month Close (${lmName})`,
          subtitle: `Total Closed: ${totalLastMonth} • All HR Closers Leaderboard`,
          gradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
          accent: '#facc15',
          icon: Trophy,
          items: lastMonthSorted.map((x) => ({
            name: x.name,
            badge: pad2(x.lastMonthClosed),
            highlight: x.lastMonthClosed > 0,
            sub: null,
          })),
        },
        {
          id: 'upcoming_closure',
          title: '⏳ Upcoming Closures',
          subtitle: `Total Pipeline: ${totalUpcoming} • Document Submitted + Enrollment`,
          gradient: 'linear-gradient(135deg, #0f172a 0%, #0f766e 100%)',
          accent: '#fde047',
          icon: Clock,
          items: upcomingSorted.map((x) => ({
            name: x.name,
            badge: pad2(x.upcomingTotal),
            highlight: x.upcomingTotal > 0,
            sub: x.upcomingTotal > 0 ? `Doc: ${x.docCount} • Enroll: ${x.enrollCount}` : null,
          })),
        },
        {
          id: 'this_month',
          title: `🔥 This Month Closers (${curMonthName})`,
          subtitle: `Total Closed This Month: ${totalThisMonth} • Live Scoreboard`,
          gradient: 'linear-gradient(135deg, #064e3b 0%, #059669 100%)',
          accent: '#fde047',
          icon: Flame,
          items: thisMonthSorted.map((x) => ({
            name: x.name,
            badge: pad2(x.thisMonthClosed),
            highlight: x.thisMonthClosed > 0,
            sub: null,
          })),
        },
        {
          id: 'today_applied',
          title: "🚀 Today's Applied Scoreboard",
          subtitle: `Today Total Applications: ${totalToday} • Live HR Activity`,
          gradient: 'linear-gradient(135deg, #9a3412 0%, #ea580c 100%)',
          accent: '#fef08a',
          icon: Rocket,
          items: todaySorted.map((x) => ({
            name: x.name,
            badge: pad2(x.todayApplied),
            highlight: x.todayApplied > 0,
            sub: null,
          })),
        },
      ],
    };
  }, [cleanHrs, validApps]);

  const current = slides[activeSlide] || slides[0];
  const IconComp = current.icon;

  return (
    <div
      style={{
        background: current.gradient,
        borderRadius: '16px',
        padding: '1rem 1.15rem',
        color: '#ffffff',
        marginBottom: '1.25rem',
        boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
        transition: 'background 0.4s ease',
        position: 'relative',
      }}
    >
      {/* Top Bar: Title + Slide Tabs + Arrows */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '0.9rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ background: 'rgba(255,255,255,0.16)', padding: '9px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <IconComp size={20} color={current.accent} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, letterSpacing: '0.01em' }}>
              {current.title}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: 'rgba(255,255,255,0.85)' }}>
              {current.subtitle}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setActiveSlide((prev) => (prev - 1 + 4) % 4)}
            title="Previous Slide"
            style={{
              background: 'rgba(255,255,255,0.16)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: '#fff',
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setActiveSlide((prev) => (prev + 1) % 4)}
            title="Next Slide"
            style={{
              background: 'rgba(255,255,255,0.16)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: '#fff',
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* HR List Grid (all HRs visible cleanly on mobile & desktop) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
        gap: '6px',
      }}>
        {current.items.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '1rem', color: 'rgba(255,255,255,0.75)', fontSize: '0.85rem' }}>
            Loading HR stats...
          </div>
        ) : (
          current.items.map((item, idx) => (
            <div
              key={idx}
              style={{
                background: item.highlight ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)',
                border: item.highlight ? `1px solid ${current.accent}` : '1px solid rgba(255,255,255,0.14)',
                borderRadius: '9px',
                padding: '6px 9px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                <span style={{
                  fontSize: '0.76rem',
                  fontWeight: item.highlight ? 800 : 600,
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  {item.name}
                </span>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 900,
                  color: item.highlight ? '#0f172a' : '#e2e8f0',
                  background: item.highlight ? current.accent : 'rgba(255,255,255,0.15)',
                  padding: '1px 6px',
                  borderRadius: '6px',
                  flexShrink: 0,
                }}>
                  {item.badge}
                </span>
              </div>
              {item.sub && (
                <div style={{ fontSize: '0.64rem', color: 'rgba(255,255,255,0.85)', marginTop: '2px', fontWeight: 600 }}>
                  {item.sub}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Bottom Slide Switcher Pills */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
        {slides.map((s, idx) => {
          const isAct = activeSlide === idx;
          const shortLabels = ['🏆 Last Month', '⏳ Upcoming', '🔥 This Month', '🚀 Today'];
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              style={{
                padding: '4px 12px',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: isAct ? '#ffffff' : 'rgba(255,255,255,0.25)',
                background: isAct ? '#ffffff' : 'rgba(255,255,255,0.1)',
                color: isAct ? '#0f172a' : '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {shortLabels[idx]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
