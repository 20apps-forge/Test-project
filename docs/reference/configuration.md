# Configuration Reference

Complete key-by-key specification of application, environment, TypeScript, and Cloudflare Pages configuration files.

---

## 1. `src/App.Config.ts` (`GLOBAL_APP_CONFIG`, `schemaVersion: 1`)

### `site` (`SiteConfig`)
| Key | Type | Default | Validation Rule |
| :--- | :--- | :--- | :--- |
| `appName` | `string` | `'Messenger Clone'` | Non-empty trimmed string (`<= 200` chars). |
| `defaultChatId` | `number` | `4` | Safe positive integer (`> 0`). |

### `routing` (`RoutingConfig`)
| Key | Type | Default | Validation Rule |
| :--- | :--- | :--- | :--- |
| `defaultView` | `'chats' \| 'support'` | `'chats'` | `isAppConfigView()`. |
| `activeEntryPageId` | `'facebook-messenger' \| 'instagram-direct' \| 'vid-oxo-01' \| string` | `'facebook-messenger'` | `isProviderEntryPageId()`. |
| `activeTrgPageId` | `'support-help' \| 'support-privacy' \| 'support-account' \| 'windows-light'` | `'windows-light'` | `isTrgRouteId()`. |
| `triggerTargetMap` | `Record<string, TrgRouteId>` | `{ 'privacy-support': 'support-privacy', 'account-help': 'support-account', 'instagram-support': 'support-help', manual: 'windows-light' }` | Plain object; non-empty keys (`<= 200` chars); forbids `__proto__`, `constructor`, `prototype`; values must pass `isTrgRouteId()`. |
| `allowUrlOverride` | `boolean` | `true` | Must be boolean. Controls `?view=...&entry=...&trg=...&chat=...` boot reading plus live `replaceState`/`popstate` URL synchronization (deferred until initial `/api/config` hydration finishes). |
| `autoTrgRouting` | `boolean` | `false` | Must be boolean. Enables one-shot automatic transition from `chats` to `activeTrgPageId`. |
| `autoTrgRoutingDelayMs` | `number` | `5000` | Finite number in `0..120000` (truncated via `Math.trunc`). |

### `popup` (`PopupConfig` — Global Shared Popup & Redirect Runner Defaults + Legacy Fallbacks)
| Key | Type | Default | Validation Rule |
| :--- | :--- | :--- | :--- |
| `enabled` | `boolean` | `true` | Boolean. Master switch disabling `EntryPopup` redirect modals and routing triggers directly when `false` (shown in Admin V2 **`Global App Config` -> `Shared Popup & Redirect Runner`**). |
| `autoShowOnEntry` | `boolean` | `true` | Boolean. Legacy global fallback used only when a page `entryPopup.autoShowOnEntry` override is omitted (`ChatsPage`, `InstagramEntryPage`, & `VidOxo01EntryPage` read their own per-page `entryPopup` setting first). |
| `autoShowDelayMs` | `number` | `2500` | Finite number in `0..120000` (truncated via `Math.trunc`). Legacy global fallback; active per-entry delay is configured inside each Entry Page's `entryPopup.autoShowDelayMs`. |
| `continueLabel` | `string` | `'Continue'` | Non-empty trimmed string (`<= 200` chars; shown in Admin V2 **`Global App Config`**). |
| `cancelLabel` | `string` | `'Cancel'` | Non-empty trimmed string (`<= 200` chars). Shared fallback dismiss button label across `EntryPopup` and per-entry popups (shown in Admin V2 **`Global App Config`**). |
| `showTargetSelector` | `boolean` | `true` | Boolean. Shows target `<select>` inside global `EntryPopup` (shown in Admin V2 **`Global App Config`**). |
| `lockPopup` | `boolean` | `false` | Boolean. 1-click master lock across `EntryPopup`, per-entry popups, and `windowsLight` popups; when `true`, overrides `showCloseIcon`, `showIgnoreButton`, `closeOnBackdropClick`, and `allowEscapeClose` to `false` (shown in Admin V2 **`Global App Config`**). |
| `closeOnBackdropClick` | `boolean` | `false` | Boolean. Opt-in backdrop click dismissal across `EntryPopup`, `ChatsEntryPopup`, and `InstagramEntryPopup` (ignored when `lockPopup: true`; shown in Admin V2 **`Global App Config`**). |
| `backdropBlur` | `boolean` | `true` | Boolean. Toggles `backdrop-blur-[2px]` / `backdrop-blur-xs` overlay blur on entry popup backdrops (shown in Admin V2 **`Global App Config`**). |
| `showCloseIcon` | `boolean` | `true` | Boolean. Toggles top-right `×` close button across `EntryPopup`, `ChatsEntryPopup`, `InstagramEntryPopup`, and `windowsLight` popups (overridden to `false` when `lockPopup: true`; shown in Admin V2 **`Global App Config`**). |
| `showIgnoreButton` | `boolean` | `true` | Boolean. Toggles secondary Cancel / Ignore / Not now button across `EntryPopup`, `ChatsEntryPopup`, `InstagramEntryPopup`, and `windowsLight` popups (overridden to `false` when `lockPopup: true`; shown in Admin V2 **`Global App Config`**). |
| `allowEscapeClose` | `boolean` | `true` | Boolean. Toggles `Escape` key dismissal on popups (overridden to `false` when `lockPopup: true`; shown in Admin V2 **`Global App Config`**). |
| `showOncePerSession` | `boolean` | `false` | Boolean. Opt-in `sessionStorage` (`try/catch`-guarded) per-page flag showing timed auto-popups once per browser session (shown in Admin V2 **`Global App Config`**). |

