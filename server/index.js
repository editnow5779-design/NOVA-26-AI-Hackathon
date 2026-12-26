import express from 'express';
import cors from 'cors';
import { CONFIG } from './config.js';
import { initDb } from './db/index.js';
import securityRoutes from './routes/security.js';
import studentRoutes from './routes/students.js';
import gatewayRoutes from './routes/gateway.js';
import pipelineRoutes from './routes/pipeline.js';
import auditRoutes from './routes/audit.js';
import simulatorRoutes from './routes/simulator.js';
import eventsRoutes from './routes/events.js';

async function bootstrap() {
  await initDb({ reset: false });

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

  // Safe error handler (never leak stack traces or encrypted fields)
  app.use((err, req, res, next) => {
    console.error('[EduCRM API Error]', err.message);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  app.listen(CONFIG.PORT, () => {
    console.log(`EduCRM API running on http://localhost:${CONFIG.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start EduCRM server:', err);
  process.exit(1);
});
