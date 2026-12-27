import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { CONFIG, ROOT_DIR } from './config.js';
import { initDb, queryOne } from './db/index.js';
import { seedDatabase } from './seedData.js';
import securityRoutes from './routes/security.js';
import studentRoutes from './routes/students.js';
import gatewayRoutes from './routes/gateway.js';
import pipelineRoutes from './routes/pipeline.js';
import auditRoutes from './routes/audit.js';
import simulatorRoutes from './routes/simulator.js';
import eventsRoutes from './routes/events.js';
import authRoutes from './routes/auth.js';

let readyPromise = null;

/**
 * Initializes SQLite (with WASM binary loaded safely for Vercel) and automatically
 * seeds realistic synthetic data once per container/process if the database is empty.
 */
export function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await initDb({ reset: false });
      const row = queryOne('SELECT COUNT(*) AS c FROM users');
      if (!row || Number(row.c) === 0) {
        console.log('[EduCRM] Empty database detected — running automatic seed...');
        await seedDatabase({ reset: false });
      }
    })().catch((err) => {
      // Allow retry if cold-start initialization fails transiently
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Liveness check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'EduCRM Zero-Data-Leakage API',
      runtime: CONFIG.IS_VERCEL ? 'vercel-serverless' : 'node-server',
      timestamp: new Date().toISOString(),
    });
  });

  // Staff authentication (Office IP + Device pre-check + signed HMAC session)
  app.use('/api/auth', authRoutes);

  // Public non-PII security context + protected device/IP management
  app.use('/api/security', securityRoutes);

  // External student-facing ingress (Live Student Simulator)
  app.use('/api/simulator', simulatorRoutes);

  // Protected internal office/device-gated APIs
  app.use('/api/students', studentRoutes);
  app.use('/api/gateway', gatewayRoutes);
  app.use('/api', pipelineRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/events', eventsRoutes);

  // Serve built React frontend in single-server mode (local prod / Render / Railway)
  if (!CONFIG.IS_VERCEL) {
    const distDir = path.join(ROOT_DIR, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/^\/(?!api(\/|$)).*/, (req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  // Safe error handler (never leak stack traces or encrypted fields)
  app.use((err, req, res, next) => {
    console.error('[EduCRM API Error]', err.message);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  return app;
}