### `profiles` (`ProfileDefaultsConfig` — Edited via Admin V2 **`Chat & Profile Defaults`**)
| Key | Type | Default | Validation Rule |
| :--- | :--- | :--- | :--- |
| `defaultMode` | `'default' \| 'auto' \| 'builtin'` | `'auto'` | Validated enum. |
| `defaultScope` | `'direct' \| 'all'` | `'all'` | Validated enum. |
| `randomizeOnReload` | `boolean` | `false` | Boolean. When `true`, triggers fresh randomization on page load when no custom server profile batch is persisted. |
| `apiTimeoutMs` | `number` | `3000` | Finite number in `500..60000` (truncated via `Math.trunc`). |

### `pages` (`AppPagesConfig` — Built-in & Dynamically Installed `PAGE_MANIFESTS` Packages)
| Page ID Key | Source (`page.manifest.json` + `page.config.tsx`) | Validated Sections |
| :--- | :--- | :--- |
| `'facebook-messenger'` | `src/pages/entry/ChatsPage/page.manifest.json` & `src/components/entryPages/ChatsPage/page.config.tsx` | `entryPopup` (`enabled: boolean`, `autoShowOnEntry: boolean`, `autoShowDelayMs: 0..120000` + non-empty trimmed strings), `topNav`, `sidebar`, `chatArea`, `infoPanel` (non-empty trimmed strings) |
| `'instagram-direct'` | `src/pages/entry/InstagramEntryPage/page.manifest.json` & `src/components/entryPages/InstagramEntryPage/page.config.tsx` | `entryPopup` (`enabled: boolean`, `autoShowOnEntry: boolean`, `autoShowDelayMs: 0..120000` + non-empty trimmed strings), `inbox`, `thread` (non-empty trimmed strings) |
| `'vid-oxo-01'` | `src/pages/entry/VidOxo01EntryPage/page.manifest.json` & `src/components/entryPages/VidOxo01EntryPage/page.config.tsx` | `theme` (hex/color tokens), `layout` (`contentWidthPercent: 50..100`, `maxWidthPx: 600..2400`, `desktopColumns`/`tabletColumns` `1..6`, `portraitColumns`/`mobileColumns` `1..4`, `cardRadiusPx: 0..24`), `topBar` (`links[]`), `header`, `navBar` (`items[]`), `videoGrid` (`videosPerPage: 1..100`, `videos[]`), `entryPopup` (`enabled`, `autoShowOnEntry`, `autoShowDelayMs: 0..120000` + copy/labels) |
| `'support-center'` | `src/pages/trg/SupportPage/page.manifest.json` & `src/components/trgpages/SupportPage/page.config.tsx` | `header`, `overview` (non-empty trimmed strings) |
| `'windows-light-page'` | `src/pages/trg/windowsLight/page.manifest.json` & `src/components/trgpages/windowsLight/page.config.tsx` | `topBannerPopup` (`enabled: boolean` + strings), `mainDialogPopup` (`enabled: boolean`, `autoShowDelayMs: 0..120000`, `confirmActionFeedback: boolean` + strings), `floatingCardNotice` (`enabled: boolean` + strings), `bottomBarNotice` (strings), `emptyState` (`showReopenButton: boolean` + strings) |
| *Installed packages* | `src/pages/{entry,trg}/<Folder>/page.manifest.json` (synced via `npm run pages:sync` into `PAGE_MANIFESTS`) | Dynamically validated against each manifest's `config` shape via `validateConfigPatchAgainstShape()` & `resolveConfigFromShape()` |

