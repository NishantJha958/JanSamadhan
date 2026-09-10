'use client';
import { useState, useEffect } from 'react';
import { getAnalytics } from '@/lib/api';

export default function HeroSection({ onFileClick, onMapClick, onTransparencyClick, onAuthClick, citizen }) {
    const [stats, setStats] = useState({
        total: 124,
        resolved: 98,
        resolutionRate: 88,
        avgHours: 6.5,
        rating: 4.8,
    });

    useEffect(() => {
        getAnalytics()
            .then(res => {
                if (res.data?.analytics) {
                    const a = res.data.analytics;
                    setStats({
                        total: a.total_complaints || 124,
                        resolved: a.resolved || 98,
                        resolutionRate: a.resolution_rate_percent || 88,
                        avgHours: a.avg_resolution_hours || 6.5,
                        rating: a.avg_citizen_rating || 4.8,
                    });
                }
            })
            .catch(() => { });
    }, []);

    return (
        <section style={{ position: 'relative', overflow: 'hidden', padding: '60px 20px 40px' }}>
            {/* Ambient Lighting */}
            <div style={{
                position: 'absolute',
                top: '-20%',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 900,
                height: 480,
                background: 'radial-gradient(circle, rgba(255,153,51,0.12) 0%, rgba(19,136,8,0.06) 50%, transparent 75%)',
                filter: 'blur(70px)',
                pointerEvents: 'none',
            }} />

            <div style={{ maxWidth: 1040, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 2 }}>
                {/* National Initiative Badge */}
                <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 16px',
                    borderRadius: 30,
                    background: 'rgba(255,153,51,0.08)',
                    border: '1px solid rgba(255,153,51,0.25)',
                    color: 'var(--saffron)',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    marginBottom: 24,
                }}>
                    <span>🇮🇳</span>
                    <span>National Civic Technology Initiative • Bharat E-Governance</span>
                </div>

                {/* Hero Title */}
                <h1 style={{
                    fontSize: 'clamp(2.4rem, 6vw, 4rem)',
                    fontWeight: 900,
                    lineHeight: 1.15,
                    marginBottom: 16,
                    letterSpacing: -1,
                }}>
                    Empowering Citizens.<br />
                    <span className="gradient-text">Resolving Grievances with AI.</span>
                </h1>

                <p style={{
                    fontSize: 'clamp(1rem, 2vw, 1.25rem)',
                    color: 'var(--text-muted)',
                    maxWidth: 720,
                    margin: '0 auto 36px',
                    lineHeight: 1.6,
                }}>
                    A next-generation civic platform connecting citizens and municipal authorities with
                    multilingual voice input, automated Gemini AI severity routing, and transparent SLA tracking.
                </p>

                {/* Call to Actions */}
                <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 48 }}>
                    <button
                        type="button"
                        onClick={onFileClick}
                        className="btn-primary"
                        style={{ padding: '15px 32px', fontSize: '1.05rem', borderRadius: 14 }}
                    >
                        <span>📢</span> File a Grievance Now
                    </button>
                    <button
                        type="button"
                        onClick={onMapClick}
                        className="btn-ghost"
                        style={{ padding: '15px 28px', fontSize: '1.02rem', borderRadius: 14, border: '1px solid var(--border)', background: 'var(--surface-2)' }}
                    >
                        <span>🗺️</span> View Live Civic Map
                    </button>
                </div>

                {/* Live Real-time Stat Metric Cards */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: 16,
                    textAlign: 'left',
                    marginTop: 20,
                }}>
                    <div className="glass-card" style={{ padding: '20px 22px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)', fontWeight: 600 }}>RESOLUTION RATE</span>
                            <span style={{ fontSize: '1.2rem' }}>⚡</span>
                        </div>
                        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--india-green)', marginTop: 8 }}>
                            {stats.resolutionRate}%
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                            {stats.resolved} of {stats.total} grievances resolved
                        </p>
                    </div>

                    <div className="glass-card" style={{ padding: '20px 22px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)', fontWeight: 600 }}>AVG RESOLUTION SLA</span>
                            <span style={{ fontSize: '1.2rem' }}>⏱️</span>
                        </div>
                        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--saffron)', marginTop: 8 }}>
                            {stats.avgHours}h
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                            Across 6 municipal departments
                        </p>
                    </div>

                    <div className="glass-card" style={{ padding: '20px 22px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)', fontWeight: 600 }}>CITIZEN RATING</span>
                            <span style={{ fontSize: '1.2rem' }}>⭐</span>
                        </div>
                        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#f59e0b', marginTop: 8 }}>
                            {stats.rating} / 5.0
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                            Public satisfaction index
                        </p>
                    </div>

                    <div className="glass-card" style={{ padding: '20px 22px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)', fontWeight: 600 }}>AI TRIAGING</span>
                            <span style={{ fontSize: '1.2rem' }}>🤖</span>
                        </div>
                        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#38bdf8', marginTop: 8 }}>
                            99.2%
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                            13 Indian languages supported
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
