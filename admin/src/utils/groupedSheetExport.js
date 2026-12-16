import { jsPDF } from 'jspdf';

const normalizeBranchDisplay = (rawBranch = '') => {
  const b = String(rawBranch || '').trim();
  if (!b) return '';
  const low = b.toLowerCase();
  if (low === 'bangalore' || low === 'bengaluru') return 'Bengaluru branch';
  if (low.endsWith('branch')) return b.charAt(0).toUpperCase() + b.slice(1);
  return `${b.charAt(0).toUpperCase() + b.slice(1)} branch`;
};

const normalizeBankDisplay = (rawName = '') => {
  const n = String(rawName || '').toLowerCase().trim();
  if (!n) return 'Other Bank';
  if (n.includes('kotak')) return 'Kotak Mahindra Bank';
  if (n.includes('mahindra finance') || (n.includes('mahindra') && !n.includes('kotak') && !n.includes('tech mahindra'))) return 'Mahindra Finance';
  if (n.includes('aditya') || n.includes('birla')) return 'Aditya Birla Capital';
  if (n.includes('hdfc life')) return 'HDFC Life';
  if (n.includes('hdfc')) return 'HDFC Bank';
  if (n.includes('idfc')) return 'IDFC First Bank';
  if (n.includes('bandhan')) return 'Bandhan Bank';
  if (n.includes('axis')) return 'Axis Bank';
  if (n.includes('icici')) return 'ICICI Bank';
  if (n.includes('tata')) return 'TATA AIG';
  if (n.includes('yes bank') || n.includes('yes')) return 'YES Bank';
  if (n.includes('suryoday')) return 'Suryoday Small Finance Bank';
  if (n.includes('hero')) return 'Hero Housing Finance';
  return String(rawName).trim();
};

const normalizeAdminTag = (rawTag = '') => {
  const t = String(rawTag || '').trim().toLowerCase();
  if (t === 'manipal') return 'Manipal';
  if (t === 'cracket' || t === 'crackit') return 'Cracket';
  return '';
};

const resolveAppBranchLabel = (app, hr, allAgents, availableBranches = []) => {
  const ref = String(app?.referredBy || '').trim().toLowerCase();
  const isAg =
    ref.startsWith('ag-') ||
    Boolean(app?.referredByAgentCode || app?.referringAgentCode) ||
    (allAgents || []).some(a => String(a.referralCode || '').trim().toLowerCase() === ref);
  if (isAg) return 'Agent / Partners';

  const hrBranch = String(hr?.branch || hr?.teamLeaderBranch || '').trim();
  if (hrBranch) return normalizeBranchDisplay(hrBranch);

  const candLoc = String(
    app?.candidateLocation ||
    app?.location ||
    app?.candidateDetails?.location ||
    app?.candidateDetails?.city ||
    ''
  ).trim().toLowerCase();

  if (candLoc) {
    if (candLoc.includes('bangalore') || candLoc.includes('bengaluru')) return 'Bengaluru branch';
    if (candLoc.includes('krishnagiri')) return 'Krishnagiri branch';
    if (candLoc.includes('tirupattur')) return 'Tirupattur branch';
    for (const b of availableBranches || []) {
      const k = String(b?.key || '').toLowerCase();
      if (k && candLoc.includes(k)) return normalizeBranchDisplay(b.label || b.key);
    }
  }
  return 'Other Branch';
};

