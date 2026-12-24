import React, { useState, useRef } from 'react';
import { Upload, Download, Eye, EyeOff } from 'lucide-react';
import { encryptFile, decryptFile } from '../../utils/cryptoEngine';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function FileVaultTab() {
  const [mode, setMode] = useState('encrypt');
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
    <div className="tool-split">
      <form onSubmit={handleProcess} className="stack">
        <div>
          <span className="field-label">Mode</span>
          <div className="seg-bar">
            <button
              type="button"
              className={`seg-opt ${mode === 'encrypt' ? 'active' : ''}`}
              onClick={() => {
                setMode('encrypt');
                setOutput(null);
                setError('');
              }}
            >
              Encrypt file
            </button>
            <button
              type="button"
              className={`seg-opt ${mode === 'decrypt' ? 'active' : ''}`}
              onClick={() => {
                setMode('decrypt');
                setOutput(null);
                setError('');
              }}
            >
              Decrypt .vzero
            </button>
          </div>
        </div>

        <div
          className={`file-drop ${dragOver ? 'over' : ''}`}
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
          <Upload size={18} style={{ color: 'var(--ink-secondary)' }} />
          {file ? (
            <>
              <strong style={{ fontSize: '0.88rem' }}>{file.name}</strong>
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                {formatBytes(file.size)}
              </span>
            </>
          ) : (
            <>
              <strong style={{ fontSize: '0.88rem' }}>
                {mode === 'encrypt' ? 'Choose or drop a file' : 'Choose or drop a .vzero file'}
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                Encrypted in browser memory, never uploaded
              </span>
            </>
          )}
        </div>

        <div>
          <label className="field-label" htmlFor="vz-file-pass">
            <span>Passphrase</span>
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="vz-file-pass"
              type={showPass ? 'text' : 'password'}
              required
              className="field-input mono"
              style={{ paddingRight: '2.5rem' }}
              placeholder={mode === 'encrypt' ? 'Minimum 4 characters' : 'Enter file passphrase'}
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

        {error && <div className="notice notice-error">{error}</div>}

        <div>
          <button type="submit" className="btn btn-primary" disabled={processing || !file}>
            {processing
              ? 'Processing...'
              : mode === 'encrypt'
              ? 'Encrypt to .vzero'
              : 'Decrypt file'}
          </button>
        </div>
      </form>

      <div className="output-pane">
        <div className="output-head">
          <span>{output ? 'FILE READY' : 'FILE STATUS'}</span>
        </div>

        {!output ? (
          <p className="output-empty">
            Files are hashed with SHA-256 and encrypted with AES-256-GCM using a key derived from your passphrase. On decryption, the checksum is verified before saving the restored file.
          </p>
        ) : (
          <>
            <div className="notice notice-ok">
              {output.kind === 'encrypted'
                ? `Created ${output.downloadName}`
                : `Checksum matched. Restored ${output.fileName}`}
            </div>

            <div className="kv-list">
              <div className="kv-row">
                <span>Filename</span>
                <span>{output.kind === 'encrypted' ? output.downloadName : output.fileName}</span>
              </div>
              <div className="kv-row">
                <span>Size</span>
                <span>
                  {output.kind === 'encrypted'
                    ? `${formatBytes(output.originalSize)} -> ${formatBytes(output.encryptedSize)}`
                    : formatBytes(output.size)}
                </span>
              </div>
              <div className="kv-row">
                <span>SHA-256</span>
                <span>
                  {(output.kind === 'encrypted' ? output.originalHash : output.sha256).slice(0, 24)}...
                </span>
              </div>
            </div>

            <div>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleDownloadOutput}>
                <Download size={14} />
                <span>Download {output.kind === 'encrypted' ? output.downloadName : output.fileName}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
