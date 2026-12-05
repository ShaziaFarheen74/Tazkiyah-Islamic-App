/**
 * Small, audited primitives only (@noble/@scure — pure JS, no native code).
 *  - AES-256-GCM for data at rest and for the end-to-end encrypted backup
 *  - HKDF-SHA256 to turn a 128-bit recovery phrase into a backup key
 */
import { gcm } from '@noble/ciphers/aes.js';
import { bytesToUtf8, utf8ToBytes } from '@noble/ciphers/utils.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { entropyToMnemonic, mnemonicToEntropy, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { getRandomBytes } from 'expo-crypto';

export const randomBytes = (n: number): Uint8Array => getRandomBytes(n);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
    const n = (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (b === undefined ? '=' : B64[(n >> 6) & 63]) + (c === undefined ? '=' : B64[n & 63]);
  }
  return out;
}
export function fromBase64(s: string): Uint8Array {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n = (B64.indexOf(clean[i]) << 18) | (B64.indexOf(clean[i + 1]) << 12) | ((B64.indexOf(clean[i + 2]) & 63) << 6) | (B64.indexOf(clean[i + 3]) & 63);
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

/** Encrypts UTF-8 text. Output: "v1.<nonce b64>.<ciphertext+tag b64>" */
export function encryptString(key: Uint8Array, plaintext: string, aad = 'muhasaba'): string {
  const nonce = randomBytes(12);
  const ct = gcm(key, nonce, utf8ToBytes(aad)).encrypt(utf8ToBytes(plaintext));
  return `v1.${toBase64(nonce)}.${toBase64(ct)}`;
}

export function decryptString(key: Uint8Array, payload: string, aad = 'muhasaba'): string {
  const [v, n, c] = payload.split('.');
  if (v !== 'v1' || !n || !c) throw new Error('Unknown ciphertext format');
  return bytesToUtf8(gcm(key, fromBase64(n), utf8ToBytes(aad)).decrypt(fromBase64(c)));
}

/* ---------- Recovery phrase (12 words, 128-bit entropy) ---------- */

export function newRecoveryPhrase(): string {
  return entropyToMnemonic(randomBytes(16), wordlist);
}

export function isValidRecoveryPhrase(phrase: string): boolean {
  return validateMnemonic(normalisePhrase(phrase), wordlist);
}

export function normalisePhrase(phrase: string): string {
  return phrase.trim().toLowerCase().split(/\s+/).join(' ');
}

/** The phrase already carries 128 bits of entropy, so HKDF (not a slow KDF) is appropriate. */
export function backupKeyFromPhrase(phrase: string): Uint8Array {
  const entropy = mnemonicToEntropy(normalisePhrase(phrase), wordlist);
  return hkdf(sha256, entropy, utf8ToBytes('muhasaba-backup-salt-v1'), utf8ToBytes('muhasaba backup key'), 32);
}

/** Public, non-secret fingerprint used to check a phrase matches the stored backup. */
export function keyFingerprint(key: Uint8Array): string {
  return toBase64(sha256(key)).slice(0, 16);
}
