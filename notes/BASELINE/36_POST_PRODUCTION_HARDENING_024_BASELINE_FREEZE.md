# Baseline 36 — Post-`PRODUCTION-HARDENING-024-UPDATE` Verified Freeze (`2026-12-04`)

- **Baseline ID:** `Baseline 36`
- **Track Completed:** `PRODUCTION-HARDENING-024-UPDATE` (`4 / 4` Phases Completed — `AUDIT-01` through `AUDIT-08` 100% Resolved)
- **Supersedes:** `Baseline 35` (`notes/BASELINE/35_PRE_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md`)
- **Source Audit:** [`notes/024-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../024-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md)

---

## 1. Verified State at `Baseline 36`

| Layer | Verified Production State |
| :--- | :--- |
| **Public App (`src/`)** | Pure read-only SPA (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`). Unused `ChatComposer.tsx` & orphaned `WorkspacePage` asset dirs removed (`AUDIT-05`). Non-persisted demo controls (`TopNav` tabs & `windowsLight` local feedback) documented (`AUDIT-06`). |
| **Database Layer (`src/core/db/`)** | `7` dialect-portable SQL tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`). `config_history` persists up to `10` rollback snapshots across `node:sqlite`, `pg`, `neon`, and Cloudflare `D1` restarts (`AUDIT-01`). |
| **Admin Control Center V2 (`admin/`)** | Standalone React 19 + Vite 8 + Tailwind CSS v4 + Cloudflare Pages SPA with Auth Gate, Overview, Schema Config editors (`jsonDraft` + `jsonErr` `useEffect` reset/rollback sync — `AUDIT-04`), Live Split Preview (`1440px`/`390px`), Config History & 1-click Rollback, **USA Girls Profile Generator** (`AUDIT-02`), full Chats (`hasBlueDot`) & Tasks (`title`/`priority`/`details`/`linkedChatId`) controls (`AUDIT-03`), and JSON Inspector. |
| **CI / Build / Lint (`package.json`)** | `npm run lint` runs `lint:app && lint:functions && lint:admin`; `build:admin` compiles `admin/dist/` (`AUDIT-07`). |
| **Documentation & Logs** | `docs/api/http-and-edge-api.md`, `docs/coverage-and-qa-report.md`, `project/changelog/phase-and-update-logs.md`, `notes/PRODUCTION-HARDENING-024-UPDATE/*`, and manifests 100% synced (`AUDIT-08`). |
