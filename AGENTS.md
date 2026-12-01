# AGENTS.md — Mandatory Repository Rules & Documentation Workflow

All engineers and AI coding agents working in this repository MUST follow these rules on every task.

---

## 1. Folder Responsibilities (`notes/`, `project/`, `docs/`)

### A. `notes/` — Development-Time Planning & Phase Logs
- **Purpose:** Strictly for development-time forensic audits, baseline freezes, phase roadmaps, pre-change plans, and step-by-step completion logs.
- **Pre-Update Rule (Mandatory):** Before modifying any source code for a new update, bugfix, or feature, record the exact **Scope Lock** and plan inside `notes/`.
- **Post-Update Rule (Mandatory):** Immediately after finishing each phase or code change, update:
  - `notes/003-PHASE-COMPLETION-LOG.md` (what phase/step completed, exact files touched, verification output, what remains)
  - `notes/004-ERROR-HANDLING.md` (any new error guards or gaps)
  - `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md` (only actually verified working behavior)
  - `notes/MANIFEST.md` and `notes/README.md` if any file or subfolder in `notes/` is added/renamed.

### B. `project/` — Permanent Engineering & Source-Truth Reference (Tracked in Git)
- **Purpose:** Complete A–Z internal engineering reference stored in Git.
- **Mandatory Sync on Every Code Change:** Every time a file, function, module, route, state action, or UI component is added, updated, fixed, or removed:
  1. Document **which file** lives where, **what each function/module does**, **why it exists**, **where it is called**, and **how it is configured**.
  2. Update `project/changelog/phase-and-update-logs.md` with exact step/phase logs, timestamps, and modified symbols.
  3. Update the `README.md` and `MANIFEST.md` of any touched subfolder under `project/`.

### C. `docs/` — Permanent End-User & Operator Guidelines (Tracked in Git)
- **Purpose:** Complete A–Z user manual and operational guide stored in Git.
- **Accuracy Contract (Zero Guesswork):**
  - Every documented screen, page, button, label, API behavior, script, and limitation MUST match the actual source code.
  - Never invent unimplemented features or guess file paths/behaviors.
  - Whenever user-visible pages, buttons, workflows, or workspace controls change, update the matching `docs/` guides immediately.

### D. Folder `README.md` & `MANIFEST.md` Rule
- Every directory and subdirectory inside `notes/`, `project/`, and `docs/` MUST contain:
  - `README.md`: Why the directory exists, when to use it, and instructions for updating it.
  - `MANIFEST.md`: Exact inventory table of every subfolder and file inside that directory, its phase/origin, and a concise summary.

---

## 2. Core Application Architecture Rules
1. **No Settings Modal:** Configuration and operational controls (Tasks, Entry Provider switcher, Target Page selector) live inside `src/entryPages/WorkspacePage.tsx` and `src/core/`, never in a Settings modal dialog.
2. **Modular Structure:** Keep shared error boundaries in `src/components/shared/`, page-isolated UI/layout/section components in `src/components/entryPages/<Page>/{layout,sections,ui}/` and `src/components/trgpages/<Page>/{layout,sections,ui}/`, provider entry views in `src/entryPages/`, target support views in `src/trgpages/`, centralized page media assets in `src/globalAsset/`, target routing in `src/trgCore/`, entry routing + popup runner in `src/runner/`, state/API in `src/core/`, and backend routes in `server.ts`.
3. **Verification Gate:** Run `npx --yes tsx --test src/**/*.test.ts server.test.ts` (targeting all test files), `npm run lint`, and `npm run build` after code edits.
