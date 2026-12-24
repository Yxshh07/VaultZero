import React, { useState, useRef } from 'react';
import {
  FileLock2,
  Upload,
  Download,
  Lock,
  Unlock,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { encryptFile, decryptFile } from '../../utils/cryptoEngine';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function FileVaultTab() {
  const [mode, setMode] = useState('encrypt'); // 'encrypt' | 'decrypt'
  const [file, setFile] = useState(null);
  const [passphrase, setPassphrase] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [output, setOutput] = useState(null);
  const inputRef = useRef(null);

  const handleSelectFile = (selected) => {
    if (!selected) return;
    setFile(selected);
    setOutput(null);
    setError('');
    if (selected.name.endsWith('.vzero')) {
      setMode('decrypt');
    }
  };

  const handleProcess = async (e) => {
    e.preventDefault();
    setError('');
    setOutput(null);
    setProcessing(true);
    try {
      if (mode === 'encrypt') {
        const res = await encryptFile(file, passphrase);
        setOutput({ kind: 'encrypted', ...res });
      } else {
        const res = await decryptFile(file, passphrase);
        setOutput({ kind: 'decrypted', ...res });
      }
    } catch (err) {
      setError(err.message || 'File operation failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadOutput = () => {
    if (!output) return;
    const url = URL.createObjectURL(output.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = output.kind === 'encrypted' ? output.downloadName : output.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="vz-wb-grid">
      <form onSubmit={handleProcess} className="vz-form-stack">
        <div>
          <span className="vz-label">File Operation</span>
          <div className="vz-seg-group">
            <button
              type="button"
              className={`vz-seg-btn ${mode === 'encrypt' ? 'active' : ''}`}
              onClick={() => {
                setMode('encrypt');
                setOutput(null);
                setError('');
              }}
            >
              <Lock size={14} />
              <span>Encrypt File → .vzero</span>
            </button>
            <button
              type="button"
              className={`vz-seg-btn ${mode === 'decrypt' ? 'active' : ''}`}
              onClick={() => {
                setMode('decrypt');
                setOutput(null);
                setError('');
              }}
            >
              <Unlock size={14} />
              <span>Decrypt .vzero File</span>
            </button>
          </div>
        </div>

        <div
          className={`vz-dropzone ${dragOver ? 'dragover' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleSelectFile(e.dataTransfer.files?.[0]);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            style={{ display: 'none' }}
            accept={mode === 'decrypt' ? '.vzero,application/json' : undefined}
            onChange={(e) => handleSelectFile(e.target.files?.[0])}
          />
          <div className="vz-dropzone-icon">
            <Upload size={20} />
          </div>
          {file ? (
            <>
              <strong style={{ fontSize: '0.94rem', color: 'var(--text-primary)' }}>{file.name}</strong>
              <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--accent-mint)' }}>
                {formatBytes(file.size)} • Ready to {mode}
              </span>
            </>
          ) : (
            <>
              <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                {mode === 'encrypt'
                  ? 'Drop any file here or click to browse'
                  : 'Drop a .vzero encrypted container here'}
              </strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Processed 100% in browser memory — never uploaded anywhere
              </span>
            </>
          )}
        </div>

        <div>
          <label className="vz-label" htmlFor="vz-file-pass">
            <span>File Encryption Passphrase *</span>
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="vz-file-pass"
              type={showPass ? 'text' : 'password'}
              required
              className="vz-input font-mono"
              style={{ paddingRight: '2.6rem' }}
              placeholder={mode === 'encrypt' ? 'Create passphrase (min 4 chars)' : 'Enter file passphrase'}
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

        {error && (
          <div className="vz-alert vz-alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" className="vz-btn vz-btn-primary" disabled={processing || !file}>
          <FileLock2 size={16} />
          <span>
            {processing
              ? 'Processing Bytes...'
              : mode === 'encrypt'
              ? 'Encrypt & Package .vzero'
              : 'Decrypt & Verify Integrity'}
          </span>
        </button>
      </form>

      <div className="vz-inspector-card">
        <div className="vz-inspector-head">
          <span className="vz-inspector-title">
            <CheckCircle2 size={15} style={{ color: output ? 'var(--accent-mint)' : 'var(--text-muted)' }} />
            <span>{output ? 'File Operation Verified' : 'File Integrity Report'}</span>
          </span>
        </div>

        {!output ? (
          <div style={{ padding: '1.25rem 0', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>
            VaultZero hashes your file with <code className="font-mono">SHA-256</code> before encrypting with <code className="font-mono">AES-256-GCM</code> and a 310,000-round <code className="font-mono">PBKDF2</code> key. On decryption, the original filename, MIME type, and checksum are verified before download.
          </div>
        ) : (
          <>
            <div className="vz-alert vz-alert-success">
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                {output.kind === 'encrypted'
                  ? `Encrypted container "${output.downloadName}" is ready to download.`
                  : `SHA-256 verified! Original file "${output.fileName}" restored cleanly.`}
              </span>
            </div>

            <div className="vz-spec-list">
              <div className="vz-spec-row">
                <span className="vz-spec-key">OUTPUT FILE</span>
                <span className="vz-spec-val">
                  {output.kind === 'encrypted' ? output.downloadName : output.fileName}
                </span>
              </div>
              <div className="vz-spec-row">
                <span className="vz-spec-key">SIZE</span>
                <span className="vz-spec-val">
                  {output.kind === 'encrypted'
                    ? `${formatBytes(output.originalSize)} → ${formatBytes(output.encryptedSize)}`
                    : formatBytes(output.size)}
                </span>
              </div>
              <div className="vz-spec-row">
                <span className="vz-spec-key">SHA-256 CHECKSUM</span>
                <span className="vz-spec-val mint">
                  {(output.kind === 'encrypted' ? output.originalHash : output.sha256).slice(0, 24)}...
                </span>
              </div>
            </div>

            <button type="button" className="vz-btn vz-btn-primary" onClick={handleDownloadOutput}>
              <Download size={16} />
              <span>
                Download {output.kind === 'encrypted' ? output.downloadName : output.fileName}
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
