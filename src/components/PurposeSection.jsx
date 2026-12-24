import React from 'react';
import { ShieldOff, FileKey2, TerminalSquare } from 'lucide-react';

export default function PurposeSection() {
  const flowSteps = [
    {
      step: 'STAGE 01',
      title: 'Plaintext in RAM',
      desc: 'You enter a secret, .env file, or local document directly inside your browser memory.',
    },
    {
      step: 'STAGE 02',
      title: 'Local Key Derivation',
      desc: 'WebCrypto generates a 256-bit key or derives one via PBKDF2-SHA256 (310,000 rounds).',
    },
    {
      step: 'STAGE 03',
      title: 'AES-256-GCM Seal',
      desc: 'Data is authenticated and sealed with a fresh 96-bit CSPRNG IV into a compact envelope.',
    },
    {
      step: 'STAGE 04',
      title: 'Zero-Server Transit',
      desc: 'Share the #seal URL fragment (never sent to HTTP servers) or save the .vzero file anywhere.',
    },
  ];

  const pillars = [
    {
      icon: ShieldOff,
      title: 'Why "VaultZero"? Zero Knowledge by Design',
      desc: 'Traditional secret managers store your data on someone else’s servers. VaultZero has zero backend database—there is nothing to breach, subpoena, or leak because encryption and decryption happen strictly inside your browser.',
    },
    {
      icon: FileKey2,
      title: 'Built for Secrets, Files, & Local Lockers',
      desc: 'Share one-time .env credentials without leaving plaintext in Slack or email, wrap sensitive PDFs or keys into tamper-evident .vzero files, or lock notes in an encrypted browser vault.',
    },
    {
      icon: TerminalSquare,
      title: 'Verifiable Cryptography, Not Marketing Fluff',
      desc: 'Every sealed secret exposes its exact IV, salt, key mode, and SHA-256 fingerprint—and your local locker displays the exact ciphertext written to localStorage so you can verify zero plaintext is stored.',
    },
  ];

  return (
    <section className="vz-section" id="purpose">
      <div className="container">
        <div className="vz-section-head">
          <div className="vz-eyebrow">Purpose & Architecture</div>
          <h2 style={{ marginTop: '0.85rem' }}>
            What VaultZero Is Built For
          </h2>
          <p>
            VaultZero gives engineers, teams, and privacy-conscious users a clean, verifiable way to encrypt and share sensitive data without trusting any server or third-party cloud.
          </p>
        </div>

        <div className="vz-flow-strip">
          {flowSteps.map((item) => (
            <div key={item.step} className="vz-flow-node">
              <div className="vz-flow-step">{item.step}</div>
              <h4>{item.title}</h4>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="vz-pillars-grid">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="vz-panel vz-pillar-card">
                <div className="vz-pillar-icon">
                  <Icon size={18} />
                </div>
                <h3>{pillar.title}</h3>
                <p>{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
