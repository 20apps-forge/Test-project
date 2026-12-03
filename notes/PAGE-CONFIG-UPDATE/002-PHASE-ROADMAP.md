# 002 — A–Z Scope-Locked Phase Roadmap (`PAGE-CONFIG-UPDATE`)

**Anchored Baseline:** [`../BASELINE/06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md`](../BASELINE/06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md)  
**Total Phases:** `4` sequential, independently verifiable phases (`Phase 01` -> `Phase 04`).

---

## Strict Untouched-Feature Contract (Applies to Every Phase)
Across **all 4 phases**, existing visual appearance, layout breakpoints, CSS rules, color tokens, routing defaults, popup behavior (`ChatsEntryPopup` timing & backdrop lock), `WorkspacePage` non-modal design (`AGENTS.md` Rule 2.1), `apiEngine.ts` endpoints, and Cloudflare Pages & Functions compatibility MUST remain **100% intact**.

---

## Phase Breakdown & Exact Per-Phase Scope Locks

### Phase 01 — Per-Page `page.config.tsx` Modules & Barrel Exports (Zero UI/Behavior Change)
- **Fixes Audit Findings:** `PC-01`, partial `PC-02`, partial `PC-03`, `PC-05` (pure JSON enforcement).
- **Exact Scope Lock (Allow-Listed Files ONLY):**
  - **Create:**
    - `/src/components/entryPages/ChatsPage/page.config.tsx`
    - `/src/components/entryPages/InstagramEntryPage/page.config.tsx`
    - `/src/components/entryPages/WorkspacePage/page.config.tsx`
    - `/src/components/trgpages/SupportPage/page.config.tsx`
    - `/src/components/trgpages/windowsLight/page.config.tsx`
  - **Update (exports + unit tests only):**
    - `/src/components/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/index.ts`
    - `/src/components/trgpages/{SupportPage,windowsLight}/index.ts`
    - `/src/App.Config.test.ts` (or dedicated per-page tests verifying 100% `JSON.stringify`/`JSON.parse` roundtrip, 1:1 default string parity, and zero React/JSX/DOM imports).
- **Explicitly Untouched:** All `.tsx` UI views/popups, `src/App.Config.ts`, `src/App.tsx`, `src/core/*`, `functions/*`, `server.ts`, `package.json`.
- **Exit Gate:** `npm run lint`, `npm test` (existing `44` + new `page.config` tests), `npm run cf:build`, `compile_applet`, `lint_applet`.

### Phase 02 — Link `page.config.tsx` into `src/App.Config.ts` + Validator & Edge Build Parity
- **Fixes Audit Findings:** `PC-04`, `PC-05`.
- **Exact Scope Lock (Allow-Listed Files ONLY):**
  - **Modify:**
    - `/src/App.Config.ts` (import all 5 pure-data `page.config` modules, add `pages: AppPagesConfig` to `GlobalAppConfig` & `GLOBAL_APP_CONFIG`, add `'pages'` to `ALLOWED_TOP_LEVEL_KEYS`, extend `resolveGlobalAppConfig()` & `validateAppConfigPatch()` with deep safe per-page validation & `__proto__`/empty-string rejection).
    - `/functions/tsconfig.json` (ONLY if needed so `tsc -p functions/tsconfig.json --noEmit` resolves extensionless `.tsx` data modules cleanly with `0` JSX/React runtime emissions).
    - `/src/App.Config.test.ts`, `/server.test.ts`, `/functions/api/cloudflareApi.test.ts` (`GET/PATCH /api/config` per-page override + invalid page patch `400` + Cloudflare KV cross-isolate persistence tests).
- **Explicitly Untouched:** All UI components (`src/entryPages/*`, `src/trgpages/*`, `src/components/*`), `src/App.tsx`, `package.json`, `wrangler.toml`.
- **Exit Gate:** `npm run lint` (0 errors in BOTH `tsconfig.json` and `functions/tsconfig.json`), `npm test`, `npm run cf:build` (verify `0` `node:` imports and `0` React/JSX leaks in `.wrangler/functions-dist/index.js`), `compile_applet`, `lint_applet`.

