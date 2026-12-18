# Baseline 65 — Pre-Update Forensic Baseline Freeze (`VID-OXO-01-ENTRY-PAGE-UPDATE`)

- **Baseline ID:** **`Baseline 65`** *(Supersedes `Baseline 64` — **Active Authoritative Pre-Update Baseline**)*
- **Frozen At:** `2026-12-18T07:42:00-08:00`
- **Previous Authoritative Baseline:** `Baseline 64` (`64_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`)
- **Delta Since Baseline 64 (Verified on Disk):**
  - Added `/AI_INSTRUCTIONS.md` (`23,888` B, SHA-256 `afd04bf7dc48b855`)
  - Added `/public/assets/aistudio/vedio-pages_1a26b014.html` (`13,973` B, SHA-256 `1a26b014e3c025e7`)
  - Zero runtime code edits in `src/`, `admin/src/`, `server.ts`, `functions/`, `manage/`, or `scripts/`
- **Matched Forensic Audit Report:** `notes/VID-OXO-01-ENTRY-PAGE-UPDATE/001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`
- **Active Scope-Locked Track:** `notes/VID-OXO-01-ENTRY-PAGE-UPDATE/` (`Phase 01` – `Phase 03`, **`0 / 3` implemented — Plan-Only Frozen**)
- **Baseline Gate Status:** `157 / 157` tests PASS (`16` suites), `0` TS errors (`lint:app`, `lint:functions`, `lint:admin`), `npm run cf:build:all` clean, `106 / 106` Schema/Admin/Public config leaf parity (`0` drift)

---

## 1. Live-Measured Workspace Snapshot (Pre-`65_*` Freeze)

Measured directly on disk excluding caches (`node_modules/`, `.git/`, `dist/`, `.wrangler/`, `.aistudio/`, `.playwright-cli/`, `tmp/`, `data/`, `admin/dist/`, `admin/node_modules/`):

| Scope | Files | Bytes |
| :--- | ---: | ---: |
| `(root)` *(includes `AI_INSTRUCTIONS.md`)* | `19` | `325,764` |
| `src/` | `127` | `795,451` |
| `admin/` *(source only)* | `35` | `241,305` |
| `functions/` | `6` | `125,945` |
| `manage/` | `27` | `116,625` |
| `migrations/` | `1` | `1,976` |
| `scripts/` | `5` | `139,500` |
| `public/` *(includes `vedio-pages_1a26b014.html`)* | `42` | `4,305,199` |
| `docs/` | `49` | `170,469` |
| `project/` | `15` | `178,189` |
| `notes/` *(pre-`65_*` freeze)* | `395` | `2,795,369` |
| **Total Clean Workspace** | **`721`** | **`9,195,792`** |

---

## 2. Cryptographic Drift Anchors (20 Track-Relevant Files — SHA-256 First 16 Hex)

| File Path | Size (Bytes) | SHA-256 (16-Hex) | Track Touch Scope |
| :--- | ---: | :--- | :--- |
| `AI_INSTRUCTIONS.md` | `23,888` | `afd04bf7dc48b855` | Frozen Reference |
| `public/assets/aistudio/vedio-pages_1a26b014.html` | `13,973` | `1a26b014e3c025e7` | Visual & Layout Reference (Frozen) |
| `scripts/sync-pages.ts` | `5,808` | `27d156faa19e1ece` | Executed (`npm run pages:sync`) — Code Frozen |
| `src/core/pageManifest.ts` | `14,599` | `1e90fd913d52b662` | Frozen / Contract Anchor |
| `src/core/db/sqlStateStore.ts` | `36,281` | `ed0634f22bb9b070` | Frozen / Dynamic `resolvePageGroup` |
| `src/core/apiEngine.ts` | `70,608` | `3e11a5b51b34d667` | Frozen / Dynamic Schema & Patch API |
| `src/App.Config.ts` | `47,144` | `c8df26c3b87b57c2` | Frozen (Dynamic manifest discovery active) |
| `src/App.tsx` | `21,989` | `acb0129577595fc4` | Frozen / `EntryPageRenderer` consumer |
| `src/runner/entryRouting.tsx` | `6,112` | `5055554627c9db1a` | Frozen / Dynamic `ENTRY_PAGE_REGISTRY` |
| `src/runner/entryPopup.tsx` | `8,306` | `b77e1cb21451ce11` | Frozen / Shared Popup Contract |
| `src/generated/pages.manifest.gen.ts` | `21,990` | `c2e6c1cb192dbc9b` | Regenerated via `npm run pages:sync` (Phase 01) |
| `src/generated/pages.ui.gen.ts` | `663` | `f1186f64ee253364` | Regenerated via `npm run pages:sync` (Phase 01) |
| `src/pages/entry/ChatsPage/Page.tsx` | `9,196` | `42ed12cf0a88f85b` | Frozen / Pattern Reference |
| `src/pages/entry/InstagramEntryPage/Page.tsx` | `15,810` | `350088371e9301af` | Frozen / Pattern Reference |
| `admin/src/App.tsx` | `40,318` | `2b558a2d2a11a02a` | Frozen / Dynamic `page:` Routing |
| `admin/src/components/ConfigSection.tsx` | `22,260` | `ca1079b5a7079b3e` | Phase 02 (`VID-04` numeric hint refinement) |
| `admin/src/components/Sidebar.tsx` | `21,283` | `1bdfb32b5f33d48b` | Frozen / Auto-displays `VidOxo01EntryPage` |
| `admin/src/components/LivePreviewPane.tsx` | `9,683` | `56e5f23b87dc351a` | Frozen / Auto-previews `?entry=vid-oxo-01` |
| `src/App.Config.test.ts` | `24,444` | `d7deb0d3b098eba2` | Frozen (`PROVIDER_ENTRY_PAGE_IDS` stays 2-item built-in) |
| `src/runner/entryRouting.test.ts` | `19,816` | `716128b1d45322d0` | Phase 02 (`VID-03` tests) |
| `scripts/adminApp.test.ts` | `45,969` | `5ed50093232677c5` | Phase 02 (`VID-04` tests) |

