import React from 'react';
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
    { id: 'seal', label: 'Encrypt text' },
    { id: 'unseal', label: 'Decrypt' },
    { id: 'file', label: 'Files (.vzero)' },
    { id: 'locker', label: 'Locker & keys' },
  ];

  return (
    <section className="workspace-section" id="top">
      <div className="wrap">
        <div className="intro-block">
          <h1>Encrypt secrets and files before they leave your browser.</h1>
          <p>
            VaultZero runs locally using the Web Crypto API. Seal notes, `.env` variables, or files with AES-256-GCM and share a link whose key stays inside the URL fragment—never sent to a server.
          </p>
        </div>

        <div className="tool-box" id="workbench">
          <div className="tool-tabs" role="tablist" aria-label="VaultZero tools">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`tool-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => onTabChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="tool-body">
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
