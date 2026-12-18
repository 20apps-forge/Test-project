# `src/core/engine/<engineName>/` — Engine Manifest

Inventory of every file inside this engine package.

| Type | File | Surface | Purpose |
| :--- | :--- | :--- | :--- |
| File | `README.md` | `docs` | Engine architecture, callers, public API, and isolation guarantees. |
| File | `MANIFEST.md` | `docs` | File inventory for this engine directory. |
| File | `types.ts` | `shared` | *(Add when creating)* Input/output TypeScript contracts. |
| File | `logic.ts` | `shared` | *(Add when creating)* Pure deterministic domain logic. |
| File | `index.ts` | `shared` | *(Add when creating)* Clean public export barrel. |
| File | `<engineName>.test.ts` | `test` | *(Add when creating)* Unit & boundary tests executed by `npm test`. |
