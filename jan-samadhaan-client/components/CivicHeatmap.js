'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { getMapComplaints, upvoteComplaint } from '@/lib/api';

const DEPARTMENTS = [
    { id: 'All', label: 'All Sectors' },
    { id: 'Power_Dept', label: '⚡ Power', color: '#ff9933' },
    { id: 'Water_Supply_Dept', label: '💧 Water & Sewage', color: '#38bdf8' },
    { id: 'Public_Works_Dept', label: '🛣️ Roads & Bridges', color: '#fbbf24' },
    { id: 'Sanitation_Dept', label: '🗑️ Sanitation', color: '#34d399' },
    { id: 'Health_Dept', label: '🏥 Health', color: '#f43f5e' },
];

export default function CivicHeatmap() {
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDept, setSelectedDept] = useState('All');
    const [selectedStatus, setSelectedStatus] = useState('All');
    const [activeIncident, setActiveIncident] = useState(null);

    const fetchPins = async () => {
        setLoading(true);
        try {
            const res = await getMapComplaints();
            const list = res.data?.complaints || [];
            setComplaints(list);
            if (list.length > 0) setActiveIncident(list[0]);
        } catch (err) {
            toast.error('Failed to load map data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPins();
    }, []);

    const handleUpvote = async (id, e) => {
        e.stopPropagation();
        try {
            const res = await upvoteComplaint(id);
            toast.success('Grievance endorsed! Priority boosted. 👍');
            setComplaints(prev => prev.map(c => c._id === id ? { ...c, upvotes: res.data.upvotes } : c));
            if (activeIncident?._id === id) {
                setActiveIncident(prev => ({ ...prev, upvotes: res.data.upvotes }));
            }
        } catch (err) {
            toast.error('Could not endorse grievance');
        }
    };

    const filtered = complaints.filter(c => {
        if (selectedDept !== 'All' && c.department !== selectedDept) return false;
        if (selectedStatus !== 'All' && c.status !== selectedStatus) return false;
        return true;
    });

    return (
        <section style={{ maxWidth: 1200, margin: '0 auto', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <div>
                    <h2 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>
                        🗺️ Live Civic Issues Map
                    </h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '4px 0 0' }}>
                        Real-time incident visualization across municipal wards with citizen endorsements.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={fetchPins}
                    className="btn-ghost"
                    style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                >
                    🔄 Refresh Feed
                </button>
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18, alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontWeight: 600 }}>DEPARTMENT:</span>
                {DEPARTMENTS.map(dept => (
                    <button
                        key={dept.id}
                        type="button"
                        onClick={() => setSelectedDept(dept.id)}
                        className={`nav-pill ${selectedDept === dept.id ? 'nav-pill-active' : ''}`}
                        style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                    >
                        {dept.label}
                    </button>
                ))}

                <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontWeight: 600, marginLeft: 12 }}>STATUS:</span>
                {['All', 'Pending', 'In Progress', 'Resolved'].map(st => (
                    <button
                        key={st}
                        type="button"
                        onClick={() => setSelectedStatus(st)}
                        className={`nav-pill ${selectedStatus === st ? 'nav-pill-active' : ''}`}
                        style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                    >
                        {st}
                    </button>
                ))}
            </div>

            {/* Map & Incident Feed Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: 20,
            }}>
                {/* Visual Map Viewer / Embed */}
                <div className="glass-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', height: 500 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--saffron)' }}>
                            📍 {activeIncident ? `${activeIncident.category} • ${activeIncident.location_address || 'Geotagged Incident'}` : 'Live Geographic View'}
                        </span>
                        {activeIncident && (
                            <span className={`badge ${activeIncident.priority <= 2 ? 'badge-p1 pulse-emergency' : 'badge-p3'}`}>
                                P-{activeIncident.priority} {activeIncident.priority <= 2 ? 'EMERGENCY' : ''}
                            </span>
                        )}
                    </div>

                    <div style={{ flex: 1, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: '#0a0f1e' }}>
                        {activeIncident?.latitude && activeIncident?.longitude ? (
                            <iframe
                                width="100%"
                                height="100%"
                                style={{ border: 0 }}
                                loading="lazy"
                                src={`https://maps.google.com/maps?q=${activeIncident.latitude},${activeIncident.longitude}&z=15&output=embed`}
                            />
                        ) : (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-dim)' }}>
                                Select an incident below to focus map
                            </div>
                        )}
                    </div>
                </div>

                {/* Incident Cards Stream */}
                <div style={{
                    maxHeight: 500,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    paddingRight: 6
                }}>
                    {loading && (
                        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                            <span className="spinner" /> Loading live map feed...
                        </div>
                    )}

                    {!loading && filtered.length === 0 && (
                        <div className="glass-card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
                            No incidents matching the selected criteria.
                        </div>
                    )}

                    {filtered.map(inc => {
                        const isSelected = activeIncident?._id === inc._id;
                        const isEmergency = inc.priority <= 2;

                        return (
                            <div
                                key={inc._id}
                                onClick={() => setActiveIncident(inc)}
                                className={`complaint-card ${isEmergency ? 'pulse-emergency' : ''}`}
                                style={{
                                    border: isSelected ? '1px solid var(--saffron)' : '1px solid var(--border)',
                                    background: isSelected ? 'var(--surface-3)' : 'var(--surface-2)',
                                    cursor: 'pointer',
                                    padding: '16px 18px',
                                    borderRadius: 14,
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                                    <div>
                                        <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontFamily: 'monospace' }}>
                                            {inc._id}
                                        </span>
                                        <h4 style={{ fontSize: '0.98rem', fontWeight: 800, margin: '2px 0 6px' }}>
                                            {inc.category?.replace(/_/g, ' ')}
                                        </h4>
                                    </div>
                                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                        <span className={`badge ${inc.status === 'Resolved' ? 'badge-resolved' : inc.status === 'In Progress' ? 'badge-progress' : 'badge-pending'}`}>
                                            {inc.status}
                                        </span>
                                        <span className={`badge ${isEmergency ? 'badge-p1' : 'badge-p3'}`}>
                                            P-{inc.priority}
                                        </span>
                                    </div>
                                </div>

                                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: '6px 0 12px' }}>
                                    {inc.description?.slice(0, 110)}{inc.description?.length > 110 ? '...' : ''}
                                </p>

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-dim)', flexWrap: 'wrap', gap: 8 }}>
                                    <span>📍 {inc.location_address || `${inc.latitude?.toFixed(3)}, ${inc.longitude?.toFixed(3)}`}</span>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <button
                                            type="button"
                                            onClick={(e) => handleUpvote(inc._id, e)}
                                            className="btn-upvote"
                                            title="Endorse this civic issue to increase resolution priority"
                                        >
                                            <span>👍</span> {inc.upvotes || 1} Endorsements
                                        </button>
                                        <span style={{ color: 'var(--saffron)', fontWeight: 600 }}>Inspect →</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
