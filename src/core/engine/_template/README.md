# `<engineName>` — Modular Logic Engine

> Copy this `_template/` folder to `src/core/engine/<engineName>/` and replace all placeholders before adding implementation files.

## 1. Purpose
Briefly explain what domain problem this engine solves and whether it targets `backend`, `frontend`, or `shared` execution.

## 2. Public API & Entry Points
- `index.ts` — Public exports for consumers.
- `types.ts` — Pure TypeScript input/output interfaces.
- `logic.ts` — Pure deterministic business rules (zero I/O, zero DOM, zero `node:*`).
- `backend.ts` *(optional)* — Web-Standard backend handlers (`Request`/`Response`, `SqlStateStore`).
- `frontend.ts` *(optional)* — Client/React helpers & hooks.
- `<engineName>.test.ts` — Automated `node:test` verification suite.

## 3. Consumers (Where Called)
- List exact callers (e.g., `src/core/apiEngine.ts`, `src/pages/...`, `server.ts`).

## 4. Runtime & Isolation Guarantees
- Zero `node:*` built-ins in `shared` or Edge-callable `backend` modules.
- Zero browser globals (`window`, `document`) in `shared` or `backend` modules.
- Never expose server secrets (`API_AUTH_TOKEN`, DB credentials) in `frontend.ts`.
