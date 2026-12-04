# 005 — Actual Implementation Status (`POST-AUDIT-018-HARDENING-UPDATE`)

**Locked Baseline:** [`Baseline 21`](../BASELINE/21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md)  
**Update Completion:** **`3 / 3` Phases Implemented** (**All `AUDIT-01`–`AUDIT-06` Closed & Verified**)

---

## 1. Currently Working Features (Live-Verified Post-Phase 03)

| Category | Feature | Live Status | Evidence |
| :--- | :--- | :--- | :--- |
| **API Engine** | All 12 REST routes (`health`, `config`, `chats`, `profiles`, `messages`, `read`, `mute`, `tasks`) + automatic hydration retry on transient DB/KV outages | **Working** | `src/core/apiEngine.ts`, `server.test.ts`, `cloudflareApi.test.ts` (`73/73` tests pass) |
| **Multi-DB Persistence** | `node:sqlite`, PostgreSQL (`pg`), Neon HTTP (`neon()`), Cloudflare `D1` batching, `APP_STATE_KV`, `memory` + per-security-key D1/KV engine cache isolation | **Working** | `src/core/db/*`, `functions/api/*`, `sqlStateStore.test.ts`, `cloudflareApi.test.ts` |
| **Routing & State** | URL query sync (`?view=&entry=&trg=&chat=`), `EntryPageRenderer`, `TrgPageRenderer`, dynamic `TRG_PAGE_LIST` manifest merging, `autoTrgRouting`, inline `WorkspacePage` config | **Working** | `src/App.tsx`, `src/runner/entryRouting.tsx`, `src/trgCore/*` |
| **Page Packages & Codegen** | 3 entry + 2 trg JSON-manifest packages synced via `npm run pages:sync` + strict `validatePageManifest()` (`additionalProperties: false` & recursive prototype guard) | **Working** | `scripts/sync-pages.ts`, `src/core/pageManifest.ts`, `src/generated/pages.{manifest,ui}.gen.ts` |
| **Profiles Engine** | Hybrid USA Girls (`10,000` names, `12` local avatars, optional `randomuser.me` + `builtin-fallback`) | **Working** | `src/data/profileGenerator.ts`, `profileGenerator.test.ts` |
| **`/manage/` Tool & Docs** | Browser-based project/page import, strict `page.manifest.schema.json` validation, path-traversal guard, boolean codegen gating + install rollback, safe preview URL allowlist, `try/catch` file-input handling, clean `.zip` export (`manage/` excluded), and 100% synced frozen schemas/guides/`README.md` | **Working, Hardened & Synced** | `manage/index.html`, `manage/app.js`, `manage/zip.js`, `manage/{schema,docs}/*`, `README.md`, `scripts/manageApp.test.ts` (`7/7` tests pass) |

---

## 2. Explicitly Labeled Demo-Only Controls (`DEMO-01`–`DEMO-05`, Unchanged)
1. **`DEMO-01`:** Voice / Video call buttons (`ChatArea.tsx`, `InstagramEntryPage/Page.tsx`) — log simulated call messages, labeled `(Demo)`.
2. **`DEMO-02`:** Composer voice clip / photo / sticker / GIF / emoji buttons (`ChatComposer.tsx`, `InstagramEntryPage/Page.tsx`) — insert text placeholders, labeled `(Demo)`.
3. **`DEMO-03`:** `TopNav` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) — visual active tab toggle, labeled `(Demo tab)`.
4. **`DEMO-04`:** `WindowsLightPage` (`DemoDesk Light`) — static mockup paired with real `onDecision` task creation.
5. **`DEMO-05`:** `SupportPage` help topic cards — static overview cards paired with real `/api/workspace/tasks` support ticket form.

---

## 3. Hardening & Parity Items (`POST-AUDIT-018-HARDENING-UPDATE`)

| Item | Finding(s) | Target Phase | Current Status |
| :--- | :--- | :--- | :--- |
| Strict `validatePageManifest()` (`additionalProperties: false`, optional `meta.*`, recursive forbidden-key check) | `AUDIT-01` (core) | **Phase 01** | **Completed & Verified** |
| Fix `TRG_PAGE_LIST` dynamic manifest merge ordering in `src/trgCore/trgRouting.ts` | `AUDIT-02` | **Phase 01** | **Completed & Verified** |
| Retry hydration on transient DB/KV read outage + D1/KV security cache keys + dynamic `App.Config.ts` validation errors | `AUDIT-04` | **Phase 01** | **Completed & Verified** |
| Full `page.manifest.schema.json` parity & path-traversal `folderName` guard in `manage/app.js` | `AUDIT-01` (`/manage/`) | **Phase 02** | **Completed & Verified** |
| Boolean `regenerateCodegenFiles()` + ZIP path sanitization + `try/catch`/input reset + safe `loadPreviewFrame()` URL validation | `AUDIT-03` | **Phase 02** | **Completed & Verified** |
| Sync `manage/schema/*.md`, `manage/docs/{02,03,05}-*.md`, and root `README.md` with live code | `AUDIT-05`, `AUDIT-06` | **Phase 03** | **Completed & Verified** |

---

## 4. Per-Phase Actual Working Delta Log
- **Phase 01 (`2026-12-03T18:15` — Completed):** Hardened `validatePageManifest()` (`src/core/pageManifest.ts`), fixed `TRG_PAGE_LIST` dynamic manifest merge ordering (`src/trgCore/trgRouting.ts`), enabled automatic transient DB/KV outage hydration recovery (`sqlStateStore.ts`, `kvStateStore.ts`), isolated Cloudflare D1/KV engine caches by security options (`functions/api/[[path]].ts`), synced dynamic ID error strings (`src/App.Config.ts`), and verified **`73/73`** tests, `0` lint errors, and clean Vite + Cloudflare Worker builds.
- **Phase 02 (`2026-12-03T18:23` — Completed):** Hardened `manage/app.js` & `manage/index.html` (`validateManifestObject()` 100% schema parity + recursive prototype-key guard, `normalizeSafeRelativePath()`, boolean `regenerateCodegenFiles()` + `handleManualRegenerate()` + install rollback + export gating, `try/catch/finally` + input reset on all 4 file inputs, and `loadPreviewFrame()` protocol allowlist), added standalone `scripts/manageApp.test.ts` (**`7/7`** passing), and verified **`73/73`** app tests, `0` lint errors, clean Vite + Worker builds, and `0` `/manage/` leaks.
- **Phase 03 (`2026-12-03T18:27` — Completed):** Synced `manage/schema/{entry-page.props.schema,trg-page.props.schema,db-page-configs.schema,MANIFEST}.md`, `manage/docs/{02,03,05}-*.md`, and root `README.md` to 100% live-source parity (`0` broken links across `8/8` files; `73/73` + `7/7` tests passing; `0` lint errors; clean Vite + Worker builds; zero runtime/UI edits).
