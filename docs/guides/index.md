# Developer Guides Index

Use these task-focused guides to work inside `messenger-clone` safely without breaking page isolation, Cloudflare Workers compatibility, or single-source configuration contracts.

| Guide | Topics Covered |
| :--- | :--- |
| [`basic-usage.md`](./basic-usage.md) | Working with `apiClient.ts` (`ApiResult<T>`), `workspaceReducer`, `filterChats`, and hybrid profile generation. |
| [`advanced-usage.md`](./advanced-usage.md) | Adding new Entry Pages, Target Pages (`TrgPageRenderer`), trigger maps, and isolated component kits. |
| [`configuration.md`](./configuration.md) | Modifying `src/App.Config.ts`, enabling `autoTrgRouting`, URL parameter overrides (`?entry=&trg=&view=&chat=`), and `PATCH /api/admin/config`. |
| [`integration.md`](./integration.md) | Hosting `createApiEngine()` in Node/Express vs Cloudflare Workers and overriding `globalAsset` local media (`bg.<ext>`, avatars). |
