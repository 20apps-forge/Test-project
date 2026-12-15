# AGENTS.md — Mandatory Repository Rules & Documentation Workflow

All engineers and AI coding agents working in this repository MUST follow these rules on every task.

---

## 1. Folder Responsibilities (`notes/`, `project/`, `docs/`)

### A. `notes/` — Development-Time Planning & Phase Logs
- **Purpose:** Strictly for development-time forensic audits, baseline freezes, phase roadmaps, pre-change plans, and step-by-step completion logs.
- **Pre-Update Rule (Mandatory):** Before modifying any source code for a new update, bugfix, or feature, record the exact **Scope Lock** and plan inside `notes/`.
- **Post-Update Rule (Mandatory):** Immediately after finishing each phase or code change, update:
  - `notes/003-PHASE-COMPLETION-LOG.md` (what phase/step completed, exact files touched, verification output, what remains)
  - `notes/004-ERROR-HANDLING.md` (any new error guards or gaps)
  - `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md` (only actually verified working behavior)
  - `notes/MANIFEST.md` and `notes/README.md` if any file or subfolder in `notes/` is added/renamed.

### B. `project/` — Permanent Engineering & Source-Truth Reference (Tracked in Git)
- **Purpose:** Complete A–Z internal engineering reference stored in Git.
- **Mandatory Sync on Every Code Change:** Every time a file, function, module, route, state action, or UI component is added, updated, fixed, or removed:
  1. Document **which file** lives where, **what each function/module does**, **why it exists**, **where it is called**, and **how it is configured**.
  2. Update `project/changelog/phase-and-update-logs.md` with exact step/phase logs, timestamps, and modified symbols.
  3. Update the `README.md` and `MANIFEST.md` of any touched subfolder under `project/`.

### C. `docs/` — Permanent Developer Documentation Suite (Tracked in Git)
- **Purpose:** Complete developer API, architecture, configuration, SDK/engine, testing, and deployment reference stored in Git.
- **Accuracy Contract (Zero Guesswork):**
  - Every documented module, TypeScript type, API endpoint, config option, script, and runtime behavior MUST match the actual source code.
  - Never invent unimplemented features or guess file paths/behaviors.
  - Whenever exported APIs, `App.Config` schemas, backend routes, or deployment targets change, update the matching `docs/` guides immediately.

### D. Folder `README.md` & `MANIFEST.md` Rule
- Every directory and subdirectory inside `notes/`, `project/`, and `docs/` MUST contain:
  - `README.md`: Why the directory exists, when to use it, and instructions for updating it.
  - `MANIFEST.md`: Exact inventory table of every subfolder and file inside that directory, its phase/origin, and a concise summary.

---

## 2. Core Application Architecture Rules
1. **Pure Read-Only Public App & Standalone React/Vite/Tailwind Admin Control Center V2:** Public pages under `src/` (`entryPages` & `trgPages`) MUST remain 100% read-only and config-driven with zero workspace controls, zero user dynamic inputs, and zero public DB mutations. All configuration, schema editing, live DB mutations, previewing, and rollback controls live exclusively inside the decoupled **React 19 + Vite 8 + Tailwind CSS v4** `admin/` Control Center (using `/api/admin/*` endpoints, Cloudflare Pages build-ready via `admin/wrangler.toml`) — never inside `src/`, never bundling `API_AUTH_TOKEN` into `VITE_*`, and never inside a Settings modal dialog.
2. **Modular Structure:** Keep shared error boundaries in `src/components/shared/`, self-contained JSON-manifest page packages in `src/pages/{entry,trg}/<Page>/{page.manifest.json,Page.tsx,assets/}` synced via `npm run pages:sync` (`src/generated/pages.{manifest,ui}.gen.ts`), page-isolated UI/layout/section components in `src/components/{entryPages,trgpages}/<Page>/`, generic manifest/config helpers in `src/core/pageManifest.ts`, central config in `src/App.Config.ts`, target routing in `src/trgCore/`, entry routing + popup runner in `src/runner/`, state/API/SQL layer in `src/core/`, Express adapter in `server.ts`, and Cloudflare Pages Functions in `functions/api/`.
3. **Strict `/manage/` Isolation:** `manage/` is a dev-only (`NODE_ENV !== 'production'`) browser Page Manager tool. Zero files in `src/`, `server.ts`, or `functions/` may import from `manage/`, and `manage/` MUST remain excluded from `dist/`, `.wrangler/functions-dist/`, and exported `.zip` archives.
4. **Verification Gate:** Run `npm run pages:sync`, `npm test`, `npm run lint`, `npm run build`, and `npm run cf:build` after code edits.

---

## 3. Persistent Project Memory (`MEMORY.md`)

- Maintain [`MEMORY.md`](./MEMORY.md) in the repository root as the live architectural and operational snapshot of the codebase.
- **CRITICAL RULE:** Whenever any code change, bug fix, or new feature is implemented during our session, you must automatically update the `MEMORY.md` file in real-time or provide the exact markdown snippet to keep the project context completely synchronized.

