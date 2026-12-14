import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, LogOut, Menu, X } from 'lucide-react';

function getNotificationTargetHash(type) {
  if (type === 'attendance_login' || type === 'attendance_logout' || type === 'attendance_break') return '#hr_attendance';
  if (type === 'office_expense') return '#office_expenses';
  if (type === 'it_daily_report') return '#it_team_reports';
  if (type === 'tl_daily_report') return '#tl_reports';
  if (type === 'ad_status_update') return '#ads';
  if (type === 'new_application' || type === 'application_status_update') return '#applications';
  return '#dashboard';
}

function formatNotifTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

export default function AdminNavbar({ API_URL, currentUser, onLogout, toggleSidebar }) {
  const isAdmin = currentUser?.role === 'admin';
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [liveToast, setLiveToast] = useState(null);
  const lastTopIdRef = useRef(null);
  const dropdownRef = useRef(null);

  const fetchNotifications = async (isInitial = false) => {
    if (!isAdmin || !API_URL) return;
    try {
      const res = await fetch(`${API_URL}/api/users/admin-notifications`);
      if (!res.ok) return;
      const json = await res.json();
      const list = Array.isArray(json.notifications) ? json.notifications : [];
      setNotifications(list);
      setUnreadCount(Number(json.unreadCount || 0));

      const top = list[0];
      if (top) {
        if (!isInitial && lastTopIdRef.current && top.id !== lastTopIdRef.current && !top.read) {
          setLiveToast(top);
          if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
            try {
              new window.Notification(top.title || 'FIC RecruitPro Alert', { body: top.body || '' });
            } catch {}
          }
        }
        lastTopIdRef.current = top.id;
      }
    } catch {
      // Ignore transient network errors during background poll
    }
  };

  useEffect(() => {
    if (!isAdmin) return undefined;
    fetchNotifications(true);
    const interval = setInterval(() => fetchNotifications(false), 10000);
    return () => clearInterval(interval);
  }, [isAdmin, API_URL]);

  useEffect(() => {
    if (!liveToast) return undefined;
    const t = setTimeout(() => setLiveToast(null), 6500);
    return () => clearTimeout(t);
  }, [liveToast]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const markRead = async (id = null) => {
    if (!API_URL) return;
    try {
      const res = await fetch(`${API_URL}/api/users/admin-notifications/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(id ? { id } : {}),
      });
      if (res.ok) {
        const json = await res.json();
        setNotifications(Array.isArray(json.notifications) ? json.notifications : []);
        setUnreadCount(Number(json.unreadCount || 0));
      }
    } catch {}
  };

  const handleNotificationClick = (notif) => {
    if (!notif) return;
    if (!notif.read) markRead(notif.id);
    setDropdownOpen(false);
    setLiveToast(null);
    const targetHash = getNotificationTargetHash(notif.type || notif.data?.type);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  };

  return (
    <>
      <nav className="top-nav" style={{ background: '#0f172a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <a href="#" className="brand" style={{ textDecoration: 'none' }}>
            <img
              src="/logo.png"
              alt="Forge India Connect"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid #f59e0b',
                boxShadow: '0 2px 8px rgba(245, 158, 11, 0.3)'
              }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '1.1rem', fontWeight: 800 }}>
                <span style={{ color: '#ffffff' }}>FIC</span>
                <span style={{ color: '#f59e0b' }}>RecruitPro</span>
              </div>
              <span className="brand-subtitle" style={{ fontSize: '0.725rem', color: '#94a3b8', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Admin Management Portal
              </span>
            </div>
          </a>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {currentUser && (
            <>
              {isAdmin && (
                <div ref={dropdownRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !dropdownOpen;
                      setDropdownOpen(next);
                      if (next) fetchNotifications(true);
                    }}
                    style={{
                      position: 'relative',
                      background: dropdownOpen ? 'rgba(245, 158, 11, 0.18)' : 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.16)',
                      color: '#f8fafc',
                      borderRadius: '999px',
                      width: '38px',
                      height: '38px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                    title="Admin Notifications"
                  >
                    <Bell size={18} color={unreadCount > 0 ? '#fbbf24' : '#cbd5e1'} />
                    {unreadCount > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '-4px',
                          right: '-4px',
                          background: '#ef4444',
                          color: '#ffffff',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          minWidth: '18px',
                          height: '18px',
                          borderRadius: '999px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0 4px',
                          border: '2px solid #0f172a',
                        }}
                      >
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {dropdownOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '46px',
                        right: 0,
                        width: '360px',
                        maxWidth: '90vw',
                        maxHeight: '460px',
                        background: '#ffffff',
                        borderRadius: '14px',
                        boxShadow: '0 20px 45px rgba(15, 23, 42, 0.28)',
                        border: '1px solid #e2e8f0',
                        zIndex: 9999,
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <div
                        style={{
                          padding: '12px 14px',
                          background: '#0f172a',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Admin Alerts & Activity</div>
                          <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                            Attendance Login/Logout, Reports & Updates
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={() => markRead(null)}
                              style={{
                                background: 'rgba(255,255,255,0.12)',
                                border: 'none',
                                color: '#fbbf24',
                                borderRadius: '6px',
                                padding: '4px 8px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <CheckCheck size={13} /> Mark all read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDropdownOpen(false)}
                            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>

                      {typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'default' && (
                        <div
                          style={{
                            padding: '8px 14px',
                            background: '#eff6ff',
                            borderBottom: '1px solid #dbeafe',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                          }}
                        >
                          <span style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: 600 }}>
                            Enable desktop popups for live alerts?
                          </span>
                          <button
                            type="button"
                            onClick={() => window.Notification.requestPermission()}
                            style={{
                              background: '#2563eb',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              padding: '4px 8px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Allow
                          </button>
                        </div>
                      )}

                      <div style={{ overflowY: 'auto', maxHeight: '360px' }}>
                        {notifications.length === 0 ? (
                          <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                            No notifications yet. Attendance logins, logouts & reports will appear here automatically.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => handleNotificationClick(n)}
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                padding: '11px 14px',
                                background: n.read ? '#ffffff' : '#fefce8',
                                border: 'none',
                                borderBottom: '1px solid #f1f5f9',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: '10px',
                              }}
                            >
                              <span
                                style={{
                                  width: '8px',
                                  height: '8px',
                                  borderRadius: '50%',
                                  background: n.read ? '#cbd5e1' : '#ef4444',
                                  marginTop: '6px',
                                  flexShrink: 0,
                                }}
                              />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: n.read ? 600 : 700, fontSize: '0.83rem', color: '#0f172a' }}>
                                  {n.title}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px', lineHeight: 1.35 }}>
                                  {n.body}
                                </div>
                                <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '4px' }}>
                                  {formatNotifTime(n.createdAt)}
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div
                className="user-pill"
                style={{
                  userSelect: 'none'
                }}
              >
                <span style={{ fontWeight: 600 }}>{currentUser.name}</span>
                <span style={{ fontSize: '0.75rem', color: '#f59e0b', textTransform: 'capitalize' }}>
                  ({currentUser.role})
                </span>
                <button
                  onClick={onLogout}
                  className="navbar-logout-btn"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    marginLeft: '8px'
                  }}
                  title="Logout"
                >
                  <LogOut size={16} /> <span>Logout</span>
                </button>
              </div>

              <button
                className="mobile-menu-btn"
                onClick={toggleSidebar}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#fff',
                  cursor: 'pointer',
                  padding: '8px',
                  borderRadius: '8px',
                  display: 'none',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title="Toggle Menu"
              >
                <Menu size={22} />
              </button>
            </>
          )}
        </div>
      </nav>

      {isAdmin && liveToast && (
        <div
          onClick={() => handleNotificationClick(liveToast)}
          style={{
            position: 'fixed',
            top: '76px',
            right: '18px',
            width: '340px',
            maxWidth: '92vw',
            background: '#0f172a',
            color: '#ffffff',
            borderRadius: '12px',
            padding: '12px 14px',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.35)',
            border: '1px solid #f59e0b',
            zIndex: 10000,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
          }}
        >
          <Bell size={18} color="#fbbf24" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#fbbf24' }}>{liveToast.title}</div>
            <div style={{ fontSize: '0.78rem', color: '#e2e8f0', marginTop: '2px', lineHeight: 1.35 }}>
              {liveToast.body}
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLiveToast(null);
            }}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </>
  );
}
