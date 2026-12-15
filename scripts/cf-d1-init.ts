import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_PROJECT_NAME = 'messenger-clone';
const DEFAULT_COMPATIBILITY_DATE = '2026-11-29';
const DEFAULT_D1_DATABASE_NAME = 'messenger-db';
const DEFAULT_MIGRATION_FILE = path.join('migrations', '0001_initial.sql');

export interface LocalD1InitPlan {
  databaseName: string;
  migrationFile: string;
  configPath: string;
  tempConfigContent?: string;
}

function stripOuterQuotes(raw: string | undefined): string {
  let cleaned = (raw ?? '').trim();
  while (
    cleaned.length >= 2 &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'")))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

function sanitizeDatabaseName(raw: string | undefined): string {
  const cleaned = stripOuterQuotes(raw);
  if (!cleaned) return DEFAULT_D1_DATABASE_NAME;
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(cleaned)) {
    throw new Error(
      `[cf:d1:init] Invalid CF_D1_DATABASE_NAME "${cleaned}". Use only letters, numbers, hyphens, and underscores.`
    );
  }
  return cleaned;
}

function hasActiveD1Binding(tomlContent: string, databaseName: string): boolean {
  const lines = tomlContent.split(/\r?\n/);
  let inD1Section = false;
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    if (trimmed.startsWith('[')) {
      inD1Section = /^\[\[d1_databases\]\]\s*(?:#.*)?$/.test(trimmed);
      continue;
    }
    if (inD1Section) {
      const match = trimmed.match(/^database_name\s*=\s*"([^"]+)"/);
      if (match && match[1] === databaseName) {
        return true;
      }
    }
  }
  return false;
}

function readTemplateHeader(templatePath: string): {
  name: string;
  compatibilityDate: string;
} {
  let name = DEFAULT_PROJECT_NAME;
  let compatibilityDate = DEFAULT_COMPATIBILITY_DATE;
  if (!fs.existsSync(templatePath)) {
    return { name, compatibilityDate };
  }
  const content = fs.readFileSync(templatePath, 'utf8');
  const nameMatch = content.match(/^\s*name\s*=\s*"([^"]+)"/m);
  if (nameMatch?.[1]) {
    name = nameMatch[1];
  }
  const compatMatch = content.match(/^\s*compatibility_date\s*=\s*"([^"]+)"/m);
  if (compatMatch?.[1]) {
    compatibilityDate = compatMatch[1];
  }
  return { name, compatibilityDate };
}

export function resolveLocalD1InitPlan(
  rootDir: string,
  env: Record<string, string | undefined> = process.env
): LocalD1InitPlan {
  const databaseName = sanitizeDatabaseName(env.CF_D1_DATABASE_NAME);
  const migrationFile = path.resolve(rootDir, DEFAULT_MIGRATION_FILE);
  const wranglerTomlPath = path.resolve(rootDir, 'wrangler.toml');
  const templatePath = path.resolve(rootDir, 'wrangler.template.toml');

  if (fs.existsSync(wranglerTomlPath)) {
    const existingToml = fs.readFileSync(wranglerTomlPath, 'utf8');
    if (hasActiveD1Binding(existingToml, databaseName)) {
      return {
        databaseName,
        migrationFile,
        configPath: wranglerTomlPath,
      };
    }
  }

  const { name, compatibilityDate } = readTemplateHeader(templatePath);
  const tempConfigPath = path.resolve(rootDir, '.wrangler', 'local-d1-init.toml');
  const tempConfigContent = [
    `name = "${name}"`,
    `compatibility_date = "${compatibilityDate}"`,
    `pages_build_output_dir = "dist"`,
    '',
    '[[d1_databases]]',
    'binding = "DB"',
    `database_name = "${databaseName}"`,
    'database_id = "local-dev-db"',
    '',
  ].join('\n');

  return {
    databaseName,
    migrationFile,
    configPath: tempConfigPath,
    tempConfigContent,
  };
}

export function runLocalD1Init(
  rootDir: string = process.cwd(),
  env: Record<string, string | undefined> = process.env
): void {
  const plan = resolveLocalD1InitPlan(rootDir, env);
  if (!fs.existsSync(plan.migrationFile)) {
    throw new Error(
      `[cf:d1:init] Migration SQL file not found at "${plan.migrationFile}".`
    );
  }

  const localWranglerBin = path.resolve(
    rootDir,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler'
  );
  const hasLocalWrangler = fs.existsSync(localWranglerBin);
  const command = hasLocalWrangler
    ? localWranglerBin
    : process.platform === 'win32'
      ? 'npx.cmd'
      : 'npx';
  const baseArgs = hasLocalWrangler ? [] : ['wrangler'];
  const persistDir = path.resolve(rootDir, '.wrangler', 'state');
  const args = [
    ...baseArgs,
    'd1',
    'execute',
    plan.databaseName,
    '--local',
    '--persist-to',
    persistDir,
    '--config',
    plan.configPath,
    '--file',
    plan.migrationFile,
  ];

  let wroteTempConfig = false;
  try {
    if (plan.tempConfigContent) {
      fs.mkdirSync(path.dirname(plan.configPath), { recursive: true });
      fs.writeFileSync(plan.configPath, plan.tempConfigContent, 'utf8');
      wroteTempConfig = true;
    }

    execFileSync(command, args, {
      cwd: rootDir,
      stdio: 'inherit',
      env: { ...process.env, ...env },
    });
  } finally {
    if (wroteTempConfig && fs.existsSync(plan.configPath)) {
      try {
        fs.unlinkSync(plan.configPath);
      } catch {
        // Ignore cleanup errors for ephemeral local config
      }
    }
  }
}

function isDirectMainExecution(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return path.resolve(entry) === path.resolve(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isDirectMainExecution()) {
  try {
    runLocalD1Init(process.cwd(), process.env);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(message);
    process.exit(1);
  }
}
