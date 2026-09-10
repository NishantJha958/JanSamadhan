'use client';
import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import MapPicker from '@/components/MapPicker';
import {
    submitComplaint,
    getLanguages,
    checkDuplicates,
    upvoteComplaint,
} from '@/lib/api';

const CATEGORIES = [
    { id: 'Power_Emergency', label: 'Power Hazard', icon: '⚡', desc: 'Live wire, transformer spark, blackout', dept: 'Power_Dept' },
    { id: 'Water_Emergency', label: 'Water Rupture', icon: '🚿', desc: 'Major main burst, sewage flooding', dept: 'Water_Supply_Dept' },
    { id: 'Water_Supply', label: 'Water Supply', icon: '💧', desc: 'No water, dirty water, leak', dept: 'Water_Supply_Dept' },
    { id: 'Roads_Infrastructure', label: 'Roads & Potholes', icon: '🛣️', desc: 'Pothole, cracked bridge, pavement', dept: 'Public_Works_Dept' },
    { id: 'Sanitation', label: 'Sanitation & Waste', icon: '🗑️', desc: 'Garbage dump, dead animal, foul smell', dept: 'Sanitation_Dept' },
    { id: 'Street_Lights', label: 'Street Lights', icon: '💡', desc: 'Flickering, dark road, broken pole', dept: 'Power_Dept' },
    { id: 'Health', label: 'Health & Medical', icon: '🏥', desc: 'Dispensary, dengue outbreak, ambulance', dept: 'Health_Dept' },
    { id: 'Safety_Emergency', label: 'Public Safety', icon: '🚨', desc: 'Encroachment, hazard, municipal danger', dept: 'General_Admin_Dept' },
];

