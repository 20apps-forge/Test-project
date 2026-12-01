# Installation

Install all application and development dependencies from `/package.json`:

```bash
npm install
```

## Optional Verification Commands

After installing dependencies, verify TypeScript types, unit/API tests, and the Vite production bundle:

1. **Type-check (`npm run lint`):**
   ```bash
   npm run lint
   ```
   Runs `tsc --noEmit` across the codebase.

2. **Run test suite:**
   ```bash
   npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts server.test.ts
   ```
   Exercises pure filtering/chat helpers, `workspaceReducer`, `trgCore` target routing, `runner` entry/popup helpers, and Express `/api/*` endpoints.

3. **Build production assets (`npm run build`):**
   ```bash
   npm run build
   ```
   Outputs compiled static assets into `dist/` and copies `src/assets` into `dist/src/assets` (if present) via `vite.config.ts`.

4. **Clean build artifacts (`npm run clean`):**
   ```bash
   npm run clean
   ```
   Removes `dist/` and `server.js`.
