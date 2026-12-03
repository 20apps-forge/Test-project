import fs from 'node:fs';
import path from 'node:path';
import { createDatabase, type Database } from 'db0';
import neon from 'db0/connectors/neon';
import nodeSqlite from 'db0/connectors/node-sqlite';
import postgresql, {
  type ConnectorOptions as PostgresConnectorOptions,
} from 'db0/connectors/postgresql';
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

function normalizePgSslOptions(
  databaseUrl: string,
  pgSsl: string | boolean | undefined
): PostgresConnectorOptions {
  if (typeof pgSsl === 'boolean') {
    return pgSsl
      ? { connectionString: databaseUrl, ssl: true }
      : { url: databaseUrl };
  }
  const normalized = (pgSsl ?? '').trim().toLowerCase();
  if (normalized === 'no-verify') {
    return {
      connectionString: databaseUrl,
      ssl: { rejectUnauthorized: false },
    };
  }
  if (
    normalized === 'true' ||
    normalized === '1' ||
    normalized === 'require'
  ) {
    return {
      connectionString: databaseUrl,
      ssl: true,
    };
  }
  return { url: databaseUrl };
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
    postgresql(normalizePgSslOptions(databaseUrl, pgSsl))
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
  const db = createDatabase(neon({ url: databaseUrl }));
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
    return createNeonPersistence(databaseUrl);
  }

  if (rawDriver === 'postgresql' || rawDriver === 'postgres') {
    if (!databaseUrl) {
      throw new Error('DB_DRIVER=postgresql requires DATABASE_URL to be set.');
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
