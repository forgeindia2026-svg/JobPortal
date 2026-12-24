import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FileText, Copy, Check, Send, RefreshCw, Download, Calendar, BarChart3, Trash2
} from 'lucide-react';
import { jsPDF } from 'jspdf';

const getTodayYMD = () => {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
};

const getCurrentYM = () => getTodayYMD().slice(0, 7);

export const HR_REPORT_METRICS = [
  { key: 'leadsAssigned', label: 'Leads Assigned', short: 'Leads', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', group: 'funnel' },
  { key: 'callsDone', label: 'Calls Done', short: 'Calls', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', group: 'funnel' },
  { key: 'linkShared', label: 'Link Shared', short: 'Link Shared', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', group: 'funnel' },
  { key: 'appliedCount', label: 'Applied', short: 'Applied', color: '#059669', bg: '#ecfdf5', border: '#a7f3d0', group: 'funnel', autoHint: 'Auto-synced + Editable' },
  { key: 'notResponseCount', label: 'Not Response', short: 'No Resp', color: '#d97706', bg: '#fffbeb', border: '#fde68a', group: 'funnel' },
  { key: 'rejectedCount', label: 'Rejected', short: 'Rejected', color: '#dc2626', bg: '#fef2f2', border: '#fecaca', group: 'funnel', autoHint: 'Auto-synced + Editable' },
  { key: 'todayCloserCount', label: 'Today Closer', short: 'Closer', color: '#16a34a', bg: '#f0fdf4', border: '#86efac', group: 'outcome', autoHint: 'Auto-synced + Editable' },
  { key: 'todayDocCloserCount', label: 'Today Document Submitted', short: 'Doc Submitted', color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4', group: 'outcome' },
  { key: 'interviewSchedulesCount', label: 'Interview Schedules', short: 'Interviews', color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe', group: 'outcome', autoHint: 'Auto-synced + Editable' },
];

export function formatHrWhatsAppText(report) {
  const lines = [
    `📋 *HR Daily Report* (${report.date || getTodayYMD()})`,
    `👤 *HR:* ${report.hrName || 'HR'} (${report.branch || 'Branch'})`,
    '',
    `• Leads Assigned: ${Number(report.leadsAssigned || 0)}`,
    `• Calls Done: ${Number(report.callsDone || 0)}`,
    `• Link Shared: ${Number(report.linkShared || 0)}`,
    `• Applied: ${Number(report.appliedCount || 0)}`,
    `• Not Response: ${Number(report.notResponseCount || 0)}`,
    `• Rejected: ${Number(report.rejectedCount || 0)}`,
    '',
    `🏆 *Closures & Schedules:*`,
    `• Today Closer: ${Number(report.todayCloserCount || 0)}`,
    `• Today Document Submitted: ${Number(report.todayDocCloserCount || 0)}`,
    `• Interview Schedules: ${Number(report.interviewSchedulesCount || 0)}`,
  ];
  if (report.notes) {
    lines.push('', `📝 Note: ${report.notes}`);
  }
  return lines.join('\n');
}

function escapeCsvCell(val) {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function buildCsvAndDownload(filename, rows) {
  const csvContent = '\uFEFF' + rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const EMPTY_FORM = {
  leadsAssigned: '0',
  callsDone: '0',
  linkShared: '0',
  appliedCount: '0',
  notResponseCount: '0',
  rejectedCount: '0',
  todayCloserCount: '0',
  todayDocCloserCount: '0',
  interviewSchedulesCount: '0',
  notes: '',
};

export default function HrDailyReportManager({
  API_URL,
  currentUser = {},
  userRole = 'admin',
  hrs = [],
  lockedBranch = '',
}) {
  const isHr = userRole === 'hr' || userRole === 'wfh_hr';
  const isAdmin = userRole === 'admin';
  const [selectedDate, setSelectedDate] = useState(getTodayYMD);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentYM);
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'month_summary'
  const [branchFilter, setBranchFilter] = useState(lockedBranch || 'all');
  const [hrFilter, setHrFilter] = useState('all');

  const [reports, setReports] = useState([]);
  const [hrSummary, setHrSummary] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [isMobileView, setIsMobileView] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false));

  useEffect(() => {
    const onResize = () => setIsMobileView(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [form, setForm] = useState(EMPTY_FORM);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (isHr) {
        const [draftRes, histRes] = await Promise.all([
          fetch(`${API_URL}/api/hr-reports/auto-draft?hrId=${encodeURIComponent(currentUser.id || '')}&date=${selectedDate}`),
          fetch(`${API_URL}/api/hr-reports?hrId=${encodeURIComponent(currentUser.id || '')}&month=${selectedMonth}`),
        ]);
        const draftJson = draftRes.ok ? await draftRes.json() : {};
        const histJson = histRes.ok ? await histRes.json() : {};

        setReports(Array.isArray(histJson.reports) ? histJson.reports : []);
        setTotals(histJson.totals || {});
        setHrSummary(Array.isArray(histJson.hrSummary) ? histJson.hrSummary : []);

        const src = draftJson.existingReport || draftJson.draft;
        setAlreadySubmitted(Boolean(draftJson.existingReport));
        if (src) {
          setForm({
            leadsAssigned: String(Number(src.leadsAssigned || 0)),
            callsDone: String(Number(src.callsDone || 0)),
            linkShared: String(Number(src.linkShared || 0)),
            appliedCount: String(Number(src.appliedCount || 0)),
            notResponseCount: String(Number(src.notResponseCount || 0)),
            rejectedCount: String(Number(src.rejectedCount || 0)),
            todayCloserCount: String(Number(src.todayCloserCount || 0)),
            todayDocCloserCount: String(Number(src.todayDocCloserCount || 0)),
            interviewSchedulesCount: String(Number(src.interviewSchedulesCount || 0)),
            notes: src.notes || '',
          });
        }
      } else {
        const params = new URLSearchParams();
        if (viewMode === 'daily' && selectedDate) {
          params.append('date', selectedDate);
        } else if (selectedMonth) {
          params.append('month', selectedMonth);
        }
        const effectiveBranch = lockedBranch || branchFilter;
        if (effectiveBranch && effectiveBranch !== 'all') {
          params.append('branch', effectiveBranch);
        }
        if (hrFilter && hrFilter !== 'all') {
          params.append('hrId', hrFilter);
        }
        if (userRole === 'team_leader' && currentUser?.id) {
          params.append('teamLeaderId', currentUser.id);
        }
        const res = await fetch(`${API_URL}/api/hr-reports?${params.toString()}`);
        const data = res.ok ? await res.json() : {};
        setReports(Array.isArray(data.reports) ? data.reports : []);
        setTotals(data.totals || {});
        setHrSummary(Array.isArray(data.hrSummary) ? data.hrSummary : []);
      }
    } catch (err) {
      console.error('Error loading HR reports:', err);
    } finally {
      setLoading(false);
    }
  }, [API_URL, isHr, currentUser?.id, selectedDate, selectedMonth, viewMode, lockedBranch, branchFilter, hrFilter, userRole]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFieldChange = (key, raw) => {
    const digits = String(raw || '').replace(/[^0-9]/g, '');
    const clean = digits === '' ? '' : String(Math.max(0, Math.floor(Number(digits))));
    setForm((prev) => ({ ...prev, [key]: clean }));
  };

  const handleFieldFocus = (key) => {
    if (String(form[key]) === '0') {
      setForm((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleFieldBlur = (key) => {
    if (String(form[key]).trim() === '') {
      setForm((prev) => ({ ...prev, [key]: '0' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg('');
    try {
      const numericMetrics = HR_REPORT_METRICS.reduce((acc, m) => {
        acc[m.key] = Math.max(0, Math.floor(Number(form[m.key] || 0)));
        return acc;
      }, {});
      const payload = {
        date: selectedDate,
        hrId: currentUser.id,
        hrName: currentUser.name,
        referralCode: currentUser.referralCode || '',
        branch: currentUser.branch || '',
        teamLeaderId: currentUser.teamLeaderId || '',
        teamLeaderName: currentUser.teamLeaderName || '',
        ...numericMetrics,
        notes: form.notes || '',
      };
      const res = await fetch(`${API_URL}/api/hr-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to save HR Daily Report');
      }
      setStatusMsg('✅ Daily Report saved & sent to Admin successfully!');
      setAlreadySubmitted(true);
      window.dispatchEvent(new Event('fic-attendance-updated'));
      await loadData();
    } catch (err) {
      setStatusMsg(`❌ ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = (id, item) => {
    const txt = formatHrWhatsAppText(item);
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this HR daily report entry?')) return;
    try {
      const res = await fetch(`${API_URL}/api/hr-reports/${id}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch {}
  };

  const loadFicLogoDataUrl = () =>
    new Promise((resolve) => {
      if (typeof window === 'undefined' || typeof Image === 'undefined') return resolve(null);
      if (window.__ficPdfLogoDataUrl) return resolve(window.__ficPdfLogoDataUrl);
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; resolve(null); }
      }, 1500);
      const tryLoad = (src, onFail) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (settled) return;
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth || 200;
            canvas.height = img.naturalHeight || 200;
            canvas.getContext('2d').drawImage(img, 0, 0);
            const dataUrl = canvas.toDataURL('image/png');
            window.__ficPdfLogoDataUrl = dataUrl;
            settled = true;
            clearTimeout(timer);
            resolve(dataUrl);
          } catch { onFail(); }
        };
        img.onerror = onFail;
        img.src = src;
      };
      tryLoad('/logos/fic_branch_logo.png', () => {
        tryLoad('/logo.png', () => {
          if (!settled) { settled = true; clearTimeout(timer); resolve(null); }
        });
      });
    });

  const handleDownloadMonthPdfReport = async () => {
    const labelMonth = selectedMonth || getCurrentYM();
    const periodLabel = viewMode === 'daily' && !isHr ? `Date: ${selectedDate}` : `Month: ${labelMonth}`;
    const effectiveBranch = lockedBranch || (branchFilter !== 'all' ? branchFilter : 'All Branches');

    // Group daily entries by HR (always produce clear HR-wise groups even in daily view)
    const hrGroupsMap = new Map();
    const summaryRows = [];

    if (hrSummary.length > 0) {
      hrSummary.forEach((h) => {
        summaryRows.push({
          hrName: h.hrName || 'HR',
          referralCode: h.referralCode || '-',
          branch: h.branch || '-',
          daysSubmitted: Number(h.daysSubmitted || 0),
          leadsAssigned: Number(h.leadsAssigned || 0),
          callsDone: Number(h.callsDone || 0),
          linkShared: Number(h.linkShared || 0),
          appliedCount: Number(h.appliedCount || 0),
          notResponseCount: Number(h.notResponseCount || 0),
          rejectedCount: Number(h.rejectedCount || 0),
          todayCloserCount: Number(h.todayCloserCount || 0),
          todayDocCloserCount: Number(h.todayDocCloserCount || 0),
          interviewSchedulesCount: Number(h.interviewSchedulesCount || 0),
        });
      });
    }

    (reports || []).forEach((r) => {
      const hrKey = r.hrId || `${r.hrName || 'HR'}||${r.branch || ''}`;
      if (!hrGroupsMap.has(hrKey)) {
        hrGroupsMap.set(hrKey, {
          hrName: r.hrName || 'HR',
          branch: r.branch || '-',
          referralCode: r.referralCode || '',
          entries: [],
          totals: {
            leadsAssigned: 0, callsDone: 0, linkShared: 0, appliedCount: 0,
            notResponseCount: 0, rejectedCount: 0, todayCloserCount: 0,
            todayDocCloserCount: 0, interviewSchedulesCount: 0,
          },
        });
      }
      const grp = hrGroupsMap.get(hrKey);
      grp.entries.push(r);
      grp.totals.leadsAssigned += Number(r.leadsAssigned || 0);
      grp.totals.callsDone += Number(r.callsDone || 0);
      grp.totals.linkShared += Number(r.linkShared || 0);
      grp.totals.appliedCount += Number(r.appliedCount || 0);
      grp.totals.notResponseCount += Number(r.notResponseCount || 0);
      grp.totals.rejectedCount += Number(r.rejectedCount || 0);
      grp.totals.todayCloserCount += Number(r.todayCloserCount || 0);
      grp.totals.todayDocCloserCount += Number(r.todayDocCloserCount || 0);
      grp.totals.interviewSchedulesCount += Number(r.interviewSchedulesCount || 0);
    });

    if (summaryRows.length === 0 && hrGroupsMap.size > 0) {
      hrGroupsMap.forEach((g) => {
        summaryRows.push({
          hrName: g.hrName,
          referralCode: g.referralCode || '-',
          branch: g.branch,
          daysSubmitted: g.entries.length,
          ...g.totals,
        });
      });
    }

    const logoDataUrl = await loadFicLogoDataUrl();
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth(); // 841.89
    const pageHeight = doc.internal.pageSize.getHeight(); // 595.28
    const marginX = 28;
    const contentWidth = pageWidth - marginX * 2; // 785.89
    const topMargin = 32;
    const bottomMargin = 34;
    let y = topMargin;

    // 1. Company Logo + Name Header
    const companyTitle = 'Forge India Connect Pvt. Ltd.';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    const titleW = doc.getTextWidth(companyTitle);
    const logoSize = logoDataUrl ? 34 : 0;
    const logoGap = logoDataUrl ? 10 : 0;
    const headerStartX = (pageWidth - (logoSize + logoGap + titleW)) / 2;
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, 'PNG', headerStartX, y - 4, logoSize, logoSize);
    }
    doc.text(companyTitle, headerStartX + logoSize + logoGap, y + 18);
    y += 38;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(30, 58, 138);
    doc.text(`HR Daily & Month-End Report  (${periodLabel}  |  Branch: ${effectiveBranch})`, pageWidth / 2, y + 4, { align: 'center' });
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on: ${new Date().toLocaleString('en-IN')}  •  Reports Included: ${reports.length}`, pageWidth / 2, y + 6, { align: 'center' });
    y += 14;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.8);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 14;

    const ensureSpace = (neededH, onPageAdd = null) => {
      if (y + neededH > pageHeight - bottomMargin) {
        doc.addPage();
        y = topMargin;
        if (onPageAdd) onPageAdd();
      }
    };

    const drawGridTable = ({ title, subtitle = '', columns, rowsData, totalRow = null }) => {
      if (title) {
        ensureSpace(58);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
        doc.text(title, marginX, y + 11);
        if (subtitle) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(71, 85, 105);
          doc.text(subtitle, pageWidth - marginX, y + 11, { align: 'right' });
        }
        y += 18;
      }

      const drawHeaderRow = () => {
        const hH = 24;
        let hx = marginX;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        columns.forEach((col) => {
          doc.setFillColor(15, 23, 42);
          doc.setDrawColor(148, 163, 184);
          doc.setLineWidth(0.5);
          doc.rect(hx, y, col.w, hH, 'FD');
          doc.setTextColor(255, 255, 255);
          const align = col.align || 'center';
          const tx = align === 'left' ? hx + 5 : hx + col.w / 2;
          doc.text(String(col.label), tx, y + 15, { align });
          hx += col.w;
        });
        y += hH;
      };

      const drawBodyRow = (cells, { isTotal = false, rowIndex = 0 } = {}) => {
        doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
        doc.setFontSize(8.2);
        const wrapped = cells.map((val, idx) => doc.splitTextToSize(String(val ?? ''), columns[idx].w - 8));
        const maxLines = Math.max(1, ...wrapped.map((l) => l.length));
        const rH = Math.max(19, maxLines * 10.5 + 8);
        ensureSpace(rH, drawHeaderRow);

        let rx = marginX;
        columns.forEach((col, idx) => {
          if (isTotal) {
            doc.setFillColor(236, 253, 245);
          } else if (rowIndex % 2 === 1) {
            doc.setFillColor(248, 250, 252);
          } else {
            doc.setFillColor(255, 255, 255);
          }
          doc.setDrawColor(203, 213, 225);
          doc.setLineWidth(0.5);
          doc.rect(rx, y, col.w, rH, 'FD');
          doc.setTextColor(isTotal ? 6 : 15, isTotal ? 95 : 23, isTotal ? 70 : 42);
          const align = col.align || 'center';
          const tx = align === 'left' ? rx + 5 : rx + col.w / 2;
          doc.text(wrapped[idx], tx, y + 12.5, { align });
          rx += col.w;
        });
        y += rH;
      };

      drawHeaderRow();
      rowsData.forEach((r, idx) => drawBodyRow(r, { rowIndex: idx }));
      if (totalRow) drawBodyRow(totalRow, { isTotal: true });
      y += 14;
    };

    // 2. HR-Wise Consolidated Summary Table (total width = 786pt)
    if (summaryRows.length > 0) {
      const sumCols = [
        { label: 'S.No', w: 30, align: 'center' },
        { label: 'HR Name', w: 120, align: 'left' },
        { label: 'Branch', w: 80, align: 'left' },
        { label: 'Days', w: 38, align: 'center' },
        { label: 'Leads', w: 54, align: 'center' },
        { label: 'Calls', w: 54, align: 'center' },
        { label: 'Links', w: 54, align: 'center' },
        { label: 'Applied', w: 56, align: 'center' },
        { label: 'No Resp', w: 58, align: 'center' },
        { label: 'Rejected', w: 58, align: 'center' },
        { label: 'Closer', w: 54, align: 'center' },
        { label: 'Doc Sub', w: 62, align: 'center' },
        { label: 'Interviews', w: 68, align: 'center' },
      ];
      const sumData = summaryRows.map((h, idx) => [
        idx + 1,
        h.hrName,
        h.branch || '-',
        h.daysSubmitted || 0,
        h.leadsAssigned || 0,
        h.callsDone || 0,
        h.linkShared || 0,
        h.appliedCount || 0,
        h.notResponseCount || 0,
        h.rejectedCount || 0,
        h.todayCloserCount || 0,
        h.todayDocCloserCount || 0,
        h.interviewSchedulesCount || 0,
      ]);
      const sumGrand = [
        '',
        'GRAND TOTAL',
        `${summaryRows.length} HRs`,
        totals.reportCount || reports.length,
        totals.leadsAssigned || 0,
        totals.callsDone || 0,
        totals.linkShared || 0,
        totals.appliedCount || 0,
        totals.notResponseCount || 0,
        totals.rejectedCount || 0,
        totals.todayCloserCount || 0,
        totals.todayDocCloserCount || 0,
        totals.interviewSchedulesCount || 0,
      ];
      drawGridTable({
        title: `1. HR-Wise Consolidated Summary (${periodLabel})`,
        subtitle: `Total Reports: ${reports.length}`,
        columns: sumCols,
        rowsData: sumData,
        totalRow: sumGrand,
      });
    }

    // 3. Detailed HR-Wise Day-by-Day Breakdown Below (total width = 786pt)
    const hrGroupsList = Array.from(hrGroupsMap.values()).sort((a, b) =>
      String(a.hrName || '').localeCompare(String(b.hrName || ''))
    );

    if (hrGroupsList.length > 0) {
      ensureSpace(45);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(`2. HR-Wise Detailed Daily Breakdown (${hrGroupsList.length} HRs)`, marginX, y + 10);
      y += 20;

      const detailCols = [
        { label: 'S.No', w: 30, align: 'center' },
        { label: 'Date', w: 68, align: 'center' },
        { label: 'Leads', w: 50, align: 'center' },
        { label: 'Calls', w: 50, align: 'center' },
        { label: 'Links', w: 50, align: 'center' },
        { label: 'Applied', w: 52, align: 'center' },
        { label: 'No Resp', w: 54, align: 'center' },
        { label: 'Rejected', w: 54, align: 'center' },
        { label: 'Closer', w: 48, align: 'center' },
        { label: 'Doc Sub', w: 54, align: 'center' },
        { label: 'Interviews', w: 60, align: 'center' },
        { label: 'Notes', w: 216, align: 'left' },
      ];

      hrGroupsList.forEach((grp, gIdx) => {
        ensureSpace(72);
        // Distinct Colored HR Section Banner
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(147, 197, 253);
        doc.setLineWidth(0.75);
        doc.rect(marginX, y, contentWidth, 22, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(30, 58, 138);
        doc.text(
          `${gIdx + 1}. ${grp.hrName}${grp.branch && grp.branch !== '-' ? ` (${grp.branch})` : ''}   —   ${grp.entries.length} Day(s)`,
          marginX + 8,
          y + 14.5
        );
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(5, 150, 105);
        doc.text(
          `Applied: ${grp.totals.appliedCount}  |  Closer: ${grp.totals.todayCloserCount}  |  Doc Sub: ${grp.totals.todayDocCloserCount}  |  Interviews: ${grp.totals.interviewSchedulesCount}`,
          pageWidth - marginX - 8,
          y + 14.5,
          { align: 'right' }
        );
        y += 22;

        const sortedEntries = [...grp.entries].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
        const rowsData = sortedEntries.map((r, idx) => [
          idx + 1,
          r.date || '-',
          r.leadsAssigned || 0,
          r.callsDone || 0,
          r.linkShared || 0,
          r.appliedCount || 0,
          r.notResponseCount || 0,
          r.rejectedCount || 0,
          r.todayCloserCount || 0,
          r.todayDocCloserCount || 0,
          r.interviewSchedulesCount || 0,
          r.notes || '-',
        ]);
        const hrTotalRow = [
          '',
          `Total (${grp.entries.length}d)`,
          grp.totals.leadsAssigned,
          grp.totals.callsDone,
          grp.totals.linkShared,
          grp.totals.appliedCount,
          grp.totals.notResponseCount,
          grp.totals.rejectedCount,
          grp.totals.todayCloserCount,
          grp.totals.todayDocCloserCount,
          grp.totals.interviewSchedulesCount,
          '',
        ];

        drawGridTable({
          title: '',
          columns: detailCols,
          rowsData,
          totalRow: hrTotalRow,
        });
      });
    }

    const filePrefix = isHr
      ? `${(currentUser.name || 'HR').replace(/\s+/g, '_')}_MonthEnd_Report_${labelMonth}`
      : `HR_MonthEnd_Report_${viewMode === 'daily' ? selectedDate : labelMonth}`;
    doc.save(`${filePrefix}.pdf`);
  };

  const handleDownloadMonthCsvReport = () => {
    const labelMonth = selectedMonth || getCurrentYM();
    const rows = [];

    if (!isHr && hrSummary.length > 0) {
      rows.push([`HR MONTH-END SUMMARY REPORT (${labelMonth})`]);
      rows.push([
        'S.No', 'HR Name', 'HR Code', 'Branch', 'Days Submitted',
        'Leads Assigned', 'Calls Done', 'Link Shared', 'Applied',
        'Not Response', 'Rejected', 'Today Closer', 'Today Document Submitted', 'Interview Schedules',
      ]);
      hrSummary.forEach((h, idx) => {
        rows.push([
          idx + 1,
          h.hrName,
          h.referralCode || '-',
          h.branch || '-',
          h.daysSubmitted || 0,
          h.leadsAssigned || 0,
          h.callsDone || 0,
          h.linkShared || 0,
          h.appliedCount || 0,
          h.notResponseCount || 0,
          h.rejectedCount || 0,
          h.todayCloserCount || 0,
          h.todayDocCloserCount || 0,
          h.interviewSchedulesCount || 0,
        ]);
      });
      rows.push([
        '', 'GRAND TOTAL', '', '', totals.reportCount || reports.length,
        totals.leadsAssigned || 0, totals.callsDone || 0, totals.linkShared || 0,
        totals.appliedCount || 0, totals.notResponseCount || 0, totals.rejectedCount || 0,
        totals.todayCloserCount || 0, totals.todayDocCloserCount || 0, totals.interviewSchedulesCount || 0,
      ]);
      rows.push([]);
    }

    rows.push([`DAILY REPORT ENTRIES (${viewMode === 'daily' && !isHr ? selectedDate : labelMonth})`]);
    rows.push([
      'S.No', 'Date', 'HR Name', 'Branch',
      'Leads Assigned', 'Calls Done', 'Link Shared', 'Applied',
      'Not Response', 'Rejected', 'Today Closer', 'Today Document Submitted', 'Interview Schedules', 'Notes',
    ]);
    reports.forEach((r, idx) => {
      rows.push([
        idx + 1,
        r.date,
        r.hrName || 'HR',
        r.branch || '-',
        r.leadsAssigned || 0,
        r.callsDone || 0,
        r.linkShared || 0,
        r.appliedCount || 0,
        r.notResponseCount || 0,
        r.rejectedCount || 0,
        r.todayCloserCount || 0,
        r.todayDocCloserCount || 0,
        r.interviewSchedulesCount || 0,
        r.notes || '',
      ]);
    });
    rows.push([
      '', 'TOTAL', `${reports.length} Entries`, '',
      totals.leadsAssigned || 0, totals.callsDone || 0, totals.linkShared || 0,
      totals.appliedCount || 0, totals.notResponseCount || 0, totals.rejectedCount || 0,
      totals.todayCloserCount || 0, totals.todayDocCloserCount || 0, totals.interviewSchedulesCount || 0, '',
    ]);

    const filePrefix = isHr
      ? `${(currentUser.name || 'HR').replace(/\s+/g, '_')}_MonthEnd_Report_${labelMonth}`
      : `HR_MonthEnd_Report_${viewMode === 'daily' ? selectedDate : labelMonth}`;
    buildCsvAndDownload(`${filePrefix}.csv`, rows);
  };

  const todayFormPreview = useMemo(() => ({
    ...form,
    date: selectedDate,
    hrName: currentUser.name || 'HR',
    branch: currentUser.branch || 'Branch',
  }), [form, selectedDate, currentUser.name, currentUser.branch]);

  const renderCompactMetricGrid = (sourceObj = {}, isGrandTotal = false) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
      {HR_REPORT_METRICS.map((m) => (
        <div key={m.key} style={{ background: isGrandTotal ? '#ffffff' : m.bg, border: `1px solid ${m.border}`, borderRadius: '8px', padding: '5px 7px' }}>
          <div style={{ fontSize: '0.62rem', fontWeight: 800, color: m.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {m.short}
          </div>
          <div style={{ fontSize: '0.92rem', fontWeight: 900, color: isGrandTotal ? m.color : '#0f172a' }}>
            {sourceObj[m.key] || 0}
          </div>
        </div>
      ))}
    </div>
  );

  const branchOptions = useMemo(() => {
    const base = new Set(['Krishnagiri', 'Bengaluru', 'Tirupattur', 'Work From Home']);
    (hrs || []).forEach((h) => {
      if (h.branch) base.add(h.branch);
    });
    return Array.from(base);
  }, [hrs]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%', maxWidth: '100%', boxSizing: 'border-box', overflowX: 'hidden' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', background: '#ffffff', padding: '1rem 1.15rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(15,23,42,0.04)', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ minWidth: 0, flex: '1 1 240px' }}>
          <h2 style={{ margin: 0, fontSize: 'clamp(1.08rem, 3.5vw, 1.3rem)', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <FileText size={20} color="#2563eb" style={{ flexShrink: 0 }} />
            <span>{isHr ? 'HR Daily & Month-End Report 📝' : 'HR Daily & Month-End Reports 📊'}</span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>
            {isHr
              ? 'Daily Leads, Calls, Link Shares, Applied, Closures & Monthly Excel Export'
              : 'Track every HR’s daily funnel counts, closures, schedules & download consolidated Month-End reports.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', width: '100%', maxWidth: '100%', flex: '1 1 280px', justifyContent: 'flex-start' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '6px 10px', flex: '1 1 170px', minWidth: 0, boxSizing: 'border-box' }}>
            <Calendar size={15} color="#475569" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', flexShrink: 0 }}>Month:</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              style={{ border: 'none', background: 'transparent', fontWeight: 700, fontSize: '0.84rem', color: '#0f172a', outline: 'none', width: '100%', minWidth: 0 }}
            />
          </div>

          <button
            type="button"
            onClick={handleDownloadMonthPdfReport}
            disabled={reports.length === 0 && hrSummary.length === 0}
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              background: (reports.length === 0 && hrSummary.length === 0) ? '#cbd5e1' : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
              color: '#ffffff', border: 'none', borderRadius: '10px',
              padding: '8px 14px', fontWeight: 800, fontSize: '0.82rem',
              cursor: (reports.length === 0 && hrSummary.length === 0) ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
              flex: '1 1 190px',
              whiteSpace: 'nowrap',
            }}
          >
            <Download size={15} style={{ flexShrink: 0 }} /> Download Month-End PDF
          </button>

          <button
            type="button"
            onClick={handleDownloadMonthCsvReport}
            disabled={reports.length === 0 && hrSummary.length === 0}
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
              background: (reports.length === 0 && hrSummary.length === 0) ? '#cbd5e1' : '#ecfdf5',
              color: (reports.length === 0 && hrSummary.length === 0) ? '#ffffff' : '#047857',
              border: '1px solid #a7f3d0', borderRadius: '10px',
              padding: '8px 12px', fontWeight: 800, fontSize: '0.8rem',
              cursor: (reports.length === 0 && hrSummary.length === 0) ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <Download size={14} style={{ flexShrink: 0 }} /> CSV
          </button>

          <button
            type="button"
            onClick={loadData}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '8px 12px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', flex: '0 1 auto' }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* HR ENTRY FORM */}
      {isHr && (
        <form onSubmit={handleSubmit} style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #cbd5e1', padding: '1rem 1.15rem', boxShadow: '0 4px 14px rgba(15,23,42,0.05)', display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <label style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0f172a' }}>Report Date:</label>
              <input
                type="date"
                value={selectedDate}
                max={getTodayYMD()}
                onChange={(e) => {
                  const d = e.target.value;
                  setSelectedDate(d);
                  if (d) setSelectedMonth(d.slice(0, 7));
                }}
                style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}
              />
              <span style={{
                fontSize: '0.76rem', fontWeight: 800, padding: '4px 10px', borderRadius: '20px',
                background: alreadySubmitted ? '#dcfce7' : '#fef3c7',
                color: alreadySubmitted ? '#166534' : '#92400e',
                border: alreadySubmitted ? '1px solid #86efac' : '1px solid #fcd34d',
              }}>
                {alreadySubmitted ? '✅ Submitted for this date (Editable)' : '⏳ Draft — Auto counts loaded'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleCopy('draft', todayFormPreview)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f0fdf4', color: '#15803d', border: '1px solid #86efac', borderRadius: '8px', padding: '7px 12px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
            >
              {copiedId === 'draft' ? <Check size={14} /> : <Copy size={14} />}
              {copiedId === 'draft' ? 'Copied!' : 'Copy for WhatsApp'}
            </button>
          </div>

          {/* SECTION 1: LEAD & CALL FUNNEL */}
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.6rem' }}>
              📞 Lead, Call & Application Funnel
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '0.75rem', width: '100%' }}>
              {HR_REPORT_METRICS.filter((m) => m.group === 'funnel').map((m) => (
                <div key={m.key} style={{ background: m.bg, border: `1px solid ${m.border}`, borderRadius: '10px', padding: '0.75rem 0.9rem' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: m.color, marginBottom: '4px' }}>
                    {m.label}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={form[m.key]}
                    onFocus={() => handleFieldFocus(m.key)}
                    onBlur={() => handleFieldBlur(m.key)}
                    onChange={(e) => handleFieldChange(m.key, e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: `1px solid ${m.border}`, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', background: '#ffffff' }}
                  />
                  {m.autoHint && (
                    <span style={{ display: 'block', fontSize: '0.67rem', color: '#64748b', marginTop: '3px', fontWeight: 600 }}>
                      {m.autoHint}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 2: CLOSERS & INTERVIEW SCHEDULES (BELOW) */}
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.6rem' }}>
              🏆 Today Closers, Document Submitted & Interview Schedules
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '0.75rem', width: '100%' }}>
              {HR_REPORT_METRICS.filter((m) => m.group === 'outcome').map((m) => (
                <div key={m.key} style={{ background: m.bg, border: `1px solid ${m.border}`, borderRadius: '10px', padding: '0.75rem 0.9rem' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: m.color, marginBottom: '4px' }}>
                    {m.label}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={form[m.key]}
                    onFocus={() => handleFieldFocus(m.key)}
                    onBlur={() => handleFieldBlur(m.key)}
                    onChange={(e) => handleFieldChange(m.key, e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: `1px solid ${m.border}`, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', background: '#ffffff' }}
                  />
                  {m.autoHint && (
                    <span style={{ display: 'block', fontSize: '0.67rem', color: '#64748b', marginTop: '3px', fontWeight: 600 }}>
                      {m.autoHint}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* NOTES & SUBMIT */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Optional notes / remarks for today..."
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              style={{ flex: 1, minWidth: '220px', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
            />
            <button
              type="submit"
              disabled={submitting}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '7px',
                background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                color: '#ffffff', border: 'none', borderRadius: '10px',
                padding: '10px 20px', fontWeight: 800, fontSize: '0.92rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 12px rgba(37,99,235,0.28)',
              }}
            >
              <Send size={16} />
              {submitting ? 'Saving...' : alreadySubmitted ? 'Update Daily Report' : 'Submit Daily Report'}
            </button>
          </div>

          {statusMsg && (
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: statusMsg.startsWith('✅') ? '#15803d' : '#b91c1c' }}>
              {statusMsg}
            </div>
          )}
        </form>
      )}

      {/* ADMIN / MANAGER FILTERS */}
      {!isHr && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', background: '#ffffff', padding: '0.85rem 1rem', borderRadius: '12px', border: '1px solid #e2e8f0', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', width: '100%', maxWidth: '380px', background: '#f1f5f9', borderRadius: '10px', padding: '3px', boxSizing: 'border-box' }}>
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              style={{
                flex: 1, minWidth: 0, padding: '7px 8px', borderRadius: '8px', border: 'none', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer',
                background: viewMode === 'daily' ? '#2563eb' : 'transparent',
                color: viewMode === 'daily' ? '#ffffff' : '#475569',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center'
              }}
            >
              📆 Today / Daily ({selectedDate === getTodayYMD() ? 'Today' : selectedDate})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('month_summary')}
              style={{
                flex: 1, minWidth: 0, padding: '7px 8px', borderRadius: '8px', border: 'none', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer',
                background: viewMode === 'month_summary' ? '#2563eb' : 'transparent',
                color: viewMode === 'month_summary' ? '#ffffff' : '#475569',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center'
              }}
            >
              📊 Month ({selectedMonth})
            </button>
          </div>

          {viewMode === 'daily' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                if (e.target.value) setSelectedMonth(e.target.value.slice(0, 7));
              }}
              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.82rem', flex: '1 1 135px', minWidth: 0, boxSizing: 'border-box' }}
            />
          )}

          {!lockedBranch && (
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600, fontSize: '0.82rem', flex: '1 1 135px', minWidth: 0, boxSizing: 'border-box' }}
            >
              <option value="all">🏢 All Branches</option>
              {branchOptions.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          )}

          <select
            value={hrFilter}
            onChange={(e) => setHrFilter(e.target.value)}
            style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600, fontSize: '0.82rem', flex: '1 1 160px', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box' }}
          >
            <option value="all">👥 All HRs</option>
            {(hrs || []).map((h) => (
              <option key={h.id} value={h.id}>{h.name} ({h.branch || 'HR'})</option>
            ))}
          </select>
        </div>
      )}

      {/* COMBINED TOTALS SUMMARY CARDS */}
      <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1rem 1.15rem', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '0.85rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <BarChart3 size={18} color="#2563eb" />
            {isHr ? `My Total Counts (${selectedMonth})` : `All HRs Total Counts (${viewMode === 'daily' ? selectedDate : selectedMonth})`}
          </h3>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, background: '#f1f5f9', color: '#475569', padding: '4px 10px', borderRadius: '20px' }}>
            {totals.reportCount || reports.length} Report(s) Included
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobileView ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fit, minmax(128px, 1fr))', gap: '0.65rem', width: '100%' }}>
          {HR_REPORT_METRICS.map((m, idx) => (
            <div key={m.key} style={{ background: m.bg, border: `1px solid ${m.border}`, borderRadius: '10px', padding: '0.65rem 0.75rem', gridColumn: isMobileView && idx === HR_REPORT_METRICS.length - 1 ? '1 / -1' : undefined }}>
              <div style={{ fontSize: '0.71rem', fontWeight: 800, color: m.color }}>{m.label}</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', marginTop: '2px' }}>
                {Number(totals[m.key] || 0)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* HR-WISE MONTH SUMMARY (ADMIN/MANAGERS) */}
      {!isHr && viewMode === 'month_summary' && (
        <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: isMobileView ? '0.95rem' : '1.15rem 1.25rem', width: '100%', boxSizing: 'border-box' }}>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
            📊 Month-End HR Summary ({selectedMonth})
          </h3>
          {loading ? (
            <div style={{ padding: '1.5rem', color: '#64748b' }}>Loading summary...</div>
          ) : hrSummary.length === 0 ? (
            <div style={{ padding: '1.5rem', color: '#64748b', textAlign: 'center' }}>No HR reports found for {selectedMonth}.</div>
          ) : isMobileView ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {hrSummary.map((h) => (
                <div key={h.hrId} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.85rem', background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>{h.hrName}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>
                        📍 {h.branch}{h.referralCode ? ` • ${h.referralCode}` : ''}
                      </div>
                    </div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#dbeafe', color: '#1d4ed8', padding: '3px 9px', borderRadius: '14px' }}>
                      {h.daysSubmitted || 0} Day(s)
                    </span>
                  </div>
                  {renderCompactMetricGrid(h)}
                </div>
              ))}
              <div style={{ border: '1.5px solid #cbd5e1', borderRadius: '12px', padding: '0.85rem', background: '#f1f5f9' }}>
                <div style={{ fontWeight: 900, fontSize: '0.85rem', color: '#0f172a', marginBottom: '6px' }}>
                  GRAND TOTAL ({hrSummary.length} HRs • {totals.reportCount || reports.length} Reports)
                </div>
                {renderCompactMetricGrid(totals, true)}
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="custom-table" style={{ width: '100%', fontSize: '0.82rem' }}>
                <thead>
                  <tr>
                    <th>HR</th>
                    <th>Branch</th>
                    <th>Days</th>
                    {HR_REPORT_METRICS.map((m) => (
                      <th key={m.key} style={{ color: m.color }}>{m.short}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hrSummary.map((h) => (
                    <tr key={h.hrId}>
                      <td>
                        <strong>{h.hrName}</strong>
                        {h.referralCode ? <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{h.referralCode}</div> : null}
                      </td>
                      <td>{h.branch}</td>
                      <td><strong>{h.daysSubmitted}</strong></td>
                      {HR_REPORT_METRICS.map((m) => (
                        <td key={m.key} style={{ fontWeight: 700 }}>{h[m.key] || 0}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: '#f8fafc', fontWeight: 900 }}>
                    <td colSpan={2}>GRAND TOTAL ({hrSummary.length} HRs)</td>
                    <td>{totals.reportCount || reports.length}</td>
                    {HR_REPORT_METRICS.map((m) => (
                      <td key={m.key} style={{ color: m.color }}>{totals[m.key] || 0}</td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      {/* DAILY REPORTS HISTORY */}
      <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: isMobileView ? '0.95rem' : '1.15rem 1.25rem', width: '100%', boxSizing: 'border-box' }}>
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
          📋 {isHr ? `My Daily Submissions (${selectedMonth})` : `Daily Report Submissions (${viewMode === 'daily' ? selectedDate : selectedMonth})`}
        </h3>
        {loading ? (
          <div style={{ padding: '1.5rem', color: '#64748b' }}>Loading reports...</div>
        ) : reports.length === 0 ? (
          <div style={{ padding: '1.5rem', color: '#64748b', textAlign: 'center' }}>No daily HR reports submitted yet for this period.</div>
        ) : isMobileView ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {reports.map((r) => (
              <div key={r.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.85rem', background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>
                      {isHr ? r.date : r.hrName}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>
                      {isHr ? `📍 ${r.branch || 'Branch'}` : `📅 ${r.date} • 📍 ${r.branch || 'Branch'}`}
                    </div>
                  </div>
                  <div style={{ display: 'inline-flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => handleCopy(r.id, r)}
                      style={{ padding: '5px 10px', borderRadius: '7px', border: '1px solid #86efac', background: '#f0fdf4', color: '#15803d', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      {copiedId === r.id ? <Check size={12} /> : <Copy size={12} />}
                      {copiedId === r.id ? 'Copied' : 'Copy'}
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        style={{ padding: '5px 8px', borderRadius: '7px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                        title="Delete report"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                {renderCompactMetricGrid(r)}
                {r.notes ? (
                  <div style={{ marginTop: '6px', fontSize: '0.76rem', color: '#475569', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '5px 8px' }}>
                    📝 {r.notes}
                  </div>
                ) : null}
              </div>
            ))}
            <div style={{ border: '1.5px solid #cbd5e1', borderRadius: '12px', padding: '0.85rem', background: '#f1f5f9' }}>
              <div style={{ fontWeight: 900, fontSize: '0.85rem', color: '#0f172a', marginBottom: '6px' }}>
                TOTAL ({reports.length} Entries)
              </div>
              {renderCompactMetricGrid(totals, true)}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table" style={{ width: '100%', fontSize: '0.82rem' }}>
              <thead>
                <tr>
                  <th>Date</th>
                  {!isHr && <th>HR</th>}
                  {!isHr && <th>Branch</th>}
                  {HR_REPORT_METRICS.map((m) => (
                    <th key={m.key} style={{ color: m.color }}>{m.short}</th>
                  ))}
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{r.date}</td>
                    {!isHr && <td><strong>{r.hrName}</strong></td>}
                    {!isHr && <td>{r.branch}</td>}
                    {HR_REPORT_METRICS.map((m) => (
                      <td key={m.key} style={{ fontWeight: 700 }}>{r[m.key] || 0}</td>
                    ))}
                    <td style={{ maxWidth: '160px', color: '#475569' }}>{r.notes || '-'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => handleCopy(r.id, r)}
                          style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #86efac', background: '#f0fdf4', color: '#15803d', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          {copiedId === r.id ? <Check size={12} /> : <Copy size={12} />}
                          {copiedId === r.id ? 'Copied' : 'Copy'}
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(r.id)}
                            style={{ padding: '4px 7px', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                            title="Delete report"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ background: '#f8fafc', fontWeight: 900 }}>
                  <td colSpan={isHr ? 1 : 3}>TOTAL ({reports.length} Entries)</td>
                  {HR_REPORT_METRICS.map((m) => (
                    <td key={m.key} style={{ color: m.color }}>{totals[m.key] || 0}</td>
                  ))}
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
