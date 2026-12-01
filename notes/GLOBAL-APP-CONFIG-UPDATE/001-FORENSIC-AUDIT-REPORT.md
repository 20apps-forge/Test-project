# 001 — Forensic Audit Report: Unique Page IDs & Global `src/App.Config.ts`

**Audit Date:** `2026-12-01`  
**Audited Baseline:** Post-`ChatsPage` Visual Polish + Auto-Randomize Reload + `USA-GIRLS-PROFILE-UPDATE` (`29/29` tests green, `tsc --noEmit` `0` errors, `vite build` green)  
**Source Modifications During Audit:** `0` (read-only inspection)

---

## 1. Unique Page ID Audit (`src/entryPages/` & `src/trgpages/`)

| Folder | File | Current Exported Page ID | Registered in Router? | Forensic Verdict |
| :--- | :--- | :--- | :--- | :--- |
| `src/entryPages/` | `ChatsPage.tsx` | `CHATS_ENTRY_PAGE_ID = 'facebook-messenger'` | Yes (`ENTRY_PAGE_REGISTRY`) | **Pass** |
| `src/entryPages/` | `InstagramEntryPage.tsx` | `INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'` | Yes (`ENTRY_PAGE_REGISTRY`) | **Pass** |
| `src/entryPages/` | `WorkspacePage.tsx` | **None** | No (hardcoded `activeView === 'workspace'` in `src/App.tsx:306`) | **Gap #1** — Needs `WORKSPACE_ENTRY_PAGE_ID = 'workspace-control'` |
| `src/trgpages/` | `SupportPage.tsx` | **None** (`TrgPageId` variants defined separately in `src/trgCore/trgRouting.ts`) | Indirect (`'support-help'`, `'support-privacy'`, `'support-account'` all map to hardcoded `<SupportPage />` in `src/App.tsx:338`) | **Gap #2** — Needs `SUPPORT_TRG_PAGE_ID = 'support-center'` + dynamic `TrgPageRenderer` |

---

## 2. Scattered Configuration Touchpoints (Current State)

Configuration values that control website boot, routing, popup behavior, and profile generation are currently split across **6 separate files**:

1. **`src/core/config.ts` (lines 14–18):**
   - `APP_CONFIG = { appName: 'Messenger Clone', defaultChatId: 4, defaultView: 'chats' }`
2. **`src/runner/entryRouting.tsx` (line 23):**
   - `export const ACTIVE_ENTRY_PAGE_ID: EntryPageId = CHATS_ENTRY_PAGE_ID;`
3. **`src/trgCore/trgRouting.ts` (lines 23, 121–132):**
   - `export const ACTIVE_TRG_PAGE_ID: TrgPageId = 'support-help';`
   - Hardcoded `switch (sourceTrigger)` mapping `'privacy-support' -> 'support-privacy'`, `'account-help' -> 'support-account'`, default `ACTIVE_TRG_PAGE_ID`.
4. **`src/runner/entryPopup.tsx` (lines 37–39):**
   - Hardcoded `continueLabel: 'Continue'`, `showTargetSelector: true`, `showWorkspaceShortcut: true`.
5. **`src/App.tsx` (lines 49–64, 91–102):**
   - Hardcoded reload randomization (`mode: 'auto'`, `scope: 'all'`, always randomizing on boot/reload).
   - Hardcoded `<SupportPage />` render branch instead of a `TrgPageRenderer`.
6. **`server.ts` (lines 45, 86):**
   - Hardcoded `DEFAULT_RANDOMUSER_TIMEOUT_MS = 3000`.
   - No `GET /api/config` or `PATCH /api/config` endpoint for Database-ready runtime config hydration/updates.

---

## 3. Architectural Gaps & Risks Identified

- **Gap #3 — No Single Source of Truth:** Changing the default entry page, target page, popup trigger routing, or profile reload mode currently requires editing 3–5 different files.
- **Gap #4 — No Dynamic Target Renderer (`TrgPageRenderer`):** `EntryPageRenderer` exists for `src/entryPages/`, but `src/trgpages/` lacks an equivalent `TrgPageRenderer`, preventing new target page files from routing purely via `App.Config` Page IDs.
- **Gap #5 — No Database-Ready JSON Schema & Validator:** Config values are not consolidated into a versioned, 100% JSON-serializable object (`schemaVersion`, `site`, `routing`, `popup`, `profiles`) with a pure validator/merger (`resolveGlobalAppConfig`) that safely absorbs future SQL/NoSQL database rows without breaking routing on malformed or stale DB fields.
- **Gap #6 — Extension Choice (`src/App.Config.ts` vs `.js`/`.jsx`):** Because `tsconfig.json` and `tsx --test` run strict TypeScript across both client (`src/`) and backend (`server.ts`), `src/App.Config.ts` guarantees compile-time validation of Page IDs while keeping zero JSX and 100% JSON-serializable runtime exports.
