import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import express from 'express';
import cors from 'cors';
import { CONFIG, ROOT_DIR } from './config.js';
import { initDb, queryOne } from './db/index.js';
import securityRoutes from './routes/security.js';
import studentRoutes from './routes/students.js';
import gatewayRoutes from './routes/gateway.js';
import pipelineRoutes from './routes/pipeline.js';
import auditRoutes from './routes/audit.js';
import simulatorRoutes from './routes/simulator.js';
import eventsRoutes from './routes/events.js';

async function ensureSeededIfEmpty() {
  await initDb({ reset: false });
  const row = queryOne('SELECT COUNT(*) AS c FROM users');
  if (!row || Number(row.c) === 0) {
    console.log('[EduCRM] Empty database detected — running initial synthetic seed...');
    execFileSync(process.execPath, [path.join(ROOT_DIR, 'server', 'seed.js')], {
      stdio: 'inherit',
      env: process.env,
    });
    // Reload the newly seeded SQLite file into sql.js memory
    await initDb({ reload: true });
  }
}

async function bootstrap() {
  await ensureSeededIfEmpty();

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Liveness check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'EduCRM Zero-Data-Leakage API',
      timestamp: new Date().toISOString(),
    });
  });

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

  // Serve built React frontend in production / single-server mode (Render, Railway, etc.)
  const distDir = path.join(ROOT_DIR, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^\/(?!api(\/|$)).*/, (req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Safe error handler (never leak stack traces or encrypted fields)
  app.use((err, req, res, next) => {
    console.error('[EduCRM API Error]', err.message);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  app.listen(CONFIG.PORT, '0.0.0.0', () => {
    console.log(`EduCRM running on http://localhost:${CONFIG.PORT}${fs.existsSync(distDir) ? ' (serving SPA + API)' : ' (API only)'}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start EduCRM server:', err);
  process.exit(1);
});
