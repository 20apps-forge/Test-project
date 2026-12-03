import * as neonLib from '@neondatabase/serverless';
import { type Connector, createDatabase, type Primitive } from 'db0';
import neonConnector from 'db0/connectors/neon';
import type { ApiStatePersistence } from '../../src/core/apiEngine';
import { createSqlStateStore } from '../../src/core/db/sqlStateStore';

export interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => {
    all: () => Promise<{ results?: unknown[] }>;
    run: () => Promise<{ success?: boolean }>;
    first: () => Promise<unknown>;
  };
}

export interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
  exec: (query: string) => Promise<unknown>;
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
 * Wraps a Cloudflare Pages `context.env.DB` (`D1Database`) instance directly
 * into a `db0` SQLite connector without `cloudflare:workers` dynamic imports.
 */
function createD1InstanceConnector(
  d1: D1DatabaseLike
): Connector<D1DatabaseLike> {
  return {
    name: 'cloudflare-d1',
    dialect: 'sqlite',
    capabilityOverrides: { transactions: false },
    getInstance: () => d1,
    exec: (sql: string) => d1.exec(sql),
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

export function createNeonPersistence(databaseUrl: string): ApiStatePersistence {
  const trimmed = databaseUrl.trim();
  if (!isValidPostgresConnectionUrl(trimmed)) {
    throw new Error(
      'Invalid DATABASE_URL. Expected postgresql:// or postgres:// URL.'
    );
  }
  const db = createDatabase(
    neonConnector({
      url: trimmed,
      lib: neonLib,
    })
  );
  return createSqlStateStore(db, { dialect: 'postgresql' });
}
