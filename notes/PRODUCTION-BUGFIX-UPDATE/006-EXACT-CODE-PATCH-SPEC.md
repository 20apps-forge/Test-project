# 006 — Exact Code Patch Specification (`Phase 01` – `Phase 04`)

---

## Phase 01 — Exact Patches (`BUG-01`, `BUG-02`, `BUG-04`, `BUG-05`)

### 1. `src/entryPages/InstagramEntryPage.tsx` (`BUG-01`)
```ts
// Add to InstagramEntryPageProps:
disableAutoPopup?: boolean;

// Destructure with default = false, and guard useEffect:
useEffect(() => {
  if (disableAutoPopup || !popupConfig.enabled || !popupConfig.autoShowOnEntry) {
    setIsTimedPopupOpen(false);
    return;
  }
  ...
}, [disableAutoPopup, popupConfig.enabled, popupConfig.autoShowOnEntry, popupConfig.autoShowDelayMs, isTimedPopupOpen]);
```

### 2. `src/trgpages/SupportPage.tsx` (`BUG-02`)
```ts
const PAGE_ICON: Record<string, typeof LifeBuoy> = {
  'support-help': LifeBuoy,
  'support-privacy': ShieldCheck,
  'support-account': Wrench,
  'windows-light': Monitor,
};
...
const Icon = PAGE_ICON[targetRouteMeta.id] ?? LifeBuoy;
```

### 3. `src/App.tsx` (`BUG-04`)
```ts
// Line 660: safe optional chaining
config={appConfig.pages?.[ENTRY_PAGE_IDS.chats]?.topNav}
```
And in `handlePopState`, validate `?chat=` against `state.chats` (via ref) rather than static `CHAT_LIST`.

### 4. `src/core/apiClient.ts` (`BUG-05`)
```ts
export interface ApiHealthInfo {
  ok: boolean;
  service: string;
  runtime: string;
  storageMode?: string;
  storageHealthy?: boolean;
  timestamp: string;
}
```
Update `formatRuntimeDisplay()` to check `health.storageHealthy === false` and surface degraded storage status clearly.

---

## Phase 02 — Exact Patches (`BUG-03`, `BUG-06`, `BUG-07`, `BUG-08`)
- `src/core/db/sqlStateStore.ts`: Add `DELETE FROM page_configs WHERE page_id NOT IN (...)` inside `writeSnapshotWithD1Batch()`.
- `src/core/apiEngine.ts`:
  - Prune expired entries in `rateLimitMap` when map size exceeds threshold.
  - Ensure `syncFromPersistence(true)` refreshes before mutating writes, and optionally enforce `API_AUTH_TOKEN` on `GET /api/*` when `REQUIRE_AUTH_FOR_READS` is enabled (preserving backward compatibility with existing tests).

---

## Phase 03 — Standalone Page Package Decoupling (`BUG-09`)
- Reverse re-exports so canonical component implementations live inside `src/pages/{entry,trg}/<Page>/` and legacy `src/entryPages/` + `src/trgpages/` paths remain thin compatibility barrels.

---

## Phase 04 — Demo Clarity & Final Freeze (`DEMO-01`–`DEMO-05`, `BUG-10`)
- Add clear `(Demo)` `title` / `aria-label` attributes on simulated call/composer/tab buttons and update `README.md` + `Baseline 12`.
