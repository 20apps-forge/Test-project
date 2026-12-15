# Baseline 53 — Pre-Cloudflare Full Forensic Audit Baseline Freeze

- **Baseline ID:** `Baseline 53`
- **Freeze Timestamp:** `2026-12-15T11:36:00Z`
- **Previous Baseline:** `Baseline 52` (`notes/BASELINE/52_POST_CLOUDFLARE_TOKEN_RECOVERY_BASELINE_FREEZE.md`)
- **Audit Report Locked:** `notes/033-CLOUDFLARE-PAGES-FUNCTIONS-FULL-FORENSIC-AUDIT-REPORT.md`
- **Planned Update Track:** `notes/CLOUDFLARE-BUILD-READINESS-UPDATE/` (`Phase 01`–`Phase 03`, Status: **PLAN ONLY — ZERO CODE MODIFIED**)

---

## 1. Live Repository Snapshot (Verified from Disk)

| Metric | Live Verified Value | Verification Method |
| :--- | :--- | :--- |
| Total Workspace Files (excl. `node_modules`, `dist`, `.wrangler`, `.git`) | `701` files | `find . -type f -not -path '*/node_modules*' -not -path '*/.wrangler*' -not -path '*/dist*' -not -path '*/.git*' \| wc -l` |
| Installed Entry Pages (`src/pages/entry/`) | `2` (`ChatsPage` [`messenger-chats`], `InstagramEntryPage` [`instagram-entry`]) | `npm run pages:sync` & `src/generated/pages.manifest.gen.ts` |
| Installed Target Pages (`src/pages/trg/`) | `2` (`SupportPage` [`support-center`], `windowsLight` [`windows-light-page`]) | `npm run pages:sync` & `src/generated/pages.manifest.gen.ts` |
| Automated Test Suite (`npm test`) | **PASS** — `128 / 128` tests across `16` test files (`0` fail, `0` skipped, `7.13s`) | Live `npm test` (`TEST_EXIT=0`) |
| TypeScript Lint (`npm run lint`) | **PASS** — `0` errors across `lint:app`, `lint:functions`, `lint:admin` | Live `npm run lint` (`LINT_EXIT=0`) |
| Public Production Build (`vite build`) | **PASS** (`882ms`) — `dist/index.html`, `dist/_routes.json`, `dist/_headers`, `dist/assets/*`, `dist/src/globalAsset/*` | Live `npm run cf:build:all` |
| Cloudflare Pages Functions Bundle | **PASS** (`wrangler 4.170.0`) — `.wrangler/functions-dist/index.js` = `413,811` bytes (`0` runtime `node:` / `react` imports) | Live `wrangler pages functions build` |
| Admin V2 Build (`admin/dist/`) | **PASS** (`537ms`) — `admin/dist/index.html`, `admin/dist/_headers`, `admin/dist/assets/*` | Live `npm run cf:build:admin` |
| Manage Static Output (`manage/`) | **PASS** — static files ready in `manage/` | Live `npm run cf:build:manage` |
| Local D1 Schema Init (`npm run cf:d1:init`) | **FAIL (`D1_EXIT=1`)** — `Couldn't find a D1 DB with the name or binding 'messenger-db' in your wrangler.toml file.` | Live `npm run cf:d1:init` (**`CF-AUDIT-03`**) |

---

## 2. Deployed Surface & Cloudflare Artifact State at Freeze

| Surface | Root Dir | Output Dir | Wrangler Config File on Disk | Headers / Routes |
| :--- | :--- | :--- | :--- | :--- |
| Public App + Functions | `/` | `dist` | `wrangler.template.toml` (tracked); `wrangler.toml` (gitignored, absent in clean tree) | `public/_routes.json`, `public/_headers` |
| Admin V2 Control Center | `admin/` | `admin/dist` | `admin/wrangler.toml` (**committed — causes BETA env-wipe trap `CF-AUDIT-04`**) | `admin/public/_headers` |
| Page Manager | `manage/` | `manage` (`.`) | `manage/wrangler.toml` (**committed — `CF-AUDIT-04`**) | `manage/_headers` |

---

## 3. Scope Freeze Contract (English + বাংলা)

- **English:** This freeze captures the exact pre-change state of all 701 workspace files before any edits from `CLOUDFLARE-BUILD-READINESS-UPDATE` begin. Zero source code, configuration, or test files were modified during this audit. All 4 installed pages (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`), public read-only runtime behavior, Admin V2 UI/UX, and Manage Page Editor features remain strictly protected and out of scope for modification.
- **বাংলা:** এই `Baseline 53` ফ্রিজ বর্তমান ৭০১টি ফাইলের একদম অপরিবর্তিত অবস্থা সংরক্ষণ করছে। এই অডিটের সময় কোনো সোর্স কোড, কনফিগ বা টেস্ট ফাইল পরিবর্তন করা হয়নি। অ্যাপের ৪টি পেজ (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`), পাবলিক রিড-অনলি বিহেভিয়ার, Admin V2 UI এবং Manage ফিচার ১০০% অপরিবর্তিত থাকবে।
