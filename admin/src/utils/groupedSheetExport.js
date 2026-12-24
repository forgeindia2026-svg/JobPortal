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

const resolveHrDisplay = (app, hr, agent) => {
  if (hr?.name) {
    return hr.referralCode ? `${hr.name} (${hr.referralCode})` : hr.name;
  }
  if (agent?.name) {
    return agent.referralCode ? `${agent.name} (${agent.referralCode})` : agent.name;
  }
  const ref = String(app?.referredBy || '').trim();
  return ref || 'Direct';
};

export function buildGroupedSheetSections(
  filteredApps,
  { hrs = [], allAgents = [], jobs = [], availableBranches = [], tagFilter = 'all', keepBranchGrouping = false, branchFilter = '' } = {}
) {
  const cleanBranchFilter = String(branchFilter || '').trim().toLowerCase();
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
    if (cleanBranchFilter && branchLabel.toLowerCase() !== cleanBranchFilter) {
      return;
    }

    let matchedJob = app?.jobId ? jobById.get(String(app.jobId).toLowerCase()) : null;
    if (!matchedJob) {
      const k = `${String(app?.jobTitle || '').trim().toLowerCase()}||${String(app?.companyName || '').trim().toLowerCase()}`;
      matchedJob = jobByTitleComp.get(k) || null;
    }

    // Candidate-level admin override takes priority over Job-level default tag
    const adminTag = normalizeAdminTag(app?.adminProcessTag) || normalizeAdminTag(matchedJob?.adminProcessTag);
    const lowTagFilter = String(tagFilter || '').trim().toLowerCase();
    const wantedTag = normalizeAdminTag(tagFilter);
    if (lowTagFilter === 'other') {
      if (adminTag) return;
    } else if (wantedTag && adminTag !== wantedTag) {
      return;
    }
    const flattenBranch = Boolean(wantedTag) && !keepBranchGrouping;
    const effectiveBranch = flattenBranch ? '' : branchLabel;
    const sectionTitle = flattenBranch
      ? wantedTag
      : (adminTag ? `${branchLabel} (${adminTag})` : branchLabel);

    const bankTitle = normalizeBankDisplay(app?.companyName || matchedJob?.companyName);

    if (!sectionMap.has(sectionTitle)) {
      sectionMap.set(sectionTitle, {
        title: sectionTitle,
        branchLabel: effectiveBranch,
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
      hrName: resolveHrDisplay(app, hr, agent),
      status: String(app?.status || 'Applied').trim(),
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

export function getGroupedSheetBranches(
  filteredApps,
  { hrs = [], allAgents = [], jobs = [], availableBranches = [], tagFilter = 'all' } = {}
) {
  const sections = buildGroupedSheetSections(filteredApps, {
    hrs,
    allAgents,
    jobs,
    availableBranches,
    tagFilter,
    keepBranchGrouping: true,
  });
  const countByBranch = new Map();
  sections.forEach((sec) => {
    const label = sec.branchLabel || 'Other Branch';
    const count = (sec.banks || []).reduce((sum, b) => sum + (b.rows ? b.rows.length : 0), 0);
    if (count > 0) {
      countByBranch.set(label, (countByBranch.get(label) || 0) + count);
    }
  });
  return Array.from(countByBranch.entries())
    .map(([branchLabel, count]) => ({ branchLabel, count }))
    .sort((a, b) => a.branchLabel.localeCompare(b.branchLabel));
}

function buildGroupedFilePrefix(meta = {}) {
  if (meta.filePrefix) return meta.filePrefix;
  const lowTag = String(meta.tagFilter || '').trim().toLowerCase();
  const tagPart = normalizeAdminTag(meta.tagFilter) || (lowTag === 'other' ? 'Other' : 'All');
  const branchSlug = String(meta.branchFilter || '')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (branchSlug) {
    return `Admin_${branchSlug}_${tagPart}_Sheet`;
  }
  return meta.keepBranchGrouping ? `Admin_BranchWise_${tagPart}_Sheet` : `Admin_${tagPart}_Sheet`;
}

const CANONICAL_BREAKDOWN_ORDER = [
  'Document Submission',
  'CRM Applied',
  'CRM Not Applied',
  'L1 Finished',
  'L1 Result Waiting',
  'L1 Reject',
  'L2 Finished',
  'L2 Result Waiting',
  'L2 Reject',
  'Enrollment Waiting',
  'Enrollment',
  'Selected',
  'Joined in Manipal Training',
  'Joined in Cracket Training',
  'Loan Process Finished',
  'Loan Process Dropped',
  'Training Dropped',
  'Closed',
  'Interview Scheduled',
  'Rejected',
];

const DOC_GROUP_LOWER = new Set([
  'document submission',
  'document submitted',
  'documents submitted',
  'documents submission',
  'document verification',
  'crm applied',
  'crm not applied',
  'l1 finished',
  'l1 fininshed',
  'l1 result waiting',
  'l1 reject',
  'l1 rejected',
  'l2 finished',
  'l2 fininshed',
  'l2 result waiting',
  'l2 reject',
  'l2 rejected',
  'enrollment waiting',
  'enrollement waiting',
]);

function computeSheetStatusBreakdown(sections = []) {
  const countsMap = new Map();
  let totalCount = 0;
  let docTotalCount = 0;

  sections.forEach(sec => {
    (sec.banks || []).forEach(bank => {
      (bank.rows || []).forEach(row => {
        totalCount += 1;
        const raw = String(row?.status || 'Applied').trim() || 'Applied';
        const low = raw.toLowerCase();
        if (DOC_GROUP_LOWER.has(low) || low.includes('document')) {
          docTotalCount += 1;
        }
        const canonical =
          CANONICAL_BREAKDOWN_ORDER.find(c => c.toLowerCase() === low) ||
          (low === 'l1 fininshed' ? 'L1 Finished' : low === 'l1 rejected' ? 'L1 Reject' : low === 'l2 fininshed' ? 'L2 Finished' : low === 'l2 rejected' ? 'L2 Reject' : low === 'enrollement waiting' ? 'Enrollment Waiting' : raw);
        countsMap.set(canonical, (countsMap.get(canonical) || 0) + 1);
      });
    });
  });

  const orderIndex = new Map(CANONICAL_BREAKDOWN_ORDER.map((name, idx) => [name.toLowerCase(), idx]));
  const entries = Array.from(countsMap.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => {
      const ia = orderIndex.has(a.status.toLowerCase()) ? orderIndex.get(a.status.toLowerCase()) : 999;
      const ib = orderIndex.has(b.status.toLowerCase()) ? orderIndex.get(b.status.toLowerCase()) : 999;
      if (ia !== ib) return ia - ib;
      return b.count - a.count || a.status.localeCompare(b.status);
    });

  return { totalCount, docTotalCount, entries };
}

function computeBranchBankJobBreakdown(sections = []) {
  const branchGroups = [];
  let grandTotal = 0;

  sections.forEach(sec => {
    let branchTotal = 0;
    const banks = [];

    (sec.banks || []).forEach(bank => {
      const jobMap = new Map();
      let bankTotal = 0;
      (bank.rows || []).forEach(row => {
        const jobTitle = String(row?.jobTitle || 'N/A').trim() || 'N/A';
        jobMap.set(jobTitle, (jobMap.get(jobTitle) || 0) + 1);
        bankTotal += 1;
        branchTotal += 1;
        grandTotal += 1;
      });
      const jobs = Array.from(jobMap.entries())
        .map(([jobTitle, count]) => ({ jobTitle, count }))
        .sort((a, b) => b.count - a.count || a.jobTitle.localeCompare(b.jobTitle));
      if (jobs.length > 0) {
        banks.push({ bankName: bank.bankName, bankTotal, jobs });
      }
    });

    if (banks.length > 0) {
      branchGroups.push({ branchTitle: sec.title, branchTotal, banks });
    }
  });

  return { grandTotal, branchGroups };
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

  const includeHrName = Boolean(meta.includeHrName);
  const omitAppNo = Boolean(!includeHrName && (meta.omitApplicationNo || (!meta.keepBranchGrouping && normalizeAdminTag(meta.tagFilter) === 'Cracket')));
  const colSpan = omitAppNo ? 5 : 6;
  const fifthHeader = includeHrName ? 'HR Name' : 'Application No';
  const bodyBlocks = [];

  sections.forEach(sec => {
    bodyBlocks.push(
      `<tr><td colspan="${colSpan}" style="text-align:center;font-weight:bold;font-size:13pt;padding:12px 6px 6px 6px;border:none;">${escapeHtml(sec.title)}</td></tr>`
    );

    sec.banks.forEach(bank => {
      bodyBlocks.push(
        `<tr><td colspan="${colSpan}" style="text-align:center;font-weight:bold;font-size:11pt;padding:8px 6px 4px 6px;border:none;">${escapeHtml(bank.bankName)}</td></tr>`
      );
      bodyBlocks.push(
        `<tr>` +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;width:50px;">S.NO</th>` +
          `<th style="border:1px solid #000;text-align:left;font-weight:bold;padding:5px;width:${omitAppNo ? '185px' : '165px'};">Name</th>` +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;width:${omitAppNo ? '120px' : '110px'};">Mobile</th>` +
          `<th style="border:1px solid #000;text-align:left;font-weight:bold;padding:5px;width:${omitAppNo ? '340px' : '270px'};">Job Title</th>` +
          (omitAppNo ? '' : `<th style="border:1px solid #000;text-align:${includeHrName ? 'left' : 'center'};font-weight:bold;padding:5px;width:170px;">${fifthHeader}</th>`) +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;width:${omitAppNo ? '175px' : '140px'};">Status</th>` +
        `</tr>`
      );

      bank.rows.forEach((row, idx) => {
        const fifthCell = includeHrName ? escapeHtml(row.hrName) : '';
        bodyBlocks.push(
          `<tr>` +
            `<td style="border:1px solid #000;text-align:center;padding:5px;">${idx + 1}</td>` +
            `<td style="border:1px solid #000;text-align:left;padding:5px;">${escapeHtml(row.name)}</td>` +
            `<td style="border:1px solid #000;text-align:center;padding:5px;mso-number-format:'\\@';">${escapeHtml(row.mobile)}</td>` +
            `<td style="border:1px solid #000;text-align:left;padding:5px;">${escapeHtml(row.jobTitle)}</td>` +
            (omitAppNo ? '' : `<td style="border:1px solid #000;text-align:left;padding:5px;">${fifthCell}</td>`) +
            `<td style="border:1px solid #000;text-align:left;padding:5px;">${escapeHtml(row.status || '')}</td>` +
          `</tr>`
        );
      });

      bodyBlocks.push(`<tr><td colspan="${colSpan}" style="height:8px;border:none;"></td></tr>`);
    });
  });

  const breakdown = computeSheetStatusBreakdown(sections);
  if (breakdown.entries.length > 0) {
    bodyBlocks.push(`<tr><td colspan="${colSpan}" style="height:10px;border:none;"></td></tr>`);
    bodyBlocks.push(
      `<tr><td colspan="${colSpan}" style="text-align:left;font-weight:bold;font-size:11.5pt;padding:8px 6px;border:none;background:#ecfeff;color:#164e63;">Status Breakdown Summary (Total: ${breakdown.totalCount}${breakdown.docTotalCount > 0 ? ` | Document Submitted Total: ${breakdown.docTotalCount}` : ''})</td></tr>`
    );
    bodyBlocks.push(
      `<tr>` +
        `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;background:#f1f5f9;">S.NO</th>` +
        `<th colspan="${Math.max(1, colSpan - 2)}" style="border:1px solid #000;text-align:left;font-weight:bold;padding:5px;background:#f1f5f9;">Status</th>` +
        `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;background:#f1f5f9;">Count</th>` +
      `</tr>`
    );
    breakdown.entries.forEach((item, idx) => {
      bodyBlocks.push(
        `<tr>` +
          `<td style="border:1px solid #000;text-align:center;padding:5px;">${idx + 1}</td>` +
          `<td colspan="${Math.max(1, colSpan - 2)}" style="border:1px solid #000;text-align:left;padding:5px;font-weight:bold;">${escapeHtml(item.status)}</td>` +
          `<td style="border:1px solid #000;text-align:center;padding:5px;font-weight:bold;">${item.count}</td>` +
        `</tr>`
      );
    });
    bodyBlocks.push(
      `<tr>` +
        `<td colspan="${Math.max(1, colSpan - 1)}" style="border:1px solid #000;text-align:right;padding:5px;font-weight:bold;background:#f8fafc;">Total Candidates</td>` +
        `<td style="border:1px solid #000;text-align:center;padding:5px;font-weight:bold;background:#f8fafc;">${breakdown.totalCount}</td>` +
      `</tr>`
    );
  }

  const branchBreakdown = computeBranchBankJobBreakdown(sections);
  if (branchBreakdown.branchGroups.length > 0) {
    bodyBlocks.push(`<tr><td colspan="${colSpan}" style="height:12px;border:none;"></td></tr>`);
    bodyBlocks.push(
      `<tr><td colspan="${colSpan}" style="text-align:left;font-weight:bold;font-size:11.5pt;padding:8px 6px;border:none;background:#eff6ff;color:#1e3a8a;">Branch-Wise Bank & Job Breakdown (Total: ${branchBreakdown.grandTotal})</td></tr>`
    );
    branchBreakdown.branchGroups.forEach(bg => {
      bodyBlocks.push(
        `<tr><td colspan="${colSpan}" style="text-align:left;font-weight:bold;font-size:10.5pt;padding:6px;border:1px solid #000;background:#ecfeff;color:#164e63;">${escapeHtml(bg.branchTitle)} — Total: ${bg.branchTotal}</td></tr>`
      );
      bodyBlocks.push(
        `<tr>` +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;background:#f1f5f9;">S.NO</th>` +
          `<th style="border:1px solid #000;text-align:left;font-weight:bold;padding:5px;background:#f1f5f9;">Bank Name</th>` +
          `<th colspan="${Math.max(1, colSpan - 3)}" style="border:1px solid #000;text-align:left;font-weight:bold;padding:5px;background:#f1f5f9;">Job Title</th>` +
          `<th style="border:1px solid #000;text-align:center;font-weight:bold;padding:5px;background:#f1f5f9;">Count</th>` +
        `</tr>`
      );
      let rowNum = 0;
      bg.banks.forEach(b => {
        b.jobs.forEach(j => {
          rowNum += 1;
          bodyBlocks.push(
            `<tr>` +
              `<td style="border:1px solid #000;text-align:center;padding:5px;">${rowNum}</td>` +
              `<td style="border:1px solid #000;text-align:left;padding:5px;font-weight:bold;">${escapeHtml(b.bankName)} (${b.bankTotal})</td>` +
              `<td colspan="${Math.max(1, colSpan - 3)}" style="border:1px solid #000;text-align:left;padding:5px;">${escapeHtml(j.jobTitle)}</td>` +
              `<td style="border:1px solid #000;text-align:center;padding:5px;font-weight:bold;">${j.count}</td>` +
            `</tr>`
          );
        });
      });
      bodyBlocks.push(
        `<tr>` +
          `<td colspan="${Math.max(1, colSpan - 1)}" style="border:1px solid #000;text-align:right;padding:5px;font-weight:bold;background:#f8fafc;">Branch Total (${escapeHtml(bg.branchTitle)})</td>` +
          `<td style="border:1px solid #000;text-align:center;padding:5px;font-weight:bold;background:#f8fafc;">${bg.branchTotal}</td>` +
        `</tr>`
      );
    });
  }

  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">` +
    `<head><meta charset="utf-8" /><style>table{border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;}</style></head>` +
    `<body><table>${bodyBlocks.join('')}</table></body></html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  const suffix = meta.dateSuffix || new Date().toISOString().split('T')[0];
  const filePrefix = buildGroupedFilePrefix(meta);
  link.download = `${filePrefix}_${suffix}.xls`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  return true;
}

export async function exportGroupedApplicationsPdf(filteredApps, meta = {}) {
  const sections = buildGroupedSheetSections(filteredApps, meta);
  if (!sections.length) return false;

  // Preload FIC logo as PNG DataURL for crisp centering next to company name
  const loadLogoDataUrl = () =>
    new Promise((resolve) => {
      if (typeof window === 'undefined' || typeof Image === 'undefined') {
        return resolve(null);
      }
      if (window.__ficPdfLogoDataUrl) {
        return resolve(window.__ficPdfLogoDataUrl);
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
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
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const dataUrl = canvas.toDataURL('image/png');
            window.__ficPdfLogoDataUrl = dataUrl;
            settled = true;
            clearTimeout(timer);
            resolve(dataUrl);
          } catch {
            onFail();
          }
        };
        img.onerror = onFail;
        img.src = src;
      };

      tryLoad('/logos/fic_branch_logo.png', () => {
        tryLoad('/logo.png', () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(null);
          }
        });
      });
    });

  const ficLogoDataUrl = await loadLogoDataUrl();

  const includeHrName = Boolean(meta.includeHrName);
  const omitAppNo = Boolean(!includeHrName && (meta.omitApplicationNo || (!meta.keepBranchGrouping && normalizeAdminTag(meta.tagFilter) === 'Cracket')));
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 841.89
  const pageHeight = doc.internal.pageSize.getHeight(); // 595.28
  const marginX = 36;
  const topMargin = 38;
  const bottomMargin = 36;

  // All column configs total 769pt
  const colWidths = includeHrName
    ? [40, 122, 82, 225, 165, 135]
    : omitAppNo
    ? [46, 150, 96, 312, 165]
    : [42, 130, 86, 236, 145, 130];
  const headers = includeHrName
    ? ['S.NO', 'Name', 'Mobile', 'Job Title', 'HR Name', 'Status']
    : omitAppNo
    ? ['S.NO', 'Name', 'Mobile', 'Job Title', 'Status']
    : ['S.NO', 'Name', 'Mobile', 'Job Title', 'Application No', 'Status'];

  let y = topMargin;

  // Top Company Header: [FIC Logo] Forge India Connect Pvt. Ltd.
  const companyTitle = 'Forge India Connect Pvt. Ltd.';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  const titleWidth = doc.getTextWidth(companyTitle);
  const logoSize = ficLogoDataUrl ? 34 : 0;
  const logoGap = ficLogoDataUrl ? 10 : 0;
  const totalHeaderWidth = logoSize + logoGap + titleWidth;
  const headerStartX = (pageWidth - totalHeaderWidth) / 2;

  if (ficLogoDataUrl) {
    doc.addImage(ficLogoDataUrl, 'PNG', headerStartX, y - 4, logoSize, logoSize);
  }
  doc.text(companyTitle, headerStartX + logoSize + logoGap, y + 18);
  y += 38;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.8);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 14;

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
        if (omitAppNo) {
          drawRow([String(rIdx + 1), row.name, row.mobile, row.jobTitle, row.status || '']);
        } else {
          drawRow([String(rIdx + 1), row.name, row.mobile, row.jobTitle, includeHrName ? row.hrName : '', row.status || '']);
        }
      });

      y += 14;
    });
  });

  // Status Breakdown Summary Table at bottom of PDF
  const breakdown = computeSheetStatusBreakdown(sections);
  if (breakdown.entries.length > 0) {
    const neededHeight = 52 + (breakdown.entries.length + 2) * 22;
    if (y + Math.min(neededHeight, 120) > pageHeight - bottomMargin) {
      doc.addPage();
      y = topMargin;
    } else {
      y += 8;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(22, 78, 99);
    const summaryTitle = `Status Breakdown Summary (Total: ${breakdown.totalCount}${
      breakdown.docTotalCount > 0 ? `  |  Document Submitted: ${breakdown.docTotalCount}` : ''
    })`;
    doc.text(summaryTitle, marginX, y + 12);
    y += 22;

    const sumCols = [48, 280, 90];
    const drawSummaryRow = (cells, { isHeader = false, isTotal = false } = {}) => {
      const rowH = 21;
      if (y + rowH > pageHeight - bottomMargin) {
        doc.addPage();
        y = topMargin;
      }
      let sx = marginX;
      doc.setFont('helvetica', isHeader || isTotal ? 'bold' : 'normal');
      doc.setFontSize(9.5);
      for (let i = 0; i < sumCols.length; i++) {
        if (isHeader || isTotal) {
          doc.setFillColor(isHeader ? 236 : 248, isHeader ? 254 : 250, isHeader ? 255 : 252);
          doc.rect(sx, y, sumCols[i], rowH, 'FD');
        } else {
          doc.rect(sx, y, sumCols[i], rowH);
        }
        doc.setTextColor(15, 23, 42);
        const textY = y + 13.5;
        if (i === 0 || i === 2) {
          doc.text(String(cells[i] ?? ''), sx + sumCols[i] / 2, textY, { align: 'center' });
        } else {
          doc.text(String(cells[i] ?? ''), sx + 8, textY);
        }
        sx += sumCols[i];
      }
      y += rowH;
    };

    drawSummaryRow(['S.NO', 'Status', 'Count'], { isHeader: true });
    breakdown.entries.forEach((item, idx) => {
      drawSummaryRow([String(idx + 1), item.status, String(item.count)]);
    });
    drawSummaryRow(['', 'TOTAL CANDIDATES', String(breakdown.totalCount)], { isTotal: true });
  }

  // Branch-Wise Bank & Job Breakdown Table at bottom of PDF
  const branchBreakdown = computeBranchBankJobBreakdown(sections);
  if (branchBreakdown.branchGroups.length > 0) {
    if (y + 85 > pageHeight - bottomMargin) {
      doc.addPage();
      y = topMargin;
    } else {
      y += 16;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 58, 138);
    doc.text(`Branch-Wise Bank & Job Breakdown (Total: ${branchBreakdown.grandTotal})`, marginX, y + 12);
    y += 22;

    const bbCols = [45, 200, 434, 90]; // Total 769pt
    const drawBbHeaders = () => {
      const hH = 21;
      let hx = marginX;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      ['S.NO', 'Bank Name', 'Job Title', 'Count'].forEach((lbl, i) => {
        doc.setFillColor(241, 245, 249);
        doc.rect(hx, y, bbCols[i], hH, 'FD');
        doc.setTextColor(15, 23, 42);
        if (i === 0 || i === 3) {
          doc.text(lbl, hx + bbCols[i] / 2, y + 13.5, { align: 'center' });
        } else {
          doc.text(lbl, hx + 6, y + 13.5);
        }
        hx += bbCols[i];
      });
      y += hH;
    };

    const drawBbBanner = (text) => {
      const bH = 22;
      if (y + bH + 22 > pageHeight - bottomMargin) {
        doc.addPage();
        y = topMargin;
      }
      doc.setFillColor(236, 254, 255);
      doc.rect(marginX, y, 769, bH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(22, 78, 99);
      doc.text(text, marginX + 8, y + 14.5);
      y += bH;
    };

    const drawBbRow = (cells, { isTotal = false } = {}) => {
      doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
      doc.setFontSize(9.5);
      const wrapped = cells.map((txt, idx) => doc.splitTextToSize(String(txt ?? ''), bbCols[idx] - 12));
      const maxLines = Math.max(1, ...wrapped.map(l => l.length));
      const rH = Math.max(20, maxLines * 12 + 8);
      if (y + rH > pageHeight - bottomMargin) {
        doc.addPage();
        y = topMargin;
        drawBbHeaders();
      }
      let rx = marginX;
      for (let i = 0; i < bbCols.length; i++) {
        if (isTotal) {
          doc.setFillColor(248, 250, 252);
          doc.rect(rx, y, bbCols[i], rH, 'FD');
        } else {
          doc.rect(rx, y, bbCols[i], rH);
        }
        doc.setTextColor(15, 23, 42);
        const textY = y + 13;
        if (i === 0 || i === 3) {
          doc.text(wrapped[i], rx + bbCols[i] / 2, textY, { align: 'center' });
        } else if (isTotal && i === 2) {
          doc.text(wrapped[i], rx + bbCols[i] - 8, textY, { align: 'right' });
        } else {
          doc.text(wrapped[i], rx + 6, textY);
        }
        rx += bbCols[i];
      }
      y += rH;
    };

    branchBreakdown.branchGroups.forEach((bg) => {
      drawBbBanner(`${bg.branchTitle}  (Total: ${bg.branchTotal})`);
      drawBbHeaders();
      let idx = 0;
      bg.banks.forEach((b) => {
        b.jobs.forEach((j) => {
          idx += 1;
          drawBbRow([String(idx), `${b.bankName} (${b.bankTotal})`, j.jobTitle, String(j.count)]);
        });
      });
      drawBbRow(['', '', `Branch Total (${bg.branchTitle})`, String(bg.branchTotal)], { isTotal: true });
      y += 8;
    });
  }

  const suffix = meta.dateSuffix || new Date().toISOString().split('T')[0];
  const filePrefix = buildGroupedFilePrefix(meta);
  doc.save(`${filePrefix}_${suffix}.pdf`);
  return true;
}
