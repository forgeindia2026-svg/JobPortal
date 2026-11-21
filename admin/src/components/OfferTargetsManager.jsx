import React, { useState, useEffect } from 'react';
import {
  Trophy, Plus, Target, Users, User, Trash2, Edit2, CheckCircle2,
  X, RefreshCw, AlertCircle, Sparkles, Building2, Gift, Check, Flame,
  Calendar, Clock, Save, ShieldAlert, Award, Zap, Tablet, Smartphone
} from 'lucide-react';

const ALL_BANKS = [
  'Bandhan Bank',
  'Axis Bank',
  'Axis Gold',
  'Suryoday Small Finance Bank',
  'Kotak Mahindra Bank',
  'Kotak Gold',
  'IDFC First Bank',
  'YES Bank',
  'HDFC Bank',
  'ICICI Bank',
  'Aditya Birla Capital',
  'Mahindra Finance'
];

const DEFAULT_COMBO_SETS = [
  {
    id: 'combo_1',
    title: 'Banking Combo',
    roles: 'Bandhan Bank (Customer Relationship Officer), Axis Bank (Assistant Manager), Aditya Birla Capital (Bank Relationship Officer)',
    targetCount: 5,
    rewardType: 'both',
    rewardAmount: 25000,
    rewardTitle: 'Brand New TAB or ₹25,000 Cash Rewards',
    extraIncentiveText: '+ Full Candidate Placement Incentives',
    description: 'Enroll candidates claim a Brand New TAB or ₹25,000 Cash!'
  },
  {
    id: 'combo_2',
    title: 'Set 2: Hybrid Banking & IT Combo',
    roles: 'Axis Bank (Customer Service Officer), Aditya Birla Capital (Sales Manager), FIC IT Track (Full Stack Java / Python Developer)',
    targetCount: 3,
    rewardType: 'both',
    rewardAmount: 25000,
    rewardTitle: 'Brand New TAB or ₹25,000 Cash',
    extraIncentiveText: '+ Full Candidate Placement Incentives',
    description: 'Enroll any 2 Banking candidates + 1 IT Training candidate to unlock a Brand New TAB or ₹25,000 Cash!'
  },
  {
    id: 'combo_3',
    title: 'Set 3: Gold Academy Power Trio',
    roles: 'Axis Bank (Gold Appraiser), Kotak Mahindra Bank (Gold Loan Officer), Suryoday Small Finance Bank (Acquisition Manager (AM))',
    targetCount: 3,
    rewardType: 'both',
    rewardAmount: 25000,
    rewardTitle: 'Brand New TAB or ₹25,000 Cash',
    extraIncentiveText: '+ Full Candidate Placement Incentives',
    description: 'Enroll candidates across Axis Gold, Kotak Gold, and Suryoday Bank to win the Mega Reward!'
  },
  {
    id: 'combo_4',
    title: 'Set 4: Master Placement Quad Combo',
    roles: 'HDFC Bank (Personal Banker / Branch Exec), Tata Capital (Loan Relationship Executive), Kotak Mahindra Bank (Branch Banking Officer), FIC IT Track (Full Stack Java / Python Developer)',
    targetCount: 4,
    rewardType: 'both',
    rewardAmount: 30000,
    rewardTitle: 'Premium TAB + ₹10,000 Cash Bonus',
    extraIncentiveText: '+ Full Candidate Placement Incentives',
    description: 'Achieve 4 closures across premium gold banks and IT training to claim the ultimate Bumper Reward!'
  }
];

