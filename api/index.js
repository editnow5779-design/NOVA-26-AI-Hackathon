import { createApp, ensureReady } from '../server/app.js';

const app = createApp();

export default async function handler(req, res) {
  try {
    await ensureReady();
    return app(req, res);
  } catch (err) {
    console.error('[EduCRM Vercel Handler Error]', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Serverless initialization failed.' });
    }
  }
}
