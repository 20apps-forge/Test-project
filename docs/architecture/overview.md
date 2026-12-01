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
    EntryPages["entryPages/ (ChatsPage | InstagramEntryPage | WorkspacePage)"]
    TrgPages["trgpages/ (SupportPage | WindowsLightPage)"]
  end

  subgraph ApiAdapters["Dual Runtime Adapters (/api/*)"]
    Express["server.ts (Node 22 + Express 4 + vite.middlewares)"]
    CFWorker["functions/api/[[path]].ts (Cloudflare Pages Functions)"]
    Engine["src/core/apiEngine.ts (Web Standard Request -> Response)"]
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

1. **Single JSON-Serializable Config:** `src/App.Config.ts` defines all page IDs, route IDs, default views, popup timers, and profile defaults so server, edge, and browser share one contract.
2. **Zero-Node Core Engine:** `src/core/apiEngine.ts` uses only Web Standard `Request`, `Response`, `Headers`, `URL`, `AbortController`, and `TextEncoder`, letting `npm run cf:build` compile `functions/` cleanly with `0` Node built-in imports.
3. **Strict Page Component Isolation:** Each entry or target page owns its private `layout/`, `sections/`, `ui/`, and popup modules under `src/components/{entryPages,trgpages}/<Page>/`. Only `src/components/shared/ErrorBoundary.tsx` is global.
4. **TopNav Isolation:** `<TopNav />` renders inside `<MainLayout />` strictly when `activeView === 'chats'` and `activeEntryPageId === 'facebook-messenger'`. Target pages (`windowsLight`, `SupportPage`) and `InstagramEntryPage` / `WorkspacePage` render full-viewport without Facebook navigation chrome.
5. **Graceful Offline Degradation:** If `/api/*` is unreachable or `randomuser.me` fails/times out, the UI keeps operating using built-in `CHAT_LIST`, deterministic Mulberry32 USA Girls generation, local `/src/globalAsset/` portraits, and `<Avatar>`'s 3-stage fallback.
