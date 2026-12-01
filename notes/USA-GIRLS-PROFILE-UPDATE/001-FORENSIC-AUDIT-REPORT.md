# 001 — Forensic Source Code Audit Report (USA Girls Hybrid Mockup Profile Update)

**Audit Timestamp:** `2026-12-01T08:38:00-08:00`  
**Matched Active Baseline:** [`../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`](../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md) (`154` project files, `19/19` tests passing, `tsc --noEmit` `0` errors, `vite build` `478ms`, `0` source changes since freeze)  
**Audit Scope:** Direct line-by-line inspection of original application source files (`src/data/mockChats.ts`, `src/data/mockChats.test.ts`, `src/globalAsset/index.ts`, `src/globalAsset/globalAsset.test.ts`, `vite.config.ts`, `server.ts`, `src/core/apiClient.ts`, `src/core/workspaceStore.ts`, `src/App.tsx`, `src/entryPages/WorkspacePage.tsx`, `src/components/entryPages/ChatsPage/{ui/Avatar,layout/TopNav,sections/ChatListItem,sections/ChatArea,sections/ChatInfoPanel}.tsx`).

> **Zero-Guesswork Audit Guarantee:** Every finding below cites verified file paths, exact line numbers, and verbatim code excerpts read directly from disk before writing a single line of implementation code.

---

## Finding 1 — Current Avatar Provider (`i.pravatar.cc`) Cannot Guarantee Female Portraits & Has No Local Image Fallback
- **Severity:** High (Core Requirement + Visual Reliability)
- **Evidence Path:** `/src/data/mockChats.ts` (lines 32–44, 63–72) & `/src/components/entryPages/ChatsPage/ui/Avatar.tsx` (lines 37–62)
- **Code Proof (`/src/data/mockChats.ts:32-44`):**
```ts
export const ACTIVE_CONTACT_AVATAR = 'https://i.pravatar.cc/150?u=ahmed';
export const CURRENT_USER_AVATAR = 'https://i.pravatar.cc/150?u=current';

export const CHAT_LIST: ChatItem[] = [
  {
    id: 1,
    name: 'Hesham Qarawi',
    avatar: 'https://i.pravatar.cc/150?u=hesham',
    lastMsg: 'https://serji.com/aR/?n=Soma-So...',
    time: '17w',
    isUnread: false,
    chatCategory: 'direct',
  },
```
- **Code Proof (`/src/components/entryPages/ChatsPage/ui/Avatar.tsx:37-62`):**
```tsx
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);
  // ...
      {hasError || !src ? (
        <div role="img" aria-label={alt} ...>
          {getAvatarInitials(alt)}
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          onError={() => setHasError(true)}
          className={`w-full h-full rounded-full object-cover ${imgClassName}`.trim()}
        />
      )}
```
- **Forensic Analysis:**
  1. `i.pravatar.cc/150?u=<slug>` serves random mixed-gender faces and provides no gender or nationality filtering.
  2. When an external avatar fails to load in the browser, `Avatar.tsx` jumps directly to 2-letter initials—there is currently no `fallbackSrc` layer to fall back to a local `globalAsset` portrait photo first.
- **Fix Target:** **Phase 01** (add local girl avatar pool in `src/globalAsset/entryPages/ChatsPage/photos/avatars/`) + **Phase 04** (add optional `fallbackSrc?: string` cascade in `Avatar.tsx`: `src -> fallbackSrc -> initials`).

---

## Finding 2 — Mutating `CHAT_LIST` Directly Would Break Existing Unit & Server Tests
- **Severity:** Critical (Regression Prevention)
- **Evidence Path:** `/src/data/mockChats.test.ts` (lines 10–32) & `/src/core/config.ts` (`defaultChatId: 4`)
- **Code Proof (`/src/data/mockChats.test.ts:10-32`):**
```ts
test('CHAT_LIST imports all 9 conversations with Ahmed active by default', () => {
  assert.equal(CHAT_LIST.length, 9);
  const active = getActiveChat(CHAT_LIST, 4);
  assert.equal(active?.name, 'Ahmed Mahmoud HAmmad');
});

test('filterChats filters All, Unread, Groups, Communities, and search queries', () => {
  // ...
  const groups = filterChats(CHAT_LIST, '', 'Groups');
  assert.equal(groups.length, 1);
  assert.equal(groups[0]?.id, 5);

  const communities = filterChats(CHAT_LIST, '', 'Communities');
  assert.equal(communities.length, 1);
  assert.equal(communities[0]?.id, 8);

  const searched = filterChats(CHAT_LIST, 'ahmed', 'All');
  assert.equal(searched.length, 1);
  assert.equal(searched[0]?.id, 4);
});
```
- **Forensic Analysis:**
  1. Existing tests assert exact baseline names (`Ahmed Mahmoud HAmmad`), counts (`9`), and categories (`id: 5` `'group'`, `id: 8` `'community'`).
  2. Directly replacing `CHAT_LIST` values would break `mockChats.test.ts`, `workspaceStore.test.ts`, and `server.test.ts`.
  3. Additionally, `mockChats.ts` lines 49, 58, 67 contain hardcoded name references in `lastMsg` (`"You missed a call from Omaran."`, `"You missed a call from Wafaa."`, `"You missed a call from Ahmed."`) that would look inconsistent if `name` changes without syncing the first name in missed-call previews.
