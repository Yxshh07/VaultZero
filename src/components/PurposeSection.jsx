import React from 'react';

export default function PurposeSection() {
  return (
    <section className="doc-section" id="purpose">
      <div className="wrap editorial-grid">
        <div className="editorial-lead">
          <h2>What VaultZero is for</h2>
          <p>
            A plain browser tool for encrypting text and files without sending secrets to a backend server.
          </p>
        </div>

        <div className="prose-col">
          <p>
            Most secret-sharing sites store your message in a database and hand you a short ID. Even if they encrypt it first, you still have to trust their servers, logs, and retention policy. VaultZero has no backend database at all—every encryption and decryption step runs inside your browser using <code className="mono">window.crypto.subtle</code>.
          </p>

          <p>
            When you create a share link, the encrypted payload (and optionally the one-time key) is placed inside the URL <code className="mono">#hash</code> fragment. Browsers do not include the hash fragment in HTTP requests, so the host serving the page never sees what is inside.
          </p>

          <div className="flow-table">
            <div className="flow-cell">
              <strong>1. Plaintext stays in memory</strong>
              <span>Secrets, .env blocks, and files are read strictly in browser RAM and never uploaded.</span>
            </div>
            <div className="flow-cell">
              <strong>2. Key generation or PBKDF2</strong>
              <span>Either a random 256-bit key is created, or your passphrase is stretched with 310,000 PBKDF2-SHA256 rounds.</span>
            </div>
            <div className="flow-cell">
              <strong>3. AES-256-GCM encryption</strong>
              <span>Each payload gets a fresh 96-bit IV and an authentication tag so tampering fails immediately.</span>
            </div>
            <div className="flow-cell">
              <strong>4. Portable output</strong>
              <span>Send the #seal link over chat, save a .vzero file to cloud storage, or keep entries in your local locker.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
