<div align="center">

# VaultZero

**100% client-side, zero-knowledge encryption workbench and `.vzero` file locker powered by the browser Web Crypto API.**

[![Live App](https://img.shields.io/badge/Live%20App-Vercel-111827?style=for-the-badge&logo=vercel&logoColor=white)](https://vault-zero-ten.vercel.app)
[![React 19](https://img.shields.io/badge/React-19-2563eb?style=for-the-badge&logo=react&logoColor=white)](package.json)
[![Vite 8](https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite&logoColor=white)](vite.config.js)
[![Web Crypto API](https://img.shields.io/badge/Crypto-Web%20Crypto%20API-0f766e?style=for-the-badge)](#cryptographic-architecture)

**[Open Live VaultZero App →](https://vault-zero-ten.vercel.app)**

</div>

---

## Overview

**VaultZero** encrypts secrets, `.env` blocks, notes, and arbitrary files strictly inside browser memory using the native **`window.crypto.subtle`** API. There is no backend database, no account system, and no server-side logging—plaintext secrets, passphrases, and keys never leave your device.

When sharing a secret link, the ciphertext envelope and decryption key reside solely in the URL `#fragment` (`#seal=...&k=...`), which browsers do not transmit in HTTP requests to web servers.

---

## Core Modules

### 1. Encrypt Text (`SealTab`)
- Encrypts plaintext notes, API keys, or `.env` blocks with **AES-256-GCM**.
- **Two key modes:**
  - **Auto-generated 256-bit raw key:** Embedded only in the URL `#fragment` (`#seal=...&k=...`) for frictionless one-link sharing.
  - **User passphrase (`PBKDF2-HMAC-SHA256`):** Derives a 256-bit AES key across **310,000 iterations** with a random 128-bit salt; the recipient must supply the passphrase to decrypt.
- Supports optional **expiration windows (TTL)**, **local burn-after-read tracking**, a **SHA-256 ciphertext fingerprint**, and export as either a shareable URL or an **ASCII-armored block** (`-----BEGIN VAULTZERO SEALED PAYLOAD-----`).

### 2. Decrypt (`UnsealTab`)
- Automatically detects `#seal=` fragments on page load or `hashchange`, or accepts pasted share URLs, armored blocks, and raw Base64URL envelopes.
- Validates expiration timestamps, burn-after-read status, and AES-GCM authentication tags before revealing plaintext with one-click copy and memory clearing.

### 3. File Locker — `.vzero` (`FileVaultTab`)
- Drag-and-drop or file-picker encryption of any local file into a self-contained **`.vzero` JSON container** (`VAULTZERO_FILE_V1`).
- Computes a **SHA-256 hash** of the original bytes before encryption, encrypts with **AES-256-GCM** (`PBKDF2-SHA256`, 310,000 iterations, random 16-byte salt & 12-byte IV), and re-verifies the decrypted output against the stored SHA-256 checksum before download.

### 4. Encrypted Browser Locker & Key Lab (`LockerAndKeysTab`)
- **Browser Locker:** Stores an AES-256-GCM encrypted secret vault inside `localStorage` (`vaultzero_locker_v1`) protected by a master passphrase, complete with a **raw ciphertext inspector** and encrypted backup export.
- **Cryptographic Key Lab:**
  - **Diceware Passphrase Generator** using `window.crypto.getRandomValues` with calculated entropy bits.
  - **256-bit CSPRNG Token Generator** (`base64url`, `hex`, `base64`, and `vz_live_` env-style tokens).
  - **Asymmetric Keypair Generator:** Exports **ECDSA P-256** public/private keys in **PEM** (`SPKI` / `PKCS#8`) and **JWK** formats with a SHA-256 key fingerprint.
  - **Live Hash Calculator:** Computes **SHA-256** and **SHA-512** hex digests locally.

### 5. Interactive Guide & Threat Model (`HowToUseSection`, `PurposeSection`, `SecurityFaqSection`)
- Explains the architecture in plain language and includes live interactive demo secrets that load directly into the **Decrypt** tab.

---

## Cryptographic Architecture

All primitives in [`src/utils/cryptoEngine.js`](src/utils/cryptoEngine.js) rely exclusively on standard browser Web Crypto (`window.crypto.subtle` & `window.crypto.getRandomValues`):

| Operation | Algorithm / Parameters |
| --- | --- |
| Symmetric Cipher | `AES-256-GCM` (authenticated encryption with 96-bit CSPRNG IV per operation) |
| Key Derivation | `PBKDF2-HMAC-SHA256`, **310,000 iterations**, 128-bit CSPRNG salt |
| Integrity & Digests | `SHA-256` (file verification & fingerprints) and `SHA-512` |
| Asymmetric Keys | `ECDSA P-256` (`SPKI` / `PKCS#8` PEM & JWK export) |
| Encoding | Chunked `Base64URL` (prevents call-stack overflow on large binary files) |

### Honest Security Notes
- `window.crypto.subtle` requires a secure context (**HTTPS** or `http://localhost`).
- Because VaultZero has no backend database, **burn-after-read** (`vaultzero_burned_ids_v1`) and **TTL expiration** are enforced client-side on the decrypting browser/device.
- URL fragments (`#seal=...&k=...`) are not sent to HTTP servers, but remain in browser history unless cleared—use passphrase mode for sensitive secrets sent over untrusted channels.

---

## Project Structure

```text
VaultZero/
├── index.html
├── package.json
├── vercel.json                       # Vercel SPA rewrite configuration
├── vite.config.js
└── src/
    ├── App.jsx                       # Hash listener (#seal=...) & workbench routing
    ├── utils/
    │   └── cryptoEngine.js           # Web Crypto API engine (seal, unseal, .vzero, locker, keys)
    └── components/
        ├── Navbar.jsx
        ├── VaultWorkbench.jsx
        ├── PurposeSection.jsx
        ├── HowToUseSection.jsx
        ├── SecurityFaqSection.jsx
        ├── Footer.jsx
        └── workbench/
            ├── SealTab.jsx           # Encrypt text & share link / armored payload
            ├── UnsealTab.jsx         # Decrypt URLs, armored blocks & envelopes
            ├── FileVaultTab.jsx      # .vzero file encryption & SHA-256 verification
            └── LockerAndKeysTab.jsx  # Encrypted localStorage vault & Key Lab
```

---

## Local Development

```bash
git clone https://github.com/Yxshh07/VaultZero.git
cd VaultZero
npm install
npm run dev
```

Additional scripts:

```bash
npm run lint     # Run oxlint checks
npm run build    # Production build to dist/
npm run preview  # Preview production build locally
```
