# Baseline 63 — Pre-Update Forensic Baseline Freeze (`USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE`)

- **Frozen At:** `2026-12-16`
- **Previous Authoritative Baseline:** `Baseline 62` (`62_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`) — `ADMIN-PANEL-AND-BACKEND-HARDENING-UPDATE` (`4/4` phases completed & verified)
- **Matched Forensic Audit Report:** `notes/036-USER-PORTAL-AND-ADMIN-CONFIG-SYNC-FINAL-FORENSIC-AUDIT-REPORT.md`
- **Target Scope-Locked Track:** `notes/USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE/` (`Phase 01` – `Phase 02`)
- **Workspace Snapshot (Pre-Freeze):** `831` tracked/source/doc files (`18,951,381` bytes, excluding `node_modules/`, `.git/`, `dist/`, `.wrangler/`, `tmp/`, `.playwright-cli/`)
- **Live Verification Gate at Freeze Time:**
  - `npm test`: **`153 / 153` tests PASS (`0` failed)** across `16` test suites (`11.19s`)
  - Live HTTP Schema/Config Parity (`http://localhost:3000`): **`105 / 105` leaf keys** (`0` schema drift across `/api/admin/schema`, `/api/admin/config`, `/api/config`)
  - Live Chromium Playwright (`1440×900` & `390×844`): **`0` console errors, `0` warnings, `0px` horizontal overflow** on `/admin/`, `/`, `/?entry=instagram-direct`, `/?view=support&trg=support-help`, and `/?view=support&trg=windows-light`.

---

## 1. Cryptographic File Integrity Anchors (17 Core Files — SHA-256 Prefix `16` hex)

| File Path | Size (Bytes) | SHA-256 (First 16 Hex) | Planned Track Phase |
| :--- | ---: | :--- | :--- |
| `src/App.tsx` | `22,007` | `6f4fc98af0dbca05` | Phase 01 (`SYNC-03`) |
| `src/App.Config.ts` | `47,144` | `c8df26c3b87b57c2` | Phase 01 (`SYNC-08`) |
| `src/core/apiEngine.ts` | `69,699` | `0e1c030492009eac` | Phase 01 (`SYNC-05`), Phase 02 (`SYNC-09`) |
| `src/pages/entry/ChatsPage/Page.tsx` | `9,186` | `caa6b0298f24e81d` | Phase 01 (`SYNC-01`) |
| `src/pages/entry/InstagramEntryPage/Page.tsx` | `15,811` | `f58fb24098aef8ce` | Phase 01 (`SYNC-01`, `SYNC-03`) |
| `src/components/entryPages/ChatsPage/layout/TopNav.tsx` | `5,426` | `ae379419598f2994` | Phase 01 (`SYNC-02`) |
| `src/pages/trg/windowsLight/Page.tsx` | `14,208` | `c9b5cb48d901fc5f` | Phase 01 (`SYNC-08`) |
| `src/pages/trg/windowsLight/page.manifest.json` | `3,009` | `ff74b17f6355e43a` | Phase 01 (`SYNC-08`) |
| `src/components/trgpages/windowsLight/page.config.tsx` | `6,197` | `add72b12619304dc` | Phase 01 (`SYNC-08`) |
| `src/pages/trg/SupportPage/Page.tsx` | `3,542` | `069ad19a80128dd4` | Frozen / Unchanged |
| `admin/src/App.tsx` | `39,780` | `c397d7d8fc5dc296` | Phase 02 (`SYNC-04`, `SYNC-06`, `SYNC-09`) |
| `admin/src/components/ConfigSection.tsx` | `21,172` | `65c7218b7894df39` | Phase 02 (`SYNC-09`) |
| `admin/src/components/LiveDataSection.tsx` | `34,032` | `b7c17c0688cb76cb` | Phase 02 (`SYNC-04`) |
| `admin/src/components/LivePreviewPane.tsx` | `5,907` | `2a8d7e684063b1b7` | Phase 02 (`SYNC-06`) |
| `admin/src/components/JsonInspectorSection.tsx` | `5,677` | `548b7b0c5abc6b96` | Phase 02 (`SYNC-07`) |
| `admin/src/components/Sidebar.tsx` | `21,283` | `1bdfb32b5f33d48b` | Frozen / Unchanged |
| `server.ts` | `12,492` | `686721b4f4a15d45` | Frozen / Unchanged |

