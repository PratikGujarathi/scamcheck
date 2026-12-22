import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  extractClientIp,
  MAX_REQUEST_BODY_BYTES,
  processAnalyzeRequest,
} from './server/analyzeHandler.ts';

// Load .env.local first, then fall back to .env without overriding runtime-injected env vars.
dotenv.config({ path: '.env.local', override: false });
dotenv.config({ override: false });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const analyzeJsonParser = express.json({ limit: MAX_REQUEST_BODY_BYTES });
  const defaultJsonParser = express.json({ limit: '32kb' });

  const jsonErrorHandler = (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.too.large') {
      res.status(413).json({ error: 'Upload payload is too large (maximum 3 MB screenshot).' });
      return;
    }
    next(err);
  };

  app.post('/api/analyze', analyzeJsonParser, jsonErrorHandler, async (req: Request, res: Response) => {
    const clientIp = extractClientIp(req.headers, req.socket?.remoteAddress);
    const result = await processAnalyzeRequest(req.body, clientIp);
    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    res.status(result.status).json(result.body);
  });

  app.use('/api', defaultJsonParser, jsonErrorHandler);

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamCheck server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start ScamCheck server:', error);
  process.exit(1);
});
