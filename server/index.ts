import { createApp } from './app.js';
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = createApp();
const PORT = process.env.PORT || 3001;

// Serve static frontend in production if built
const distUiPath = path.resolve(__dirname, '../dist');
app.use(express.static(distUiPath));

// Fallback to index.html for client-side routing
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(distUiPath, 'index.html'), (err) => {
    if (err) {
      // If UI is not built, just respond with API info
      res.status(200).send('Competitor Autopsy API Server running. Open Vite frontend on port 5173 for UI.');
    }
  });
});

app.listen(PORT, () => {
  console.log(`Competitor Autopsy server listening on http://localhost:${PORT}`);
});
