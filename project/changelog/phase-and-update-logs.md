# Phase & Update History Log

Chronological log of all verified phases and architectural updates.

---

## 1. TopNav Navigation Icons Responsive Alignment & Spacing Fix (2026-12-01)
- **Modified (Strict 1-File Scope Lock):** `src/components/entryPages/ChatsPage/layout/TopNav.tsx`.
- **Behavior:** Aligned `TopNav` left (`md:w-[232px] lg:w-[276px] xl:w-[340px] 2xl:w-[360px]`) and right (`md:w-[204px] lg:w-[244px] xl:w-[310px] 2xl:w-[340px]`) column widths to match `ChatSidebar` and `ChatInfoPanel` below, distributed the 5 center navigation tabs evenly across the center column (`flex-1 min-w-0 max-w-[128px] h-full` inside `max-w-[660px] w-full`), and anchored the `3px` active blue indicator flush to the bottom edge of the navbar (`bottom-0`).
- **Verified:** Playwright geometry & visual checks at `900x760`, `1024x760`, `1440x900`, and `390x844` (`mainLeft === tabsLeft`, `mainRight === tabsRight`, `navBottom === tabBottom`, `overflowX: 0`, `0` console errors), plus `19/19` tests, `tsc --noEmit`, and `vite build`.

## 2. ChatsPage Responsive Compact Desktop Layout Fix (2026-12-01)
- **Modified (`src/components/entryPages/ChatsPage/`):** `layout/TopNav.tsx`, `sections/{ChatSidebar,ChatListItem,ChatArea,ChatComposer,ChatInfoPanel}.tsx`, and `ui/{Avatar,IconButton,SearchInput,PillTab,Accordion,Card}.tsx`.
- **Behavior:** Changed `ChatInfoPanel` from `hidden lg:flex` to `hidden md:flex` so all 3 columns remain visible on compact desktop/split-screen viewports (`>= 768px`) with smooth progressive scaling (`md` -> `lg` -> `xl` -> `2xl`) across panel widths, TopNav search/tabs, filter chips, avatars, icons, bubbles, and composer.
- **Verified:** `19/19` tests passing, `tsc --noEmit` 0 errors, `vite build` ok, Playwright verified `768x760`, `900x760`, `1440x900`, and `390x844` with `overflowX: 0` and `0` console errors.

## 2. Verified Forensic Baseline Freeze (`02_VERIFIED_FORENSIC_BASELINE_FREEZE.md`) (2026-12-01)
- **Created:** `notes/BASELINE/02_VERIFIED_FORENSIC_BASELINE_FREEZE.md` after a full read-only forensic audit (`150` pre-freeze files with exact `wc -l` and byte counts, resolved `node_modules/` versions, discrepancies reconciled vs `01_*`, `27`-action `workspaceStore` & 9-endpoint Express API contract, verified code/build gaps, and live `19/19` test + `tsc` + `vite build` + `NODE_ENV=production` probe proof).
- **Updated:** `notes/BASELINE/{README.md,MANIFEST.md}`, `notes/{README.md,MANIFEST.md}`, `notes/003-PHASE-COMPLETION-LOG.md`, and `project/changelog/phase-and-update-logs.md` to establish `02_VERIFIED_FORENSIC_BASELINE_FREEZE.md` as the active authoritative continuation baseline while preserving `00_*` and `01_*`.

## 2. Current Project Baseline Freeze (`01_CURRENT_BASELINE_FREEZE.md`) (2026-12-01)
- **Created:** `notes/BASELINE/01_CURRENT_BASELINE_FREEZE.md` after a full read-only forensic audit (`69` source/config/test/root files, `5,117` lines, Express API contract, 7 architecture invariants, and continuation playbook).
- **Updated:** `notes/BASELINE/{README.md,MANIFEST.md}` and `notes/{README.md,MANIFEST.md}` to establish `01_CURRENT_BASELINE_FREEZE.md` as the active continuation baseline while preserving `00_BASELINE_FREEZE.md`.

## 2. Page-Isolated Component Architecture Refactoring (2026-12-01)
- **Added / Reorganized:**
  - `src/components/shared/{ErrorBoundary.tsx,index.ts}`
  - `src/components/entryPages/ChatsPage/{layout,sections,ui}/` + `ChatsPage/index.ts`
  - `src/components/entryPages/InstagramEntryPage/{layout,sections,ui}/` (`Avatar`, `IconButton`, `SearchInput`) + `InstagramEntryPage/index.ts`
  - `src/components/entryPages/WorkspacePage/{layout,sections,ui}/` (`Card`, `PillTab`) + `WorkspacePage/index.ts`
  - `src/components/trgpages/SupportPage/{layout,sections,ui}/` (`Card`, `PillTab`) + `SupportPage/index.ts`
  - Namespace barrels `src/components/entryPages/index.ts` (`ChatsPageComponents`, `InstagramEntryPageComponents`, `WorkspacePageComponents`) and `src/components/trgpages/index.ts` (`SupportPageComponents`).
- **Updated & Cleaned Up:** Updated imports in `src/main.tsx`, `src/App.tsx`, `src/entryPages/*.tsx`, and `src/trgpages/SupportPage.tsx`; deleted legacy flat `src/components/{layout,sections,ui}/`; synced `AGENTS.md`, `README.md`, `notes/`, `project/`, and `docs/`.

