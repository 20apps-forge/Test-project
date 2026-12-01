# Internal Systems

Detailed mechanics of the core subsystems powering state, profile generation, avatar resilience, and asset bundling.

---

## 1. `workspaceReducer` State Machine (`src/core/workspaceStore.ts`)

`workspaceReducer` manages 28 pure synchronous transitions:
- **Chat selection & read sync (`SELECT_CHAT`):** Sets `activeChatId`, `mobileShowThread: true`, closes `isInChatSearchOpen`, clears `inChatSearchQuery`, and optimistically marks `isUnread: false` & `hasBlueDot: false` on the selected chat before `App.tsx` fires `PATCH /api/chats/:id/read`.
- **View switching (`SET_VIEW`):** Updates `activeView` (`'chats' | 'workspace' | 'support'`) and closes any open `entryPopup`.
- **Popup flow (`OPEN_ENTRY_POPUP`, `CLOSE_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`):** Resolves `targetPageId` safely through `resolveTargetByTrigger` / `resolveTargetPage`, and `CONTINUE_FROM_POPUP` atomically closes the popup, sets `activeTrgPageId`, and transitions `activeView: 'support'`.
- **Escape handling (`HANDLE_ESCAPE`):** Highest priority closes `entryPopup.isOpen` if open; otherwise delegates to `resolveEscapeAction()` (`'clear-search'` clears `searchQuery`; `'return-chats'` returns from `'workspace'` or `'support'` back to `'chats'`).

---

## 2. 3-Layer Fail-Safe USA Girls Profile Engine

1. **Layer 1 — Upstream `randomuser.me` Fetch (`apiEngine.ts` + `profileGenerator.ts`):**
   - In `mode: 'auto'`, the backend requests `https://randomuser.me/api/?results=${neededCount}&gender=female&nat=us&inc=name,picture` bounded by `AbortController` (`appConfig.profiles.apiTimeoutMs`, default `3000ms`).
   - `parseRandomUserResults()` validates `https:` URLs and unique full names. Partial responses are padded via `mergeIdentitiesWithBuiltinFallback()`.
2. **Layer 2 — Deterministic Built-In Generator (`profileGenerator.ts`):**
   - Used directly at `t=0ms` boot, when `mode === 'builtin'`, or automatically on upstream errors (`sourceUsed: 'builtin-fallback'`).
   - Uses a Mulberry32 seeded PRNG (`createSeededRng`) to permute `100` `USA_GIRL_FIRST_NAMES` × `100` `USA_LAST_NAMES` (`10,000` unique combinations) paired with shuffled `CHATS_LOCAL_AVATAR_POOL` portraits (`girl-01.jpg`..`girl-12.jpg`).
   - If the client cannot reach `/api/chats/profiles`, `App.tsx` executes the identical generator locally and sets a non-blocking `profileNotice` banner in `WorkspacePage`.
3. **Layer 3 — Browser `<Avatar>` 3-Stage Cascade (`ChatsPage/ui/Avatar.tsx`):**
   - Uses synchronous key-scoped state (`${src}::${fallbackSrc ?? ''}`) so image URL changes never flash stale state for 1 frame.
   - `onError` transitions cleanly through `'primary' -> 'fallback' (local girl-*.jpg) -> 'initials'` (`getAvatarInitials(alt)` circular badge).

---

## 3. Vite Asset Filtering & Chunk Splitting (`vite.config.ts`)

- **Custom Plugin `copy-unbundled-src-assets` (`apply: 'build'`):** Copies `src/assets/` and `src/globalAsset/` into `dist/src/...` after Vite bundles JS/CSS, filtering out `.ts`, `.tsx`, `.mts`, `.cts`, `.d.ts`, `.map`, `.md`, and `.gitkeep` via `isDeployableStaticAsset()`, pruning empty subdirectories (`pruneEmptyDirectories`), and stripping `dist/assets/aistudio/` so local reference uploads are never deployed.
- **Manual Rollup Chunks:** Splits `react`/`react-dom` into `vendor-react` and `lucide-react` into `vendor-icons`.
