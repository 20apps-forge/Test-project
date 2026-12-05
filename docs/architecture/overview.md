# Architecture Overview

`messenger-clone` follows a decoupled **Entry / Runner / Target SPA** frontend backed by a **runtime-agnostic Web Standard API engine** (`src/core/apiEngine.ts`) deployable identically to Node.js (`server.ts`) and Cloudflare Pages (`functions/api/[[path]].ts`).

---

## System Topology

```mermaid
flowchart TB
  Browser["Browser SPA (React 19 + Vite 8 + Tailwind v4)"]

  subgraph ClientLayers["Frontend Layers (src/)"]
    Config["App.Config.ts (Single Source of Truth)"]
    AppRoot["App.tsx + workspaceReducer + apiClient.ts"]
    EntryRunner["runner/ (EntryPageRenderer + EntryPopup)"]
    TrgRunner["trgCore/ (TrgPageRenderer + trgRouting)"]
    EntryPages["entryPages/ (ChatsPage | InstagramEntryPage)"]
    TrgPages["trgpages/ (SupportPage | WindowsLightPage)"]
  end

  subgraph ApiAdapters["Dual Runtime Adapters & Multi-DB (/api/*)"]
    Express["server.ts (Express 4 + nodeDbAdapter: SQLite | Postgres | Neon | Memory)"]
    CFWorker["functions/api/[[path]].ts (edgeDbAdapter + r2StateStore: D1 | R2 | Neon | KV | Memory)"]
    Engine["src/core/apiEngine.ts + src/core/db/sqlStateStore.ts (db0 SQL)"]
  end

  Upstream["randomuser.me HTTPS API (3000ms timeout)"]
  CDN["Static Assets (/assets/* & /src/globalAsset/*)"]

  Browser --> AppRoot
  Config --> AppRoot
  AppRoot --> EntryRunner --> EntryPages
  AppRoot --> TrgRunner --> TrgPages
  AppRoot -- "fetch /api/* (8000ms timeout)" --> Express
  AppRoot -- "fetch /api/* (Cloudflare _routes.json)" --> CFWorker
  Express --> Engine
  CFWorker --> Engine
  Engine -- "mode='auto' optional fetch" --> Upstream
  Browser -- "CDN / static files" --> CDN
```

---

## Key Architectural Principles

1. **Single JSON-Serializable Config:** `src/App.Config.ts` defines all page IDs, route IDs, default views, popup timers, profile defaults, and per-page `pages` configs so DB storage, server, edge, and browser share one contract.
2. **Zero-Node Core Engine & Edge SQL Layer:** `src/core/apiEngine.ts` and `src/core/db/{schema,sqlStateStore}.ts` use zero Node built-ins, letting `npm run cf:build` compile `functions/` cleanly with `0` Node built-in imports while `nodeDbAdapter.ts` (`node:sqlite`, `pg`) remains strictly Node-only.
3. **Strict Page Component Isolation:** Each entry or target page owns its private `layout/`, `sections/`, `ui/`, `page.config.tsx`, and popup modules under `src/components/{entryPages,trgpages}/<Page>/`. Only `src/components/shared/` (`ErrorBoundary.tsx` and `MainLayout.tsx`) is global.
4. **TopNav Isolation:** `<TopNav />` renders inside `<MainLayout />` strictly when `activeView === 'chats'` and `activeEntryPageId === 'facebook-messenger'`. Target pages (`windowsLight`, `SupportPage`) and `InstagramEntryPage` render full-viewport without Facebook navigation chrome.
5. **Graceful Offline & Storage Degradation:** If `/api/*` or a remote DB fails/times out, the UI keeps operating cleanly using built-in `CHAT_LIST`, deterministic Mulberry32 USA Girls generation, local `/src/globalAsset/` portraits, and `<Avatar>`'s 3-stage fallback.
