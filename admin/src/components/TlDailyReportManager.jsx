import React, { useState, useEffect, useCallback } from 'react';
import { FileText, Copy, Check, Send, RefreshCw, Plus, Trash2, Calendar, Users } from 'lucide-react';

const getTodayYMD = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function formatWhatsAppReportText(report) {
  const totalApplied = Number(report.totalApplied || 0);
  const totalClosers = Number(report.totalClosers || 0);
  const lines = [`Today applied ${totalApplied} candidate`, ''];
  (report.members || []).forEach((m) => {
    if (m.status === 'Absent') {
      lines.push(`${m.name}: Absent`);
    } else {
      lines.push(`${m.name}: ${Number(m.appliedCount || 0)}`);
    }
    lines.push('');
  });
  lines.push(totalClosers > 0 ? `Today Closers: ${totalClosers}` : 'Today No Closer');
  const schedules = (report.interviewSchedules || []).filter((s) => Number(s.count || 0) > 0);
  if (schedules.length > 0) {
    lines.push('');
    lines.push(`${report.interviewScheduleLabel || 'Interview Scheduled'}:`);
    schedules.forEach((s) => lines.push(`${s.name}: ${s.count}`));
  }
  if (report.notes) {
    lines.push('');
    lines.push(`Note: ${report.notes}`);
  }
  return lines.join('\n');
}

