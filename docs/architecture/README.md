# `docs/architecture/` — System Architecture & Internal Systems

## 1. Why This Directory Exists
`docs/architecture/` documents the technical architecture, runtime topology, component isolation boundaries, end-to-end execution flows, and internal engines (`workspaceStore`, `profileGenerator`, `apiEngine`, Vite asset pipeline) of `messenger-clone`.

## 2. When to Use This Directory
- Understanding how the browser SPA, `runner/`, `trgCore/`, Express server, and Cloudflare Pages Functions interact.
- Reviewing boot hydration, reload profile randomization, `EntryPopup` / `autoTrgRouting` state transitions, and fallback cascades.
- Checking structural boundaries (`AGENTS.md` page isolation) before creating or moving modules.

## 3. Update Instructions
1. Update the affected Mermaid diagrams, directory layouts, or subsystem descriptions immediately whenever runtime flows or folder boundaries change.
2. Keep `MANIFEST.md` synchronized with all files inside `docs/architecture/`.
