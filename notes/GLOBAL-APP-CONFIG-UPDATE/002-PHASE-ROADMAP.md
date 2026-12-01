# 002 — Phase Roadmap & Strict Scope Locks: Global App Config & Unique Page IDs

**Target Architecture:** One compact, user-friendly, 100% JSON-serializable **`src/App.Config.ts`** file serving as Single Source of Truth for website boot, entry/target routing, popup triggers, and profile defaults — structured so a Database (PostgreSQL / Firestore / SQLite) can drop in later by reading/writing the exact same JSON schema via `/api/config`.

---

## Phase Overview

| Phase | Goal | Primary Files Touched | Out-of-Scope Protected Areas |
| :--- | :--- | :--- | :--- |
| **Phase 01** | Unique Page IDs on all `entryPages/` & `trgpages/` + Central `src/App.Config.ts` + Validator + Unit Tests | `src/entryPages/{WorkspacePage,index}.ts(x)`, `src/trgpages/{SupportPage,index}.ts(x)`, `src/App.Config.ts`, `src/App.Config.test.ts` | Zero changes to UI visuals, CSS, `server.ts`, `App.tsx`, `runner/`, `trgCore/`, `workspaceStore.ts` |
| **Phase 02** | Wire Single-Source Routing (`core/config`, `runner/`, `trgCore/`) + Create `TrgPageRenderer` | `src/core/config.ts`, `src/runner/{entryRouting,entryPopup}.tsx`, `src/trgCore/{trgRouting.ts,TrgPageRenderer.tsx}`, `src/runner/entryRouting.test.ts`, `src/trgCore/trgRouting.test.ts` | Zero changes to `ChatsPage` UI/CSS, `InstagramEntryPage` UI/CSS, `WorkspacePage` UI, `server.ts` |
| **Phase 03** | Database-Ready `/api/config` (`GET`/`PATCH`) + `App.tsx` Config Hydration + `TrgPageRenderer` Integration + Optional URL Override | `server.ts`, `server.test.ts`, `src/core/apiClient.ts`, `src/App.tsx` | Zero changes to `ChatsPage` UI/CSS, `SupportPage` UI, `WorkspacePage` UI, `src/data/*` |
| **Phase 04** | Full Verification, Live Playwright E2E (Config Routing + Popup + Reload + Responsive) & Docs Sync | `notes/**`, `project/**`, `docs/**` | `0` application code edits unless Playwright catches a Phase 01–03 defect |

---

## Phase 01 — Unique Page ID Registry & Central `src/App.Config.ts`

### Exact Scope Lock (Allowed Files ONLY)
- **Modify:**
  - `/src/entryPages/WorkspacePage.tsx` — export `WORKSPACE_ENTRY_PAGE_ID = 'workspace-control' as const` (1 line; zero UI/logic change)
  - `/src/entryPages/index.ts` — re-export `WORKSPACE_ENTRY_PAGE_ID`
  - `/src/trgpages/SupportPage.tsx` — export `SUPPORT_TRG_PAGE_ID = 'support-center' as const` (1 line; zero UI/logic change)
  - `/src/trgpages/index.ts` — re-export `SUPPORT_TRG_PAGE_ID`
- **Create:**
  - `/src/App.Config.ts`:
    - Clean, compact top-level editable config variables:
      - `APP_CONFIG_SCHEMA_VERSION = 1`
      - `SITE_CONFIG` (`appName`, `defaultChatId`)
      - `ROUTING_CONFIG` (`defaultView`, `activeEntryPageId`, `activeTrgPageId`, `triggerTargetMap`, `allowUrlOverride`)
      - `POPUP_CONFIG` (`enabled`, `continueLabel`, `showTargetSelector`, `showWorkspaceShortcut`)
      - `PROFILE_CONFIG_DEFAULTS` (`defaultMode`, `defaultScope`, `randomizeOnReload`, `apiTimeoutMs`)
    - Unified `GLOBAL_APP_CONFIG: GlobalAppConfig` (100% JSON-serializable, zero functions/JSX)
    - Complete `REGISTERED_ENTRY_PAGE_IDS` & `REGISTERED_TRG_PAGE_IDS` sets
    - Pure database-ready merger/validator `resolveGlobalAppConfig(override?: PartialGlobalAppConfig | null): GlobalAppConfig` (rejects invalid Page IDs/modes/views and safely falls back to `GLOBAL_APP_CONFIG`)
  - `/src/App.Config.test.ts` — unit tests for Page ID uniqueness (zero collisions across `entryPages` & `trgpages`), JSON round-trip serializability, and safe DB-override validation/fallback.
