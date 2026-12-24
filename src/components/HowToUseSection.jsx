import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { sealSecret } from '../utils/cryptoEngine';

export default function HowToUseSection({ onLoadDemoSecret }) {
  const [loadingDemo, setLoadingDemo] = useState(false);

  const steps = [
    {
      num: '01',
      title: 'Choose What You Want to Protect',
      desc: 'Use Seal Secret for text, passwords, or .env configs; use File Locker to wrap any binary file into an encrypted .vzero container; or open Vault & Key Lab for persistent local storage and key generation.',
    },
    {
      num: '02',
      title: 'Pick One-Time Link Key or Passphrase',
      desc: 'Choose One-Time Link Key to embed a random 256-bit key inside the URL #fragment, or choose Custom Passphrase so the link alone is useless without a passphrase shared over a separate channel.',
    },
    {
      num: '03',
      title: 'Set Expiry & Burn-After-Read Policy',
      desc: 'Set an automatic expiration window (15 minutes to 7 days) and toggle Burn After Read to block repeat decryption on the recipient browser after the secret is unsealed once.',
    },
    {
      num: '04',
      title: 'Share Link or Unseal Locally',
      desc: 'Send the generated #seal link or .vzero file. When the recipient opens it in VaultZero, their browser automatically detects the payload and decrypts it locally after verifying the AES-GCM tag.',
    },
  ];

  const handleTryDemo = async () => {
    setLoadingDemo(true);
    try {
      const demoPass = 'vaultzero-demo-2026';
      const sealed = await sealSecret({
        label: 'Sample Staging .env Secrets',
        plaintext:
          'STRIPE_WEBHOOK_SECRET=whsec_sample_88f2a9c41\nPOSTGRES_URI=postgres://readonly:demo@db.internal:5432/app\nNOTE=Decrypted 100% locally via WebCrypto AES-256-GCM!',
        passphrase: demoPass,
        ttlMinutes: 60,
        burnAfterRead: false,
      });
      onLoadDemoSecret(sealed.shareUrl, demoPass);
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <section className="vz-section" id="how-to-use">
      <div className="container">
        <div className="vz-section-head">
          <div className="vz-eyebrow">Step-by-Step Guide</div>
          <h2 style={{ marginTop: '0.85rem' }}>
            How to Use VaultZero in Under 30 Seconds
          </h2>
          <p>
            No account setup or CLI installation needed. Follow these four steps to seal, share, or store sensitive information safely.
          </p>
        </div>

        <div className="vz-howto-grid">
          {steps.map((step) => (
            <div key={step.num} className="vz-panel vz-howto-card">
              <div className="vz-step-num">{step.num}</div>
              <div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="vz-panel-elevated vz-demo-banner">
          <div>
            <h4>Want to see real decryption in action right now?</h4>
            <p>
              Generate a real passphrase-locked sample secret and load it straight into the Unseal tab to test VaultZero yourself.
            </p>
          </div>
          <button
            type="button"
            className="vz-btn vz-btn-primary"
            onClick={handleTryDemo}
            disabled={loadingDemo}
          >
            <Play size={15} />
            <span>{loadingDemo ? 'Generating Demo...' : 'Test With Live Sample Secret'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
