import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { type Connector, createDatabase, type Database, type Primitive } from 'db0';
import nodeSqlite from 'db0/connectors/node-sqlite';
import pg from 'pg';
import type { ApiStatePersistence, ApiStorageMode } from '../apiEngine';
import { createSqlStateStore } from './sqlStateStore';

export type NodeDbDriver =
  | 'auto'
  | 'memory'
  | 'sqlite'
  | 'postgresql'
  | 'neon';

export interface NodeDbAdapterOptions {
  dbDriver?: NodeDbDriver | string;
  sqlitePath?: string;
  databaseUrl?: string;
  pgSsl?: string | boolean;
  env?: Record<string, string | undefined>;
}

export interface ResolvedNodePersistence {
  driver: Exclude<NodeDbDriver, 'auto'>;
  storageLabel: ApiStorageMode;
  persistence?: ApiStatePersistence;
  db?: Database;
  dispose: () => Promise<void>;
}

export interface PgClientLike {
  query: (sql: string, params?: unknown[]) => Promise<{ rows?: unknown[] }>;
  release: () => void;
}

export interface PgPoolLike {
  query: (sql: string, params?: unknown[]) => Promise<{ rows?: unknown[] }>;
  connect: () => Promise<PgClientLike>;
  end: () => Promise<void>;
  on?: (event: 'error', listener: (err: Error) => void) => unknown;
}

export interface NodeNeonHttpQueryFn {
  query: (
    sql: string,
    params?: unknown[]
  ) => Promise<{ rows?: unknown[] } | unknown[]>;
  transaction?: (
    queriesOrFn: (txn: {
      query: (sql: string, params?: unknown[]) => unknown;
    }) => unknown[]
  ) => Promise<unknown[]>;
}

const VALID_DRIVERS = new Set<string>([
  '',
  'auto',
  'memory',
  'sqlite',
  'node-sqlite',
  'postgresql',
  'postgres',
  'neon',
]);

/**
 * Converts `db0` `?` placeholders outside single/double quotes into PostgreSQL `$1..$n` placeholders.
 */
export function normalizeNodePgParams(sql: string): string {
  if (!sql.includes('?')) return sql;
  let result = '';
  let index = 0;
  let paramIndex = 0;
  while (index < sql.length) {
    const ch = sql[index];
    if (ch === "'" || ch === '"') {
      const quote = ch;
      result += ch;
      index++;
      while (index < sql.length) {
        const qch = sql[index];
        result += qch;
        index++;
        if (qch === quote) {
          if (sql[index] === quote) {
            result += sql[index];
            index++;
          } else {
            break;
          }
        }
      }
      continue;
    }
    if (ch === '?') {
      paramIndex++;
      result += `$${paramIndex}`;
      index++;
      continue;
    }
    result += ch;
    index++;
  }
  return result;
}

function normalizePgPoolConfig(
  databaseUrl: string,
  pgSsl: string | boolean | undefined
): pg.PoolConfig {
  const baseConfig: pg.PoolConfig = {
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  };

  if (typeof pgSsl === 'boolean') {
    return pgSsl ? { ...baseConfig, ssl: true } : baseConfig;
  }
  const normalized = (pgSsl ?? '').trim().toLowerCase();
  if (normalized === 'no-verify') {
    return {
      ...baseConfig,
      ssl: { rejectUnauthorized: false },
    };
  }
  if (
    normalized === 'true' ||
    normalized === '1' ||
    normalized === 'require'
  ) {
    return {
      ...baseConfig,
      ssl: true,
    };
  }
  return baseConfig;
}

/**
 * Pooled `pg.Pool` connector for `db0`.
 * Automatically reconnects dropped connections, swallows idle background socket errors,
 * pins a single client across `BEGIN`..`COMMIT`/`ROLLBACK` transactions, and drains on `dispose()`.
 */
