import React, { useState, useEffect } from 'react';
import CandidateNavbar from './components/CandidateNavbar';
import CandidateView from './components/CandidateView';

const envApiUrl = import.meta.env.VITE_API_URL;
const API_URL = (envApiUrl && !envApiUrl.includes('3.109.202.254')) ? envApiUrl : 'https://api.jobs.forgeindiaconnect.in';

export default function App() {
  const [targetJobId, setTargetJobId] = useState(() => {
    try {
      const match = window.location.href.match(/[?&]job=([A-Za-z0-9_-]+)/i);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  });

  const [targetCategory, setTargetCategory] = useState(() => {
    try {
      const match = window.location.href.match(/[?&](?:category|cat)=([A-Za-z0-9_-]+)/i);
      return match ? match[1].toLowerCase() : null;
    } catch {
      return null;
    }
  });

  const [targetFicBank, setTargetFicBank] = useState(() => {
    try {
      const match = window.location.href.match(/[?&](?:bank|fic_bank)=([^&#]+)/i);
      return match ? decodeURIComponent(match[1]).trim() : null;
    } catch {
      return null;
    }
  });

  const [isEnquiryMode] = useState(() => {
    try {
      const match = window.location.href.match(/[?&]mode=([A-Za-z0-9_-]+)/i);
      if (match && match[1].toLowerCase() === 'enquiry') {
        return true;
      }
      sessionStorage.removeItem('fic_enquiry_mode');
      return false;
    } catch {
      return false;
    }
  });

  const [activeView, setActiveView] = useState(() => {
    try {
      return /[?&](?:track|status)=/i.test(window.location.href) ? 'track' : 'browse';
    } catch {
      return 'browse';
    }
  });

  const [initialTrackMobile] = useState(() => {
    try {
      const m = window.location.href.match(/[?&]mobile=([0-9+\-\s]+)/i);
      if (m) return m[1].replace(/\D/g, '').slice(-10);
      return '';
    } catch {
      return '';
    }
  });

  const handleClearTargetJob = () => {
    setTargetJobId(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('job');
      window.history.pushState({}, '', url.pathname + (url.search ? url.search : '') + (url.hash || ''));
    } catch {
      // fallback
    }
  };

  const handleClearTargetCategory = () => {
    setTargetCategory(null);
    setTargetFicBank(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('category');
      url.searchParams.delete('cat');
      url.searchParams.delete('bank');
      url.searchParams.delete('fic_bank');
      window.history.pushState({}, '', url.pathname + (url.search ? url.search : '') + (url.hash || ''));
    } catch {
      // fallback
    }
  };

  const handleClearTargetFicBank = () => {
    setTargetFicBank(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('bank');
      url.searchParams.delete('fic_bank');
      window.history.pushState({}, '', url.pathname + (url.search ? url.search : '') + (url.hash || ''));
    } catch {
      // fallback
    }
  };

  useEffect(() => {
    // Extract referral code from URL search, hash, or full href
    const href = window.location.href;
    const match = href.match(/[?&]ref=([A-Za-z0-9-]+)/i);
    const ref = match ? match[1].toUpperCase() : null;
    if (ref) {
      localStorage.setItem('hr_referral', ref);
      sessionStorage.setItem('hr_referral', ref);
      // Track this click on the backend
      fetch(`${API_URL}/api/users/hr/${ref}/visit`, { method: 'POST' })
        .catch(() => {}); // Silently fail if error
    } else {
      // Direct visit (no referral code) - track once per session
      const hasTrackedDirect = sessionStorage.getItem('tracked_direct_visit');
      if (!hasTrackedDirect) {
        sessionStorage.setItem('tracked_direct_visit', '1');
        fetch(`${API_URL}/api/users/visit/direct`, { method: 'POST' })
          .catch(() => {});
      }
    }
  }, []);

  const [currentUser] = useState({
    id: 'usr_candidate',
    candidateId: 'cand_guest',
    name: '',
    email: '',
    role: 'candidate',
    mobile: '',
    location: '',
    qualification: '',
    experience: '',
    skills: [],
    resumeUrl: ''
  });

  return (
    <div className="app-container">
      <CandidateNavbar
        activeView={activeView}
        onOpenTrackStatus={() => setActiveView('track')}
        onGoHome={() => setActiveView('browse')}
      />

      <main style={{ flex: 1 }}>
        <CandidateView
          API_URL={API_URL}
          currentUser={currentUser}
          activeView={activeView}
          onChangeView={setActiveView}
          initialTrackMobile={initialTrackMobile}
          targetJobId={targetJobId}
          onClearTargetJob={handleClearTargetJob}
          targetCategory={targetCategory}
          onClearTargetCategory={handleClearTargetCategory}
          targetFicBank={targetFicBank}
          onClearTargetFicBank={handleClearTargetFicBank}
          isEnquiryMode={isEnquiryMode}
        />
      </main>
    </div>
  );
}
