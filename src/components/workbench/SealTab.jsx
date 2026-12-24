import React, { useState } from 'react';
import { Copy, Check, Eye, EyeOff, Download, ArrowRight } from 'lucide-react';
import { sealSecret } from '../../utils/cryptoEngine';

export default function SealTab({ onTestUnseal }) {
  const [label, setLabel] = useState('');
  const [plaintext, setPlaintext] = useState('');
  const [keyMode, setKeyMode] = useState('auto');
  const [passphrase, setPassphrase] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [ttlMinutes, setTtlMinutes] = useState(60);
  const [burnAfterRead, setBurnAfterRead] = useState(true);

  const [sealing, setSealing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copiedType, setCopiedType] = useState('');

  const handleSeal = async (e) => {
    e.preventDefault();
    setError('');
    if (keyMode === 'passphrase' && passphrase.length < 4) {
      setError('Passphrase needs at least 4 characters.');
      return;
    }

    setSealing(true);
    try {
      const sealed = await sealSecret({
        plaintext,
        passphrase: keyMode === 'passphrase' ? passphrase : '',
        ttlMinutes,
        burnAfterRead,
        label,
      });
      setResult(sealed);
    } catch (err) {
      setError(err.message || 'Could not encrypt text.');
    } finally {
      setSealing(false);
    }
  };

  const handleCopy = async (text, type) => {
    await navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(''), 1600);
  };

  const handleDownloadArmored = () => {
    if (!result) return;
    const blob = new Blob([result.armored], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vaultzero-${result.id}.vzero.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setPlaintext('');
    setPassphrase('');
    setLabel('');
    setResult(null);
    setError('');
  };

  return (
    <div className="tool-split">
      <form onSubmit={handleSeal} className="stack">
        <div>
          <label className="field-label" htmlFor="vz-secret-label">
            <span>Label</span>
            <span className="field-hint">Optional, encrypted inside payload</span>
          </label>
          <input
            id="vz-secret-label"
            type="text"
            className="field-input"
            placeholder="e.g. Staging database credentials"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="vz-secret-input">
            <span>Secret text or .env variables</span>
            <span className="field-hint mono">{plaintext.length} chars</span>
          </label>
          <textarea
            id="vz-secret-input"
            className="field-textarea mono"
            required
            placeholder={'DATABASE_URL=postgres://...\nAPI_KEY=...'}
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
          />
        </div>

        <div>
          <span className="field-label">Key protection</span>
          <div className="seg-bar">
            <button
              type="button"
              className={`seg-opt ${keyMode === 'auto' ? 'active' : ''}`}
              onClick={() => setKeyMode('auto')}
            >
              Random key in link #hash
            </button>
            <button
              type="button"
              className={`seg-opt ${keyMode === 'passphrase' ? 'active' : ''}`}
              onClick={() => setKeyMode('passphrase')}
            >
              Passphrase (PBKDF2)
            </button>
          </div>
        </div>

        {keyMode === 'passphrase' && (
          <div>
            <label className="field-label" htmlFor="vz-seal-pass">
              <span>Passphrase</span>
              <span className="field-hint">Shared separately from the link</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="vz-seal-pass"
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

        <div className="cols-2">
          <div>
            <label className="field-label" htmlFor="vz-ttl-select">
              <span>Expires after</span>
            </label>
            <select
              id="vz-ttl-select"
              className="field-select"
              value={ttlMinutes}
              onChange={(e) => setTtlMinutes(Number(e.target.value))}
            >
              <option value={15}>15 minutes</option>
              <option value={60}>1 hour</option>
              <option value={1440}>24 hours</option>
              <option value={10080}>7 days</option>
              <option value={0}>Never</option>
            </select>
          </div>

          <div>
            <span className="field-label">Read policy</span>
            <div className="check-row">
              <label htmlFor="vz-burn-check">
                <input
                  id="vz-burn-check"
                  type="checkbox"
                  checked={burnAfterRead}
                  onChange={(e) => setBurnAfterRead(e.target.checked)}
                />
                <span>Burn after first read</span>
              </label>
            </div>
          </div>
        </div>

        {error && <div className="notice notice-error">{error}</div>}

        <div className="btn-row">
          <button type="submit" className="btn btn-primary" disabled={sealing}>
            {sealing ? 'Encrypting...' : 'Encrypt secret'}
          </button>
          {result && (
            <button type="button" className="btn btn-ghost" onClick={handleReset}>
              Reset
            </button>
          )}
        </div>
      </form>

      <div className="output-pane">
        <div className="output-head">
          <span>{result ? 'ENCRYPTED OUTPUT' : 'OUTPUT'}</span>
          {result && <span>{result.ciphertextBytes} bytes</span>}
        </div>

        {!result ? (
          <p className="output-empty">
            Encryption runs in browser memory using AES-256-GCM with a random 96-bit IV. When finished, you get a shareable URL containing the encrypted payload in its <code className="mono">#seal=</code> fragment and an armored text block.
          </p>
        ) : (
          <>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#a1a1aa', marginBottom: '0.35rem' }}>
                Share link
              </div>
              <div className="output-code">{result.shareUrl}</div>
            </div>

            <div className="btn-row">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleCopy(result.shareUrl, 'link')}
              >
                {copiedType === 'link' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedType === 'link' ? 'Copied' : 'Copy link'}</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleCopy(result.armored, 'armored')}
              >
                {copiedType === 'armored' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedType === 'armored' ? 'Copied' : 'Copy text block'}</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDownloadArmored}
              >
                <Download size={14} />
                <span>.vzero.txt</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onTestUnseal(result.shareUrl)}
              >
                <span>Test decrypt</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="kv-list">
              <div className="kv-row">
                <span>Cipher</span>
                <span>AES-256-GCM ({result.requiresPassphrase ? 'PBKDF2' : 'RAW-256'})</span>
              </div>
              <div className="kv-row">
                <span>IV</span>
                <span>{result.ivHex}</span>
              </div>
              {result.saltHex && (
                <div className="kv-row">
                  <span>Salt</span>
                  <span>{result.saltHex}</span>
                </div>
              )}
              <div className="kv-row">
                <span>SHA-256</span>
                <span>{result.fingerprint}</span>
              </div>
              <div className="kv-row">
                <span>Policy</span>
                <span>
                  {result.expiresAt ? `Expires ${new Date(result.expiresAt).toLocaleTimeString()}` : 'No expiry'}
                  {burnAfterRead ? ' / Burn after read' : ''}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