All `site`, `routing`, `popup`, `profiles`, and `pages[pageId]` patches strictly reject unknown keys, `__proto__`/`constructor`/`prototype` keys, non-object sections, invalid primitive types, out-of-range delays/timeouts, blank strings, and over-length strings (`> 200` chars on short labels/keys/titles, `> 2000` chars on longer copy fields -> `400 INVALID_APP_CONFIG`), while resolving valid partial updates cleanly. In Admin Control Center V2 (`admin/`), `site.defaultChatId` and `profiles` are separated into **`System -> Chat & Profile Defaults`**, while `site.appName`, `routing`, and `Shared Popup & Redirect Runner` (`11` shared popup controls: `enabled`, `continueLabel`, `cancelLabel`, `showTargetSelector`, `lockPopup`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showIgnoreButton`, `allowEscapeClose`, `showOncePerSession`) stay in **`System -> Global App Config`**.

---

## 2. Environment Variables (`.env.example` & Runtime)

| Variable | File / Reader | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | `.env.example`, `server.ts` | `3000` | Port bound by Node/Express server (`0.0.0.0`). Not used on Cloudflare Pages. |
| `NODE_ENV` | `package.json` (`start`), `server.ts` | `undefined` (dev) | When `'production'`, skips `vite.middlewares`, disables dev `/manage/`, and serves static `dist/` + SPA fallback. |
| `DISABLE_HMR` | `vite.config.ts` | `'true'` in AI Studio | When `'true'`, disables Vite HMR and file watching (`watch: null`). |
| `TRUST_PROXY` | `server.ts` | `false` | Opt-in Express `trust proxy` setting (`true`/`1`/hop count) when deployed behind a trusted reverse proxy. |
| `DB_DRIVER` | `.env.example`, `src/core/db/nodeDbAdapter.ts` | `'auto'` | Selects Node persistence backend: `auto`, `memory`, `sqlite`, `postgresql`, or `neon`. |
| `SQLITE_PATH` | `.env.example`, `src/core/db/nodeDbAdapter.ts` | `undefined` | Filesystem path for built-in `node:sqlite` database (e.g. `./data/messenger.sqlite`). |
| `DATABASE_URL` | `.env.example`, `nodeDbAdapter.ts`, `functions/api/[[path]].ts` | `undefined` | PostgreSQL or Neon connection string (`postgres://` / `postgresql://`) used on Node or Cloudflare Edge. |
| `PG_SSL` | `.env.example`, `src/core/db/nodeDbAdapter.ts` | `undefined` | Controls TLS for `pg` pools (`'require'`/`'true'`/`'1'` enables verified TLS `{ ssl: true }`; `'no-verify'` enables opt-in `{ ssl: { rejectUnauthorized: false } }` for self-signed certs; `'false'`/`'disable'` disables SSL). |
| `API_AUTH_TOKEN` | `.env.example`, `server.ts`, `functions/api/[[path]].ts` | `undefined` | Shared secret required via `Authorization: Bearer <token>` or `X-API-Key` on `/api/admin/*` routes (constant-time verified with pre-auth per-IP brute-force `429` limiter). |
| `REQUIRE_ADMIN_AUTH` | `.env.example`, `server.ts`, `functions/api/[[path]].ts` | `'true'` in production (`NODE_ENV=production`) | Fails closed with `503 ADMIN_AUTH_NOT_CONFIGURED` on `/api/admin/*` if `API_AUTH_TOKEN` is unset. |
| `ALLOW_UNAUTHENTICATED_ADMIN` | `.env.example`, `server.ts`, `functions/api/[[path]].ts` | `'false'` | Explicit opt-in (`'true'`) to bypass production fail-closed `/api/admin/*` guard when running without `API_AUTH_TOKEN`. |
| `REQUIRE_AUTH_FOR_READS` | `.env.example`, `server.ts`, `functions/api/[[path]].ts` | `'false'` | When `'true'` (and `API_AUTH_TOKEN` is set), requires auth on public `GET` endpoints (except `/api/health`) and forces `Cache-Control: private, no-store` on `GET /api/config`. |
| `FORCE_SYNC_ON_READ` | `.env.example`, `server.ts`, `functions/api/[[path]].ts` | Dynamic (`true` on CF persistent bindings & Node `postgresql`/`neon`; `false` otherwise) | Reloads persisted state before `GET` reads for multi-isolate / multi-instance freshness; set `'true'` or `'false'` to explicitly override runtime default. |
| `CORS_ALLOWED_ORIGIN` | `.env.example`, `server.ts`, `functions/api/[[path]].ts` | `'*'` (or same-origin when `API_AUTH_TOKEN` is set) | Single origin, `*`, or comma-separated allowlist matched dynamically against incoming `Origin` with `Vary: Origin`. |
| `ADMIN_FRAME_ANCESTORS` | `.env.example`, `server.ts`, `vite.config.ts` | `undefined` | Optional space/comma-separated `http:`/`https:` Admin origins allowed to embed the public app in `LivePreviewPane` via `Content-Security-Policy: frame-ancestors 'self' <origins>` (replaces `X-Frame-Options: SAMEORIGIN`). |
| `ENABLE_ADMIN_STATIC` | `server.ts` | `'false'` | When `'true'` in production Node (`NODE_ENV=production`), mounts prebuilt `admin/dist/` at `/admin/` on the Express server. |
| `RATE_LIMIT_MAX_MUTATING_PER_MIN` | `.env.example`, `server.ts`, `functions/api/[[path]].ts` | `'120'` | Max mutating API requests per client IP per 60-second sliding window (`429 RATE_LIMITED`). |
| `CLOUDFLARE_API_TOKEN` | `.env.example`, `scripts/cf-auto-provision.ts` | `undefined` | Cloudflare API token (`D1:Edit`, `R2:Edit`, `Cloudflare Pages:Edit`) enabling build-time idempotent D1 + R2 auto-provisioning during `npm run build` / `npm run cf:build`. |
| `CLOUDFLARE_ACCOUNT_ID` | `.env.example`, `scripts/cf-auto-provision.ts` | `undefined` | 32-character Cloudflare Account ID paired with `CLOUDFLARE_API_TOKEN` for build-time auto-provisioning. |
| `CF_D1_DATABASE_NAME` | `.env.example`, `scripts/cf-auto-provision.ts` | `'messenger-db'` | Target Cloudflare D1 database name created/reused and initialized with `migrations/0001_initial.sql`. |
| `CF_R2_BUCKET_NAME` | `.env.example`, `scripts/cf-auto-provision.ts` | `'messenger-clone-r2'` | Target Cloudflare R2 bucket name created/reused and bound as `APP_R2`. |
| `CF_PAGES_PROJECT_NAME` | `.env.example`, `scripts/cf-auto-provision.ts` | `CF_PAGES_PROJECT` / `CF_PAGES_URL` or `'messenger-clone'` | Cloudflare Pages project name whose active target environment (`production` or `preview` from `CF_PAGES_BRANCH`) receives `d1_databases.DB` and `r2_buckets.APP_R2` bindings safely without wiping inactive-environment `secret_text` secrets. |
| `CF_AUTO_PROVISION_STRICT` | `.env.example`, `scripts/cf-auto-provision.ts` | `'false'` | When `'true'`, fails the build on Cloudflare API provisioning errors; when `'false'` (default), logs a warning and allows the static build to continue. |

---

## 3. Cloudflare Pages & TypeScript Configs

- **`wrangler.toml`:** `name = "messenger-clone"`, `compatibility_date = "2026-11-29"`, `pages_build_output_dir = "dist"`.
- **`public/_routes.json`:** `version: 1`, `include: ["/api/*"]`, `exclude: []`.
- **`public/_headers`:** Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()` on `/*`; `Cache-Control: public, max-age=31536000, immutable` on `/assets/*`; `Cache-Control: public, max-age=86400` on `/src/globalAsset/*` and `/src/pages/*`; `Cache-Control: no-store` on `/api/*`.
- **`.nvmrc` & `.node-version`:** `22` (matches `engines.node: ">=22.12.0"`).
- **`tsconfig.json`:** Target `ES2022`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `@/*` path alias to repo root, `exclude: ["dist", "functions", ".wrangler"]`.
- **`functions/tsconfig.json`:** Target `ES2022`, `lib: ["ES2022"]`, `jsx: "react-jsx"`, `types: ["@cloudflare/workers-types"]`, `strict: true`, excludes `./**/*.test.ts`.
