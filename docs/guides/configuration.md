# Configuration Guide

Runtime behavior across `messenger-clone` is controlled by a single JSON-serializable object (`GLOBAL_APP_CONFIG`) defined in `src/App.Config.ts` (`schemaVersion: 1`).

---

## 1. Precedence Order (Boot -> URL -> Backend Hydration)

1. **Compile-Time Defaults (`src/App.Config.ts`):** `createBootWorkspaceState()` reads `GLOBAL_APP_CONFIG` synchronously at `t=0ms`.
2. **URL Query Overrides (`?entry=...&trg=...&view=...`):** When `ROUTING_CONFIG.allowUrlOverride` is `true`, `readUrlRoutingOverrides()` in `src/App.tsx` checks URL query parameters using strict type guards (`isProviderEntryPageId`, `isTrgRouteId`, `isAppConfigView`):
   - `?entry=facebook-messenger` or `?entry=instagram-direct`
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

## 3. Timed `ChatsEntryPopup` & Global `EntryPopup` Controls

- `POPUP_CONFIG.enabled` (`true`): Master switch. When `false`, clicking a popup trigger navigates directly to the resolved target page without opening `EntryPopup`.
- `POPUP_CONFIG.autoShowOnEntry` (`true`) & `POPUP_CONFIG.autoShowDelayMs` (`2500`): Controls when `ChatsPage` displays its timed `ChatsEntryPopup` overlay. Outside backdrop clicks do **not** dismiss `ChatsEntryPopup`; only `Accept`, `Ignore`, `×`, or `Escape` dismiss/route it.
- `POPUP_CONFIG.showTargetSelector` / `continueLabel`: Customize controls inside `src/runner/entryPopup.tsx`.

---

## 4. Runtime Configuration Updates (`PATCH /api/admin/config`)

Public `PATCH /api/config` is blocked (`403 ADMIN_ONLY`). Send partial updates to `/api/admin/config` with `Authorization: Bearer <API_AUTH_TOKEN>` (or use the standalone Admin Control Center V2 in `admin/`):

```bash
curl -sS -X PATCH http://127.0.0.1:3000/api/admin/config \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_API_AUTH_TOKEN' \
  -d '{"routing":{"autoTrgRouting":true,"autoTrgRoutingDelayMs":1500},"pages":{"windows-light-page":{"mainDialogPopup":{"headerTitle":"Custom Help Desk"}}}}'
```

Each installed page also owns an independent pure-JSON `page.config.ts` / `page.manifest.json` config (`CHATS_PAGE_CONFIG`, `INSTAGRAM_PAGE_CONFIG`, `SUPPORT_PAGE_CONFIG`, `WINDOWS_LIGHT_PAGE_CONFIG`) consumed optionally via `appConfig.pages` with automatic 1:1 component fallbacks. Invalid section names, invalid page/route IDs, unknown nested fields, empty strings, prototype-pollution keys (`__proto__`, `constructor`, `prototype`), or out-of-range delays/timeouts (`autoShowDelayMs` outside `0..120000`, `apiTimeoutMs` outside `500..60000`) are rejected with HTTP `400` `INVALID_APP_CONFIG`.
