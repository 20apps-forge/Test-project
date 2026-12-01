# Configuration Reference

Complete key-by-key specification of application, environment, TypeScript, and Cloudflare Pages configuration files.

---

## 1. `src/App.Config.ts` (`GLOBAL_APP_CONFIG`, `schemaVersion: 1`)

### `site` (`SiteConfig`)
| Key | Type | Default | Validation Rule |
| :--- | :--- | :--- | :--- |
| `appName` | `string` | `'Messenger Clone'` | Non-empty trimmed string. |
| `defaultChatId` | `number` | `4` | Safe positive integer (`> 0`). |

### `routing` (`RoutingConfig`)
| Key | Type | Default | Validation Rule |
| :--- | :--- | :--- | :--- |
| `defaultView` | `'chats' \| 'workspace' \| 'support'` | `'chats'` | `isAppConfigView()`. |
| `activeEntryPageId` | `'facebook-messenger' \| 'instagram-direct'` | `'facebook-messenger'` | `isProviderEntryPageId()`. |
| `activeTrgPageId` | `'support-help' \| 'support-privacy' \| 'support-account' \| 'windows-light'` | `'windows-light'` | `isTrgRouteId()`. |
| `triggerTargetMap` | `Record<string, TrgRouteId>` | `{ 'privacy-support': 'support-privacy', 'account-help': 'support-account', 'instagram-support': 'support-help', manual: 'windows-light' }` | Plain object; non-empty keys; forbids `__proto__`, `constructor`, `prototype`; values must pass `isTrgRouteId()`. |
| `allowUrlOverride` | `boolean` | `true` | Must be boolean. Controls `?entry=...&trg=...&view=...` reading at boot. |
| `autoTrgRouting` | `boolean` | `false` | Must be boolean. Enables one-shot automatic transition from `chats` to `activeTrgPageId`. |
| `autoTrgRoutingDelayMs` | `number` | `5000` | Finite number in `0..120000` (truncated via `Math.trunc`). |

### `popup` (`PopupConfig`)
| Key | Type | Default | Validation Rule |
| :--- | :--- | :--- | :--- |
| `enabled` | `boolean` | `true` | Boolean. Disables popup UI and routes triggers directly when `false`. |
| `autoShowOnEntry` | `boolean` | `true` | Boolean. Enables timed `ChatsEntryPopup` on `ChatsPage` mount. |
| `autoShowDelayMs` | `number` | `2500` | Finite number in `0..120000` (truncated via `Math.trunc`). |
| `continueLabel` | `string` | `'Continue'` | Non-empty trimmed string. |
| `showTargetSelector` | `boolean` | `true` | Boolean. Shows target `<select>` inside global `EntryPopup`. |
| `showWorkspaceShortcut` | `boolean` | `true` | Boolean. Shows Workspace button inside global `EntryPopup`. |

### `profiles` (`ProfileDefaultsConfig`)
| Key | Type | Default | Validation Rule |
| :--- | :--- | :--- | :--- |
| `defaultMode` | `'default' \| 'auto' \| 'builtin'` | `'auto'` | Validated enum. |
| `defaultScope` | `'direct' \| 'all'` | `'all'` | Validated enum. |
| `randomizeOnReload` | `boolean` | `true` | Boolean. Triggers fresh randomization on every page load. |
| `apiTimeoutMs` | `number` | `3000` | Finite number in `500..15000` (truncated via `Math.trunc`). |

---

## 2. Environment Variables (`.env.example` & Runtime)

| Variable | File / Reader | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | `.env.example`, `server.ts` | `3000` | Port bound by Node/Express server (`0.0.0.0`). Not used on Cloudflare Pages. |
| `NODE_ENV` | `package.json` (`start`), `server.ts` | `undefined` (dev) | When `'production'`, skips `vite.middlewares` and serves static `dist/` + SPA fallback. |
| `DISABLE_HMR` | `vite.config.ts` | `'true'` in AI Studio | When `'true'`, disables Vite HMR and file watching (`watch: null`). |

---

## 3. Cloudflare Pages & TypeScript Configs

- **`wrangler.toml`:** `name = "messenger-clone"`, `compatibility_date = "2026-11-29"`, `pages_build_output_dir = "dist"`.
- **`public/_routes.json`:** `version: 1`, `include: ["/api/*"]`, `exclude: []`.
- **`public/_headers`:** Sets `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on `/*`; `Cache-Control: public, max-age=31536000, immutable` on `/assets/*`; `Cache-Control: public, max-age=86400` on `/src/globalAsset/*`; `Cache-Control: no-store` on `/api/*`.
- **`.nvmrc` & `.node-version`:** `22` (matches `engines.node: ">=22.12.0"`).
- **`tsconfig.json`:** Target `ES2022`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `@/*` path alias to repo root, `exclude: ["dist", "functions", ".wrangler"]`.
- **`functions/tsconfig.json`:** Target `ES2022`, `lib: ["ES2022"]`, `types: ["@cloudflare/workers-types"]`, `strict: true`, excludes `./**/*.test.ts`.
