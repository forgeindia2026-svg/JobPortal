/**
 * Computes First-HR ownership across candidates who applied via 2+ distinct HRs.
 * Candidates are matched across applications by 10-digit mobile, lowercase email, or candidateId.
 * An HR's referral (direct or via an owned agent) resolves to that owning HR.
 * Ownership metadata is attached ONLY when a candidate has valid applications under 2+ distinct HRs.
 */

const normalizeMobile10 = (raw = '') => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.slice(-10);
};

const normalizeEmail = (raw = '') => {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || !s.includes('@')) return '';
  return s;
};

const isExcludedOwnershipApp = (app) => {
  if (!app) return true;
  if (app.isEnquiry) return true;
  const s = String(app.status || '').toLowerCase().trim();
  return s === 'payment pending' || s === 'unpaid' || s === 'enquiry';
};

const resolveEffectiveHrForRef = (referredBy, hrUsersMap = {}, usersById = new Map()) => {
  const refKey = String(referredBy || '').trim().toLowerCase();
  if (!refKey || refKey === 'direct') return null;

  const refUser = hrUsersMap[refKey] || null;
  if (!refUser) return null;

  if (['hr', 'wfh_hr'].includes(refUser.role)) {
    return {
      id: String(refUser.id || refUser._id || ''),
      name: refUser.name || refUser.referralCode || 'HR',
      referralCode: refUser.referralCode || referredBy,
    };
  }

  if (refUser.role === 'agent' && refUser.parentHrId) {
    const parentHr = usersById.get(String(refUser.parentHrId)) || null;
    if (parentHr && ['hr', 'wfh_hr'].includes(parentHr.role)) {
      return {
        id: String(parentHr.id || parentHr._id || ''),
        name: parentHr.name || parentHr.referralCode || 'HR',
        referralCode: parentHr.referralCode || '',
      };
    }
  }

  return null;
};

/**
 * Given all reference apps (or the full apps list), returns a lookup function/map
 * and enriches `targetApps` with multi-HR ownership metadata.
 */
function enrichApplicationsWithCandidateOwnership({
  targetApps = [],
  allReferenceApps = null,
  candidatesMap = new Map(),
  hrUsersMap = {},
  usersById = new Map(),
  viewerHrId = null,
}) {
  const sourceApps = Array.isArray(allReferenceApps) && allReferenceApps.length > 0
    ? allReferenceApps
    : targetApps;

  if (!Array.isArray(targetApps) || targetApps.length === 0) return targetApps;

  // Build Union-Find across identity tokens (m:<10digits>, e:<email>, c:<candidateId>)
  const parent = new Map();
  const findRoot = (key) => {
    if (!parent.has(key)) parent.set(key, key);
    let curr = key;
    while (parent.get(curr) !== curr) {
      curr = parent.get(curr);
    }
    let node = key;
    while (parent.get(node) !== curr) {
      const next = parent.get(node);
      parent.set(node, curr);
      node = next;
    }
    return curr;
  };
  const union = (a, b) => {
    const ra = findRoot(a);
    const rb = findRoot(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  const getIdentityKeys = (app) => {
    const cand = candidatesMap instanceof Map ? candidatesMap.get(app.candidateId) : null;
    const cDet = app.candidateDetails || {};
    const m10 = normalizeMobile10(app.candidateMobile || cand?.mobile || cDet.mobile || cDet.phone);
    const em = normalizeEmail(app.candidateEmail || cand?.email || cDet.email);
    const cid = app.candidateId && !String(app.candidateId).startsWith('usr_guest')
      ? String(app.candidateId).trim()
      : '';

    const keys = [];
    if (m10) keys.push(`m:${m10}`);
    if (em) keys.push(`e:${em}`);
    if (keys.length === 0 && cid) keys.push(`c:${cid}`);
    return keys;
  };

  // Pass 1: link candidate keys across all non-excluded HR-referred applications
  const hrEntries = [];
  sourceApps.forEach((app) => {
    if (isExcludedOwnershipApp(app)) return;
    const effectiveHr = resolveEffectiveHrForRef(app.referredBy, hrUsersMap, usersById);
    if (!effectiveHr || !effectiveHr.id) return;
    const keys = getIdentityKeys(app);
    if (keys.length === 0) return;
    for (let i = 1; i < keys.length; i++) {
      union(keys[0], keys[i]);
    }
    const ts = new Date(app.appliedAt || app.createdAt || 0).getTime() || Number.MAX_SAFE_INTEGER;
    hrEntries.push({ primaryKey: keys[0], effectiveHr, ts });
  });

  // Sort earliest application first so first element = First Owner HR
  hrEntries.sort((a, b) => a.ts - b.ts);

  // Pass 2: collect chronological distinct HRs per connected candidate root
  const componentHrsMap = new Map();
  hrEntries.forEach(({ primaryKey, effectiveHr }) => {
    const root = findRoot(primaryKey);
    if (!componentHrsMap.has(root)) {
      componentHrsMap.set(root, []);
    }
    const list = componentHrsMap.get(root);
    if (!list.some((h) => h.id === effectiveHr.id)) {
      list.push(effectiveHr);
    }
  });

  // Pass 3: enrich targetApps (only flag when candidate applied under 2+ distinct HRs)
  return targetApps.map((app) => {
    if (isExcludedOwnershipApp(app)) return app;
    const keys = getIdentityKeys(app);
    if (keys.length === 0) return app;
    const root = findRoot(keys[0]);
    const distinctHrs = componentHrsMap.get(root) || [];
    if (distinctHrs.length < 2) {
      return {
        ...app,
        hasMultipleHrApplications: false,
      };
    }

    const firstOwner = distinctHrs[0];
    const resolvedViewerHrId = viewerHrId ? String(viewerHrId) : null;
    const isOwner = resolvedViewerHrId ? String(firstOwner.id) === resolvedViewerHrId : undefined;

    return {
      ...app,
      hasMultipleHrApplications: true,
      ownerHrId: firstOwner.id,
      ownerHrName: firstOwner.name,
      ownerHrCode: firstOwner.referralCode,
      multiHrNames: distinctHrs.map((h) => h.name),
      ...(isOwner !== undefined ? { isOwnerHr: isOwner } : {}),
    };
  });
}

module.exports = {
  enrichApplicationsWithCandidateOwnership,
};
