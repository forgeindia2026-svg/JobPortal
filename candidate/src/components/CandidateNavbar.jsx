import React from 'react';
import { ClipboardCheck, ArrowLeft } from 'lucide-react';

export default function CandidateNavbar({ activeView = 'browse', onOpenTrackStatus, onGoHome }) {
  return (
    <nav className="top-nav">
      <div className="top-nav-container" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            if (onGoHome) onGoHome();
          }}
          className="brand"
          style={{ textDecoration: 'none' }}
        >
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
          <div className="brand-text-wrapper">
            <div className="brand-title" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span className="brand-white" style={{ fontWeight: 800 }}>FIC</span>
              <span className="brand-accent" style={{ color: '#f59e0b', fontWeight: 800 }}>RecruitPro</span>
            </div>
            <span className="brand-badge">Candidate Portal</span>
          </div>
        </a>

        {activeView === 'track' ? (
          <button
            type="button"
            className="nav-action-btn"
            onClick={() => onGoHome && onGoHome()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              background: 'rgba(255,255,255,0.14)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.28)',
              borderRadius: '999px',
              padding: '8px 14px',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={15} />
            <span>Browse Jobs</span>
          </button>
        ) : (
          <button
            type="button"
            className="nav-action-btn"
            onClick={() => onOpenTrackStatus && onOpenTrackStatus()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: '#0f172a',
              border: 'none',
              borderRadius: '999px',
              padding: '8px 16px',
              fontSize: '0.85rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(245, 158, 11, 0.35)'
            }}
          >
            <ClipboardCheck size={15} />
            <span>Check Status</span>
          </button>
        )}
      </div>
    </nav>
  );
}

