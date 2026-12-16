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
  resolveCorsHeaders,
} from './src/core/apiEngine';
import {
  NodeDbAdapterOptions,
  resolveNodePersistence,
} from './src/core/db/nodeDbAdapter';

export type { ApiErrorBody, ServerThreadItem };
export type CreateApiAppOptions = CreateApiEngineOptions &
  NodeDbAdapterOptions & {
    adminFrameAncestors?: string;
  };

function parseFrameAncestorOrigins(raw: string | undefined): string[] {
  if (!raw) return [];
  const origins: string[] = [];
  for (const part of raw.split(/[\s,]+/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        if (!origins.includes(parsed.origin)) {
          origins.push(parsed.origin);
        }
      }
    } catch {
      // Ignore invalid origin entries safely
    }
  }
  return origins;
}

export function createApiApp(options: CreateApiAppOptions = {}) {
  const app = express();
  const env = options.env ?? process.env;

  const parseTrustProxy = (
    raw: string | undefined
  ): boolean | number | string => {
    const normalized = raw?.trim();
    if (!normalized) return false;
    const lower = normalized.toLowerCase();
    if (lower === 'false' || lower === '0' || lower === 'no') return false;
    if (lower === 'true' || lower === 'yes') return true;
    const hops = Number(normalized);
    if (Number.isInteger(hops) && hops > 0) return hops;
    return normalized;
  };
  app.set('trust proxy', parseTrustProxy(env.TRUST_PROXY));
  app.disable('x-powered-by');

  const resolvedDb = options.persistence
    ? null
    : resolveNodePersistence({
        dbDriver: options.dbDriver,
        sqlitePath: options.sqlitePath,
        databaseUrl: options.databaseUrl,
        pgSsl: options.pgSsl,
        env,
      });

  if (resolvedDb?.persistence) {
    app.locals.disposePersistence = resolvedDb.dispose;
  }

  const parseOptionalBool = (raw: string | undefined): boolean | undefined => {
    const normalized = raw?.trim().toLowerCase();
    if (!normalized) return undefined;
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
      return true;
    }
    if (normalized === 'false' || normalized === '0' || normalized === 'no') {
      return false;
    }
    return undefined;
  };
  const rawRateLimit = Number(env.RATE_LIMIT_MAX_MUTATING_PER_MIN ?? '');
  const engine = createApiEngine({
    fetchRandomUsers: options.fetchRandomUsers,
    randomUserTimeoutMs: options.randomUserTimeoutMs,
    initialAppConfig: options.initialAppConfig,
    runtimeLabel: options.runtimeLabel ?? 'express-node',
    storageLabel: options.storageLabel ?? resolvedDb?.storageLabel,
    persistence: options.persistence ?? resolvedDb?.persistence,
    apiAuthToken: options.apiAuthToken ?? env.API_AUTH_TOKEN?.trim(),
    requireAuthForReads:
      options.requireAuthForReads ??
      parseOptionalBool(env.REQUIRE_AUTH_FOR_READS),
    requireAdminAuth:
      options.requireAdminAuth ??
      parseOptionalBool(env.REQUIRE_ADMIN_AUTH) ??
      (env.NODE_ENV === 'production' &&
        parseOptionalBool(env.ALLOW_UNAUTHENTICATED_ADMIN) !== true),
    forceSyncOnRead:
      options.forceSyncOnRead ??
      parseOptionalBool(env.FORCE_SYNC_ON_READ) ??
      (resolvedDb &&
      (resolvedDb.driver === 'postgresql' || resolvedDb.driver === 'neon')
        ? true
        : undefined),
    corsOrigin: options.corsOrigin ?? env.CORS_ALLOWED_ORIGIN?.trim(),
    rateLimitMaxMutatingPerMinute:
      options.rateLimitMaxMutatingPerMinute ??
      (Number.isFinite(rawRateLimit) && rawRateLimit > 0
        ? Math.trunc(rawRateLimit)
        : undefined),
    trustProxyHeaders: options.trustProxyHeaders ?? false,
  });

  const resolvedAuthToken =
    (options.apiAuthToken ?? env.API_AUTH_TOKEN?.trim()) || '';
  const resolvedCorsOrigin =
    (options.corsOrigin ?? env.CORS_ALLOWED_ORIGIN?.trim()) ||
    (resolvedAuthToken ? '' : '*');
  const frameAncestorOrigins = parseFrameAncestorOrigins(
    options.adminFrameAncestors ?? env.ADMIN_FRAME_ANCESTORS
  );

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (frameAncestorOrigins.length > 0) {
      res.setHeader(
        'Content-Security-Policy',
        `frame-ancestors 'self' ${frameAncestorOrigins.join(' ')}`
      );
    }
    if (frameAncestorOrigins.length === 0) {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()'
    );
    next();
  });

  app.use('/api', express.raw({ type: () => true, limit: '100kb' }));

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
      headers.delete('x-messenger-client-ip');
      const authoritativeIp = req.ip || req.socket?.remoteAddress || 'local';
      headers.set('x-messenger-client-ip', authoritativeIp);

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

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    const requestOrigin =
      typeof req.headers.origin === 'string' ? req.headers.origin : null;
    const errorCorsHeaders = resolveCorsHeaders(
      resolvedCorsOrigin,
      requestOrigin
    );
    for (const [key, value] of Object.entries(errorCorsHeaders)) {
      res.setHeader(key, value);
    }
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
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    } satisfies ApiErrorBody);
  });

  return app;
}

