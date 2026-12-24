import React from 'react';
import FicClosedSeal, { isCandidateSelected } from '../components/FicClosedSeal';

export const getBankBrandTheme = (rawName) => {
  const n = String(rawName || '').toLowerCase().trim();
  if (n.includes('aditya birla')) {
    return {
      color: '#dc2626',
      bg: '#fef2f2',
      border: '#fca5a5',
      name: 'Aditya Birla Capital'
    };
  }
  if (n.includes('axis')) {
    return {
      color: '#831843',
      bg: '#fdf2f8',
      border: '#f9a8d4',
      name: 'Axis Bank'
    };
  }
  if (n.includes('kotak')) {
    return {
      color: '#003366',
      bg: '#eff6ff',
      border: '#93c5fd',
      name: 'Kotak Mahindra Bank'
    };
  }
  if (n.includes('idfc')) {
    return {
      color: '#991b1b',
      bg: '#fef2f2',
      border: '#fca5a5',
      name: 'IDFC First Bank'
    };
  }
  if (n.includes('bandhan')) {
    return {
      color: '#0284c7',
      bg: '#f0fdfa',
      border: '#7dd3fc',
      name: 'Bandhan Bank'
    };
  }
  if (n.includes('hdfc')) {
    return {
      color: '#1d4ed8',
      bg: '#eff6ff',
      border: '#93c5fd',
      name: 'HDFC Bank'
    };
  }
  if (n.includes('mahindra finance') || (n.includes('mahindra') && !n.includes('kotak'))) {
    return {
      color: '#e11d48',
      bg: '#fff1f2',
      border: '#fda4af',
      name: 'Mahindra Finance'
    };
  }
  if (n.includes('tata aig') || n.includes('tata')) {
    return {
      color: '#1e40af',
      bg: '#eff6ff',
      border: '#93c5fd',
      name: 'TATA AIG'
    };
  }
  if (n.includes('yes bank') || n.includes('yes')) {
    return {
      color: '#0284c7',
      bg: '#f0f9ff',
      border: '#7dd3fc',
      name: 'YES Bank'
    };
  }
  if (n.includes('icici')) {
    return {
      color: '#c2410c',
      bg: '#fff7ed',
      border: '#fed7aa',
      name: 'ICICI Bank'
    };
  }
  if (n.includes('suryoday')) {
    return {
      color: '#c2410c',
      bg: '#fff7ed',
      border: '#fed7aa',
      name: 'Suryoday Small Finance Bank'
    };
  }
  if (n.includes('hero')) {
    return {
      color: '#b91c1c',
      bg: '#fef2f2',
      border: '#fca5a5',
      name: 'Hero Housing Finance'
    };
  }
  return {
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    name: rawName || 'General'
  };
};

export const isEnquiryApplication = (app) => {
  if (!app) return false;
  const st = String(app.status || '').toLowerCase().trim();
  const pid = String(app.paymentId || '').toUpperCase().trim();
  return Boolean(app.isEnquiry) || st === 'enquiry' || pid.startsWith('ENQUIRY_');
};

export const getAppPaymentAmount = (app) => {
  if (!app || isEnquiryApplication(app)) return 0;
  if (app.paymentAmount && Number(app.paymentAmount) > 0) {
    return Number(app.paymentAmount);
  }
  const title = (app.jobTitle || app.title || '').toLowerCase();
  const company = (app.companyName || '').toLowerCase();
  const pid = String(app.paymentId || '').toUpperCase();
  if (pid.startsWith('FREE_') || pid.startsWith('FIC_HR_FREE_')) return 0;
  if (app.jobId === 'job_fic_hr_wfo' || app.jobId === 'job_fic_hr_wfh' || /fic\s*hr\s*(hiring|executive)/i.test(`${title} ${company}`)) return 0;
  if (company.includes('suryoday')) return 49;
  if (title.includes('casa')) return 149;
  if (title.includes('free') || title.includes('internship') || company.includes('free') || company.includes('internship')) return 0;
  if (app.isFicFlow || company.includes('fic') || company.includes('it training')) return 1499;
  return 49;
};

export const getApplicationStatusBadge = (status, app = null) => {
  const s = (status || '').toLowerCase();
  if (isCandidateSelected(s) || (app && isCandidateSelected(app.status))) {
    return <FicClosedSeal app={app || { status }} isTable={true} />;
  }
  if (s === 'hold on') {
    return (
      <span style={{
        background: '#fef3c7',
        color: '#92400e',
        border: '1px solid #f59e0b',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        ⏸️ Hold On
      </span>
    );
  }
  if (s.includes('document')) {
    return (
      <span style={{
        background: '#ecfeff',
        color: '#0e7490',
        border: '1px solid #67e8f9',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        📄 {status}
      </span>
    );
  }
  if (s === 'closed' || s === 'joined' || s === 'joined manipal' || s === 'hired' || s === 'converted') {
    return (
      <span style={{
        background: '#dcfce7',
        color: '#15803d',
        border: '1px solid #86efac',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        🔒 {status}
      </span>
    );
  }
  if (s.includes('l1') || s.includes('l2')) {
    return (
      <span style={{
        background: '#eff6ff',
        color: '#1d4ed8',
        border: '1px solid #bfdbfe',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        🎯 {status}
      </span>
    );
  }
  if (s === 'active' || s === 'selected' || s === 'final selected') {
    return <span className="badge badge-active">✓ {status}</span>;
  }
  if (s.includes('interview') || s === 'shortlisted') {
    return <span className="badge badge-shortlisted">● {status}</span>;
  }
  if (s === 'applied' || s === 'under review') {
    return <span className="badge badge-applied">● {status}</span>;
  }
  if (s.includes('drop')) {
    return (
      <span style={{
        background: '#fff7ed',
        color: '#c2410c',
        border: '1px solid #fdba74',
        padding: '4px 9px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        ⚠️ {status}
      </span>
    );
  }
  return <span className="badge badge-rejected">✕ {status}</span>;
};