### Phase 03 — Non-Breaking UI Consumption & Optional Props Wiring (100% Visual Parity)
- **Fixes Audit Findings:** Remainder of `PC-02`, `PC-03`, and `PC-06`.
- **Exact Scope Lock (Allow-Listed Files ONLY):**
  - **Modify:**
    - `/src/components/entryPages/ChatsPage/{entryPopup.tsx,layout/TopNav.tsx,sections/ChatSidebar.tsx,sections/ChatArea.tsx,sections/ChatComposer.tsx,sections/ChatInfoPanel.tsx}`
    - `/src/components/entryPages/InstagramEntryPage/entryPopup.tsx`
    - `/src/components/entryPages/WorkspacePage/entryPopup.tsx`
    - `/src/components/trgpages/SupportPage/trgPopup.tsx`
    - `/src/components/trgpages/windowsLight/{trgPopup.tsx,sections/NoticeModels.tsx}`
    - `/src/entryPages/{ChatsPage.tsx,InstagramEntryPage.tsx,WorkspacePage.tsx}`
    - `/src/trgpages/{SupportPage.tsx,windowsLight.tsx}`
    - `/src/runner/entryRouting.tsx`, `/src/trgCore/TrgPageRenderer.tsx`, `/src/App.tsx`
- **Core Behavior Guarantee:** Every component accepts `config?: ...` optionally and falls back seamlessly to its local `page.config.tsx` constant; live `/api/config` per-page patches update popups/notices dynamically without reloading code or breaking default visual layout.
- **Explicitly Untouched:** `src/core/apiEngine.ts`, `server.ts`, `functions/*`, `package.json`, `wrangler.toml`, visual CSS layout tokens.
- **Exit Gate:** `npm run lint`, `npm test`, `npm run cf:build`, `compile_applet`, `lint_applet`, plus Playwright visual parity check (`1440x900` + `390x844` on Express `:3000` and `wrangler pages dev dist` + live `PATCH /api/config` per-page override & reset test, `0` console errors).

### Phase 04 — Documentation Sync, Governance Manifests & Final Dual-Runtime Sign-Off
- **Exact Scope Lock (Docs & Verification Only — Zero App Source Changes):**
  - **Modify:** `/README.md`, `/AGENTS.md`, `/project/**`, `/docs/reference/configuration.md` & `/docs/guides/configuration.md` (if schema docs need `pages` section documented accurately), `/notes/**`.
- **Exit Gate:** Verify `README.md` + `MANIFEST.md` in every directory across `notes/`, `project/`, `docs/`; run final `npm run lint`, `npm test`, `npm run cf:build`, `npm ci --dry-run`, `bun install --frozen-lockfile --dry-run`, `compile_applet`, and `lint_applet`.

---

## বাংলা / Banglish সংক্ষিপ্ত রোডম্যাপ
- **Phase 01:** ৫টি পেজ ফোল্ডারে pure JSON-serializable `page.config.tsx` ফাইল বানানো (কোনো UI/কোড আচরণ বদলাবে না)।
- **Phase 02:** `src/App.Config.ts`-এর সাথে সব `page.config.tsx` লিংক + `PATCH /api/config` ও Cloudflare Worker/KV সাপোর্ট ভ্যালিডেশন যোগ করা।
- **Phase 03:** প্রতিটা পেজ/পপআপ/নোটিস কম্পোনেন্টে optional `config` prop ওয়্যার করা যাতে ডিফল্ট ডিজাইন ১০০% হুবহু থাকে এবং ডাটাবেস/API থেকে লাইভ কাস্টমাইজ করা যায়।
- **Phase 04:** সব ডকুমেন্ট (`README`, `project/`, `docs/`, `notes/`) সিঙ্ক ও ফাইনাল প্রোডাকশন ভেরিফিকেশন।