export default function TlDailyReportManager({ API_URL, currentUser = {}, userRole = 'admin' }) {
  const isTl = userRole === 'team_leader';
  const [selectedDate, setSelectedDate] = useState(getTodayYMD);
  const [branchFilter, setBranchFilter] = useState('all');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  // TL Draft Form
  const [members, setMembers] = useState([]);
  const [totalClosers, setTotalClosers] = useState(0);
  const [scheduleLabel, setScheduleLabel] = useState('Interview Scheduled Tomorrow');
  const [schedules, setSchedules] = useState([]);
  const [notes, setNotes] = useState('');
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  const tlBranch = /(bengaluru|bangalore)/i.test(currentUser?.branch || '') ? 'Bengaluru' : 'Krishnagiri';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (isTl) {
        const [draftRes, histRes] = await Promise.all([
          fetch(`${API_URL}/api/tl-reports/auto-draft?teamLeaderId=${encodeURIComponent(currentUser.id || '')}&branch=${encodeURIComponent(tlBranch)}&date=${selectedDate}`),
          fetch(`${API_URL}/api/tl-reports?teamLeaderId=${encodeURIComponent(currentUser.id || '')}`)
        ]);
        const draftJson = await draftRes.json();
        const histJson = await histRes.json();
        setReports(Array.isArray(histJson) ? histJson : []);

        const src = draftJson.existingReport || draftJson.draft;
        setAlreadySubmitted(Boolean(draftJson.existingReport));
        if (src) {
          setMembers(Array.isArray(src.members) ? src.members : []);
          setTotalClosers(Number(src.totalClosers || 0));
          setScheduleLabel(src.interviewScheduleLabel || 'Interview Scheduled Tomorrow');
          setSchedules(Array.isArray(src.interviewSchedules) ? src.interviewSchedules : []);
          setNotes(src.notes || '');
        }
      } else {
        const params = new URLSearchParams();
        if (selectedDate) params.append('date', selectedDate);
        if (branchFilter !== 'all') params.append('branch', branchFilter);
        const res = await fetch(`${API_URL}/api/tl-reports?${params.toString()}`);
        const data = await res.json();
        setReports(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error loading TL daily reports:', err);
    } finally {
      setLoading(false);
    }
  }, [API_URL, isTl, currentUser.id, tlBranch, selectedDate, branchFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalApplied = members.reduce(
    (sum, m) => sum + (m.status === 'Absent' ? 0 : Number(m.appliedCount || 0)),
    0
  );

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg('');
    try {
      const payload = {
        date: selectedDate,
        branch: tlBranch,
        teamLeaderId: currentUser.id || currentUser.name,
        teamLeaderName: currentUser.name || 'Team Leader',
        totalApplied,
        totalClosers: Number(totalClosers || 0),
        members,
        interviewScheduleLabel: scheduleLabel,
        interviewSchedules: schedules,
        notes
      };
      const res = await fetch(`${API_URL}/api/tl-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to submit daily report');
      setStatusMsg('✅ Daily Report submitted to Admin successfully!');
      setAlreadySubmitted(true);
      loadData();
    } catch (err) {
      setStatusMsg(`❌ ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = (rep, idKey) => {
    const text = formatWhatsAppReportText(rep);
    navigator.clipboard.writeText(text);
    setCopiedId(idKey);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={22} color="#2563eb" />
            {isTl ? `TL Daily Team Report (${tlBranch})` : 'TL Daily Team Reports (Krishnagiri & Bengaluru)'}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            {isTl
              ? 'Auto-filled from today’s team activity — mark Absent HRs, review Interview Scheduled, and submit to Admin.'
              : 'Live daily team reports submitted by Krishnagiri & Bengaluru Team Leaders.'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f8fafc', padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
            <Calendar size={15} color="#475569" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ border: 'none', background: 'transparent', fontSize: '0.85rem', fontWeight: 600, outline: 'none' }}
            />
          </div>
          {!isTl && (
            <>
              <button
                type="button"
                onClick={() => setSelectedDate('')}
                style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: selectedDate === '' ? '#0f172a' : '#fff', color: selectedDate === '' ? '#fff' : '#334155', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
              >
                All Dates
              </button>
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 600 }}
              >
                <option value="all">All Branches</option>
                <option value="Krishnagiri">Krishnagiri</option>
                <option value="Bengaluru">Bengaluru</option>
              </select>
            </>
          )}
          <button
            type="button"
            onClick={loadData}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* TL Submission Form */}
      {isTl && (
        <form onSubmit={handleSubmitReport} style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '6px 12px', borderRadius: '8px', fontWeight: 800, fontSize: '0.88rem' }}>
                Today Applied: {totalApplied} Candidate{totalApplied !== 1 ? 's' : ''}
              </span>
              <span style={{ background: alreadySubmitted ? '#dcfce7' : '#fef3c7', color: alreadySubmitted ? '#15803d' : '#b45309', padding: '6px 12px', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem' }}>
                {alreadySubmitted ? '✓ Submitted for this date (You can update)' : '⏳ Draft — Not yet submitted'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleCopy({ totalApplied, totalClosers, members, interviewScheduleLabel: scheduleLabel, interviewSchedules: schedules, notes }, 'draft')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 12px', borderRadius: '8px', border: '1px solid #86efac', background: '#f0fdf4', color: '#15803d', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {copiedId === 'draft' ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy WhatsApp Format</>}
            </button>
          </div>

          {statusMsg && (
            <div style={{ padding: '10px 14px', borderRadius: '8px', background: statusMsg.startsWith('✅') ? '#dcfce7' : '#fee2e2', color: statusMsg.startsWith('✅') ? '#15803d' : '#b91c1c', fontWeight: 700, fontSize: '0.85rem' }}>
              {statusMsg}
            </div>
          )}

          {/* Member-wise Table */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>
                👥 Team Members ({members.length})
              </label>
              <button
                type="button"
                onClick={() => setMembers([...members, { hrId: '', name: '', appliedCount: 0, status: 'Present' }])}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '6px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <Plus size={13} /> Add Member
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '8px' }}>
              {members.map((m, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', borderRadius: '10px', border: '1px solid #e2e8f0', background: m.status === 'Absent' ? '#fef2f2' : '#f8fafc' }}>
                  <input
                    type="text"
                    placeholder="HR Name"
                    value={m.name}
                    onChange={(e) => {
                      const next = [...members];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setMembers(next);
                    }}
                    style={{ flex: 1, minWidth: '90px', padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
                  />
                  <input
                    type="number"
                    min="0"
                    disabled={m.status === 'Absent'}
                    value={m.status === 'Absent' ? 0 : m.appliedCount}
                    onChange={(e) => {
                      const next = [...members];
                      next[idx] = { ...next[idx], appliedCount: Number(e.target.value || 0) };
                      setMembers(next);
                    }}
                    style={{ width: '54px', padding: '5px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700, textAlign: 'center' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...members];
                      const nextStatus = next[idx].status === 'Absent' ? 'Present' : 'Absent';
                      next[idx] = { ...next[idx], status: nextStatus, appliedCount: nextStatus === 'Absent' ? 0 : next[idx].appliedCount };
                      setMembers(next);
                    }}
                    style={{
                      padding: '5px 8px',
                      borderRadius: '6px',
                      border: 'none',
                      background: m.status === 'Absent' ? '#dc2626' : '#16a34a',
                      color: '#fff',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {m.status === 'Absent' ? 'Absent' : 'Present'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMembers(members.filter((_, i) => i !== idx))}
                    style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Closers & Interview Scheduled */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                🏆 Today Closers (0 = "Today No Closer")
              </label>
              <input
                type="number"
                min="0"
                value={totalClosers}
                onChange={(e) => setTotalClosers(Number(e.target.value || 0))}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', fontWeight: 700 }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                📅 Interview Scheduled Heading
              </label>
              <input
                type="text"
                value={scheduleLabel}
                onChange={(e) => setScheduleLabel(e.target.value)}
                placeholder="e.g. Interview Scheduled Monday"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                🗓️ {scheduleLabel || 'Interview Scheduled'} Breakdown
              </label>
              <button
                type="button"
                onClick={() => setSchedules([...schedules, { name: '', count: 1 }])}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <Plus size={12} /> Add Interview Entry
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {schedules.map((s, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f8fafc', padding: '6px 8px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <input
                    type="text"
                    placeholder="HR Name"
                    value={s.name}
                    onChange={(e) => {
                      const next = [...schedules];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setSchedules(next);
                    }}
                    style={{ width: '110px', padding: '4px 6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                  />
                  <input
                    type="number"
                    min="0"
                    value={s.count}
                    onChange={(e) => {
                      const next = [...schedules];
                      next[idx] = { ...next[idx], count: Number(e.target.value || 0) };
                      setSchedules(next);
                    }}
                    style={{ width: '50px', padding: '4px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem', textAlign: 'center' }}
                  />
                  <button type="button" onClick={() => setSchedules(schedules.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
              📝 Notes / Remarks (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional remarks for Admin..."
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '10px', border: 'none', background: '#2563eb', color: '#ffffff', fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer' }}
          >
            <Send size={16} />
            {submitting ? 'Submitting...' : alreadySubmitted ? 'Update Daily Report' : 'Submit Daily Report to Admin'}
          </button>
        </form>
      )}

      {/* Submitted Reports Feed (Shown for Admin, and History for TL) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1rem' }}>
        {loading ? (
          <div style={{ padding: '2rem', color: '#64748b' }}>Loading daily reports...</div>
        ) : reports.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', background: '#ffffff', padding: '2rem', borderRadius: '14px', border: '1px solid #e2e8f0', textAlign: 'center', color: '#64748b' }}>
            No TL Daily Reports submitted for {selectedDate || 'the selected filter'} yet.
          </div>
        ) : (
          reports.map((rep) => {
            const isKrish = /krishnagiri/i.test(rep.branch || '');
            return (
              <div key={rep.id} style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>{rep.teamLeaderName}</span>
                      <span style={{ background: isKrish ? '#dcfce7' : '#dbeafe', color: isKrish ? '#15803d' : '#1d4ed8', padding: '2px 8px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 800 }}>
                        {rep.branch}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                      📅 {rep.date} • Submitted {new Date(rep.updatedAt || rep.submittedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(rep, rep.id)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {copiedId === rep.id ? <><Check size={12} color="#16a34a" /> Copied</> : <><Copy size={12} /> Copy</>}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <div style={{ flex: 1, background: '#eff6ff', padding: '8px 10px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.7rem', color: '#1e40af', fontWeight: 700 }}>TODAY APPLIED</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#1d4ed8' }}>{rep.totalApplied || 0} Candidates</div>
                  </div>
                  <div style={{ flex: 1, background: Number(rep.totalClosers) > 0 ? '#dcfce7' : '#f1f5f9', padding: '8px 10px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.7rem', color: '#475569', fontWeight: 700 }}>CLOSERS</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: Number(rep.totalClosers) > 0 ? '#15803d' : '#475569' }}>
                      {Number(rep.totalClosers) > 0 ? `${rep.totalClosers} Closed` : 'Today No Closer'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#f8fafc', padding: '8px 10px', borderRadius: '8px' }}>
                  {(rep.members || []).map((m, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', padding: '2px 0' }}>
                      <span style={{ fontWeight: 700, color: '#1e293b' }}>{m.name}</span>
                      {m.status === 'Absent' ? (
                        <span style={{ color: '#dc2626', fontWeight: 800 }}>Absent</span>
                      ) : (
                        <span style={{ color: '#0f172a', fontWeight: 800 }}>{m.appliedCount}</span>
                      )}
                    </div>
                  ))}
                </div>

                {Array.isArray(rep.interviewSchedules) && rep.interviewSchedules.length > 0 && (
                  <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '8px 10px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#92400e', marginBottom: '4px' }}>
                      🗓️ {rep.interviewScheduleLabel || 'Interview Scheduled'}:
                    </div>
                    {rep.interviewSchedules.map((s, idx) => (
                      <div key={idx} style={{ fontSize: '0.82rem', fontWeight: 700, color: '#78350f' }}>
                        {s.name}: {s.count}
                      </div>
                    ))}
                  </div>
                )}

                {rep.notes && (
                  <div style={{ fontSize: '0.78rem', color: '#475569', fontStyle: 'italic' }}>
                    Note: {rep.notes}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
