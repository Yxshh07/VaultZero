import React, { useState, useMemo } from 'react';
import {
  Unlock,
  Copy,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
  Trash2,
  Clock,
  Flame,
  ShieldCheck,
} from 'lucide-react';
import { parseSealedInput, unsealSecret, isSecretBurned } from '../../utils/cryptoEngine';

export default function UnsealTab({ externalPayload, demoPassphraseHint }) {
  const [rawInput, setRawInput] = useState(externalPayload || '');
  const [passphrase, setPassphrase] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [unsealing, setUnsealing] = useState(false);
  const [error, setError] = useState('');
  const [decrypted, setDecrypted] = useState(null);
  const [copied, setCopied] = useState(false);
  const [checkedAt, setCheckedAt] = useState(() => Date.now());

  const parsedMeta = useMemo(() => {
    if (!rawInput.trim()) return null;
    try {
      const parsed = parseSealedInput(rawInput);
      const env = parsed.envelope;
      return {
        valid: true,
        requiresPassphrase: env.kdf === 'PBKDF2-SHA256',
        hasEmbeddedKey: Boolean(parsed.embeddedKey),
        burn: Boolean(env.burn),
        alreadyBurned: Boolean(env.burn && isSecretBurned(env.id)),
        exp: env.exp,
        expired: Boolean(env.exp && checkedAt > env.exp),
        alg: env.alg,
        kdf: env.kdf,
        id: env.id,
      };
    } catch {
      return { valid: false };
    }
  }, [rawInput, checkedAt]);

  const handleUnseal = async (e) => {
    e.preventDefault();
    setError('');
    setDecrypted(null);
    setUnsealing(true);
    try {
      const res = await unsealSecret({
        rawInput,
        passphrase,
      });
      setDecrypted(res);
    } catch (err) {
      if (err.message === 'PASSPHRASE_REQUIRED') {
        setError('This payload is passphrase-locked. Enter the passphrase to unseal it.');
      } else {
        setError(err.message || 'Could not unseal payload.');
      }
    } finally {
      setUnsealing(false);
    }
  };

  const handleCopyPlaintext = async () => {
    if (!decrypted) return;
    await navigator.clipboard.writeText(decrypted.plaintext);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleWipeMemory = () => {
    setDecrypted(null);
    setPassphrase('');
    setRawInput('');
    setError('');
    if (window.location.hash.includes('seal=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  return (
    <div className="vz-wb-grid">
      <form onSubmit={handleUnseal} className="vz-form-stack">
        <div>
          <label className="vz-label" htmlFor="vz-unseal-input">
            <span>VaultZero Share Link or Armored Block *</span>
          </label>
          <textarea
            id="vz-unseal-input"
            className="vz-textarea font-mono"
            required
            placeholder="Paste a VaultZero #seal=... link or -----BEGIN VAULTZERO SEALED PAYLOAD----- block"
            value={rawInput}
            onChange={(e) => {
              setRawInput(e.target.value);
              setCheckedAt(Date.now());
              setDecrypted(null);
              setError('');
            }}
          />
        </div>

        {demoPassphraseHint && (
          <div className="vz-alert vz-alert-brass">
            <Clock size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              Demo secret loaded! Enter passphrase <code className="font-mono">{demoPassphraseHint}</code> below and click <strong>Unseal Locally</strong>.
            </span>
          </div>
        )}

        {parsedMeta?.valid && parsedMeta.requiresPassphrase && (
          <div>
            <label className="vz-label" htmlFor="vz-unseal-pass">
              <span>Passphrase Required to Derive Decryption Key</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="vz-unseal-pass"
                type={showPass ? 'text' : 'password'}
                className="vz-input font-mono"
                style={{ paddingRight: '2.6rem' }}
                placeholder="Enter passphrase"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                aria-label="Toggle passphrase visibility"
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="vz-alert vz-alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <div className="vz-action-row">
          <button type="submit" className="vz-btn vz-btn-primary" disabled={unsealing || !rawInput.trim()}>
            <Unlock size={16} />
            <span>{unsealing ? 'Deriving Key & Decrypting...' : 'Unseal Locally'}</span>
          </button>

          {(rawInput || decrypted) && (
            <button type="button" className="vz-btn vz-btn-danger" onClick={handleWipeMemory}>
              <Trash2 size={15} />
              <span>Wipe From Memory</span>
            </button>
          )}
        </div>
      </form>

      {/* Right Column: Envelope Inspection & Plaintext Reveal */}
      <div className="vz-inspector-card">
        <div className="vz-inspector-head">
          <span className="vz-inspector-title">
            <ShieldCheck size={15} style={{ color: decrypted ? 'var(--accent-mint)' : 'var(--text-muted)' }} />
            <span>{decrypted ? 'Authenticated & Unsealed' : 'Envelope Inspection'}</span>
          </span>
          {parsedMeta?.valid && (
            <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--accent-brass)' }}>
              ID: {parsedMeta.id}
            </span>
          )}
        </div>

        {!parsedMeta && (
          <div style={{ padding: '1.25rem 0', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>
            Paste a VaultZero link or armored block on the left, or open any <code className="font-mono">#seal=...</code> URL directly. VaultZero verifies the AES-GCM authentication tag before displaying plaintext.
          </div>
        )}

        {parsedMeta && !parsedMeta.valid && (
          <div className="vz-alert vz-alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>Input is not a recognized VaultZero sealed payload.</span>
          </div>
        )}

        {parsedMeta?.valid && !decrypted && (
          <div className="vz-spec-list">
            <div className="vz-spec-row">
              <span className="vz-spec-key">CIPHER / KDF</span>
              <span className="vz-spec-val">{parsedMeta.alg} / {parsedMeta.kdf}</span>
            </div>
            <div className="vz-spec-row">
              <span className="vz-spec-key">KEY SOURCE</span>
              <span className="vz-spec-val brass">
                {parsedMeta.requiresPassphrase
                  ? 'Passphrase required'
                  : parsedMeta.hasEmbeddedKey
                  ? 'Embedded in URL fragment'
                  : 'Missing key fragment'}
              </span>
            </div>
            <div className="vz-spec-row">
              <span className="vz-spec-key">EXPIRATION</span>
              <span className="vz-spec-val" style={{ color: parsedMeta.expired ? 'var(--accent-coral)' : undefined }}>
                {parsedMeta.expired
                  ? 'EXPIRED'
                  : parsedMeta.exp
                  ? new Date(parsedMeta.exp).toLocaleString()
                  : 'No expiration'}
              </span>
            </div>
            <div className="vz-spec-row">
              <span className="vz-spec-key">BURN-AFTER-READ</span>
              <span className="vz-spec-val" style={{ color: parsedMeta.alreadyBurned ? 'var(--accent-coral)' : undefined }}>
                {parsedMeta.alreadyBurned ? 'ALREADY BURNED ON THIS DEVICE' : parsedMeta.burn ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
        )}

        {decrypted && (
          <>
            {decrypted.label && (
              <div style={{ fontSize: '0.84rem', color: 'var(--accent-brass)', fontWeight: 600 }}>
                Label: {decrypted.label}
              </div>
            )}

            <div className="vz-plaintext-reveal">{decrypted.plaintext}</div>

            {decrypted.burned && (
              <div className="vz-alert vz-alert-brass">
                <Flame size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  Burn-after-read enforced: this secret ID has been marked destroyed in this browser and cannot be unsealed again here.
                </span>
              </div>
            )}

            <div className="vz-action-row">
              <button type="button" className="vz-btn vz-btn-primary vz-btn-sm" onClick={handleCopyPlaintext}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied Plaintext' : 'Copy Secret'}</span>
              </button>
              <button type="button" className="vz-btn vz-btn-secondary vz-btn-sm" onClick={handleWipeMemory}>
                <Trash2 size={14} />
                <span>Clear & Lock</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
