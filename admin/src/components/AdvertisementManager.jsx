import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Upload, Eye, EyeOff, Megaphone, Sparkles, X, Calendar, RefreshCw, Video, Image as ImageIcon, Target } from 'lucide-react';
import { uploadToCloudinary } from '../utils/cloudinary';
import MonthlyTargetsManager from './MonthlyTargetsManager';

export default function AdvertisementManager({ API_URL, currentUser }) {
  const [subTab, setSubTab] = useState('ads'); // 'ads' | 'targets'
  const [ads, setAds] = useState([]);
  const [branches, setBranches] = useState(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
  const [branchFilter, setBranchFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAd, setEditingAd] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    badgeText: 'ANNOUNCEMENT',
    mediaType: 'image',
    imageBase64: '',
    imageUrl: '',
    videoUrl: '',
    ctaText: '',
    ctaLink: '',
    isActive: true,
    startDate: '',
    endDate: '',
    targetBranches: [], // empty = All Branches
    priority: 1
  });

  const loadAds = async () => {
    try {
      setLoading(true);
      const [res, bmRes] = await Promise.all([
        fetch(`${API_URL}/api/advertisements`),
        fetch(`${API_URL}/api/users/branch-managers`).catch(() => null)
      ]);
      if (res.ok) {
        const data = await res.json();
        setAds(Array.isArray(data) ? data : []);
      }
      if (bmRes && bmRes.ok) {
        const bms = await bmRes.json();
        if (Array.isArray(bms)) {
          const setB = new Set(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
          bms.forEach((b) => {
            const raw = String(b?.branch || '').trim();
            if (!raw) return;
            if (/bangalore|bengaluru/i.test(raw)) setB.add('Bengaluru');
            else if (/krishnagiri/i.test(raw)) setB.add('Krishnagiri');
            else if (/tirupattur|thirupattur/i.test(raw)) setB.add('Tirupattur');
            else setB.add(raw);
          });
          setBranches(Array.from(setB));
        }
      }
    } catch (err) {
      console.error('Error loading advertisements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAds();
  }, [API_URL]);

  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('http')) return url;
    return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  const openModal = (ad = null) => {
    setErrorMsg('');
    if (ad) {
      setEditingAd(ad);
      setFormData({
        title: ad.title || '',
        description: ad.description || '',
        badgeText: ad.badgeText || 'ANNOUNCEMENT',
        mediaType: ad.videoUrl ? 'video' : (ad.mediaType || 'image'),
        imageBase64: '',
        imageUrl: ad.imageUrl || '',
        videoUrl: ad.videoUrl || '',
        ctaText: ad.ctaText || '',
        ctaLink: ad.ctaLink || '',
        isActive: ad.isActive !== false,
        startDate: ad.startDate || '',
        endDate: ad.endDate || '',
        targetBranches: Array.isArray(ad.targetBranches) ? ad.targetBranches : [],
        priority: ad.priority || 1
      });
    } else {
      setEditingAd(null);
      setFormData({
        title: '',
        description: '',
        badgeText: 'ANNOUNCEMENT',
        mediaType: 'image',
        imageBase64: '',
        imageUrl: '',
        videoUrl: '',
        ctaText: '',
        ctaLink: '',
        isActive: true,
        startDate: '',
        endDate: '',
        targetBranches: [],
        priority: ads.length + 1
      });
    }
    setShowModal(true);
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('Image size must be under 8MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, imageBase64: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleVideoPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 80 * 1024 * 1024) {
      setErrorMsg('Video size must be under 80MB.');
      return;
    }
    setErrorMsg('');
    setVideoUploading(true);
    try {
      const uploaded = await uploadToCloudinary(file);
      const urlStr = typeof uploaded === 'string' ? uploaded : (uploaded?.url || String(uploaded || ''));
      if (!urlStr) throw new Error('Failed to get uploaded video URL.');
      setFormData((prev) => ({ ...prev, mediaType: 'video', videoUrl: urlStr }));
    } catch (err) {
      setErrorMsg(err?.message || 'Video upload failed. You can also paste an MP4 video link below.');
    } finally {
      setVideoUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!formData.title.trim()) {
      setErrorMsg('Title is required.');
      return;
    }
    try {
      setSubmitting(true);
      const editId = editingAd ? (editingAd.id || editingAd._id) : null;
      const url = editId ? `${API_URL}/api/advertisements/${editId}` : `${API_URL}/api/advertisements`;
      const method = editId ? 'PUT' : 'POST';

      if (formData.mediaType === 'video' && !formData.videoUrl.trim()) {
        setErrorMsg('Please upload a video file or paste a Video URL.');
        setSubmitting(false);
        return;
      }

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        badgeText: formData.badgeText.trim() || 'ANNOUNCEMENT',
        mediaType: formData.mediaType || 'image',
        videoUrl: formData.mediaType === 'video' ? formData.videoUrl.trim() : '',
        ctaText: formData.ctaText.trim(),
        ctaLink: formData.ctaLink.trim(),
        isActive: Boolean(formData.isActive),
        startDate: formData.startDate,
        endDate: formData.endDate,
        targetBranches: Array.isArray(formData.targetBranches) ? formData.targetBranches : [],
        priority: Number(formData.priority) || 1,
        createdBy: currentUser?.name || 'Admin'
      };
      if (formData.imageBase64) {
        payload.imageBase64 = formData.imageBase64;
      } else if (formData.imageUrl) {
        payload.imageUrl = formData.imageUrl;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save advertisement.');

      setSuccessMsg(editId ? '✅ Advertisement updated!' : '✅ Advertisement published to HR Portal & HR App!');
      setShowModal(false);
      loadAds();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (ad) => {
    try {
      const adId = ad.id || ad._id;
      const res = await fetch(`${API_URL}/api/advertisements/${adId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !ad.isActive })
      });
      if (res.ok) loadAds();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (ad) => {
    if (!window.confirm(`Delete advertisement "${ad.title}"?`)) return;
    try {
      const adId = ad.id || ad._id;
      const res = await fetch(`${API_URL}/api/advertisements/${adId}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg('🗑️ Advertisement deleted.');
        loadAds();
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const activeCount = ads.filter((a) => a.isActive).length;

  return (
    <div style={{ padding: '0.25rem 0 2rem' }}>
      {/* Top Sub-Tab Switcher: Advertisements | This Month Target */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '1.15rem' }}>
        <button
          type="button"
          onClick={() => setSubTab('ads')}
          style={{
            padding: '10px 18px',
            borderRadius: '12px',
            border: subTab === 'ads' ? '2px solid #2563eb' : '1px solid #cbd5e1',
            background: subTab === 'ads' ? '#eff6ff' : '#ffffff',
            color: subTab === 'ads' ? '#1d4ed8' : '#475569',
            fontWeight: 800,
            fontSize: '0.88rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <Megaphone size={16} /> Advertisements ({ads.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('targets')}
          style={{
            padding: '10px 18px',
            borderRadius: '12px',
            border: subTab === 'targets' ? '2px solid #ea580c' : '1px solid #cbd5e1',
            background: subTab === 'targets' ? '#fff7ed' : '#ffffff',
            color: subTab === 'targets' ? '#c2410c' : '#475569',
            fontWeight: 800,
            fontSize: '0.88rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <Target size={16} /> This Month Target 🎯
        </button>
      </div>

      {subTab === 'targets' ? (
        <MonthlyTargetsManager API_URL={API_URL} currentUser={currentUser} />
      ) : (
        <>
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #4338ca 100%)',
        borderRadius: '18px',
        padding: '1.5rem 1.75rem',
        color: '#ffffff',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: '0 12px 28px rgba(30, 58, 138, 0.25)'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.16)', padding: '4px 10px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 800, marginBottom: '8px' }}>
            <Sparkles size={13} color="#fde047" /> HR PORTAL & HR APP BROADCAST
          </div>
          <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 900, color: '#ffffff' }}>
            HR Advertisements & Daily Morning Popup
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#cbd5e1', maxWidth: '640px' }}>
            Post announcements, offers, or posters here. Every morning HRs see a popup on HR Web & HR App — after closing, it stays visible as a Hero Section Banner on their dashboard.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={loadAds}
            style={{
              background: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#ffffff',
              padding: '10px 14px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => openModal(null)}
            style={{
              background: '#facc15',
              border: 'none',
              color: '#0f172a',
              padding: '10px 18px',
              borderRadius: '10px',
              fontWeight: 900,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(250, 204, 21, 0.35)'
            }}
          >
            <Plus size={17} /> Add Advertisement
          </button>
        </div>
      </div>

      {successMsg && (
        <div style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46', padding: '10px 14px', borderRadius: '10px', fontWeight: 700, fontSize: '0.85rem', marginBottom: '1rem' }}>
          {successMsg}
        </div>
      )}

      {/* Quick Stats */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 18px', minWidth: '150px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Ads</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a' }}>{ads.length}</div>
        </div>
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '12px 18px', minWidth: '150px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>Active on HR Portal</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#065f46' }}>{activeCount}</div>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>Loading advertisements...</div>
      ) : ads.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1.5px dashed #cbd5e1', borderRadius: '16px', padding: '3rem 1.5rem', textAlign: 'center' }}>
          <Megaphone size={36} color="#94a3b8" style={{ marginBottom: '10px' }} />
          <h3 style={{ margin: '0 0 6px', color: '#0f172a', fontWeight: 800 }}>No Advertisements Yet</h3>
          <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: '0.88rem' }}>
            Click "Add Advertisement" to publish a daily morning popup & hero banner for all HRs.
          </p>
          <button
            type="button"
            onClick={() => openModal(null)}
            style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '10px', fontWeight: 800, cursor: 'pointer' }}
          >
            + Create First Advertisement
          </button>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '1rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>Filter Branch:</span>
            {['all', 'All Branches', ...branches].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBranchFilter(b)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '20px',
                  border: branchFilter === b ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                  background: branchFilter === b ? '#eff6ff' : '#ffffff',
                  color: branchFilter === b ? '#1d4ed8' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer'
                }}
              >
                {b === 'all' ? 'All Ads' : b}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '1rem' }}>
          {ads.filter((ad) => {
            if (branchFilter === 'all') return true;
            const targets = Array.isArray(ad.targetBranches) ? ad.targetBranches : [];
            if (branchFilter === 'All Branches') return targets.length === 0;
            return targets.includes(branchFilter);
          }).map((ad) => (
            <div
              key={ad.id || ad._id}
              style={{
                background: '#ffffff',
                border: ad.isActive ? '1.5px solid #bfdbfe' : '1px solid #e2e8f0',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                opacity: ad.isActive ? 1 : 0.72
              }}
            >
              {ad.videoUrl ? (
                <div style={{ width: '100%', height: '175px', background: '#0f172a', position: 'relative', overflow: 'hidden' }}>
                  <video
                    src={resolveImageUrl(ad.videoUrl)}
                    poster={ad.imageUrl ? resolveImageUrl(ad.imageUrl) : undefined}
                    controls
                    preload="metadata"
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', background: '#000' }}
                  />
                  <span style={{
                    position: 'absolute',
                    top: '10px',
                    left: '10px',
                    background: ad.isActive ? '#10b981' : '#64748b',
                    color: '#ffffff',
                    fontSize: '0.68rem',
                    fontWeight: 900,
                    padding: '3px 9px',
                    borderRadius: '999px'
                  }}>
                    {ad.isActive ? '● LIVE' : 'PAUSED'}
                  </span>
                  <span style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: '0.66rem',
                    fontWeight: 900,
                    padding: '3px 9px',
                    borderRadius: '999px'
                  }}>
                    🎬 VIDEO (MUST WATCH)
                  </span>
                </div>
              ) : ad.imageUrl ? (
                <div style={{ width: '100%', height: '165px', background: '#0f172a', position: 'relative', overflow: 'hidden' }}>
                  <img
                    src={resolveImageUrl(ad.imageUrl)}
                    alt={ad.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <span style={{
                    position: 'absolute',
                    top: '10px',
                    left: '10px',
                    background: ad.isActive ? '#10b981' : '#64748b',
                    color: '#ffffff',
                    fontSize: '0.68rem',
                    fontWeight: 900,
                    padding: '3px 9px',
                    borderRadius: '999px'
                  }}>
                    {ad.isActive ? '● LIVE' : 'PAUSED'}
                  </span>
                </div>
              ) : (
                <div style={{
                  width: '100%',
                  height: '90px',
                  background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 16px',
                  color: '#ffffff'
                }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, background: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '999px' }}>
                    {ad.badgeText || 'ANNOUNCEMENT'}
                  </span>
                  <span style={{ fontSize: '0.7rem', fontWeight: 900, background: ad.isActive ? '#10b981' : '#64748b', padding: '3px 9px', borderRadius: '999px' }}>
                    {ad.isActive ? '● LIVE' : 'PAUSED'}
                  </span>
                </div>
              )}

              <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#4338ca', background: '#eef2ff', padding: '2px 8px', borderRadius: '6px' }}>
                    {ad.badgeText || 'ANNOUNCEMENT'}
                  </span>
                  <span style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    color: Array.isArray(ad.targetBranches) && ad.targetBranches.length > 0 ? '#0369a1' : '#047857',
                    background: Array.isArray(ad.targetBranches) && ad.targetBranches.length > 0 ? '#e0f2fe' : '#ecfdf5',
                    padding: '2px 8px',
                    borderRadius: '6px'
                  }}>
                    {Array.isArray(ad.targetBranches) && ad.targetBranches.length > 0
                      ? `📍 ${ad.targetBranches.join(', ')}`
                      : '🌐 All Branches'}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>
                    Priority #{ad.priority || 1}
                  </span>
                </div>

                <h4 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>{ad.title}</h4>
                {ad.description && (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.45 }}>{ad.description}</p>
                )}

                {(ad.startDate || ad.endDate) && (
                  <div style={{ fontSize: '0.72rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                    <Calendar size={12} />
                    <span>{ad.startDate || 'Anytime'} → {ad.endDate || 'No Expiry'}</span>
                  </div>
                )}

                <div style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(ad)}
                    style={{
                      flex: 1,
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: ad.isActive ? '#fef3c7' : '#ecfdf5',
                      color: ad.isActive ? '#92400e' : '#065f46',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px'
                    }}
                  >
                    {ad.isActive ? <><EyeOff size={13} /> Pause</> : <><Eye size={13} /> Activate</>}
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal(ad)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: '1px solid #bfdbfe',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Edit size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ad)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#dc2626',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      cursor: 'pointer'
                    }}
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        </>
      )}

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '580px',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '1.5rem',
              boxShadow: '0 24px 50px rgba(15, 23, 42, 0.35)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#0f172a' }}>
                {editingAd ? 'Edit Advertisement' : 'Create HR Advertisement'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} />
              </button>
            </div>

            {errorMsg && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 12px', borderRadius: '10px', fontSize: '0.82rem', fontWeight: 700, marginBottom: '12px' }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Mega Banking Drive Bonus — Win ₹25,000!"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    Badge / Label
                  </label>
                  <input
                    type="text"
                    value={formData.badgeText}
                    onChange={(e) => setFormData({ ...formData, badgeText: e.target.value })}
                    placeholder="e.g. SPECIAL OFFER"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    Display Priority (1 = First)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '6px' }}>
                  Target Branch(es) 📍 <span style={{ fontWeight: 500, color: '#64748b' }}>(Select specific branch or leave on All Branches)</span>
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, targetBranches: [] }))}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '20px',
                      border: (!formData.targetBranches || formData.targetBranches.length === 0) ? '1.5px solid #059669' : '1px solid #cbd5e1',
                      background: (!formData.targetBranches || formData.targetBranches.length === 0) ? '#ecfdf5' : '#ffffff',
                      color: (!formData.targetBranches || formData.targetBranches.length === 0) ? '#047857' : '#475569',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      cursor: 'pointer'
                    }}
                  >
                    🌐 All Branches
                  </button>
                  {branches.map((b) => {
                    const selected = Array.isArray(formData.targetBranches) && formData.targetBranches.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => {
                          setFormData((p) => {
                            const curr = Array.isArray(p.targetBranches) ? p.targetBranches : [];
                            const next = curr.includes(b) ? curr.filter((x) => x !== b) : [...curr, b];
                            return { ...p, targetBranches: next };
                          });
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '20px',
                          border: selected ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                          background: selected ? '#eff6ff' : '#ffffff',
                          color: selected ? '#1d4ed8' : '#475569',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer'
                        }}
                      >
                        📍 {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                  Message / Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Short announcement details shown on the morning popup & hero banner..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem', resize: 'vertical' }}
                />
              </div>

              {/* Media Type Toggle: Poster Image vs Video */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '6px' }}>
                  Advertisement Type *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, mediaType: 'image' }))}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: formData.mediaType === 'image' ? '2px solid #2563eb' : '1.5px solid #cbd5e1',
                      background: formData.mediaType === 'image' ? '#eff6ff' : '#ffffff',
                      color: formData.mediaType === 'image' ? '#1d4ed8' : '#475569',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <ImageIcon size={16} /> Poster / Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, mediaType: 'video' }))}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: formData.mediaType === 'video' ? '2px solid #dc2626' : '1.5px solid #cbd5e1',
                      background: formData.mediaType === 'video' ? '#fef2f2' : '#ffffff',
                      color: formData.mediaType === 'video' ? '#b91c1c' : '#475569',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <Video size={16} /> Video (Full Watch Popup)
                  </button>
                </div>
              </div>

              {/* Video Upload Section */}
              {formData.mediaType === 'video' && (
                <div style={{ background: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: '12px', padding: '12px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#991b1b', marginBottom: '6px' }}>
                    🎬 Upload Video (MP4 / MOV / WebM — First time HRs MUST watch full video to close popup)
                  </label>
                  <div style={{
                    border: '2px dashed #fca5a5',
                    borderRadius: '10px',
                    padding: '0.9rem',
                    textAlign: 'center',
                    background: '#ffffff',
                    position: 'relative',
                    cursor: videoUploading ? 'wait' : 'pointer',
                    marginBottom: '10px'
                  }}>
                    <input
                      type="file"
                      accept="video/*"
                      disabled={videoUploading}
                      onChange={handleVideoPick}
                      style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                    />
                    {videoUploading ? (
                      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#dc2626', padding: '10px 0' }}>
                        ⏳ Uploading Video to Cloud... Please wait
                      </div>
                    ) : formData.videoUrl ? (
                      <div>
                        <video
                          src={resolveImageUrl(formData.videoUrl)}
                          controls
                          style={{ maxHeight: '170px', width: '100%', borderRadius: '8px', background: '#000', marginBottom: '6px' }}
                        />
                        <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#059669' }}>
                          ✓ Video Ready (Click here to replace)
                        </span>
                      </div>
                    ) : (
                      <div>
                        <Video size={24} color="#dc2626" style={{ margin: '0 auto 6px' }} />
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155' }}>Click to Upload Video File</div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>MP4, MOV, WebM (up to 80MB)</div>
                      </div>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                    placeholder="Or paste direct MP4 / Cloudinary Video URL..."
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #fca5a5', fontSize: '0.82rem', background: '#fff' }}
                  />
                </div>
              )}

              {/* Banner / Poster Upload */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                  {formData.mediaType === 'video' ? 'Video Thumbnail / Cover Poster (Optional)' : 'Banner / Poster Image (Optional)'}
                </label>
                <div style={{
                  border: '2px dashed #cbd5e1',
                  borderRadius: '12px',
                  padding: '1rem',
                  textAlign: 'center',
                  background: '#f8fafc',
                  position: 'relative',
                  cursor: 'pointer'
                }}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                  />
                  {(formData.imageBase64 || formData.imageUrl) ? (
                    <div>
                      <img
                        src={formData.imageBase64 || resolveImageUrl(formData.imageUrl)}
                        alt="Ad Preview"
                        style={{ maxHeight: '150px', maxWidth: '100%', borderRadius: '10px', margin: '0 auto 6px', display: 'block', objectFit: 'contain' }}
                      />
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#059669' }}>✓ Image Selected (Click to replace)</span>
                    </div>
                  ) : (
                    <div>
                      <Upload size={24} color="#64748b" style={{ margin: '0 auto 6px' }} />
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155' }}>Click to Upload Banner / Poster</div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>PNG, JPG, WebP (up to 8MB)</div>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    Start Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                    End Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', cursor: 'pointer', marginTop: '4px' }}>
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  style={{ width: '16px', height: '16px' }}
                />
                Show Active on HR Portal & HR App (Daily Morning Popup + Hero Banner)
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ padding: '10px 16px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || videoUploading}
                  style={{ padding: '10px 22px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer', opacity: (submitting || videoUploading) ? 0.6 : 1 }}
                >
                  {videoUploading ? 'Uploading Video...' : submitting ? 'Saving...' : (editingAd ? 'Update Advertisement' : 'Publish Advertisement')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
