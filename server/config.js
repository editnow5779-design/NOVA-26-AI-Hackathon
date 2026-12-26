import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');

dotenv.config({ path: ENV_PATH });

function ensureLocalKeys() {
  let piiKey = process.env.PII_ENCRYPTION_KEY;
  let blindKey = process.env.BLIND_INDEX_KEY;

  if (!piiKey || !blindKey) {
    // Auto-generate strong local dev keys into gitignored .env so keys persist across restarts and seed/server share them.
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

const { piiKey, blindKey } = ensureLocalKeys();

export const CONFIG = {
  PORT: Number(process.env.PORT || 4000),
  PII_ENCRYPTION_KEY: piiKey,
  BLIND_INDEX_KEY: blindKey,
  DB_PATH: path.resolve(ROOT_DIR, process.env.DB_PATH || './server/db/data/educrm.sqlite'),
  SCHEMA_PATH: path.join(__dirname, 'db', 'schema.sql'),
};