export default function OfferTargetsManager({ API_URL, currentUser }) {
  const [loading, setLoading] = useState(true);
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [savingBank, setSavingBank] = useState(false);
  const [savingCombos, setSavingCombos] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Selected Bank to Configure (For Free Process)
  const [selectedBank, setSelectedBank] = useState('ALL');
  const [selectedProcess, setSelectedProcess] = useState('free'); // 'free' | 'paid'
  const [jobSearchQuery, setJobSearchQuery] = useState('');

  // Master Program State
  const [program, setProgram] = useState({
    badgeText: 'SPECIAL RECRUITMENT EVENT',
    programName: 'Special Banking Placement Drive 2026',
    subtitle: 'All 10 Partner Banks Common Drive: Team Target (20 Hires = ₹30k Team Bonus) + Individual Cash Bonuses up to ₹25,000!',
    startDate: '2026-10-29',
    endDate: '2026-11-10',
    status: 'active',
    banks: ALL_BANKS,
    bankConfigs: {}
  });

  // Current Bank Editing State (Free Process)
  const [bankTeamTarget, setBankTeamTarget] = useState({
    targetCount: 20,
    rewardAmount: 30000,
    rewardTitle: '₹30,000 Team Cash Reward',
    description: 'Complete 20 candidates in Bandhan Bank to win ₹30,000 Team Cash Bonus!'
  });

  const [bankSlabs, setBankSlabs] = useState([
    { count: 5, rewardAmount: 5000, rewardTitle: 'Incentive + ₹5,000 Cash Bonus', description: 'Close 5 candidates to unlock ₹5,000 bonus!' },
    { count: 10, rewardAmount: 10000, rewardTitle: 'Incentive + ₹10,000 Mega Bonus', description: 'Close 10 candidates to unlock ₹10,000 bonus!' },
    { count: 15, rewardAmount: 15000, rewardTitle: 'Incentive + ₹15,000 Super Bonus', description: 'Close 15 candidates to unlock ₹15,000 bonus!' },
    { count: 20, rewardAmount: 25000, rewardTitle: 'Incentive + ₹25,000 Bumper Bonus', description: 'Close 20 candidates to unlock ₹25,000 bonus!' }
  ]);

  // Paid Process (FIC Training) 4 Combo Sets State
  const [paidComboSets, setPaidComboSets] = useState(DEFAULT_COMBO_SETS);

  // Dynamic Process & Job Role targets mapping & state per bank
  const [bankJobsMap, setBankJobsMap] = useState({});
  const [bankProcessTargets, setBankProcessTargets] = useState({});
  const [allJobCards, setAllJobCards] = useState([]);
  const [savingJobId, setSavingJobId] = useState(null);
  const [togglingJobId, setTogglingJobId] = useState(null);

  // Load Data from API
  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/offer-targets/program`);
      if (res.ok) {
        const json = await res.json();
        if (json.bankJobsMap) {
          setBankJobsMap(json.bankJobsMap);
        }
        if (json.jobCards) {
          setAllJobCards(json.jobCards);
        }
        if (json.program) {
          setProgram(prev => ({
            ...prev,
            ...json.program,
            badgeText: json.program.badgeText || prev.badgeText || 'SPECIAL RECRUITMENT EVENT'
          }));
          syncBankState(selectedBank, selectedProcess, json.program.bankConfigs);

          if (json.program.paidComboSets && json.program.paidComboSets.length > 0) {
            setPaidComboSets(json.program.paidComboSets.map(s => ({
              ...s,
              roles: Array.isArray(s.roles) ? s.roles.join(', ') : (s.roles || '')
            })));
          }
        }
      }
    } catch (err) {
      console.error('Error loading program targets:', err);
    } finally {
      setLoading(false);
    }
  };

  // Immediate 1-Click Auto-Save Visibility Toggle directly to Database
  const handleToggleJobVisibility = async (card) => {
    const isCurrentlyLive = card.enabled !== false;
    const newEnabled = !isCurrentlyLive;

    try {
      setTogglingJobId(card.jobId);
      setErrorMsg('');
      setSuccessMsg('');

      // 1. Optimistic instant UI update
      setAllJobCards(prev => prev.map(c => c.jobId === card.jobId ? { ...c, enabled: newEnabled } : c));

      // 2. Immediate persistent save to MongoDB
      const res = await fetch(`${API_URL}/api/offer-targets/job-target`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: card.jobId,
          jobTitle: card.jobTitle,
          bankName: card.bankName,
          enabled: newEnabled
        })
      });

      if (res.ok) {
        const statusLabel = newEnabled ? 'VISIBLE on HR Portal ✅' : 'HIDDEN from HR Portal ❌';
        setSuccessMsg(`Saved to Database! ${card.bankName} (${card.jobTitle}) is now ${statusLabel}.`);
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        // Revert on failure
        setAllJobCards(prev => prev.map(c => c.jobId === card.jobId ? { ...c, enabled: isCurrentlyLive } : c));
        setErrorMsg(`Failed to update visibility for ${card.jobTitle}.`);
      }
    } catch (err) {
      console.error('Error toggling job visibility:', err);
      setAllJobCards(prev => prev.map(c => c.jobId === card.jobId ? { ...c, enabled: isCurrentlyLive } : c));
      setErrorMsg('Network error while saving visibility status.');
    } finally {
      setTogglingJobId(null);
    }
  };

  const handleUpdateJobField = (jobId, field, val) => {
    setAllJobCards(prev => prev.map(c => {
      if (c.jobId !== jobId) return c;
      if (field === 'enabled') {
        return { ...c, enabled: val };
      }
      if (field.startsWith('teamTarget.')) {
        const sub = field.replace('teamTarget.', '');
        const currentTeam = c.teamTarget || {
          targetCount: 20,
          rewardAmount: 30000,
          rewardTitle: '₹30,000 Team Cash Reward',
          description: `Complete 20 candidates in ${c.bankName} to win ₹30,000 Team Cash Bonus!`
        };
        return {
          ...c,
          teamTarget: {
            ...currentTeam,
            [sub]: val
          }
        };
      }
      if (field.startsWith('slab.')) {
        const parts = field.split('.');
        const sIdx = Number(parts[1]);
        const sField = parts[2];
        const defaultSlabs = [
          { count: 5, rewardAmount: 5000, rewardTitle: 'Milestone 1', description: '' },
          { count: 10, rewardAmount: 10000, rewardTitle: 'Milestone 2', description: '' },
          { count: 15, rewardAmount: 15000, rewardTitle: 'Milestone 3', description: '' },
          { count: 20, rewardAmount: 25000, rewardTitle: 'Milestone 4', description: '' }
        ];
        const newSlabs = (c.individualSlabs && c.individualSlabs.length === 4)
          ? [...c.individualSlabs]
          : defaultSlabs.map((s, idx) => ({ ...s, ...(c.individualSlabs?.[idx] || {}) }));
        if (newSlabs[sIdx]) {
          newSlabs[sIdx] = { ...newSlabs[sIdx], [sField]: val };
        }
        return { ...c, individualSlabs: newSlabs };
      }
      return { ...c, [field]: val };
    }));
  };

  const handleSaveJobTarget = async (card) => {
    try {
      setSavingJobId(card.jobId);
      setErrorMsg('');
      setSuccessMsg('');

      const team = card.teamTarget || {
        targetCount: 20,
        rewardAmount: 30000,
        rewardTitle: '₹30,000 Team Cash Reward',
        description: `Complete 20 candidates in ${card.bankName} to win ₹30,000 Team Cash Bonus!`
      };

      const cleanTeamTarget = {
        targetCount: Number(team.targetCount) || 20,
        rewardAmount: Number(team.rewardAmount) || 30000,
        rewardTitle: team.rewardTitle || '₹30,000 Team Cash Reward',
        description: team.description || ''
      };

      const slabs = (card.individualSlabs && card.individualSlabs.length === 4)
        ? card.individualSlabs
        : [
            { count: 5, rewardAmount: 5000, rewardTitle: 'Milestone 1', description: '' },
            { count: 10, rewardAmount: 10000, rewardTitle: 'Milestone 2', description: '' },
            { count: 15, rewardAmount: 15000, rewardTitle: 'Milestone 3', description: '' },
            { count: 20, rewardAmount: 25000, rewardTitle: 'Milestone 4', description: '' }
          ];

      const cleanSlabs = slabs.map((s, idx) => ({
        count: Number(s.count) || ((idx + 1) * 5),
        rewardAmount: Number(s.rewardAmount) || ((idx + 1) * 5000),
        rewardTitle: s.rewardTitle || `Milestone ${idx + 1}`,
        description: s.description || ''
      }));

      const isEnabled = card.enabled === false ? false : true;

      const res = await fetch(`${API_URL}/api/offer-targets/job-target`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: card.jobId,
          jobTitle: card.jobTitle,
          bankName: card.bankName,
          enabled: isEnabled,
          teamTarget: cleanTeamTarget,
          individualSlabs: cleanSlabs
        })
      });

      if (res.ok) {
        setSuccessMsg(`✅ Target for ${card.bankName} (${card.jobTitle}) saved in database successfully! Live portal & HR updated.`);
        await loadData();
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        setErrorMsg(`Failed to save target for ${card.jobTitle}.`);
      }
    } catch (err) {
      console.error('Error saving job target:', err);
      setErrorMsg('Network error while saving job target.');
    } finally {
      setSavingJobId(null);
    }
  };

  useEffect(() => {
    loadData();
  }, [API_URL]);

  // Sync inputs when bank changes
  const syncBankState = (bankName, processType, configsMap) => {
    const configs = configsMap || program.bankConfigs || {};
    const bankConf = configs[bankName] || {};

    const team = bankConf.freeTeamTarget || {
      targetCount: 20,
      rewardAmount: 30000,
      rewardTitle: '₹30,000 Team Cash Reward',
      description: `Complete 20 candidates in ${bankName} to win ₹30,000 Team Cash Bonus!`
    };
    const slabs = bankConf.freeIndividualSlabs || [
      { count: 5, rewardAmount: 5000, rewardTitle: 'Incentive + ₹5,000 Cash Bonus', description: `Close 5 candidates in ${bankName} to unlock ₹5,000 bonus!` },
      { count: 10, rewardAmount: 10000, rewardTitle: 'Incentive + ₹10,000 Mega Bonus', description: `Close 10 candidates in ${bankName} to unlock ₹10,000 bonus!` },
      { count: 15, rewardAmount: 15000, rewardTitle: 'Incentive + ₹15,000 Super Bonus', description: `Close 15 candidates in ${bankName} to unlock ₹15,000 bonus!` },
      { count: 20, rewardAmount: 25000, rewardTitle: 'Incentive + ₹25,000 Bumper Bonus', description: `Close 20 candidates in ${bankName} to unlock ₹25,000 bonus!` }
    ];
    setBankTeamTarget(team);
    setBankSlabs(slabs);
    setBankProcessTargets(bankConf.processTargets || {});
  };

  const handleUpdateProcessTarget = (jobTitle, field, val) => {
    setBankProcessTargets(prev => {
      const isGold = (jobTitle || '').toLowerCase().includes('gold');
      const existing = prev[jobTitle] || {
        targetCount: 5,
        rewardAmount: 10000,
        rewardTitle: isGold ? '🪙 Gold Loan Cash Reward' : 'Incentive + ₹10,000 Cash Bonus',
        description: `Close 5 candidates in ${jobTitle} to unlock this reward!`
      };
      return {
        ...prev,
        [jobTitle]: {
          ...existing,
          [field]: val
        }
      };
    });
  };

  const handleBankChange = (newBank) => {
    setSelectedBank(newBank);
    syncBankState(newBank, selectedProcess, program.bankConfigs);
  };

  const handleProcessChange = (newProcess) => {
    setSelectedProcess(newProcess);
  };

  const handleUpdateSlab = (idx, field, val) => {
    const updated = [...bankSlabs];
    updated[idx] = { ...updated[idx], [field]: val };
    setBankSlabs(updated);
  };

  const handleUpdateComboSet = (idx, field, val) => {
    const updated = [...paidComboSets];
    updated[idx] = { ...updated[idx], [field]: val };
    setPaidComboSets(updated);
  };

  // Helper to parse comma-separated roles into structured [{ bank, role }] array
  const parseRoleSlots = (rolesStr) => {
    if (!rolesStr) return [{ bank: '', role: '' }];
    const items = typeof rolesStr === 'string'
      ? rolesStr.split(',').map(s => s.trim()).filter(Boolean)
      : (Array.isArray(rolesStr) ? rolesStr : []);
    if (items.length === 0) return [{ bank: '', role: '' }];

    return items.map(item => {
      const match = item.match(/^(.*?)\s*\((.*?)\)$/);
      if (match) {
        return { bank: match[1].trim(), role: match[2].trim() };
      }
      if (item.includes(' - ')) {
        const parts = item.split(' - ');
        return { bank: parts[0].trim(), role: parts[1].trim() };
      }
      return { bank: item.trim(), role: '' };
    });
  };

  // Helper to serialize slot objects back to "Bank (Role), Bank (Role)" format
  const serializeSlots = (slots) => {
    return slots
      .map(s => {
        const b = (s.bank || '').trim();
        const r = (s.role || '').trim();
        if (!b && !r) return '';
        if (b && r) return `${b} (${r})`;
        return b || r;
      })
      .filter(Boolean)
      .join(', ');
  };

  const handleUpdateSlot = (comboIdx, slotIdx, field, value) => {
    const currentSlots = parseRoleSlots(paidComboSets[comboIdx]?.roles);
    if (!currentSlots[slotIdx]) {
      currentSlots[slotIdx] = { bank: '', role: '' };
    }
    currentSlots[slotIdx][field] = value;
    handleUpdateComboSet(comboIdx, 'roles', serializeSlots(currentSlots));
  };

  const handleAddSlot = (comboIdx) => {
    const currentSlots = parseRoleSlots(paidComboSets[comboIdx]?.roles);
    currentSlots.push({ bank: '', role: '' });
    handleUpdateComboSet(comboIdx, 'roles', serializeSlots(currentSlots));
  };

  const handleRemoveSlot = (comboIdx, slotIdx) => {
    const currentSlots = parseRoleSlots(paidComboSets[comboIdx]?.roles);
    if (currentSlots.length <= 1) {
      handleUpdateComboSet(comboIdx, 'roles', '');
      return;
    }
    currentSlots.splice(slotIdx, 1);
    handleUpdateComboSet(comboIdx, 'roles', serializeSlots(currentSlots));
  };

  // Save Campaign Master Settings
  const handleSaveCampaign = async (e) => {
    e && e.preventDefault && e.preventDefault();
    try {
      setSavingCampaign(true);
      setErrorMsg('');
      setSuccessMsg('');

      const res = await fetch(`${API_URL}/api/offer-targets/program`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          badgeText: program.badgeText || 'SPECIAL RECRUITMENT EVENT',
          programName: program.programName,
          subtitle: program.subtitle,
          startDate: program.startDate,
          endDate: program.endDate,
          status: program.status
        })
      });

      if (res.ok) {
        setSuccessMsg('✅ Campaign Drive Name, Badge & Dates saved successfully! Live portal updated.');
        setTimeout(() => setSuccessMsg(''), 5000);
        await loadData();
      } else {
        const errJson = await res.json().catch(() => ({}));
        setErrorMsg(errJson.error || 'Failed to update campaign timeline.');
      }
    } catch (err) {
      console.error('Error updating campaign:', err);
      setErrorMsg('Network error while updating campaign. Please retry.');
    } finally {
      setSavingCampaign(false);
    }
  };

  // Save Free Bank Targets
  const handleSaveBankTarget = async (e) => {
    e && e.preventDefault && e.preventDefault();
    try {
      setSavingBank(true);
      setErrorMsg('');
      setSuccessMsg('');

      const payload = {
        bankName: selectedBank,
        freeTeamTarget: bankTeamTarget,
        freeIndividualSlabs: bankSlabs,
        processTargets: bankProcessTargets
      };

      let saveSuccess = false;
      try {
        const res = await fetch(`${API_URL}/api/offer-targets/bank-target`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) saveSuccess = true;
      } catch (err1) {
        console.warn('Direct /bank-target call failed, falling back to /program:', err1);
      }

      if (!saveSuccess) {
        const existingConfigs = program.bankConfigs || {};
        const updatedConfigs = {
          ...existingConfigs,
          [selectedBank]: {
            ...(existingConfigs[selectedBank] || {}),
            freeTeamTarget: bankTeamTarget,
            freeIndividualSlabs: bankSlabs,
            processTargets: bankProcessTargets
          }
        };

        const resFallback = await fetch(`${API_URL}/api/offer-targets/program`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bankConfigs: updatedConfigs })
        });
        if (resFallback.ok) saveSuccess = true;
      }

      if (saveSuccess) {
        setSuccessMsg(`✅ Targets for ${selectedBank} (Free Process) saved successfully!`);
        setTimeout(() => setSuccessMsg(''), 5000);
        await loadData();
      } else {
        setErrorMsg(`Failed to save targets for ${selectedBank}.`);
      }
    } catch (err) {
      console.error('Error saving bank target:', err);
      setErrorMsg('Network error while saving bank target.');
    } finally {
      setSavingBank(false);
    }
  };

  // Save Paid Process (FIC Training) 4 Combo Sets
  const handleSavePaidComboSets = async (e) => {
    e && e.preventDefault && e.preventDefault();
    try {
      setSavingCombos(true);
      setErrorMsg('');
      setSuccessMsg('');

      const normalizedSets = paidComboSets.map(s => ({
        ...s,
        targetCount: Number(s.targetCount) || 3,
        rewardAmount: Number(s.rewardAmount) || 25000,
        roles: typeof s.roles === 'string'
          ? s.roles.split(',').map(r => r.trim()).filter(Boolean)
          : (s.roles || [])
      }));

      let saveSuccess = false;

      try {
        const res = await fetch(`${API_URL}/api/offer-targets/paid-combo-sets`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ comboSets: normalizedSets })
        });
        if (res.ok) saveSuccess = true;
      } catch (err1) {
        console.warn('Direct /paid-combo-sets failed, falling back to /program:', err1);
      }

      if (!saveSuccess) {
        const resFallback = await fetch(`${API_URL}/api/offer-targets/program`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paidComboSets: normalizedSets })
        });
        if (resFallback.ok) saveSuccess = true;
      }

      if (saveSuccess) {
        setSuccessMsg('✅ All 4 FIC Training Combo Sets & TAB / ₹25k Rewards saved successfully!');
        setTimeout(() => setSuccessMsg(''), 5000);
        await loadData();
      } else {
        setErrorMsg('Failed to save FIC Training Combo Sets. Please retry.');
      }
    } catch (err) {
      console.error('Error saving paid combo sets:', err);
      setErrorMsg('Network error while saving combo sets.');
    } finally {
      setSavingCombos(false);
    }
  };

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '1rem' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, color: '#0f172a' }}>
              Offers and Targets Management
            </h2>
            <span style={{ background: '#fef3c7', color: '#b45309', padding: '3px 10px', borderRadius: '14px', fontSize: '0.75rem', fontWeight: 800 }}>
              Dynamic Database Config
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: '#64748b' }}>
            Configure Campaign Master Dates, Free Process Bank Drives, and Paid Process (FIC Training) 4 Combo Sets (TAB / ₹25k Cash).
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 16px',
            borderRadius: '10px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            color: '#334155',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
          }}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span>{loading ? 'Refreshing...' : 'Refresh Data'}</span>
        </button>
      </div>

      {/* SUCCESS & ERROR ALERTS */}
      {successMsg && (
        <div style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0', color: '#065f46', padding: '12px 18px', borderRadius: '12px', marginBottom: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} color="#059669" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div style={{ background: '#fef2f2', border: '1.5px solid #fecaca', color: '#b91c1c', padding: '12px 18px', borderRadius: '12px', marginBottom: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={18} color="#dc2626" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* SECTION 1: CAMPAIGN MASTER SETTINGS & TIMELINE */}
      <div
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, #fffbf5 100%)',
          borderRadius: '20px',
          border: '2px solid #fed7aa',
          padding: '1.75rem',
          marginBottom: '2rem',
          boxShadow: '0 8px 24px -6px rgba(234, 88, 12, 0.12)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ background: '#ffedd5', color: '#ea580c', padding: '4px 10px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 900 }}>
                STEP 1
              </span>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900, color: '#9a3412', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Flame size={20} color="#ea580c" />
                <span>Campaign Event Master Settings (Name, Badge & Dates)</span>
              </h3>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#78350f' }}>
              Change the Event Badge, Campaign Name, Subtitle, and Start/End Dates displayed across the portal.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveCampaign}
            disabled={savingCampaign}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
              color: '#ffffff',
              border: 'none',
              padding: '10px 24px',
              borderRadius: '12px',
              fontSize: '0.92rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 6px 16px -2px rgba(234, 88, 12, 0.4)',
              transition: 'all 0.18s ease'
            }}
          >
            <Save size={16} />
            <span>{savingCampaign ? 'Saving Campaign...' : '💾 Save Campaign Event Details'}</span>
          </button>
        </div>

        <form onSubmit={handleSaveCampaign}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, color: '#431407', marginBottom: '6px' }}>
                🏷️ Event Badge Text (Card Top Badge)
              </label>
              <input
                type="text"
                value={program.badgeText || ''}
                onChange={e => setProgram({ ...program, badgeText: e.target.value })}
                placeholder="e.g. SPECIAL RECRUITMENT EVENT or FESTIVE DRIVE"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #fdba74',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  color: '#9a3412',
                  background: '#ffffff'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, color: '#431407', marginBottom: '6px' }}>
                📢 Campaign / Drive Name (Main Title)
              </label>
              <input
                type="text"
                value={program.programName || ''}
                onChange={e => setProgram({ ...program, programName: e.target.value })}
                required
                placeholder="e.g. Special Banking Placement Drive 2026"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #fdba74',
                  fontSize: '0.94rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  background: '#ffffff'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, color: '#431407', marginBottom: '6px' }}>
                📅 Event Start Date
              </label>
              <input
                type="date"
                value={program.startDate || ''}
                onChange={e => setProgram({ ...program, startDate: e.target.value })}
                required
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.92rem', fontWeight: 700, background: '#ffffff' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, color: '#431407', marginBottom: '6px' }}>
                ⏰ Event End Date (Countdown Target)
              </label>
              <input
                type="date"
                value={program.endDate || ''}
                onChange={e => setProgram({ ...program, endDate: e.target.value })}
                required
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '2px solid #ea580c', fontSize: '0.92rem', fontWeight: 800, color: '#c2410c', background: '#ffffff' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, color: '#431407', marginBottom: '6px' }}>
                ⚡ Campaign Status
              </label>
              <select
                value={program.status || 'active'}
                onChange={e => setProgram({ ...program, status: e.target.value })}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.92rem', fontWeight: 700, background: '#ffffff' }}
              >
                <option value="active">Active (Visible on Portal)</option>
                <option value="inactive">Inactive (Hidden)</option>
                <option value="completed">Completed / Closed</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, color: '#431407', marginBottom: '6px' }}>
              📝 Subtitle & Reward Highlights Description
            </label>
            <input
              type="text"
              value={program.subtitle || ''}
              onChange={e => setProgram({ ...program, subtitle: e.target.value })}
              placeholder="e.g. All 10 Partner Banks Common Drive..."
              style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem', background: '#ffffff' }}
            />
          </div>
        </form>
      </div>

      {/* SECTION 2: PROCESS SELECTOR (FREE PROCESS vs PAID FIC TRAINING) */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '20px',
          border: '1.5px solid #e2e8f0',
          padding: '1.75rem',
          boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '4px 10px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 900 }}>
                STEP 2
              </span>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900, color: '#0f172a' }}>
                {selectedProcess === 'free'
                  ? 'Free Process: Bank-Wise Target & Reward Slab Configuration (10 Partner Banks)'
                  : 'Paid Process: FIC Training 4 Combo Sets & Mega Rewards Manager (TAB or ₹25k Cash)'}
              </h3>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              {selectedProcess === 'free'
                ? 'Configure Team Goals and Individual Slabs for each of the 10 partner banks.'
                : 'Configure the 4 specialized academy combo challenges (Axis Gold, Kotak Gold, Surya, 2 Bank + 1 IT) to win a Brand New TAB or ₹25k Cash!'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => handleProcessChange('free')}
              style={{
                padding: '9px 18px',
                borderRadius: '10px',
                border: selectedProcess === 'free' ? '2px solid #ea580c' : '1px solid #cbd5e1',
                background: selectedProcess === 'free' ? '#fff7ed' : '#ffffff',
                color: selectedProcess === 'free' ? '#c2410c' : '#64748b',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer'
              }}
            >
              Free Process (10 Banks)
            </button>
            <button
              type="button"
              onClick={() => handleProcessChange('paid')}
              style={{
                padding: '9px 18px',
                borderRadius: '10px',
                border: selectedProcess === 'paid' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                background: selectedProcess === 'paid' ? '#eff6ff' : '#ffffff',
                color: selectedProcess === 'paid' ? '#1d4ed8' : '#64748b',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer'
              }}
            >
              Paid Process (4 FIC Combos)
            </button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* SUB-SECTION A: FREE PROCESS CONFIG (JOB-BY-JOB FOR ALL BANKS)  */}
        {/* ============================================================== */}
        {selectedProcess === 'free' && (() => {
          const distinctBanks = Array.from(new Set(allJobCards.map(c => c.bankName).filter(Boolean)));
          const filteredJobs = allJobCards.filter(card => {
            const matchesBank = selectedBank === 'ALL' || card.bankName === selectedBank;
            const matchesSearch = !jobSearchQuery.trim() || 
              (card.jobTitle || '').toLowerCase().includes(jobSearchQuery.toLowerCase()) ||
              (card.bankName || '').toLowerCase().includes(jobSearchQuery.toLowerCase());
            return matchesBank && matchesSearch;
          });

          return (
            <div>
              {/* Top Controls: Bank Selector & Search */}
              <div style={{ background: '#f8fafc', borderRadius: '16px', border: '1.5px solid #cbd5e1', padding: '1.25rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '1rem' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Building2 size={22} color="#0284c7" />
                      <span>Bank Jobs Target & Visibility Manager</span>
                    </h4>
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                      Configure targets for each job role across all partner banks. Toggle <strong>[Visible / Hidden]</strong> to control exactly which jobs appear on the HR Portal!
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, padding: '5px 12px', borderRadius: '8px', background: '#e0f2fe', color: '#0369a1' }}>
                      {allJobCards.filter(c => c.enabled !== false).length} Active / {allJobCards.filter(c => c.enabled === false).length} Hidden
                    </span>
                  </div>
                </div>

                {/* Bank Filter Tabs */}
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>
                    FILTER BY BANK:
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedBank('ALL')}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '20px',
                        border: selectedBank === 'ALL' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                        background: selectedBank === 'ALL' ? '#0284c7' : '#ffffff',
                        color: selectedBank === 'ALL' ? '#ffffff' : '#334155',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      All Banks ({allJobCards.length})
                    </button>
                    {distinctBanks.map(b => {
                      const count = allJobCards.filter(c => c.bankName === b).length;
                      const isSelected = selectedBank === b;
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setSelectedBank(b)}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '20px',
                            border: isSelected ? '2px solid #0284c7' : '1px solid #cbd5e1',
                            background: isSelected ? '#0284c7' : '#ffffff',
                            color: isSelected ? '#ffffff' : '#334155',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                        >
                          {b} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Search Bar */}
                <div>
                  <input
                    type="text"
                    value={jobSearchQuery}
                    onChange={e => setJobSearchQuery(e.target.value)}
                    placeholder="🔍 Search by Job Title or Bank (e.g. Gold Loan, Assistant Manager, CASA)..."
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      background: '#ffffff'
                    }}
                  />
                </div>
              </div>

              {/* Jobs List */}
              {filteredJobs.length === 0 ? (
                <div style={{ padding: '2.5rem', textAlign: 'center', background: '#f8fafc', borderRadius: '16px', border: '1.5px dashed #cbd5e1', color: '#64748b' }}>
                  <AlertCircle size={32} color="#94a3b8" style={{ marginBottom: '8px' }} />
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem' }}>No bank jobs found matching the selected filters.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {filteredJobs.map(card => {
                    const isLive = card.enabled !== false;
                    const team = card.teamTarget || {
                      targetCount: 20,
                      rewardAmount: 30000,
                      rewardTitle: '₹30,000 Team Cash Reward',
                      description: `Complete 20 candidates in ${card.bankName} to win ₹30,000 Team Cash Bonus!`
                    };
                    const slabs = (card.individualSlabs && card.individualSlabs.length > 0) ? card.individualSlabs : [
                      { count: 5, rewardAmount: 5000 },
                      { count: 10, rewardAmount: 10000 },
                      { count: 15, rewardAmount: 15000 },
                      { count: 20, rewardAmount: 25000 }
                    ];
                    const isSaving = savingJobId === card.jobId;

                    return (
                      <div
                        key={card.jobId}
                        style={{
                          background: isLive ? '#ffffff' : '#f8fafc',
                          borderRadius: '18px',
                          border: isLive ? '2px solid #0284c7' : '1.5px dashed #94a3b8',
                          padding: '1.5rem',
                          boxShadow: isLive ? '0 8px 24px -4px rgba(2, 132, 199, 0.12)' : 'none',
                          opacity: isLive ? 1 : 0.75,
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {/* Card Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
                              <span
                                style={{
                                  background: '#0369a1',
                                  color: '#ffffff',
                                  padding: '4px 10px',
                                  borderRadius: '8px',
                                  fontSize: '0.76rem',
                                  fontWeight: 900,
                                  letterSpacing: '0.3px'
                                }}
                              >
                                {card.bankName}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                                ID: {card.jobId}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 800, background: '#dcfce7', padding: '2px 8px', borderRadius: '6px' }}>
                                Total Closures: {card.totalClosures || 0}
                              </span>
                            </div>

                            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900, color: '#0f172a' }}>
                              {card.jobTitle}
                            </h3>
                          </div>

                          {/* Visibility Toggle Button (Auto-saves immediately to MongoDB on click) */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleJobVisibility(card)}
                              disabled={togglingJobId === card.jobId}
                              title="Click to toggle and instantly save visibility to database"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '8px 16px',
                                borderRadius: '10px',
                                border: 'none',
                                background: isLive ? '#dcfce7' : '#fee2e2',
                                color: isLive ? '#15803d' : '#b91c1c',
                                fontWeight: 800,
                                fontSize: '0.82rem',
                                cursor: 'pointer',
                                boxShadow: isLive ? '0 2px 6px rgba(21, 128, 61, 0.15)' : '0 2px 6px rgba(185, 28, 28, 0.15)',
                                opacity: togglingJobId === card.jobId ? 0.6 : 1
                              }}
                            >
                              {togglingJobId === card.jobId ? (
                                <span>Saving...</span>
                              ) : isLive ? (
                                <>
                                  <CheckCircle2 size={16} />
                                  <span>Visible on HR Portal</span>
                                </>
                              ) : (
                                <>
                                  <X size={16} />
                                  <span>Hidden from Portal</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSaveJobTarget(card)}
                              disabled={isSaving}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                                color: '#ffffff',
                                border: 'none',
                                padding: '9px 18px',
                                borderRadius: '10px',
                                fontSize: '0.88rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)'
                              }}
                            >
                              <Save size={15} />
                              <span>{isSaving ? 'Saving...' : '💾 Save Target'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Grid of Team Target + Individual Slabs */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
                          {/* 1. Team Target Box */}
                          <div style={{ background: '#f8fafc', borderRadius: '14px', border: '1.5px solid #e2e8f0', padding: '1.2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                              <Users size={18} color="#0284c7" />
                              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 900, color: '#0f172a' }}>
                                Team Goal for {card.jobTitle}
                              </h4>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                              <div>
                                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>
                                  Target Hires
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={team.targetCount || 20}
                                  onChange={e => handleUpdateJobField(card.jobId, 'teamTarget.targetCount', Number(e.target.value))}
                                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 800 }}
                                />
                              </div>

                              <div>
                                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>
                                  Team Cash Reward (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="1000"
                                  value={team.rewardAmount || 30000}
                                  onChange={e => handleUpdateJobField(card.jobId, 'teamTarget.rewardAmount', Number(e.target.value))}
                                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 900, color: '#047857' }}
                                />
                              </div>
                            </div>

                            <div style={{ marginBottom: '10px' }}>
                              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>
                                Reward Title
                              </label>
                              <input
                                type="text"
                                value={team.rewardTitle || '₹30,000 Team Cash Reward'}
                                onChange={e => handleUpdateJobField(card.jobId, 'teamTarget.rewardTitle', e.target.value)}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.84rem' }}
                              />
                            </div>

                            <div>
                              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#475569', marginBottom: '4px' }}>
                                Reward Description
                              </label>
                              <input
                                type="text"
                                value={team.description || `Complete ${team.targetCount || 20} candidates to win ${team.rewardTitle || '₹30,000 Team Cash Reward'}!`}
                                onChange={e => handleUpdateJobField(card.jobId, 'teamTarget.description', e.target.value)}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                              />
                            </div>
                          </div>

                          {/* 2. Individual Milestones Box */}
                          <div style={{ background: '#f8fafc', borderRadius: '14px', border: '1.5px solid #e2e8f0', padding: '1.2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                              <Target size={18} color="#059669" />
                              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 900, color: '#0f172a' }}>
                                Personal Milestones (4 Tiers)
                              </h4>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                              {slabs.map((slab, sIdx) => (
                                <div key={sIdx} style={{ background: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '10px' }}>
                                  <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0284c7', marginBottom: '6px' }}>
                                    Tier {sIdx + 1} Milestone
                                  </div>
                                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '6px' }}>
                                    <div>
                                      <label style={{ display: 'block', fontSize: '0.68rem', color: '#64748b' }}>Hires</label>
                                      <input
                                        type="number"
                                        min="1"
                                        value={slab.count || ((sIdx + 1) * 5)}
                                        onChange={e => handleUpdateJobField(card.jobId, `slab.${sIdx}.count`, Number(e.target.value))}
                                        style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 800, fontSize: '0.82rem' }}
                                      />
                                    </div>
                                    <div>
                                      <label style={{ display: 'block', fontSize: '0.68rem', color: '#64748b' }}>Bonus (₹)</label>
                                      <input
                                        type="number"
                                        min="0"
                                        step="500"
                                        value={slab.rewardAmount || ((sIdx + 1) * 5000)}
                                        onChange={e => handleUpdateJobField(card.jobId, `slab.${sIdx}.rewardAmount`, Number(e.target.value))}
                                        style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 900, color: '#047857', fontSize: '0.82rem' }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* ============================================================== */}
        {/* SUB-SECTION B: PAID PROCESS (FIC TRAINING 4 COMBO SETS)        */}
        {/* ============================================================== */}
        {selectedProcess === 'paid' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', border: '1.5px solid #334155', borderRadius: '14px', padding: '12px 18px', flex: 1, minWidth: '280px', color: '#ffffff' }}>
                <div style={{ fontSize: '0.92rem', fontWeight: 900, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Tablet size={18} color="#fbbf24" />
                  <span>Grand Bumper Reward: Brand New TAB (Tablet) OR ₹25,000 Cash Prize + Incentives</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: '3px' }}>
                  Candidates enrolled in these 4 Combo Sets count toward winning the Tablet or ₹25,000 Cash on top of all referral incentives!
                </div>
              </div>

              <button
                type="button"
                onClick={handleSavePaidComboSets}
                disabled={savingCombos}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
                  color: '#ffffff',
                  border: '1px solid #3b82f6',
                  padding: '12px 28px',
                  borderRadius: '12px',
                  fontSize: '0.96rem',
                  fontWeight: 900,
                  cursor: 'pointer',
                  boxShadow: '0 6px 18px -2px rgba(15, 23, 42, 0.4)'
                }}
              >
                <Save size={18} />
                <span>{savingCombos ? 'Saving...' : '💾 Save All 4 FIC Training Sets'}</span>
              </button>
            </div>

            {/* 4 COMBO CARDS GRID */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
              {paidComboSets.map((set, idx) => (
                <div
                  key={set.id || idx}
                  style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1.5px solid #e2e8f0',
                    padding: '1.25rem',
                    boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0', padding: '3px 10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800 }}>
                      SET {idx + 1} CHALLENGE
                    </span>
                    <span style={{ fontSize: '1.2rem' }}>
                      {idx === 0 ? '🏆' : idx === 1 ? '⚡' : idx === 2 ? '🥇' : '💎'}
                    </span>
                  </div>

                  {/* Set Title */}
                  <div style={{ marginBottom: '10px' }}>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                      Set Title / Challenge Name
                    </label>
                    <input
                      type="text"
                      value={set.title}
                      onChange={e => handleUpdateComboSet(idx, 'title', e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}
                    />
                  </div>

                  {/* Structured Bank & Specific Role Slots Builder */}
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155' }}>
                        Partner Banks & Specific Roles ({parseRoleSlots(set.roles).length} Banks)
                      </label>
                      <button
                        type="button"
                        onClick={() => handleAddSlot(idx)}
                        style={{
                          background: '#f0fdf4',
                          border: '1px solid #86efac',
                          color: '#15803d',
                          borderRadius: '6px',
                          padding: '2px 8px',
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                      >
                        <Plus size={11} />
                        <span>Add Bank</span>
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {parseRoleSlots(set.roles).map((slot, sIdx) => (
                        <div
                          key={sIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: '#f8fafc',
                            border: '1.5px solid #e2e8f0',
                            borderRadius: '8px',
                            padding: '6px 8px'
                          }}
                        >
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', minWidth: '18px' }}>
                            #{sIdx + 1}
                          </span>

                          {/* Bank Name Selector / Input */}
                          <div style={{ flex: '1.1', minWidth: 0 }}>
                            <input
                              type="text"
                              list={`banks-list-${idx}-${sIdx}`}
                              value={slot.bank}
                              onChange={e => handleUpdateSlot(idx, sIdx, 'bank', e.target.value)}
                              placeholder="Select / Type Bank Name"
                              style={{
                                width: '100%',
                                padding: '5px 8px',
                                borderRadius: '6px',
                                border: '1px solid #cbd5e1',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                color: '#0f172a',
                                background: '#ffffff',
                                boxSizing: 'border-box'
                              }}
                            />
                            <datalist id={`banks-list-${idx}-${sIdx}`}>
                              <option value="Any 2 Banking Candidates" />
                              <option value="FIC IT Track" />
                              {ALL_BANKS.map(b => (
                                <option key={b} value={b} />
                              ))}
                            </datalist>
                          </div>

                          {/* Specific Role Input */}
                          <div style={{ flex: '1.3', minWidth: 0 }}>
                            <input
                              type="text"
                              value={slot.role}
                              onChange={e => handleUpdateSlot(idx, sIdx, 'role', e.target.value)}
                              placeholder="Specific Role (e.g. Assistant Manager)"
                              style={{
                                width: '100%',
                                padding: '5px 8px',
                                borderRadius: '6px',
                                border: '1px solid #fde047',
                                background: '#fefce8',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                color: '#713f12',
                                boxSizing: 'border-box'
                              }}
                            />
                          </div>

                          {/* Remove Slot Button */}
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(idx, sIdx)}
                            title="Remove this Bank Slot"
                            style={{
                              background: '#fee2e2',
                              border: '1px solid #fca5a5',
                              color: '#dc2626',
                              borderRadius: '6px',
                              padding: '4px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div style={{ fontSize: '0.66rem', color: '#64748b', marginTop: '4px' }}>
                      💡 Bank Name select pannitu, adhuku right-la irukra box-la specific <strong>Role Name</strong> kudunga. Adhu direct-ah candidate portal poster-la display aagum.
                    </div>
                  </div>

                  {/* Target Count & Cash Value */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#64748b', marginBottom: '3px' }}>
                        Required Hires
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={set.targetCount}
                        onChange={e => handleUpdateComboSet(idx, 'targetCount', Number(e.target.value))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 800 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#64748b', marginBottom: '3px' }}>
                        Cash Value (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={set.rewardAmount}
                        onChange={e => handleUpdateComboSet(idx, 'rewardAmount', Number(e.target.value))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 900, color: '#047857' }}
                      />
                    </div>
                  </div>

                  {/* Reward Title */}
                  <div style={{ marginBottom: '10px' }}>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#64748b', marginBottom: '3px' }}>
                      Reward Headline
                    </label>
                    <input
                      type="text"
                      value={set.rewardTitle}
                      onChange={e => handleUpdateComboSet(idx, 'rewardTitle', e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.86rem' }}
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#64748b', marginBottom: '3px' }}>
                      Description & Perks
                    </label>
                    <input
                      type="text"
                      value={set.description}
                      onChange={e => handleUpdateComboSet(idx, 'description', e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* BOTTOM SAVE BUTTON */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={handleSavePaidComboSets}
                disabled={savingCombos}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px 32px',
                  borderRadius: '12px',
                  fontSize: '1rem',
                  fontWeight: 900,
                  cursor: 'pointer',
                  boxShadow: '0 8px 20px -4px rgba(37, 99, 235, 0.4)'
                }}
              >
                <Save size={18} />
                <span>{savingCombos ? 'Saving...' : '💾 Save All 4 FIC Training Sets & Rewards'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
