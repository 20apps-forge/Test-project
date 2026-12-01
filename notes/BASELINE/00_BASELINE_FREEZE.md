# 00 — Baseline Freeze Manifest

**Freeze Timestamp:** 2026-12-01T05:11:49-08:00  
**Project Name:** `Messenger Clone` (`/metadata.json`)  
**Original Source Reference:** `/public/assets/aistudio/msg_9769a4b7.html` (341 lines)  
**Baseline Status:** Verified Working Reference (Replaced in subsequent phases per `../002-PHASE-ROADMAP.md`)

---

## 1. Frozen File Inventory (At Baseline Capture)

| Path | Lines | Role in Baseline | Status |
| :--- | :--- | :--- | :--- |
| `/package.json` | 37 | Vite + React + Express + Tailwind dependencies & scripts | Baseline Captured |
| `/vite.config.ts` | 45 | Vite React + `@tailwindcss/vite` + asset copy plugin | Baseline Captured |
| `/tsconfig.json` | 29 | TypeScript `ES2022` bundler config | Baseline Captured |
| `/index.html` | 19 | HTML entry (`Messenger Clone` title & OG tags) | Baseline Captured |
| `/metadata.json` | 6 | Applet metadata (`name: "Messenger Clone"`) | Baseline Captured |
| `/src/main.tsx` | 5 | React 19 `createRoot` mount | Baseline Captured |
| `/src/index.css` | 26 | `@import "tailwindcss";`, `#f0f2f5` bg, custom scrollbar | Baseline Captured |
| `/src/App.tsx` | 47 | Root 3-column layout + local `useState` state | Baseline Captured |
| `/src/data/mockChats.ts` | 146 | `CHAT_LIST` (9 items), `CALL_HISTORY` (6 items), `filterChats`, `getActiveChat` | Baseline Captured |
| `/src/data/mockChats.test.ts` | 20 | `node:test` unit tests (2 passing tests) | Baseline Captured |
| `/src/components/TopNav.tsx` | 98 | Facebook-style top bar (`f` logo, search, 5 tabs, bell badge `13`, avatar) | Baseline Captured |
| `/src/components/ChatSidebar.tsx` | 141 | Left `360px` sidebar (`Chats`, search, 4 filter chips, 9-chat list) | Baseline Captured |
| `/src/components/ChatArea.tsx` | 194 | Center chat header, 6 missed-call cards, bottom `Aa` composer | Baseline Captured |
| `/src/components/ChatInfoPanel.tsx` | 70 | Right `340px` info panel (`Profile`, `Mute`, `Search`, 4 accordions) | Baseline Captured |
| `/public/assets/aistudio/msg_9769a4b7.html` | 341 | Original raw HTML/CDN Tailwind/Lucide reference | Immutable Reference |

---

## 2. Installed Runtime Stack (Verified from `/package.json` lines 13–35)

- **Frontend:** `react@19.0.1`, `react-dom@19.0.1`, `lucide-react@0.546.0`, `motion@12.23.24`
- **Styling:** `tailwindcss@4.3.3`, `@tailwindcss/vite@4.3.3`, `autoprefixer@10.4.21`
- **Build & Tooling:** `vite@8.3.0`, `@vitejs/plugin-react@6.1.1`, `typescript@7.0.2`, `tsx@4.21.0`, `esbuild@0.25.0`
- **Backend Libraries:** `express@4.21.2`, `@types/express@4.17.21`, `dotenv@17.2.3`, `@types/node@22.14.0`

---

## 3. Baseline Verification Proof (Pre-Update Checks)

1. **Unit Tests:** `npx --yes tsx --test src/data/mockChats.test.ts` -> **2 passed, 0 failed**.
2. **TypeScript Lint:** `npm run lint` (`tsc --noEmit`) -> **0 errors**.
3. **Production Build:** `npm run build` (`vite build`) -> **Succeeded**.
4. **Browser Render (`http://localhost:3000` at `1440x900`):** Matches `/public/assets/aistudio/msg_9769a4b7.html` 1:1 with **0 console errors, 0 warnings**.
