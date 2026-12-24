import React from 'react';
import {
  IndianRupee,
  Briefcase,
  Calendar,
  RefreshCw,
  Wallet,
  GraduationCap,
  MapPin
} from 'lucide-react';
import AboutBankGallery from './AboutBankGallery';

const MAROON = '#9B1B2E';
const DARK_CHARCOAL = '#22252A';

const FEATURE_CARDS = [
  {
    num: 1,
    title: 'Invest In Your Future',
    Icon: Wallet,
    body: (
      <>
        <div style={{ fontWeight: 700, fontStyle: 'italic', color: '#1e293b', fontSize: 'inherit', lineHeight: 1.4 }}>
          ₹1,80,000 + GST
          <div>Program Fees (50% Refundable)</div>
        </div>
        <div style={{ borderTop: '1px dashed #64748b', margin: '6px 0' }} />
        <div style={{ color: '#334155', fontSize: '0.9em', lineHeight: 1.4 }}>
          <div>Covers: All Boarding,</div>
          <div>Lodging &amp; Tuition</div>
          <div>Expenses</div>
        </div>
      </>
    )
  },
  {
    num: 2,
    title: 'Immerse In The Journey',
    Icon: Calendar,
    body: (
      <>
        <div style={{ color: '#1e293b', fontSize: 'inherit', lineHeight: 1.4 }}>
          <strong>2 Months:</strong> Campus Training
        </div>
        <div style={{ borderTop: '1px dashed #64748b', margin: '6px 0' }} />
        <div style={{ color: '#1e293b', fontSize: 'inherit', lineHeight: 1.4 }}>
          <strong>1 Months:</strong> On-The-Job Training
          <div style={{ fontSize: '0.84em', color: '#475569', marginTop: '2px' }}>
            (At any IDFC FIRST Bank branch/office across India)
          </div>
        </div>
      </>
    )
  },
  {
    num: 3,
    title: 'Immediately Start Earning',
    Icon: IndianRupee,
    body: (
      <>
        <div style={{ color: '#1e293b', fontSize: 'inherit', lineHeight: 1.4, fontStyle: 'italic' }}>
          <strong style={{ fontStyle: 'italic' }}>₹6,000:</strong> Stipend During Classroom Training (On Campus)
        </div>
        <div style={{ borderTop: '1px dashed #64748b', margin: '6px 0' }} />
        <div style={{ color: '#1e293b', fontSize: '0.95em', lineHeight: 1.4 }}>
          <strong>Salary payable from Month 3 onwards</strong> during on-the-job training
        </div>
      </>
    )
  },
  {
    num: 4,
    title: 'Integrate Your Learnings',
    Icon: GraduationCap,
    body: (
      <>
        <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.95em', marginBottom: '4px' }}>
          On Successful Completion
        </div>
        <div style={{ color: '#334155', fontSize: '0.9em', lineHeight: 1.35 }}>
          <strong>Designation:</strong> Elite Banker - First Select (SMART Banker Dept.)
        </div>
        <div style={{ borderTop: '1px dashed #64748b', margin: '5px 0' }} />
        <div style={{ color: '#334155', fontSize: '0.9em' }}>
          <strong>Location :</strong> Mumbai &amp; Hyderabad
        </div>
        <div style={{ borderTop: '1px dashed #64748b', margin: '5px 0' }} />
        <div style={{ color: '#1e293b', fontSize: '0.9em', fontStyle: 'italic', lineHeight: 1.35 }}>
          <strong>Total Fixed Pay: ₹5,00,000 Per Annum*</strong>
          <div>(*Incentives &amp; Non-Cashable benefits additional)</div>
        </div>
      </>
    )
  }
];

const REGISTRATION_STEPS = [
  { label: 'Register\nOnline', bg: MAROON },
  { label: 'Assessment', bg: DARK_CHARCOAL },
  { label: 'Virtual\nInterview', bg: MAROON },
  { label: 'Provisional\nOffer Letter', bg: DARK_CHARCOAL },
  { label: 'Campus\nTraining', bg: MAROON },
  { label: 'On the Job\nTraining', bg: DARK_CHARCOAL }
];

const ELIGIBILITY_ITEMS = [
  {
    label: 'Qualification:',
    value: 'Any Graduate (Full-Time)',
    bg: 'linear-gradient(135deg, #fde68a 0%, #f59e0b 100%)',
    skin: '#d99b72',
    hair: '#1e1b18',
    outfit: '#78350f',
    isFemale: true
  },
  {
    label: 'Age Criteria:',
    value: '28 Years And Below',
    bg: 'linear-gradient(135deg, #bae6fd 0%, #0284c7 100%)',
    skin: '#d1926c',
    hair: '#0f172a',
    outfit: '#1e293b',
    isFemale: false
  },
  {
    label: 'Min. 50%',
    value: 'Across 10th, 12th & UG',
    bg: 'linear-gradient(135deg, #dcfce7 0%, #10b981 100%)',
    skin: '#dca17d',
    hair: '#1c1917',
    outfit: '#0f172a',
    isFemale: true
  }
];

