import { createApp } from './app.js';
import { createLiveServices } from './services.js';

try {
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535.');
  createApp(createLiveServices()).listen(port, '127.0.0.1', () => {
    console.log(`Week 1 APIs listening at http://127.0.0.1:${port}`);
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
