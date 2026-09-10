'use client';
import { useState, useEffect } from 'react';
import { getSystemHealth } from '@/lib/api';

export default function Navbar({ citizen, onAuthClick, onLogout, activeTab, setActiveTab }) {
    const [health, setHealth] = useState(null);

    useEffect(() => {
        getSystemHealth()
            .then(res => setHealth(res.data))
            .catch(() => setHealth({ status: 'offline' }));
    }, []);

    const navItems = [
        { id: 'home', label: 'Home', icon: '🏛️' },
        { id: 'file', label: 'File Grievance', icon: '📢' },
        { id: 'map', label: 'Live Civic Map', icon: '🗺️' },
        { id: 'transparency', label: 'Public Transparency', icon: '📊' },
        ...(citizen ? [{ id: 'my_grievances', label: 'My Complaints', icon: '📋' }] : []),
    ];

    return (
        <header style={{
            position: 'sticky',
            top: 0,
            zIndex: 900,
            background: 'rgba(10, 15, 30, 0.85)',
            backdropFilter: 'blur(16px)',
            borderBottom: '1px solid var(--border)',
        }}>
            <div className="tricolor-bar" />
            <div style={{
                maxWidth: 1200,
                margin: '0 auto',
                padding: '12px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
            }}>
                {/* Brand */}
                <div
                    onClick={() => setActiveTab('home')}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
                >
                    <div style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        background: 'linear-gradient(135deg, rgba(255,153,51,0.2), rgba(19,136,8,0.2))',
                        border: '1px solid rgba(255,153,51,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.4rem'
                    }}>
                        🇮🇳
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontWeight: 900, fontSize: '1.15rem', letterSpacing: -0.5 }} className="gradient-text">
                                Jan Samadhaan
                            </span>
                            <span style={{
                                fontSize: '0.68rem',
                                padding: '2px 8px',
                                borderRadius: 12,
                                background: 'rgba(255,153,51,0.15)',
                                color: 'var(--saffron)',
                                fontWeight: 700,
                                border: '1px solid rgba(255,153,51,0.3)'
                            }}>
                                v2.0 PROD
                            </span>
                        </div>
                        <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)', margin: 0 }}>
                            भारत ई-शिकायत पोर्टल • AI-Powered Citizen Grievance
                        </p>
                    </div>
                </div>

                {/* Nav Links */}
                <nav style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {navItems.map(item => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveTab(item.id)}
                            className={`nav-pill ${activeTab === item.id ? 'nav-pill-active' : ''}`}
                        >
                            <span>{item.icon}</span>
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>

                {/* Right Side: Status & Citizen Auth / Official */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    {/* Live Health Indicator */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: '0.75rem',
                        color: health?.status === 'online' ? '#4caf50' : '#ffa726',
                        background: 'rgba(255,255,255,0.03)',
                        padding: '4px 10px',
                        borderRadius: 20,
                        border: '1px solid var(--border)'
                    }}>
                        <span style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: health?.status === 'online' ? '#4caf50' : '#ffa726',
                            display: 'inline-block'
                        }} />
                        <span>{health?.status === 'online' ? 'System Live' : 'Connecting'}</span>
                    </div>

                    {/* Citizen Info / Login */}
                    {citizen ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text)' }}>
                                    {citizen.name}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: citizen.govt_id_verified ? 'var(--india-green)' : 'var(--text-muted)' }}>
                                    {citizen.govt_id_verified ? '✓ Verified Citizen' : 'Citizen'}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onLogout}
                                className="btn-ghost"
                                style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                            >
                                Sign Out
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={onAuthClick}
                            className="btn-primary"
                            style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                        >
                            <span>👤</span> Citizen Sign In
                        </button>
                    )}

                    {/* Official Dashboard Link */}
                    <a
                        href="/official"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '8px 14px',
                            borderRadius: 10,
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            color: 'var(--text)',
                            background: 'rgba(255,255,255,0.06)',
                            border: '1px solid var(--glass-border)',
                            textDecoration: 'none',
                            transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => {
                            e.currentTarget.style.borderColor = 'var(--saffron)';
                            e.currentTarget.style.background = 'rgba(255,153,51,0.1)';
                        }}
                        onMouseLeave={e => {
                            e.currentTarget.style.borderColor = 'var(--glass-border)';
                            e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                        }}
                    >
                        <span>🏛️</span> Official Portal →
                    </a>
                </div>
            </div>
        </header>
    );
}
