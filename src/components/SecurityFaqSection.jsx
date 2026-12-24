import React, { useState } from 'react';
import { Plus, Minus } from 'lucide-react';

export default function SecurityFaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const specs = [
    ['Cipher', 'AES-256-GCM'],
    ['Key derivation', 'PBKDF2-HMAC-SHA256 (310,000 iterations)'],
    ['IV / Nonce', '96-bit CSPRNG per encryption'],
    ['Salt', '128-bit CSPRNG per passphrase'],
    ['Integrity', 'GCM 128-bit tag + SHA-256'],
    ['Asymmetric keys', 'ECDSA P-256 (SPKI / PKCS#8 PEM)'],
    ['Network traffic', '0 bytes during encrypt or decrypt'],
  ];

  const faqs = [
    {
      q: 'Does VaultZero send anything to a server?',
      a: 'No. Encryption, key derivation, and decryption run locally in browser memory via window.crypto.subtle. Share links keep the payload and optional key inside the URL #hash fragment, which browsers do not send in HTTP requests.',
    },
    {
      q: 'When should I use a passphrase instead of a link key?',
      a: 'A link with a random key in the #hash lets the recipient decrypt in one click, which is convenient over encrypted chat. If you are sending the link over email or a channel that might be logged, pick Passphrase (PBKDF2) and send the passphrase over a different channel.',
    },
    {
      q: 'How does burn-after-read work without a server?',
      a: 'Since there is no backend database, burn-after-read stores the decrypted payload ID in the recipient browser’s localStorage right after unsealing and blocks opening it again in that browser. For strict expiration across devices, combine a short expiry with a passphrase.',
    },
    {
      q: 'Can .vzero files be decrypted later without this site?',
      a: 'Yes. Each .vzero file is plain JSON containing the AES-256-GCM ciphertext, base64url-encoded salt, iteration count (310,000), IV, and original SHA-256 digest, so any standard AES-GCM tool or script can decrypt it with your passphrase.',
    },
    {
      q: 'Where are Browser Locker entries saved?',
      a: 'Locker entries are encrypted in memory with your master passphrase and saved only in localStorage["vaultzero_locker_v1"]. You can export the encrypted JSON backup or delete it anytime.',
    },
  ];

  return (
    <section className="doc-section" id="faq">
      <div className="wrap editorial-grid">
        <div className="editorial-lead">
          <h2>Technical details & FAQ</h2>
          <p>
            Exact WebCrypto parameters and common questions about how links and files work.
          </p>
        </div>

        <div>
          <div className="specs-box">
            {specs.map(([label, val]) => (
              <div key={label} className="spec-line">
                <span>{label}</span>
                <span>{val}</span>
              </div>
            ))}
          </div>

          <div>
            {faqs.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q} className="faq-row">
                  <button
                    type="button"
                    className="faq-trigger"
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                  </button>
                  {isOpen && <div className="faq-answer">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