export default function GrievanceWizard({ citizen, onBack, onTrackingRequested }) {
    const [step, setStep] = useState(1); // 1: Category, 2: Description/Voice, 3: Location, 4: Media, 5: Review
    const [languages, setLanguages] = useState({});
    const [lang, setLang] = useState('en');
    const [category, setCategory] = useState('');
    const [description, setDescription] = useState('');
    const [address, setAddress] = useState('');
    const [location, setLocation] = useState(null);
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [submittedData, setSubmittedData] = useState(null);

    // Duplicates
    const [duplicates, setDuplicates] = useState([]);
    const [checkingDupes, setCheckingDupes] = useState(false);

    // Speech Recognition
    const [isListening, setIsListening] = useState(false);
    const [speechSupported, setSpeechSupported] = useState(false);
    const fileRef = useRef();
    const recognitionRef = useRef(null);
    const isListeningRef = useRef(isListening);

    useEffect(() => {
        getLanguages()
            .then(res => setLanguages(res.data.languages || {}))
            .catch(() => { });
    }, []);

    useEffect(() => {
        isListeningRef.current = isListening;
    }, [isListening]);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            setSpeechSupported(true);
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = false;

            const langMap = {
                en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', ta: 'ta-IN', te: 'te-IN',
                mr: 'mr-IN', gu: 'gu-IN', kn: 'kn-IN', ml: 'ml-IN', pa: 'pa-IN',
                ur: 'ur-IN', or: 'or-IN', as: 'as-IN'
            };
            recognition.lang = langMap[lang] || 'en-IN';

            recognition.onresult = (event) => {
                let finalTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    }
                }
                if (finalTranscript) {
                    setDescription(prev => prev ? prev + ' ' + finalTranscript.trim() : finalTranscript.trim());
                }
            };

            recognition.onerror = (e) => {
                if (e.error !== 'no-speech') {
                    setIsListening(false);
                    isListeningRef.current = false;
                }
            };

            recognition.onend = () => {
                if (isListeningRef.current) {
                    setTimeout(() => {
                        if (isListeningRef.current) {
                            try { recognition.start(); } catch (err) {
                                setIsListening(false);
                                isListeningRef.current = false;
                            }
                        }
                    }, 250);
                } else {
                    setIsListening(false);
                }
            };

            recognitionRef.current = recognition;
        }

        return () => {
            if (recognitionRef.current) {
                isListeningRef.current = false;
                setIsListening(false);
                recognitionRef.current.stop();
            }
        };
    }, [lang]);

    const toggleListening = () => {
        if (!recognitionRef.current) return;
        if (isListening) {
            isListeningRef.current = false;
            setIsListening(false);
            recognitionRef.current.stop();
        } else {
            try {
                isListeningRef.current = true;
                setIsListening(true);
                recognitionRef.current.start();
                toast.success('🎙️ Microphone active. Speak your grievance in your language.');
            } catch (err) {
                toast.error('Microphone access denied');
            }
        }
    };

    const handleLocationSet = async (loc) => {
        setLocation(loc);
        if (loc) {
            setCheckingDupes(true);
            try {
                const r = await checkDuplicates(loc.lat, loc.lng, category);
                if (r.data.duplicates_found) {
                    setDuplicates(r.data.nearby_complaints);
                } else {
                    setDuplicates([]);
                }
            } catch { }
            setCheckingDupes(false);
        }
    };

    const handleEndorseDuplicate = async (id) => {
        try {
            await upvoteComplaint(id);
            toast.success('Endorsed nearby issue! Your vote has been recorded.');
            onTrackingRequested?.(id);
        } catch {
            toast.error('Could not endorse issue');
        }
    };

    const handleSubmit = async (e) => {
        e?.preventDefault();
        if (!description.trim()) {
            toast.error('Please provide a description of the issue');
            setStep(2);
            return;
        }

        setLoading(true);
        try {
            const fd = new FormData();
            fd.append('citizen_name', citizen?.name || 'Anonymous Citizen');
            fd.append('citizen_email', citizen?.email || '');
            fd.append('citizen_phone', citizen?.phone || '');
            fd.append('citizen_address', address || citizen?.address || '');
            fd.append('category', category || 'Auto-Detected');
            fd.append('description', description);
            fd.append('citizen_language', lang);
            if (location) {
                fd.append('latitude', location.lat);
                fd.append('longitude', location.lng);
                fd.append('location_address', address || `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
            }
            if (file) {
                fd.append('media_upload', file);
            }

            const res = await submitComplaint(fd);
            setSubmittedData(res.data);
            toast.success('Grievance registered and AI routed! 🇮🇳');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Submission failed');
        } finally {
            setLoading(false);
        }
    };

    // ── Completion Screen ──
    if (submittedData) {
        return (
            <div className="glass-card fade-in" style={{ padding: 40, maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
                <div style={{ fontSize: '3.5rem', marginBottom: 12 }}>🇮🇳</div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 900, marginBottom: 6 }}>
                    Grievance Registered Successfully!
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 24 }}>
                    Your complaint has been acknowledged and auto-triaged by our AI engine.
                </p>

                <div style={{
                    background: 'linear-gradient(135deg, rgba(255,153,51,0.12), rgba(19,136,8,0.12))',
                    border: '1px solid rgba(255,153,51,0.3)',
                    borderRadius: 16,
                    padding: 24,
                    textAlign: 'left',
                    marginBottom: 24,
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600 }}>OFFICIAL TRACKING ID</span>
                            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--saffron)', fontFamily: 'monospace', letterSpacing: 1 }}>
                                {submittedData.tracking_id}
                            </div>
                        </div>
                        <span className={`badge ${submittedData.priority <= 2 ? 'badge-p1' : 'badge-p3'}`}>
                            Priority P-{submittedData.priority}
                        </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 18, fontSize: '0.85rem' }}>
                        <div>
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Assigned Department</span>
                            <div style={{ fontWeight: 700 }}>{submittedData.department?.replace(/_/g, ' ')}</div>
                        </div>
                        <div>
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Mandated SLA Deadline</span>
                            <div style={{ fontWeight: 700, color: '#e11d48' }}>{submittedData.sla_deadline}</div>
                        </div>
                        <div>
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>AI Triage Sentiment</span>
                            <div style={{ fontWeight: 700 }}>{submittedData.ai_sentiment}</div>
                        </div>
                        <div>
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>AI Engine</span>
                            <div style={{ fontWeight: 700, color: '#38bdf8' }}>{submittedData.ai_engine}</div>
                        </div>
                    </div>

                    {submittedData.ai_action_plan && (
                        <div style={{ marginTop: 16, padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.05)', fontSize: '0.82rem' }}>
                            <strong style={{ color: 'var(--saffron)' }}>🤖 Official Action Plan:</strong> {submittedData.ai_action_plan}
                        </div>
                    )}
                </div>

                <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                    <button
                        type="button"
                        onClick={() => {
                            setSubmittedData(null);
                            setStep(1);
                            setDescription('');
                            setCategory('');
                            setLocation(null);
                            setFile(null);
                        }}
                        className="btn-ghost"
                        style={{ padding: '12px 24px', fontSize: '0.9rem' }}
                    >
                        + Submit Another
                    </button>
                    <button
                        type="button"
                        onClick={() => onTrackingRequested?.(submittedData.tracking_id)}
                        className="btn-primary"
                        style={{ padding: '12px 28px', fontSize: '0.9rem' }}
                    >
                        📋 Track Grievance Status
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="fade-in" style={{ maxWidth: 760, margin: '0 auto', padding: '10px 16px 60px' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button type="button" className="btn-ghost" onClick={onBack} style={{ padding: '8px 14px' }}>
                        ← Back
                    </button>
                    <div>
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0 }}>
                            📢 Lodge a Citizen Grievance
                        </h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: '2px 0 0' }}>
                            {citizen ? `Filing as ${citizen.name} • ${citizen.phone}` : 'Anonymous / Verified Submission'}
                        </p>
                    </div>
                </div>

                {/* Step Indicator */}
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {[1, 2, 3, 4].map(s => (
                        <div
                            key={s}
                            style={{
                                width: 28,
                                height: 28,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                background: step === s ? 'var(--saffron)' : step > s ? 'var(--india-green)' : 'var(--surface-3)',
                                color: step >= s ? '#fff' : 'var(--text-dim)',
                                border: '1px solid var(--border)',
                            }}
                        >
                            {step > s ? '✓' : s}
                        </div>
                    ))}
                </div>
            </div>

            {/* Step 1: Category Selection */}
            {step === 1 && (
                <div className="glass-card fade-in" style={{ padding: 28 }}>
                    <div style={{ marginBottom: 18 }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 6px' }}>
                            Step 1: What type of issue are you reporting?
                        </h3>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                            Choose the closest sector. Our Gemini AI will automatically refine the department if needed.
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
                        {CATEGORIES.map(c => {
                            const isSelected = category === c.id;
                            return (
                                <div
                                    key={c.id}
                                    onClick={() => setCategory(c.id)}
                                    style={{
                                        padding: 16,
                                        borderRadius: 12,
                                        border: `1px solid ${isSelected ? 'var(--saffron)' : 'var(--border)'}`,
                                        background: isSelected ? 'rgba(255,153,51,0.1)' : 'var(--surface-2)',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                    }}
                                >
                                    <div style={{ fontSize: '2rem', marginBottom: 8 }}>{c.icon}</div>
                                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: isSelected ? 'var(--saffron)' : 'var(--text)' }}>
                                        {c.label}
                                    </div>
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0', lineHeight: 1.4 }}>
                                        {c.desc}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="btn-primary"
                            style={{ padding: '12px 28px', fontSize: '0.95rem' }}
                        >
                            Next: Describe Issue →
                        </button>
                    </div>
                </div>
            )}

            {/* Step 2: Description & Multilingual Voice Input */}
            {step === 2 && (
                <div className="glass-card fade-in" style={{ padding: 28 }}>
                    <div style={{ marginBottom: 18 }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 6px' }}>
                            Step 2: Describe the problem in your words
                        </h3>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                            You can type or speak in any of 13 Indian languages. Our AI translates it automatically.
                        </p>
                    </div>

                    {/* Language Selector */}
                    <div style={{ marginBottom: 16 }}>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', display: 'block', marginBottom: 6 }}>
                            🌐 Select Language:
                        </label>
                        <select
                            className="inp"
                            value={lang}
                            onChange={e => setLang(e.target.value)}
                            style={{ maxWidth: 280 }}
                        >
                            {Object.entries(languages).map(([code, l]) => (
                                <option key={code} value={code}>
                                    {l.flag} {l.native} ({l.name})
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Mic Voice Button & Visualizer */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                            Grievance Details *
                        </label>
                        {speechSupported && (
                            <button
                                type="button"
                                onClick={toggleListening}
                                className={isListening ? 'mic-btn mic-btn-active' : 'mic-btn'}
                            >
                                <span>{isListening ? '⏹️ Stop Recording' : '🎙️ Speak (Voice Input)'}</span>
                            </button>
                        )}
                    </div>

                    {isListening && (
                        <div className="mic-listening-bar">
                            <div className="mic-wave">
                                <span /><span /><span /><span /><span />
                            </div>
                            <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                                Listening... Speak clearly in {languages[lang]?.native || 'your language'}
                            </span>
                        </div>
                    )}

                    <textarea
                        className="inp"
                        rows={6}
                        placeholder={`Describe what happened, exact landmark, and how severe it is. You can write in ${languages[lang]?.native || 'your native language'}...`}
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        style={{ resize: 'vertical', fontSize: '0.92rem', lineHeight: 1.6 }}
                    />

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                        <button type="button" onClick={() => setStep(1)} className="btn-ghost">
                            ← Back
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (!description.trim()) return toast.error('Please describe the issue');
                                setStep(3);
                            }}
                            className="btn-primary"
                        >
                            Next: Location & Map →
                        </button>
                    </div>
                </div>
            )}

            {/* Step 3: Location & Duplicate Prevention */}
            {step === 3 && (
                <div className="glass-card fade-in" style={{ padding: 28 }}>
                    <div style={{ marginBottom: 18 }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 6px' }}>
                            Step 3: Pin Incident Location
                        </h3>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                            Tag the precise spot on the map to help municipal crews dispatch directly.
                        </p>
                    </div>

                    <MapPicker onLocationSelect={handleLocationSet} />

                    <div style={{ marginTop: 14 }}>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', display: 'block', marginBottom: 4 }}>
                            Landmark / Address Details
                        </label>
                        <input
                            className="inp"
                            placeholder="e.g. Near Metro Pillar 142, Opposite City Hospital, MG Road"
                            value={address}
                            onChange={e => setAddress(e.target.value)}
                        />
                    </div>

                    {/* Nearby Duplicates Alert */}
                    {checkingDupes && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 12 }}>
                            🔍 Checking ward records for nearby duplicate complaints...
                        </p>
                    )}

                    {duplicates.length > 0 && (
                        <div style={{
                            background: 'rgba(245,158,11,0.1)',
                            border: '1px solid rgba(245,158,11,0.3)',
                            borderRadius: 12,
                            padding: 16,
                            marginTop: 16,
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f59e0b', fontWeight: 700, fontSize: '0.88rem' }}>
                                <span>⚠️</span>
                                <span>{duplicates.length} Similar Complaint(s) Already Reported Nearby!</span>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '6px 0 12px' }}>
                                Endorsing an existing issue increases municipal urgency without creating duplicate paperwork:
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {duplicates.slice(0, 2).map(d => (
                                    <div
                                        key={d.id}
                                        style={{
                                            background: 'rgba(0,0,0,0.2)',
                                            padding: '10px 12px',
                                            borderRadius: 8,
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            fontSize: '0.8rem'
                                        }}
                                    >
                                        <div>
                                            <strong>{d.category}</strong> — {d.description?.slice(0, 60)} ({d.distance}m away)
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleEndorseDuplicate(d.id)}
                                            className="btn-upvote"
                                        >
                                            👍 Endorse This Instead
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                        <button type="button" onClick={() => setStep(2)} className="btn-ghost">
                            ← Back
                        </button>
                        <button type="button" onClick={() => setStep(4)} className="btn-primary">
                            Next: Attach Proof →
                        </button>
                    </div>
                </div>
            )}

            {/* Step 4: Attach Photo / Proof & Submit */}
            {step === 4 && (
                <div className="glass-card fade-in" style={{ padding: 28 }}>
                    <div style={{ marginBottom: 18 }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 6px' }}>
                            Step 4: Attach Photo Evidence (Optional)
                        </h3>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                            Photos significantly speed up inspection and verification by department supervisors.
                        </p>
                    </div>

                    <div
                        onClick={() => fileRef.current?.click()}
                        style={{
                            border: `2px dashed ${file ? 'var(--india-green)' : 'var(--border)'}`,
                            borderRadius: 14,
                            padding: '36px 20px',
                            textAlign: 'center',
                            cursor: 'pointer',
                            background: file ? 'rgba(19,136,8,0.04)' : 'transparent',
                            transition: 'all 0.2s',
                        }}
                    >
                        {file ? (
                            <div>
                                <div style={{ fontSize: '2rem', marginBottom: 8 }}>✅</div>
                                <div style={{ color: 'var(--india-green)', fontWeight: 700 }}>
                                    {file.name}
                                </div>
                                <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                                    {(file.size / 1024 / 1024).toFixed(2)} MB • Ready for upload
                                </span>
                            </div>
                        ) : (
                            <div>
                                <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>📸</div>
                                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                                    Click or Drag Photo / Video here
                                </div>
                                <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                                    Supports JPG, PNG, MP4, PDF up to 50MB
                                </span>
                            </div>
                        )}
                    </div>
                    <input
                        ref={fileRef}
                        type="file"
                        accept="image/*,video/*,.pdf"
                        style={{ display: 'none' }}
                        onChange={e => setFile(e.target.files[0])}
                    />

                    {file && (
                        <button
                            type="button"
                            onClick={() => setFile(null)}
                            className="btn-ghost"
                            style={{ marginTop: 10, padding: '4px 12px', fontSize: '0.78rem' }}
                        >
                            ✕ Remove attached file
                        </button>
                    )}

                    {/* Summary Preview Box */}
                    <div style={{
                        marginTop: 24,
                        padding: 18,
                        borderRadius: 12,
                        background: 'var(--surface-3)',
                        fontSize: '0.85rem'
                    }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                            <div>
                                <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Sector</span>
                                <div style={{ fontWeight: 700 }}>{category || 'Auto-Detect'}</div>
                            </div>
                            <div>
                                <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Language</span>
                                <div style={{ fontWeight: 700 }}>{languages[lang]?.name || 'English'}</div>
                            </div>
                            <div style={{ gridColumn: 'span 2' }}>
                                <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Grievance Snippet</span>
                                <div style={{ color: 'var(--text-muted)' }}>{description?.slice(0, 120)}...</div>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                        <button type="button" onClick={() => setStep(3)} className="btn-ghost">
                            ← Back
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={loading}
                            className="btn-primary"
                            style={{ padding: '14px 36px', fontSize: '1rem', borderRadius: 12 }}
                        >
                            {loading ? (
                                <>
                                    <span className="spinner" /> AI Triage & Submitting...
                                </>
                            ) : (
                                '🇮🇳 Submit Grievance'
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
