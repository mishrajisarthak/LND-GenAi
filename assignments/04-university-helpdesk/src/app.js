import express from 'express';
import { universityHelpdesk } from './04-university-helpdesk.js';

export function createApp(services) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  universityHelpdesk(app, services);

  app.use((_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request body exceeds 32 KB.' });
    return res.status(500).json({ error: 'Unexpected server error.' });
  });
  return app;
}
