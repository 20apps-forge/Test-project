# 61 — Pre-Update Verified Forensic Continuation Baseline Freeze

- **Freeze Timestamp:** `2026-12-16T01:12:00-08:00`
- **Baseline ID:** **`Baseline 61`** *(Supersedes `Baseline 60` — **Active Authoritative Continuation & Pre-Update Baseline**)*
- **Matched Forensic Audit:** [`034-MANAGE-AND-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md`](../034-MANAGE-AND-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md) (`21` verified bugs: `5` High, `7` Medium, `9` Low across `MNG-01`–`MNG-09`, `MDOC-01`–`MDOC-04`, `PUB-01`–`PUB-03`, `INFRA-01`–`INFRA-05`)
- **Active Update Track Locked Here:** [`notes/MANAGE-AND-PLATFORM-HARDENING-UPDATE/`](../MANAGE-AND-PLATFORM-HARDENING-UPDATE/README.md) (`Phase 01–05`, `0/5` implemented — Plan-Only Frozen)
- **Runtime & Toolchain Verified Live:** `Node.js v22.24.0` (`engines >= 22.12.0`), `React ^19.0.1`, `Vite ^8.3.0`, `Tailwind CSS ^4.3.3`, `TypeScript ^7.0.2`, `Express ^4.21.2`, `Wrangler ^4.170.0`

---

## 1. Live-Measured Repository Snapshot (Pre-`61_*` Freeze File Creation)

Measured directly on disk (excluding `node_modules`, `.git`, `dist`, `.wrangler`, `.aistudio`, `.playwright-cli`, `data`, `admin/dist`, `admin/node_modules`):

| Directory / Scope | Files | Bytes |
| :--- | :---: | :---: |
| `(root files)` | `18` | `262,124` |
| `admin/` *(source only, excl. `admin/dist`)* | `35` | `214,095` |
| `docs/` | `49` | `167,087` |
| `functions/` | `6` | `119,535` |
| `manage/` | `27` | `110,790` |
| `migrations/` | `1` | `1,976` |
| `notes/` *(pre-`61_*` freeze, incl. `034`)* | `365` | `2,541,609` |
| `project/` | `15` | `147,838` |
| `public/` | `41` | `4,291,226` |
| `scripts/` | `5` | `110,742` |
| `src/` | `127` | `775,425` |
| **Total Live Workspace** | **`689`** | **`8,742,447`** |

### Build Artifact & Isolation Verification (Live Output)

| Surface / Artifact | Live Measured Output | Hygiene / Isolation Check |
| :--- | :--- | :--- |
| Public SPA (`dist/`) | `33` files (`1,054,738` bytes), `vite build` PASS (`875ms`) | `dist/admin`: **absent**, `dist/manage`: **absent** |
| Cloudflare Pages Functions (`.wrangler/functions-dist/index.js`) | `430,206` bytes (`Compiled Worker successfully`) | `node:` imports: **`0`**, `react` imports: **`0`**, `/manage/` refs: **`0`** |
| Standalone Admin V2 (`admin/dist/`) | `7` files (`554,321` bytes), `vite build` PASS (`638ms`) | Zero imports from root `src/`; zero `API_AUTH_TOKEN` in `VITE_*` |
| Dev-Only Page Manager (`manage/`) | Static Cloudflare Pages output ready (`27` files) | Runtime imports from `manage/` in `src/`, `server.ts`, `functions/`: **`0`** |

---

## 2. Authoritative Core File SHA-256 Fingerprints (Pre-Update Drift Anchors)

| Authoritative File | SHA-256 (12-char) | Phase Scope Touch Status |
| :--- | :---: | :--- |
| `src/App.Config.ts` | `5bf91bca5aad` | Untouched across Phases `01`–`05` |
| `src/App.tsx` | `6f4fc98af0db` | Untouched across Phases `01`–`05` |
| `src/runner/entryRouting.tsx` | `5055554627c9` | Read-only reference for `MDOC-02` |
| `src/runner/entryPopup.tsx` | `b77e1cb21451` | Untouched reference for `PUB-01` |
| `src/trgCore/trgRouting.ts` | `898ff355652d` | Untouched |
| `src/trgCore/TrgPageRenderer.tsx` | `8fc2d57b4331` | Read-only reference for `MDOC-01` |
| `src/core/apiEngine.ts` | `eafe002bdece` | Touched ONLY in `Phase 05` (`INFRA-03`) |
| `src/core/db/sqlStateStore.ts` | `ed0634f22bb9` | Untouched |
| `server.ts` | `6b3cd626083c` | Untouched |
| `functions/api/[[path]].ts` | `e0b369167fd2` | Untouched |
| `admin/src/App.tsx` | `32cf635e1d9a` | Untouched |
| `admin/src/api.ts` | `dabd3bbf4660` | Read-only reference for `INFRA-04` |
| `scripts/sync-pages.ts` | `27d156faa19e` | Read-only reference for `MNG-06` |
| `scripts/cf-auto-provision.ts` | `13b32614004c` | Touched ONLY in `Phase 05` (`INFRA-02`) |
| `manage/app.js` | `1e2e3504cb18` | Touched ONLY in `Phase 01` & `Phase 02` (`MNG-01`–`MNG-07`) |
| `manage/zip.js` | `712c2c89a908` | Touched ONLY in `Phase 02` (`MNG-08`) |

---

## 3. Live Verification Gate Proof (`2026-12-16`)

| Verification Command | Pre-`build:admin` State | Post-`cf:build:all` State | Exact Live Notes |
| :--- | :---: | :---: | :--- |
| `npm run pages:sync` | **PASS** | **PASS** | `[pages:sync] Generated registries for 2 entry + 2 trg pages.` |
| `npm run lint` | **PASS** | **PASS** | `0` TS errors across `lint:app`, `lint:functions`, `lint:admin` |
| `npm test` | **FAIL (`140/143`, `3` failed)** | **PASS (`143/143`)** | Clean-state failures in `scripts/adminApp.test.ts:483, 532, 578` (`ENOENT: admin/dist/assets`) -> tracked as `INFRA-01` |
| `npm run cf:build:all` | — | **PASS** | `dist/`, `.wrangler/functions-dist/`, `admin/dist/`, `manage` all compiled cleanly |
| `git status --short` | N/A | N/A | Container workspace has no `.git` directory (`fatal: not a git repository`) |

---

## 4. Baseline Lock Mapping to Forensic Audit (`034`)

- Every bug in [`034-MANAGE-AND-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md`](../034-MANAGE-AND-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md) (`21` total: `MNG-01`–`MNG-09`, `MDOC-01`–`MDOC-04`, `PUB-01`–`PUB-03`, `INFRA-01`–`INFRA-05`) is verified against the exact `Baseline 61` SHA-256 anchors above.
- No runtime source files were altered while freezing `Baseline 61` or preparing `notes/MANAGE-AND-PLATFORM-HARDENING-UPDATE/`.
