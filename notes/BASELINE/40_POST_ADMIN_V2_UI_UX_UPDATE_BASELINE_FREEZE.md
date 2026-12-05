# Baseline 40 — Post-`ADMIN-V2-UI-UX-UPDATE` Verified Production Freeze (`2026-12-04`)

- **Baseline ID:** `Baseline 40`
- **Timestamp:** `2026-12-04T09:26:50-08:00`
- **Status:** **Active Verified Production Baseline Freeze**
- **Supersedes:** `Baseline 39` (`notes/BASELINE/39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md`)
- **Completed Track Frozen:** [`notes/ADMIN-V2-UI-UX-UPDATE/`](../ADMIN-V2-UI-UX-UPDATE/README.md) (`3 / 3` Phases Completed — all `UIUX-01`–`UIUX-07` visual, structural, responsive, form ergonomics, and table empty-state findings resolved and Playwright-verified)
- **Origin Audit Report:** [`notes/027-ADMIN-V2-UI-UX-FORENSIC-AUDIT-REPORT.md`](../027-ADMIN-V2-UI-UX-FORENSIC-AUDIT-REPORT.md)

---

## 1. Live Command Verification Snapshot at Freeze Time

Every verification gate below passed after the final Phase 03 edits prior to freezing `Baseline 40`:

| Command | Exit Status | Verified Live Result |
| :--- | :---: | :--- |
| `npm run pages:sync` | `0` (PASS) | `Generated registries for 2 entry + 2 trg pages.` (`facebook-messenger`, `instagram-direct`, `support-center`, `windows-light-page`) |
| `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) | `0` (PASS) | `0` TypeScript errors across root `src/`, `functions/`, and `admin/` |
| `npm test` | `0` (PASS) | **`113 / 113` tests PASS** (`0` fail, `0` skipped, including `ADMIN-V2-UI-UX-UPDATE Phases 01-03 (UIUX-01..07)` regression suite in `scripts/adminApp.test.ts`) |
| `npm run build` / `compile_applet` | `0` (PASS) | Public Vite app build -> `dist/` PASS |
| `npm run build:admin` | `0` (PASS) | Standalone React 19 + Tailwind CSS v4 Admin V2 build -> `admin/dist/` PASS |
| `npm run cf:build` | `0` (PASS) | Cloudflare Pages + Wrangler Worker compile PASS |
| `node --check manage/app.js manage/zip.js` | `0` (PASS) | Syntax clean (`0` errors) |
| `npm audit --omit=dev` (root) | `0` (PASS) | `found 0 vulnerabilities` |
| `npm --prefix admin audit --omit=dev` | `0` (PASS) | `found 0 vulnerabilities` |
| Playwright Chromium Visual + Interactive QA | `0` (PASS) | Desktop (`1440x900` Light Overview w/ & w/o Live Preview iframe `"Messenger Clone"`, `Live Data` Chats/Messages/Tasks, `Config History`, `JSON Inspector`), reload persistence (`?section=live-data`), and Mobile Dark (`390x844`): `docOverflow: 0`, `roundedFullCount: 0`, `shadowSmCount: 0`, `truncated: []`, `0` console/page errors |

---

## 2. Verified State Across All Layers

| Layer / Area | Frozen Verified State at `Baseline 40` | Track / Reference |
| :--- | :--- | :--- |
| **Admin V2 Global Design System & Shell** | `"Segoe UI", "Segoe UI Web", system-ui, -apple-system, "Helvetica Neue", sans-serif` (`13px` body, `16px` root), `--radius: 0rem`, zero box-shadow, zero `rounded-full` pills, Light & Dark themes (`color-scheme` + thin scrollbars) in `admin/src/index.css`; single-source shared primitives in `admin/src/components/ui/{Button,Input,Select,Textarea,Toggle,Card,Badge,Table,Toast,index}.ts*` (`Input` & `Select` support `autoWidth`); overflow-free `md:sticky` `Sidebar`; mobile-safe `h-11` `TopBar`; centered `<main>` (`max-w-5xl`) with `sticky top-11` Save/Reset bar, `?section=` URL persistence, fixed bottom-right `<Toast>`, and unified `AuthGate` & `ConfirmBar`. | `UIUX-01`–`UIUX-04`, `UIUX-05`, `UIUX-06`, `UIUX-07` (`Phase 01`) |
| **Admin V2 Smart Config Forms** | `ConfigSection.tsx` unified onto shared `ui/` primitives with `formatConfigLabel()` human labels + hover dot-path tooltips, inline `<Badge>{activePageId}</Badge>` in sticky header (no wasted `pageId` card), `shouldUseTextarea()` multiline editing for long copy/paragraphs, flat `<Toggle>` boolean controls, and structured **Trigger -> Target** row editor + `Raw JSON` toggle preserving `invalidJsonPaths` Save blocking and clean section-switch alert reset. | `UIUX-05`, `UIUX-06` (`Phase 02`) |
| **Admin V2 Data, History, JSON Inspector & Live Preview** | `OverviewSection.tsx` `@container` responsive metric grid (`grid-cols-2 @[600px]:grid-cols-4`, zero truncation with Live Preview open); `LiveDataSection.tsx` (`autoWidth` inline Profiles/Messages/Tasks toolbars, compact tables with `TableEmptyRow` for Chats/Messages/Tasks, `ConfirmBar` + busy locks intact); `HistorySection.tsx` (`TableWrap`/`Table`/`TableEmptyRow`); `JsonInspectorSection.tsx` (`Card`/`Button`/`Textarea`); `LivePreviewPane.tsx` flat split-pane controls. | `UIUX-04`, `UIUX-07` (`Phase 03`) |
| **Edge Security, SQL (`db0`), Public App & `/manage/`** | All `Baseline 39` production-hardened invariants (`AUDIT26-01`–`AUDIT26-16`, `DOC26-01`–`DOC26-08`, `DEMO26-01`–`DEMO26-06`) preserved **100% untouched** (`admin/src/{api.ts,types.ts}`, `src/**`, `server.ts`, `functions/**`, `manage/**` unchanged). | `Baseline 39` (Preserved) |

---

## 3. Freeze Contract

`Baseline 40` is now the active authoritative production baseline. Any future feature, bugfix, or hardening track must:
1. Lock its scope explicitly against `Baseline 40` inside `notes/` before modifying source code.
2. Preserve all verified security, persistence, Admin V2 UI/UX, `/manage/`, and read-only public app guarantees captured above.
3. Pass the full verification gate (`npm run pages:sync && npm run lint && npm test && npm run build && npm run build:admin && npm run cf:build && npm audit --omit=dev && npm --prefix admin audit --omit=dev`).