- **Forbidden:** Do NOT edit `App.tsx`, `server.ts`, `src/runner/*`, `src/trgCore/*`, `src/core/*`, `src/components/*`, or `src/index.css`.

---

## Phase 02 — Single-Source Routing Wiring & `TrgPageRenderer`

### Exact Scope Lock (Allowed Files ONLY)
- **Modify:**
  - `/src/core/config.ts` — derive `APP_CONFIG` (`appName`, `defaultChatId`, `defaultView`) from `GLOBAL_APP_CONFIG` (preserving exported symbol `APP_CONFIG` & types for backward compatibility).
  - `/src/runner/entryRouting.tsx` — source `ACTIVE_ENTRY_PAGE_ID` from `GLOBAL_APP_CONFIG.routing.activeEntryPageId`; keep `ENTRY_PAGE_REGISTRY` backward compatible and export `ALL_ENTRY_PAGE_IDS` including `WORKSPACE_ENTRY_PAGE_ID`.
  - `/src/trgCore/trgRouting.ts` — source `ACTIVE_TRG_PAGE_ID` and `resolveTargetByTrigger()` lookup from `GLOBAL_APP_CONFIG.routing` (with optional config parameter so runtime DB overrides work cleanly), and include `componentPageId: SUPPORT_TRG_PAGE_ID` in `TrgPageConfig`.
  - `/src/runner/entryPopup.tsx` — source `continueLabel`, `showTargetSelector`, `showWorkspaceShortcut`, and `enabled` from `GLOBAL_APP_CONFIG.popup` (with optional runtime config override).
  - `/src/runner/entryRouting.test.ts` & `/src/trgCore/trgRouting.test.ts` — verify config-driven routing and trigger mapping.
- **Create:**
  - `/src/trgCore/TrgPageRenderer.tsx` — dynamic target renderer switching on `TrgPageConfig.componentPageId` (currently `SUPPORT_TRG_PAGE_ID -> <SupportPage />`, ready for any future `src/trgpages/*` pages).
- **Forbidden:** Do NOT edit UI styling/CSS, `server.ts`, `App.tsx`, or `WorkspacePage.tsx` UI.

---

## Phase 03 — Database-Ready `/api/config` & `App.tsx` Runtime Hydration

### Exact Scope Lock (Allowed Files ONLY)
- **Modify:**
  - `/server.ts` — seed in-memory `appConfig: GlobalAppConfig` from `resolveGlobalAppConfig(GLOBAL_APP_CONFIG)`, read `randomUserTimeoutMs` default from `appConfig.profiles.apiTimeoutMs`, expose `GET /api/config` and `PATCH /api/config` (validating via `resolveGlobalAppConfig` + strict `400 INVALID_APP_CONFIG` on invalid top-level payload/unknown IDs).
  - `/src/core/apiClient.ts` — add `fetchAppConfig()` and `updateAppConfig()`.
  - `/src/App.tsx`:
    - Swap hardcoded `<SupportPage />` to `<TrgPageRenderer />`.
    - Read boot profile defaults (`defaultMode`, `defaultScope`, `randomizeOnReload`) from `GLOBAL_APP_CONFIG.profiles`.
    - Optionally apply URL query override (`?entry=<id>&trg=<id>`) ONLY when `appConfig.routing.allowUrlOverride` is `true` and validated against registered IDs.
    - Hydrate runtime `appConfig` from `GET /api/config` on mount (safe fallback to local `GLOBAL_APP_CONFIG` if offline).
  - `/server.test.ts` — add integration tests for `GET /api/config`, `PATCH /api/config` persistence, and `400` validation.
- **Forbidden:** Zero UI/CSS edits to `ChatsPage`, `InstagramEntryPage`, `SupportPage`, or `WorkspacePage`.

---

## Phase 04 — End-to-End Verification & Documentation Sync

### Exact Scope Lock
- Run full test suite (`tsx --test`), `npm run lint` (`tsc --noEmit`), `npm run build`, and live Playwright verification (`1440x900`, `900x760`, `390x844`) checking default config boot, `?entry=instagram-direct` override, popup trigger routing, `GET/PATCH /api/config`, `overflowX: 0`, and `0` console errors.
- Sync `notes/`, `project/`, and `docs/`.
