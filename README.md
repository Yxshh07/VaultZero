# VaultZero

**VaultZero** is a 100% client-side, zero-knowledge encryption vault and ephemeral secret sharing web application built with React, Vite, and the native browser **Web Crypto API** (`window.crypto.subtle`).

All encryption, key derivation, hashing, and decryption occur strictly inside browser memory—no backend database or server ever receives plaintext secrets, passphrases, or files.

## Core Features

- **Seal Secret (AES-256-GCM):** Encrypt text, API keys, or `.env` blocks using either an auto-generated 256-bit key embedded solely in the URL `#fragment` (`#seal=...&k=...`) or a user-supplied passphrase derived via `PBKDF2-HMAC-SHA256` (310,000 iterations). Supports optional expiration windows and local burn-after-read tracking.
- **Unseal / Decrypt:** Automatically parses `#seal=` URL fragments on load (or pasted links / armored blocks), validates expiration and GCM authentication tags, and decrypts locally with one-click copy and memory wipe.
- **File Locker (`.vzero`):** Encrypt any local file into a self-contained `.vzero` container with `SHA-256` integrity verification, and decrypt `.vzero` containers back to their original files.
- **Encrypted Browser Locker & Key Lab:** Store AES-256-GCM encrypted secret entries in `localStorage` with live raw ciphertext inspection and encrypted backup export, plus CSPRNG passphrase, 256-bit token, ECDSA P-256 keypair, and SHA-256/SHA-512 generators.

## Development

```bash
npm install
npm run dev
npm run lint
npm run build
```
