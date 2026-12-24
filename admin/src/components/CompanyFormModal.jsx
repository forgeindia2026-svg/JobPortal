import React, { useState, useEffect } from 'react';
import { X, Upload, Trash2, Image as ImageIcon } from 'lucide-react';

const compressGalleryImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1280;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => resolve(String(ev.target?.result || ''));
      img.src = String(ev.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function CompanyFormModal({ isOpen, onClose, companyToEdit, categories, API_URL, onSaveSuccess }) {
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [logo, setLogo] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [galleryPhotos, setGalleryPhotos] = useState([]);
  const [status, setStatus] = useState('Active');
  const [displayOrder, setDisplayOrder] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (companyToEdit) {
      setCategoryId(companyToEdit.categoryId || '');
      setName(companyToEdit.name || '');
      setLogo(companyToEdit.logo || '');
      setDescription(companyToEdit.description || '');
      setWebsite(companyToEdit.website || '');
      setGalleryPhotos(
        Array.isArray(companyToEdit.galleryPhotos)
          ? companyToEdit.galleryPhotos.map(p => ({ url: p.url || '', caption: p.caption || '' }))
          : []
      );
      setStatus(companyToEdit.status || 'Active');
      setDisplayOrder(companyToEdit.displayOrder !== undefined && companyToEdit.displayOrder !== null ? companyToEdit.displayOrder : 99);
    } else {
      if (categories.length > 0) setCategoryId(categories[0].id);
      setName('');
      setLogo('https://images.unsplash.com/photo-1601597111158-2fceff292cdc?w=200&auto=format&fit=crop&q=80');
      setDescription('');
      setWebsite('');
      setGalleryPhotos([]);
      setStatus('Active');
      setDisplayOrder(99);
    }
  }, [companyToEdit, categories]);

  if (!isOpen) return null;

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const processed = [];
      for (const f of files) {
        const dataUrl = await compressGalleryImageFile(f);
        if (dataUrl) {
          processed.push({ url: dataUrl, caption: '' });
        }
      }
      setGalleryPhotos(prev => [...prev, ...processed]);
    } catch (err) {
      console.error('Failed to process photos:', err);
      setError('Could not read one or more selected images.');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const url = companyToEdit ? `${API_URL}/api/companies/${companyToEdit.id}` : `${API_URL}/api/companies`;
      const method = companyToEdit ? 'PUT' : 'POST';

      const orderNum = displayOrder !== '' && !isNaN(Number(displayOrder)) ? Number(displayOrder) : 99;
      const cleanGallery = (galleryPhotos || [])
        .filter(p => p && String(p.url || '').trim())
        .map(p => ({ url: String(p.url).trim(), caption: String(p.caption || '').trim() }));

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId,
          name,
          logo,
          description,
          website,
          galleryPhotos: cleanGallery,
          status,
          displayOrder: orderNum
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save company');

      if (onSaveSuccess) onSaveSuccess(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '660px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{companyToEdit ? 'Edit Company & About Photos' : 'Add New Company'}</h3>
          <button className="btn-close" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.85rem' }}>{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-select" value={categoryId} onChange={e => setCategoryId(e.target.value)} required>
                <option value="">Select Category</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Company Name *</label>
              <input type="text" className="form-input" placeholder="e.g. Axis Bank, Infosys" required value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Display Order (Priority) *</label>
              <input
                type="number"
                min="1"
                className="form-input"
                placeholder="e.g. 1, 2, 3..."
                value={displayOrder}
                onChange={e => setDisplayOrder(e.target.value)}
                required
              />
              <small style={{ color: '#64748b', fontSize: '0.78rem', marginTop: '4px', display: 'block' }}>
                Lower number appears first on Website & App (e.g., 1 for TATA AIG, 2 for HDFC Bank).
              </small>
            </div>
            <div className="form-group">
              <label className="form-label">Company Logo URL</label>
              <input type="text" className="form-input" placeholder="https://..." value={logo} onChange={e => setLogo(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">About Company (Description)</label>
              <textarea className="form-textarea" rows="4" placeholder="Detailed About Bank / Company overview..." value={description} onChange={e => setDescription(e.target.value)}></textarea>
            </div>

            {/* Bank About Gallery Photos & Captions */}
            <div style={{ background: '#f8fafc', border: '1.5px dashed #cbd5e1', borderRadius: '10px', padding: '0.9rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '0.75rem' }}>
                <div>
                  <label className="form-label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px', color: '#0f172a', fontWeight: 800 }}>
                    <ImageIcon size={16} color="#2563eb" /> About Bank Photos &amp; Captions ({galleryPhotos.length})
                  </label>
                  <small style={{ color: '#64748b', fontSize: '0.75rem' }}>
                    Upload multiple photos + captions (shown under About {name || 'Bank'} on Candidate Web &amp; App)
                  </small>
                </div>
                <label
                  style={{
                    background: '#2563eb',
                    color: '#ffffff',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: uploadingPhotos ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Upload size={14} /> {uploadingPhotos ? 'Loading...' : 'Add Photos'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    style={{ display: 'none' }}
                    disabled={uploadingPhotos}
                  />
                </label>
              </div>

              {galleryPhotos.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '10px' }}>
                  {galleryPhotos.map((photo, idx) => (
                    <div key={idx} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                      <div style={{ position: 'relative', height: '125px', background: '#f1f5f9' }}>
                        <img
                          src={photo.url}
                          alt={photo.caption || `Photo ${idx + 1}`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <button
                          type="button"
                          onClick={() => setGalleryPhotos(prev => prev.filter((_, i) => i !== idx))}
                          title="Remove Photo"
                          style={{
                            position: 'absolute',
                            top: '6px',
                            right: '6px',
                            background: 'rgba(220, 38, 38, 0.9)',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '4px 6px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center'
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div style={{ padding: '6px' }}>
                        <input
                          type="text"
                          className="form-input"
                          placeholder={`Caption for photo #${idx + 1}...`}
                          value={photo.caption}
                          onChange={e => {
                            const val = e.target.value;
                            setGalleryPhotos(prev => prev.map((item, i) => (i === idx ? { ...item, caption: val } : item)));
                          }}
                          style={{ fontSize: '0.78rem', padding: '6px 8px' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Website</label>
              <input type="text" className="form-input" placeholder="https://company.com" value={website} onChange={e => setWebsite(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '1.25rem' }}>
              <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving || uploadingPhotos}>{saving ? 'Saving...' : 'Save Company'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
