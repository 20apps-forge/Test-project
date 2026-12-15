# `58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md`
## Full Verified Post-Update Production Baseline Freeze (`Baseline 58`)

- **Frozen Timestamp:** `2026-12-15T13:10:00-08:00`
- **Baseline Identifier:** **`Baseline 58`** *(Active Authoritative Continuation Baseline — Single Source of Truth)*
- **Supersedes:** [`57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md`](./57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md) & [`00_BASELINE_FREEZE.md`](./00_BASELINE_FREEZE.md)–[`56_POST_CLOUDFLARE_D1_HEALTH_AND_MEMORY_BASELINE_FREEZE.md`](./56_POST_CLOUDFLARE_D1_HEALTH_AND_MEMORY_BASELINE_FREEZE.md)
- **Completed Track Locked:** [`CONFIG-SEPARATION-UX-UPDATE`](../CONFIG-SEPARATION-UX-UPDATE/README.md) (`Phase 01–04 / 4` Completed — `CFG-01`, `CFG-02`, `ERR-CFG-01`..`ERR-CFG-05`)
- **Audit Method:** 100% live filesystem, source-code, build-artifact, and CLI test/lint/build execution verification (**zero assumptions, zero guesswork**).
- **Verified Environment:** Node.js `v22.24.0` (`engines.node: >=22.12.0`), npm `10.9.9`, Vite `^8.4.4`, Wrangler `4.173.1`, TypeScript strict (`tsc --noEmit` across `app`, `functions`, and `admin`).

---

## ০. বাংলা সারসংক্ষেপ (Executive Summary)

`Baseline 57`-এর ওপর পরিচালিত **`CONFIG-SEPARATION-UX-UPDATE`** (`Phase 01` থেকে `Phase 04` পর্যন্ত ৪টি ধাপের সবগুলো) ১০০% সম্পন্ন ও লাইভ ভেরিফাই করে বর্তমান প্রোডাকশন কোডবেসকে **`Baseline 58`** হিসেবে স্থায়ীভাবে ফ্রিজ করা হলো:

1. **`CFG-01` — Per-Entry Timed Auto-Popup Separation (ChatsPage & InstagramEntryPage):**
   - `ChatsPage` ও `InstagramEntryPage`-এর নিজস্ব `entryPopup` স্কিমা (`page.config.tsx`, `page.manifest.json`, `src/generated/pages.manifest.gen.ts`) এবং `src/App.Config.ts`-এ `enabled`, `autoShowOnEntry`, এবং `autoShowDelayMs` (`0..120000`) মিক্সড-টাইপ ভ্যালিডেটর যোগ করা হয়েছে।
   - প্রতিটি Entry Page-এর timed auto-popup এখন অন্য পেজ বা Global `popup` সেটিংয়ের সাথে গুলিয়ে না গিয়ে সম্পূর্ণ স্বাধীনভাবে নিজেদের `pageConfig.entryPopup` থেকে চালিত হয় (`resolveTimedEntryPopupSettings()`)।
2. **`CFG-02` — Clean Admin Control Center V2 UX Separation:**
   - `Global App Config` এখন শুধুমাত্র সত্যিকারের গ্লোবাল সেটিং (`Site Identity` -> `site.appName`, `Entry & Target Routing`, `Entry Redirect Runner Popup` -> `enabled`, `continueLabel`, `showTargetSelector`) দেখায়।
   - Shared `Default Chat Selection` (`site.defaultChatId`) এবং `USA Girls Profile Generator` (`profiles`) আলাদা **`System -> Chat & Profile Defaults`** (`'messaging'`) সেকশনে স্থানান্তর করা হয়েছে, এবং উভয় সেকশনের `Save Changes` শুধুমাত্র নিজ নিজ scoped অংশ Partial PATCH করে (`ERR-CFG-04`, `ERR-CFG-05`)।
3. **পূর্ণ ভেরিফিকেশন গেট ও ডক সিঙ্ক (`Phase 04` — ০ রানটাইম এরর):**
   - `npm run pages:sync` -> **PASS** (`2 entry + 2 trg pages`)
   - `npm test` -> **`134 / 134` PASS** across `16` test files (`0` fail, `0` skipped)
   - `npm run lint` -> **`0` TypeScript errors** across `app`, `functions`, and `admin`
   - `npm run cf:build:all` -> **PASS** (`dist/` `31` files, Worker `420,882 B` with `0` runtime `node:` imports, `admin/dist/` `7` files, `manage/` ready)

---

## 1. Live Measured Repository Metrics & Verification Gate Proof (`Baseline 58`)