function CorporatePortraitBadge({ item }) {
  return (
    <div className="elevate-portrait-box" style={{ background: item.bg }}>
      <svg width="72" height="74" viewBox="0 0 80 82" fill="none" aria-hidden="true">
        <path d="M14 82C14 64 25 54 40 54C55 54 66 64 66 82H14Z" fill={item.outfit} />
        <rect x="33" y="45" width="14" height="14" rx="5" fill={item.skin} />
        {item.isFemale && (
          <path
            d="M22 36C22 20 58 20 58 36V58C58 60 52 60 50 56V42H30V56C28 60 22 60 22 58V36Z"
            fill={item.hair}
          />
        )}
        <circle cx="40" cy="34" r="14" fill={item.skin} />
        <path d="M26 31C26 21 32 16 40 16C49 16 54 22 54 31C50 25 32 24 26 31Z" fill={item.hair} />
        <circle cx="35" cy="34" r="1.6" fill="#1e293b" />
        <circle cx="45" cy="34" r="1.6" fill="#1e293b" />
        <path d="M36 40C38 42.5 42 42.5 44 40" stroke="#7c2d12" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export default function ElevateSmartBankersView({ job }) {
  return (
    <div className="elevate-brochure-wrap">
      {/* SECTION 1: TOP 4-COLUMN SUMMARY STRIP (GUARANTEED 4 COLUMNS ON ALL SCREENS) */}
      <div className="elevate-summary-strip">
        {[
          {
            Icon: IndianRupee,
            label: 'Total Fixed Pay:',
            value: '₹5,00,000 P.A*',
            sub: '*Incentives and Non-cashable benefits additional'
          },
          {
            Icon: Briefcase,
            label: 'Designation:',
            value: 'Elite Banker – First Select',
            sub: ''
          },
          {
            Icon: Calendar,
            label: 'Program Duration:',
            value: '3 Months',
            sub: ''
          },
          {
            Icon: RefreshCw,
            label: 'Role Locations:',
            value: 'Mumbai & Hyderabad',
            sub: ''
          }
        ].map((col) => (
          <div key={col.label} className="elevate-summary-cell">
            <div className="elevate-summary-icon">
              <col.Icon size={19} color="#ffffff" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="elevate-summary-label">{col.label}</div>
              <div className="elevate-summary-val">{col.value}</div>
              {col.sub && <div className="elevate-summary-sub">{col.sub}</div>}
            </div>
          </div>
        ))}
      </div>

      {/* SECTION 2: PROGRAM FEATURES 2x2 GRID (GUARANTEED 2x2 ON MOBILE & DESKTOP) */}
      <div>
        <h3 className="elevate-section-heading">Program Features</h3>
        <div className="elevate-features-grid">
          {FEATURE_CARDS.map((card) => {
            const CardIcon = card.Icon;
            return (
              <div key={card.num} className="elevate-feature-card">
                <div className="elevate-feature-sidebar">
                  <div style={{ width: '100%' }}>
                    <div style={{ height: '2px', width: '48%', background: '#ffffff', marginBottom: '4px' }} />
                    <div style={{ height: '2px', width: '76%', background: 'rgba(255,255,255,0.45)', marginLeft: 'auto' }} />
                  </div>
                  <CardIcon size={34} color="#ffffff" strokeWidth={1.85} />
                  <div style={{ width: '100%' }}>
                    <div style={{ height: '2px', width: '55%', background: '#ffffff', marginBottom: '4px' }} />
                    <div style={{ height: '2px', width: '74%', background: 'rgba(255,255,255,0.45)', marginLeft: 'auto' }} />
                  </div>
                </div>
                <div className="elevate-feature-badge">{card.num}</div>
                <div className="elevate-feature-body">
                  <div className="elevate-feature-title">{card.title}</div>
                  {card.body}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 3: REGISTRATION PROCESS HORIZONTAL CHEVRON ROADMAP */}
      <div className="elevate-process-wrap">
        <h3 className="elevate-section-heading">Registration Process</h3>
        <div className="elevate-process-row">
          {REGISTRATION_STEPS.map((step, idx) => (
            <div
              key={idx}
              className="elevate-chevron-step"
              style={{ background: step.bg }}
            >
              {step.label}
            </div>
          ))}
          <div className="elevate-pin-step">
            <MapPin size={18} color={MAROON} style={{ flexShrink: 0 }} />
            <span>Join IDFC<br />FIRST Bank</span>
          </div>
        </div>
      </div>

      {/* SECTION 4: ELIGIBILITY CRITERIA (GUARANTEED 3 COLUMNS ON MOBILE & DESKTOP) */}
      <div>
        <h3 className="elevate-section-heading">Eligibility Criteria</h3>
        <div className="elevate-eligibility-grid">
          {ELIGIBILITY_ITEMS.map((item) => (
            <div key={item.label} className="elevate-eligibility-card">
              <CorporatePortraitBadge item={item} />
              <div
                className="elevate-eligibility-body"
                style={{
                  flex: 1,
                  padding: '0.85rem 0.9rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  minWidth: 0
                }}
              >
                <div className="elevate-eligibility-label" style={{ color: MAROON, fontWeight: 700, fontSize: '0.86rem' }}>
                  {item.label}
                </div>
                <div className="elevate-eligibility-val" style={{ color: '#1e293b', fontWeight: 600, fontSize: '0.9rem', marginTop: '2px', lineHeight: 1.3 }}>
                  {item.value}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 5: ABOUT IDFC FIRST BANK + GALLERY PHOTOS */}
      <AboutBankGallery
        companyName={job.companyName || 'IDFC FIRST Bank'}
        description={job.companyDescription}
        galleryPhotos={job.companyGallery}
        keepTwoColMobile={true}
      />
    </div>
  );
}
