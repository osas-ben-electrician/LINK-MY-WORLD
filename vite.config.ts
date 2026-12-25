import { defineConfig, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { processAiCareRequest } from './server/aiCareHandler';

function readJsonBody(req: IncomingMessage, maxBytes = 128 * 1024): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function writeJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function linkMyWorldApiPlugin(): Plugin {
  return {
    name: 'lmw-server-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (urlPath === '/api/health' && req.method === 'GET') {
          writeJson(res, 200, {
            ok: true,
            aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
          });
          return;
        }
        if (urlPath === '/api/ai-care' && req.method === 'POST') {
          try {
            const body = await readJsonBody(req);
            const forwarded = req.headers['x-forwarded-for'];
            const clientIp = Array.isArray(forwarded)
              ? forwarded[0]
              : typeof forwarded === 'string'
              ? forwarded.split(',')[0].trim()
              : req.socket.remoteAddress || 'local';
            const result = await processAiCareRequest(body, clientIp);
            writeJson(res, result.status, result.payload);
          } catch (err) {
            writeJson(res, 400, {
              error: err instanceof Error ? err.message : 'Invalid request',
            });
          }
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [tailwindcss(), linkMyWorldApiPlugin()],
});
