import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Clock, LogOut, CheckCircle2, Building2, Home, Timer, Coffee, Sun, Camera, MapPin, X, Lock } from 'lucide-react';
import { stampGpsPhotoOnCanvas } from '../utils/attendanceGpsUtils';
import AutoLogoutUnlockModal from './AutoLogoutUnlockModal';

const getCurrentMonthIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}`;
};

const formatIstShortTime = (iso) => {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '--:--';
  return d
    .toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
    .toUpperCase();
};

const formatElapsedHms = (startIso, endMs = Date.now()) => {
  if (!startIso) return '--:--';
  const startMs = new Date(startIso).getTime();
  if (isNaN(startMs) || endMs < startMs) return '--:--';
  const totalSec = Math.floor((endMs - startMs) / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function QuickAttendanceBar({ API_URL, currentUser, showToast, onOpenFullAttendance }) {
  const [statusData, setStatusData] = useState(null);
  const [workMode, setWorkMode] = useState(
    currentUser?.role === 'wfh_hr' ? 'Work From Home' : 'Office'
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [actionLoading, setActionLoading] = useState(false);

  // Camera + GPS modal state
  const [cameraModal, setCameraModal] = useState(null); // 'in' | 'out' | null
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [gpsState, setGpsState] = useState({ status: 'idle', lat: null, lng: null, headline: '', fullAddress: '', error: '' });
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const myId = currentUser?.id || currentUser?._id || currentUser?.referralCode;

  const loadStatus = useCallback(async () => {
    if (!myId) return;
    try {
      const month = getCurrentMonthIst();
      const res = await fetch(`${API_URL}/api/hr-ops/attendance/status?hrId=${encodeURIComponent(myId)}&month=${month}`);
      if (res.ok) {
        const data = await res.json();
        setStatusData(data);
        if (data?.todayRecord?.workMode) {
          setWorkMode(data.todayRecord.workMode);
        }
      }
    } catch (err) {
      console.warn('Quick attendance fetch error:', err.message);
    }
  }, [API_URL, myId]);

  useEffect(() => {
    loadStatus();
    const onUpdated = () => loadStatus();
    window.addEventListener('fic-attendance-updated', onUpdated);
    return () => window.removeEventListener('fic-attendance-updated', onUpdated);
  }, [loadStatus]);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!cameraModal) stopCameraStream();
    return () => stopCameraStream();
  }, [cameraModal]);

  const openGpsCameraModal = async (mode) => {
    setCameraModal(mode);
    setCapturedPhoto('');
    setCameraError('');
    setGpsState({ status: 'fetching', lat: null, lng: null, headline: '', fullAddress: 'Detecting GPS location...', error: '' });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setGpsState({ status: 'ready', lat, lng, headline: `Lat ${lat.toFixed(4)}, Long ${lng.toFixed(4)}`, fullAddress: 'Resolving street address...', error: '' });
          try {
            const geoRes = await fetch(`${API_URL}/api/hr-ops/reverse-geocode?lat=${lat}&lng=${lng}`);
            if (geoRes.ok) {
              const geo = await geoRes.json();
              setGpsState({ status: 'ready', lat, lng, headline: geo.headline || '', fullAddress: geo.fullAddress || '', error: '' });
            }
          } catch {
            setGpsState({ status: 'ready', lat, lng, headline: 'GPS Verified', fullAddress: `Lat ${lat.toFixed(6)}° Long ${lng.toFixed(6)}°`, error: '' });
          }
        },
        (err) => {
          setGpsState({
            status: 'error',
            lat: null,
            lng: null,
            headline: 'Location Unavailable',
            fullAddress: 'Please enable GPS/Location permission in browser.',
            error: err.message
          });
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    } else {
      setGpsState({ status: 'error', lat: null, lng: null, headline: 'GPS Not Supported', fullAddress: '', error: 'Geolocation unavailable' });
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch {
      setCameraError('Live webcam access blocked or unavailable. Use "Take / Upload Photo" below.');
    }
  };

  const handleCaptureSelfie = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      if (showToast) showToast('Camera not ready yet. Use Upload Photo below.', 'error');
      return;
    }
    setCapturedPhoto(stampGpsPhotoOnCanvas(video, video.videoWidth, video.videoHeight, gpsState));
  };

  const handleFallbackPhotoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setCapturedPhoto(stampGpsPhotoOnCanvas(img, img.width, img.height, gpsState));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPunch = async () => {
    if (!capturedPhoto) return;
    const mode = cameraModal;
    setActionLoading(true);
    try {
      const endpoint = mode === 'out' ? '/api/hr-ops/attendance/check-out' : '/api/hr-ops/attendance/check-in';
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hrId: currentUser?.id || currentUser?._id,
          hrName: currentUser?.name,
          hrRole: currentUser?.role,
          branch: currentUser?.branch,
          referralCode: currentUser?.referralCode,
          workMode,
          photoBase64: capturedPhoto,
          lat: gpsState.lat,
          lng: gpsState.lng,
          address: gpsState.fullAddress || gpsState.headline
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Punch failed');
      stopCameraStream();
      setCameraModal(null);
      setCapturedPhoto('');
      if (showToast) {
        showToast(mode === 'out' ? 'Checked Out with GPS & Selfie Proof!' : 'Checked In with GPS & Selfie Proof!', 'success');
      }
      await loadStatus();
      window.dispatchEvent(new Event('fic-attendance-updated'));
    } catch (err) {
      if (showToast) showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBreakToggle = async (type) => {
    if (!checkedIn) {
      if (showToast) showToast('Please Check In before starting Break or Lunch.', 'error');
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/hr-ops/attendance/break-toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hrId: myId, type })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Break update failed');
      if (showToast) {
        showToast(
          data.activeBreak ? `${data.activeBreak.type} started!` : `${type} ended — back to work!`,
          'success'
        );
      }
      await loadStatus();
      window.dispatchEvent(new Event('fic-attendance-updated'));
    } catch (err) {
      if (showToast) showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const checkedIn = Boolean(statusData?.checkedIn);
  const checkedOut = Boolean(statusData?.checkedOut);
  const reportRequired = Boolean(statusData?.reportRequired);
  const todayReportSubmitted = Boolean(statusData?.todayReportSubmitted ?? true);
  const checkoutLockedForReport = checkedIn && reportRequired && !todayReportSubmitted;
  const requiredReportLabel = statusData?.requiredReportType || 'Daily Report';
  const attendanceAccessDisabled = statusData && statusData.canAccessAttendance === false && !checkedIn && !checkedOut;
  const autoLogoutLock = statusData?.autoLogoutLock || null;
  const checkInLockedForAutoLogout = !checkedIn && !checkedOut && !attendanceAccessDisabled && Boolean(autoLogoutLock?.isLocked && !autoLogoutLock?.canCheckInNow);
  const isHalfDayUnlocked = !checkedIn && !checkedOut && Boolean(autoLogoutLock?.isLocked && autoLogoutLock?.canCheckInNow);
  const todayRec = statusData?.todayRecord;
  const activeBreak = statusData?.activeBreak;
  const isBreakActive = String(activeBreak?.type || '').toLowerCase() === 'break';
  const isLunchActive = String(activeBreak?.type || '').toLowerCase() === 'lunch';

  const sessions = Array.isArray(todayRec?.sessions) ? todayRec.sessions : [];
  const activeSession = sessions.find((s) => s.checkInAt && !s.checkOutAt) || null;
  const activeStartIso = activeSession?.checkInAt || todayRec?.checkInAt || '';

  const inBadgeText = checkedIn
    ? `IN: ${formatIstShortTime(todayRec?.checkInAt)}`
    : checkedOut
      ? `IN: ${formatIstShortTime(todayRec?.checkInAt)} • OUT: ${formatIstShortTime(todayRec?.checkOutAt)}`
      : 'NOT LOGGED IN';

  const timerDisplay = activeBreak?.startAt
    ? `${isLunchActive ? '🍽️' : '☕'} ${formatElapsedHms(activeBreak.startAt, nowMs)}`
    : checkedIn
      ? formatElapsedHms(activeStartIso, nowMs)
      : '--:--';

  const breakMins = Number(statusData?.breakMinutes) || 0;
  const lunchMins = Number(statusData?.lunchMinutes) || 0;

  const isWfh = String(workMode).toLowerCase().includes('home');

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: '16px',
      padding: '12px 14px',
      marginBottom: '1.25rem',
      border: '1px solid #e2e8f0',
      boxShadow: '0 2px 12px rgba(15, 23, 42, 0.05)'
    }}>
      {/* Top Status Pills Row */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        marginBottom: '10px'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          {/* IN Time Pill */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            borderRadius: '999px',
            background: checkedIn ? '#ffffff' : '#f8fafc',
            border: '1px solid #e2e8f0',
            fontSize: '0.78rem',
            fontWeight: 800,
            color: '#0f172a',
            letterSpacing: '0.2px'
          }}>
            <Clock size={14} color={checkedIn ? '#2563eb' : '#64748b'} />
            <span>{inBadgeText}</span>
          </div>

          {/* OFFICE / WFH Mode Pill */}
          <button
            type="button"
            disabled={checkedIn || checkedOut}
            onClick={() => setWorkMode((m) => (m === 'Office' ? 'Work From Home' : 'Office'))}
            title={(checkedIn || checkedOut) ? 'Work mode locked for today' : 'Click to switch Office / Work From Home'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: '999px',
              border: `1px solid ${isWfh ? '#bfdbfe' : '#a7f3d0'}`,
              background: isWfh ? '#eff6ff' : '#dcfce7',
              color: isWfh ? '#1d4ed8' : '#047857',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: (checkedIn || checkedOut) ? 'default' : 'pointer'
            }}
          >
            {isWfh ? <Home size={14} /> : <Building2 size={14} />}
            <span>{isWfh ? 'WORK FROM HOME' : 'OFFICE'}</span>
            {!checkedIn && !checkedOut && <span style={{ fontSize: '0.7rem', opacity: 0.75 }}>⇄</span>}
          </button>

          {/* Stopwatch Timer Pill */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            borderRadius: '999px',
            border: `1px solid ${activeBreak ? '#fde68a' : '#e2e8f0'}`,
            background: activeBreak ? '#fffbeb' : '#ffffff',
            color: activeBreak ? '#b45309' : checkedIn ? '#2563eb' : '#4f46e5',
            fontSize: '0.78rem',
            fontWeight: 800
          }}>
            <Timer size={14} />
            <span>{timerDisplay}</span>
          </div>

          {(breakMins > 0 || lunchMins > 0) && (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: '999px',
              border: '1px solid #fed7aa',
              background: '#fff7ed',
              color: '#c2410c',
              fontSize: '0.76rem',
              fontWeight: 800
            }}>
              <span>☕ {breakMins}m</span>
              <span style={{ opacity: 0.45 }}>•</span>
              <span>🍽️ {lunchMins}m</span>
            </div>
          )}
        </div>

        {onOpenFullAttendance && (
          <button
            type="button"
            onClick={onOpenFullAttendance}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#2563eb',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              padding: '4px 6px'
            }}
          >
            Full Logs & Salary →
          </button>
        )}
      </div>

      {/* Bottom Action Controls Row */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'stretch',
        gap: '10px'
      }}>
        {/* Split Pill: IN + CHECK OUT */}
        <div style={{
          flex: '1 1 320px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '4px'
        }}>
          <button
            type="button"
            disabled={checkedIn || checkedOut || actionLoading || attendanceAccessDisabled}
            onClick={() => {
              if (attendanceAccessDisabled) return;
              if (checkInLockedForAutoLogout) {
                setUnlockModalOpen(true);
                return;
              }
              openGpsCameraModal('in');
            }}
            style={{
              flex: 1,
              height: '40px',
              borderRadius: '10px',
              border: (checkInLockedForAutoLogout || attendanceAccessDisabled) ? '1.5px solid #dc2626' : 'none',
              background: (checkedIn || checkedOut)
                ? 'transparent'
                : (checkInLockedForAutoLogout || attendanceAccessDisabled)
                  ? '#fef2f2'
                  : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: (checkedIn || checkedOut) ? '#94a3b8' : (checkInLockedForAutoLogout || attendanceAccessDisabled) ? '#b91c1c' : '#ffffff',
              fontWeight: 800,
              fontSize: (checkInLockedForAutoLogout || attendanceAccessDisabled) ? '0.72rem' : '0.84rem',
              letterSpacing: '0.4px',
              cursor: (checkedIn || checkedOut || attendanceAccessDisabled) ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: (checkedIn || checkedOut || checkInLockedForAutoLogout || attendanceAccessDisabled) ? 'none' : '0 4px 12px rgba(16, 185, 129, 0.25)'
            }}
          >
            {(checkInLockedForAutoLogout || attendanceAccessDisabled) ? <Lock size={14} /> : <CheckCircle2 size={16} />}
            <span>
              {checkedOut
                ? 'CHECKED OUT'
                : attendanceAccessDisabled
                  ? 'NO ATTENDANCE ACCESS'
                  : checkInLockedForAutoLogout
                    ? (autoLogoutLock?.unlockRequest?.status === 'approved' ? 'HALF-DAY 1 PM+' : 'LOCKED (AUTO LOGOUT)')
                    : isHalfDayUnlocked
                      ? 'IN (HALF DAY)'
                      : 'IN'}
            </span>
          </button>

          <button
            type="button"
            disabled={!checkedIn || actionLoading}
            onClick={async () => {
              if (checkoutLockedForReport) {
                try {
                  const res = await fetch(`${API_URL}/api/hr-ops/attendance/status?hrId=${encodeURIComponent(myId)}&month=${getCurrentMonthIst()}`);
                  if (res.ok) {
                    const fresh = await res.json();
                    setStatusData(fresh);
                    if (!fresh.reportRequired || fresh.todayReportSubmitted) {
                      openGpsCameraModal('out');
                      return;
                    }
                  }
                } catch {}
                const msg = `📋 Submit today's ${requiredReportLabel} first to unlock Check Out!`;
                if (showToast) showToast(msg, 'error');
                else alert(msg);
                return;
              }
              openGpsCameraModal('out');
            }}
            title={checkoutLockedForReport ? `Submit today's ${requiredReportLabel} first` : 'Check Out with GPS & Selfie'}
            style={{
              flex: 1,
              height: '40px',
              borderRadius: '10px',
              border: checkoutLockedForReport ? '1.5px solid #f59e0b' : 'none',
              background: checkoutLockedForReport
                ? '#fffbeb'
                : checkedIn
                ? 'linear-gradient(135deg, #f41c4e 0%, #e11d48 100%)'
                : 'transparent',
              color: checkoutLockedForReport ? '#b45309' : checkedIn ? '#ffffff' : '#94a3b8',
              fontWeight: 800,
              fontSize: checkoutLockedForReport ? '0.76rem' : '0.84rem',
              letterSpacing: '0.4px',
              cursor: checkedIn ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: checkedIn && !checkoutLockedForReport ? '0 4px 14px rgba(244, 28, 78, 0.28)' : 'none'
            }}
          >
            <LogOut size={16} />
            <span>{checkoutLockedForReport ? 'REPORT FIRST' : 'CHECK OUT'}</span>
          </button>
        </div>

        {/* Break ON/OFF & Lunch ON/OFF Toggle Group */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '4px'
        }}>
          <button
            type="button"
            disabled={!checkedIn || actionLoading || isLunchActive}
            onClick={() => handleBreakToggle('Break')}
            title={!checkedIn ? 'Check In first' : isLunchActive ? 'Turn OFF Lunch first' : (isBreakActive ? 'Turn Break OFF (Notifies Admin)' : 'Turn Break ON (Notifies Admin)')}
            style={{
              height: '40px',
              padding: '0 12px',
              borderRadius: '10px',
              border: isBreakActive ? '1px solid #d97706' : '1px solid #e2e8f0',
              background: isBreakActive ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : '#ffffff',
              color: isBreakActive ? '#ffffff' : (!checkedIn || isLunchActive) ? '#94a3b8' : '#334155',
              fontWeight: 800,
              fontSize: '0.76rem',
              letterSpacing: '0.25px',
              cursor: (!checkedIn || isLunchActive) ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
              boxShadow: isBreakActive ? '0 3px 10px rgba(245, 158, 11, 0.28)' : 'none'
            }}
          >
            <Coffee size={14} />
            <span>BREAK</span>
            <span style={{
              padding: '2px 7px',
              borderRadius: '999px',
              fontSize: '0.68rem',
              fontWeight: 900,
              background: isBreakActive ? '#ffffff' : '#e2e8f0',
              color: isBreakActive ? '#b45309' : '#64748b'
            }}>
              {isBreakActive ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            disabled={!checkedIn || actionLoading || isBreakActive}
            onClick={() => handleBreakToggle('Lunch')}
            title={!checkedIn ? 'Check In first' : isBreakActive ? 'Turn OFF Break first' : (isLunchActive ? 'Turn Lunch OFF (Notifies Admin)' : 'Turn Lunch ON (Notifies Admin)')}
            style={{
              height: '40px',
              padding: '0 12px',
              borderRadius: '10px',
              border: isLunchActive ? '1px solid #c2410c' : '1px solid #e2e8f0',
              background: isLunchActive ? 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' : '#ffffff',
              color: isLunchActive ? '#ffffff' : (!checkedIn || isBreakActive) ? '#94a3b8' : '#334155',
              fontWeight: 800,
              fontSize: '0.76rem',
              letterSpacing: '0.25px',
              cursor: (!checkedIn || isBreakActive) ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
              boxShadow: isLunchActive ? '0 3px 10px rgba(234, 88, 12, 0.28)' : 'none'
            }}
          >
            <Sun size={14} />
            <span>LUNCH</span>
            <span style={{
              padding: '2px 7px',
              borderRadius: '999px',
              fontSize: '0.68rem',
              fontWeight: 900,
              background: isLunchActive ? '#ffffff' : '#e2e8f0',
              color: isLunchActive ? '#c2410c' : '#64748b'
            }}>
              {isLunchActive ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {!checkedIn && !checkedOut && autoLogoutLock?.isLocked && (
        <div style={{
          marginTop: '10px',
          padding: '9px 12px',
          borderRadius: '12px',
          background: autoLogoutLock.canCheckInNow ? '#ecfdf5' : '#fef2f2',
          border: `1px solid ${autoLogoutLock.canCheckInNow ? '#86efac' : '#fecaca'}`,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px'
        }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: autoLogoutLock.canCheckInNow ? '#065f46' : '#991b1b', flex: '1 1 240px' }}>
            {autoLogoutLock.canCheckInNow ? '🟡 ' : '🔒 '}
            {autoLogoutLock.lockReason}
          </div>
          {!autoLogoutLock.canCheckInNow && (
            <button
              type="button"
              onClick={() => setUnlockModalOpen(true)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: 'none',
                background: '#dc2626',
                color: '#ffffff',
                fontSize: '0.76rem',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              {(!autoLogoutLock.unlockRequest || autoLogoutLock.unlockRequest.status === 'rejected')
                ? '📄 Upload Letter & Email'
                : '👁️ View Approval Status'}
            </button>
          )}
        </div>
      )}

      <AutoLogoutUnlockModal
        open={unlockModalOpen}
        onClose={() => setUnlockModalOpen(false)}
        API_URL={API_URL}
        currentUser={currentUser}
        autoLogoutLock={autoLogoutLock}
        showToast={showToast}
        onSubmitted={loadStatus}
      />

      {/* LIVE GPS + SELFIE CAMERA MODAL */}
      {cameraModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.72)', zIndex: 1400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '500px', width: '100%', padding: '1.25rem', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Camera size={20} color="#2563eb" />
                {cameraModal === 'out' ? 'Check-Out Selfie & GPS Proof' : 'Check-In Selfie & GPS Proof'}
              </h3>
              <button type="button" onClick={() => { stopCameraStream(); setCameraModal(null); }} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{
              marginBottom: '10px',
              padding: '9px 12px',
              borderRadius: '10px',
              background: gpsState.status === 'ready' ? '#ecfdf5' : gpsState.status === 'error' ? '#fef2f2' : '#eff6ff',
              border: `1px solid ${gpsState.status === 'ready' ? '#a7f3d0' : gpsState.status === 'error' ? '#fecaca' : '#bfdbfe'}`,
              fontSize: '0.8rem',
              color: '#0f172a'
            }}>
              <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={14} color={gpsState.status === 'ready' ? '#059669' : '#2563eb'} />
                {gpsState.headline || 'Fetching GPS Coordinates...'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '2px' }}>
                {gpsState.fullAddress || gpsState.error || 'Please allow location permission if prompted.'}
              </div>
              {gpsState.lat !== null && (
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#047857', marginTop: '2px' }}>
                  Lat {gpsState.lat.toFixed(6)}° • Long {gpsState.lng.toFixed(6)}°
                </div>
              )}
            </div>

            {!capturedPhoto ? (
              <div>
                <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', background: '#0f172a', minHeight: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', maxHeight: '340px', objectFit: 'cover', transform: 'scaleX(-1)' }} />
                  {gpsState.lat !== null && (
                    <div style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: '8px',
                      right: '8px',
                      background: 'rgba(15, 23, 42, 0.78)',
                      color: '#ffffff',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      fontSize: '0.72rem'
                    }}>
                      <div style={{ fontWeight: 800 }}>📍 {gpsState.headline}</div>
                      <div style={{ opacity: 0.9, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{gpsState.fullAddress}</div>
                      <div style={{ opacity: 0.85 }}>Lat {gpsState.lat.toFixed(5)}° Long {gpsState.lng.toFixed(5)}°</div>
                    </div>
                  )}
                </div>
                {cameraError && (
                  <div style={{ marginTop: '8px', fontSize: '0.78rem', color: '#b45309', fontWeight: 600 }}>{cameraError}</div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                  {!cameraError && (
                    <button
                      type="button"
                      onClick={handleCaptureSelfie}
                      style={{ flex: 1, padding: '11px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer', fontSize: '0.92rem' }}
                    >
                      📸 Capture Selfie with GPS
                    </button>
                  )}
                  <label style={{
                    flex: cameraError ? 1 : '0 0 auto',
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    textAlign: 'center'
                  }}>
                    📷 Take / Upload Photo
                    <input type="file" accept="image/*" capture="user" onChange={handleFallbackPhotoFile} style={{ display: 'none' }} />
                  </label>
                </div>
              </div>
            ) : (
              <div>
                <img src={capturedPhoto} alt="GPS Stamped Selfie" style={{ width: '100%', borderRadius: '12px', border: '1px solid #cbd5e1' }} />
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                  <button
                    type="button"
                    onClick={() => openGpsCameraModal(cameraModal)}
                    style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700, cursor: 'pointer' }}
                  >
                    🔄 Retake
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleSubmitPunch}
                    style={{ flex: 2, padding: '11px', borderRadius: '10px', border: 'none', background: cameraModal === 'out' ? '#e11d48' : '#16a34a', color: '#fff', fontWeight: 900, cursor: 'pointer', fontSize: '0.95rem' }}
                  >
                    {actionLoading ? 'Submitting...' : (cameraModal === 'out' ? '✅ Confirm Check Out' : '✅ Confirm Check In')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
