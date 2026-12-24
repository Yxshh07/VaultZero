import React, { useState } from 'react';
import { sealSecret } from '../utils/cryptoEngine';

export default function HowToUseSection({ onLoadDemoSecret }) {
  const [loadingDemo, setLoadingDemo] = useState(false);

  const steps = [
    {
      num: '01',
      title: 'Share a secret or .env snippet',
      desc: 'Open the Encrypt text tab, paste your API key or config, and pick either a random key inside the link hash or a separate passphrase. Copy the generated link and send it—the server hosting this page never receives the secret.',
    },
    {
      num: '02',
      title: 'Set expiration or burn-after-read',
      desc: 'Choose how long the payload stays valid. When Burn after first read is checked, the recipient browser records the payload ID locally after decryption and blocks reopening it on that device.',
    },
    {
      num: '03',
      title: 'Lock files into .vzero containers',
      desc: 'Switch to Files (.vzero) to encrypt PDFs, SSH keys, or archives before backing them up or emailing them. VaultZero records the SHA-256 hash inside the encrypted container and checks it when decrypting.',
    },
    {
      num: '04',
      title: 'Store notes locally or generate keys',
      desc: 'Use Locker & keys to keep an AES-256-GCM encrypted list inside localStorage (you can inspect the raw ciphertext right next to it), or generate random passphrases, 256-bit keys, and P-256 keypairs.',
    },
  ];

  const handleTryDemo = async () => {
    setLoadingDemo(true);
    try {
      const demoPass = 'vaultzero-demo-2026';
      const sealed = await sealSecret({
        label: 'Sample Staging .env',
        plaintext:
          'STRIPE_WEBHOOK_SECRET=whsec_sample_88f2a9c41\nPOSTGRES_URI=postgres://readonly:demo@db.internal:5432/app\nNOTE=Decrypted locally via WebCrypto AES-256-GCM.',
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
    <section className="doc-section" id="how-to-use">
      <div className="wrap editorial-grid">
        <div className="editorial-lead">
          <h2>How to use it</h2>
          <p>
            No sign-up or CLI required. Everything works from the four tabs above.
          </p>
        </div>

        <div>
          <div className="usage-list">
            {steps.map((step) => (
              <div key={step.num} className="usage-item">
                <span className="usage-num">{step.num}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="demo-strip">
            <p>Want to test decryption first? Load a sample passphrase-locked payload.</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleTryDemo}
              disabled={loadingDemo}
            >
              {loadingDemo ? 'Creating sample...' : 'Load sample secret'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
