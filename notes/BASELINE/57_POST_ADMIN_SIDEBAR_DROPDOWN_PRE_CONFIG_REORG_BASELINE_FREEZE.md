# `57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md`
## Full Verified Production & Pre-Update Continuation Baseline Freeze (`Baseline 57`)

- **Frozen Timestamp:** `2026-12-15T12:25:00-08:00`
- **Baseline Identifier:** **`Baseline 57`** *(Active Authoritative Continuation & Pre-Update Baseline — Single Source of Truth)*
- **Supersedes:** [`56_POST_CLOUDFLARE_D1_HEALTH_AND_MEMORY_BASELINE_FREEZE.md`](./56_POST_CLOUDFLARE_D1_HEALTH_AND_MEMORY_BASELINE_FREEZE.md) & [`00_BASELINE_FREEZE.md`](./00_BASELINE_FREEZE.md)–[`55_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`](./55_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md)
- **Next Locked Update Track:** [`CONFIG-SEPARATION-UX-UPDATE`](../CONFIG-SEPARATION-UX-UPDATE/README.md) (`001` Forensic Audit -> `Phase 01–04` Roadmap)
- **Audit Method:** 100% live filesystem, source-code, build-artifact, and CLI test/lint/build execution verification (**zero assumptions, zero guesswork**).
- **Verified Environment:** Node.js `v22.24.0` (`engines.node: >=22.12.0`), npm `10.9.9`, Vite `^8.3.0`, Wrangler `^4.170.0`, TypeScript strict (`tsc --noEmit` across `app`, `functions`, and `admin`).

---

## ০. বাংলা সারসংক্ষেপ (Executive Summary)

`Baseline 56`-এর পর সম্পন্ন **`ADMIN-V2-SIDEBAR-GROUP-DROPDOWN-UPDATE`** এবং সম্পূর্ণ লাইভ ভেরিফিকেশন গেট পাস করার পর, আসন্ন **`CONFIG-SEPARATION-UX-UPDATE`** (Global App Config বনাম Page-Self `entryPopup` এবং Shared Chat & Profile Defaults পৃথকীকরণ) শুরু করার আগে বর্তমান অবস্থাকে **`Baseline 57`** হিসেবে স্থায়ীভাবে ফ্রিজ করা হলো:

1. **`ADMIN-V2-SIDEBAR-GROUP-DROPDOWN-UPDATE` সম্পূর্ণ ভেরিফায়েড (`131/131` টেস্ট পাস):**
   - `/admin/src/components/Sidebar.tsx`-এ সকল অ্যাডমিন নেভিগেশন আইটেম ও পেজগুলো গ্রুপভিত্তিক কলাপ্সিবল ড্রপডাউন মেনুতে সাজানো হয়েছে (`System`, `Entry Pages` [`ChatsPage`, `InstagramEntryPage`], `Target Pages` [`SupportPage`, `windowsLight`], `Database`)।
   - গ্রুপ হেডারে ক্লিক করলে ড্রপডাউন খোলে/বন্ধ হয়, সার্চ ও রাউট পরিবর্তনে অটো-এক্সপ্যান্ড কাজ করে, collapsed অবস্থায় active-child গ্রুপ হাইলাইট হয়, অপ্রয়োজনীয় রো-লেভেল `<Badge>` পিল বাদ দেওয়া হয়েছে এবং `admin/dist/` রিবিল্ড সম্পন্ন হয়েছে।
2. **লাইভ ভেরিফিকেশন গেট (`Baseline 57` — ০ রানটাইম এরর):**
   - `npm run pages:sync` -> **PASS** (`2 entry + 2 trg pages`)
   - `npm test` -> **`131 / 131` PASS** across `16` test files (`0` fail, `0` skipped)
   - `npm run lint` -> **`0` TypeScript errors** across `app`, `functions`, and `admin`
   - `npm run cf:build:all` -> **PASS** (`dist/` `31` files, Worker `415,288 B` with `0` runtime `node:` imports, `admin/dist/` `7` files, `manage/` ready)
3. **এই ফ্রিজের সাথে ম্যাচ করা পরবর্তী ফরেনসিক অডিট:**
   - [`notes/CONFIG-SEPARATION-UX-UPDATE/001-FORENSIC-AUDIT-REPORT.md`](../CONFIG-SEPARATION-UX-UPDATE/001-FORENSIC-AUDIT-REPORT.md)-এ বর্ণিত প্রতিটি ফাইল, লাইন নম্বর ও `BEFORE` কোড ব্লক সরাসরি এই `Baseline 57` কোডবেস থেকে যাচাইকৃত।

---

