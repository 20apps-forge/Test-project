# `project/architecture/` — Directory Manifest

| Type | Name | Phase / Origin | Description |
| :--- | :--- | :--- | :--- |
| File | `README.md` | Project Docs Setup | Purpose and maintenance rules for `project/architecture/`. |
| File | `MANIFEST.md` | Project Docs Setup | Inventory of architecture specification documents. |
| File | `folder-structure-and-setup.md` | Ongoing | Complete file map (app + `functions/` + `public/`), build/dev/`cf:*` scripts, styling tokens, and env config. |
| File | `server-and-api.md` | Ongoing | Shared `apiEngine.ts`, `src/core/db/{schema,sqlStateStore,nodeDbAdapter}.ts`, Express `server.ts`, Cloudflare `functions/api/*` (`edgeDbAdapter.ts`, `r2StateStore.ts`, `kvStateStore.ts`), `scripts/cf-auto-provision.ts`, and `apiClient.ts` reference. |
| File | `state-and-routing.md` | Ongoing | `workspaceStore.ts`, `keyboard.ts`, `App.Config.ts` (`autoTrgRouting`), `runner/` entry routing/popup, and `trgCore/` (`windowsLight` / `SupportPage`). |