---

## 2. Exact Baseline Match Against Forensic Audit `036`

| Audit ID | Severity | Baseline 63 Ground-Truth Proof | Target Phase |
| :--- | :---: | :--- | :---: |
| `SYNC-01` | **High** | `ChatsPage/Page.tsx:71` & `InstagramEntryPage/Page.tsx:74` use `entryPopup?.enabled ?? popupConfig.enabled`; global `popup.enabled = false` fails to disable timed entry popups (`timedPopupShownDespiteGlobalDisabled: true`). | Phase 01 |
| `SYNC-02` | **Medium** | `ChatsPage/layout/TopNav.tsx:114-118` hardcodes `` `Notifications, ${notificationsCount} unread` `` when `notificationsCount > 0`, ignoring `topNav.notificationsLabel`. | Phase 01 |
| `SYNC-03` | **Medium** | `src/App.tsx:676-683` routes timed entry popup Accept via `resolveTargetByTrigger('manual', appConfig.routing)` (`windows-light`), bypassing `routing.activeTrgPageId` (`support-help`). | Phase 01 |
| `SYNC-04` | **Medium** | `src/App.tsx:283-336` overwrites Admin `LiveDataSection` chat renames/profiles on every reload when `profiles.randomizeOnReload = true`, with zero inline notice in `LiveDataSection.tsx`. | Phase 02 |
| `SYNC-05` | **Medium** | `src/core/apiEngine.ts:1048-1052` skips `applyProfileTransform` on partial `PATCH /api/admin/config { profiles: { randomizeOnReload: false } }`, leaving server `profileConfig.mode === 'default'`. | Phase 01 |
| `SYNC-06` | **Medium** | `admin/src/components/LivePreviewPane.tsx:53` hardcodes `${base}/?_preview_ts=${previewNonce}`, never previewing `InstagramEntryPage`, `SupportPage`, or `windowsLight` automatically. | Phase 02 |
| `SYNC-07` | **Low** | Legacy `popup.autoShowOnEntry` & `popup.autoShowDelayMs` remain writable dead keys in `JsonInspectorSection` (`200 OK`, zero runtime effect). | Phase 02 |
| `SYNC-08` | **Low** | `windowsLight` `bottomBarNotice` lacks an `enabled` toggle (`Page.tsx:418` hardcodes `isOpen={true}`); `TopBannerTrgPopup` & `FloatingCardNoticeModel` do not support `Escape` (`allowEscapeClose`). | Phase 01 |
| `SYNC-09` | **Low** | `site.defaultChatId` accepts non-existent chat IDs (e.g. `999` returns `200 OK`) in `apiEngine.ts` & free number `<Input>` in `ConfigSection.tsx:114-120`. | Phase 02 |
| `SYNC-10` | **Info** | Static boundaries documented (`SupportPage` static `BUILTIN_TRG_ROUTE_METADATA`, Admin-only `tasks`, read-only decorative icons) — intentionally unchanged. | Out of Scope |

---

## 3. Global Non-Negotiable Freeze Rules

1. **Zero Breakage Contract:** Public pages under `src/` remain 100% read-only and config-driven; Admin V2 (`admin/`) maintains zero imports from root `src/`, `--radius: 0rem`, zero shadows, and light/dark parity; `/manage/` remains strictly dev-only and untouched.
2. **Strict Phase Scope Lock:** Each phase may ONLY modify files listed in its `Allowed Files` table in `notes/USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE/001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md` & `002-PHASE-ROADMAP.md`.
3. **Mandatory Verification Gate Per Phase:** After every phase, run `npm run pages:sync` (if any manifest changed), `npm test`, `npm run lint`, `npm run build`, and `npm run cf:build:all`, plus live HTTP/Playwright verification, then update `003`, `004`, `005`, and `MEMORY.md`.