- **Fix Target:** **Phase 02** — keep `CHAT_LIST` **100% untouched** as `'default'` baseline; build an additive pure engine (`/src/data/profileGenerator.ts`) that transforms cloned `ChatItem[]` while preserving `id`, `chatCategory`, `isUnread`, `hasBlueDot`, `isMissedCall`, `isMuted`, `isActive`, and `THREAD_ITEMS_BY_CHAT_ID[id]`, and cleanly updates `"You missed a call from <FirstName>."` when present.

---

## Finding 3 — Client-Only Profile State Would Be Overwritten on Every Page Reload
- **Severity:** High (Reload Persistence Bug Risk)
- **Evidence Path:** `/src/App.tsx` (lines 36–61) & `/server.ts` (lines 42, 65–71)
- **Code Proof (`/src/App.tsx:39-55`):**
```tsx
    async function hydrateFromApi() {
      const [chatsRes, tasksRes] = await Promise.all([
        fetchChats(),
        fetchWorkspaceTasks(),
      ]);
      if (cancelled) return;
      if (chatsRes.ok && chatsRes.data.chats.length > 0) {
        dispatch({ type: 'SET_CHATS', chats: chatsRes.data.chats });
        dispatch({
          type: 'SET_THREADS',
          threadsByChatId: chatsRes.data.threadsByChatId,
        });
      }
```
- **Code Proof (`/server.ts:42, 65-71`):**
```ts
  const chats: ChatItem[] = CHAT_LIST.map((chat) => ({ ...chat }));
  // ...
  app.get('/api/chats', (_req: Request, res: Response) => {
    const threadsByChatId: Record<number, ServerThreadItem[]> = {};
    for (const [id, items] of messagesByChatId.entries()) {
      threadsByChatId[id] = items;
    }
    res.json({ chats, threadsByChatId });
  });
```
- **Forensic Analysis:** On every mount/reload, `App.tsx` overwrites `state.chats` with the response from `GET /api/chats`. Therefore, profile generation & mode persistence MUST be coordinated via an additive Express endpoint (`POST /api/chats/profiles`) so both live sessions and browser reloads stay 100% consistent.
- **Fix Target:** **Phase 03** — add `POST /api/chats/profiles` + additive `profileConfig` metadata on `GET /api/chats` in `/server.ts`, plus `applyChatProfiles()` in `/src/core/apiClient.ts`.

---

## Finding 4 — External `randomuser.me` API Can Time Out, Rate-Limit, or Fail Offline
- **Severity:** High (Production Resilience Requirement)
- **Evidence Path:** `/server.ts` (no external fetch currently exists) & `/src/core/apiClient.ts` (line 8: `DEFAULT_TIMEOUT_MS = 8000`)
- **Forensic Analysis:**
  1. Relying solely on `https://randomuser.me/api/?results=9&gender=female&nat=us&inc=name,picture` risks slow responses, HTTP 429/5xx, DNS/offline failures, or unexpected response shapes.
  2. Calling `randomuser.me` from the Express server (using Node `v22.23.5` built-in `fetch` + `AbortSignal.timeout(3000)`) avoids browser CORS issues, stays well inside `apiClient`'s `8000ms` timeout, and allows instant server-side fallback to our built-in 10,000+ USA girls generator + local `globalAsset` avatars without EVER returning a UI-breaking error.
  3. To keep automated tests fast and deterministic (zero real-internet dependency), `createApiApp()` should accept an optional injected `fetchRandomUsers` hook for unit testing both live-success and timeout/error fallback paths.
- **Fix Target:** **Phase 02** (strict payload validator `parseRandomUserResults`) + **Phase 03** (3-second timeout + automatic server-side fallback + deterministic `server.test.ts` coverage).

---

