import React, { useState } from 'react';
import {
  Lock,
  Copy,
  Check,
  KeyRound,
  Link2,
  Flame,
  Eye,
  EyeOff,
  Download,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { sealSecret } from '../../utils/cryptoEngine';

export default function SealTab({ onTestUnseal }) {
  const [label, setLabel] = useState('');
  const [plaintext, setPlaintext] = useState('');
  const [keyMode, setKeyMode] = useState('auto'); // 'auto' | 'passphrase'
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
      setError('Passphrase must be at least 4 characters when Passphrase Lock is enabled.');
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
      setError(err.message || 'Encryption failed.');
    } finally {
      setSealing(false);
    }
  };

  const handleCopy = async (text, type) => {
    await navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(''), 1800);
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
    <div className="vz-wb-grid">
      <form onSubmit={handleSeal} className="vz-form-stack">
        <div>
          <label className="vz-label" htmlFor="vz-secret-label">
            <span>Secret Label (Optional, encrypted inside payload)</span>
          </label>
          <input
            id="vz-secret-label"
            type="text"
            className="vz-input"
            placeholder="e.g. Production Stripe Key or .env Credentials"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>

        <div>
          <label className="vz-label" htmlFor="vz-secret-input">
            <span>Plaintext Secret, API Key, or .env Content *</span>
            <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {plaintext.length} chars
            </span>
          </label>
          <textarea
            id="vz-secret-input"
            className="vz-textarea font-mono"
            required
            placeholder={'DATABASE_URL=postgres://...\nSTRIPE_SECRET=sk_live_...'}
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
          />
        </div>

        <div>
          <span className="vz-label">Encryption Key Mode</span>
          <div className="vz-seg-group">
            <button
              type="button"
              className={`vz-seg-btn ${keyMode === 'auto' ? 'active' : ''}`}
              onClick={() => setKeyMode('auto')}
            >
              <Link2 size={14} />
              <span>One-Time Link Key</span>
            </button>
            <button
              type="button"
              className={`vz-seg-btn ${keyMode === 'passphrase' ? 'active' : ''}`}
              onClick={() => setKeyMode('passphrase')}
            >
              <KeyRound size={14} />
              <span>Custom Passphrase</span>
            </button>
          </div>
        </div>

        {keyMode === 'passphrase' && (
          <div>
            <label className="vz-label" htmlFor="vz-seal-pass">
              <span>Shared Passphrase (PBKDF2-SHA256 • 310,000 rounds)</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="vz-seal-pass"
                type={showPass ? 'text' : 'password'}
                className="vz-input font-mono"
                style={{ paddingRight: '2.6rem' }}
                placeholder="Enter strong passphrase shared out-of-band"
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

        <div className="vz-row-2">
          <div>
            <label className="vz-label" htmlFor="vz-ttl-select">
              <span>Expiration Window</span>
            </label>
            <select
              id="vz-ttl-select"
              className="vz-select"
              value={ttlMinutes}
              onChange={(e) => setTtlMinutes(Number(e.target.value))}
            >
              <option value={15}>15 Minutes</option>
              <option value={60}>1 Hour</option>
              <option value={1440}>24 Hours</option>
              <option value={10080}>7 Days</option>
              <option value={0}>No Expiry</option>
            </select>
          </div>

          <div className="vz-toggle-row">
            <div className="vz-toggle-info">
              <strong style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Flame size={14} style={{ color: 'var(--accent-brass)' }} /> Burn After Read
              </strong>
              <span>Blocks repeat unsealing locally</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={burnAfterRead}
              className={`vz-switch ${burnAfterRead ? 'on' : ''}`}
              onClick={() => setBurnAfterRead((v) => !v)}
            >
              <span className="vz-switch-knob" />
            </button>
          </div>
        </div>

        {error && (
          <div className="vz-alert vz-alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <div className="vz-action-row">
          <button type="submit" className="vz-btn vz-btn-primary" disabled={sealing}>
            <Lock size={16} />
            <span>{sealing ? 'Encrypting Locally...' : 'Seal Secret with AES-256-GCM'}</span>
          </button>

          {result && (
            <button type="button" className="vz-btn vz-btn-ghost" onClick={handleReset}>
              Clear & Start New
            </button>
          )}
        </div>
      </form>

      {/* Right Column: Live Output & Cryptographic Inspector */}
      <div className="vz-inspector-card">
        <div className="vz-inspector-head">
          <span className="vz-inspector-title">
            <ShieldCheck size={15} style={{ color: result ? 'var(--accent-mint)' : 'var(--text-muted)' }} />
            <span>{result ? 'Sealed Payload Ready' : 'Cryptographic Output'}</span>
          </span>
          {result && (
            <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--accent-mint)' }}>
              {result.ciphertextBytes} B CIPHERTEXT
            </span>
          )}
        </div>

        {!result ? (
          <div style={{ padding: '1.25rem 0', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>
            Your plaintext never leaves this browser tab. Clicking <strong style={{ color: 'var(--text-primary)' }}>Seal Secret</strong> generates a fresh 96-bit IV, encrypts via <code className="font-mono">AES-256-GCM</code>, and builds a zero-knowledge URL fragment (<code className="font-mono">#seal=...</code>) plus an armored payload.
          </div>
        ) : (
          <>
            <div>
              <span className="vz-label">Zero-Knowledge Share Link (Key lives only in #fragment)</span>
              <div className="vz-code-box">{result.shareUrl}</div>
            </div>

            <div className="vz-action-row">
              <button
                type="button"
                className="vz-btn vz-btn-primary vz-btn-sm"
                onClick={() => handleCopy(result.shareUrl, 'link')}
              >
                {copiedType === 'link' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedType === 'link' ? 'Copied Link' : 'Copy Share Link'}</span>
              </button>

              <button
                type="button"
                className="vz-btn vz-btn-secondary vz-btn-sm"
                onClick={() => handleCopy(result.armored, 'armored')}
              >
                {copiedType === 'armored' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedType === 'armored' ? 'Copied Block' : 'Copy Armored Block'}</span>
              </button>

              <button
                type="button"
                className="vz-btn vz-btn-secondary vz-btn-sm"
                onClick={handleDownloadArmored}
              >
                <Download size={14} />
                <span>.vzero.txt</span>
              </button>

              <button
                type="button"
                className="vz-btn vz-btn-ghost vz-btn-sm"
                onClick={() => onTestUnseal(result.shareUrl)}
              >
                <span>Open in Unseal</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="vz-spec-list">
              <div className="vz-spec-row">
                <span className="vz-spec-key">ALGORITHM</span>
                <span className="vz-spec-val mint">AES-256-GCM ({result.requiresPassphrase ? 'PBKDF2' : 'RAW-256'})</span>
              </div>
              <div className="vz-spec-row">
                <span className="vz-spec-key">IV (96-BIT CSPRNG)</span>
                <span className="vz-spec-val">{result.ivHex}</span>
              </div>
              {result.saltHex && (
                <div className="vz-spec-row">
                  <span className="vz-spec-key">SALT (128-BIT)</span>
                  <span className="vz-spec-val">{result.saltHex}</span>
                </div>
              )}
              <div className="vz-spec-row">
                <span className="vz-spec-key">SHA-256 FINGERPRINT</span>
                <span className="vz-spec-val brass">{result.fingerprint}</span>
              </div>
              <div className="vz-spec-row">
                <span className="vz-spec-key">POLICY</span>
                <span className="vz-spec-val">
                  {result.expiresAt ? `Expires ${new Date(result.expiresAt).toLocaleTimeString()}` : 'No expiry'}
                  {burnAfterRead ? ' • Burn-after-read' : ''}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
