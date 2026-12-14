import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, Sparkles, Maximize2, Play, Lock, CheckCircle2 } from 'lucide-react';

const getTodayYmd = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getAdKey = (ad) => String(ad?.id || ad?._id || ad?.title || '');

export default function HrAdvertisementBanner({ API_URL, currentUser, disablePopup = false }) {
  const [ads, setAds] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [showPopup, setShowPopup] = useState(false);
  const [watchedVideoIds, setWatchedVideoIds] = useState([]);
  const [videoRemainingSec, setVideoRemainingSec] = useState(null);
  const [videoDurationSec, setVideoDurationSec] = useState(0);
  const [videoProgressPct, setVideoProgressPct] = useState(0);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);

  const videoRef = useRef(null);
  const maxWatchedTimeRef = useRef(0);

  const userKey = currentUser?.id || currentUser?._id || currentUser?.referralCode || 'hr';
  const storageKey = `fic_hr_ad_dismissed_date_${userKey}`;
  const watchedVideosKey = `fic_hr_ad_watched_videos_${userKey}`;

  const loadWatchedList = () => {
    try {
      const raw = localStorage.getItem(watchedVideosKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  };

  const markVideoWatched = (adId) => {
    if (!adId) return;
    setWatchedVideoIds((prev) => {
      if (prev.includes(adId)) return prev;
      const updated = [...prev, adId];
      try {
        localStorage.setItem(watchedVideosKey, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  useEffect(() => {
    let mounted = true;
    const watched = loadWatchedList();
    setWatchedVideoIds(watched);

    const branchParam = encodeURIComponent(currentUser?.branch || '');
    const roleParam = encodeURIComponent(currentUser?.role || '');
    fetch(`${API_URL}/api/advertisements/active?branch=${branchParam}&role=${roleParam}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!mounted || !Array.isArray(data) || data.length === 0) return;
        setAds(data);
        if (disablePopup) return;

        // Priority 1: If there is any unwatched VIDEO advertisement, auto-open popup directly on it!
        const unwatchedVideoIdx = data.findIndex(
          (a) => Boolean(a.videoUrl) && !watched.includes(getAdKey(a))
        );
        if (unwatchedVideoIdx !== -1) {
          setActiveIdx(unwatchedVideoIdx);
          setShowPopup(true);
          return;
        }

        // Priority 2: Daily morning popup for image/text announcements
        try {
          const dismissedDate = localStorage.getItem(storageKey);
          const today = getTodayYmd();
          if (dismissedDate !== today) {
            setShowPopup(true);
          }
        } catch {
          setShowPopup(true);
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, [API_URL, storageKey, watchedVideosKey, currentUser?.branch, currentUser?.role]);

  // Auto-rotate hero banner if multiple active ads (paused when popup is open)
  useEffect(() => {
    if (ads.length <= 1 || showPopup) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % ads.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [ads.length, showPopup]);

  const currentAd = ads.length > 0 ? (ads[activeIdx % ads.length] || ads[0]) : null;
  const currentAdKey = getAdKey(currentAd);
  const isVideoAd = Boolean(currentAd?.videoUrl);
  const isVideoWatched = !isVideoAd || watchedVideoIds.includes(currentAdKey);
  const isMustWatchLocked = showPopup && isVideoAd && !isVideoWatched;

  // Reset video tracking whenever popup opens or switches ad
  useEffect(() => {
    maxWatchedTimeRef.current = 0;
    setVideoRemainingSec(null);
    setVideoDurationSec(0);
    setVideoProgressPct(0);
    setNeedsTapToPlay(false);

    if (showPopup && isVideoAd && videoRef.current) {
      const vid = videoRef.current;
      vid.currentTime = 0;
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setNeedsTapToPlay(true);
        });
      }
    }
  }, [showPopup, currentAdKey, isVideoAd]);

  // Block Escape key while mandatory video is locked
  useEffect(() => {
    if (!isMustWatchLocked) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isMustWatchLocked]);

  const handleClosePopup = () => {
    if (isMustWatchLocked) return;
    setShowPopup(false);
    try {
      localStorage.setItem(storageKey, getTodayYmd());
    } catch {
      // ignore
    }
  };

  const resolveMediaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('http')) return url;
    return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  if (!ads || ads.length === 0 || !currentAd) return null;

  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    if (isMustWatchLocked) return;
    setActiveIdx((prev) => (prev - 1 + ads.length) % ads.length);
  };

  const handleNext = (e) => {
    if (e) e.stopPropagation();
    if (isMustWatchLocked) return;
    setActiveIdx((prev) => (prev + 1) % ads.length);
  };

  const handleTapToPlay = () => {
    if (!videoRef.current) return;
    videoRef.current.play().then(() => {
      setNeedsTapToPlay(false);
    }).catch(() => {});
  };

  const hasHeroMedia = Boolean(currentAd.imageUrl || currentAd.videoUrl);

  return (
    <>
      <style>{`
        .hr-ad-hero-card {
          background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #1d4ed8 100%);
          border-radius: 18px;
          margin-bottom: 1.25rem;
          color: #ffffff;
          box-shadow: 0 12px 30px rgba(30, 58, 138, 0.28);
          border: 1px solid rgba(255,255,255,0.14);
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: row;
          align-items: center;
          padding: 1rem 1.35rem;
          gap: 1.25rem;
        }
        .hr-ad-poster-box {
          width: 175px;
          height: 145px;
          border-radius: 12px;
          background: #0b1224;
          border: 1.5px solid rgba(255,255,255,0.28);
          cursor: pointer;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          flex-shrink: 0;
        }
        .hr-ad-poster-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
        }
        .hr-ad-floating-badge {
          display: none;
        }
        .hr-ad-inline-badge {
          display: inline-flex;
        }
        .hr-ad-content-row {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
        }
        @media (max-width: 768px) {
          .hr-ad-hero-card {
            flex-direction: column;
            align-items: stretch;
            padding: 0;
            gap: 0;
          }
          .hr-ad-poster-box {
            width: 100%;
            height: auto;
            min-height: 200px;
            border-radius: 0;
            border: none;
          }
          .hr-ad-poster-img {
            width: 100%;
            height: auto;
            max-height: 420px;
            object-fit: contain;
          }
          .hr-ad-floating-badge {
            display: inline-flex;
          }
          .hr-ad-inline-badge-with-img {
            display: none;
          }
          .hr-ad-content-row {
            padding: 0.95rem 1.15rem;
          }
        }
      `}</style>

      {/* HERO SECTION BANNER */}
      <div className="hr-ad-hero-card">
        {hasHeroMedia && (
          <div
            className="hr-ad-poster-box"
            onClick={() => setShowPopup(true)}
            title={isVideoAd ? 'Click to watch video' : 'Click to view full poster'}
          >
            {isVideoAd ? (
              currentAd.imageUrl ? (
                <img
                  src={resolveMediaUrl(currentAd.imageUrl)}
                  alt={currentAd.title}
                  className="hr-ad-poster-img"
                />
              ) : (
                <video
                  src={resolveMediaUrl(currentAd.videoUrl)}
                  muted
                  playsInline
                  preload="metadata"
                  className="hr-ad-poster-img"
                  style={{ background: '#000' }}
                />
              )
            ) : (
              <img
                src={resolveMediaUrl(currentAd.imageUrl)}
                alt={currentAd.title}
                className="hr-ad-poster-img"
              />
            )}

            {isVideoAd && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(15, 23, 42, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '50%',
                    background: 'rgba(239, 68, 68, 0.95)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 6px 20px rgba(239, 68, 68, 0.55)',
                    border: '2px solid #ffffff'
                  }}
                >
                  <Play size={22} color="#ffffff" fill="#ffffff" style={{ marginLeft: '2px' }} />
                </div>
              </div>
            )}

            <span
              className="hr-ad-floating-badge"
              style={{
                position: 'absolute',
                top: '10px',
                left: '10px',
                alignItems: 'center',
                gap: '5px',
                background: isVideoAd ? '#ef4444' : '#facc15',
                color: isVideoAd ? '#ffffff' : '#0f172a',
                padding: '3px 10px',
                borderRadius: '999px',
                fontSize: '0.68rem',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.35)'
              }}
            >
              <Sparkles size={11} /> {isVideoAd ? '🎬 VIDEO' : (currentAd.badgeText || 'ANNOUNCEMENT')}
            </span>
          </div>
        )}

        <div className="hr-ad-content-row">
          <div style={{ flex: 1, minWidth: '180px' }}>
            <div
              className={hasHeroMedia ? 'hr-ad-inline-badge hr-ad-inline-badge-with-img' : 'hr-ad-inline-badge'}
              style={{ alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}
            >
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: isVideoAd ? '#ef4444' : '#facc15',
                color: isVideoAd ? '#ffffff' : '#0f172a',
                padding: '3px 10px',
                borderRadius: '999px',
                fontSize: '0.68rem',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                <Sparkles size={11} /> {isVideoAd ? '🎬 VIDEO ANNOUNCEMENT' : (currentAd.badgeText || 'ANNOUNCEMENT')}
              </span>
            </div>

            <h3 style={{ margin: '0 0 4px', fontSize: '1.15rem', fontWeight: 900, color: '#ffffff', lineHeight: 1.25 }}>
              {currentAd.title}
            </h3>
            {currentAd.description && (
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                {currentAd.description}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {ads.length > 1 && (
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1', fontWeight: 700 }}>
                {(activeIdx % ads.length) + 1}/{ads.length}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowPopup(true)}
              style={{
                background: isVideoAd ? '#ef4444' : 'rgba(255,255,255,0.16)',
                border: isVideoAd ? '1px solid #f87171' : '1px solid rgba(255,255,255,0.28)',
                color: '#ffffff',
                padding: '7px 12px',
                borderRadius: '10px',
                fontSize: '0.76rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              {isVideoAd ? <><Play size={13} fill="#fff" /> Watch Video</> : <><Maximize2 size={13} /> View</>}
            </button>
            {ads.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.25)', color: '#fff', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  aria-label="Previous"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.25)', color: '#fff', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  aria-label="Next"
                >
                  <ChevronRight size={16} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* DAILY MORNING / MANDATORY VIDEO POPUP MODAL */}
      {showPopup && (
        <div
          onClick={isMustWatchLocked ? undefined : handleClosePopup}
          style={{
            position: 'fixed',
            inset: 0,
            background: isVideoAd ? '#000000' : 'rgba(15, 23, 42, 0.84)',
            backdropFilter: isVideoAd ? undefined : 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10050,
            padding: isVideoAd ? 0 : '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={isVideoAd ? {
              background: '#000000',
              borderRadius: 0,
              width: '100vw',
              height: '100dvh',
              maxWidth: '100vw',
              maxHeight: '100dvh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              position: 'relative'
            } : {
              background: '#ffffff',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '540px',
              maxHeight: '92vh',
              overflowY: 'auto',
              boxShadow: '0 25px 60px rgba(15, 23, 42, 0.5)',
              position: 'relative'
            }}
          >
            {/* Top Bar */}
            <div style={{
              background: isVideoAd ? 'rgba(15, 23, 42, 0.92)' : 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
              padding: isVideoAd ? '12px 20px' : '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#ffffff',
              gap: '8px',
              flexShrink: 0,
              borderBottom: isVideoAd ? '1px solid rgba(255,255,255,0.1)' : undefined
            }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: isVideoAd ? '#ef4444' : '#facc15',
                color: isVideoAd ? '#ffffff' : '#0f172a',
                padding: '3px 10px',
                borderRadius: '999px',
                fontSize: '0.7rem',
                fontWeight: 900,
                textTransform: 'uppercase'
              }}>
                <Sparkles size={12} /> {isVideoAd ? '🎬 VIDEO ANNOUNCEMENT' : (currentAd.badgeText || 'ANNOUNCEMENT')}
              </span>

              {isMustWatchLocked ? (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  background: 'rgba(250, 204, 21, 0.2)',
                  border: '1px solid rgba(250, 204, 21, 0.55)',
                  color: '#fde047',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '0.7rem',
                  fontWeight: 800
                }}>
                  <Lock size={12} />
                  {videoRemainingSec !== null ? `Watch full video (${videoRemainingSec}s)` : 'Watch full video to close'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleClosePopup}
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    border: 'none',
                    color: '#ffffff',
                    borderRadius: '50%',
                    width: '30px',
                    height: '30px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  title="Close"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* VIDEO PLAYER OR IMAGE */}
            {isVideoAd ? (
              <div style={{ background: '#000000', width: '100%', flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
                <video
                  ref={videoRef}
                  src={resolveMediaUrl(currentAd.videoUrl)}
                  poster={currentAd.imageUrl ? resolveMediaUrl(currentAd.imageUrl) : undefined}
                  autoPlay
                  playsInline
                  controls
                  controlsList="nodownload"
                  onPlay={() => setNeedsTapToPlay(false)}
                  onLoadedMetadata={(e) => {
                    const dur = Math.ceil(e.currentTarget.duration || 0);
                    setVideoDurationSec(dur);
                    if (dur > 0) setVideoRemainingSec(dur);
                  }}
                  onTimeUpdate={(e) => {
                    const vid = e.currentTarget;
                    const cur = vid.currentTime || 0;
                    const dur = vid.duration || 0;
                    if (isMustWatchLocked && cur > maxWatchedTimeRef.current + 1.5) {
                      vid.currentTime = maxWatchedTimeRef.current;
                      return;
                    }
                    if (cur > maxWatchedTimeRef.current) {
                      maxWatchedTimeRef.current = cur;
                    }
                    if (dur > 0) {
                      setVideoRemainingSec(Math.max(0, Math.ceil(dur - cur)));
                      setVideoProgressPct(Math.min(100, Math.round((cur / dur) * 100)));
                    }
                  }}
                  onSeeking={(e) => {
                    const vid = e.currentTarget;
                    if (isMustWatchLocked && vid.currentTime > maxWatchedTimeRef.current + 1.5) {
                      vid.currentTime = maxWatchedTimeRef.current;
                    }
                  }}
                  onEnded={() => {
                    setVideoRemainingSec(0);
                    setVideoProgressPct(100);
                    markVideoWatched(currentAdKey);
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    flex: 1,
                    minHeight: 0,
                    objectFit: 'contain',
                    display: 'block',
                    background: '#000000'
                  }}
                />

                {needsTapToPlay && (
                  <div
                    onClick={handleTapToPlay}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(0, 0, 0, 0.58)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '50%',
                      background: '#ef4444',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 8px 25px rgba(239, 68, 68, 0.6)',
                      border: '3px solid #ffffff'
                    }}>
                      <Play size={30} color="#ffffff" fill="#ffffff" style={{ marginLeft: '3px' }} />
                    </div>
                    <span style={{ color: '#ffffff', fontWeight: 800, fontSize: '0.9rem' }}>
                      Tap to Play Video
                    </span>
                  </div>
                )}

                {isMustWatchLocked && (
                  <div style={{ height: '4px', width: '100%', background: '#1e293b' }}>
                    <div style={{
                      height: '100%',
                      width: `${videoProgressPct}%`,
                      background: 'linear-gradient(90deg, #facc15, #22c55e)',
                      transition: 'width 0.3s linear'
                    }} />
                  </div>
                )}
              </div>
            ) : currentAd.imageUrl ? (
              <div style={{ background: '#0f172a', width: '100%', maxHeight: '340px', overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
                <img
                  src={resolveMediaUrl(currentAd.imageUrl)}
                  alt={currentAd.title}
                  style={{ width: '100%', maxHeight: '340px', objectFit: 'contain', display: 'block' }}
                />
              </div>
            ) : null}

            <div style={isVideoAd ? {
              padding: '0.85rem 1.4rem',
              background: 'rgba(15, 23, 42, 0.96)',
              borderTop: '1px solid rgba(255,255,255,0.12)',
              flexShrink: 0
            } : { padding: '1.2rem 1.4rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <h3 style={{ margin: '0 0 4px', fontSize: isVideoAd ? '1.1rem' : '1.22rem', fontWeight: 900, color: isVideoAd ? '#ffffff' : '#0f172a' }}>
                    {currentAd.title}
                  </h3>
                  {currentAd.description && (
                    <p style={{ margin: 0, fontSize: '0.86rem', color: isVideoAd ? '#cbd5e1' : '#475569', lineHeight: 1.45, whiteSpace: 'pre-line' }}>
                      {currentAd.description}
                    </p>
                  )}
                  {isMustWatchLocked && (
                    <div style={{
                      marginTop: '6px',
                      color: '#fde047',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <Lock size={13} />
                      <span>
                        Watch full video once to unlock Close
                        {videoDurationSec > 0 && videoRemainingSec !== null ? ` (${videoRemainingSec}s left)` : ''}.
                      </span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flexShrink: 0 }}>
                  {ads.length > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: isMustWatchLocked ? 0.4 : 1 }}>
                      <button
                        type="button"
                        disabled={isMustWatchLocked}
                        onClick={handlePrev}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '8px',
                          border: isVideoAd ? '1px solid rgba(255,255,255,0.22)' : '1px solid #cbd5e1',
                          background: isVideoAd ? 'rgba(255,255,255,0.1)' : '#f8fafc',
                          color: isVideoAd ? '#ffffff' : '#0f172a',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: isMustWatchLocked ? 'not-allowed' : 'pointer'
                        }}
                      >
                        ◀ Prev
                      </button>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: isVideoAd ? '#cbd5e1' : '#64748b' }}>
                        {(activeIdx % ads.length) + 1} / {ads.length}
                      </span>
                      <button
                        type="button"
                        disabled={isMustWatchLocked}
                        onClick={handleNext}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '8px',
                          border: isVideoAd ? '1px solid rgba(255,255,255,0.22)' : '1px solid #cbd5e1',
                          background: isVideoAd ? 'rgba(255,255,255,0.1)' : '#f8fafc',
                          color: isVideoAd ? '#ffffff' : '#0f172a',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: isMustWatchLocked ? 'not-allowed' : 'pointer'
                        }}
                      >
                        Next ▶
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isMustWatchLocked}
                    onClick={handleClosePopup}
                    style={{
                      background: isMustWatchLocked
                        ? '#475569'
                        : (isVideoAd ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)' : 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)'),
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px 20px',
                      borderRadius: '10px',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      cursor: isMustWatchLocked ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    {isMustWatchLocked ? (
                      <>
                        <Lock size={14} />
                        {videoRemainingSec !== null ? `Watch Video (${videoRemainingSec}s)` : 'Watch Full Video'}
                      </>
                    ) : isVideoAd ? (
                      <>
                        <CheckCircle2 size={15} /> Close ✕
                      </>
                    ) : (
                      'Close ✕'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
