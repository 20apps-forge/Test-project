# `002` — A–Z Phase Roadmap (`PRODUCTION-HARDENING-024-UPDATE`)

**Baseline:** `Baseline 35` (`7949e78`) → **Target:** `Baseline 36` (100% Production-Hardened & Doc-Synced)  
**Total Phases:** `4` (`Phase 01` → `Phase 04`)

---

## Execution Order & Dependency Graph

1. **Phase 01 — Backend SQL `config_history` Persistence (`AUDIT-01`)**
   - **Goal:** Persist up to 10 `ConfigHistoryEntry` snapshots across Node (`SQLite`/`PostgreSQL`/`Neon`) and Cloudflare `D1` restarts.
   - **Files:** `src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts`, `src/core/db/sqlStateStore.test.ts`.
   - **Verification:** `npm run lint` and `npm test` (verifying SQLite/D1 `configHistory` save/load roundtrip).
   - **Side-Effect Risk:** None on public UI or KV store (`kvStateStore.ts` already saves `configHistory`).

2. **Phase 02 — Admin Control Center V2 UI Parity & `jsonDraft` Fix (`AUDIT-02`, `AUDIT-03`, `AUDIT-04`)**
   - **Goal:** Add USA Girls Profile Manager UI (`POST /api/admin/chats/profiles`), expose `hasBlueDot` on chats and `details`/`linkedChatId`/`title`/`priority` on tasks, and sync `ConfigSection` `jsonDraft` on reset/rollback.
   - **Files:** `admin/src/{types,api,App}.ts(x)`, `admin/src/components/{LiveDataSection,ConfigSection}.tsx`, `scripts/adminApp.test.ts`.
   - **Verification:** `cd admin && npm run typecheck && npm run build` + `npm test`.
   - **Side-Effect Risk:** Strictly isolated to `admin/`; public app (`src/`) and backend (`apiEngine.ts`) remain untouched.

3. **Phase 03 — Dead Code/Asset Cleanup & Root CI Script Sync (`AUDIT-05`, `AUDIT-07`)**
   - **Goal:** Remove unused `ChatComposer.tsx` + orphaned `WorkspacePage` `.gitkeep` files, and wire `admin/` `typecheck` & `build` into root `package.json` scripts (`lint:admin`, `build:admin`).
   - **Files:** `src/components/entryPages/ChatsPage/sections/{ChatComposer.tsx,index.ts}`, `src/globalAsset/entryPages/WorkspacePage/**`, `package.json`.
   - **Verification:** `npm run lint`, `npm test`, `npm run cf:build`.
   - **Side-Effect Risk:** `ChatComposer.tsx` is not imported by any page; `package.json` script addition only strengthens verification.

4. **Phase 04 — Full Documentation Sync & `Baseline 36` Freeze (`AUDIT-06`, `AUDIT-08`)**
   - **Goal:** Fix stale route/test counts and deleted `WorkspacePage` references in `docs/`, restore `project/changelog/phase-and-update-logs.md`, sync `notes/003` & `notes/005`, explicitly document `AUDIT-06` read-only demo controls, and freeze `Baseline 36`.
   - **Files:** `docs/**`, `notes/{003,005}*`, `project/changelog/phase-and-update-logs.md`, `notes/BASELINE/36_*`, `notes/MANIFEST.md`.
   - **Verification:** Link & parity check against live code.
   - **Side-Effect Risk:** Zero runtime code changes.
