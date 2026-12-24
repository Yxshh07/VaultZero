import React, { useState } from 'react';
import { Lock, Menu, X } from 'lucide-react';
import { isWebCryptoSupported } from '../utils/cryptoEngine';

export default function Navbar({ onJumpToTab }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const cryptoReady = isWebCryptoSupported();

  const jumpTo = (tab) => {
    setMobileOpen(false);
    onJumpToTab(tab);
    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="site-header">
      <div className="wrap header-row">
        <a href="#top" className="site-logo">
          <Lock size={16} />
          <span>VaultZero</span>
        </a>

        <nav className="site-nav" aria-label="Primary">
          <a href="#workbench">Workbench</a>
          <a href="#purpose">Purpose</a>
          <a href="#how-to-use">How to use</a>
          <a href="#faq">FAQ</a>
        </nav>

        <div className="header-right">
          <span className="crypto-status">
            {cryptoReady ? 'WebCrypto ready' : 'WebCrypto unavailable'}
          </span>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => jumpTo('unseal')}
          >
            Decrypt link
          </button>

          <button
            type="button"
            className="nav-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-nav">
          <a href="#workbench" onClick={() => setMobileOpen(false)}>Workbench</a>
          <a href="#purpose" onClick={() => setMobileOpen(false)}>Purpose</a>
          <a href="#how-to-use" onClick={() => setMobileOpen(false)}>How to use</a>
          <a href="#faq" onClick={() => setMobileOpen(false)}>FAQ</a>
        </div>
      )}
    </header>
  );
}
