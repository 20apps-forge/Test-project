# System Requirements

All software versions below are verified directly against `/package.json` and `/server.ts`.

## Runtime & Tooling
- **Node.js:** Compatible with `@types/node@^22.14.0` and ES modules (`"type": "module"` in `/package.json`).
- **TypeScript Runner:** `tsx@^4.21.0` (executes `server.ts` directly without a separate Node compilation step).
- **TypeScript Compiler:** `typescript@^7.0.2` (used by `npm run lint` -> `tsc --noEmit`).
- **Module & UI Stack:**
  - `react@^19.0.1` & `react-dom@^19.0.1`
  - `express@^4.21.2`
  - `vite@^8.3.0` & `@vitejs/plugin-react@^6.1.1`
  - `tailwindcss@^4.3.3` & `@tailwindcss/vite@^4.3.3`
  - `lucide-react@^0.546.0`
  - `motion@^12.23.24`
  - `dotenv@^17.2.3`
  - `@google/genai@^2.4.0`

## Network & Browser
- **Default Server Bind:** `0.0.0.0` on port `3000` (overridable via `PORT` environment variable).
- **Database Required:** **None.** The Express API stores chats, threads, and workspace tasks in process memory seeded from `src/data/mockChats.ts` and `src/core/config.ts`.
- **Browser:** Any modern desktop or mobile browser supporting ES modules, Flexbox, and CSS Grid.
  - Note: Contact and user avatars load from `https://i.pravatar.cc/150?u=...`. If external images are blocked or offline, the UI automatically falls back to two-letter initials (`Avatar.tsx` under `src/components/entryPages/`).
