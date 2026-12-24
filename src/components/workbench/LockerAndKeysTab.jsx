import React, { useState } from 'react';
import {
  KeyRound,
  Lock,
  Unlock,
  Plus,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  Eye,
  EyeOff,
  AlertCircle,
  Database,
  Download,
} from 'lucide-react';
import {
  generatePassphrase,
  generateToken,
  generateAsymmetricKeypair,
  sha256Hex,
  sha512Hex,
  hasLocalLocker,
  getRawLockerBlob,
  saveLocalLocker,
  unlockLocalLocker,
  clearLocalLocker,
} from '../../utils/cryptoEngine';

export default function LockerAndKeysTab() {
  const [subMode, setSubMode] = useState('locker'); // 'locker' | 'keygen'

  // --- Encrypted Browser Locker State ---
  const [lockerExists, setLockerExists] = useState(() => hasLocalLocker());
  const [masterPass, setMasterPass] = useState('');
  const [unlockedPass, setUnlockedPass] = useState('');
  const [items, setItems] = useState([]);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [lockerError, setLockerError] = useState('');
  const [rawBlobPreview, setRawBlobPreview] = useState(() => getRawLockerBlob() || '');
  const [newTitle, setNewTitle] = useState('');
  const [newSecret, setNewSecret] = useState('');
  const [revealedIds, setRevealedIds] = useState({});
  const [copiedId, setCopiedId] = useState('');

  // --- Crypto Key & Hash Lab State ---
  const [wordCount, setWordCount] = useState(6);
  const [passResult, setPassResult] = useState(() => generatePassphrase(6));
  const [tokenFormat, setTokenFormat] = useState('base64url');
  const [tokenResult, setTokenResult] = useState(() => generateToken(32, 'base64url'));
  const [keypair, setKeypair] = useState(null);
  const [hashInput, setHashInput] = useState('');
  const [hashOutput, setHashOutput] = useState({ sha256: '', sha512: '' });

  // Locker Handlers
  const handleCreateOrUnlock = async (e) => {
    e.preventDefault();
    setLockerError('');
    try {
      if (!lockerExists) {
        const serialized = await saveLocalLocker(masterPass, []);
        setUnlockedPass(masterPass);
        setItems([]);
        setIsUnlocked(true);
        setLockerExists(true);
        setRawBlobPreview(serialized);
        setMasterPass('');
      } else {
        const res = await unlockLocalLocker(masterPass);
        setUnlockedPass(masterPass);
        setItems(res.items);
        setIsUnlocked(true);
        setRawBlobPreview(JSON.stringify(res.rawRecord));
        setMasterPass('');
      }
    } catch (err) {
      setLockerError(err.message || 'Could not open locker.');
    }
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSecret.trim()) return;
    const next = [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        title: newTitle.trim(),
        secret: newSecret,
        createdAt: new Date().toISOString(),
      },
      ...items,
    ];
    const serialized = await saveLocalLocker(unlockedPass, next);
    setItems(next);
    setRawBlobPreview(serialized);
    setNewTitle('');
    setNewSecret('');
  };

  const handleDeleteEntry = async (id) => {
    const next = items.filter((item) => item.id !== id);
    const serialized = await saveLocalLocker(unlockedPass, next);
    setItems(next);
    setRawBlobPreview(serialized);
  };

  const handleLock = () => {
    setIsUnlocked(false);
    setUnlockedPass('');
    setItems([]);
    setRevealedIds({});
  };

  const handleWipeLocker = () => {
    clearLocalLocker();
    handleLock();
    setLockerExists(false);
    setRawBlobPreview('');
    setLockerError('');
  };

  const handleExportLockerBackup = () => {
    if (!rawBlobPreview) return;
    const blob = new Blob([rawBlobPreview], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vaultzero-locker-backup.vzero.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyText = async (text, id) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 1600);
  };

  // Keygen Handlers
  const handleGenerateKeypair = async () => {
    const kp = await generateAsymmetricKeypair();
    setKeypair(kp);
  };

  const handleHashChange = async (val) => {
    setHashInput(val);
    if (!val) {
      setHashOutput({ sha256: '', sha512: '' });
      return;
    }
    const [s256, s512] = await Promise.all([sha256Hex(val), sha512Hex(val)]);
    setHashOutput({ sha256: s256, sha512: s512 });
  };

  return (
    <div className="vz-form-stack">
      <div className="vz-seg-group" style={{ maxWidth: '460px' }}>
        <button
          type="button"
          className={`vz-seg-btn ${subMode === 'locker' ? 'active' : ''}`}
          onClick={() => setSubMode('locker')}
        >
          <Database size={14} />
          <span>Encrypted Browser Locker</span>
        </button>
        <button
          type="button"
          className={`vz-seg-btn ${subMode === 'keygen' ? 'active' : ''}`}
          onClick={() => setSubMode('keygen')}
        >
          <KeyRound size={14} />
          <span>Key & Hash Lab</span>
        </button>
      </div>

      {subMode === 'locker' ? (
        <div className="vz-wb-grid">
          <div className="vz-form-stack">
            {!isUnlocked ? (
              <form onSubmit={handleCreateOrUnlock} className="vz-form-stack">
                <div className="vz-alert vz-alert-brass">
                  <Lock size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    {lockerExists
                      ? 'An AES-256-GCM encrypted locker exists in this browser. Enter your master passphrase to unlock.'
                      : 'Create a local zero-knowledge locker. Secrets are encrypted with your master passphrase before touching localStorage.'}
                  </span>
                </div>

                <div>
                  <label className="vz-label" htmlFor="vz-master-pass">
                    <span>{lockerExists ? 'Master Passphrase' : 'Create Master Passphrase (min 4 chars)'}</span>
                  </label>
                  <input
                    id="vz-master-pass"
                    type="password"
                    required
                    className="vz-input font-mono"
                    placeholder="Enter master passphrase"
                    value={masterPass}
                    onChange={(e) => setMasterPass(e.target.value)}
                  />
                </div>

                {lockerError && (
                  <div className="vz-alert vz-alert-error">
                    <AlertCircle size={16} />
                    <span>{lockerError}</span>
                  </div>
                )}

                <div className="vz-action-row">
                  <button type="submit" className="vz-btn vz-btn-primary">
                    <Unlock size={16} />
                    <span>{lockerExists ? 'Unlock Local Locker' : 'Initialize Encrypted Locker'}</span>
                  </button>
                  {lockerExists && (
                    <button type="button" className="vz-btn vz-btn-danger" onClick={handleWipeLocker}>
                      <Trash2 size={15} />
                      <span>Wipe Storage</span>
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <>
                <form onSubmit={handleAddEntry} className="vz-form-stack">
                  <div className="vz-row-2">
                    <div>
                      <label className="vz-label" htmlFor="vz-entry-title">
                        <span>Entry Name</span>
                      </label>
                      <input
                        id="vz-entry-title"
                        type="text"
                        required
                        className="vz-input"
                        placeholder="e.g. AWS Prod Root Token"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="vz-label" htmlFor="vz-entry-secret">
                        <span>Secret Value</span>
                      </label>
                      <input
                        id="vz-entry-secret"
                        type="text"
                        required
                        className="vz-input font-mono"
                        placeholder="Paste token / password"
                        value={newSecret}
                        onChange={(e) => setNewSecret(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="vz-action-row">
                    <button type="submit" className="vz-btn vz-btn-primary vz-btn-sm">
                      <Plus size={14} />
                      <span>Encrypt & Save Entry</span>
                    </button>
                    <button type="button" className="vz-btn vz-btn-secondary vz-btn-sm" onClick={handleLock}>
                      <Lock size={14} />
                      <span>Lock Vault</span>
                    </button>
                    <button type="button" className="vz-btn vz-btn-secondary vz-btn-sm" onClick={handleExportLockerBackup}>
                      <Download size={14} />
                      <span>Export Encrypted Backup</span>
                    </button>
                  </div>
                </form>

                <div className="vz-locker-list">
                  {items.length === 0 ? (
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                      Locker unlocked. Add your first encrypted secret above.
                    </p>
                  ) : (
                    items.map((item) => {
                      const shown = Boolean(revealedIds[item.id]);
                      return (
                        <div key={item.id} className="vz-locker-item">
                          <div style={{ minWidth: 0 }}>
                            <div className="vz-locker-item-title">{item.title}</div>
                            <div className="vz-locker-item-meta">
                              {shown ? item.secret : '••••••••••••••••••••••••'}
                            </div>
                          </div>
                          <div className="vz-action-row" style={{ flexShrink: 0 }}>
                            <button
                              type="button"
                              className="vz-btn vz-btn-ghost vz-btn-sm"
                              onClick={() => setRevealedIds((p) => ({ ...p, [item.id]: !p[item.id] }))}
                              title={shown ? 'Hide secret' : 'Reveal secret'}
                            >
                              {shown ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button
                              type="button"
                              className="vz-btn vz-btn-secondary vz-btn-sm"
                              onClick={() => copyText(item.secret, item.id)}
                            >
                              {copiedId === item.id ? <Check size={14} /> : <Copy size={14} />}
                            </button>
                            <button
                              type="button"
                              className="vz-btn vz-btn-danger vz-btn-sm"
                              onClick={() => handleDeleteEntry(item.id)}
                              title="Delete entry"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>

          <div className="vz-inspector-card">
            <div className="vz-inspector-head">
              <span className="vz-inspector-title">
                <Database size={14} />
                <span>Raw localStorage Ciphertext Proof</span>
              </span>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              This is the exact JSON written to <code className="font-mono">localStorage["vaultzero_locker_v1"]</code>. Even if someone inspects browser storage, only salted <code className="font-mono">AES-256-GCM</code> ciphertext is stored.
            </p>
            <div className="vz-code-box">
              {rawBlobPreview || '// No encrypted locker initialized yet.'}
            </div>
          </div>
        </div>
      ) : (
        <div className="vz-wb-grid">
          <div className="vz-form-stack">
            {/* Passphrase Generator */}
            <div className="vz-inspector-card">
              <div className="vz-inspector-head">
                <span className="vz-inspector-title">CSPRNG Passphrase Generator</span>
                <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--accent-mint)' }}>
                  {passResult.entropyBits} BITS ENTROPY
                </span>
              </div>
              <div className="vz-code-box" style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                {passResult.value}
              </div>
              <div className="vz-action-row">
                <select
                  className="vz-select"
                  style={{ width: 'auto' }}
                  value={wordCount}
                  onChange={(e) => {
                    const count = Number(e.target.value);
                    setWordCount(count);
                    setPassResult(generatePassphrase(count));
                  }}
                >
                  <option value={5}>5 words</option>
                  <option value={6}>6 words</option>
                  <option value={8}>8 words</option>
                </select>
                <button
                  type="button"
                  className="vz-btn vz-btn-secondary vz-btn-sm"
                  onClick={() => setPassResult(generatePassphrase(wordCount))}
                >
                  <RefreshCw size={14} />
                  <span>Regenerate</span>
                </button>
                <button
                  type="button"
                  className="vz-btn vz-btn-primary vz-btn-sm"
                  onClick={() => copyText(passResult.value, 'pass')}
                >
                  {copiedId === 'pass' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedId === 'pass' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* 256-bit Token / WireGuard Key Generator */}
            <div className="vz-inspector-card">
              <div className="vz-inspector-head">
                <span className="vz-inspector-title">256-Bit Secret / WireGuard PSK</span>
                <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--accent-brass)' }}>
                  {tokenResult.entropyBits} BITS
                </span>
              </div>
              <div className="vz-code-box">{tokenResult.value}</div>
              <div className="vz-action-row">
                <select
                  className="vz-select"
                  style={{ width: 'auto' }}
                  value={tokenFormat}
                  onChange={(e) => {
                    const fmt = e.target.value;
                    setTokenFormat(fmt);
                    setTokenResult(generateToken(32, fmt));
                  }}
                >
                  <option value="base64url">Base64URL</option>
                  <option value="base64">Base64 (WireGuard PSK)</option>
                  <option value="hex">Hex (256-bit)</option>
                  <option value="env">API Key (vz_live_...)</option>
                </select>
                <button
                  type="button"
                  className="vz-btn vz-btn-secondary vz-btn-sm"
                  onClick={() => setTokenResult(generateToken(32, tokenFormat))}
                >
                  <RefreshCw size={14} />
                  <span>New Key</span>
                </button>
                <button
                  type="button"
                  className="vz-btn vz-btn-primary vz-btn-sm"
                  onClick={() => copyText(tokenResult.value, 'tok')}
                >
                  {copiedId === 'tok' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedId === 'tok' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="vz-form-stack">
            {/* ECDSA P-256 Keypair Generator */}
            <div className="vz-inspector-card">
              <div className="vz-inspector-head">
                <span className="vz-inspector-title">ECDSA P-256 Keypair (WebCrypto)</span>
                <button
                  type="button"
                  className="vz-btn vz-btn-secondary vz-btn-sm"
                  onClick={handleGenerateKeypair}
                >
                  <KeyRound size={14} />
                  <span>{keypair ? 'Rotate Keypair' : 'Generate Keypair'}</span>
                </button>
              </div>
              {!keypair ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Generate a real exportable ECDSA P-256 public/private PEM keypair via <code className="font-mono">crypto.subtle.generateKey</code>.
                </p>
              ) : (
                <>
                  <div className="vz-spec-row">
                    <span className="vz-spec-key">FINGERPRINT</span>
                    <span className="vz-spec-val mint">{keypair.fingerprint}</span>
                  </div>
                  <div className="vz-code-box" style={{ maxHeight: '110px' }}>{keypair.publicPem}</div>
                  <div className="vz-action-row">
                    <button
                      type="button"
                      className="vz-btn vz-btn-secondary vz-btn-sm"
                      onClick={() => copyText(keypair.publicPem, 'pub')}
                    >
                      {copiedId === 'pub' ? <Check size={14} /> : <Copy size={14} />}
                      <span>Copy Public PEM</span>
                    </button>
                    <button
                      type="button"
                      className="vz-btn vz-btn-secondary vz-btn-sm"
                      onClick={() => copyText(keypair.privatePem, 'priv')}
                    >
                      {copiedId === 'priv' ? <Check size={14} /> : <Copy size={14} />}
                      <span>Copy Private PEM</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Live SHA-256 / SHA-512 Hasher */}
            <div className="vz-inspector-card">
              <div className="vz-inspector-head">
                <span className="vz-inspector-title">Instant SHA-256 / SHA-512 Digest</span>
              </div>
              <input
                type="text"
                className="vz-input font-mono"
                placeholder="Type or paste text to hash locally..."
                value={hashInput}
                onChange={(e) => handleHashChange(e.target.value)}
              />
              {hashOutput.sha256 && (
                <div className="vz-spec-list">
                  <div className="vz-spec-row">
                    <span className="vz-spec-key">SHA-256</span>
                    <span className="vz-spec-val">{hashOutput.sha256}</span>
                  </div>
                  <div className="vz-spec-row">
                    <span className="vz-spec-key">SHA-512</span>
                    <span className="vz-spec-val">{hashOutput.sha512.slice(0, 48)}...</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