export function createPgPoolConnector(
  config: pg.PoolConfig,
  customPool?: PgPoolLike
): Connector<PgPoolLike> {
  let poolInstance: PgPoolLike | null = customPool ?? null;
  let txClient: PgClientLike | null = null;

  const getPool = (): PgPoolLike => {
    if (!poolInstance) {
      const created = new pg.Pool(config);
      created.on('error', () => {
        // Prevent idle client disconnect errors from crashing the Node process
      });
      poolInstance = created;
    }
    return poolInstance;
  };

  const releaseTxClient = () => {
    if (txClient) {
      const client = txClient;
      txClient = null;
      try {
        client.release();
      } catch {
        // Ignore release errors on already-closed clients
      }
    }
  };

  const runQuery = async (
    rawSql: string,
    params: Primitive[] = [],
    useTxClient = true
  ): Promise<unknown[]> => {
    const normalizedSql = normalizeNodePgParams(rawSql);
    const target = useTxClient && txClient ? txClient : getPool();
    const res = await target.query(normalizedSql, params);
    return Array.isArray(res?.rows) ? res.rows : [];
  };

  return {
    name: 'postgresql-pool',
    dialect: 'postgresql',
    capabilityOverrides: { transactions: true },
    getInstance: () => getPool(),
    async exec(rawSql: string) {
      const upper = rawSql.trim().toUpperCase();
      if (upper === 'BEGIN' || upper === 'BEGIN IMMEDIATE') {
        if (txClient) {
          throw new Error(
            'Nested transaction is not supported on postgresql-pool connector.'
          );
        }
        txClient = await getPool().connect();
        try {
          await txClient.query('BEGIN');
        } catch (err) {
          releaseTxClient();
          throw err;
        }
        return { success: true };
      }
      if (upper === 'COMMIT') {
        if (!txClient) return { success: true };
        try {
          await txClient.query('COMMIT');
          return { success: true };
        } finally {
          releaseTxClient();
        }
      }
      if (upper === 'ROLLBACK') {
        if (!txClient) return { success: true };
        try {
          await txClient.query('ROLLBACK');
          return { success: true };
        } finally {
          releaseTxClient();
        }
      }
      await runQuery(rawSql, []);
      return { success: true };
    },
    prepare(rawSql: string) {
      const bindStatement = (boundParams: Primitive[]) => ({
        bind: (...nextParams: Primitive[]) =>
          bindStatement([...boundParams, ...nextParams]),
        all: async () => runQuery(rawSql, boundParams, Boolean(txClient)),
        run: async () => {
          await runQuery(rawSql, boundParams, true);
          return { success: true };
        },
        get: async () => {
          const rows = await runQuery(rawSql, boundParams, Boolean(txClient));
          return rows[0];
        },
      });

      return {
        bind: (...params: Primitive[]) => bindStatement(params),
        all: (...params: Primitive[]) => bindStatement(params).all(),
        run: (...params: Primitive[]) => bindStatement(params).run(),
        get: (...params: Primitive[]) => bindStatement(params).get(),
      };
    },
    async dispose() {
      releaseTxClient();
      if (poolInstance) {
        const activePool = poolInstance;
        poolInstance = null;
        await activePool.end();
      }
    },
  };
}

export const DEFAULT_NODE_NEON_TIMEOUT_MS = 10_000;

export interface NodeNeonHttpConnectorOptions {
  timeoutMs?: number;
}

async function withNodeNeonTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  operation: string
): Promise<T> {
  const effectiveTimeout =
    Number.isFinite(timeoutMs) && timeoutMs > 0
      ? timeoutMs
      : DEFAULT_NODE_NEON_TIMEOUT_MS;
  let timerId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timerId = setTimeout(() => {
          reject(
            new Error(
              `Neon HTTP ${operation} timed out after ${effectiveTimeout}ms`
            )
          );
        }, effectiveTimeout);
      }),
    ]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

/**
 * Stateless HTTP `neon(databaseUrl, { fullResults: true })` connector for Node.js.
 */
