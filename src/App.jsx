import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import VaultWorkbench from './components/VaultWorkbench';
import PurposeSection from './components/PurposeSection';
import HowToUseSection from './components/HowToUseSection';
import SecurityFaqSection from './components/SecurityFaqSection';
import Footer from './components/Footer';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('seal');
  const [unsealPayload, setUnsealPayload] = useState('');
  const [demoPassphraseHint, setDemoPassphraseHint] = useState('');

  // Auto-detect #seal=... links on load or hashchange
  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash.includes('seal=')) {
        setUnsealPayload(window.location.href);
        setDemoPassphraseHint('');
        setActiveTab('unseal');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const handleOpenInUnseal = (payloadUrl, demoHint = '') => {
    setUnsealPayload(payloadUrl);
    setDemoPassphraseHint(demoHint);
    setActiveTab('unseal');
    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="vz-app">
      <Navbar onJumpToTab={setActiveTab} />

      <main>
        <VaultWorkbench
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            if (tab !== 'unseal') setDemoPassphraseHint('');
          }}
          unsealPayload={unsealPayload}
          demoPassphraseHint={demoPassphraseHint}
          onTestUnseal={(url) => handleOpenInUnseal(url, '')}
        />

        <PurposeSection />

        <HowToUseSection onLoadDemoSecret={handleOpenInUnseal} />

        <SecurityFaqSection />
      </main>

      <Footer />
    </div>
  );
}
