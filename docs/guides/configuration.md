# Configuration Guide

Runtime behavior across `messenger-clone` is controlled by a single JSON-serializable object (`GLOBAL_APP_CONFIG`) defined in `src/App.Config.ts` (`schemaVersion: 1`).

---

## 1. Precedence Order (Boot -> URL -> Backend Hydration)

1. **Compile-Time Defaults (`src/App.Config.ts`):** `createBootWorkspaceState()` reads `GLOBAL_APP_CONFIG` synchronously at `t=0ms`.
2. **URL Query Overrides (`?entry=...&trg=...&view=...`):** When `ROUTING_CONFIG.allowUrlOverride` is `true`, `readUrlRoutingOverrides()` in `src/App.tsx` checks URL query parameters using strict type guards (`isProviderEntryPageId`, `isTrgRouteId`, `isAppConfigView`):
   - `?entry=facebook-messenger`, `?entry=instagram-direct`, or `?entry=vid-oxo-01`
   - `?trg=windows-light` | `support-help` | `support-privacy` | `support-account`
   - `?view=chats` | `support`
   - `?chat=<id>` (valid chat ID)
3. **Runtime API Hydration (`GET /api/config`):** On mount, `App.tsx` fetches `/api/config`, validates via `resolveGlobalAppConfig(configRes.data.config, GLOBAL_APP_CONFIG)`, syncs `appConfig.site.appName` to `document.title`, and applies server routing values **only where URL query overrides were not supplied**.

---

## 2. Enabling Timed Auto Target Routing (`autoTrgRouting`)

Inside `src/App.Config.ts` (or dynamically via `PATCH /api/admin/config` / Admin Control Center V2):

```ts
export const ROUTING_CONFIG: RoutingConfig = {
  // ...
  activeTrgPageId: TRG_ROUTE_IDS.windowsLight,
  autoTrgRouting: true,         // default: false
  autoTrgRoutingDelayMs: 5000,  // valid bounds: 0..120000 ms
};
```

Behavior implemented in `src/App.tsx`:
- When `autoTrgRouting === true` and `activeView === 'chats'`, a single one-shot timer (`hasAutoRoutedRef`) waits `autoTrgRoutingDelayMs`, closes `EntryPopup`, sets `activeTrgPageId`, and navigates to `activeView: 'support'`.
- Returning to Chats via the target page's **Back** control or `Escape` does **not** re-trigger the auto-route timer during the same session.

---

## 3. Hybrid Global & Per-Page Popup Controls

- **Global Shared Popup UX (`POPUP_CONFIG`, edited under Admin V2 `System -> Global App Config` -> `Shared Popup & Redirect Runner`):** Controls `enabled` (`true`), `continueLabel` (`'Continue'`), `cancelLabel` (`'Cancel'`), `showTargetSelector` (`true`), `closeOnBackdropClick` (`false`), `backdropBlur` (`true`), `showCloseIcon` (`true`), and `showOncePerSession` (`false`). When `enabled === false`, clicking a popup trigger navigates directly to the resolved target page without opening `EntryPopup`. `Escape` and explicit dismiss buttons always remain active.
- **Per-Entry Timed Popups (`appConfig.pages['facebook-messenger' | 'instagram-direct' | 'vid-oxo-01'].entryPopup`):** Each Entry Page independently owns `enabled` (`true`), `autoShowOnEntry` (`true`), and `autoShowDelayMs` (`2500`, `0..120000`) plus copy strings (falling back safely to `POPUP_CONFIG` only if omitted, and suppressed automatically when `routing.autoTrgRouting` is enabled). When `popup.showOncePerSession` is `true`, each entry page records a `try/catch`-guarded `sessionStorage` flag once shown.
- **Per-Target `windowsLight` Popups (`appConfig.pages['windows-light-page']`):** Independently configures `topBannerPopup.enabled`, `mainDialogPopup.{enabled, autoShowDelayMs, confirmActionFeedback}`, `floatingCardNotice.enabled`, and `emptyState.showReopenButton`, while respecting global `popup.showCloseIcon` across its popup surfaces.

---

## 4. Runtime Configuration Updates (`PATCH /api/admin/config`)

Public `PATCH /api/config` is blocked (`403 ADMIN_ONLY`). Send partial updates to `/api/admin/config` with `Authorization: Bearer <API_AUTH_TOKEN>` (or use the standalone Admin Control Center V2 in `admin/`):

```bash
curl -sS -X PATCH http://127.0.0.1:3000/api/admin/config \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_API_AUTH_TOKEN' \
  -d '{"routing":{"autoTrgRouting":true,"autoTrgRoutingDelayMs":1500},"pages":{"windows-light-page":{"mainDialogPopup":{"headerTitle":"Custom Help Desk"}}}}'
```

Each installed page also owns an independent pure-JSON `page.config.ts` / `page.manifest.json` config (`CHATS_PAGE_CONFIG`, `INSTAGRAM_PAGE_CONFIG`, `VID_OXO_01_PAGE_CONFIG`, `SUPPORT_PAGE_CONFIG`, `WINDOWS_LIGHT_PAGE_CONFIG`) consumed optionally via `appConfig.pages` with automatic 1:1 component fallbacks. Invalid section names, invalid page/route IDs, unknown nested fields, empty strings, prototype-pollution keys (`__proto__`, `constructor`, `prototype`), or out-of-range delays/timeouts (`autoShowDelayMs` outside `0..120000`, `apiTimeoutMs` outside `500..60000`) are rejected with HTTP `400` `INVALID_APP_CONFIG`.
