import React, { useState, useEffect, useMemo } from 'react';
import { X, Gift, Check, Search, Trash2 } from 'lucide-react';
import {
  computeOfferFromLabel,
  extractOfferPercent,
  parseFeeAmount
} from '../utils/ficOfferHelper';

const OFFER_LABEL_PRESETS = ['10% OFF', '15% OFF', '20% OFF', '25% OFF', '30% OFF', '50% OFF', 'Special Offer', 'Limited Time Offer'];

const getIstDatePlusDays = (days = 0) => {
  const istMs = Date.now() + 330 * 60 * 1000 + days * 86400000;
  const d = new Date(istMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

const getRemainingDaysLabel = (endDateStr = '') => {
  const clean = String(endDateStr || '').trim();
  if (!clean) return '';
  const todayStr = getIstDatePlusDays(0);
  const diff = Math.round((Date.parse(`${clean}T00:00:00+05:30`) - Date.parse(`${todayStr}T00:00:00+05:30`)) / 86400000);
  if (isNaN(diff)) return '';
  if (diff < 0) return 'Expired';
  if (diff === 0) return 'Ends Today';
  if (diff === 1) return '1 Day Left';
  return `${diff} Days Left`;
};

export default function FicTrainingOfferModal({
  isOpen,
  onClose,
  jobs = [],
  categories = [],
  API_URL,
  onUpdated
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [offerFee, setOfferFee] = useState('');
  const [offerLabel, setOfferLabel] = useState('Special Offer');
  const [offerEndDate, setOfferEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'banking' | 'active_offers'
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedIds([]);
      setOfferFee('');
      setOfferLabel('Special Offer');
      setOfferEndDate(getIstDatePlusDays(7));
      setSearch('');
      setFilterMode('all');
      setError('');
      setSuccessMsg('');
    }
  }, [isOpen]);

  const bankingCatIds = useMemo(() => {
    return new Set(
      (categories || [])
        .filter((c) => /bank|finance/i.test(String(c.name || '')) || String(c.id || '').includes('bank'))
        .map((c) => c.id)
    );
  }, [categories]);

  const eligibleJobs = useMemo(() => {
    const q = search.toLowerCase().trim();
    return (jobs || []).filter((j) => {
      if (j.companyId === 'comp_fic_hr') return false;
      if (filterMode === 'banking') {
        const isBank =
          bankingCatIds.has(j.categoryId) ||
          /bank|finance|capital|life|housing|aig/i.test(`${j.companyName || ''} ${j.categoryName || ''}`);
        if (!isBank) return false;
      } else if (filterMode === 'active_offers') {
        if (!j.ficTrainingOfferEnabled) return false;
      }
      if (!q) return true;
      return (
        String(j.title || '').toLowerCase().includes(q) ||
        String(j.companyName || '').toLowerCase().includes(q) ||
        String(j.programName || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, search, filterMode, bankingCatIds]);

  const activeOfferCount = useMemo(
    () => (jobs || []).filter((j) => j.ficTrainingOfferEnabled && j.ficTrainingOfferFee).length,
    [jobs]
  );

  const activePct = extractOfferPercent(offerLabel);

  const getUniformCalculatedFeeForSelected = (labelVal, ids = selectedIds) => {
    const pct = extractOfferPercent(labelVal);
    if (!pct) return null;
    const pool = ids.length > 0 ? eligibleJobs.filter((j) => ids.includes(j.id)) : eligibleJobs;
    const results = pool
      .map((j) => computeOfferFromLabel(j.interviewCrackFee || j.trainingFee || '', labelVal))
      .filter(Boolean);
    if (results.length === 0) return null;
    const uniqueFees = Array.from(new Set(results.map((r) => r.formattedOfferFee)));
    return uniqueFees.length === 1 ? uniqueFees[0] : null;
  };

  if (!isOpen) return null;

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (activePct && (!offerFee.trim() || getUniformCalculatedFeeForSelected(offerLabel, prev) === offerFee.trim())) {
        const calcFee = getUniformCalculatedFeeForSelected(offerLabel, next);
        if (calcFee) setOfferFee(calcFee);
      }
      return next;
    });
  };

  const selectAllVisible = () => {
    const visibleIds = eligibleJobs.map((j) => j.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const clearSelection = () => setSelectedIds([]);

  const handleApplyOffer = async () => {
    setError('');
    setSuccessMsg('');
    if (selectedIds.length === 0) {
      setError('Select at least one bank/role to apply the training fee offer.');
      return;
    }
    if (!offerFee.trim() && !activePct) {
      setError('Enter the Offer Training Fee (e.g. 1,50,000) or a discount percentage (e.g. 20% OFF).');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/jobs/fic-training-offers/bulk`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobIds: selectedIds,
          offerEnabled: true,
          offerFee: offerFee.trim(),
          offerLabel: offerLabel.trim() || 'Special Offer',
          offerEndDate: offerEndDate.trim(),
          discountPercent: !offerFee.trim() && activePct ? activePct : null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to apply offer');

      setSuccessMsg(`Offer applied to ${selectedIds.length} selected role(s)!`);
      setSelectedIds([]);
      if (onUpdated) await onUpdated();
    } catch (err) {
      setError(err.message || 'Failed to apply training fee offer');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveOffers = async (targetIds) => {
    if (!Array.isArray(targetIds) || targetIds.length === 0) return;
    setError('');
    setSuccessMsg('');
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/jobs/fic-training-offers/bulk`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobIds: targetIds,
          offerEnabled: false
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove offer');

      setSuccessMsg(`Offer removed from ${targetIds.length} role(s).`);
      if (onUpdated) await onUpdated();
    } catch (err) {
      setError(err.message || 'Failed to remove offer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content animate-fade"
        style={{ maxWidth: '820px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="modal-header"
          style={{
            background: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 100%)',
            color: '#ffffff',
            borderBottom: 'none'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Gift size={22} color="#fef08a" />
            <div>
              <h3 style={{ margin: 0, color: '#ffffff', fontSize: '1.1rem', fontWeight: 800 }}>
                FIC Banking Training Fee Offers
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'rgba(255,255,255,0.88)' }}>
                Select specific roles for FIC Banking Training 100% Placement or Refund &amp; apply an offer price
              </p>
            </div>
          </div>
          <button
            className="btn-close"
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.18)', color: '#ffffff' }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {error && (
            <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: '8px', border: '1px solid #fecaca', fontSize: '0.85rem', fontWeight: 700 }}>
              {error}
            </div>
          )}
          {successMsg && (
            <div style={{ background: '#ecfdf5', color: '#047857', padding: '10px 14px', borderRadius: '8px', border: '1px solid #a7f3d0', fontSize: '0.85rem', fontWeight: 700 }}>
              ✅ {successMsg}
            </div>
          )}

          {/* Offer Inputs Bar */}
          <div style={{ background: '#fff7ed', border: '1.5px solid #fdba74', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#9a3412', marginBottom: '4px' }}>
                  🎁 Offer Training Fee (Discounted Cost) *
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={activePct ? `Auto-calculated (${activePct}% OFF per role)` : 'e.g. 1,50,000'}
                  value={offerFee}
                  onChange={(e) => setOfferFee(e.target.value)}
                  style={{ background: '#ffffff' }}
                />
                {activePct && !offerFee.trim() && (
                  <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 700, marginTop: '4px' }}>
                    ✨ Auto-calculates {activePct}% OFF from each selected role's base fee
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#9a3412', marginBottom: '4px' }}>
                  🏷️ Offer Badge / Label (% auto-calculates)
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. 20% OFF / Special Offer"
                  value={offerLabel}
                  onChange={(e) => {
                    const nextLbl = e.target.value;
                    setOfferLabel(nextLbl);
                    const pct = extractOfferPercent(nextLbl);
                    if (pct) {
                      const calcUniform = getUniformCalculatedFeeForSelected(nextLbl);
                      setOfferFee(calcUniform || '');
                    }
                  }}
                  style={{ background: '#ffffff' }}
                />
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '6px' }}>
                  {OFFER_LABEL_PRESETS.map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => {
                        setOfferLabel(lbl);
                        const pct = extractOfferPercent(lbl);
                        if (pct) {
                          const calcUniform = getUniformCalculatedFeeForSelected(lbl);
                          setOfferFee(calcUniform || '');
                        }
                      }}
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        border: offerLabel === lbl ? 'none' : '1px solid #fdba74',
                        background: offerLabel === lbl ? '#ea580c' : '#ffffff',
                        color: offerLabel === lbl ? '#ffffff' : '#9a3412',
                        cursor: 'pointer'
                      }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#9a3412', marginBottom: '4px' }}>
                  ⏳ Offer Valid Till (Last Date)
                </label>
                <input
                  type="date"
                  className="form-input"
                  value={offerEndDate}
                  min={getIstDatePlusDays(0)}
                  onChange={(e) => setOfferEndDate(e.target.value)}
                  style={{ background: '#ffffff' }}
                />
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '6px' }}>
                  {[
                    { label: '3 Days', days: 3 },
                    { label: '7 Days', days: 7 },
                    { label: '15 Days', days: 15 },
                    { label: '30 Days', days: 30 }
                  ].map((d) => {
                    const targetD = getIstDatePlusDays(d.days);
                    return (
                      <button
                        key={d.days}
                        type="button"
                        onClick={() => setOfferEndDate(targetD)}
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          border: offerEndDate === targetD ? 'none' : '1px solid #fdba74',
                          background: offerEndDate === targetD ? '#ea580c' : '#ffffff',
                          color: offerEndDate === targetD ? '#ffffff' : '#9a3412',
                          cursor: 'pointer'
                        }}
                      >
                        +{d.label}
                      </button>
                    );
                  })}
                  {offerEndDate && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#b45309', alignSelf: 'center', marginLeft: '4px' }}>
                      ({getRemainingDaysLabel(offerEndDate)})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderTop: '1px solid #fed7aa', paddingTop: '0.75rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#7c2d12' }}>
                Selected Roles: {selectedIds.length} &nbsp;|&nbsp; Active Offers: {activeOfferCount}
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRemoveOffers(selectedIds)}
                    style={{
                      background: '#fef2f2',
                      color: '#dc2626',
                      border: '1px solid #fecaca',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    Remove Offer ({selectedIds.length})
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving || selectedIds.length === 0}
                  onClick={handleApplyOffer}
                  style={{
                    background: selectedIds.length === 0 || saving ? '#cbd5e1' : 'linear-gradient(135deg, #ea580c, #c2410c)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 16px',
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    cursor: selectedIds.length === 0 || saving ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Check size={15} /> {saving ? 'Saving...' : `Apply Offer to Selected (${selectedIds.length})`}
                </button>
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ flex: '1 1 220px', position: 'relative' }}>
              <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search role or bank name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '32px' }}
              />
            </div>

            {[
              { id: 'all', label: 'All Roles' },
              { id: 'banking', label: 'Banking Roles' },
              { id: 'active_offers', label: `Active Offers (${activeOfferCount})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  border: filterMode === tab.id ? 'none' : '1px solid #cbd5e1',
                  background: filterMode === tab.id ? '#0f172a' : '#ffffff',
                  color: filterMode === tab.id ? '#ffffff' : '#334155'
                }}
              >
                {tab.label}
              </button>
            ))}

            <button
              type="button"
              onClick={selectAllVisible}
              style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: 700, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', cursor: 'pointer' }}
            >
              Select All ({eligibleJobs.length})
            </button>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: 700, border: '1px solid #e2e8f0', background: '#f8fafc', color: '#475569', cursor: 'pointer' }}
              >
                Clear
              </button>
            )}
          </div>

          {/* Checklist of Roles */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto', paddingRight: '4px' }}>
            {eligibleJobs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
                No matching roles found.
              </div>
            ) : (
              eligibleJobs.map((job) => {
                const checked = selectedIds.includes(job.id);
                const baseCost = job.interviewCrackFee || job.trainingFee || '2,20,000';
                const hasOffer = Boolean(job.ficTrainingOfferEnabled && job.ficTrainingOfferFee);
                return (
                  <div
                    key={job.id}
                    onClick={() => toggleSelect(job.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      border: checked ? '1.5px solid #ea580c' : '1px solid #e2e8f0',
                      background: checked ? '#fff7ed' : '#ffffff'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {}}
                        style={{ width: '17px', height: '17px', accentColor: '#ea580c', cursor: 'pointer', flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {job.title}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                          {job.companyName || 'Company'} &nbsp;•&nbsp; Training Cost: <strong>{baseCost}</strong>
                          {(() => {
                            if (!checked) return null;
                            if (offerFee.trim() && parseFeeAmount(offerFee) > 0) {
                              return <span style={{ color: '#047857', fontWeight: 800 }}> → 🎁 {offerFee.trim()}</span>;
                            }
                            if (activePct) {
                              const preview = computeOfferFromLabel(baseCost, offerLabel);
                              if (preview) {
                                return <span style={{ color: '#047857', fontWeight: 800 }}> → 🎁 {preview.formattedOfferFee} ({preview.pct}% OFF)</span>;
                              }
                            }
                            return null;
                          })()}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      {hasOffer ? (
                        <>
                          <span style={{ background: getRemainingDaysLabel(job.ficTrainingOfferEndDate) === 'Expired' ? '#fee2e2' : '#dcfce7', color: getRemainingDaysLabel(job.ficTrainingOfferEndDate) === 'Expired' ? '#b91c1c' : '#15803d', border: `1px solid ${getRemainingDaysLabel(job.ficTrainingOfferEndDate) === 'Expired' ? '#fca5a5' : '#86efac'}`, padding: '3px 9px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800 }}>
                            🎁 {job.ficTrainingOfferFee} ({job.ficTrainingOfferLabel || 'Special Offer'})
                            {job.ficTrainingOfferEndDate ? ` • ⏳ ${getRemainingDaysLabel(job.ficTrainingOfferEndDate)}` : ''}
                          </span>
                          <button
                            type="button"
                            title="Remove offer from this role"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveOffers([job.id]);
                            }}
                            style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', padding: '4px 6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>No Offer</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
