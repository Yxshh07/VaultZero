import React from 'react';
import { Lock, Unlock, FileLock2, KeyRound, ShieldCheck, CheckCircle2 } from 'lucide-react';
import SealTab from './workbench/SealTab';
import UnsealTab from './workbench/UnsealTab';
import FileVaultTab from './workbench/FileVaultTab';
import LockerAndKeysTab from './workbench/LockerAndKeysTab';

export default function VaultWorkbench({
  activeTab,
  onTabChange,
  unsealPayload,
  demoPassphraseHint,
  onTestUnseal,
}) {
  const tabs = [
    {
      id: 'seal',
      title: 'Seal Secret',
      sub: 'Encrypt text & create link',
      icon: Lock,
    },
    {
      id: 'unseal',
      title: 'Unseal / Decrypt',
      sub: 'Open #seal link or block',
      icon: Unlock,
    },
    {
      id: 'file',
      title: 'File Locker',
      sub: 'Encrypt / decrypt .vzero',
      icon: FileLock2,
    },
    {
      id: 'locker',
      title: 'Vault & Key Lab',
      sub: 'Local locker & keygen',
      icon: KeyRound,
    },
  ];

  return (
    <section className="vz-hero-stage" id="top">
      <div className="container">
        <div className="vz-hero-intro">
          <div className="vz-eyebrow">
            <ShieldCheck size={14} />
            <span>100% Client-Side Web Crypto • Zero Server Storage</span>
          </div>

          <h1>
            Seal Secrets & Files With <span>Zero Server Knowledge.</span>
          </h1>

          <p className="vz-hero-lead">
            VaultZero is a browser-native zero-knowledge vault. Encrypt sensitive text, `.env` configs, and files locally using <code className="font-mono">AES-256-GCM</code> before sharing a link or saving a <code className="font-mono">.vzero</code> file—no accounts, no database, and no plaintext ever leaves your device.
          </p>

          <div className="vz-hero-meta-bar">
            <span className="vz-hero-meta-item">
              <CheckCircle2 size={14} /> AES-256-GCM Authenticated Encryption
            </span>
            <span className="vz-hero-meta-item">
              <CheckCircle2 size={14} /> PBKDF2-SHA256 (310,000 Iterations)
            </span>
            <span className="vz-hero-meta-item">
              <CheckCircle2 size={14} /> Keys Never Leave URL #fragment
            </span>
          </div>
        </div>

        <div className="vz-workbench" id="workbench">
          <div className="vz-wb-tabs" role="tablist" aria-label="VaultZero Workbench">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`vz-wb-tab ${isActive ? 'active' : ''}`}
                  onClick={() => onTabChange(tab.id)}
                >
                  <div className="vz-wb-tab-icon">
                    <Icon size={17} />
                  </div>
                  <div>
                    <span className="vz-wb-tab-title">{tab.title}</span>
                    <span className="vz-wb-tab-sub">{tab.sub}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="vz-wb-body">
            {activeTab === 'seal' && <SealTab onTestUnseal={onTestUnseal} />}
            {activeTab === 'unseal' && (
              <UnsealTab
                key={unsealPayload || 'default'}
                externalPayload={unsealPayload}
                demoPassphraseHint={demoPassphraseHint}
              />
            )}
            {activeTab === 'file' && <FileVaultTab />}
            {activeTab === 'locker' && <LockerAndKeysTab />}
          </div>
        </div>
      </div>
    </section>
  );
}
