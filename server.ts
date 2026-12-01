import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ApiErrorBody,
  CreateApiEngineOptions,
  ServerThreadItem,
  createApiEngine,
} from './src/core/apiEngine';

export type { ApiErrorBody, ServerThreadItem };
export type CreateApiAppOptions = CreateApiEngineOptions;

export function createApiApp(options: CreateApiAppOptions = {}) {
  const app = express();
  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    ...options,
  });

  app.use('/api', express.raw({ type: '*/*', limit: '100kb' }));

  app.use('/api', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const protocol = req.protocol || 'http';
      const host = req.get('host') || '127.0.0.1';
      const url = `${protocol}://${host}${req.originalUrl}`;
      const method = req.method.toUpperCase();
      const headers = new Headers();

      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === 'string') {
          headers.set(key, value);
        } else if (Array.isArray(value)) {
          headers.set(key, value.join(', '));
        }
      }

      const hasBody = method !== 'GET' && method !== 'HEAD';
      const rawBody =
        hasBody && Buffer.isBuffer(req.body) && req.body.length > 0
          ? new Uint8Array(req.body)
          : undefined;

      const webRequest = new globalThis.Request(url, {
        method,
        headers,
        body: rawBody,
      });

      const webResponse = await engine.handleRequest(webRequest);
      res.status(webResponse.status);
      webResponse.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const payload = Buffer.from(await webResponse.arrayBuffer());
      res.send(payload);
    } catch (err) {
      next(err);
    }
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({
        error: 'Request payload exceeds 100kb limit',
        code: 'PAYLOAD_TOO_LARGE',
      } satisfies ApiErrorBody);
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: 'Invalid JSON payload',
        code: 'INVALID_JSON',
      } satisfies ApiErrorBody);
      return;
    }
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    } satisfies ApiErrorBody);
  });

  return app;
}

export async function startServer(port = Number(process.env.PORT) || 3000) {
  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app.listen(port, '0.0.0.0', () => {
    console.log(`Messenger Clone server listening on http://0.0.0.0:${port}`);
  });
}

const isMainModule =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
