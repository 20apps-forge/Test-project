# 001 — Scope Lock & Fix Plan (`ADMIN-V2-SESSION-PERSISTENCE-UPDATE`)

- **Date:** `2026-12-15`
- **Root Cause Verified (`admin/src/App.tsx:94–96`):**
  `App.tsx` stored `connected` (`false`) and `authToken` (`''`) strictly in ephemeral React state and never saved or restored the active admin session across reloads. Every browser refresh reset `connected` to `false` and forced re-authentication via `AuthGate`.

---

## 1. Fix Design (Secure `sessionStorage` Session Persistence)
1. **`admin/src/api.ts`:** Add `SavedAdminSession` interface and `try/catch`-guarded helpers (`loadSavedAdminSession`, `saveAdminSession`, `clearAdminSession`) using `window.sessionStorage` (`'admin-v2-session'`), validating `isValidHttpBaseUrl()` and string `authToken` cleanly (returning `null` on missing/corrupt/restricted storage).
2. **`admin/src/App.tsx`:**
   - Read saved session once on mount; if present, run automatic `applySnapshot(saved.apiBaseUrl, saved.authToken)` while displaying a zero-flash restoring state.
   - Persist session via `saveAdminSession(normalized, token)` on successful `handleConnect`.
   - Clear saved session via `clearAdminSession()` on explicit `handleDisconnect` AND whenever auto-restore fails with HTTP `401`/`403` (expired/revoked token), surfacing a clear error in `AuthGate`.
3. **`admin/src/components/AuthGate.tsx`:** Support optional `initialError?: string | null` and `restoring?: boolean` (with a `Cancel` action) for smooth reload UX.
4. **Rebuild & Regression Tests:** Rebuild `admin/dist/*` via `npm run build:admin` and add unit/contract + `sessionStorage` roundtrip tests in `scripts/adminApp.test.ts`.

---

## 2. Strict Scope Lock

### Allowed Files ONLY
- `admin/src/api.ts`
- `admin/src/App.tsx`
- `admin/src/components/AuthGate.tsx`
- `admin/dist/*` *(rebuilt via `npm run build:admin`)*
- `scripts/adminApp.test.ts`
- `notes/ADMIN-V2-SESSION-PERSISTENCE-UPDATE/*`, `notes/{MANIFEST,003-PHASE-COMPLETION-LOG}.md`, `project/changelog/phase-and-update-logs.md`, `project/modules/data-and-testing.md`, `/MEMORY.md`

### Forbidden Files (Zero Edits)
- Public `src/**`, `functions/**`, `server.ts`, `manage/**`
