import { neon } from '@neondatabase/serverless';
import { type Connector, createDatabase, type Primitive } from 'db0';
import type { ApiStatePersistence } from '../../src/core/apiEngine';
import { createSqlStateStore } from '../../src/core/db/sqlStateStore';

export interface D1BoundStatementLike {
  all: () => Promise<{ results?: unknown[] }>;
  run: () => Promise<{ success?: boolean }>;
  first: () => Promise<unknown>;
}

export interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1BoundStatementLike;
}

export interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
  exec: (query: string) => Promise<unknown>;
  batch?: (statements: D1BoundStatementLike[]) => Promise<unknown[]>;
}

export interface NeonHttpTransactionClientLike {
  query: (sql: string, params?: unknown[]) => unknown;
}

export interface NeonHttpQueryFn {
  query: (
    sql: string,
    params?: unknown[]
  ) => Promise<{ rows?: unknown[] } | unknown[]>;
  transaction?: (
    queriesOrFn: (txn: NeonHttpTransactionClientLike) => unknown[]
  ) => Promise<unknown[]>;
}

export function isD1DatabaseLike(value: unknown): value is D1DatabaseLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as D1DatabaseLike).prepare === 'function' &&
    typeof (value as D1DatabaseLike).exec === 'function'
  );
}

/**
 * Converts `db0` `?` placeholders outside single/double quotes into PostgreSQL `$1..$n` placeholders.
 */
export function normalizePgParams(sql: string): string {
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

/**
 * Wraps a Cloudflare Pages `context.env.DB` (`D1Database`) instance directly
 * into a `db0` SQLite connector without `cloudflare:workers` dynamic imports.
 */
function createD1InstanceConnector(
  d1: D1DatabaseLike
): Connector<D1DatabaseLike> {
  return {
    name: 'cloudflare-d1',
    dialect: 'sqlite',
    capabilityOverrides: { transactions: typeof d1.batch === 'function' },
    getInstance: () => d1,
    exec: (sql: string) => d1.exec(sql.replace(/\s+/g, ' ').trim()),
    prepare(sql: string) {
      const bindStatement = (boundParams: Primitive[]) => ({
        bind: (...nextParams: Primitive[]) =>
          bindStatement([...boundParams, ...nextParams]),
        all: async () => {
          const result = await d1.prepare(sql).bind(...boundParams).all();
          return Array.isArray(result?.results) ? result.results : [];
        },
        run: async () => {
          const result = await d1.prepare(sql).bind(...boundParams).run();
          return { success: result?.success !== false };
        },
        get: async () => d1.prepare(sql).bind(...boundParams).first(),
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

export function createD1Persistence(d1: D1DatabaseLike): ApiStatePersistence {
  const db = createDatabase(createD1InstanceConnector(d1));
  return createSqlStateStore(db, { dialect: 'sqlite' });
}

export function isValidPostgresConnectionUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return /^postgres(ql)?:\/\/\S+/i.test(trimmed);
}

export const DEFAULT_NEON_HTTP_TIMEOUT_MS = 10_000;

export interface NeonHttpConnectorOptions {
  timeoutMs?: number;
}

async function withNeonTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  operation: string
): Promise<T> {
  const effectiveTimeout =
    Number.isFinite(timeoutMs) && timeoutMs > 0
      ? timeoutMs
      : DEFAULT_NEON_HTTP_TIMEOUT_MS;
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
 * Stateless HTTP-based Neon connector using `neon(databaseUrl, { fullResults: true })`.
 * Executes every query over stateless HTTPS `fetch` (zero cross-request WebSockets),
 * enforces a bounded query/transaction timeout, and batches `BEGIN`..`COMMIT` writes
 * into a single non-interactive HTTP transaction.
 */
export function createNeonHttpConnector(
  databaseUrl: string,
  customSqlFn?: NeonHttpQueryFn,
  options: NeonHttpConnectorOptions = {}
): Connector<NeonHttpQueryFn> {
  const trimmed = databaseUrl.trim();
  if (!isValidPostgresConnectionUrl(trimmed)) {
    throw new Error(
      'Invalid DATABASE_URL. Expected postgresql:// or postgres:// URL.'
    );
  }

  const timeoutMs =
    typeof options.timeoutMs === 'number' &&
    Number.isFinite(options.timeoutMs) &&
    options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_NEON_HTTP_TIMEOUT_MS;

  const sqlFn: NeonHttpQueryFn =
    customSqlFn ??
    (neon(trimmed, { fullResults: true }) as unknown as NeonHttpQueryFn);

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
    withNeonTimeout(
      Promise.resolve().then(() => sqlFn.query(sql, params)),
      timeoutMs,
      'query'
    );

  const executeImmediate = async (
    rawSql: string,
    params: Primitive[] = []
  ): Promise<unknown[]> => {
    const normalizedSql = normalizePgParams(rawSql);
    const res = await runTimedQuery(normalizedSql, params);
    return extractRows(res);
  };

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
            'Nested transaction is not supported on edge neon-http connector.'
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
        if (queued.length === 0) {
          return { success: true };
        }
        try {
          if (typeof sqlFn.transaction === 'function') {
            await withNeonTimeout(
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
      if (inTransaction) {
        pendingTxQueries.push({ sql: normalizePgParams(rawSql), params: [] });
        return { success: true };
      }
      await executeImmediate(rawSql, []);
      return { success: true };
    },
    prepare(rawSql: string) {
      const normalizedSql = normalizePgParams(rawSql);
      const bindStatement = (boundParams: Primitive[]) => ({
        bind: (...nextParams: Primitive[]) =>
          bindStatement([...boundParams, ...nextParams]),
        all: async () => {
          const res = await runTimedQuery(normalizedSql, boundParams);
          return extractRows(res);
        },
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

export function createNeonPersistence(
  databaseUrl: string,
  customSqlFn?: NeonHttpQueryFn,
  options?: NeonHttpConnectorOptions
): ApiStatePersistence {
  const db = createDatabase(
    createNeonHttpConnector(databaseUrl, customSqlFn, options)
  );
  return createSqlStateStore(db, { dialect: 'postgresql' });
}


