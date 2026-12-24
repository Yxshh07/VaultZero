import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function SecurityFaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const specs = [
    ['Symmetric Cipher', 'AES-256-GCM (Authenticated)'],
    ['Key Derivation', 'PBKDF2-HMAC-SHA256 (310,000 iter.)'],
    ['Nonce / IV', '96-bit CSPRNG per encryption'],
    ['Salt Size', '128-bit CSPRNG per passphrase'],
    ['Integrity Check', 'GCM 128-bit tag + SHA-256'],
    ['Keypair Lab', 'ECDSA P-256 (SPKI / PKCS#8 PEM)'],
    ['Network Uploads', '0 bytes (100% browser RAM)'],
  ];

  const faqs = [
    {
      q: 'Does VaultZero send my secrets or files to any server?',
      a: 'No. All encryption, key derivation, hashing, and decryption happen inside your browser using the native window.crypto.subtle Web Crypto API. Even shareable links put the sealed payload and optional key inside the URL #fragment, which browsers never transmit in HTTP requests to servers.',
    },
    {
      q: 'What is the difference between One-Time Link Key and Custom Passphrase?',
      a: 'One-Time Link Key embeds a random 256-bit key directly in the #k=... URL fragment so anyone with the full link can unseal it in one click. Custom Passphrase omits the key from the link completely and derives it via PBKDF2—meaning an attacker who intercepts the link still cannot decrypt it without your separate passphrase.',
    },
    {
      q: 'How does Burn-After-Read work without a backend database?',
      a: 'Because VaultZero has zero backend storage, Burn-After-Read records the unsealed secret ID in the decrypting browser’s localStorage immediately after decryption and blocks repeat unsealing in that browser. For strict one-time access across separate devices, combine a short expiration window with a Custom Passphrase.',
    },
    {
      q: 'Can I safely decrypt .vzero files years from now?',
      a: 'Yes. Every .vzero file is a self-contained JSON envelope storing standard AES-256-GCM ciphertext, PBKDF2 salt, iteration count (310,000), IV, and original SHA-256 checksum—so any standard Web Crypto or OpenSSL/Node/Python AES-GCM implementation can verify and decrypt it with your passphrase.',
    },
    {
      q: 'Where is the Encrypted Browser Locker stored?',
      a: 'Your locker entries are encrypted in memory with your master passphrase and saved solely in your browser’s localStorage under vaultzero_locker_v1. You can inspect the exact raw ciphertext in the Locker tab and export an encrypted JSON backup anytime.',
    },
  ];

  return (
    <section className="vz-section" id="faq">
      <div className="container">
        <div className="vz-section-head">
          <div className="vz-eyebrow">Cryptographic Specs & FAQ</div>
          <h2 style={{ marginTop: '0.85rem' }}>
            Verified Standards & Common Questions
          </h2>
          <p>
            Exact primitives used under the hood, plus answers on link security, file containers, and local storage.
          </p>
        </div>

        <div className="vz-specs-faq-grid">
          <div className="vz-panel vz-spec-table">
            {specs.map(([label, val]) => (
              <div key={label} className="vz-spec-table-row">
                <span>{label}</span>
                <span>{val}</span>
              </div>
            ))}
          </div>

          <div className="vz-faq-list">
            {faqs.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q} className="vz-panel vz-faq-item">
                  <button
                    type="button"
                    className={`vz-faq-btn ${isOpen ? 'open' : ''}`}
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDown size={17} />
                  </button>
                  {isOpen && <div className="vz-faq-body">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
