# `docs/` — End-User & Operator Documentation

## Purpose
`docs/` is the permanent, Git-tracked A–Z manual for running, navigating, configuring, and troubleshooting the **Messaging Workspace** application.

## Accuracy & Maintenance Rules (from `/AGENTS.md`)
1. **Zero Guesswork:** Every screen, button label, keyboard shortcut, endpoint, script command, configuration file, and limitation documented here must directly reflect verified repository source files.
2. **No Invented Features:** If a control is a visual toolbar placeholder (for example, TopNav media tabs or chat call icons), state its exact current behavior honestly rather than claiming unimplemented behavior.
3. **Sync on UI/Feature Changes:** Whenever any route, page, button, keyboard action, server endpoint, or workspace control changes, update the affected guide(s), `README.md`, and `MANIFEST.md` immediately.
4. **Folder Convention:** Every folder and subfolder inside `docs/` includes both `README.md` (why the folder exists and how to maintain it) and `MANIFEST.md` (exact inventory table of every subfolder and file).

## Folder Map
- **`docs/getting-started/`** — Runtime prerequisites, dependency installation, environment setup, server startup, and health checks.
- **`docs/guides/`** — Interface layout overview, navigation paths, views, buttons, and the Workspace dashboard.
- **`docs/workflows/`** — Step-by-step usage instructions for messaging/filtering, the Entry Popup -> Support Page flow, and Workspace task tracking.
- **`docs/settings/`** — Source-level and in-app configuration controls (`runner/entryRouting.tsx`, `trgCore/trgRouting.ts`, `runner/entryPopup.tsx`, `src/core/config.ts`, `src/index.css`) under the No-Settings-Modal architecture.
- **`docs/help/`** — Diagnostics, API/UI error troubleshooting, frequently asked questions, and verified current limitations.
