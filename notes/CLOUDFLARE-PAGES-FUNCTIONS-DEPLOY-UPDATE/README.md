# `CLOUDFLARE-PAGES-FUNCTIONS-DEPLOY-UPDATE/` — Scope Lock & Governance

- **Pre-Update Baseline:** [`Baseline 44`](../BASELINE/44_PRE_CLOUDFLARE_DEPLOY_BASELINE_FREEZE.md)
- **Final Frozen Baseline:** [`Baseline 45`](../BASELINE/45_POST_CLOUDFLARE_DEPLOY_BASELINE_FREEZE.md)
- **Paired Forensic Audit:** [`notes/030-CLOUDFLARE-PAGES-FUNCTIONS-BUILD-FORENSIC-AUDIT-REPORT.md`](../030-CLOUDFLARE-PAGES-FUNCTIONS-BUILD-FORENSIC-AUDIT-REPORT.md)
- **Target Goal:** Make **Public App + Functions (`/`, `/api/*`)**, **Standalone Admin V2 (`admin/`)**, and **Standalone Page Manager (`manage/`)** 100% build- & deploy-ready on Cloudflare Pages & Functions across **3 compact, zero-break phases** while keeping all existing features untouched.
- **Current Status:** **Completed & Verified (`3 / 3` Phases Completed — Frozen at `Baseline 45`)**

---

## Mandatory Track Rules / বাধ্যতামূলক নিয়ম

1. **Zero Feature Removal or UI Regressions:** Preserve every route, read-only public surface (`DEMO-01`–`DEMO-06`), Express local server (`server.ts`), Admin V2 component behavior, and `/manage/` browser ZIP editing flow.
2. **Strict Phase Scope Lock:** Each phase edits ONLY files listed in its `Allowed Files` table inside [`001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`](./001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md).
3. **Bilingual Updates:** All phase logs and verification summaries under this folder keep both **English** and **বাংলা / Banglish** notes synchronized.

---

## বাংলা সারাংশ
এই ফোল্ডারে `Baseline 44` ধরে পুরো প্রজেক্টকে (Public + Functions, Admin V2, ও Manage Panel) Cloudflare Pages & Functions-এ ১০০% ডেপ্লয়-রেডি করার জন্য ফরেনসিক অডিট, Scope Lock, ৩-ফেজ রোডম্যাপ, এরর হ্যান্ডলিং ও ইমপ্লিমেন্টেশন ট্র্যাকার সংরক্ষিত আছে।
