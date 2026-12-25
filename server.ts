import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { processAiCareRequest } from './server/aiCareHandler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '128kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
  });
});

app.post('/api/ai-care', async (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const result = await processAiCareRequest(req.body, clientIp);
  res.status(result.status).json(result.payload);
});

const distDir = path.resolve(__dirname, 'dist');
app.use(express.static(distDir));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, '0.0.0.0', () => {
  console.log(`LINK MY WORLD server listening on http://0.0.0.0:${port}`);
});
