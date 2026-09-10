'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import GovtIDModal from './GovtIDModal';
import { checkCitizenExists, sendOTP, verifyOTP, citizenSignup } from '@/lib/api';

export default function CitizenAuthModal({ initialMode = 'signin', onSuccess, onClose }) {
    const [mode, setMode] = useState(initialMode); // 'signin' | 'signup'
    const [step, setStep] = useState('phone'); // 'phone' -> 'otp' -> 'details' -> 'govtid'
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [name, setName] = useState('');
    const [address, setAddress] = useState('');
    const [loading, setLoading] = useState(false);
    const [signedCitizen, setSignedCitizen] = useState(null);

    const handleSendOTP = async () => {
        if (!phone.trim() || !email.trim()) {
            return toast.error('Please enter both mobile number and email');
        }
        setLoading(true);
        try {
            const check = await checkCitizenExists(phone.trim());
            if (mode === 'signup' && check.data.exists) {
                toast.error('An account with this phone already exists. Please Sign In.');
                setMode('signin');
                setLoading(false);
                return;
            }

            await sendOTP(phone.trim(), email.trim(), mode);
            toast.success('Verification OTP dispatched! Check your email inbox.');
            setStep('otp');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to dispatch OTP');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async () => {
        if (!otp.trim()) return toast.error('Enter the 6-digit OTP code');
        setLoading(true);
        try {
            const res = await verifyOTP(phone.trim(), otp.trim());
            if (res.data.new_user) {
                setStep('details');
            } else {
                toast.success('Authentication successful! Welcome back. 🎉');
                onSuccess(res.data.citizen);
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Invalid or expired OTP code');
        } finally {
            setLoading(false);
        }
    };

    const handleSignupSubmit = async () => {
        if (!name.trim()) return toast.error('Full name is required');
        setLoading(true);
        try {
            const res = await citizenSignup({
                phone: phone.trim(),
                name: name.trim(),
                email: email.trim(),
                address: address.trim(),
            });
            toast.success('Citizen profile created! 🎉');
            setSignedCitizen(res.data.citizen);
            setStep('govtid');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    // Step 4: Govt ID Verification
    if (step === 'govtid' && signedCitizen) {
        return (
            <GovtIDModal
                phone={signedCitizen.phone}
                onVerified={(vdata) => {
                    toast.success('Identity verified with national registry! 🇮🇳');
                    onSuccess({
                        ...signedCitizen,
                        govt_id_verified: true,
                        govt_id_masked: vdata.masked,
                        govt_id_type: vdata.id_type
                    });
                }}
                onSkip={() => onSuccess(signedCitizen)}
            />
        );
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-box" onClick={e => e.stopPropagation()}>
                <div className="tricolor-bar" style={{ marginBottom: 20 }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>
                            {mode === 'signup' ? '🆕 New Citizen Registration' : '👤 Citizen Sign In'}
                        </h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: '4px 0 0' }}>
                            Jan Samadhaan • Secure OTP Authentication
                        </p>
                    </div>
                    <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '6px 12px' }}>
                        ✕
                    </button>
                </div>

                {/* Mode Switcher */}
                {step === 'phone' && (
                    <div style={{ display: 'flex', gap: 6, background: 'var(--surface-3)', borderRadius: 10, padding: 4, marginBottom: 20 }}>
                        <button
                            type="button"
                            onClick={() => setMode('signin')}
                            style={{
                                flex: 1,
                                padding: '8px',
                                borderRadius: 8,
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                background: mode === 'signin' ? 'var(--surface-2)' : 'transparent',
                                color: mode === 'signin' ? 'var(--saffron)' : 'var(--text-muted)'
                            }}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('signup')}
                            style={{
                                flex: 1,
                                padding: '8px',
                                borderRadius: 8,
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                background: mode === 'signup' ? 'var(--surface-2)' : 'transparent',
                                color: mode === 'signup' ? 'var(--saffron)' : 'var(--text-muted)'
                            }}
                        >
                            Register (New)
                        </button>
                    </div>
                )}

                {/* Step: Phone & Email */}
                {step === 'phone' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                                Mobile Number *
                            </label>
                            <input
                                className="inp"
                                placeholder="e.g. 9876543210"
                                value={phone}
                                onChange={e => setPhone(e.target.value)}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                                Email Address (for OTP and status alerts) *
                            </label>
                            <input
                                className="inp"
                                type="email"
                                placeholder="citizen@example.in"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleSendOTP}
                            disabled={loading}
                            className="btn-primary"
                            style={{ marginTop: 8, padding: 14 }}
                        >
                            {loading ? <span className="spinner" /> : '📱 Send 6-Digit OTP'}
                        </button>
                    </div>
                )}

                {/* Step: OTP */}
                {step === 'otp' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{
                            background: 'rgba(19,136,8,0.1)',
                            border: '1px solid rgba(19,136,8,0.3)',
                            borderRadius: 10,
                            padding: 14,
                            fontSize: '0.84rem',
                            color: 'var(--india-green)',
                        }}>
                            ✅ Verification OTP sent to <strong>{email}</strong>.<br />
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                For immediate demo testing, universal code <strong>123456</strong> is also active.
                            </span>
                        </div>

                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', display: 'block', marginBottom: 6 }}>
                                Enter 6-Digit OTP Code
                            </label>
                            <input
                                className="inp"
                                placeholder="123456"
                                value={otp}
                                maxLength={6}
                                onChange={e => setOtp(e.target.value)}
                                style={{ letterSpacing: 8, fontSize: '1.5rem', textAlign: 'center', fontFamily: 'monospace' }}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: 10 }}>
                            <button
                                type="button"
                                className="btn-ghost"
                                onClick={() => setStep('phone')}
                                style={{ flex: 1 }}
                            >
                                ← Change Phone
                            </button>
                            <button
                                type="button"
                                onClick={handleVerifyOTP}
                                disabled={loading}
                                className="btn-primary"
                                style={{ flex: 2 }}
                            >
                                {loading ? <span className="spinner" /> : '✓ Verify & Proceed'}
                            </button>
                        </div>
                    </div>
                )}

                {/* Step: Complete Details (for new user) */}
                {step === 'details' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                            Complete your citizen profile to lodge and track grievances:
                        </p>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', display: 'block', marginBottom: 4 }}>
                                Full Name *
                            </label>
                            <input
                                className="inp"
                                placeholder="e.g. Ramesh Chandra"
                                value={name}
                                onChange={e => setName(e.target.value)}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', display: 'block', marginBottom: 4 }}>
                                Residential Ward / City Address
                            </label>
                            <input
                                className="inp"
                                placeholder="e.g. Sector 18, Block B, Rohini, New Delhi"
                                value={address}
                                onChange={e => setAddress(e.target.value)}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleSignupSubmit}
                            disabled={loading}
                            className="btn-green"
                            style={{ marginTop: 8, padding: 14 }}
                        >
                            {loading ? <span className="spinner" /> : '🎉 Create Profile'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
