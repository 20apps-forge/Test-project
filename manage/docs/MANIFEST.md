# `manage/docs/` — Documentation Manifest

| File | Topic | Audience | Summary |
| :--- | :--- | :--- | :--- |
| `README.md` | Docs Index | All | Quick links to all A–Z page guides. |
| `MANIFEST.md` | Inventory | AI & Devs | Structured index of all guides in `manage/docs/`. |
| `01-PAGES-ARCHITECTURE.md` | Architecture | AI & Devs | Directory layout, `src/pages/{entry,trg}/`, codegen (`scripts/sync-pages.ts`), compatibility barrels. |
| `02-CREATE-ENTRY-PAGE-GUIDE.md` | Entry Pages | AI & Devs | Step-by-step A–Z guide & copy-paste template for `group: "entry"`. |
| `03-CREATE-TRG-PAGE-GUIDE.md` | Target Pages | AI & Devs | Step-by-step A–Z guide & copy-paste template for `group: "trg"`. |
| `04-ASSETS-CONFIG-AND-VALIDATION.md` | Assets & Config | AI & Devs | `assets.*` rules, `resolveConfigFromShape`, `validateConfigPatchAgainstShape`, `/manage/` ZIP rules. |
| `05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md` | Agent Workflow | AI Agents | Deterministic decision tree, routing integration checklist, and pre-commit verification. |
| `06-TROUBLESHOOTING-AND-FAQ.md` | Troubleshooting | AI & Devs | Exact fixes for `[pages:sync]`, `tsc`, ZIP import, and `400 INVALID_APP_CONFIG` errors. |
