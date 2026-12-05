# Technical FAQ

**Q: Why is there both `server.ts` and `functions/api/[[path]].ts`?**  
A: `server.ts` hosts local Express development (`vite.middlewares`) and optional standalone Node production serving (`npm start`), while `functions/api/[[path]].ts` deploys the identical `/api/*` logic edge-side on Cloudflare Pages Functions. Both delegate to `createApiEngine()` in `src/core/apiEngine.ts`.

**Q: Where is application state persisted?**  
A: By default (with zero `.env` or Cloudflare bindings), state lives in memory inside the active `createApiEngine()` instance and seeds from `src/data/mockChats.ts`, `src/core/config.ts`, and `src/App.Config.ts`. When configured via `.env` on Node.js (`DB_DRIVER=sqlite|postgresql|neon`, `SQLITE_PATH`, `DATABASE_URL`) or Cloudflare Pages bindings (`DB` D1, `APP_R2` R2, `DATABASE_URL` Neon, or `APP_STATE_KV` KV — or auto-provisioned at build time via `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`), all `7` tables and snapshots persist durably across restarts and Worker isolates.

**Q: Why do `vite`, `@vitejs/plugin-react`, and `tailwindcss` live under `dependencies` instead of `devDependencies`?**  
A: So build environments (including Cloudflare Pages build images or container builders running `npm run build`) always retain Vite and Tailwind CSS even if devDependencies are pruned earlier.

**Q: Does `autoTrgRouting: true` trap users when they click `Back` from a target page?**  
A: No. `src/App.tsx` tracks auto-routing with `hasAutoRoutedRef` (`useRef(false)`), firing only once per browser session load. Returning via **Back** or `Escape` stays on Chats.

**Q: How do I override the `windowsLight` background without modifying TypeScript code?**  
A: Place `bg.webp`, `bg.avif`, `bg.png`, `bg.jpg`, `bg.jpeg`, `bg.gif`, or `bg.svg` inside `src/globalAsset/trgpages/windowsLight/` or `src/globalAsset/trgpages/windowsLight/photos/`, then rebuild (`npm run build`). Vite copies it into `dist/src/globalAsset/...` and `resolveWindowsLightBackground()` prioritizes it automatically over the remote fallback URL.
