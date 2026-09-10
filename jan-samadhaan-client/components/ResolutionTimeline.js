'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { giveFeedback, upvoteComplaint } from '@/lib/api';

export default function ResolutionTimeline({ complaint, onUpdated }) {
    const [rating, setRating] = useState(complaint.citizen_feedback_rating || 0);
    const [comment, setComment] = useState(complaint.citizen_feedback_comments || '');
    const [submitting, setSubmitting] = useState(false);
    const [upvotes, setUpvotes] = useState(complaint.upvotes || 1);

    const handleFeedbackSubmit = async () => {
        if (!rating) return toast.error('Please select a star rating');
        setSubmitting(true);
        try {
            await giveFeedback(complaint._id, rating, comment);
            toast.success('Thank you for rating our resolution service! ⭐');
            onUpdated?.();
        } catch (err) {
            toast.error('Failed to submit feedback');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpvote = async () => {
        try {
            const res = await upvoteComplaint(complaint._id);
            setUpvotes(res.data.upvotes);
            toast.success('Grievance endorsed! 👍');
        } catch {
            toast.error('Could not endorse');
        }
    };

    // Determine current stage index (0 to 3)
    let currentStage = 0;
    if (complaint.status === 'Pending') currentStage = 1;
    else if (complaint.status === 'In Progress' || complaint.status === 'Forwarded') currentStage = 2;
    else if (complaint.status === 'Resolved') currentStage = 3;
    else if (complaint.status === 'Rejected') currentStage = 3;

    const stages = [
        {
            title: '1. Incident Reported',
            desc: `Filed on ${new Date(complaint.created_at).toLocaleString('en-IN')}`,
            icon: '📝',
        },
        {
            title: '2. AI Triaged & Dept Assigned',
            desc: `Routed to ${complaint.department?.replace(/_/g, ' ')} • Priority P-${complaint.priority}`,
            icon: '🤖',
        },
        {
            title: '3. Field Inspection & Action',
            desc: complaint.status === 'Pending' ? 'Queued for municipal inspection team' : 'Ward rapid action squad on site',
            icon: '🔧',
        },
        {
            title: complaint.status === 'Rejected' ? 'Case Closed (Rejected)' : '4. Resolution Verified',
            desc: complaint.status === 'Resolved'
                ? `Resolved on ${complaint.resolved_at ? new Date(complaint.resolved_at).toLocaleString('en-IN') : 'Recently'}`
                : complaint.status === 'Rejected'
                    ? `Reason: ${complaint.rejection_reason || 'Unverifiable incident'}`
                    : `Mandated SLA: ${new Date(complaint.sla_deadline).toLocaleString('en-IN')}`,
            icon: complaint.status === 'Resolved' ? '✅' : complaint.status === 'Rejected' ? '❌' : '⏱️',
        }
    ];

    return (
        <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
                <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontFamily: 'monospace' }}>
                        {complaint._id}
                    </span>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '2px 0 0' }}>
                        {complaint.category?.replace(/_/g, ' ')}
                    </h3>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                        type="button"
                        onClick={handleUpvote}
                        className="btn-upvote"
                    >
                        <span>👍</span> {upvotes} Endorsements
                    </button>
                    <span className={`badge ${complaint.status === 'Resolved' ? 'badge-resolved' : complaint.status === 'In Progress' ? 'badge-progress' : 'badge-pending'}`}>
                        {complaint.status}
                    </span>
                </div>
            </div>

            {/* Stepper */}
            <div className="timeline-stepper">
                {stages.map((st, i) => {
                    const isCompleted = i < currentStage || (i === 3 && complaint.status === 'Resolved');
                    const isActive = i === currentStage && complaint.status !== 'Resolved';

                    return (
                        <div key={st.title} className={`stepper-item ${isCompleted ? 'completed' : ''}`}>
                            <div className={`stepper-icon ${isCompleted ? 'completed' : isActive ? 'active' : ''}`}>
                                {isCompleted ? '✓' : st.icon}
                            </div>
                            <div style={{ flex: 1, paddingBottom: 12 }}>
                                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: isCompleted || isActive ? 'var(--text)' : 'var(--text-muted)' }}>
                                    {st.title}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', marginTop: 2 }}>
                                    {st.desc}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Resolution Details & Proof */}
            {complaint.status === 'Resolved' && (
                <div style={{
                    marginTop: 20,
                    padding: 18,
                    borderRadius: 12,
                    background: 'rgba(19,136,8,0.08)',
                    border: '1px solid rgba(19,136,8,0.25)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <span style={{ fontSize: '1.2rem' }}>🏆</span>
                        <strong style={{ color: 'var(--india-green)', fontSize: '0.95rem' }}>Official Resolution Proof:</strong>
                    </div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text)', lineHeight: 1.6, margin: '0 0 12px' }}>
                        {complaint.resolution_summary || 'Action completed by municipal squad according to standard protocol.'}
                    </p>

                    {complaint.resolution_proof && (
                        <div style={{ marginTop: 10 }}>
                            <a
                                href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/uploads/${complaint.resolution_proof}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '6px 14px',
                                    borderRadius: 8,
                                    fontSize: '0.8rem',
                                    fontWeight: 600,
                                    color: '#fff',
                                    background: 'var(--india-green)',
                                    textDecoration: 'none'
                                }}
                            >
                                🖼️ View Resolution Proof Photo
                            </a>
                        </div>
                    )}

                    {/* Citizen Rating Section */}
                    <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid rgba(19,136,8,0.2)' }}>
                        <p style={{ fontSize: '0.84rem', fontWeight: 700, margin: '0 0 8px' }}>
                            ⭐ Citizen Feedback & Rating:
                        </p>
                        {complaint.citizen_feedback_rating ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', color: '#f59e0b' }}>
                                <span>{'⭐'.repeat(complaint.citizen_feedback_rating)}</span>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                                    {complaint.citizen_feedback_comments ? `— "${complaint.citizen_feedback_comments}"` : ''}
                                </span>
                            </div>
                        ) : (
                            <div>
                                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => setRating(star)}
                                            style={{
                                                fontSize: '1.6rem',
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                opacity: rating >= star ? 1 : 0.25,
                                                transform: rating >= star ? 'scale(1.1)' : 'scale(1)',
                                                transition: 'all 0.15s',
                                            }}
                                        >
                                            ⭐
                                        </button>
                                    ))}
                                </div>
                                <input
                                    className="inp"
                                    placeholder="Leave an optional feedback comment..."
                                    value={comment}
                                    onChange={e => setComment(e.target.value)}
                                    style={{ marginBottom: 10 }}
                                />
                                <button
                                    type="button"
                                    onClick={handleFeedbackSubmit}
                                    disabled={submitting || !rating}
                                    className="btn-green"
                                    style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                                >
                                    {submitting ? 'Submitting...' : '✓ Submit Rating'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
