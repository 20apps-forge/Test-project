# Contributing & Repository Governance

All changes in `messenger-clone` must comply with `/AGENTS.md`.

---

## 1. Non-Negotiable Architecture Rules

1. **Pure Read-Only Public App & Standalone Admin V2 (`admin/`):** Public `entryPages` and `trgPages` under `src/` are 100% read-only. Configuration controls (`Global App Config`, `Chat & Profile Defaults`, per-page `entryPopup` & manifest settings, `Live Data` Chats/Messages/Profiles/Tasks, `Rollback History`) live inside the decoupled standalone `admin/` Control Center V2 (`admin/src/**`, using `/api/admin/*`) and `src/App.Config.ts`, never inside `src/` or a settings modal dialog.
2. **Strict Page Isolation:** UI primitives and section components under `src/components/entryPages/<Page>/` and `src/components/trgpages/<Page>/` must never be imported across page boundaries. Shared utilities belong strictly in `src/components/shared/`, `src/core/`, `src/data/`, or `src/globalAsset/`.
3. **Cloudflare Compatibility:** Any module imported by `src/core/apiEngine.ts`, `src/core/db/sqlStateStore.ts`, or `functions/` must remain 100% Web Standard compliant with zero Node.js built-ins.

---

## 2. Documentation & Logging Workflow (`/AGENTS.md`)

- **`notes/`:** Record pre-change Scope Locks before edits and update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `MANIFEST.md` after edits.
- **`project/`:** Sync engineering docs and `project/changelog/phase-and-update-logs.md`.
- **`docs/`:** Keep developer API, guide, architecture, and reference markdown matched 1:1 with live code.
- **Directory Rule:** Every directory and subdirectory in `notes/`, `project/`, and `docs/` must contain both `README.md` and `MANIFEST.md`.

---

## 3. Pre-Submit Verification Gate

```bash
npm run lint && npm test && npm run cf:build
```
All `134` tests (`16` suites), all three TypeScript configs (`lint:app`, `lint:functions`, `lint:admin`), Vite production bundling, and Cloudflare Pages Functions compilation must succeed with zero errors.