export interface MountProductionStaticOptions {
  rootDir?: string;
  env?: Record<string, string | undefined>;
}

function parseServerBoolFlag(raw: string | undefined): boolean | undefined {
  const normalized = raw?.trim().toLowerCase();
  if (!normalized) return undefined;
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no') {
    return false;
  }
  return undefined;
}

export function mountProductionStaticAssets(
  app: ReturnType<typeof express>,
  options: MountProductionStaticOptions = {}
): void {
  const rootDir =
    options.rootDir ?? path.dirname(fileURLToPath(import.meta.url));
  const env = options.env ?? process.env;
  const enableAdminStatic = parseServerBoolFlag(env.ENABLE_ADMIN_STATIC) === true;
  const adminDistDir = path.resolve(rootDir, 'admin', 'dist');

  if (enableAdminStatic && fs.existsSync(adminDistDir)) {
    app.use('/admin', (req, res, next) => {
      const requestPath = req.originalUrl.split('?')[0];
      if (requestPath === '/admin') {
        const queryIdx = req.originalUrl.indexOf('?');
        const suffix = queryIdx >= 0 ? req.originalUrl.slice(queryIdx) : '';
        res.redirect(302, `/admin/${suffix}`);
        return;
      }
      next();
    });
    app.use(
      '/admin/assets',
      express.static(path.join(adminDistDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use('/admin/assets', (_req, res) => {
      res.status(404).type('text/plain').send('Asset not found');
    });
    app.use(
      '/admin',
      express.static(adminDistDir, { index: false, maxAge: '1h' })
    );
    app.get(['/admin/*', '/admin/'], (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(adminDistDir, 'index.html'));
    });
  } else {
    app.use('/admin', (_req, res) => {
      res.status(404).type('text/plain').send('Admin UI is disabled');
    });
  }

  const distDir = path.resolve(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use('/assets', (_req, res) => {
      res.status(404).type('text/plain').send('Asset not found');
    });
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
}

export async function startServer(port = Number(process.env.PORT) || 3000) {
  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';
  let viteServer: { close: () => Promise<void> } | null = null;

  if (!isProd) {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const manageDir = path.resolve(__dirname, 'manage');
    if (fs.existsSync(manageDir)) {
      app.use(
        '/manage',
        (_req, res, next) => {
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          next();
        },
        express.static(manageDir, { index: 'index.html' })
      );
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    mountProductionStaticAssets(app);
  }

  const httpServer = app.listen(port, '0.0.0.0', () => {
    console.log(`Messenger Clone server listening on http://0.0.0.0:${port}`);
  });

  let isDisposed = false;
  const disposeOnce = async () => {
    if (isDisposed) return;
    isDisposed = true;
    const dispose = app.locals.disposePersistence as
      | (() => Promise<void>)
      | undefined;
    await dispose?.();
  };

  httpServer.on('close', () => {
    void disposeOnce();
  });

  let isShuttingDown = false;
  const handleShutdownSignal = () => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    const forceExitTimer = setTimeout(() => {
      void disposeOnce().finally(() => {
        if (isMainModule) {
          process.exit(1);
        }
      });
    }, 5000);
    forceExitTimer.unref();

    httpServer.closeIdleConnections?.();
    httpServer.close(() => {
      clearTimeout(forceExitTimer);
      void Promise.allSettled([viteServer?.close(), disposeOnce()]).finally(
        () => {
          if (isMainModule) {
            process.exit(0);
          }
        }
      );
    });
  };
  process.once('SIGINT', handleShutdownSignal);
  process.once('SIGTERM', handleShutdownSignal);

  return httpServer;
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
