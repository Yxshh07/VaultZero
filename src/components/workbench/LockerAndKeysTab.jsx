import React, { useState } from 'react';
import { Copy, Check, Trash2, RefreshCw, Eye, EyeOff, Download } from 'lucide-react';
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
  const [subMode, setSubMode] = useState('locker');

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

  const [wordCount, setWordCount] = useState(6);
  const [passResult, setPassResult] = useState(() => generatePassphrase(6));
  const [tokenFormat, setTokenFormat] = useState('base64url');
  const [tokenResult, setTokenResult] = useState(() => generateToken(32, 'base64url'));
  const [keypair, setKeypair] = useState(null);
  const [hashInput, setHashInput] = useState('');
  const [hashOutput, setHashOutput] = useState({ sha256: '', sha512: '' });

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
    a.download = 'vaultzero-locker-backup.vzero.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyText = async (text, id) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 1600);
  };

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
    <div className="stack">
      <div className="seg-bar" style={{ maxWidth: '380px' }}>
        <button
          type="button"
          className={`seg-opt ${subMode === 'locker' ? 'active' : ''}`}
          onClick={() => setSubMode('locker')}
        >
          Browser locker
        </button>
        <button
          type="button"
          className={`seg-opt ${subMode === 'keygen' ? 'active' : ''}`}
          onClick={() => setSubMode('keygen')}
        >
          Key & hash tools
        </button>
      </div>

      {subMode === 'locker' ? (
        <div className="tool-split">
          <div className="stack">
            {!isUnlocked ? (
              <form onSubmit={handleCreateOrUnlock} className="stack">
                <p style={{ fontSize: '0.88rem' }}>
                  {lockerExists
                    ? 'An encrypted locker already exists in this browser. Enter its master passphrase to unlock.'
                    : 'Save secrets locally in this browser. Entries are encrypted with AES-256-GCM before hitting localStorage.'}
                </p>

                <div>
                  <label className="field-label" htmlFor="vz-master-pass">
                    <span>{lockerExists ? 'Master passphrase' : 'Create master passphrase'}</span>
                  </label>
                  <input
                    id="vz-master-pass"
                    type="password"
                    required
                    className="field-input mono"
                    placeholder="Minimum 4 characters"
                    value={masterPass}
                    onChange={(e) => setMasterPass(e.target.value)}
                  />
                </div>

                {lockerError && <div className="notice notice-error">{lockerError}</div>}

                <div className="btn-row">
                  <button type="submit" className="btn btn-primary">
                    {lockerExists ? 'Unlock locker' : 'Create locker'}
                  </button>
                  {lockerExists && (
                    <button type="button" className="btn btn-danger" onClick={handleWipeLocker}>
                      Delete locker
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <>
                <form onSubmit={handleAddEntry} className="stack">
                  <div className="cols-2">
                    <div>
                      <label className="field-label" htmlFor="vz-entry-title">
                        <span>Name</span>
                      </label>
                      <input
                        id="vz-entry-title"
                        type="text"
                        required
                        className="field-input"
                        placeholder="e.g. Prod API token"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="vz-entry-secret">
                        <span>Value</span>
                      </label>
                      <input
                        id="vz-entry-secret"
                        type="text"
                        required
                        className="field-input mono"
                        placeholder="Paste secret"
                        value={newSecret}
                        onChange={(e) => setNewSecret(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="btn-row">
                    <button type="submit" className="btn btn-primary btn-sm">
                      Save entry
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleLock}>
                      Lock
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportLockerBackup}>
                      <Download size={13} />
                      <span>Export backup</span>
                    </button>
                  </div>
                </form>

                {items.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                    Locker unlocked. No entries saved yet.
                  </p>
                ) : (
                  <div className="locker-entries">
                    {items.map((item) => {
                      const shown = Boolean(revealedIds[item.id]);
                      return (
                        <div key={item.id} className="locker-row">
                          <div style={{ minWidth: 0 }}>
                            <div className="locker-title">{item.title}</div>
                            <div className="locker-val">
                              {shown ? item.secret : '••••••••••••••••••••'}
                            </div>
                          </div>
                          <div className="btn-row" style={{ flexShrink: 0 }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setRevealedIds((p) => ({ ...p, [item.id]: !p[item.id] }))}
                              title={shown ? 'Hide' : 'Show'}
                            >
                              {shown ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => copyText(item.secret, item.id)}
                            >
                              {copiedId === item.id ? <Check size={14} /> : <Copy size={14} />}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteEntry(item.id)}
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="output-pane">
            <div className="output-head">
              <span>LOCALSTORAGE CIPHERTEXT</span>
              <span className="mono">vaultzero_locker_v1</span>
            </div>
            <p className="output-empty" style={{ padding: 0 }}>
              Exact JSON currently stored in browser storage:
            </p>
            <div className="output-code">
              {rawBlobPreview || '// Empty — no locker initialized yet.'}
            </div>
          </div>
        </div>
      ) : (
        <div className="cols-2">
          <div className="stack">
            <div className="sub-card">
              <div className="sub-card-head">
                <span>Passphrase generator</span>
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  ~{passResult.entropyBits} bits
                </span>
              </div>
              <div className="field-input mono" style={{ background: 'var(--bg-surface)' }}>
                {passResult.value}
              </div>
              <div className="btn-row">
                <select
                  className="field-select"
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
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPassResult(generatePassphrase(wordCount))}
                >
                  <RefreshCw size={13} />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => copyText(passResult.value, 'pass')}
                >
                  {copiedId === 'pass' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedId === 'pass' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="sub-card">
              <div className="sub-card-head">
                <span>256-bit random key</span>
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  {tokenResult.entropyBits} bits
                </span>
              </div>
              <div className="field-input mono" style={{ wordBreak: 'break-all' }}>
                {tokenResult.value}
              </div>
              <div className="btn-row">
                <select
                  className="field-select"
                  style={{ width: 'auto' }}
                  value={tokenFormat}
                  onChange={(e) => {
                    const fmt = e.target.value;
                    setTokenFormat(fmt);
                    setTokenResult(generateToken(32, fmt));
                  }}
                >
                  <option value="base64url">Base64URL</option>
                  <option value="base64">Base64</option>
                  <option value="hex">Hex</option>
                  <option value="env">Token (vz_live_...)</option>
                </select>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setTokenResult(generateToken(32, tokenFormat))}
                >
                  <RefreshCw size={13} />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => copyText(tokenResult.value, 'tok')}
                >
                  {copiedId === 'tok' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedId === 'tok' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="stack">
            <div className="sub-card">
              <div className="sub-card-head">
                <span>ECDSA P-256 keypair</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleGenerateKeypair}>
                  {keypair ? 'Regenerate' : 'Generate'}
                </button>
              </div>
              {!keypair ? (
                <p style={{ fontSize: '0.84rem' }}>
                  Creates an exportable P-256 public/private PEM pair using WebCrypto.
                </p>
              ) : (
                <>
                  <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
                    Fingerprint: {keypair.fingerprint}
                  </div>
                  <div className="output-code" style={{ maxHeight: '105px' }}>
                    {keypair.publicPem}
                  </div>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => copyText(keypair.publicPem, 'pub')}
                    >
                      {copiedId === 'pub' ? <Check size={13} /> : <Copy size={13} />}
                      <span>Public PEM</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => copyText(keypair.privatePem, 'priv')}
                    >
                      {copiedId === 'priv' ? <Check size={13} /> : <Copy size={13} />}
                      <span>Private PEM</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="sub-card">
              <div className="sub-card-head">
                <span>SHA-256 / SHA-512 hash</span>
              </div>
              <input
                type="text"
                className="field-input mono"
                placeholder="Type text to hash..."
                value={hashInput}
                onChange={(e) => handleHashChange(e.target.value)}
              />
              {hashOutput.sha256 && (
                <div className="mono" style={{ fontSize: '0.74rem', wordBreak: 'break-all', color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div><strong>SHA-256:</strong> {hashOutput.sha256}</div>
                  <div><strong>SHA-512:</strong> {hashOutput.sha512.slice(0, 56)}...</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