export function createNodeNeonHttpConnector(
  databaseUrl: string,
  customSqlFn?: NodeNeonHttpQueryFn,
  options: NodeNeonHttpConnectorOptions = {}
): Connector<NodeNeonHttpQueryFn> {
  const timeoutMs =
    typeof options.timeoutMs === 'number' &&
    Number.isFinite(options.timeoutMs) &&
    options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_NODE_NEON_TIMEOUT_MS;

  const sqlFn: NodeNeonHttpQueryFn =
    customSqlFn ??
    (neon(databaseUrl.trim(), {
      fullResults: true,
    }) as unknown as NodeNeonHttpQueryFn);

  let inTransaction = false;
  let pendingTxQueries: Array<{ sql: string; params: Primitive[] }> = [];

  const extractRows = (res: { rows?: unknown[] } | unknown[]): unknown[] => {
    if (Array.isArray(res)) return res;
    return Array.isArray(res?.rows) ? res.rows : [];
  };

  const runTimedQuery = (
    sql: string,
    params: Primitive[] = []
  ): Promise<{ rows?: unknown[] } | unknown[]> =>
    withNodeNeonTimeout(
      Promise.resolve().then(() => sqlFn.query(sql, params)),
      timeoutMs,
      'query'
    );

  return {
    name: 'neon-http',
    dialect: 'postgresql',
    capabilityOverrides: { transactions: true },
    getInstance: () => sqlFn,
    async exec(rawSql: string) {
      const upper = rawSql.trim().toUpperCase();
      if (upper === 'BEGIN' || upper === 'BEGIN IMMEDIATE') {
        if (inTransaction) {
          throw new Error(
            'Nested transaction is not supported on neon-http connector.'
          );
        }
        inTransaction = true;
        pendingTxQueries = [];
        return { success: true };
      }
      if (upper === 'COMMIT') {
        const queued = pendingTxQueries;
        inTransaction = false;
        pendingTxQueries = [];
        if (queued.length === 0) return { success: true };
        try {
          if (typeof sqlFn.transaction === 'function') {
            await withNodeNeonTimeout(
              Promise.resolve().then(() =>
                sqlFn.transaction!((txn) =>
                  queued.map((q) => txn.query(q.sql, q.params))
                )
              ),
              timeoutMs,
              'transaction'
            );
          } else {
            for (const q of queued) {
              await runTimedQuery(q.sql, q.params);
            }
          }
        } finally {
          inTransaction = false;
          pendingTxQueries = [];
        }
        return { success: true };
      }
      if (upper === 'ROLLBACK') {
        inTransaction = false;
        pendingTxQueries = [];
        return { success: true };
      }
      const normalizedSql = normalizeNodePgParams(rawSql);
      if (inTransaction) {
        pendingTxQueries.push({ sql: normalizedSql, params: [] });
        return { success: true };
      }
      await runTimedQuery(normalizedSql, []);
      return { success: true };
    },
    prepare(rawSql: string) {
      const normalizedSql = normalizeNodePgParams(rawSql);
      const bindStatement = (boundParams: Primitive[]) => ({
        bind: (...nextParams: Primitive[]) =>
          bindStatement([...boundParams, ...nextParams]),
        all: async () => extractRows(await runTimedQuery(normalizedSql, boundParams)),
        run: async () => {
          if (inTransaction) {
            pendingTxQueries.push({ sql: normalizedSql, params: boundParams });
            return { success: true };
          }
          await runTimedQuery(normalizedSql, boundParams);
          return { success: true };
        },
        get: async () => {
          const rows = extractRows(
            await runTimedQuery(normalizedSql, boundParams)
          );
          return rows[0];
        },
      });

      return {
        bind: (...params: Primitive[]) => bindStatement(params),
        all: (...params: Primitive[]) => bindStatement(params).all(),
        run: (...params: Primitive[]) => bindStatement(params).run(),
        get: (...params: Primitive[]) => bindStatement(params).get(),
      };
    },
  };
}

function createSqlitePersistence(sqlitePath: string): ResolvedNodePersistence {
  const target = sqlitePath.trim() || './data/messenger.sqlite';
  if (target === ':memory:') {
    const db = createDatabase(nodeSqlite({ name: ':memory:' }));
    return {
      driver: 'sqlite',
      storageLabel: 'sqlite',
      persistence: createSqlStateStore(db, { dialect: 'sqlite' }),
      db,
      dispose: () => db.dispose(),
    };
  }

  const resolvedFile = path.resolve(process.cwd(), target);
  fs.mkdirSync(path.dirname(resolvedFile), { recursive: true });
  const db = createDatabase(
    nodeSqlite({
      cwd: process.cwd(),
      path: resolvedFile,
    })
  );
  return {
    driver: 'sqlite',
    storageLabel: 'sqlite',
    persistence: createSqlStateStore(db, { dialect: 'sqlite' }),
    db,
    dispose: () => db.dispose(),
  };
}

