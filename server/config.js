import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const IS_VERCEL = Boolean(process.env.VERCEL);

if (!IS_VERCEL) {
  dotenv.config({ path: ENV_PATH });
}

function ensureKeys() {
  let piiKey = process.env.PII_ENCRYPTION_KEY;
  let blindKey = process.env.BLIND_INDEX_KEY;

  if (IS_VERCEL) {
    // Never write to disk on Vercel serverless; use deterministic preview fallback only if unset.
    if (!piiKey) {
      piiKey = crypto.createHash('sha256').update('educrm-vercel-preview-pii-key-v1').digest('hex');
    }
    if (!blindKey) {
      blindKey = crypto.createHash('sha256').update('educrm-vercel-preview-blind-key-v1').digest('hex');
    }
    return { piiKey, blindKey };
  }

  if (!piiKey || !blindKey) {
    // Auto-generate strong local dev keys into gitignored .env so keys persist across restarts.
    piiKey = piiKey || crypto.randomBytes(32).toString('hex');
    blindKey = blindKey || crypto.randomBytes(32).toString('hex');

    const lines = [
      '# Auto-generated local EduCRM keys (gitignored — do not commit)',
      `PORT=${process.env.PORT || 4000}`,
      `PII_ENCRYPTION_KEY=${piiKey}`,
      `BLIND_INDEX_KEY=${blindKey}`,
      `DB_PATH=${process.env.DB_PATH || './server/db/data/educrm.sqlite'}`,
      '',
    ];
    try {
      if (!fs.existsSync(ENV_PATH)) {
        fs.writeFileSync(ENV_PATH, lines.join('\n'), { encoding: 'utf8', mode: 0o600 });
      } else {
        let existing = fs.readFileSync(ENV_PATH, 'utf8');
        if (!/^PII_ENCRYPTION_KEY=/m.test(existing)) {
          existing += `\nPII_ENCRYPTION_KEY=${piiKey}\n`;
        }
        if (!/^BLIND_INDEX_KEY=/m.test(existing)) {
          existing += `\nBLIND_INDEX_KEY=${blindKey}\n`;
        }
        fs.writeFileSync(ENV_PATH, existing, { encoding: 'utf8', mode: 0o600 });
      }
    } catch {
      // Fallback: continue with generated in-memory keys if filesystem is read-only
    }
    process.env.PII_ENCRYPTION_KEY = piiKey;
    process.env.BLIND_INDEX_KEY = blindKey;
  }

  return { piiKey, blindKey };
}

const { piiKey, blindKey } = ensureKeys();

export const CONFIG = {
  IS_VERCEL,
  PORT: Number(process.env.PORT || 4000),
  PII_ENCRYPTION_KEY: piiKey,
  BLIND_INDEX_KEY: blindKey,
  DB_PATH: IS_VERCEL
    ? (process.platform === 'win32' ? path.join(os.tmpdir(), 'educrm.sqlite') : '/tmp/educrm.sqlite')
    : path.resolve(ROOT_DIR, process.env.DB_PATH || './server/db/data/educrm.sqlite'),
  SCHEMA_PATH: path.join(__dirname, 'db', 'schema.sql'),
};
