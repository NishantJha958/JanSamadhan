'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { getCitizenComplaints, getComplaint } from '@/lib/api';
import ResolutionTimeline from './ResolutionTimeline';

export default function CitizenGrievanceList({ citizen, initialTrackingId, onBack }) {
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchId, setSearchId] = useState(initialTrackingId || '');
    const [searchedComplaint, setSearchedComplaint] = useState(null);
    const [searching, setSearching] = useState(false);

    const loadCitizenComplaints = async () => {
        if (!citizen?.phone) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const res = await getCitizenComplaints(citizen.phone);
            setComplaints(res.data?.complaints || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCitizenComplaints();
    }, [citizen]);

    useEffect(() => {
        if (initialTrackingId) {
            handleLookup(initialTrackingId);
        }
    }, [initialTrackingId]);

    const handleLookup = async (idToLook) => {
        const id = (idToLook || searchId).trim().toUpperCase();
        if (!id) return toast.error('Enter a Tracking ID');
        setSearching(true);
        try {
            const res = await getComplaint(id);
            setSearchedComplaint(res.data?.complaint);
            toast.success(`Found grievance: ${id}`);
        } catch (err) {
            toast.error('Grievance ID not found');
            setSearchedComplaint(null);
        } finally {
            setSearching(false);
        }
    };

    return (
        <div className="fade-in" style={{ maxWidth: 860, margin: '0 auto', padding: '16px 20px 60px' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button type="button" className="btn-ghost" onClick={onBack} style={{ padding: '8px 14px' }}>
                        ← Back
                    </button>
                    <div>
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0 }}>
                            📋 Grievance Tracking & History
                        </h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: '2px 0 0' }}>
                            {citizen ? `Registered Citizen: ${citizen.name} (${citizen.phone})` : 'Public Tracking Hub'}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={loadCitizenComplaints}
                    className="btn-ghost"
                    style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                >
                    🔄 Refresh
                </button>
            </div>

            {/* Direct Tracking ID Search Bar */}
            <div className="glass-card" style={{ padding: '20px 24px', marginBottom: 28 }}>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-dim)', fontWeight: 600, display: 'block', marginBottom: 8 }}>
                    🔍 TRACK ANY GRIEVANCE BY ID:
                </label>
                <div style={{ display: 'flex', gap: 10 }}>
                    <input
                        className="inp"
                        placeholder="e.g. GRV-20250225-1001"
                        value={searchId}
                        onChange={e => setSearchId(e.target.value)}
                        style={{ fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: 1 }}
                        onKeyDown={e => e.key === 'Enter' && handleLookup()}
                    />
                    <button
                        type="button"
                        onClick={() => handleLookup()}
                        disabled={searching}
                        className="btn-primary"
                        style={{ padding: '0 24px', whiteSpace: 'nowrap' }}
                    >
                        {searching ? <span className="spinner" /> : 'Track'}
                    </button>
                </div>
            </div>

            {/* If searched specific complaint */}
            {searchedComplaint && (
                <div style={{ marginBottom: 32 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--saffron)' }}>
                            🎯 Direct Search Result:
                        </span>
                        <button
                            type="button"
                            onClick={() => setSearchedComplaint(null)}
                            className="btn-ghost"
                            style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                        >
                            ✕ Clear result
                        </button>
                    </div>
                    <ResolutionTimeline complaint={searchedComplaint} onUpdated={() => handleLookup(searchedComplaint._id)} />
                </div>
            )}

            {/* Citizen's own complaint history */}
            {citizen && (
                <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 14 }}>
                        Your Filed Grievances ({complaints.length})
                    </h3>

                    {loading && (
                        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                            <span className="spinner" /> Loading your grievances...
                        </div>
                    )}

                    {!loading && complaints.length === 0 && (
                        <div className="glass-card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
                            <div style={{ fontSize: '3rem', marginBottom: 12 }}>📭</div>
                            <p style={{ fontWeight: 600 }}>No grievances lodged yet.</p>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
                                Use the "File Grievance" wizard to report issues in your locality.
                            </span>
                        </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {complaints.map(c => (
                            <ResolutionTimeline
                                key={c._id}
                                complaint={c}
                                onUpdated={loadCitizenComplaints}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