| Metric / Verification Check | Exact Live Measured Value | Status |
| :--- | :--- | :---: |
| **Total Pre-Freeze Workspace Files** *(excl. `node_modules`, `.git`, `dist`, `.wrangler`, `.aistudio`, `admin/dist`)* | **`649` files (`7,068,505` bytes)** pre-`58_*` | **VERIFIED** |
| **Directory Breakdown** *(pre-`58_*`)* | `(root)`: `17` · `src/`: `129` · `functions/`: `6` · `admin/`: `35` · `manage/`: `27` · `scripts/`: `5` · `migrations/`: `1` · `public/`: `28` · `docs/`: `49` · `project/`: `15` · `notes/`: `337` | **VERIFIED** |
| **Wrangler Template Isolation** | Tracked: `wrangler.template.toml`, `admin/wrangler.template.toml`, `manage/wrangler.template.toml` · Generated `wrangler.toml` on disk: **`0`** | **VERIFIED** |
| **`npm run pages:sync`** | `[pages:sync] Generated registries for 2 entry + 2 trg pages.` | **PASS** |
| **`npm test`** (`16` files) | **`134 / 134` PASS (`0` fail, `0` skipped, `0` todo, `6328.8ms`)** | **PASS** |
| **`npm run lint`** (`app` + `functions` + `admin`) | **`0` TypeScript errors** | **PASS** |
| **`npm run cf:build`** (Public + Worker) | `dist/`: **`31` files** (`vite built in 574ms`) · `.wrangler/functions-dist/index.js`: **`420,882` bytes** (`✨ Compiled Worker successfully`) | **PASS** |
| **`npm run cf:build:admin`** (Admin V2) | `admin/dist/`: **`7` files** (`vite built in 382ms`) | **PASS** |
| **`npm run cf:build:manage`** (Manage) | `[page-manager] Static Cloudflare Pages output ready in .` (exit `0`) | **PASS** |
| **Production `dist/` Isolation** | `dist/admin`: absent · `dist/manage`: absent | **PASS** |

---

## 2. Changes Locked Across `CONFIG-SEPARATION-UX-UPDATE` (`Phase 01–04 / 4`)

| Phase | Summary | Exact Files Modified / Added |
| :---: | :--- | :--- |
| **Phase 01** | Added `enabled`, `autoShowOnEntry`, `autoShowDelayMs` to `ChatsPage` & `InstagramEntryPage` `page.config.tsx` (`mergeEntryPopupSection()`), synced manifests + `pages.manifest.gen.ts`, added mixed-type `validateEntryPopupSectionPatch()` + `__proto__` pre-checks in `src/App.Config.ts`, and added unit tests | `src/components/entryPages/{ChatsPage,InstagramEntryPage}/page.config.tsx`, `src/pages/entry/{ChatsPage,InstagramEntryPage}/page.manifest.json`, `src/generated/pages.manifest.gen.ts`, `src/App.Config.ts`, `src/App.Config.test.ts`, `src/components/pageConfig.test.ts` |
| **Phase 02** | Exported `resolveTimedEntryPopupSettings()` and wired independent timed auto-popup schedulers inside both Entry Pages with nullish fallback (`ERR-CFG-03`) and runtime/source regression test | `src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx`, `src/runner/entryRouting.test.ts`, `project/modules/ui-layout-and-sections.md` |
| **Phase 03** | Separated `'messaging'` (`Chat & Profile Defaults`: `site.defaultChatId`, `profiles`) from `'global'` (`Global App Config`: `site.appName`, `routing`, `Entry Redirect Runner Popup`) in Admin Control Center V2 with `sectionLabels`, scoped partial PATCH saves (`ERR-CFG-04`, `ERR-CFG-05`), and rebuilt `admin/dist/*` | `admin/src/{types.ts,App.tsx,components/{Sidebar,ConfigSection}.tsx}`, `admin/dist/*` |
| **Phase 04** | Added Admin config separation regression tests (`scripts/adminApp.test.ts`), synchronized `docs/` & `project/` configuration/testing inventories (`134 / 134` across `16` files), updated `/MEMORY.md` & governance logs, and froze **`Baseline 58`** | `scripts/adminApp.test.ts`, `docs/{index,MANIFEST,coverage-and-qa-report}.md`, `docs/{development/{MANIFEST,contributing,release-process,testing},getting-started/installation,guides/configuration,reference/configuration}.md`, `project/{architecture/folder-structure-and-setup,changelog/phase-and-update-logs,modules/{MANIFEST,data-and-testing}}.md`, `notes/BASELINE/{58_*,MANIFEST,README}.md`, `notes/CONFIG-SEPARATION-UX-UPDATE/{003,005}-*.md`, `notes/{003,MANIFEST}.md`, `/MEMORY.md` |

---

## 3. Mandatory Verification Gate for Future Updates

```bash
npm run pages:sync && npm test && npm run lint && npm run cf:build:all
```
Whenever `admin/src/**` changes, rebuild `admin/dist/` (`npm run build:admin`), verify zero generated `wrangler.toml` files remain on disk, and update `/MEMORY.md` in real time per `/AGENTS.md` and `/.cursorrules`.
