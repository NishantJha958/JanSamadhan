'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import HeroSection from '@/components/HeroSection';
import GrievanceWizard from '@/components/GrievanceWizard';
import CivicHeatmap from '@/components/CivicHeatmap';
import PublicTransparency from '@/components/PublicTransparency';
import CitizenGrievanceList from '@/components/CitizenGrievanceList';
import CitizenAuthModal from '@/components/CitizenAuthModal';
import GovtIDModal from '@/components/GovtIDModal';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'file' | 'map' | 'transparency' | 'my_grievances'
  const [citizen, setCitizen] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('signin');
  const [showGovtIdModal, setShowGovtIdModal] = useState(false);
  const [initialTrackingId, setInitialTrackingId] = useState('');

  const handleAuthSuccess = (c) => {
    setCitizen(c);
    setShowAuthModal(false);
    toast.success(`Welcome, ${c.name}! 🎉`);
  };

  const handleTrackingRequested = (id) => {
    setInitialTrackingId(id);
    setActiveTab('my_grievances');
  };

  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' }}>
      {/* Global Navbar */}
      <Navbar
        citizen={citizen}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onAuthClick={() => {
          setAuthMode('signin');
          setShowAuthModal(true);
        }}
        onLogout={() => {
          setCitizen(null);
          setActiveTab('home');
          toast.success('Signed out successfully');
        }}
      />

      {/* View 1: Home View */}
      {activeTab === 'home' && (
        <div>
          <HeroSection
            citizen={citizen}
            onFileClick={() => setActiveTab('file')}
            onMapClick={() => setActiveTab('map')}
            onTransparencyClick={() => setActiveTab('transparency')}
            onAuthClick={() => {
              setAuthMode('signup');
              setShowAuthModal(true);
            }}
          />

          {/* Quick Verification Prompt if logged in citizen is unverified */}
          {citizen && !citizen.govt_id_verified && (
            <div style={{ maxWidth: 1040, margin: '0 auto 24px', padding: '0 20px' }}>
              <div style={{
                background: 'rgba(255,153,51,0.08)',
                border: '1px solid rgba(255,153,51,0.25)',
                borderRadius: 14,
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: 'var(--saffron)' }}>
                    🪪 Upgrade to Verified Citizen Status
                  </h4>
                  <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Verify your Aadhaar or PAN card to earn the green verified badge and receive priority dispatch from ward officials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGovtIdModal(true)}
                  className="btn-primary"
                  style={{ padding: '8px 18px', fontSize: '0.82rem' }}
                >
                  Verify ID Now
                </button>
              </div>
            </div>
          )}

          {/* Platform Pillar Highlights */}
          <section style={{ maxWidth: 1040, margin: '40px auto 60px', padding: '0 20px' }}>
            <h3 style={{ textAlign: 'center', fontSize: '1.25rem', fontWeight: 800, marginBottom: 30 }}>
              Engineered for Speed, Transparency, and Impact
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              <div className="glass-card" style={{ padding: 26 }}>
                <div style={{ fontSize: '2.2rem', marginBottom: 10 }}>🎙️</div>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 6 }}>
                  Multilingual Voice Input
                </h4>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                  Speak in Hindi, Tamil, Telugu, Marathi, or English. Audio is transcribed and translated seamlessly into official English reports.
                </p>
              </div>

              <div className="glass-card" style={{ padding: 26 }}>
                <div style={{ fontSize: '2.2rem', marginBottom: 10 }}>🤖</div>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 6 }}>
                  Gemini AI Triaging & Action Plans
                </h4>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                  Automatically detects life-threatening hazards (live wires, gas leaks), scores urgency P1-P10, and generates an official mitigation plan.
                </p>
              </div>

              <div className="glass-card" style={{ padding: 26 }}>
                <div style={{ fontSize: '2.2rem', marginBottom: 10 }}>📍</div>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 6 }}>
                  Haversine Duplicate Detection
                </h4>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                  Detects nearby grievances within meters, allowing citizens to endorse existing issues instead of generating redundant paperwork.
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* View 2: Grievance Wizard */}
      {activeTab === 'file' && (
        <div style={{ padding: '24px 16px' }}>
          <GrievanceWizard
            citizen={citizen}
            onBack={() => setActiveTab('home')}
            onTrackingRequested={handleTrackingRequested}
          />
        </div>
      )}

      {/* View 3: Interactive Civic Map */}
      {activeTab === 'map' && (
        <div style={{ padding: '20px 16px' }}>
          <CivicHeatmap />
        </div>
      )}

      {/* View 4: Public Transparency */}
      {activeTab === 'transparency' && (
        <div style={{ padding: '20px 16px' }}>
          <PublicTransparency />
        </div>
      )}

      {/* View 5: My Complaints / Tracking Hub */}
      {activeTab === 'my_grievances' && (
        <div style={{ padding: '24px 16px' }}>
          <CitizenGrievanceList
            citizen={citizen}
            initialTrackingId={initialTrackingId}
            onBack={() => setActiveTab('home')}
          />
        </div>
      )}

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '30px 20px',
        textAlign: 'center',
        background: 'var(--surface)',
        marginTop: 40,
      }}>
        <div style={{ maxWidth: 800, margin: '0 auto', fontSize: '0.84rem', color: 'var(--text-dim)' }}>
          <p style={{ margin: '0 0 6px', fontWeight: 600, color: 'var(--text-muted)' }}>
            🇮🇳 भारत ई-शिकायत पोर्टल • Jan Samadhaan Civic Tech Platform
          </p>
          <p style={{ margin: 0, fontSize: '0.78rem' }}>
            Built with Node.js, Express.js, React 19, Next.js 16, and Google Gemini AI. Open and accessible for all citizens of India.
          </p>
        </div>
      </footer>

      {/* Citizen Auth Modal */}
      {showAuthModal && (
        <CitizenAuthModal
          initialMode={authMode}
          onSuccess={handleAuthSuccess}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {/* Government ID Verification Modal */}
      {showGovtIdModal && citizen && (
        <GovtIDModal
          phone={citizen.phone}
          onVerified={(vdata) => {
            toast.success('Identity verified with national database! 🇮🇳');
            setCitizen({
              ...citizen,
              govt_id_verified: true,
              govt_id_masked: vdata.masked,
              govt_id_type: vdata.id_type,
            });
            setShowGovtIdModal(false);
          }}
          onSkip={() => setShowGovtIdModal(false)}
        />
      )}
    </main>
  );
}
