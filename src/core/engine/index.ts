/**
 * `src/core/engine` — Central Registry & Pure Contracts
 *
 * Pure Web-Standard TypeScript only (zero `node:*` imports, zero DOM/JSX globals)
 * so both browser bundles (`vite`) and Cloudflare Pages Functions (`wrangler`)
 * can safely reference engine metadata without side effects.
 */

export type EngineSurface = 'shared' | 'backend' | 'frontend';

export interface EngineDescriptor {
  /** Folder name under `src/core/engine/<id>/` */
  id: string;
  /** Human-readable module name */
  name: string;
  /** Execution boundary enforced for imports & bundling */
  surface: EngineSurface;
  /** Semver version string for tracking engine updates */
  version: string;
  /** Concise single-sentence summary of what the engine does */
  summary: string;
}

/**
 * Central catalog of active modular engines installed under `src/core/engine/`.
 * Add an entry here when wiring a new `<engineName>/` package into the app.
 */
export const CORE_ENGINE_REGISTRY: readonly EngineDescriptor[] = [] as const;

export function getRegisteredEngine(id: string): EngineDescriptor | undefined {
  return CORE_ENGINE_REGISTRY.find((engine) => engine.id === id);
}
