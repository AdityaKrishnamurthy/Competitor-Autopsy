import 'dotenv/config';
import { createApp } from './app.js';
import { CaseArchive } from '../src/core/CaseArchive.js';
import path from 'path';
import http from 'http';
import express from 'express';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Running from source (npm run dev via tsx) vs. compiled output (npm start)
const isDev = __filename.endsWith('.ts');

const app = createApp({ archive: new CaseArchive() });
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

if (isDev) {
  // Serve the live UI source through Vite (with hot reload) on the same port as the API
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    root: path.resolve(__dirname, '..'),
    server: { middlewareMode: true, hmr: { server } },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  // Compiled server lives in dist/server, with the built UI in dist/
  const distUiPath = path.resolve(__dirname, '..');
  app.use(express.static(distUiPath));

  // Fallback to index.html for client-side routing
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || !fs.existsSync(path.join(distUiPath, 'index.html'))) {
      return next();
    }
    res.sendFile(path.join(distUiPath, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`Competitor Autopsy running on http://localhost:${PORT}${isDev ? ' (dev, hot reload)' : ''}`);
});
