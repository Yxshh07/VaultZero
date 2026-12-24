import React, { useState } from 'react';
import { Lock, Unlock, Menu, X } from 'lucide-react';
import { isWebCryptoSupported } from '../utils/cryptoEngine';

export default function Navbar({ onJumpToTab }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const cryptoReady = isWebCryptoSupported();

  const handleNavTab = (tab) => {
    setMobileOpen(false);
    onJumpToTab(tab);
    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="vz-header">
      <div className="container vz-header-inner">
        <a href="#top" className="vz-brand" aria-label="VaultZero Home">
          <div className="vz-brand-mark">
            <Lock size={17} />
          </div>
          <div className="vz-brand-text">
            <span className="vz-brand-name">
              Vault<span>Zero</span>
            </span>
            <span className="vz-brand-sub">Zero-Knowledge Vault</span>
          </div>
        </a>

        <nav className="vz-nav" aria-label="Primary">
          <a href="#workbench">Workbench</a>
          <a href="#purpose">What It Does</a>
          <a href="#how-to-use">How to Use</a>
          <a href="#faq">Specs & FAQ</a>
        </nav>

        <div className="vz-header-actions">
          <div className="vz-crypto-pill" title="Native browser Web Crypto API">
            <span className="vz-status-dot" />
            <span>{cryptoReady ? 'AES-256-GCM READY' : 'CRYPTO UNAVAILABLE'}</span>
          </div>

          <button
            type="button"
            className="vz-btn vz-btn-secondary vz-btn-sm"
            onClick={() => handleNavTab('unseal')}
          >
            <Unlock size={14} />
            <span>Unseal Link</span>
          </button>

          <button
            type="button"
            className="vz-mobile-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="vz-mobile-menu">
          <a href="#workbench" onClick={() => setMobileOpen(false)}>Workbench</a>
          <a href="#purpose" onClick={() => setMobileOpen(false)}>What It Does</a>
          <a href="#how-to-use" onClick={() => setMobileOpen(false)}>How to Use</a>
          <a href="#faq" onClick={() => setMobileOpen(false)}>Specs & FAQ</a>
          <button
            type="button"
            className="vz-btn vz-btn-primary vz-btn-sm"
            onClick={() => handleNavTab('seal')}
          >
            Seal a New Secret
          </button>
        </div>
      )}
    </header>
  );
}