function createPostgresPersistence(
  databaseUrl: string,
  pgSsl: string | boolean | undefined
): ResolvedNodePersistence {
  const db = createDatabase(
    createPgPoolConnector(normalizePgPoolConfig(databaseUrl, pgSsl))
  );
  return {
    driver: 'postgresql',
    storageLabel: 'postgresql',
    persistence: createSqlStateStore(db, { dialect: 'postgresql' }),
    db,
    dispose: () => db.dispose(),
  };
}

function createNeonPersistence(databaseUrl: string): ResolvedNodePersistence {
  const db = createDatabase(createNodeNeonHttpConnector(databaseUrl));
  return {
    driver: 'neon',
    storageLabel: 'postgresql',
    persistence: createSqlStateStore(db, { dialect: 'postgresql' }),
    db,
    dispose: () => db.dispose(),
  };
}

/**
 * Node-only database adapter for VPS, cPanel, and local Express runtimes.
 * Strictly isolated from browser code and Cloudflare Workers/Pages Functions.
 */
export function resolveNodePersistence(
  options: NodeDbAdapterOptions = {}
): ResolvedNodePersistence {
  const env = options.env ?? process.env;
  const rawDriver = (options.dbDriver ?? env.DB_DRIVER ?? 'auto')
    .trim()
    .toLowerCase();
  const sqlitePath = (options.sqlitePath ?? env.SQLITE_PATH ?? '').trim();
  const databaseUrl = (options.databaseUrl ?? env.DATABASE_URL ?? '').trim();
  const pgSsl = options.pgSsl ?? env.PG_SSL;

  if (!VALID_DRIVERS.has(rawDriver)) {
    throw new Error(
      `Unsupported DB_DRIVER "${rawDriver}". Expected one of: auto, memory, sqlite, postgresql, neon.`
    );
  }

  if (rawDriver === 'memory') {
    return {
      driver: 'memory',
      storageLabel: 'memory',
      persistence: undefined,
      dispose: async () => undefined,
    };
  }

  if (rawDriver === 'neon') {
    if (!databaseUrl) {
      throw new Error('DB_DRIVER=neon requires DATABASE_URL to be set.');
    }
    if (!/^postgres(ql)?:\/\//i.test(databaseUrl)) {
      throw new Error(
        'Unsupported DATABASE_URL scheme. Expected postgresql:// or postgres:// connection URL.'
      );
    }
    return createNeonPersistence(databaseUrl);
  }

  if (rawDriver === 'postgresql' || rawDriver === 'postgres') {
    if (!databaseUrl) {
      throw new Error('DB_DRIVER=postgresql requires DATABASE_URL to be set.');
    }
    if (!/^postgres(ql)?:\/\//i.test(databaseUrl)) {
      throw new Error(
        'Unsupported DATABASE_URL scheme. Expected postgresql:// or postgres:// connection URL.'
      );
    }
    return createPostgresPersistence(databaseUrl, pgSsl);
  }

  if (rawDriver === 'sqlite' || rawDriver === 'node-sqlite') {
    return createSqlitePersistence(sqlitePath);
  }

  // auto mode
  if (databaseUrl) {
    if (!/^postgres(ql)?:\/\//i.test(databaseUrl)) {
      throw new Error(
        'Unsupported DATABASE_URL scheme. Expected postgresql:// or postgres:// connection URL.'
      );
    }
    return createPostgresPersistence(databaseUrl, pgSsl);
  }

  if (sqlitePath) {
    return createSqlitePersistence(sqlitePath);
  }

  return {
    driver: 'memory',
    storageLabel: 'memory',
    persistence: undefined,
    dispose: async () => undefined,
  };
}