---

## 3. Exact Match to `VID-OXO-01-ENTRY-PAGE-UPDATE` Findings (`VID-01` – `VID-05`)

| Finding ID | Severity | Baseline 65 Ground-Truth Proof | Target Phase |
| :--- | :---: | :--- | :---: |
| `VID-01` | **High** | `src/pages/entry/` contains only `ChatsPage` & `InstagramEntryPage`; no `VidOxo01EntryPage` (`vid-oxo-01`) manifest, pure-JSON `page.config.tsx`, or responsive Tube UI kit (`vedio-pages_1a26b014.html` uses FontAwesome CDN + `Math.random()` `<script>`). | Phase 01 |
| `VID-02` | **Medium** | `src/core/pageManifest.ts:214-290` & `293-302` reject empty strings (`""`), require array-of-object sample items at index `0` for deep validation, and do not clamp layout integers (`columns: 1..6`, `contentWidthPercent: 50..100`) without dedicated clamping inside `page.config.tsx`. | Phase 01 |
| `VID-03` | **Medium** | Any new Entry Page must explicitly wire `resolveTimedEntryPopupSettings` (`SYNC-01`), `resolvePopupDismissPolicy` (`lockPopup`/`allowEscapeClose`/`showCloseIcon`/`showIgnoreButton`/`closeOnBackdropClick`), `showOncePerSession` (`sessionStorage` try/catch), and `onAcceptTimedEntryPopup` (`SYNC-03`) to match `ChatsPage` & `InstagramEntryPage` 1:1. | Phase 01 & Phase 02 |
| `VID-04` | **Medium** | `admin/src/components/ConfigSection.tsx:122-128` unconditionally assigns `"Enter an integer between 0 and 120000 ms."` (`ms.`) hint to every number field under `pages.*`, even when the field is `desktopColumns`, `tabletColumns`, `mobileColumns`, `contentWidthPercent`, or `videosPerPage` (not a `DelayMs` field). | Phase 02 |
| `VID-05` | **Low** | Regression & live browser verification gap: no automated tests or Playwright proof yet covering `vid-oxo-01` responsive breakpoints (`1440px`, `1024px`, `768px`, `390px`), interactive search/category/favorite filtering, Admin V2 config sync + preview (`/?entry=vid-oxo-01`), and permanent docs (`docs/`, `project/`, `MEMORY.md`). | Phase 03 |

---

## 4. Non-Negotiable Scope Lock Contract

1. **Zero Existing Page Regression:** Do NOT modify `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`, `manage/`, `server.ts`, `functions/`, or `migrations/`.
2. **Icon & Asset Rule:** Replace all FontAwesome CDN icons from `vedio-pages_1a26b014.html` with `lucide-react` icons; include safe `onError` image fallback on video thumbnails so offline/blocked image URLs never break layout.
3. **Strict Phase Lock:** Each phase edits ONLY files explicitly listed in its `Allowed Files` table in `notes/VID-OXO-01-ENTRY-PAGE-UPDATE/001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`, followed by `npm run pages:sync && npm test && npm run lint && npm run cf:build:all` and completion log updates (`003`, `004`, `005`, `MEMORY.md`).
