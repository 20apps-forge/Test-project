# Baseline 49 — Pre-`ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE` Baseline Freeze

**Freeze Timestamp:** `2026-12-05T02:08:00-08:00`  
**Supersedes:** `48_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`  
**Matched Forensic Audit Report:** `notes/032-ADMIN-SIDEBAR-EXACT-PAGE-NAME-FORENSIC-AUDIT-REPORT.md` & `notes/ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE/001-FORENSIC-AUDIT-REPORT.md`  
**Status:** Active Authoritative Pre-Update Baseline Freeze

---

## 1. Executive Baseline State (`1:1` Match With Forensic Audit Report)

Before starting any source code changes for `ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE`, the repository is frozen at **Baseline 49**:
- **Verification Gates (`100% PASS`):**
  - `npm run pages:sync` — `4` pages synced (`2` entry: `ChatsPage`, `InstagramEntryPage`; `2` trg: `SupportPage`, `windowsLight`) + `14` built-in `src/globalAsset/` files (`0` drift).
  - `npm test` — `127 / 127` unit & integration tests PASS across `16` test suites (`0` failures).
  - `npm run lint` — `tsc --noEmit` + `tsc -p tsconfig.functions.json --noEmit` + `tsc -p admin/tsconfig.json --noEmit` PASS (`0` errors).
  - `npm run build` — Public SPA (`dist/`), Admin Control Center V2 (`admin/dist/`), and Page Manager V2 (`manage/dist/`) compile cleanly.
  - `npm run cf:build` — Cloudflare Pages Functions bundle (`.wrangler/functions-dist/index.js`) compiles cleanly.
  - Documentation Synchronization (`DFSE` audit completed): `86` Markdown files across `README.md`, `AGENTS.md`, `admin/CLOUDFLARE-DEPLOY.md`, `docs/`, `project/`, and `manage/` verified with `0` broken links and `100%` code-to-doc parity.

---

## 2. Exact Baseline Proof of Admin Sidebar & Page Header Naming State

In the current Baseline 49 codebase, the 4 page packages under `src/pages/{entry,trg}/<Page>/` are:

| Actual Folder Path (`src/pages/...`) | Exact Page Name (`folderName`) | `pageId` | Current `meta.title` in `page.manifest.json` | What Admin Sidebar (`Sidebar.tsx`) & Page Header (`App.tsx`) Currently Display |
|---|---|---|---|---|
| `src/pages/entry/ChatsPage/` | **`ChatsPage`** | `chats-page` | `"Messenger Web UI"` | `Messenger Web UI` |
| `src/pages/entry/InstagramEntryPage/` | **`InstagramEntryPage`** | `instagram-entry-page` | `"Instagram Direct Mockup"` | `Instagram Direct Mockup` |
| `src/pages/trg/SupportPage/` | **`SupportPage`** | `support-page` | `"Messenger Help & Support Center"` | `Messenger Help & Support ...` (truncated) |
| `src/pages/trg/windowsLight/` | **`windowsLight`** | `windows-light-page` | `"DemoDesk Light Mockup"` | `DemoDesk Light Mockup` |

### Exact Source Code Baseline References
1. **`src/generated/pages.manifest.gen.ts` & `GET /api/admin/schema` (`src/core/apiEngine.ts:273`):**
   - Already returns each full `PageManifest` object inside `schema.manifests[pageId]`, including `folderName: "ChatsPage" | "InstagramEntryPage" | "SupportPage" | "windowsLight"`.
2. **`admin/src/types.ts` (Lines 15–19):**
   - `PageManifestSummary` currently omits `folderName?: string;`.
3. **`admin/src/components/Sidebar.tsx` (Lines 37–59 & 171–189):**
   - Line 44 currently computes `title: meta?.title || pageId` instead of `manifest?.folderName || meta?.title || pageId`.
   - Line 53–58 currently filters by `p.title`, `p.pageId`, `p.description`, `p.group` without explicitly indexing `folderName` and `metaTitle` together.
4. **`admin/src/App.tsx` (Lines 378–381):**
   - Line 380 currently computes `sectionTitle = manifest?.meta?.title || activePageId` instead of `manifest?.folderName || manifest?.meta?.title || activePageId`.

---

## 3. Scope Lock Reference for `ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE`

All planned findings (`PageN-01` through `PageN-04`) and the 2-phase execution plan are locked in:
- `notes/032-ADMIN-SIDEBAR-EXACT-PAGE-NAME-FORENSIC-AUDIT-REPORT.md`
- `notes/ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE/001-FORENSIC-AUDIT-REPORT.md`
- `notes/ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE/002-PHASE-ROADMAP.md`
- `notes/ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE/006-EXACT-CODE-PATCH-SPEC.md`