## 2. `ChatsPage` Exact Logo & Favicon Integration (2026-12-01)
- **Copied:** `/public/assets/aistudio/2023_Facebook_icon.svg_91faf55b.webp` -> `/src/globalAsset/entryPages/ChatsPage/photos/logo.webp`.
- **Updated:** Registered `logo.webp` in `/src/globalAsset/index.ts` + `globalAsset.test.ts`, rendered it in `TopNav.tsx`, synced favicon in `ChatsPage.tsx` and `/index.html`, and included `src/globalAsset` in `vite.config.ts` production asset copying.

## 2. Centralized Media Asset Directory — `src/globalAsset/` (2026-12-01)
- **Added:** `/src/globalAsset/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/{photos,videos,audio}/.gitkeep` and `/src/globalAsset/trgpages/SupportPage/{photos,videos,audio}/.gitkeep`.
- **Added:** `/src/globalAsset/index.ts` (`GLOBAL_ASSET_REGISTRY`, `getPageAssets`, `getPageAssetMediaPath`) and `/src/globalAsset/globalAsset.test.ts`.
- **Updated:** `/AGENTS.md`, `/README.md`, `/notes/`, and `/project/` docs (`19/19` tests passing).

## 2. Open-Source Documentation, MIT License & Markdown Audit (2026-12-01)
- **Added:** Root `/README.md` (GitHub & SEO-friendly project overview), `/LICENSE` (MIT License), `/AGENTS.md`, `/project/*`, and `/docs/*` user manual tree.
- **Fixed:** Reconciled stale line numbers and historical pre-refactor paths in `notes/004-ERROR-HANDLING.md`, `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `project/architecture/folder-structure-and-setup.md`; standardized clean open-source terminology across all markdown files.

## 2. Entry/Runner/Target Architecture Update (2026-12-01)
- **Changed:** Renamed `/src/pages/` -> `/src/entryPages/` (`ChatsPage.tsx`, `InstagramEntryPage.tsx`, `WorkspacePage.tsx`, `index.ts`) and removed `/src/pages/`.
- **Added:**
  - `src/trgpages/SupportPage.tsx` (`support-help`, `support-privacy`, `support-account` Support views + ticket submission to Workspace API).
  - `src/trgCore/trgRouting.ts` + `trgRouting.test.ts` (`ACTIVE_TRG_PAGE_ID`, `resolveTargetPage`, `resolveTargetByTrigger`).
  - `src/runner/entryRouting.tsx` + `entryPopup.tsx` + `entryRouting.test.ts` (`ACTIVE_ENTRY_PAGE_ID`, `EntryPageRenderer`, `buildEntryPopupConfig`, `EntryPopup`).
- **Updated:** `src/core/{config.ts,keyboard.ts,workspaceStore.ts,workspaceStore.test.ts}`, `src/components/layout/TopNav.tsx`, `src/components/sections/ChatInfoPanel.tsx`, `src/App.tsx`.
- **Verified:** `17/17` tests passing, `tsc --noEmit` 0 errors, `vite build` ok, desktop/popup/Support/Instagram flows verified in Playwright.

## 2. Phase 06 — Production Hardening & End-to-End Verification (2026-12-01)
- Verified `npm run build` -> `dist/` bundle and `NODE_ENV=production` `startServer` serving `dist/index.html` + `/api/health` + JSON 404.
- Executed full Desktop (`1440x900`) and Mobile (`390x844`) Playwright sweep with 0 errors.

## 3. Phase 05 — Interactive Controls, Workspace & Error Resilience (2026-12-01)
- Added `src/components/ui/ErrorBoundary.tsx` and wrapped `<App />` in `src/main.tsx`.
- Added `PATCH /api/chats/:id/read` and `PATCH /api/chats/:id/mute` in `server.ts` and `apiClient.ts`.
- Wired `ChatComposer` message send/quick-like (`POST /api/chats/:id/messages`), `ChatInfoPanel` accordions/mute/in-chat search, `TopNav` tabs (`aria-current="page"`), `ChatSidebar` empty filter reset, inline `errorBanner`, and mobile thread/list toggle.

## 4. Phase 04 — Data & Filter BugFixes + Per-Chat Timelines (2026-12-01)
- Added `chatCategory` (`'direct' | 'group' | 'community'`) to `ChatItem`, fixed `Groups` (`id: 5`) and `Communities` (`id: 8`) in `filterChats`.
- Changed `getActiveChat` to return `ChatItem | null` safely.
- Added `THREAD_ITEMS_BY_CHAT_ID` & `getThreadItems` preserving Ahmed's (`id: 4`) 6 missed audio calls.

## 5. Phase 03 — Node.js Full-Stack Server (`server.ts` + Express API) (2026-12-01)
- Created `server.ts` (`createApiApp`, `startServer`), `server.test.ts`, and `src/core/apiClient.ts` (`8000ms` timeout).
- Updated `package.json` scripts (`"dev": "tsx server.ts"`, `"start": "NODE_ENV=production tsx server.ts"`).

## 6. Phase 02 — Modular Layout & Workspace Control (`src/core/`) (2026-12-01)
- Organized `components/layout/`, `components/sections/`, `pages/`, and `core/` (`config.ts`, `keyboard.ts`, `workspaceStore.ts`) without any Settings modal.

## 7. Phase 01 — Global CSS Tokens & `src/components/ui/` Kit (2026-12-01)
- Added `@theme` tokens (`--color-fb-bg`, `--color-fb-active`, `--color-call-accent`) in `src/index.css` and built reusable UI primitives (`IconButton`, `SearchInput`, `PillTab`, `Avatar`, `Card`, `Accordion`).

## 8. Baseline — Initial HTML Import (2026-12-01)
- Imported `/public/assets/aistudio/msg_9769a4b7.html` into React + Vite with 9 chats and synced `index.html` + `metadata.json` (`Messenger Clone`).