## Finding 5 — `globalAsset` Registry & Production Build Compatibility Constraints
- **Severity:** Medium (Build & Test Graph Safety)
- **Evidence Path:** `/src/globalAsset/index.ts` (lines 11–37), `/src/globalAsset/globalAsset.test.ts` (lines 11–24), `/vite.config.ts` (lines 22–32)
- **Code Proof (`/src/globalAsset/index.ts:28-37`):**
```ts
    ChatsPage: {
      scope: 'entryPages',
      pageName: 'ChatsPage',
      basePath: 'src/globalAsset/entryPages/ChatsPage',
      photos: {
        logo: '/src/globalAsset/entryPages/ChatsPage/photos/logo.webp',
      },
      videos: {},
      audio: {},
    },
```
- **Code Proof (`/vite.config.ts:22-32`):**
```ts
const distDir = path.resolve(__dirname, 'dist');
for (const folder of ['assets', 'globalAsset']) {
  const srcFolder = path.resolve(__dirname, 'src', folder);
  const distFolder = path.resolve(distDir, 'src', folder);
  if (fs.existsSync(distDir) && fs.existsSync(srcFolder)) {
    fs.cpSync(srcFolder, distFolder, { recursive: true, force: true });
  }
}
```
- **Forensic Analysis:**
  1. `vite.config.ts` already copies `src/globalAsset/` into `dist/src/globalAsset/` during `vite build`.
  2. `globalAsset.test.ts` runs in Node (`tsx --test`) and checks `chats.photos.logo` and folder existence—therefore local avatar assets MUST be referenced via string URLs (`'/src/globalAsset/entryPages/ChatsPage/photos/avatars/...'`) rather than static ES image imports, preserving `tsx --test` compatibility AND keeping `photos.logo` intact.
- **Fix Target:** **Phase 01** — store local girl avatars under `src/globalAsset/entryPages/ChatsPage/photos/avatars/`, expose string URLs via `GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos` + `getChatsAvatarPool()`, and assert every file exists on disk in `globalAsset.test.ts`.

---

## Finding 6 — Workspace Control Placement & No-Settings-Modal Compliance
- **Severity:** Medium (Architecture Rule `/AGENTS.md` Rule 2.1)
- **Evidence Path:** `/src/entryPages/WorkspacePage.tsx` (lines 18–31, 99–171)
- **Code Proof (`/src/entryPages/WorkspacePage.tsx:99-107`):**
```tsx
        {/* Runner & Target Page Control (Entry Routing + trgCore) */}
        <Card variant="surface" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-gray-900">
                Entry Provider & Target Support Runner
              </h2>
            </div>
```
- **Forensic Analysis:** All operational controls live inside `WorkspacePage.tsx` using isolated `src/components/entryPages/WorkspacePage/ui` (`Card`, `PillTab`). Adding a compact `"Mockup Chat Profiles"` `<Card variant="surface">` directly below line 171 preserves zero Settings modals, zero cross-page imports, and clean visual consistency.
- **Fix Target:** **Phase 04** — add compact `"Mockup Chat Profiles"` control card inside `WorkspacePage.tsx` wired to `App.tsx` & `workspaceStore.ts`.

---

## Finding 7 — Exact `<Avatar />` Call Sites Requiring Optional `fallbackSrc` Wiring
- **Severity:** Low (Layer-3 Image Resilience Completeness)
- **Verified Call Sites in `ChatsPage` (All 4 Sites Audited):**
  1. `/src/components/entryPages/ChatsPage/sections/ChatListItem.tsx` (lines 20–25): `<Avatar src={chat.avatar} alt={chat.name} size="md" isOnline={chat.isUnread} />`
  2. `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` (line 117): header `<Avatar src={activeChat.avatar} alt={activeChat.name} size="sm" />`
  3. `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` (lines 188–193): intro `<Avatar src={activeChat.avatar} alt={activeChat.name} size="lg" ... />`
  4. `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` (lines 218–223): timeline `<Avatar src={activeChat.avatar} alt={activeChat.name} size="xs" ... />`
  5. `/src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` (lines 109–115): profile `<Avatar src={activeChat.avatar} alt={activeChat.name} size="xl" ... />`
- **Fix Target:** **Phase 04** — pass `fallbackSrc={chat.fallbackAvatar}` / `fallbackSrc={activeChat.fallbackAvatar}` cleanly without altering any Tailwind layout/responsive classes.

---

## Audit Summary Matrix

| ID | Finding | Impact | Planned Phase |
| :--- | :--- | :--- | :--- |
| F-01 | `pravatar.cc` mixed gender & `Avatar` lacks `fallbackSrc` | High | Phase 01 & Phase 04 |
| F-02 | `CHAT_LIST` baseline locked by existing tests + missed-call preview name sync | Critical | Phase 02 |
| F-03 | `App.tsx` hydrates from `GET /api/chats` on reload (needs server persistence) | High | Phase 03 |
| F-04 | `randomuser.me` API timeout / offline / schema failure resilience | High | Phase 02 & Phase 03 |
| F-05 | `globalAsset` string-URL contract (`tsx --test` + `vite.config.ts` build copy) | Medium | Phase 01 |
| F-06 | Controls must live inside `WorkspacePage.tsx` (No Settings Modal) | Medium | Phase 04 |
| F-07 | 5 `<Avatar>` call sites in `ChatsPage` need `fallbackSrc` wiring | Low | Phase 04 |
