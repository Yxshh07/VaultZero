/**
 * VaultZero™ Real Web Crypto Engine (100% Client-Side, Zero-Knowledge)
 * Uses native window.crypto.subtle:
 *  - AES-256-GCM authenticated encryption
 *  - PBKDF2-HMAC-SHA256 (310,000 iterations) key derivation
 *  - CSPRNG 96-bit IVs & 128-bit salts
 *  - SHA-256 integrity hashing & ECDSA P-256 / raw key generation
 */

const PBKDF2_ITERATIONS = 310000;
const BURN_STORAGE_KEY = 'vaultzero_burned_ids_v1';
const LOCKER_STORAGE_KEY = 'vaultzero_locker_v1';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function isWebCryptoSupported() {
  return typeof window !== 'undefined' && Boolean(window.crypto?.subtle);
}

// Safe chunked Uint8Array -> Base64URL (prevents call-stack overflow on large files)
export function bytesToBase64Url(bytes) {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBytes(str) {
  const clean = str.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(data) {
  const buffer = typeof data === 'string' ? textEncoder.encode(data) : data;
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  return bytesToHex(new Uint8Array(hashBuffer));
}

export async function sha512Hex(data) {
  const buffer = typeof data === 'string' ? textEncoder.encode(data) : data;
  const hashBuffer = await window.crypto.subtle.digest('SHA-512', buffer);
  return bytesToHex(new Uint8Array(hashBuffer));
}

export function randomBytes(length) {
  const arr = new Uint8Array(length);
  window.crypto.getRandomValues(arr);
  return arr;
}

export function generateId(length = 12) {
  return bytesToBase64Url(randomBytes(length));
}

async function deriveAesKeyFromPassphrase(passphrase, saltBytes) {
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function importRawAesKey(rawKeyBytes) {
  return window.crypto.subtle.importKey(
    'raw',
    rawKeyBytes,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// Track burned secrets locally
export function isSecretBurned(id) {
  if (!id) return false;
  try {
    const list = JSON.parse(localStorage.getItem(BURN_STORAGE_KEY) || '[]');
    return list.includes(id);
  } catch {
    return false;
  }
}

export function markSecretBurned(id) {
  if (!id) return;
  try {
    const list = JSON.parse(localStorage.getItem(BURN_STORAGE_KEY) || '[]');
    if (!list.includes(id)) {
      const next = [id, ...list].slice(0, 200);
      localStorage.setItem(BURN_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Seal (encrypt) a text secret into a VaultZero envelope + shareable URL.
 */
export async function sealSecret({
  plaintext,
  passphrase = '',
  ttlMinutes = 0,
  burnAfterRead = false,
  label = '',
}) {
  if (!plaintext) throw new Error('Enter a secret message or payload to seal.');

  const iv = randomBytes(12);
  const id = generateId(9);
  const now = Date.now();
  const expiresAt = ttlMinutes > 0 ? now + ttlMinutes * 60 * 1000 : null;

  const innerPayload = JSON.stringify({
    msg: plaintext,
    label: label.trim() || undefined,
    createdAt: now,
  });

  let cryptoKey;
  let kdfMode = 'RAW-256';
  let saltB64 = null;
  let embeddedKeyB64 = null;

  if (passphrase && passphrase.length > 0) {
    const salt = randomBytes(16);
    saltB64 = bytesToBase64Url(salt);
    kdfMode = 'PBKDF2-SHA256';
    cryptoKey = await deriveAesKeyFromPassphrase(passphrase, salt);
  } else {
    const rawKey = randomBytes(32);
    embeddedKeyB64 = bytesToBase64Url(rawKey);
    cryptoKey = await importRawAesKey(rawKey);
  }

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    textEncoder.encode(innerPayload)
  );

  const ctBytes = new Uint8Array(encryptedBuffer);
  const envelope = {
    v: 1,
    kind: 'secret',
    id,
    alg: 'AES-256-GCM',
    kdf: kdfMode,
    ...(saltB64 ? { it: PBKDF2_ITERATIONS, s: saltB64 } : {}),
    iv: bytesToBase64Url(iv),
    ct: bytesToBase64Url(ctBytes),
    burn: Boolean(burnAfterRead),
    exp: expiresAt,
    ts: now,
  };

  const packedEnvelope = bytesToBase64Url(textEncoder.encode(JSON.stringify(envelope)));
  const armored = `-----BEGIN VAULTZERO SEALED PAYLOAD-----\n${packedEnvelope.match(/.{1,64}/g).join('\n')}\n-----END VAULTZERO SEALED PAYLOAD-----`;

  const origin = window.location.origin + window.location.pathname;
  const shareUrl = embeddedKeyB64
    ? `${origin}#seal=${packedEnvelope}&k=${embeddedKeyB64}`
    : `${origin}#seal=${packedEnvelope}`;

  const fingerprint = await sha256Hex(ctBytes);

  return {
    id,
    envelope,
    packedEnvelope,
    armored,
    shareUrl,
    requiresPassphrase: kdfMode === 'PBKDF2-SHA256',
    embeddedKey: embeddedKeyB64,
    ivHex: bytesToHex(iv),
    saltHex: saltB64 ? bytesToHex(base64UrlToBytes(saltB64)) : null,
    fingerprint: fingerprint.slice(0, 16).toUpperCase(),
    ciphertextBytes: ctBytes.length,
    expiresAt,
  };
}

/**
 * Parse either a share URL, URL hash, armored block, or raw base64url envelope.
 */
export function parseSealedInput(rawInput) {
  const input = (rawInput || '').trim();
  if (!input) throw new Error('Paste a VaultZero link or armored payload.');

  let sealParam = '';
  let keyParam = '';

  // Handle full URL or hash fragment
  if (input.includes('#seal=') || input.startsWith('seal=')) {
    const hashPart = input.includes('#') ? input.split('#')[1] : input;
    const params = new URLSearchParams(hashPart);
    sealParam = params.get('seal') || '';
    keyParam = params.get('k') || '';
  } else if (input.includes('BEGIN VAULTZERO SEALED PAYLOAD')) {
    sealParam = input
      .replace(/-----BEGIN VAULTZERO SEALED PAYLOAD-----/g, '')
      .replace(/-----END VAULTZERO SEALED PAYLOAD-----/g, '')
      .replace(/\s+/g, '');
  } else {
    sealParam = input.replace(/\s+/g, '');
  }

  let envelope;
  try {
    const decodedJson = textDecoder.decode(base64UrlToBytes(sealParam));
    envelope = JSON.parse(decodedJson);
  } catch {
    throw new Error('Invalid or malformed VaultZero payload.');
  }

  if (!envelope || envelope.v !== 1 || !envelope.iv || !envelope.ct) {
    throw new Error('Unsupported or corrupted VaultZero envelope.');
  }

  return { envelope, embeddedKey: keyParam || null };
}

/**
 * Unseal (decrypt) a parsed or raw VaultZero payload.
 */
export async function unsealSecret({ rawInput, passphrase = '', embeddedKey = null }) {
  const parsed = typeof rawInput === 'string' ? parseSealedInput(rawInput) : rawInput;
  const { envelope } = parsed;
  const activeKey = embeddedKey || parsed.embeddedKey;

  if (envelope.exp && Date.now() > envelope.exp) {
    throw new Error('This sealed secret has expired and can no longer be decrypted.');
  }

  if (envelope.burn && isSecretBurned(envelope.id)) {
    throw new Error('Burn-after-read triggered: this secret was already unsealed and destroyed on this device.');
  }

  let cryptoKey;
  if (envelope.kdf === 'PBKDF2-SHA256') {
    if (!passphrase) {
      throw new Error('PASSPHRASE_REQUIRED');
    }
    const salt = base64UrlToBytes(envelope.s);
    cryptoKey = await deriveAesKeyFromPassphrase(passphrase, salt);
  } else {
    if (!activeKey) {
      throw new Error('Decryption key missing from link. Paste the complete VaultZero URL including #seal=...&k=...');
    }
    cryptoKey = await importRawAesKey(base64UrlToBytes(activeKey));
  }

  let decryptedBuffer;
  try {
    decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64UrlToBytes(envelope.iv) },
      cryptoKey,
      base64UrlToBytes(envelope.ct)
    );
  } catch {
    throw new Error(
      envelope.kdf === 'PBKDF2-SHA256'
        ? 'Incorrect passphrase or tampered ciphertext.'
        : 'Decryption failed: invalid key or tampered ciphertext.'
    );
  }

  const inner = JSON.parse(textDecoder.decode(decryptedBuffer));

  if (envelope.burn) {
    markSecretBurned(envelope.id);
  }

  return {
    plaintext: inner.msg,
    label: inner.label || null,
    createdAt: inner.createdAt || envelope.ts,
    expiresAt: envelope.exp,
    burned: Boolean(envelope.burn),
    id: envelope.id,
    alg: envelope.alg,
    kdf: envelope.kdf,
  };
}

/**
 * Encrypt an arbitrary File object into a downloadable .vzero JSON container.
 */
export async function encryptFile(file, passphrase) {
  if (!file) throw new Error('Select a file to encrypt.');
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Enter a passphrase (at least 4 characters) to lock this file.');
  }

  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const originalHash = await sha256Hex(fileBytes);
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveAesKeyFromPassphrase(passphrase, salt);

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    fileBytes
  );

  const ctBytes = new Uint8Array(encryptedBuffer);
  const container = {
    magic: 'VAULTZERO_FILE_V1',
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    name: file.name,
    mime: file.type || 'application/octet-stream',
    size: file.size,
    sha256: originalHash,
    salt: bytesToBase64Url(salt),
    iv: bytesToBase64Url(iv),
    ct: bytesToBase64Url(ctBytes),
    createdAt: new Date().toISOString(),
  };

  const jsonBlob = new Blob([JSON.stringify(container, null, 2)], {
    type: 'application/json',
  });

  return {
    blob: jsonBlob,
    downloadName: `${file.name}.vzero`,
    originalSize: file.size,
    encryptedSize: jsonBlob.size,
    originalHash,
    ivHex: bytesToHex(iv),
  };
}

/**
 * Decrypt a .vzero file container back into its original Blob + verify SHA-256.
 */
export async function decryptFile(vzeroFile, passphrase) {
  if (!vzeroFile) throw new Error('Select a .vzero encrypted file.');
  if (!passphrase) throw new Error('Enter the passphrase used to lock this file.');

  let container;
  try {
    const text = await vzeroFile.text();
    container = JSON.parse(text);
  } catch {
    throw new Error('This file is not a valid VaultZero (.vzero) container.');
  }

  if (container.magic !== 'VAULTZERO_FILE_V1' || !container.ct || !container.iv || !container.salt) {
    throw new Error('Unrecognized or corrupted .vzero container format.');
  }

  const key = await deriveAesKeyFromPassphrase(passphrase, base64UrlToBytes(container.salt));

  let decryptedBuffer;
  try {
    decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64UrlToBytes(container.iv) },
      key,
      base64UrlToBytes(container.ct)
    );
  } catch {
    throw new Error('Incorrect passphrase or corrupted encrypted file.');
  }

  const plainBytes = new Uint8Array(decryptedBuffer);
  const verifiedHash = await sha256Hex(plainBytes);
  const hashMatch = verifiedHash === container.sha256;

  if (!hashMatch) {
    throw new Error('Integrity check failed: SHA-256 mismatch after decryption.');
  }

  const blob = new Blob([plainBytes], {
    type: container.mime || 'application/octet-stream',
  });

  return {
    blob,
    fileName: container.name || 'decrypted-file',
    mime: container.mime || 'application/octet-stream',
    size: plainBytes.length,
    sha256: verifiedHash,
    hashMatch,
  };
}

/**
 * Cryptographic Key & Passphrase Generator
 */
const EFF_WORDS = [
  'anchor', 'bastion', 'beacon', 'cipher', 'cobalt', 'cosmos', 'crypt', 'delta',
  'dynamo', 'ember', 'enclave', 'epoch', 'falcon', 'flint', 'forge', 'fortress',
  'fusion', 'garnet', 'granite', 'harbor', 'helium', 'horizon', 'index', 'indigo',
  'iron', 'kernel', 'keyhole', 'krypton', 'lantern', 'lattice', 'ledger', 'lumen',
  'magnet', 'matrix', 'meridian', 'mirage', 'monolith', 'nebula', 'nexus', 'nickel',
  'nimbus', 'obsidian', 'omega', 'onyx', 'orbit', 'oxide', 'paragon', 'pendulum',
  'phantom', 'photon', 'pillar', 'pioneer', 'plasma', 'prism', 'pulse', 'quantum',
  'quartz', 'quorum', 'radar', 'reactor', 'relay', 'relic', 'ridge', 'ripple',
  'saffron', 'sector', 'sentinel', 'shadow', 'shield', 'signal', 'silicon', 'solstice',
  'sonar', 'spark', 'spectra', 'spire', 'static', 'stratum', 'summit', 'surge',
  'sync', 'tactic', 'tandem', 'tangent', 'tensor', 'tether', 'thermal', 'timber',
  'titan', 'token', 'torch', 'torque', 'tracer', 'transit', 'trident', 'tunnel',
  'tungsten', 'umbra', 'vanguard', 'vault', 'vector', 'velvet', 'vertex', 'vortex',
  'warden', 'watch', 'wave', 'xenon', 'zenith', 'zero', 'zircon', 'zodiac'
];

export function generatePassphrase(wordCount = 6, separator = '-') {
  const words = [];
  const buf = new Uint32Array(wordCount);
  window.crypto.getRandomValues(buf);
  for (let i = 0; i < wordCount; i++) {
    words.push(EFF_WORDS[buf[i] % EFF_WORDS.length]);
  }
  // Exact entropy: log2(EFF_WORDS.length) * wordCount
  const entropyBits = Math.round(Math.log2(EFF_WORDS.length) * wordCount);
  return {
    value: words.join(separator),
    entropyBits,
  };
}

export function generateToken(byteLength = 32, format = 'base64url') {
  const bytes = randomBytes(byteLength);
  let value = '';
  if (format === 'hex') {
    value = bytesToHex(bytes);
  } else if (format === 'base64') {
    const bin = String.fromCharCode.apply(null, bytes);
    value = btoa(bin);
  } else if (format === 'env') {
    value = `vz_live_${bytesToBase64Url(bytes)}`;
  } else {
    value = bytesToBase64Url(bytes);
  }
  return {
    value,
    entropyBits: byteLength * 8,
  };
}

export async function generateAsymmetricKeypair() {
  const keyPair = await window.crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const spki = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
  const pkcs8 = await window.crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  const publicJwk = await window.crypto.subtle.exportKey('jwk', keyPair.publicKey);

  const toPem = (buf, label) => {
    const bin = String.fromCharCode.apply(null, new Uint8Array(buf));
    const b64 = btoa(bin).match(/.{1,64}/g).join('\n');
    return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
  };

  const publicPem = toPem(spki, 'PUBLIC KEY');
  const privatePem = toPem(pkcs8, 'PRIVATE KEY');
  const fingerprint = (await sha256Hex(new Uint8Array(spki))).slice(0, 24).toUpperCase();

  return {
    algorithm: 'ECDSA P-256 (SHA-256)',
    publicPem,
    privatePem,
    publicJwk: JSON.stringify(publicJwk, null, 2),
    fingerprint,
  };
}

/**
 * Local Zero-Knowledge Vault Locker (AES-256-GCM encrypted in localStorage)
 */
export function hasLocalLocker() {
  return Boolean(localStorage.getItem(LOCKER_STORAGE_KEY));
}

export function getRawLockerBlob() {
  return localStorage.getItem(LOCKER_STORAGE_KEY);
}

export async function saveLocalLocker(masterPassphrase, items) {
  if (!masterPassphrase || masterPassphrase.length < 4) {
    throw new Error('Master passphrase must be at least 4 characters.');
  }
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveAesKeyFromPassphrase(masterPassphrase, salt);

  const payload = JSON.stringify({
    v: 1,
    updatedAt: new Date().toISOString(),
    items,
  });

  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    textEncoder.encode(payload)
  );

  const record = {
    v: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64Url(salt),
    iv: bytesToBase64Url(iv),
    ct: bytesToBase64Url(new Uint8Array(encrypted)),
    updatedAt: new Date().toISOString(),
  };

  const serialized = JSON.stringify(record);
  localStorage.setItem(LOCKER_STORAGE_KEY, serialized);
  return serialized;
}

export async function unlockLocalLocker(masterPassphrase) {
  const raw = localStorage.getItem(LOCKER_STORAGE_KEY);
  if (!raw) throw new Error('No encrypted locker found on this browser.');

  const record = JSON.parse(raw);
  const key = await deriveAesKeyFromPassphrase(masterPassphrase, base64UrlToBytes(record.salt));

  let decrypted;
  try {
    decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64UrlToBytes(record.iv) },
      key,
      base64UrlToBytes(record.ct)
    );
  } catch {
    throw new Error('Invalid master passphrase. Decryption denied.');
  }

  const data = JSON.parse(textDecoder.decode(decrypted));
  return {
    items: Array.isArray(data.items) ? data.items : [],
    updatedAt: data.updatedAt,
    rawRecord: record,
  };
}

export function clearLocalLocker() {
  localStorage.removeItem(LOCKER_STORAGE_KEY);
}
