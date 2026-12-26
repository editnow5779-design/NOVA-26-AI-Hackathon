import crypto from 'node:crypto';
import { CONFIG } from '../config.js';

const AES_KEY = crypto.createHash('sha256').update(CONFIG.PII_ENCRYPTION_KEY).digest();
const BLIND_KEY = crypto.createHash('sha256').update(CONFIG.BLIND_INDEX_KEY).digest();

/**
 * Encrypt plaintext string using AES-256-GCM.
 * Format: ivHex:authTagHex:cipherHex
 */
export function encryptPii(plaintext) {
  if (plaintext === null || plaintext === undefined) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', AES_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt AES-256-GCM payload into a Buffer (caller MUST zero buffer after use).
 */
export function decryptPiiToBuffer(payload) {
  if (!payload || typeof payload !== 'string') return Buffer.alloc(0);
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted PII payload format');
  }
  const [ivHex, tagHex, ctHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(tagHex, 'hex');
  const ciphertext = Buffer.from(ctHex, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', AES_KEY, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Normalize Indian phone numbers to +91XXXXXXXXXX format for blind indexing.
 */
export function normalizePhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  return `+${digits}`;
}

export function normalizeEmail(rawEmail) {
  return String(rawEmail || '').trim().toLowerCase();
}

/**
 * Deterministic HMAC-SHA256 blind index for deduplication without decrypting DB.
 */
export function blindHashPhone(rawPhone) {
  const normalized = normalizePhone(rawPhone);
  return crypto.createHmac('sha256', BLIND_KEY).update(`phone:${normalized}`).digest('hex');
}

export function blindHashEmail(rawEmail) {
  const normalized = normalizeEmail(rawEmail);
  return crypto.createHmac('sha256', BLIND_KEY).update(`email:${normalized}`).digest('hex');
}

/**
 * Mask phone as `+91 ••••••4321`
 */
export function maskPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  const last4 = digits.slice(-4).padStart(4, 'X');
  return `+91 ••••••${last4}`;
}

/**
 * Mask email as `a•••@gmail.com`
 */
export function maskEmail(rawEmail) {
  const normalized = normalizeEmail(rawEmail);
  const [local, domain] = normalized.split('@');
  if (!local || !domain) return '•••@•••';
  const firstChar = local[0];
  return `${firstChar}•••@${domain}`;
}

/**
 * Generate opaque contact token (`tok_stu_...`)
 */
export function generateContactToken() {
  return `tok_stu_${crypto.randomBytes(8).toString('hex')}`;
}

/**
 * Safely wipe sensitive buffers in memory.
 */
export function wipeBuffer(buf) {
  if (Buffer.isBuffer(buf)) {
    buf.fill(0);
  }
}

/**
 * Strip any accidental raw 10-digit Indian phone numbers or email addresses from freeform text before saving/returning.
 */
export function scrubRawPiiFromText(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/(\+?91[\s-]?)?[6-9]\d{9}\b/g, '[MASKED_PHONE]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[MASKED_EMAIL]');
}

export function sha256Hex(input) {
  return crypto.createHash('sha256').update(String(input), 'utf8').digest('hex');
}
