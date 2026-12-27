import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import initSqlJs from 'sql.js';
import { CONFIG } from '../config.js';

const require = createRequire(import.meta.url);

let SQL = null;
let dbInstance = null;
let writeChain = Promise.resolve();

function sanitizeParams(params = []) {
  return params.map((v) => (v === undefined ? null : v));
}

function loadWasmBinary() {
  const candidates = [];
  try {
    candidates.push(require.resolve('sql.js/dist/sql-wasm.wasm'));
  } catch {}
  candidates.push(path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'));

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return fs.readFileSync(candidate);
    }
  }
  return null;
}

export async function initDb({ reset = false, reload = false } = {}) {
  if (!SQL) {
    const wasmBinary = loadWasmBinary();
    SQL = wasmBinary ? await initSqlJs({ wasmBinary }) : await initSqlJs();
  }

  const dbDir = path.dirname(CONFIG.DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  if (reset && fs.existsSync(CONFIG.DB_PATH)) {
    fs.unlinkSync(CONFIG.DB_PATH);
    dbInstance = null;
  }

  if (reload && dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }

  if (dbInstance && !reset) {
    return dbInstance;
  }

  if (fs.existsSync(CONFIG.DB_PATH) && !reset) {
    const fileBuffer = fs.readFileSync(CONFIG.DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  const schemaSql = fs.readFileSync(CONFIG.SCHEMA_PATH, 'utf8');
  dbInstance.run('PRAGMA foreign_keys = ON;');
  dbInstance.run(schemaSql);
  saveDb();

  return dbInstance;
}

export function getDb() {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return dbInstance;
}

export function saveDb() {
  const db = getDb();
  const data = db.export();
  const buffer = Buffer.from(data);
  const dbDir = path.dirname(CONFIG.DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const tmpPath = `${CONFIG.DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, buffer);
  try {
    fs.renameSync(tmpPath, CONFIG.DB_PATH);
  } catch {
    // Fallback for transient Windows file lock
    fs.writeFileSync(CONFIG.DB_PATH, buffer);
    if (fs.existsSync(tmpPath)) {
      try { fs.unlinkSync(tmpPath); } catch {}
    }
  }
}

export function queryAll(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  try {
    stmt.bind(sanitizeParams(params));
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function run(sql, params = [], { persist = true } = {}) {
  const db = getDb();
  db.run(sql, sanitizeParams(params));
  if (persist) {
    saveDb();
  }
}

export function withWriteLock(task) {
  const next = writeChain.then(() => task());
  writeChain = next.catch(() => {});
  return next;
}
