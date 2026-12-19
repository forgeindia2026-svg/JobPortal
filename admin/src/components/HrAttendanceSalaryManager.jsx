import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Clock, LogIn, LogOut, Calendar, DollarSign, Users, CheckCircle2,
  RefreshCw, Edit, Search, X, Award, TrendingUp, AlertCircle, Camera, MapPin, Eye, Lock
} from 'lucide-react';
import AutoLogoutUnlockModal from './AutoLogoutUnlockModal';
import UnlockApprovalsPanel from './UnlockApprovalsPanel';
import ManageAttendanceAccessModal from './ManageAttendanceAccessModal';

const normalizeBranch = (b) => {
  const raw = String(b || '').trim();
  const low = raw.toLowerCase();
  if (!low) return '';
  if (low.includes('krishnagiri')) return 'Krishnagiri';
  if (low.includes('bengaluru') || low.includes('bangalore') || low.includes('bangaluru')) return 'Bengaluru';
  if (low.includes('tirupattur') || low.includes('thirupattur')) return 'Tirupattur';
  if (low.includes('work from home') || low === 'wfh') return 'Work From Home';
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
};

const getCurrentMonthIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}`;
};

const getCalendarDaysInMonth = (monthStr) => {
  const [y, m] = String(monthStr || '').split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return 30;
  return new Date(y, m, 0).getDate();
};

const getTodayDateIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${String(ist.getUTCDate()).padStart(2, '0')}`;
};

const getYesterdayDateIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000 - 86400000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${String(ist.getUTCDate()).padStart(2, '0')}`;
};

const formatIstTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const formatDuration = (mins) => {
  const m = Number(mins) || 0;
  if (m <= 0) return '0m';
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h > 0 ? `${h}h ${r}m` : `${r}m`;
};

const STATUS_BADGE = {
  'Present': { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  'Half Day': { bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  'Absent': { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' },
  'Leave': { bg: '#e0e7ff', color: '#4338ca', border: '#c7d2fe' },
  'Checked In': { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  'Checked Out': { bg: '#dbeafe', color: '#1d4ed8', border: '#bfdbfe' },
  'Not Logged In': { bg: '#f1f5f9', color: '#64748b', border: '#e2e8f0' },
  'Paid': { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  'Approved': { bg: '#dbeafe', color: '#1d4ed8', border: '#bfdbfe' },
  'Pending': { bg: '#fef3c7', color: '#b45309', border: '#fde68a' }
};

function formatIstStampString() {
  const now = new Date();
  const weekday = now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long' });
  const datePart = now.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric' });
  const timePart = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();
  return `${weekday}, ${datePart} ${timePart} GMT +05:30`;
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function stampGpsPhotoOnCanvas(sourceEl, sourceWidth, sourceHeight, gpsInfo) {
  const targetW = 760;
  const aspect = sourceHeight && sourceWidth ? sourceHeight / sourceWidth : 0.75;
  const targetH = Math.max(480, Math.round(targetW * aspect));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');

  // Draw selfie image
  ctx.drawImage(sourceEl, 0, 0, targetW, targetH);

  // GPS Map Camera overlay card at bottom
  const pad = 14;
  const cardH = 142;
  const cardX = pad;
  const cardY = targetH - cardH - pad;
  const cardW = targetW - pad * 2;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(cardX, cardY, cardW, cardH, 12) : ctx.rect(cardX, cardY, cardW, cardH);
  ctx.fill();

  // Top-right badge pill
  const pillW = 146;
  const pillH = 22;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(cardX + cardW - pillW, cardY - pillH - 4, pillW, pillH, 6) : ctx.rect(cardX + cardW - pillW, cardY - pillH - 4, pillW, pillH);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('📍 FIC GPS Camera', cardX + cardW - pillW + 10, cardY - 10);

  // Left mini map box
  const mapX = cardX + 10;
  const mapY = cardY + 12;
  const mapSize = cardH - 24;
  ctx.fillStyle = '#d1fae5';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(mapX, mapY, mapSize, mapSize, 8) : ctx.rect(mapX, mapY, mapSize, mapSize);
  ctx.fill();

  // Stylized map roads & grid
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mapX, mapY + mapSize * 0.35);
  ctx.lineTo(mapX + mapSize, mapY + mapSize * 0.65);
  ctx.moveTo(mapX + mapSize * 0.4, mapY);
  ctx.lineTo(mapX + mapSize * 0.55, mapY + mapSize);
  ctx.stroke();

  // Blue cone & Red pin
  ctx.fillStyle = 'rgba(37, 99, 235, 0.25)';
  ctx.beginPath();
  ctx.moveTo(mapX + mapSize * 0.5, mapY + mapSize * 0.5);
  ctx.lineTo(mapX + mapSize * 0.28, mapY + mapSize * 0.85);
  ctx.lineTo(mapX + mapSize * 0.72, mapY + mapSize * 0.85);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(mapX + mapSize * 0.5, mapY + mapSize * 0.44, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + mapSize * 0.5, mapY + mapSize * 0.44, 4, 0, Math.PI * 2);
  ctx.fill();

  // Bottom label in map box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.fillRect(mapX + 4, mapY + mapSize - 20, mapSize - 8, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('GPS Map', mapX + 14, mapY + mapSize - 8);

  // Text details on right
  const textX = mapX + mapSize + 14;
  const maxTextW = cardW - mapSize - 34;
  let y = cardY + 26;

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  const headline = gpsInfo?.headline || (gpsInfo?.lat ? `Lat ${gpsInfo.lat.toFixed(4)}, Long ${gpsInfo.lng.toFixed(4)}` : 'Location Proof');
  ctx.fillText(headline, textX, y, maxTextW);
  y += 18;

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px sans-serif';
  const addrLines = wrapCanvasText(ctx, gpsInfo?.fullAddress || 'Address fetching from GPS...', maxTextW).slice(0, 2);
  addrLines.forEach((line) => {
    ctx.fillText(line, textX, y, maxTextW);
    y += 16;
  });

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 12px sans-serif';
  const latStr = gpsInfo?.lat !== null && gpsInfo?.lat !== undefined ? Number(gpsInfo.lat).toFixed(6) : 'N/A';
  const lngStr = gpsInfo?.lng !== null && gpsInfo?.lng !== undefined ? Number(gpsInfo.lng).toFixed(6) : 'N/A';
  ctx.fillText(`Lat ${latStr}°  Long ${lngStr}°`, textX, y + 4, maxTextW);
  y += 20;

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '11px sans-serif';
  ctx.fillText(formatIstStampString(), textX, y + 4, maxTextW);
  y += 16;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Note : Captured by FIC Attendance GPS Camera', textX, y + 4, maxTextW);

  ctx.restore();
  return canvas.toDataURL('image/jpeg', 0.86);
}

export default function HrAttendanceSalaryManager({
  API_URL,
  currentUser,
  userRole = 'hr',
  branch = '',
  defaultSection = 'attendance'
}) {
  const canManageTeam = userRole === 'admin' || userRole === 'branch_manager' || userRole === 'hr_manager';
  const canToggleSelfView = userRole === 'branch_manager' || userRole === 'hr_manager';
  const [viewScope, setViewScope] = useState('team'); // 'team' | 'self'
  const isAdminOrBm = canManageTeam && !(canToggleSelfView && viewScope === 'self');
  const isBranchManager = userRole === 'branch_manager';
  const lockedBranch = isBranchManager && branch ? normalizeBranch(branch) : '';

  const [section, setSection] = useState(defaultSection); // 'attendance' | 'salary'
  useEffect(() => {
    if (defaultSection) setSection(defaultSection);
  }, [defaultSection]);

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthIst());
  const [selectedDate, setSelectedDate] = useState(''); // '' = all month, 'YYYY-MM-DD' = day-wise
  const [selectedHrFilter, setSelectedHrFilter] = useState('all'); // 'all' | hrId
  const [statusFilter, setStatusFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState(lockedBranch || 'all');
  const [roleGroupFilter, setRoleGroupFilter] = useState('all'); // 'all' | 'hr' | 'it'
  const [searchQuery, setSearchQuery] = useState('');
  const [branches, setBranches] = useState(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Live clock for HR check-in hero
  const [nowClock, setNowClock] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // HR Personal Attendance State
  const [myStatus, setMyStatus] = useState(null);
  const [workMode, setWorkMode] = useState(currentUser?.role === 'wfh_hr' ? 'Work From Home' : 'Office');
  const [punchNote, setPunchNote] = useState('');

  // GPS Selfie Camera Modal State
  const [cameraModal, setCameraModal] = useState(null); // null | 'in' | 'out'
  const [capturedPhoto, setCapturedPhoto] = useState('');
  const [gpsState, setGpsState] = useState({ status: 'idle', lat: null, lng: null, headline: '', fullAddress: '', error: '' });
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Proof Lightbox State
  const [proofModal, setProofModal] = useState(null); // { title, photoUrl, time, lat, lng, address }
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlockRequests, setUnlockRequests] = useState([]);
  const [accessModalOpen, setAccessModalOpen] = useState(false);

  // Admin / BM Attendance State
  const [attListData, setAttListData] = useState({ records: [], hrSummaries: [], stats: {} });
  const [attViewMode, setAttViewMode] = useState('today'); // 'today' | 'logs'
  const [manualAttModal, setManualAttModal] = useState(null); // { hrId, hrName, date, status, note }

  // Salary State (shared for HR self view & Admin/BM payroll)
  const [salaryData, setSalaryData] = useState({ records: [], summary: {} });
  const [editingSalary, setEditingSalary] = useState(null);
  const [savingSalary, setSavingSalary] = useState(false);

  const showToast = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const effectiveBranch = lockedBranch || branchFilter;
      const branchQ = effectiveBranch && effectiveBranch !== 'all' ? `&branch=${encodeURIComponent(effectiveBranch)}` : '';

      if (!isAdminOrBm) {
        const myId = currentUser?.id || currentUser?._id || currentUser?.referralCode;
        await Promise.all([
          fetch(`${API_URL}/api/hr-ops/attendance/status?hrId=${encodeURIComponent(myId)}&month=${selectedMonth}`)
            .then(async (stRes) => {
              if (stRes.ok) setMyStatus(await stRes.json());
            }),
          fetch(`${API_URL}/api/hr-ops/salary/calculate?month=${selectedMonth}&hrId=${encodeURIComponent(myId)}`)
            .then(async (salRes) => {
              if (salRes.ok) setSalaryData(await salRes.json());
            })
        ]);
      } else {
        const dateQ = selectedDate ? `&date=${encodeURIComponent(selectedDate)}` : '';
        await Promise.all([
          fetch(`${API_URL}/api/hr-ops/attendance/list?month=${selectedMonth}${dateQ}${branchQ}&roleGroup=${roleGroupFilter}`)
            .then(async (attRes) => {
              if (attRes.ok) setAttListData(await attRes.json());
            }),
          fetch(`${API_URL}/api/hr-ops/salary/calculate?month=${selectedMonth}${branchQ}&roleGroup=${roleGroupFilter}`)
            .then(async (salRes) => {
              if (salRes.ok) setSalaryData(await salRes.json());
            }),
          fetch(`${API_URL}/api/hr-ops/attendance/unlock-requests?status=all${branchQ}`)
            .then(async (ulRes) => {
              if (ulRes.ok) {
                const ulData = await ulRes.json();
                setUnlockRequests(ulData.requests || []);
              }
            })
            .catch(() => null),
          fetch(`${API_URL}/api/users/branch-managers`)
            .then(async (bmRes) => {
              if (bmRes.ok) {
                const bms = await bmRes.json();
                if (Array.isArray(bms)) {
                  const setB = new Set(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
                  bms.forEach((b) => b.branch && setB.add(normalizeBranch(b.branch)));
                  setBranches(Array.from(setB));
                }
              }
            })
            .catch(() => null)
        ]);
      }
    } catch (err) {
      console.error('Error loading attendance/salary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const onAttUpdated = () => loadData();
    window.addEventListener('fic-attendance-updated', onAttUpdated);
    return () => window.removeEventListener('fic-attendance-updated', onAttUpdated);
  }, [selectedMonth, selectedDate, branchFilter, roleGroupFilter, isAdminOrBm, viewScope, currentUser?.id]);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!cameraModal) {
      stopCameraStream();
    }
    return () => stopCameraStream();
  }, [cameraModal]);

  const openGpsCameraModal = async (mode) => {
    setCameraModal(mode);
    setCapturedPhoto('');
    setCameraError('');
    setGpsState({ status: 'fetching', lat: null, lng: null, headline: '', fullAddress: 'Detecting GPS location...', error: '' });

    // 1. Fetch GPS + Reverse Geocode
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setGpsState((prev) => ({ ...prev, status: 'ready', lat, lng, headline: `Lat ${lat.toFixed(4)}, Long ${lng.toFixed(4)}`, fullAddress: 'Resolving street address...' }));
          try {
            const geoRes = await fetch(`${API_URL}/api/hr-ops/reverse-geocode?lat=${lat}&lng=${lng}`);
            if (geoRes.ok) {
              const geo = await geoRes.json();
              setGpsState({ status: 'ready', lat, lng, headline: geo.headline || '', fullAddress: geo.fullAddress || '', error: '' });
            }
          } catch {
            setGpsState({ status: 'ready', lat, lng, headline: `GPS Verified`, fullAddress: `Lat ${lat.toFixed(6)}° Long ${lng.toFixed(6)}°`, error: '' });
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

    // 2. Start Live Selfie Camera
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => { });
        }
      }, 100);
    } catch (err) {
      setCameraError('Live webcam access blocked or unavailable. Use "Upload / Take Selfie" below.');
    }
  };

  const handleCaptureSelfie = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      showToast('error', 'Camera not ready yet. You can also upload a selfie photo.');
      return;
    }
    const stamped = stampGpsPhotoOnCanvas(video, video.videoWidth, video.videoHeight, gpsState);
    setCapturedPhoto(stamped);
  };

  const handleFallbackPhotoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const stamped = stampGpsPhotoOnCanvas(img, img.width, img.height, gpsState);
        setCapturedPhoto(stamped);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPunchWithProof = async () => {
    if (!capturedPhoto) {
      showToast('error', 'Please capture a selfie photo proof first.');
      return;
    }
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
          note: punchNote,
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
      setPunchNote('');
      showToast('success', mode === 'out' ? 'Logged Out with GPS & Photo Proof!' : 'Logged In with GPS & Photo Proof!');
      await loadData();
      window.dispatchEvent(new Event('fic-attendance-updated'));
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckIn = () => openGpsCameraModal('in');
  const handleCheckOut = async () => {
    if (myStatus?.reportRequired && !myStatus?.todayReportSubmitted) {
      const hrLookupId = currentUser?.id || currentUser?._id || currentUser?.referralCode;
      try {
        const res = await fetch(`${API_URL}/api/hr-ops/attendance/status?hrId=${encodeURIComponent(hrLookupId)}&month=${selectedMonth}`);
        if (res.ok) {
          const fresh = await res.json();
          setMyStatus(fresh);
          if (!fresh.reportRequired || fresh.todayReportSubmitted) {
            openGpsCameraModal('out');
            return;
          }
        }
      } catch {}
      const msg = `📋 Submit today's ${myStatus?.requiredReportType || 'Daily Report'} first before checking out!`;
      showToast('error', msg);
      return;
    }
    openGpsCameraModal('out');
  };

  const handleSaveManualAttendance = async (e) => {
    e.preventDefault();
    if (!manualAttModal) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/hr-ops/attendance/manual`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hrId: manualAttModal.hrId,
          hrName: manualAttModal.hrName,
          date: manualAttModal.date,
          status: manualAttModal.status,
          note: manualAttModal.note,
          updatedBy: currentUser?.name || userRole
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update attendance');
      setManualAttModal(null);
      showToast('success', 'Attendance status updated!');
      await loadData();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveSalary = async (e) => {
    e.preventDefault();
    if (!editingSalary) return;
    setSavingSalary(true);
    try {
      const res = await fetch(`${API_URL}/api/hr-ops/salary/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editingSalary,
          updatedBy: currentUser?.name || userRole,
          updateUserBaseSalary: true
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save salary');
      setEditingSalary(null);
      showToast('success', `Salary updated & saved for ${editingSalary.hrName}!`);
      await loadData();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSavingSalary(false);
    }
  };

  const mySalaryRecord = !isAdminOrBm ? (salaryData?.records?.[0] || null) : null;

  const nameFilterOptions = useMemo(() => {
    return [...(attListData.hrSummaries || [])]
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  }, [attListData.hrSummaries]);

  const filteredSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (attListData.hrSummaries || []).filter((h) => {
      if (selectedHrFilter !== 'all' && String(h.hrId) !== String(selectedHrFilter)) return false;
      if (statusFilter !== 'all') {
        if (statusFilter === 'Auto-Logout') {
          if (!h.autoLoggedOut) return false;
        } else if (String(h.todayStatus || '').toLowerCase() !== statusFilter.toLowerCase()) {
          return false;
        }
      }
      if (!q) return true;
      return (
        String(h.name || '').toLowerCase().includes(q) ||
        String(h.referralCode || '').toLowerCase().includes(q) ||
        String(h.branch || '').toLowerCase().includes(q)
      );
    });
  }, [attListData.hrSummaries, searchQuery, selectedHrFilter, statusFilter]);

  const filteredAttLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (attListData.records || []).filter((r) => {
      if (selectedDate && r.date !== selectedDate) return false;
      if (selectedHrFilter !== 'all' && String(r.hrId) !== String(selectedHrFilter)) return false;
      if (statusFilter !== 'all') {
        if (statusFilter === 'Auto-Logout') {
          if (!r.autoLoggedOut) return false;
        } else {
          const isRecActive = Boolean(r.checkInAt && !r.checkOutAt);
          const isRecOut = Boolean(r.checkOutAt);
          const effSt = isRecActive ? 'Checked In' : isRecOut && statusFilter === 'Checked Out' ? 'Checked Out' : (r.status || 'Present');
          if (String(effSt).toLowerCase() !== statusFilter.toLowerCase()) return false;
        }
      }
      if (!q) return true;
      return (
        String(r.hrName || '').toLowerCase().includes(q) ||
        String(r.referralCode || '').toLowerCase().includes(q) ||
        String(r.date || '').toLowerCase().includes(q) ||
        String(r.branch || '').toLowerCase().includes(q)
      );
    });
  }, [attListData.records, searchQuery, selectedDate, selectedHrFilter, statusFilter]);

  const filteredSalaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (salaryData.records || []).filter((r) => {
      if (selectedHrFilter !== 'all' && String(r.hrId) !== String(selectedHrFilter)) return false;
      if (!q) return true;
      return (
        String(r.hrName || '').toLowerCase().includes(q) ||
        String(r.referralCode || '').toLowerCase().includes(q) ||
        String(r.branch || '').toLowerCase().includes(q)
      );
    });
  }, [salaryData.records, searchQuery, selectedHrFilter]);

  const editModalPreviewNet = useMemo(() => {
    if (!editingSalary) return 0;
    const base = Math.max(0, Number(editingSalary.baseSalary) || 0);
    const workDays = Math.max(1, Number(editingSalary.workingDays) || getCalendarDaysInMonth(editingSalary.month));
    const effDays = (Number(editingSalary.presentDays) || 0) + (Number(editingSalary.halfDays) || 0) * 0.5;
    const prorated = Math.round((base / workDays) * effDays);
    const inc = Math.max(0, Number(editingSalary.earnedIncentives) || 0);
    const bonus = Math.max(0, Number(editingSalary.bonus) || 0);
    const ded = Math.max(0, Number(editingSalary.deductions) || 0);
    return Math.max(0, Math.round(prorated + inc + bonus - ded));
  }, [editingSalary]);

  const editModalProrated = useMemo(() => {
    if (!editingSalary) return 0;
    const base = Math.max(0, Number(editingSalary.baseSalary) || 0);
    const workDays = Math.max(1, Number(editingSalary.workingDays) || getCalendarDaysInMonth(editingSalary.month));
    const effDays = (Number(editingSalary.presentDays) || 0) + (Number(editingSalary.halfDays) || 0) * 0.5;
    return Math.round((base / workDays) * effDays);
  }, [editingSalary]);

  const renderBadge = (status) => {
    const style = STATUS_BADGE[status] || STATUS_BADGE['Pending'];
    return (
      <span style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: '20px',
        fontSize: '0.75rem',
        fontWeight: 700,
        background: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        whiteSpace: 'nowrap'
      }}>
        {status}
      </span>
    );
  };

  const renderBreakLunchCell = (breaks = [], activeBreak = null) => {
    const list = Array.isArray(breaks) ? breaks : [];
    const breakMins = list.filter((b) => String(b.type).toLowerCase() !== 'lunch').reduce((s, b) => s + (Number(b.durationMinutes) || 0), 0);
    const lunchMins = list.filter((b) => String(b.type).toLowerCase() === 'lunch').reduce((s, b) => s + (Number(b.durationMinutes) || 0), 0);
    const hasActive = Boolean(activeBreak?.startAt);

    if (!hasActive && breakMins === 0 && lunchMins === 0 && list.length === 0) {
      return <span style={{ color: '#cbd5e1', fontSize: '0.78rem' }}>—</span>;
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '145px' }}>
        {hasActive && (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '2px 8px',
            borderRadius: '999px',
            fontSize: '0.7rem',
            fontWeight: 800,
            background: '#fef3c7',
            color: '#b45309',
            border: '1px solid #fcd34d',
            width: 'fit-content'
          }}>
            {String(activeBreak.type).toLowerCase() === 'lunch' ? '🍽️ Lunch ON' : '☕ Break ON'} ({formatIstTime(activeBreak.startAt)})
          </span>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {breakMins > 0 && (
            <span style={{ padding: '2px 7px', borderRadius: '6px', background: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', fontSize: '0.72rem', fontWeight: 700 }}>
              ☕ Break: {formatDuration(breakMins)}
            </span>
          )}
          {lunchMins > 0 && (
            <span style={{ padding: '2px 7px', borderRadius: '6px', background: '#fefce8', color: '#a16207', border: '1px solid #fde047', fontSize: '0.72rem', fontWeight: 700 }}>
              🍽️ Lunch: {formatDuration(lunchMins)}
            </span>
          )}
        </div>
        {list.slice(0, 3).map((b, i) => (
          <div key={i} style={{ fontSize: '0.68rem', color: '#64748b', lineHeight: 1.25 }}>
            {String(b.type).toLowerCase() === 'lunch' ? '🍽️' : '☕'} {formatIstTime(b.startAt)} → {b.endAt ? `${formatIstTime(b.endAt)} (${b.durationMinutes || 0}m)` : 'Ongoing'}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ padding: '0.25rem 0' }}>
      {/* Header & Section Toggle */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '1.25rem',
        background: '#ffffff',
        padding: '1rem 1.25rem',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            {section === 'attendance' ? <Clock size={22} color="#2563eb" /> : <DollarSign size={22} color="#059669" />}
            {isAdminOrBm
              ? (section === 'attendance' ? 'HR Attendance & Login/Logout Logs' : 'HR Salary & Payroll Calculator')
              : (section === 'attendance' ? 'Daily Login / Logout & Attendance' : 'My Monthly Salary Calculator')}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
            {section === 'attendance'
              ? 'Track daily check-in, check-out, work hours & monthly attendance.'
              : 'Monthly Base Salary prorated by Present Days + Closed Candidate Incentives + Bonus - Deductions.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          {canToggleSelfView && (
            <div style={{ display: 'inline-flex', background: '#f1f5f9', borderRadius: '10px', padding: '3px', border: '1px solid #cbd5e1' }}>
              <button
                type="button"
                onClick={() => setViewScope('self')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: viewScope === 'self' ? '#0f172a' : 'transparent',
                  color: viewScope === 'self' ? '#ffffff' : '#475569',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                👤 My Own
              </button>
              <button
                type="button"
                onClick={() => setViewScope('team')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: viewScope === 'team' ? '#0f172a' : 'transparent',
                  color: viewScope === 'team' ? '#ffffff' : '#475569',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                👥 Team Logs
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSection('attendance')}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: section === 'attendance' ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
              background: section === 'attendance' ? '#eff6ff' : '#ffffff',
              color: section === 'attendance' ? '#1d4ed8' : '#475569',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer'
            }}
          >
            ⏰ Login / Attendance
          </button>
          <button
            type="button"
            onClick={() => setSection('salary')}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: section === 'salary' ? '1.5px solid #059669' : '1px solid #cbd5e1',
              background: section === 'salary' ? '#ecfdf5' : '#ffffff',
              color: section === 'salary' ? '#047857' : '#475569',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer'
            }}
          >
            💰 Salary Calculation
          </button>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => {
              const nextM = e.target.value;
              setSelectedMonth(nextM);
              if (selectedDate && !selectedDate.startsWith(nextM)) {
                setSelectedDate('');
              }
            }}
            style={{
              padding: '7px 10px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: '#0f172a',
              background: '#f8fafc'
            }}
            title="Filter by Month"
          />

          {isAdminOrBm && section === 'attendance' && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 8px',
                borderRadius: '10px',
                border: selectedDate ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                background: selectedDate ? '#eff6ff' : '#f8fafc'
              }}>
                <Calendar size={14} color={selectedDate ? '#1d4ed8' : '#64748b'} />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedDate(val);
                    if (val && val.slice(0, 7) !== selectedMonth) {
                      setSelectedMonth(val.slice(0, 7));
                    }
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                  title="Pick exact Calendar Day"
                />
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate('')}
                    title="Clear Date Filter"
                    style={{ border: 'none', background: '#dbeafe', color: '#1d4ed8', borderRadius: '6px', padding: '2px 6px', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                )}
              </div>

              {[
                { label: 'All Days', val: '' },
                { label: 'Today', val: getTodayDateIst() },
                { label: 'Yesterday', val: getYesterdayDateIst() }
              ].map((preset) => {
                const active = selectedDate === preset.val;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setSelectedDate(preset.val);
                      if (preset.val && preset.val.slice(0, 7) !== selectedMonth) {
                        setSelectedMonth(preset.val.slice(0, 7));
                      }
                    }}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: `1px solid ${active ? '#0f172a' : '#cbd5e1'}`,
                      background: active ? '#0f172a' : '#ffffff',
                      color: active ? '#ffffff' : '#475569',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={loadData}
            style={{
              padding: '8px 10px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center'
            }}
            title="Refresh"
          >
            <RefreshCw size={16} color="#475569" />
          </button>
        </div>
      </div>

      {message.text && (
        <div style={{
          marginBottom: '1rem',
          padding: '10px 14px',
          borderRadius: '10px',
          background: message.type === 'error' ? '#fef2f2' : '#ecfdf5',
          border: `1px solid ${message.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
          color: message.type === 'error' ? '#b91c1c' : '#047857',
          fontWeight: 700,
          fontSize: '0.88rem'
        }}>
          {message.text}
        </div>
      )}

      {/* =======================================================
          HR PERSONAL VIEW: ATTENDANCE
         ======================================================= */}
      {!isAdminOrBm && section === 'attendance' && (
        <div>
          {/* Live Punch In / Out Hero Card */}
          <div style={{
            background: myStatus?.checkedIn
              ? 'linear-gradient(135deg, #065f46 0%, #059669 100%)'
              : 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
            borderRadius: '16px',
            padding: '1.5rem',
            color: '#ffffff',
            marginBottom: '1.25rem',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.16)'
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: '#bfdbfe' }}>
                  📅 Today: {myStatus?.todayDate || getTodayDateIst()} • {currentUser?.name} ({currentUser?.referralCode})
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 900, marginTop: '4px', letterSpacing: '0.5px' }}>
                  {nowClock.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '8px', fontSize: '0.88rem', color: '#e2e8f0' }}>
                  <span>🟢 Check-In: <strong>{formatIstTime(myStatus?.todayRecord?.checkInAt)}</strong></span>
                  <span>🔴 Check-Out: <strong>{formatIstTime(myStatus?.todayRecord?.checkOutAt)}</strong></span>
                  <span>⏱️ Worked Today: <strong>{formatDuration(myStatus?.todayRecord?.totalMinutes)}</strong></span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '240px' }}>
                {!myStatus?.checkedIn && !myStatus?.checkedOut && !myStatus?.todayRecord?.checkOutAt && (
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.25)',
                      background: 'rgba(255,255,255,0.12)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.84rem'
                    }}
                  >
                    <option value="Office" style={{ color: '#0f172a' }}>🏢 Work Mode: Office</option>
                    <option value="Work From Home" style={{ color: '#0f172a' }}>🏠 Work Mode: Work From Home</option>
                  </select>
                )}
                <input
                  type="text"
                  placeholder="Optional note (shift / update)..."
                  value={punchNote}
                  onChange={(e) => setPunchNote(e.target.value)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: 'rgba(255,255,255,0.14)',
                    color: '#ffffff',
                    fontSize: '0.84rem'
                  }}
                />
                {loading && !myStatus ? (
                  <div style={{
                    padding: '12px 18px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.16)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    textAlign: 'center'
                  }}>
                    ⏳ Checking Attendance Status...
                  </div>
                ) : (!myStatus?.checkedIn && (myStatus?.checkedOut || myStatus?.todayRecord?.checkOutAt)) ? (
                  <div
                    style={{
                      padding: '12px 18px',
                      borderRadius: '10px',
                      border: '1px solid rgba(148, 163, 184, 0.45)',
                      background: 'rgba(255, 255, 255, 0.12)',
                      color: '#cbd5e1',
                      fontWeight: 800,
                      fontSize: '0.92rem',
                      textAlign: 'center',
                      cursor: 'not-allowed'
                    }}
                  >
                    ✓ Checked Out for Today
                  </div>
                ) : !myStatus?.checkedIn ? (
                  (() => {
                    const accessDenied = myStatus && myStatus.canAccessAttendance === false;
                    const lockInfo = myStatus?.autoLogoutLock;
                    const isLockedOut = Boolean(lockInfo?.isLocked && !lockInfo?.canCheckInNow);
                    const isHalfReady = Boolean(lockInfo?.isLocked && lockInfo?.canCheckInNow);
                    return (
                      <button
                        type="button"
                        disabled={actionLoading || accessDenied}
                        onClick={() => {
                          if (accessDenied) return;
                          if (isLockedOut) setUnlockModalOpen(true);
                          else handleCheckIn();
                        }}
                        style={{
                          padding: '12px 18px',
                          borderRadius: '10px',
                          border: (accessDenied || isLockedOut) ? '1.5px solid #fca5a5' : 'none',
                          background: (accessDenied || isLockedOut) ? '#fef2f2' : '#22c55e',
                          color: (accessDenied || isLockedOut) ? '#b91c1c' : '#052e16',
                          fontWeight: 900,
                          fontSize: (accessDenied || isLockedOut) ? '0.86rem' : '0.96rem',
                          cursor: accessDenied ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          boxShadow: (accessDenied || isLockedOut) ? 'none' : '0 4px 14px rgba(34, 197, 94, 0.4)'
                        }}
                      >
                        {(accessDenied || isLockedOut) ? <Lock size={17} /> : <LogIn size={18} />}
                        {actionLoading
                          ? 'Marking...'
                          : accessDenied
                            ? '🔒 Attendance Access Disabled by Admin'
                            : isLockedOut
                              ? (lockInfo?.unlockRequest?.status === 'approved'
                                ? '⏳ Approved • Opens at 1:00 PM IST'
                                : '🔒 Check-In Locked • Upload Letter & Email')
                              : isHalfReady
                                ? '🟡 Half-Day Check In Now (Unlocked)'
                                : 'Login / Check In Now'}
                      </button>
                    );
                  })()
                ) : (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleCheckOut}
                    style={{
                      padding: '12px 18px',
                      borderRadius: '10px',
                      border: (myStatus?.reportRequired && !myStatus?.todayReportSubmitted) ? '1.5px solid #fbbf24' : 'none',
                      background: (myStatus?.reportRequired && !myStatus?.todayReportSubmitted) ? '#fffbeb' : '#ef4444',
                      color: (myStatus?.reportRequired && !myStatus?.todayReportSubmitted) ? '#b45309' : '#ffffff',
                      fontWeight: 900,
                      fontSize: '0.92rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)'
                    }}
                  >
                    <LogOut size={18} />
                    {actionLoading
                      ? 'Saving...'
                      : (myStatus?.reportRequired && !myStatus?.todayReportSubmitted)
                        ? `🔒 Submit ${myStatus?.requiredReportType || 'Daily Report'} to Check Out`
                        : 'Logout / Check Out Now'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {!myStatus?.checkedIn && !myStatus?.checkedOut && !myStatus?.todayRecord?.checkOutAt && myStatus?.autoLogoutLock?.isLocked && (
            <div style={{
              marginBottom: '1.25rem',
              padding: '14px 16px',
              borderRadius: '14px',
              background: myStatus.autoLogoutLock.canCheckInNow ? '#ecfdf5' : '#fef2f2',
              border: `1.5px solid ${myStatus.autoLogoutLock.canCheckInNow ? '#86efac' : '#fca5a5'}`,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px'
            }}>
              <div style={{ flex: '1 1 280px' }}>
                <div style={{ fontWeight: 900, fontSize: '0.92rem', color: myStatus.autoLogoutLock.canCheckInNow ? '#065f46' : '#991b1b' }}>
                  {myStatus.autoLogoutLock.canCheckInNow
                    ? '✅ Half-Day Check-In Unlocked (After 1:00 PM IST)'
                    : `🔒 Attendance Locked (Auto-Logged Out at 9:00 PM on ${myStatus.autoLogoutLock.autoLogoutDate})`}
                </div>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginTop: '4px' }}>
                  {myStatus.autoLogoutLock.lockReason}
                </div>
              </div>
              {!myStatus.autoLogoutLock.canCheckInNow && (
                <button
                  type="button"
                  onClick={() => setUnlockModalOpen(true)}
                  style={{
                    padding: '9px 14px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#dc2626',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer'
                  }}
                >
                  {(!myStatus.autoLogoutLock.unlockRequest || myStatus.autoLogoutLock.unlockRequest.status === 'rejected')
                    ? '📤 Upload Signed Letter & Email Proof'
                    : '👁️ View Approval Progress'}
                </button>
              )}
            </div>
          )}

          {/* Monthly KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
            <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 700 }}>Present Days</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#065f46' }}>{myStatus?.summary?.presentDays || 0}</div>
            </div>
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 700 }}>Half Days</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#92400e' }}>{myStatus?.summary?.halfDays || 0}</div>
            </div>
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#1d4ed8', fontWeight: 700 }}>Total Hours ({selectedMonth})</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1e3a8a' }}>{formatDuration(myStatus?.summary?.totalMinutesMonth)}</div>
            </div>
            <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '12px', padding: '1rem', cursor: 'pointer' }} onClick={() => setSection('salary')}>
              <div style={{ fontSize: '0.78rem', color: '#6d28d9', fontWeight: 700 }}>Est. Net Salary ({selectedMonth})</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#4c1d95' }}>₹{(mySalaryRecord?.netSalary || 0).toLocaleString('en-IN')}</div>
            </div>
          </div>

          {/* Attendance Table */}
          <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, color: '#0f172a' }}>
              Daily Login / Logout Log ({selectedMonth})
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 12px', width: '56px' }}>S.No</th>
                    <th style={{ padding: '10px 12px' }}>Date</th>
                    <th style={{ padding: '10px 12px' }}>Login Time</th>
                    <th style={{ padding: '10px 12px' }}>Logout Time</th>
                    <th style={{ padding: '10px 12px' }}>Break &amp; Lunch</th>
                    <th style={{ padding: '10px 12px' }}>Hours Worked</th>
                    <th style={{ padding: '10px 12px' }}>Mode</th>
                    <th style={{ padding: '10px 12px' }}>Photo & GPS</th>
                    <th style={{ padding: '10px 12px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(myStatus?.records || []).length === 0 ? (
                    <tr><td colSpan={9} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No attendance logs found for {selectedMonth}. Click Login / Check In above!</td></tr>
                  ) : (
                    (myStatus?.records || []).map((rec, idx) => (
                      <tr key={rec.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>{rec.date}</td>
                        <td style={{ padding: '10px 12px', color: '#15803d', fontWeight: 600 }}>{formatIstTime(rec.checkInAt)}</td>
                        <td style={{ padding: '10px 12px', color: '#dc2626', fontWeight: 600 }}>{formatIstTime(rec.checkOutAt)}</td>
                        <td style={{ padding: '10px 12px' }}>{renderBreakLunchCell(rec.breaks, rec.activeBreak?.startAt ? rec.activeBreak : null)}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 700 }}>{formatDuration(rec.totalMinutes)}</td>
                        <td style={{ padding: '10px 12px', color: '#475569' }}>{rec.workMode || 'Office'}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            {rec.checkInPhotoUrl && (
                              <img
                                src={rec.checkInPhotoUrl.startsWith('http') || rec.checkInPhotoUrl.startsWith('data:') ? rec.checkInPhotoUrl : `${API_URL}${rec.checkInPhotoUrl}`}
                                alt="In"
                                onClick={() => setProofModal({ title: `Check-In Proof • ${rec.date}`, photoUrl: rec.checkInPhotoUrl, time: formatIstTime(rec.checkInAt), lat: rec.checkInLat, lng: rec.checkInLng, address: rec.checkInAddress })}
                                style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover', cursor: 'pointer', border: '2px solid #22c55e' }}
                                title="View Login Selfie & GPS"
                              />
                            )}
                            {rec.checkOutPhotoUrl && (
                              <img
                                src={rec.checkOutPhotoUrl.startsWith('http') || rec.checkOutPhotoUrl.startsWith('data:') ? rec.checkOutPhotoUrl : `${API_URL}${rec.checkOutPhotoUrl}`}
                                alt="Out"
                                onClick={() => setProofModal({ title: `Check-Out Proof • ${rec.date}`, photoUrl: rec.checkOutPhotoUrl, time: formatIstTime(rec.checkOutAt), lat: rec.checkOutLat, lng: rec.checkOutLng, address: rec.checkOutAddress })}
                                style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover', cursor: 'pointer', border: '2px solid #ef4444' }}
                                title="View Logout Selfie & GPS"
                              />
                            )}
                            {rec.checkInLat !== null && rec.checkInLat !== undefined && (
                              <a href={`https://www.google.com/maps?q=${rec.checkInLat},${rec.checkInLng}`} target="_blank" rel="noreferrer" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}>📍 Map</a>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '10px 12px' }}>{renderBadge(rec.status || 'Present')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================
          HR PERSONAL VIEW: SALARY CALCULATION
         ======================================================= */}
      {!isAdminOrBm && section === 'salary' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>Calculating salary breakdown...</div>
          ) : !mySalaryRecord ? (
            <div style={{ padding: '2rem', textAlign: 'center', background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', color: '#64748b' }}>
              No salary data available for {selectedMonth}.
            </div>
          ) : (
            <>
              <div style={{
                background: 'linear-gradient(135deg, #064e3b 0%, #059669 100%)',
                borderRadius: '16px',
                padding: '1.5rem',
                color: '#ffffff',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '16px'
              }}>
                <div>
                  <div style={{ fontSize: '0.82rem', color: '#a7f3d0', fontWeight: 700, textTransform: 'uppercase' }}>
                    Net Payable Salary • {selectedMonth}
                  </div>
                  <div style={{ fontSize: '2.35rem', fontWeight: 900, marginTop: '4px' }}>
                    ₹{mySalaryRecord.netSalary.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#d1fae5', marginTop: '4px' }}>
                    Base Salary: ₹{mySalaryRecord.baseSalary.toLocaleString('en-IN')} / {mySalaryRecord.workingDays} Days • Present: {mySalaryRecord.effectiveDays} Days
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  {renderBadge(mySalaryRecord.status)}
                  {mySalaryRecord.paidAt && (
                    <div style={{ fontSize: '0.78rem', color: '#d1fae5', marginTop: '6px' }}>
                      Paid on {new Date(mySalaryRecord.paidAt).toLocaleDateString('en-IN')} {mySalaryRecord.paymentMode ? `(${mySalaryRecord.paymentMode})` : ''}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1.25rem' }}>
                <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                  Detailed Salary Breakdown ({selectedMonth})
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>Monthly Base Salary</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>₹{mySalaryRecord.baseSalary.toLocaleString('en-IN')}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Per-day rate: ₹{mySalaryRecord.perDayRate.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{ padding: '12px', background: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                    <div style={{ fontSize: '0.76rem', color: '#1d4ed8', fontWeight: 700 }}>Attendance Prorated Base</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a' }}>₹{mySalaryRecord.proratedBaseSalary.toLocaleString('en-IN')}</div>
                    <div style={{ fontSize: '0.74rem', color: '#3b82f6' }}>{mySalaryRecord.presentDays} Full + {mySalaryRecord.halfDays} Half / {mySalaryRecord.workingDays} days</div>
                  </div>
                  <div style={{ padding: '12px', background: '#ecfdf5', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                    <div style={{ fontSize: '0.76rem', color: '#047857', fontWeight: 700 }}>
                      Earned Incentives ({mySalaryRecord.closedAppsCount} Closed)
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#065f46' }}>+ ₹{mySalaryRecord.earnedIncentives.toLocaleString('en-IN')}</div>
                    <div style={{ fontSize: '0.74rem', color: '#059669' }}>
                      {mySalaryRecord.hrPayType === 'salary'
                        ? 'Salary HR Mode (No closer incentives from switch date)'
                        : `From Joined / Closed candidates in ${selectedMonth}`}
                    </div>
                  </div>
                  <div style={{ padding: '12px', background: '#fefce8', borderRadius: '10px', border: '1px solid #fde047' }}>
                    <div style={{ fontSize: '0.76rem', color: '#a16207', fontWeight: 700 }}>Bonus & Deductions</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                      +₹{mySalaryRecord.bonus.toLocaleString('en-IN')} / -₹{mySalaryRecord.deductions.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#854d0e' }}>{mySalaryRecord.deductionReason || 'No deductions'}</div>
                  </div>
                </div>
                {mySalaryRecord.baseSalary === 0 && (
                  <div style={{ marginTop: '1rem', padding: '10px 14px', borderRadius: '10px', background: '#fff7ed', border: '1px solid #fed7aa', color: '#c2410c', fontSize: '0.84rem', fontWeight: 600 }}>
                    ℹ️ Your Monthly Base Salary is not set yet. Ask Admin or Branch Manager to configure your Base Salary.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* =======================================================
          ADMIN / BRANCH MANAGER VIEW: ATTENDANCE
         ======================================================= */}
      {isAdminOrBm && section === 'attendance' && (
        <div>
          <UnlockApprovalsPanel
            API_URL={API_URL}
            requests={unlockRequests}
            userRole={userRole}
            currentUser={currentUser}
            showToast={(msg, type = 'success') => showToast(type, msg)}
            onRefresh={loadData}
            onOpenProof={setProofModal}
          />

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>Total HRs</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a' }}>{attListData.stats?.totalHrs || 0}</div>
            </div>
            <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 700 }}>{selectedDate ? `Logged In (${selectedDate})` : 'Logged In Today'}</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#065f46' }}>{attListData.stats?.checkedInToday || 0}</div>
            </div>
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#1d4ed8', fontWeight: 700 }}>{selectedDate ? `Logged Out (${selectedDate})` : 'Logged Out Today'}</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1e3a8a' }}>{attListData.stats?.checkedOutToday || 0}</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>{selectedDate ? `Not Logged In (${selectedDate})` : 'Not Logged In Today'}</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#334155' }}>{attListData.stats?.notLoggedInToday || 0}</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Search HR name, code, date..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
              />
            </div>
            <select
              value={selectedHrFilter}
              onChange={(e) => setSelectedHrFilter(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem', fontWeight: 700, background: '#fff', maxWidth: '220px' }}
              title="Filter by Employee Name"
            >
              <option value="all">👤 All Names ({nameFilterOptions.length})</option>
              {nameFilterOptions.map((h) => (
                <option key={h.hrId} value={h.hrId}>
                  {h.name}{h.referralCode ? ` (${h.referralCode})` : ''}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem', fontWeight: 700, background: '#fff' }}
              title="Filter by Status"
            >
              <option value="all">📌 All Status</option>
              <option value="Checked In">🟢 Checked In</option>
              <option value="Checked Out">🔵 Checked Out</option>
              <option value="Not Logged In">⚪ Not Logged In</option>
              <option value="Present">✅ Present</option>
              <option value="Half Day">🟡 Half Day</option>
              <option value="Absent">🔴 Absent</option>
              <option value="Auto-Logout">⏰ 9 PM Auto-Logout</option>
            </select>
            <select
              value={roleGroupFilter}
              onChange={(e) => setRoleGroupFilter(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem', fontWeight: 700, background: '#fff' }}
            >
              <option value="all">👥 All Roles</option>
              <option value="hr">🏢 HR Team</option>
              <option value="tl">⭐ Team Leaders</option>
              <option value="managers">👔 Managers &amp; Branch Admins</option>
              <option value="ops">🛡️ Ops &amp; Security</option>
              <option value="it">💻 IT Team</option>
            </select>
            {!lockedBranch && (
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem', fontWeight: 600 }}
              >
                <option value="all">All Branches</option>
                {branches.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            )}
            {(selectedDate || selectedHrFilter !== 'all' || statusFilter !== 'all' || searchQuery || roleGroupFilter !== 'all' || (!lockedBranch && branchFilter !== 'all')) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate('');
                  setSelectedHrFilter('all');
                  setStatusFilter('all');
                  setSearchQuery('');
                  setRoleGroupFilter('all');
                  if (!lockedBranch) setBranchFilter('all');
                }}
                style={{
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: '1px solid #fecaca',
                  background: '#fef2f2',
                  color: '#b91c1c',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                ✕ Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setAttViewMode(attViewMode === 'today' ? 'logs' : 'today')}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: '1px solid #2563eb',
                background: '#eff6ff',
                color: '#1d4ed8',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer'
              }}
            >
              {attViewMode === 'today' ? `📋 View All Date Logs (${filteredAttLogs.length})` : '👥 View HR Summary'}
            </button>
            {userRole === 'admin' && (
              <button
                type="button"
                onClick={() => setAccessModalOpen(true)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0f172a',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  cursor: 'pointer'
                }}
              >
                ⚙️ Attendance Access ({attListData.hrSummaries?.length || 0})
              </button>
            )}
          </div>

          {attViewMode === 'today' ? (
            <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '10px 12px', width: '56px' }}>S.No</th>
                      <th style={{ padding: '10px 12px' }}>HR Name</th>
                      <th style={{ padding: '10px 12px' }}>Branch</th>
                      <th style={{ padding: '10px 12px' }}>{selectedDate ? `Status (${selectedDate})` : 'Today Status'}</th>
                      <th style={{ padding: '10px 12px' }}>Login Time</th>
                      <th style={{ padding: '10px 12px' }}>Logout Time</th>
                      <th style={{ padding: '10px 12px' }}>Break &amp; Lunch</th>
                      <th style={{ padding: '10px 12px' }}>Selfie & GPS Proof</th>
                      <th style={{ padding: '10px 12px' }}>Present ({selectedMonth})</th>
                      <th style={{ padding: '10px 12px' }}>Absent ({selectedMonth})</th>
                      <th style={{ padding: '10px 12px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSummaries.length === 0 ? (
                      <tr>
                        <td colSpan={11} style={{ padding: '2.25rem', textAlign: 'center', color: '#64748b' }}>
                          <div style={{ fontWeight: 700, marginBottom: '8px' }}>
                            No employees with Attendance Access found for current filters.
                          </div>
                          {userRole === 'admin' && (
                            <button
                              type="button"
                              onClick={() => setAccessModalOpen(true)}
                              style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
                            >
                              ⚙️ Manage Employee Attendance Access
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredSummaries.map((h, idx) => (
                        <tr key={h.hrId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                          <td style={{ padding: '10px 12px' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{h.name}</div>
                            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                              {h.referralCode || (h.role === 'branch_manager' ? 'Branch Manager' : h.role === 'hr_manager' ? 'HR Manager' : '')}
                              {h.role === 'wfh_hr' ? ' • WFH' : h.role === 'branch_manager' ? ' • 👔 BM' : h.role === 'hr_manager' ? ' • 👑 HR Mgr' : h.role === 'it_team' ? ' • 💻 IT' : ''}
                            </div>
                          </td>
                          <td style={{ padding: '10px 12px' }}>{h.branch || '—'}</td>
                          <td style={{ padding: '10px 12px' }}>{renderBadge(h.todayStatus)}</td>
                          <td style={{ padding: '10px 12px', color: '#15803d', fontWeight: 600 }}>{formatIstTime(h.todayCheckInAt)}</td>
                          <td style={{ padding: '10px 12px', color: '#dc2626', fontWeight: 600 }}>{formatIstTime(h.todayCheckOutAt)}</td>
                          <td style={{ padding: '10px 12px' }}>{renderBreakLunchCell(h.todayBreaks, h.todayActiveBreak)}</td>
                          <td style={{ padding: '10px 12px', minWidth: '170px' }}>
                            {(h.todayCheckInPhotoUrl || h.todayCheckOutPhotoUrl || h.todayCheckInLat !== null) ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {h.todayCheckInPhotoUrl && (
                                    <img
                                      src={h.todayCheckInPhotoUrl.startsWith('http') || h.todayCheckInPhotoUrl.startsWith('data:') ? h.todayCheckInPhotoUrl : `${API_URL}${h.todayCheckInPhotoUrl}`}
                                      alt="Login"
                                      onClick={() => setProofModal({ title: `${h.name} • Login Proof`, photoUrl: h.todayCheckInPhotoUrl, time: formatIstTime(h.todayCheckInAt), lat: h.todayCheckInLat, lng: h.todayCheckInLng, address: h.todayCheckInAddress })}
                                      style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover', cursor: 'pointer', border: '2px solid #22c55e' }}
                                      title="View Login Selfie & GPS"
                                    />
                                  )}
                                  {h.todayCheckOutPhotoUrl && (
                                    <img
                                      src={h.todayCheckOutPhotoUrl.startsWith('http') || h.todayCheckOutPhotoUrl.startsWith('data:') ? h.todayCheckOutPhotoUrl : `${API_URL}${h.todayCheckOutPhotoUrl}`}
                                      alt="Logout"
                                      onClick={() => setProofModal({ title: `${h.name} • Logout Proof`, photoUrl: h.todayCheckOutPhotoUrl, time: formatIstTime(h.todayCheckOutAt), lat: h.todayCheckOutLat, lng: h.todayCheckOutLng, address: h.todayCheckOutAddress })}
                                      style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover', cursor: 'pointer', border: '2px solid #ef4444' }}
                                      title="View Logout Selfie & GPS"
                                    />
                                  )}
                                  {h.todayCheckInLat !== null && h.todayCheckInLat !== undefined && (
                                    <a
                                      href={`https://www.google.com/maps?q=${h.todayCheckInLat},${h.todayCheckInLng}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{ padding: '3px 7px', borderRadius: '6px', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.72rem', fontWeight: 700, textDecoration: 'none', border: '1px solid #bfdbfe' }}
                                    >
                                      📍 Map
                                    </a>
                                  )}
                                </div>
                                {h.todayCheckInAddress && (
                                  <div style={{ fontSize: '0.7rem', color: '#475569', maxWidth: '185px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={h.todayCheckInAddress}>
                                    {h.todayCheckInAddress}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span style={{ color: '#cbd5e1', fontSize: '0.78rem' }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: '10px 12px', fontWeight: 700 }}>{h.effectiveDays} days</td>
                          <td style={{ padding: '10px 12px', fontWeight: 700, color: (h.absentDays || 0) > 0 ? '#dc2626' : '#64748b' }}>{h.absentDays || 0} days</td>
                          <td style={{ padding: '10px 12px' }}>
                            <button
                              type="button"
                              onClick={() => setManualAttModal({
                                hrId: h.hrId,
                                hrName: h.name,
                                date: attListData.todayDate || getTodayDateIst(),
                                status: h.todayStatus === 'Not Logged In' ? 'Present' : (h.todayStatus === 'Checked In' || h.todayStatus === 'Checked Out' ? 'Present' : h.todayStatus),
                                note: ''
                              })}
                              style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              ✏️ Mark / Edit
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '10px 12px', width: '56px' }}>S.No</th>
                      <th style={{ padding: '10px 12px' }}>Date</th>
                      <th style={{ padding: '10px 12px' }}>HR Name</th>
                      <th style={{ padding: '10px 12px' }}>Branch</th>
                      <th style={{ padding: '10px 12px' }}>Login Time</th>
                      <th style={{ padding: '10px 12px' }}>Logout Time</th>
                      <th style={{ padding: '10px 12px' }}>Break &amp; Lunch</th>
                      <th style={{ padding: '10px 12px' }}>Selfie & GPS Proof</th>
                      <th style={{ padding: '10px 12px' }}>Duration</th>
                      <th style={{ padding: '10px 12px' }}>Status</th>
                      <th style={{ padding: '10px 12px' }}>Edit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAttLogs.length === 0 ? (
                      <tr><td colSpan={11} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No date logs found.</td></tr>
                    ) : (
                      filteredAttLogs.map((r, idx) => (
                        <tr key={r.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 700 }}>{r.date}</td>
                          <td style={{ padding: '10px 12px' }}>
                            <div style={{ fontWeight: 700 }}>{r.hrName}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{r.referralCode}</div>
                          </td>
                          <td style={{ padding: '10px 12px' }}>{r.branch || '—'}</td>
                          <td style={{ padding: '10px 12px', color: '#15803d', fontWeight: 600 }}>{formatIstTime(r.checkInAt)}</td>
                          <td style={{ padding: '10px 12px', color: '#dc2626', fontWeight: 600 }}>{formatIstTime(r.checkOutAt)}</td>
                          <td style={{ padding: '10px 12px' }}>{renderBreakLunchCell(r.breaks, r.activeBreak?.startAt ? r.activeBreak : null)}</td>
                          <td style={{ padding: '10px 12px', minWidth: '150px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {r.checkInPhotoUrl && (
                                <img
                                  src={r.checkInPhotoUrl.startsWith('http') || r.checkInPhotoUrl.startsWith('data:') ? r.checkInPhotoUrl : `${API_URL}${r.checkInPhotoUrl}`}
                                  alt="In"
                                  onClick={() => setProofModal({ title: `${r.hrName} • ${r.date} Login`, photoUrl: r.checkInPhotoUrl, time: formatIstTime(r.checkInAt), lat: r.checkInLat, lng: r.checkInLng, address: r.checkInAddress })}
                                  style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover', cursor: 'pointer', border: '2px solid #22c55e' }}
                                />
                              )}
                              {r.checkOutPhotoUrl && (
                                <img
                                  src={r.checkOutPhotoUrl.startsWith('http') || r.checkOutPhotoUrl.startsWith('data:') ? r.checkOutPhotoUrl : `${API_URL}${r.checkOutPhotoUrl}`}
                                  alt="Out"
                                  onClick={() => setProofModal({ title: `${r.hrName} • ${r.date} Logout`, photoUrl: r.checkOutPhotoUrl, time: formatIstTime(r.checkOutAt), lat: r.checkOutLat, lng: r.checkOutLng, address: r.checkOutAddress })}
                                  style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover', cursor: 'pointer', border: '2px solid #ef4444' }}
                                />
                              )}
                              {r.checkInLat !== null && r.checkInLat !== undefined && (
                                <a href={`https://www.google.com/maps?q=${r.checkInLat},${r.checkInLng}`} target="_blank" rel="noreferrer" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2563eb' }}>📍 Map</a>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '10px 12px', fontWeight: 700 }}>{formatDuration(r.totalMinutes)}</td>
                          <td style={{ padding: '10px 12px' }}>{renderBadge(r.status || 'Present')}</td>
                          <td style={{ padding: '10px 12px' }}>
                            <button
                              type="button"
                              onClick={() => setManualAttModal({ hrId: r.hrId, hrName: r.hrName, date: r.date, status: r.status || 'Present', note: r.note || '' })}
                              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.74rem', cursor: 'pointer' }}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =======================================================
          ADMIN / BRANCH MANAGER VIEW: SALARY & PAYROLL
         ======================================================= */}
      {isAdminOrBm && section === 'salary' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px', marginBottom: '1.25rem' }}>
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>Total Monthly Base</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a' }}>₹{(salaryData.summary?.totalBaseSalary || 0).toLocaleString('en-IN')}</div>
            </div>
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.76rem', color: '#1d4ed8', fontWeight: 700 }}>Attendance Prorated Base</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#1e3a8a' }}>₹{(salaryData.summary?.totalProratedBase || 0).toLocaleString('en-IN')}</div>
            </div>
            <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.76rem', color: '#047857', fontWeight: 700 }}>Earned Incentives</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#065f46' }}>₹{(salaryData.summary?.totalIncentives || 0).toLocaleString('en-IN')}</div>
            </div>
            <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.76rem', color: '#6d28d9', fontWeight: 700 }}>Total Net Payroll ({selectedMonth})</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#4c1d95' }}>₹{(salaryData.summary?.totalNetSalary || 0).toLocaleString('en-IN')}</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '1rem', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
              placeholder="Search HR name, referral code, branch..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
            />
          </div>
          <select
            value={selectedHrFilter}
            onChange={(e) => setSelectedHrFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem', fontWeight: 700, background: '#fff', maxWidth: '220px' }}
            title="Filter by Employee Name"
          >
            <option value="all">👤 All Names ({nameFilterOptions.length})</option>
            {nameFilterOptions.map((h) => (
              <option key={h.hrId} value={h.hrId}>
                {h.name}{h.referralCode ? ` (${h.referralCode})` : ''}
              </option>
            ))}
          </select>
          <select
            value={roleGroupFilter}
            onChange={(e) => setRoleGroupFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem', fontWeight: 700, background: '#fff' }}
          >
            <option value="all">👥 All Roles</option>
            <option value="hr">🏢 HR Team</option>
            <option value="tl">⭐ Team Leaders</option>
            <option value="managers">👔 Managers &amp; Branch Admins</option>
            <option value="ops">🛡️ Ops &amp; Security</option>
            <option value="it">💻 IT Team</option>
          </select>
          {!lockedBranch && (
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem', fontWeight: 600 }}
            >
              <option value="all">All Branches</option>
              {branches.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          )}
          {(selectedHrFilter !== 'all' || searchQuery || roleGroupFilter !== 'all' || (!lockedBranch && branchFilter !== 'all')) && (
            <button
              type="button"
              onClick={() => {
                setSelectedHrFilter('all');
                setSearchQuery('');
                setRoleGroupFilter('all');
                if (!lockedBranch) setBranchFilter('all');
              }}
              style={{
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid #fecaca',
                background: '#fef2f2',
                color: '#b91c1c',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              ✕ Reset Filters
              </button>
            )}
          </div>

          <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 12px', width: '52px' }}>S.No</th>
                    <th style={{ padding: '10px 12px' }}>HR Details</th>
                    <th style={{ padding: '10px 12px' }}>Base Salary</th>
                    <th style={{ padding: '10px 12px' }}>Present / Days</th>
                    <th style={{ padding: '10px 12px' }}>Prorated Base</th>
                    <th style={{ padding: '10px 12px' }}>Incentives</th>
                    <th style={{ padding: '10px 12px' }}>Bonus / Ded</th>
                    <th style={{ padding: '10px 12px' }}>Net Salary</th>
                    <th style={{ padding: '10px 12px' }}>Status</th>
                    <th style={{ padding: '10px 12px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSalaries.length === 0 ? (
                    <tr><td colSpan={10} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No HR payroll records found.</td></tr>
                  ) : (
                    filteredSalaries.map((r, idx) => (
                      <tr key={r.hrId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.hrName}</div>
                          <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                            {r.referralCode} • {r.branch || 'N/A'} {r.hrRole === 'wfh_hr' ? '(WFH)' : ''}{' '}
                            {r.hrPayType === 'salary' ? '• 💰 Salary HR' : '• 🎓 Training HR'}
                          </div>
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 700 }}>₹{r.baseSalary.toLocaleString('en-IN')}</td>
                        <td style={{ padding: '10px 12px' }}>{r.effectiveDays} / {r.workingDays}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 600, color: '#1d4ed8' }}>₹{r.proratedBaseSalary.toLocaleString('en-IN')}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 600, color: '#059669' }}>
                          ₹{r.earnedIncentives.toLocaleString('en-IN')}
                          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{r.closedAppsCount} closed</div>
                        </td>
                        <td style={{ padding: '10px 12px', fontSize: '0.78rem' }}>
                          <span style={{ color: '#059669', fontWeight: 700 }}>+₹{r.bonus}</span> / <span style={{ color: '#dc2626', fontWeight: 700 }}>-₹{r.deductions}</span>
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 900, color: '#0f172a', fontSize: '0.96rem' }}>
                          ₹{r.netSalary.toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '10px 12px' }}>{renderBadge(r.status)}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <button
                            type="button"
                            onClick={() => setEditingSalary({ ...r })}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '8px',
                              border: '1px solid #2563eb',
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              fontWeight: 700,
                              fontSize: '0.76rem',
                              cursor: 'pointer'
                            }}
                          >
                            ⚙️ Configure / Pay
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL ATTENDANCE MODAL (Admin / BM) */}
      {manualAttModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '420px', width: '100%', padding: '1.5rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>Mark / Edit Attendance</h3>
              <button type="button" onClick={() => setManualAttModal(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveManualAttendance} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>HR Name</div>
                <div style={{ fontWeight: 800, color: '#0f172a' }}>{manualAttModal.hrName}</div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '4px' }}>Date</label>
                <input
                  type="date"
                  value={manualAttModal.date}
                  onChange={(e) => setManualAttModal({ ...manualAttModal, date: e.target.value })}
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '4px' }}>Attendance Status</label>
                <select
                  value={manualAttModal.status}
                  onChange={(e) => setManualAttModal({ ...manualAttModal, status: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                >
                  <option value="Present">Present (1.0 day)</option>
                  <option value="Half Day">Half Day (0.5 day)</option>
                  <option value="Absent">Absent (0 days)</option>
                  <option value="Leave">Leave</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '4px' }}>Note</label>
                <input
                  type="text"
                  value={manualAttModal.note || ''}
                  onChange={(e) => setManualAttModal({ ...manualAttModal, note: e.target.value })}
                  placeholder="Optional remark..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <button
                type="submit"
                disabled={actionLoading}
                style={{ padding: '10px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
              >
                {actionLoading ? 'Saving...' : 'Save Attendance'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SALARY CONFIGURE / PAY MODAL (Admin / BM) */}
      {editingSalary && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '520px', width: '100%', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>Salary Payroll • {editingSalary.hrName}</h3>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Month: {editingSalary.month} • {editingSalary.referralCode}</div>
              </div>
              <button type="button" onClick={() => setEditingSalary(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveSalary} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Monthly Base Salary (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingSalary.baseSalary}
                    onChange={(e) => setEditingSalary({ ...editingSalary, baseSalary: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>
                    <span>Calendar Days ({editingSalary.month})</span>
                    <span style={{ fontSize: '0.7rem', background: '#ecfdf5', color: '#047857', padding: '1px 6px', borderRadius: '6px' }}>
                      Auto ({getCalendarDaysInMonth(editingSalary.month)}d)
                    </span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={editingSalary.workingDays}
                    onChange={(e) => setEditingSalary({ ...editingSalary, workingDays: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700, background: '#f8fafc' }}
                  />
                </div>
              </div>

              <div style={{ padding: '10px 12px', background: '#eff6ff', borderRadius: '10px', fontSize: '0.82rem', color: '#1e3a8a', fontWeight: 600 }}>
                Attendance: <strong>{editingSalary.presentDays} Present</strong>, <strong>{editingSalary.halfDays} Half</strong> → Prorated Base: <strong>₹{editModalProrated.toLocaleString('en-IN')}</strong>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Incentives (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingSalary.earnedIncentives}
                    onChange={(e) => setEditingSalary({ ...editingSalary, earnedIncentives: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Bonus (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingSalary.bonus}
                    onChange={(e) => setEditingSalary({ ...editingSalary, bonus: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Deductions (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingSalary.deductions}
                    onChange={(e) => setEditingSalary({ ...editingSalary, deductions: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Deduction Reason / Notes</label>
                <input
                  type="text"
                  value={editingSalary.deductionReason || ''}
                  onChange={(e) => setEditingSalary({ ...editingSalary, deductionReason: e.target.value })}
                  placeholder="e.g. Salary advance, late penalty..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Payout Status</label>
                  <select
                    value={editingSalary.status}
                    onChange={(e) => setEditingSalary({ ...editingSalary, status: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Payment Mode / Ref</label>
                  <input
                    type="text"
                    value={editingSalary.paymentMode || ''}
                    onChange={(e) => setEditingSalary({ ...editingSalary, paymentMode: e.target.value })}
                    placeholder="UPI / Bank Transfer / Ref"
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ padding: '12px', background: '#ecfdf5', borderRadius: '10px', border: '1px solid #a7f3d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, color: '#065f46' }}>Calculated Net Salary:</span>
                <span style={{ fontSize: '1.35rem', fontWeight: 900, color: '#047857' }}>₹{editModalPreviewNet.toLocaleString('en-IN')}</span>
              </div>

              <button
                type="submit"
                disabled={savingSalary}
                style={{ padding: '11px', borderRadius: '10px', border: 'none', background: '#059669', color: '#fff', fontWeight: 800, cursor: 'pointer', fontSize: '0.95rem' }}
              >
                {savingSalary ? 'Saving...' : 'Save Salary Record'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* LIVE GPS SELFIE CAMERA MODAL */}
      {cameraModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.72)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '500px', width: '100%', padding: '1.25rem', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Camera size={20} color="#2563eb" />
                {cameraModal === 'out' ? 'Logout Selfie & GPS Proof' : 'Login Selfie & GPS Proof'}
              </h3>
              <button type="button" onClick={() => { stopCameraStream(); setCameraModal(null); }} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            {/* GPS Status Strip */}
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

            {/* Camera Preview or Captured Stamped Image */}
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
                    onClick={handleSubmitPunchWithProof}
                    style={{ flex: 2, padding: '11px', borderRadius: '10px', border: 'none', background: cameraModal === 'out' ? '#ef4444' : '#16a34a', color: '#fff', fontWeight: 900, cursor: 'pointer', fontSize: '0.95rem' }}
                  >
                    {actionLoading ? 'Submitting...' : (cameraModal === 'out' ? '✅ Confirm Logout / Check Out' : '✅ Confirm Login / Check In')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADMIN / HR PROOF LIGHTBOX MODAL */}
      {proofModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)', zIndex: 1350, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setProofModal(null)}>
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '520px', width: '100%', padding: '1.25rem', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>{proofModal.title}</h3>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Time: {proofModal.time}</div>
              </div>
              <button type="button" onClick={() => setProofModal(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            {proofModal.photoUrl && (
              <img
                src={proofModal.photoUrl.startsWith('http') || proofModal.photoUrl.startsWith('data:') ? proofModal.photoUrl : `${API_URL}${proofModal.photoUrl}`}
                alt="Attendance GPS Proof"
                style={{ width: '100%', borderRadius: '12px', marginBottom: '10px' }}
              />
            )}
            {(proofModal.address || proofModal.lat !== null) && (
              <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '0.82rem' }}>
                {proofModal.address && <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>📍 {proofModal.address}</div>}
                {proofModal.lat !== null && proofModal.lat !== undefined && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ color: '#475569' }}>Lat {Number(proofModal.lat).toFixed(6)}° • Long {Number(proofModal.lng).toFixed(6)}°</span>
                    <a
                      href={`https://www.google.com/maps?q=${proofModal.lat},${proofModal.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ padding: '5px 10px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: '0.78rem', textDecoration: 'none' }}
                    >
                      🗺️ Open Google Maps
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      <AutoLogoutUnlockModal
        open={unlockModalOpen}
        onClose={() => setUnlockModalOpen(false)}
        API_URL={API_URL}
        currentUser={currentUser}
        autoLogoutLock={myStatus?.autoLogoutLock}
        showToast={(msg, type = 'success') => showToast(type, msg)}
        onSubmitted={loadData}
      />

      <ManageAttendanceAccessModal
        open={accessModalOpen}
        onClose={() => setAccessModalOpen(false)}
        API_URL={API_URL}
        branches={branches}
        showToast={(msg, type = 'success') => showToast(type, msg)}
        onSaved={loadData}
      />
    </div>
  );
}