export function buildGroupedSheetSections(filteredApps, { hrs = [], allAgents = [], jobs = [], availableBranches = [], tagFilter = 'all' } = {}) {
  const hrByRef = new Map();
  (hrs || []).forEach(h => {
    const code = String(h.referralCode || '').trim().toLowerCase();
    if (code) hrByRef.set(code, h);
  });

  const agentByRef = new Map();
  (allAgents || []).forEach(a => {
    const code = String(a.referralCode || '').trim().toLowerCase();
    if (code) agentByRef.set(code, a);
  });

  const jobById = new Map();
  const jobByTitleComp = new Map();
  (jobs || []).forEach(j => {
    if (j.id) jobById.set(String(j.id).toLowerCase(), j);
    const key = `${String(j.title || '').trim().toLowerCase()}||${String(j.companyName || '').trim().toLowerCase()}`;
    if (!jobByTitleComp.has(key)) jobByTitleComp.set(key, j);
  });

  const sectionMap = new Map();

  (filteredApps || []).forEach(app => {
    const refLower = String(app?.referredBy || '').trim().toLowerCase();
    const hr = refLower ? hrByRef.get(refLower) : null;
    const agent = refLower ? agentByRef.get(refLower) : null;

    const branchLabel = resolveAppBranchLabel(app, hr, allAgents, availableBranches);

    let matchedJob = app?.jobId ? jobById.get(String(app.jobId).toLowerCase()) : null;
    if (!matchedJob) {
      const k = `${String(app?.jobTitle || '').trim().toLowerCase()}||${String(app?.companyName || '').trim().toLowerCase()}`;
      matchedJob = jobByTitleComp.get(k) || null;
    }

    const adminTag = normalizeAdminTag(matchedJob?.adminProcessTag || app?.adminProcessTag);
    const wantedTag = normalizeAdminTag(tagFilter);
    if (wantedTag && adminTag !== wantedTag) {
      return;
    }
    const sectionTitle = adminTag ? `${branchLabel} (${adminTag})` : branchLabel;

    const bankTitle = normalizeBankDisplay(app?.companyName || matchedJob?.companyName);

    if (!sectionMap.has(sectionTitle)) {
      sectionMap.set(sectionTitle, {
        title: sectionTitle,
        branchLabel,
        adminTag,
        banksMap: new Map(),
      });
    }

    const section = sectionMap.get(sectionTitle);
    if (!section.banksMap.has(bankTitle)) {
      section.banksMap.set(bankTitle, []);
    }

    section.banksMap.get(bankTitle).push({
      name: app?.candidateName || app?.candidateDetails?.name || 'N/A',
      mobile: app?.candidateMobile || app?.candidateDetails?.mobile || app?.candidateDetails?.phone || 'N/A',
      jobTitle: app?.jobTitle || matchedJob?.title || 'N/A',
    });
  });

  const tagWeight = (tag) => (tag === 'Manipal' ? 1 : tag === 'Cracket' ? 2 : 3);
  const sections = Array.from(sectionMap.values())
    .map(sec => ({
      title: sec.title,
      branchLabel: sec.branchLabel,
      adminTag: sec.adminTag,
      banks: Array.from(sec.banksMap.entries())
        .map(([bankName, rows]) => ({ bankName, rows }))
        .sort((a, b) => a.bankName.localeCompare(b.bankName)),
    }))
    .sort((a, b) => {
      const brCmp = a.branchLabel.localeCompare(b.branchLabel);
      if (brCmp !== 0) return brCmp;
      return tagWeight(a.adminTag) - tagWeight(b.adminTag);
    });

  return sections;
}

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function exportGroupedApplicationsExcel(filteredApps, meta = {}) {
  const sections = buildGroupedSheetSections(filteredApps, meta);
  if (!sections.length) return false;

  const bodyBlocks = [];

  sections.forEach(sec => {
    bodyBlocks.push(
      `<tr><td colspan="6" style="text-align:center;font-weight:bold;font-size:13pt;padding:12px 6px 6px 6px;border:none;">${escapeHtml(sec.title)}</td></tr>`
    );

    sec.banks.forEach(bank => {
      bodyBlocks.push(
        `<tr><td colspan="6" style="text-align:center;font-weight:bold;font-size:11pt;padding:8px 6px 4px 6px;border:none;">${escapeHtml(bank.bankName)}</td></tr>`
      );
      bodyBlocks.push(
        `<tr>` +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;width:50px;">S.NO</th>` +
          `<th style="border:1px solid #000;text-align:left;font-weight:bold;padding:5px;width:165px;">Name</th>` +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;width:110px;">Mobile</th>` +
          `<th style="border:1px solid #000;text-align:left;font-weight:bold;padding:5px;width:280px;">Job Title</th>` +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;width:160px;">Application No</th>` +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;width:140px;">Status</th>` +
        `</tr>`
      );

      bank.rows.forEach((row, idx) => {
        bodyBlocks.push(
          `<tr>` +
            `<td style="border:1px solid #000;text-align:center;padding:5px;">${idx + 1}</td>` +
            `<td style="border:1px solid #000;text-align:left;padding:5px;">${escapeHtml(row.name)}</td>` +
            `<td style="border:1px solid #000;text-align:center;padding:5px;mso-number-format:'\\@';">${escapeHtml(row.mobile)}</td>` +
            `<td style="border:1px solid #000;text-align:left;padding:5px;">${escapeHtml(row.jobTitle)}</td>` +
            `<td style="border:1px solid #000;padding:5px;"></td>` +
            `<td style="border:1px solid #000;padding:5px;"></td>` +
          `</tr>`
        );
      });

      bodyBlocks.push(`<tr><td colspan="6" style="height:8px;border:none;"></td></tr>`);
    });
  });

  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">` +
    `<head><meta charset="utf-8" /><style>table{border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;}</style></head>` +
    `<body><table>${bodyBlocks.join('')}</table></body></html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  const suffix = meta.dateSuffix || new Date().toISOString().split('T')[0];
  const tagPrefix = normalizeAdminTag(meta.tagFilter) || 'Grouped';
  link.download = `Admin_${tagPrefix}_Sheet_${suffix}.xls`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  return true;
}

export function exportGroupedApplicationsPdf(filteredApps, meta = {}) {
  const sections = buildGroupedSheetSections(filteredApps, meta);
  if (!sections.length) return false;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 841.89
  const pageHeight = doc.internal.pageSize.getHeight(); // 595.28
  const marginX = 36;
  const topMargin = 38;
  const bottomMargin = 36;

  // 6 columns totaling 769pt (Application No & Status left blank for manual entry)
  const colWidths = [42, 130, 86, 236, 145, 130];
  const headers = ['S.NO', 'Name', 'Mobile', 'Job Title', 'Application No', 'Status'];

  let y = topMargin;

  const drawRow = (cells, { isHeader = false } = {}) => {
    doc.setFont('helvetica', isHeader ? 'bold' : 'normal');
    doc.setFontSize(9.5);

    const wrappedPerCol = cells.map((text, idx) => {
      const innerW = colWidths[idx] - 10;
      return doc.splitTextToSize(String(text ?? ''), innerW);
    });
    const maxLines = Math.max(1, ...wrappedPerCol.map(lines => lines.length));
    const lineH = 12;
    const rowH = Math.max(20, maxLines * lineH + 8);

    if (y + rowH > pageHeight - bottomMargin) {
      doc.addPage();
      y = topMargin;
      if (!isHeader) {
        drawRow(headers, { isHeader: true });
      }
    }

    let x = marginX;
    for (let i = 0; i < colWidths.length; i++) {
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.75);
      doc.rect(x, y, colWidths[i], rowH);

      const lines = wrappedPerCol[i];
      const textStartY = y + 13;
      if (i === 0 || (i === 2 && !isHeader)) {
        // Center align S.NO & Mobile data
        doc.text(lines, x + colWidths[i] / 2, textStartY, { align: 'center' });
      } else {
        doc.text(lines, x + 5, textStartY);
      }
      x += colWidths[i];
    }
    y += rowH;
  };

  sections.forEach((sec, sIdx) => {
    if (sIdx > 0) y += 10;
    if (y + 60 > pageHeight - bottomMargin) {
      doc.addPage();
      y = topMargin;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(sec.title, pageWidth / 2, y + 12, { align: 'center' });
    y += 24;

    sec.banks.forEach((bank) => {
      if (y + 52 > pageHeight - bottomMargin) {
        doc.addPage();
        y = topMargin;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(bank.bankName, pageWidth / 2, y + 10, { align: 'center' });
      y += 18;

      drawRow(headers, { isHeader: true });
      bank.rows.forEach((row, rIdx) => {
        drawRow([String(rIdx + 1), row.name, row.mobile, row.jobTitle, '', '']);
      });

      y += 14;
    });
  });

  const suffix = meta.dateSuffix || new Date().toISOString().split('T')[0];
  const tagPrefix = normalizeAdminTag(meta.tagFilter) || 'Grouped';
  doc.save(`Admin_${tagPrefix}_Sheet_${suffix}.pdf`);
  return true;
}
