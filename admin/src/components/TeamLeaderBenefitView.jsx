import React, { useState } from 'react';
import {
  Crown,
  Trophy,
  Gift,
  Target,
  Calendar,
  Clock,
  CheckCircle2,
  Users,
  Award,
  Sparkles,
  Download,
  Maximize2,
  X,
  Flame,
  TrendingUp,
  ShieldCheck,
  Zap
} from 'lucide-react';

export default function TeamLeaderBenefitView({ onBack }) {
  const [viewMode, setViewMode] = useState('both'); // 'both' | 'poster' | 'interactive'
  const [isModalOpen, setIsModalOpen] = useState(false);

  const posterImageSrc = '/team_leader_benefit.jpg';

  const handleDownloadPoster = () => {
    const link = document.createElement('a');
    link.href = posterImageSrc;
    link.download = 'FIC_Team_Leader_Benefit.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ padding: '0 0.5rem 3rem 0.5rem', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Top Header Actions & View Mode Toggle */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '1.5rem',
        background: '#ffffff',
        padding: '14px 20px',
        borderRadius: '16px',
        border: '1.5px solid #e2e8f0',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fbbf24',
            boxShadow: '0 4px 10px rgba(59, 130, 246, 0.3)'
          }}>
            <Crown size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              Team Leader Benefit 🏆
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
              Lead Your Team... Earn More...! • Exclusive Growth & Cash Incentives
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* View Toggles */}
          <div style={{ display: 'flex', background: '#f1f5f9', padding: '3px', borderRadius: '10px' }}>
            <button
              onClick={() => setViewMode('both')}
              style={{
                border: 'none',
                background: viewMode === 'both' ? '#ffffff' : 'transparent',
                color: viewMode === 'both' ? '#0f172a' : '#64748b',
                fontWeight: viewMode === 'both' ? 700 : 500,
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                cursor: 'pointer',
                boxShadow: viewMode === 'both' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              Interactive & Poster
            </button>
            <button
              onClick={() => setViewMode('poster')}
              style={{
                border: 'none',
                background: viewMode === 'poster' ? '#ffffff' : 'transparent',
                color: viewMode === 'poster' ? '#0f172a' : '#64748b',
                fontWeight: viewMode === 'poster' ? 700 : 500,
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                cursor: 'pointer',
                boxShadow: viewMode === 'poster' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              Poster Only
            </button>
            <button
              onClick={() => setViewMode('interactive')}
              style={{
                border: 'none',
                background: viewMode === 'interactive' ? '#ffffff' : 'transparent',
                color: viewMode === 'interactive' ? '#0f172a' : '#64748b',
                fontWeight: viewMode === 'interactive' ? 700 : 500,
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                cursor: 'pointer',
                boxShadow: viewMode === 'interactive' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              Cards Only
            </button>
          </div>

          {/* Download & Fullscreen Buttons */}
          <button
            onClick={handleDownloadPoster}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: '#059669',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '7px 14px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(5, 150, 105, 0.25)'
            }}
            title="Download high-resolution poster"
          >
            <Download size={14} /> Download Poster
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: '#1e293b',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '7px 14px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(30, 41, 59, 0.25)'
            }}
            title="View full screen poster"
          >
            <Maximize2 size={14} /> Fullscreen
          </button>
        </div>
      </div>

      {/* POSTER VIEW (When viewMode === 'poster' or 'both') */}
      {(viewMode === 'poster' || viewMode === 'both') && (
        <div style={{
          marginBottom: '2rem',
          background: '#ffffff',
          borderRadius: '24px',
          padding: '16px',
          border: '2px solid #fbbf24',
          boxShadow: '0 12px 30px rgba(245, 158, 11, 0.15)',
          textAlign: 'center',
          position: 'relative'
        }}>
          <div style={{
            position: 'relative',
            display: 'inline-block',
            maxWidth: '100%',
            cursor: 'pointer'
          }} onClick={() => setIsModalOpen(true)}>
            <img
              src={posterImageSrc}
              alt="FIC Team Leader Benefit Plan"
              style={{
                width: '100%',
                maxHeight: '750px',
                objectFit: 'contain',
                borderRadius: '16px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                display: 'block'
              }}
            />
            <div style={{
              position: 'absolute',
              bottom: '16px',
              right: '16px',
              background: 'rgba(15, 23, 42, 0.85)',
              backdropFilter: 'blur(6px)',
              color: '#ffffff',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '0.78rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              border: '1px solid rgba(255,255,255,0.2)'
            }}>
              <Maximize2 size={13} /> Click to Enlarge
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE CARDS VIEW (When viewMode === 'interactive' or 'both') */}
      {(viewMode === 'interactive' || viewMode === 'both') && (
        <div style={{
          background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
          borderRadius: '24px',
          padding: '24px',
          border: '1.5px solid #e2e8f0',
          boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
        }}>
          {/* Main Visual Header */}
          <div style={{
            background: 'linear-gradient(135deg, #091e42 0%, #1e3a8a 50%, #0c4a6e 100%)',
            borderRadius: '20px',
            padding: '24px',
            textAlign: 'center',
            color: '#ffffff',
            position: 'relative',
            overflow: 'hidden',
            border: '2px solid #fbbf24',
            boxShadow: '0 8px 24px rgba(30, 58, 138, 0.25)',
            marginBottom: '1.5rem'
          }}>
            <div style={{
              position: 'absolute',
              top: '-30px',
              right: '-30px',
              width: '120px',
              height: '120px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(251, 191, 36, 0.2) 0%, transparent 70%)',
              pointerEvents: 'none'
            }} />

            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'rgba(251, 191, 36, 0.15)', border: '1px solid #fbbf24', borderRadius: '30px', padding: '6px 16px', marginBottom: '10px' }}>
              <Crown size={20} color="#fbbf24" />
              <span style={{ color: '#fde047', fontWeight: 800, fontSize: '0.9rem', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Exclusive Incentive Program
              </span>
            </div>

            <h1 style={{
              fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
              fontWeight: 900,
              margin: '6px 0',
              background: 'linear-gradient(180deg, #ffffff 30%, #fde047 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: '0 2px 10px rgba(0,0,0,0.5)',
              letterSpacing: '1px'
            }}>
              TEAM LEADER BENEFIT
            </h1>

            <div style={{
              display: 'inline-block',
              background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 50%, #f59e0b 100%)',
              color: '#0f172a',
              fontWeight: 900,
              fontSize: '1rem',
              padding: '6px 24px',
              borderRadius: '20px',
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)',
              marginTop: '4px'
            }}>
              Lead Your Team... Earn More...!
            </div>

            <div style={{
              fontStyle: 'italic',
              fontSize: '0.95rem',
              color: '#93c5fd',
              marginTop: '12px',
              fontWeight: 600,
              letterSpacing: '0.5px'
            }}>
              ✨ Grow Your Team... Grow Your Income...! ✨
            </div>
          </div>

          {/* Top Row: 2 Big Bonus Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.25rem',
            marginBottom: '1.25rem'
          }}>
            {/* Card 1: ₹250 Bonus */}
            <div style={{
              background: '#ffffff',
              borderRadius: '20px',
              border: '2px solid #fde047',
              boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
                padding: '12px 16px',
                textAlign: 'center',
                color: '#fde047',
                fontWeight: 900,
                fontSize: '1.35rem',
                letterSpacing: '0.5px',
                borderBottom: '2px solid #fbbf24'
              }}>
                ₹250 Bonus
              </div>
              <div style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #fee2e2 0%, #fef3c7 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 10px rgba(239, 68, 68, 0.15)',
                  fontSize: '2rem'
                }}>
                  🎁
                </div>
                <div style={{ fontSize: '0.92rem', color: '#1e293b', lineHeight: 1.45, fontWeight: 600 }}>
                  Previous Week’s <strong style={{ color: '#0f172a', fontWeight: 800 }}>Best Performer</strong> will get <strong style={{ color: '#dc2626', fontSize: '1.1rem', fontWeight: 900 }}>₹250 Bonus</strong> for becoming Next Week TL.
                </div>
              </div>
            </div>

            {/* Card 2: ₹5,000 Bonus */}
            <div style={{
              background: '#ffffff',
              borderRadius: '20px',
              border: '2px solid #fde047',
              boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
                padding: '12px 16px',
                textAlign: 'center',
                color: '#fde047',
                fontWeight: 900,
                fontSize: '1.35rem',
                letterSpacing: '0.5px',
                borderBottom: '2px solid #fbbf24'
              }}>
                ₹5,000 Bonus
              </div>
              <div style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 10px rgba(245, 158, 11, 0.25)',
                  fontSize: '2rem'
                }}>
                  🏆
                </div>
                <div style={{ fontSize: '0.92rem', color: '#1e293b', lineHeight: 1.45, fontWeight: 600 }}>
                  If you continue in TL position for <strong style={{ color: '#0f172a', fontWeight: 800 }}>4 Weeks</strong>, you will get <strong style={{ color: '#dc2626', fontSize: '1.15rem', fontWeight: 900 }}>₹5,000 Bonus</strong>.
                </div>
              </div>
            </div>
          </div>

          {/* Middle Row: Daily Target Full Width Card */}
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            border: '2px solid #fde047',
            boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)',
            overflow: 'hidden',
            marginBottom: '1.25rem'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
              padding: '10px 16px',
              textAlign: 'center',
              color: '#fde047',
              fontWeight: 900,
              fontSize: '1.3rem',
              letterSpacing: '0.5px',
              borderBottom: '2px solid #fbbf24',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}>
              <Target size={20} color="#fde047" /> Daily Target
            </div>

            <div style={{
              padding: '20px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '20px',
              alignItems: 'center'
            }}>
              {/* Formula Left Side */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', flexWrap: 'wrap', textAlign: 'center' }}>
                <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#dc2626', textTransform: 'uppercase', lineHeight: 1.2 }}>
                  Every HR must<br /><span style={{ color: '#0f172a', fontSize: '1.3rem' }}>submit</span>
                </div>

                <div style={{ width: '2px', height: '60px', background: '#cbd5e1', display: 'block' }} />

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#dc2626', lineHeight: 1 }}>2</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                      Applications<br />per Day
                    </div>
                  </div>

                  <div style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a' }}>+</div>

                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#dc2626', lineHeight: 1 }}>1</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                      Compulsory<br />Closure
                    </div>
                  </div>
                </div>
              </div>

              {/* 7 Working Hours Plan Right Side */}
              <div style={{
                background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                padding: '16px',
                borderRadius: '16px',
                border: '1.5px solid #fde68a',
                boxShadow: '0 2px 8px rgba(245, 158, 11, 0.1)'
              }}>
                <div style={{
                  background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)',
                  color: '#0f172a',
                  fontWeight: 900,
                  fontSize: '0.88rem',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  display: 'inline-block',
                  marginBottom: '10px'
                }}>
                  7 Working Hours Plan
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.85rem', color: '#1e293b', fontWeight: 600 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={15} color="#d97706" />
                    <span><strong>1 – 3.5 Hours</strong> ➔ 1 Application</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={15} color="#d97706" />
                    <span><strong>3.5 – 7 Hours</strong> ➔ 1 Application</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px', color: '#15803d', fontWeight: 800 }}>
                    <CheckCircle2 size={16} color="#16a34a" />
                    <span>1 Closure must be done daily</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Weekly Target & Team Bonus */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.25rem',
            marginBottom: '1.25rem'
          }}>
            {/* Weekly Target Card */}
            <div style={{
              background: '#ffffff',
              borderRadius: '20px',
              border: '2px solid #fde047',
              boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
                padding: '10px 16px',
                textAlign: 'center',
                color: '#fde047',
                fontWeight: 900,
                fontSize: '1.3rem',
                letterSpacing: '0.5px',
                borderBottom: '2px solid #fbbf24',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}>
                <Calendar size={18} color="#fde047" /> Weekly Target
              </div>

              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', flex: 1, textAlign: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '16px',
                    background: '#eff6ff',
                    border: '1.5px solid #bfdbfe',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.8rem',
                    flexShrink: 0
                  }}>
                    📅
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.2 }}>
                      6 Working Days
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#dc2626' }}>
                      = 12 Applications + 6 Closures
                    </div>
                  </div>
                </div>

                <div style={{
                  background: 'linear-gradient(90deg, #fef08a 0%, #fde047 100%)',
                  color: '#854d0e',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  padding: '6px 16px',
                  borderRadius: '20px',
                  width: '100%',
                  marginTop: '6px'
                }}>
                  Every HR must achieve this target.
                </div>
              </div>
            </div>

            {/* Team Bonus Card */}
            <div style={{
              background: '#ffffff',
              borderRadius: '20px',
              border: '2px solid #fde047',
              boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
                padding: '10px 16px',
                textAlign: 'center',
                color: '#fde047',
                fontWeight: 900,
                fontSize: '1.3rem',
                letterSpacing: '0.5px',
                borderBottom: '2px solid #fbbf24',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}>
                <Award size={18} color="#fde047" /> Team Bonus
              </div>

              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '2rem' }}>⭐👥</div>
                <div style={{ fontSize: '0.88rem', color: '#1e293b', fontWeight: 600, lineHeight: 1.4 }}>
                  If all team members complete <strong style={{ color: '#0f172a' }}>12 Applications & 6 Closures</strong> per week (Weekly Target), the TL will get:
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #991b1b 100%)',
                  color: '#ffffff',
                  fontWeight: 900,
                  fontSize: '1.4rem',
                  padding: '8px 24px',
                  borderRadius: '14px',
                  boxShadow: '0 4px 14px rgba(220, 38, 38, 0.4)',
                  border: '2px solid #fde047',
                  letterSpacing: '0.5px'
                }}>
                  ₹1,500 Bonus
                </div>

                <div style={{
                  fontSize: '0.78rem',
                  color: '#64748b',
                  fontWeight: 700,
                  background: '#f8fafc',
                  padding: '4px 12px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  marginTop: '4px'
                }}>
                  For that week upon team target completion
                </div>
              </div>
            </div>
          </div>

          {/* Footer Ribbon Banner */}
          <div style={{
            background: 'linear-gradient(135deg, #020617 0%, #0f172a 50%, #1e3a8a 100%)',
            borderRadius: '16px',
            padding: '14px 20px',
            textAlign: 'center',
            color: '#fde047',
            border: '1.5px solid #fbbf24',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
          }}>
            <span style={{ fontSize: '1.5rem' }}>🏆</span>
            <span style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '1px' }}>
              Be Consistent • Achieve More • Win Bigger
            </span>
          </div>
        </div>
      )}

      {/* FULLSCREEN POSTER MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.88)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '1rem'
        }} onClick={() => setIsModalOpen(false)}>
          <div style={{
            position: 'relative',
            maxWidth: '900px',
            maxHeight: '90vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }} onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setIsModalOpen(false)}
              style={{
                position: 'absolute',
                top: '-40px',
                right: '0',
                background: '#ffffff',
                border: 'none',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 10px rgba(0,0,0,0.5)'
              }}
            >
              <X size={20} color="#0f172a" />
            </button>
            <img
              src={posterImageSrc}
              alt="FIC Team Leader Benefit Plan Fullscreen"
              style={{
                width: '100%',
                maxHeight: '88vh',
                objectFit: 'contain',
                borderRadius: '16px',
                boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
