import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function AboutBankGallery({
  companyName = '',
  description = '',
  galleryPhotos = [],
  keepTwoColMobile = false
}) {
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  const photos = Array.isArray(galleryPhotos)
    ? galleryPhotos.filter(p => p && p.url)
    : [];
  const cleanDesc = String(description || '').trim();

  if (!cleanDesc && photos.length === 0) return null;

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: keepTwoColMobile ? '1rem' : '1.35rem',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
      }}
    >
      <div
        className={keepTwoColMobile && photos.length > 0 && cleanDesc ? 'elevate-about-grid' : undefined}
        style={
          keepTwoColMobile && photos.length > 0 && cleanDesc
            ? undefined
            : {
                display: 'grid',
                gridTemplateColumns: photos.length > 0 && cleanDesc ? 'repeat(auto-fit, minmax(280px, 1fr))' : '1fr',
                gap: '1.5rem',
                alignItems: 'start'
              }
        }
      >
        {cleanDesc && (
          <div>
            <h3
              style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#881337',
                margin: '0 0 0.75rem 0'
              }}
            >
              About {companyName || 'Company'}
            </h3>
            <p
              style={{
                color: '#334155',
                fontSize: '0.9rem',
                lineHeight: 1.72,
                whiteSpace: 'pre-line',
                margin: 0
              }}
            >
              {cleanDesc}
            </p>
          </div>
        )}

        {photos.length > 0 && (
          <div>
            {!cleanDesc && (
              <h3
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: '#881337',
                  margin: '0 0 0.85rem 0'
                }}
              >
                About {companyName || 'Company'}
              </h3>
            )}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: '12px'
              }}
            >
              {photos.map((photo, idx) => (
                <div
                  key={idx}
                  onClick={() => setLightboxPhoto(photo)}
                  style={{
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '16 / 10',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc'
                    }}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || `${companyName} photo ${idx + 1}`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block'
                      }}
                    />
                  </div>
                  {photo.caption && (
                    <div
                      style={{
                        fontSize: '0.77rem',
                        color: '#1e293b',
                        fontWeight: 600,
                        textAlign: 'center',
                        lineHeight: 1.35,
                        padding: '0 2px'
                      }}
                    >
                      {photo.caption}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {lightboxPhoto && (
        <div
          className="modal-overlay"
          onClick={() => setLightboxPhoto(null)}
          style={{ zIndex: 9999 }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '12px',
              maxWidth: '92vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              position: 'relative',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)'
            }}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                background: 'rgba(15, 23, 42, 0.78)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.caption || companyName}
              style={{
                maxWidth: '85vw',
                maxHeight: '75vh',
                objectFit: 'contain',
                borderRadius: '8px'
              }}
            />
            {lightboxPhoto.caption && (
              <div style={{ textAlign: 'center', fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', padding: '0 8px 4px' }}>
                {lightboxPhoto.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
