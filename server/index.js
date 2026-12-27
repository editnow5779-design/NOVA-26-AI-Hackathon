import fs from 'node:fs';
import path from 'node:path';
import { CONFIG, ROOT_DIR } from './config.js';
import { createApp, ensureReady } from './app.js';

async function bootstrap() {
  await ensureReady();
  const app = createApp();
  const distDir = path.join(ROOT_DIR, 'dist');

  app.listen(CONFIG.PORT, '0.0.0.0', () => {
    console.log(
      `EduCRM running on http://localhost:${CONFIG.PORT}${fs.existsSync(distDir) ? ' (serving SPA + API)' : ' (API only)'}`
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start EduCRM server:', err);
  process.exit(1);
});
