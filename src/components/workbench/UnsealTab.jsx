import React, { useState, useMemo } from 'react';
import { Copy, Check, Eye, EyeOff, Trash2 } from 'lucide-react';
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
        setError('This payload is locked with a passphrase. Enter it below.');
      } else {
        setError(err.message || 'Decryption failed.');
      }
    } finally {
      setUnsealing(false);
    }
  };

  const handleCopyPlaintext = async () => {
    if (!decrypted) return;
    await navigator.clipboard.writeText(decrypted.plaintext);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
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
    <div className="tool-split">
      <form onSubmit={handleUnseal} className="stack">
        <div>
          <label className="field-label" htmlFor="vz-unseal-input">
            <span>VaultZero link or armored text block</span>
          </label>
          <textarea
            id="vz-unseal-input"
            className="field-textarea mono"
            required
            placeholder="Paste a #seal=... URL or -----BEGIN VAULTZERO SEALED PAYLOAD----- block"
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
          <div className="notice notice-warn">
            <span>
              Sample secret loaded. Enter passphrase <code className="mono">{demoPassphraseHint}</code> and click Decrypt.
            </span>
          </div>
        )}

        {parsedMeta?.valid && parsedMeta.requiresPassphrase && (
          <div>
            <label className="field-label" htmlFor="vz-unseal-pass">
              <span>Passphrase</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="vz-unseal-pass"
                type={showPass ? 'text' : 'password'}
                className="field-input mono"
                style={{ paddingRight: '2.5rem' }}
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
                  right: '0.7rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--ink-muted)',
                }}
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        )}

        {error && <div className="notice notice-error">{error}</div>}

        <div className="btn-row">
          <button type="submit" className="btn btn-primary" disabled={unsealing || !rawInput.trim()}>
            {unsealing ? 'Decrypting...' : 'Decrypt'}
          </button>

          {(rawInput || decrypted) && (
            <button type="button" className="btn btn-danger" onClick={handleWipeMemory}>
              <Trash2 size={14} />
              <span>Clear</span>
            </button>
          )}
        </div>
      </form>

      <div className="output-pane">
        <div className="output-head">
          <span>{decrypted ? 'DECRYPTED TEXT' : 'PAYLOAD INFO'}</span>
          {parsedMeta?.valid && <span>ID: {parsedMeta.id}</span>}
        </div>

        {!parsedMeta && (
          <p className="output-empty">
            Paste a link or payload on the left, or open any <code className="mono">#seal=...</code> URL directly. The browser verifies the AES-GCM tag before showing the plaintext.
          </p>
        )}

        {parsedMeta && !parsedMeta.valid && (
          <div className="notice notice-error">Input is not a valid VaultZero payload.</div>
        )}

        {parsedMeta?.valid && !decrypted && (
          <div className="kv-list">
            <div className="kv-row">
              <span>Format</span>
              <span>{parsedMeta.alg} / {parsedMeta.kdf}</span>
            </div>
            <div className="kv-row">
              <span>Key</span>
              <span>
                {parsedMeta.requiresPassphrase
                  ? 'Passphrase required'
                  : parsedMeta.hasEmbeddedKey
                  ? 'Included in URL fragment'
                  : 'Missing key fragment'}
              </span>
            </div>
            <div className="kv-row">
              <span>Expires</span>
              <span>
                {parsedMeta.expired
                  ? 'Expired'
                  : parsedMeta.exp
                  ? new Date(parsedMeta.exp).toLocaleString()
                  : 'Never'}
              </span>
            </div>
            <div className="kv-row">
              <span>Burn after read</span>
              <span>
                {parsedMeta.alreadyBurned
                  ? 'Already burned in this browser'
                  : parsedMeta.burn
                  ? 'Enabled'
                  : 'Off'}
              </span>
            </div>
          </div>
        )}

        {decrypted && (
          <>
            {decrypted.label && (
              <div style={{ fontSize: '0.82rem', color: '#d4d4d8', fontWeight: 500 }}>
                {decrypted.label}
              </div>
            )}

            <div className="output-plain">{decrypted.plaintext}</div>

            {decrypted.burned && (
              <div className="notice notice-warn">
                Burn after read: this payload ID is now marked as read in this browser and cannot be reopened here.
              </div>
            )}

            <div className="btn-row">
              <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyPlaintext}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy text'}</span>
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleWipeMemory}>
                Clear
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
