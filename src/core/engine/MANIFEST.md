# `src/core/engine/` — Directory Manifest

Authoritative inventory of `/src/core/engine/` files and registered modular logic engines.

> **Update Rule:** Whenever a new `<engineName>/` subfolder is added, updated, or removed under `src/core/engine/`, update this table in the same change.

| Type | Name | Surface | Status | Description |
| :--- | :--- | :--- | :--- | :--- |
| File | `README.md` | `docs` | Active | Architecture overview, directory layout, surface isolation rules (`shared` / `backend` / `frontend`), and step-by-step creation guide. |
| File | `MANIFEST.md` | `docs` | Active | Master inventory of all files and `<engineName>/` modules inside `src/core/engine/`. |
| File | `index.ts` | `shared` | Active | Pure Web-Standard TypeScript contracts (`EngineSurface`, `EngineDescriptor`) and central `CORE_ENGINE_REGISTRY`. |
| Subfolder | `_template/` | `docs` | Template | Starter blueprint (`README.md`, `MANIFEST.md`) for scaffolding new `src/core/engine/<engineName>/` modules. |

---

## Registered Engines Index (`src/core/engine/<engineName>/`)

_No custom feature engines added yet — copy `_template/` to `src/core/engine/<engineName>/` to register your first backend, frontend, or shared logic engine._
