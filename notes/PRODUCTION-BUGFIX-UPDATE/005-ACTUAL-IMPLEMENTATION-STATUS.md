# 005 — Actual Implementation Status (`PRODUCTION-BUGFIX-UPDATE`)

**Last Verified:** `2026-12-04` (Matched to `010-FULL-CODEBASE-FORENSIC-AUDIT-REPORT.md` & `Baseline 12`)

---

## 1. Verified Working Capabilities (Active Now)
- Dual-runtime `/api/*` (`Express` + `Cloudflare Pages Functions`), 6-table `db0` SQL persistence, `WorkspacePage` CRUD & runtime config, `SupportPage` ticket submission, `ChatsPage` / `InstagramEntryPage` messaging/search/filter/read/mute, URL history sync, `page.manifest.json` + `pages:sync` codegen, and `/manage/` dev-only session editor.

## 2. Demo-Only / Simulated Controls (`DEMO-01`–`DEMO-05`)
- Voice/Video call buttons (`ChatArea.tsx`, `InstagramEntryPage.tsx`) — send plain text messages only.
- Composer Voice/Photo/Sticker/GIF/Emoji buttons (`ChatComposer.tsx`) — append text tokens only.
- `TopNav` center tabs (`Video`/`Friends`/`Marketplace`/`Gaming`) — visual active underline only.
- `WindowsLightPage` (`DemoDesk`) — static Lorem-Ipsum mockup.
- `SupportPage` help topics — static summaries without detail views.

## 3. Pending Bugfixes (`Phase 01` – `Phase 04`)
| Bug ID | Phase | Summary | Status |
| :--- | :---: | :--- | :---: |
| `BUG-01` | Phase 01 | `InstagramEntryPage` ignores `disableAutoPopup` | **Fixed** (`InstagramEntryPage.tsx`) |
| `BUG-02` | Phase 01 | `SupportPage` `PAGE_ICON` missing fallback | **Fixed** (`SupportPage.tsx` `?? LifeBuoy`) |
| `BUG-04` | Phase 01 | `App.tsx` unsafe `topNav` access & static `CHAT_LIST` URL validation | **Fixed** (`App.tsx` `?.topNav` + `chatsRef`) |
| `BUG-05` | Phase 01 | `apiClient.ts` omits `storageHealthy` | **Fixed** (`apiClient.ts` `ApiHealthInfo`) |
| `BUG-03` | Phase 02 | D1 `writeSnapshotWithD1Batch` missing stale `page_configs` delete | **Fixed** (`sqlStateStore.ts`) |
| `BUG-06` | Phase 02 | Edge multi-isolate cache staleness & non-atomic `nextId` | **Fixed** (`apiEngine.ts` `forceSyncOnRead`) |
| `BUG-07` | Phase 02 | `GET /api/*` auth option when `API_AUTH_TOKEN` is configured | **Fixed** (`apiEngine.ts` `requireAuthForReads`) |
| `BUG-08` | Phase 02 | Unbounded `rateLimitMap` memory growth | **Fixed** (`apiEngine.ts` expired-entry pruning) |
| `BUG-09` | Phase 03 | Standalone page package decoupling | **Fixed** (`src/pages/{entry,trg}/*/Page.tsx` canonical + reverse barrels) |
| `BUG-10` | Phase 04 | Demo clarity & full local verification gate | **Fixed** (`(Demo)` tooltips + `README.md` + `Baseline 12` freeze) |