## 1. Live Measured Repository Metrics & Verification Gate Proof (`Baseline 57`)

| Metric / Verification Check | Exact Live Measured Value | Status |
| :--- | :--- | :---: |
| **Runtime Toolchain** | Node.js `v22.24.0` · npm `10.9.9` · Vite `^8.3.0` · Wrangler `^4.170.0` | **VERIFIED** |
| **Total Pre-Freeze Workspace Files** *(excl. `node_modules`, `.git`, `dist`, `.wrangler`, `.aistudio`, `admin/dist`)* | **`640` files (`6,971,326` bytes)** pre-`57_*` | **VERIFIED** |
| **Directory Breakdown** *(pre-`57_*`)* | `(root)`: `17` · `src/`: `129` · `functions/`: `6` · `admin/`: `35` · `manage/`: `27` · `scripts/`: `5` · `migrations/`: `1` · `public/`: `28` · `docs/`: `49` · `project/`: `15` · `notes/`: `328` | **VERIFIED** |
| **Wrangler Template Isolation** | Tracked: `wrangler.template.toml`, `admin/wrangler.template.toml`, `manage/wrangler.template.toml` · Generated `wrangler.toml` on disk: **`0`** | **VERIFIED** |
| **`npm run pages:sync`** | `[pages:sync] Generated registries for 2 entry + 2 trg pages.` | **PASS** |
| **`npm test`** (`16` files) | **`131 / 131` PASS (`0` fail, `0` skipped, `0` todo)** | **PASS** |
| **`npm run lint`** (`app` + `functions` + `admin`) | **`0` TypeScript errors** | **PASS** |
| **`npm run cf:build`** (Public + Worker) | `dist/`: **`31` files** (`vite built in 550ms`) · `.wrangler/functions-dist/index.js`: **`415,288` bytes** (`✨ Compiled Worker successfully`) | **PASS** |
| **`npm run cf:build:admin`** (Admin V2) | `admin/dist/`: **`7` files** (`vite built in 387ms`) | **PASS** |
| **`npm run cf:build:manage`** (Manage) | `[page-manager] Static Cloudflare Pages output ready in .` (exit `0`) | **PASS** |
| **Production `dist/` Isolation** | `dist/admin`: absent · `dist/manage`: absent | **PASS** |

---

## 2. Changes Locked Since `Baseline 56`

| Track / Task | Summary | Exact Files Modified / Added |
| :--- | :--- | :--- |
| **`ADMIN-V2-SIDEBAR-GROUP-DROPDOWN-UPDATE`** | Refactored Admin Control Center V2 navigation into strictly grouped collapsible dropdown submenus (`System`, `Entry Pages` [`ChatsPage`, `InstagramEntryPage`], `Target Pages` [`SupportPage`, `windowsLight`], `Database`) with active-child highlights, search auto-expand, ARIA controls, and clean row labels | `/admin/src/components/Sidebar.tsx`, `/admin/dist/*`, `/scripts/adminApp.test.ts` |
| **Governance & Memory Docs** | Recorded completion & updated active project memory snapshots | `/notes/ADMIN-V2-SIDEBAR-GROUP-DROPDOWN-UPDATE/*`, `/notes/{003,004,005,MANIFEST}.md`, `/project/changelog/phase-and-update-logs.md`, `/MEMORY.md` |

---

## 3. Open Audit Scope Locked to `Baseline 57` (Pre-Implementation Plan)

All upcoming changes in `CONFIG-SEPARATION-UX-UPDATE` are locked against **`Baseline 57`**:
- **`CFG-01`:** Decouple per-entry timed auto-popup controls (`enabled`, `autoShowOnEntry`, `autoShowDelayMs`) out of global `Popup` and directly into each Entry Page's own `entryPopup` (`ChatsPage` & `InstagramEntryPage`), while preserving `GLOBAL_APP_CONFIG.popup` backward compatibility on wire/DB contracts and keeping `EntryPopup` redirect runner globals (`enabled`, `continueLabel`, `showTargetSelector`) clear.
- **`CFG-02`:** Separate shared messaging/dataset defaults (`site.defaultChatId`, `profiles`) out of the Admin **Global App Config** form into a dedicated **Chat & Profile Defaults** section (`activeSection === 'messaging'`) while keeping `/api/config` & `/api/admin/config` JSON compatibility 100% intact.

---

## 4. Mandatory Verification Gate After Upcoming Phases

```bash
npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build
```
Plus Admin rebuild (`npm run build:admin`) whenever `admin/src/**` is modified, and real-time synchronization of `/MEMORY.md` per `AGENTS.md` / `.cursorrules`.
