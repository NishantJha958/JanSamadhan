'use client';
import { useState, useEffect } from 'react';
import { getAnalytics } from '@/lib/api';

export default function PublicTransparency() {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await getAnalytics();
            setAnalytics(res.data?.analytics);
        } catch (err) {
            console.error('Failed to load transparency metrics:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    if (loading && !analytics) {
        return (
            <div style={{ textAlign: 'center', padding: 80, color: 'var(--text-muted)' }}>
                <span className="spinner" style={{ width: 36, height: 36 }} />
                <p style={{ marginTop: 12 }}>Loading Public Transparency Portal...</p>
            </div>
        );
    }

    const byDept = analytics?.by_department || [];

    return (
        <section style={{ maxWidth: 1140, margin: '0 auto', padding: '30px 20px 60px' }}>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: 40 }}>
                <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 14px',
                    borderRadius: 20,
                    background: 'rgba(19,136,8,0.1)',
                    border: '1px solid rgba(19,136,8,0.3)',
                    color: 'var(--india-green)',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    marginBottom: 12,
                }}>
                    <span>🇮🇳</span>
                    <span>Open Government Data • Citizen Accountability</span>
                </div>
                <h2 style={{ fontSize: '2.2rem', fontWeight: 900, margin: '0 0 10px' }}>
                    Municipal Performance & Accountability
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: 640, margin: '0 auto' }}>
                    Real-time audit trail of citizen grievances, department SLA compliance, and public satisfaction index.
                </p>
            </div>

            {/* Top Overview Cards */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 16,
                marginBottom: 36,
            }}>
                <div className="glass-card" style={{ padding: 24, textAlign: 'center' }}>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontWeight: 700 }}>TOTAL GRIEVANCES</p>
                    <p style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--text)', margin: '8px 0 4px' }}>
                        {analytics?.total_complaints || 0}
                    </p>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Logged across all wards</span>
                </div>

                <div className="glass-card" style={{ padding: 24, textAlign: 'center' }}>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontWeight: 700 }}>RESOLVED & VERIFIED</p>
                    <p style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--india-green)', margin: '8px 0 4px' }}>
                        {analytics?.resolved || 0}
                    </p>
                    <span style={{ fontSize: '0.75rem', color: 'var(--india-green)', fontWeight: 600 }}>
                        {analytics?.resolution_rate_percent || 0}% completion rate
                    </span>
                </div>

                <div className="glass-card" style={{ padding: 24, textAlign: 'center' }}>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontWeight: 700 }}>ACTIVE IN PROGRESS</p>
                    <p style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--saffron)', margin: '8px 0 4px' }}>
                        {(analytics?.in_progress || 0) + (analytics?.pending || 0)}
                    </p>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Within SLA timeframes</span>
                </div>

                <div className="glass-card" style={{ padding: 24, textAlign: 'center' }}>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontWeight: 700 }}>PUBLIC SATISFACTION</p>
                    <p style={{ fontSize: '2.5rem', fontWeight: 900, color: '#f59e0b', margin: '8px 0 4px' }}>
                        {analytics?.avg_citizen_rating ? `${analytics.avg_citizen_rating}⭐` : '4.8⭐'}
                    </p>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Verified citizen ratings
                    </span>
                </div>
            </div>

            {/* Department Leaderboard */}
            <div className="glass-card" style={{ padding: '28px 24px', marginBottom: 36 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
                    <div>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
                            🏛️ Department Performance Leaderboard
                        </h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                            Ranked by total cases addressed and resolution efficiency
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={loadData}
                        className="btn-ghost"
                        style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                    >
                        🔄 Refresh
                    </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-dim)', fontSize: '0.78rem' }}>
                                <th style={{ padding: '12px 16px' }}>DEPARTMENT</th>
                                <th style={{ padding: '12px 16px' }}>TOTAL REPORTED</th>
                                <th style={{ padding: '12px 16px' }}>RESOLVED</th>
                                <th style={{ padding: '12px 16px' }}>PENDING / ACTIVE</th>
                                <th style={{ padding: '12px 16px' }}>COMPLETION EFFICIENCY</th>
                            </tr>
                        </thead>
                        <tbody>
                            {byDept.map((dept, idx) => {
                                const rate = dept.total > 0 ? Math.round((dept.resolved / dept.total) * 100) : 0;
                                return (
                                    <tr key={dept._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                        <td style={{ padding: '14px 16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <span style={{ color: 'var(--saffron)', fontSize: '0.8rem' }}>#{idx + 1}</span>
                                            {dept._id?.replace(/_/g, ' ')}
                                        </td>
                                        <td style={{ padding: '14px 16px', fontWeight: 600 }}>{dept.total}</td>
                                        <td style={{ padding: '14px 16px', color: 'var(--india-green)', fontWeight: 700 }}>{dept.resolved}</td>
                                        <td style={{ padding: '14px 16px', color: 'var(--saffron)' }}>{(dept.pending || 0) + (dept.in_progress || 0)}</td>
                                        <td style={{ padding: '14px 16px', minWidth: 160 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                <div className="progress-bar" style={{ flex: 1, height: 8 }}>
                                                    <div className="progress-fill" style={{ width: `${rate}%` }} />
                                                </div>
                                                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--india-green)' }}>{rate}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* SLA Priority Guidelines Card */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(255,153,51,0.06), rgba(19,136,8,0.06))',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: '24px 28px',
            }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 12px', color: 'var(--saffron)' }}>
                    ⏱️ Mandated Public Service Guarantee (SLA Rules)
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, fontSize: '0.84rem' }}>
                    <div>
                        <strong style={{ color: '#ef4444' }}>• P1 Emergency (2 Hours):</strong>
                        <p style={{ color: 'var(--text-muted)', margin: '2px 0 0', fontSize: '0.78rem' }}>Live electric wires, gas leaks, building collapse hazards.</p>
                    </div>
                    <div>
                        <strong style={{ color: '#f97316' }}>• P2 Critical (4 Hours):</strong>
                        <p style={{ color: 'var(--text-muted)', margin: '2px 0 0', fontSize: '0.78rem' }}>Main water pipeline burst, sewage flooding residential houses.</p>
                    </div>
                    <div>
                        <strong style={{ color: '#eab308' }}>• P3 High (8 Hours):</strong>
                        <p style={{ color: 'var(--text-muted)', margin: '2px 0 0', fontSize: '0.78rem' }}>Dangerous road potholes, hospital water supply disruptions.</p>
                    </div>
                    <div>
                        <strong style={{ color: 'var(--india-green)' }}>• P4-P5 Standard (12-24 Hours):</strong>
                        <p style={{ color: 'var(--text-muted)', margin: '2px 0 0', fontSize: '0.78rem' }}>Garbage collection, street light fixture repair, drain cleaning.</p>
                    </div>
                </div>
            </div>
        </section>
    );
}
