# 006 — Exact Code Patch & Technical Contract Specification

**Anchored Baseline:** [`../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`](../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md)  
**Purpose:** Single source of truth for exact TypeScript interfaces, API payload/response schemas, local asset URLs, and line-level patch targets before starting `Phase 01`.

---

## 1. Phase 01 Contract — `src/globalAsset/index.ts`

- **Directory Created (Phase 01 Verified):** `/src/globalAsset/entryPages/ChatsPage/photos/avatars/`
- **Files:** `girl-01.jpg` through `girl-12.jpg` (`12` compact unique JPEG female portrait assets, `65,273 B` total, served directly as `/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-XX.jpg` in both Vite dev and `dist/` production build via `/vite.config.ts:22-32`).
- **Additive Exports in `/src/globalAsset/index.ts` (lines 31–86, `photos.logo` untouched):**
```ts
export const CHATS_LOCAL_AVATAR_POOL: readonly string[] = [
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl01,
  // ... girl02 through girl12 (.jpg)
] as const;

export function getChatsAvatarPool(): readonly string[] {
  return CHATS_LOCAL_AVATAR_POOL;
}
```
- **Why String URLs Only:** Preserves Node `tsx --test` execution (Invariant #4 in `Baseline 03`) without requiring static binary asset loaders in Node tests.

---

## 2. Phase 02 Contract — `src/data/mockChats.ts` & `src/data/profileGenerator.ts`

### A. Minimal 1-Line Interface Addition in `/src/data/mockChats.ts` (line 14–15)
```ts
export interface ChatItem {
  // ... existing fields unchanged
  isMuted?: boolean;
  fallbackAvatar?: string; // Additive optional local fallback URL (CHAT_LIST stays 100% untouched)
}
```

### B. Pure Generator & Parser Contract in `/src/data/profileGenerator.ts`
```ts
export type ProfileMode = 'default' | 'auto' | 'builtin';
export type ProfileScope = 'direct' | 'all';
export type ProfileSourceUsed = 'baseline-default' | 'randomuser-api' | 'builtin-local' | 'builtin-fallback';

export interface ProfileConfig {
  mode: ProfileMode;
  scope: ProfileScope;
  sourceUsed: ProfileSourceUsed;
  seed: number;
  updatedAt: string;
}

export interface GeneratedProfileIdentity {
  name: string;
  firstName: string;
  avatar: string;
  fallbackAvatar: string;
}
```
- **Name Pool:** `100+` USA female first names × `100+` USA surnames (`10,000+` unique combinations) sampled via deterministic seeded PRNG (`mulberry32(seed)`), guaranteeing zero duplicate names or adjacent duplicate avatars within a single batch.
- **Missed-Call Preview Sync:** If a baseline `ChatItem.lastMsg` matches `/^You missed a call from .+\.$/`, `applyProfilesToChats()` rewrites it to `` `You missed a call from ${identity.firstName}.` ``; all other `lastMsg` values (URLs, `"Missed call"`, `"Message unavailable"`, sent messages) stay untouched.
- **Preserved Invariants:** Every chat retains its exact `id`, `chatCategory`, `isUnread`, `hasBlueDot`, `isMissedCall`, `isActive`, `isMuted`, and `threadsByChatId[id]`. When `scope === 'direct'`, `group` (`id: 5`) and `community` (`id: 8`) rows remain completely untouched.

---

## 3. Phase 03 Contract — Express API (`/server.ts` & `/src/core/apiClient.ts`)

### A. Endpoint `POST /api/chats/profiles` (inserted after line 204 in `/server.ts`)
- **Request Body:**
```json
{
  "mode": "auto",
  "scope": "direct",
  "seed": 1733071200
}
```
- **Validation Errors (`400`):**
  - Invalid `mode` (not in `['default', 'auto', 'builtin']`) -> `400 { error: 'Invalid profile mode', code: 'INVALID_PROFILE_MODE' }`
  - Invalid `scope` (not in `['direct', 'all']`) -> `400 { error: 'Invalid profile scope', code: 'INVALID_PROFILE_SCOPE' }`
- **Resolution Flow:**
  1. `mode === 'default'`: Restores baseline `name`, `avatar`, `fallbackAvatar: undefined`, and baseline missed-call `lastMsg` from `CHAT_LIST` (while keeping current `isUnread`/`isMuted`/`messagesByChatId` intact!) -> `200 { chats, profileConfig: { mode: 'default', scope, sourceUsed: 'baseline-default', ... } }`.
  2. `mode === 'builtin'`: Runs `generateUsaGirlIdentities()` + `CHATS_LOCAL_AVATAR_POOL` -> `200 { chats, profileConfig: { mode: 'builtin', scope, sourceUsed: 'builtin-local', ... } }`.
  3. `mode === 'auto'`: Calls `https://randomuser.me/api/?results=9&gender=female&nat=us&inc=name,picture` with `AbortSignal.timeout(3000)`:
     - On valid response -> uses live USA girl names + `picture.medium` AND attaches a local `globalAsset` `fallbackAvatar` to every chat -> `200 { chats, profileConfig: { mode: 'auto', scope, sourceUsed: 'randomuser-api', ... } }`.
     - On timeout, network error, HTTP != 200, or invalid JSON -> **automatically falls back** to `generateUsaGirlIdentities()` + `CHATS_LOCAL_AVATAR_POOL` -> `200 { chats, profileConfig: { mode: 'auto', scope, sourceUsed: 'builtin-fallback', ... } }`.
- **Additive `GET /api/chats` Field (`/server.ts:65-71`):**
  - Returns `{ chats, threadsByChatId, profileConfig }` (100% backwards-compatible with existing tests and clients).

### B. Client API Method (`/src/core/apiClient.ts`)
```ts
export function applyChatProfiles(input: {
  mode: ProfileMode;
  scope: ProfileScope;
  seed?: number;
}) {
  return requestJson<{ chats: ChatItem[]; profileConfig: ProfileConfig }>(
    '/api/chats/profiles',
    { method: 'POST', body: JSON.stringify(input) }
  );
}
```

---

## 4. Phase 04 Contract — `<Avatar>` Cascade & `WorkspacePage` Control Card

### A. 3-Stage Cascade in `/src/components/entryPages/ChatsPage/ui/Avatar.tsx` (lines 5–68)
- Add optional `fallbackSrc?: string;` to `AvatarProps`.
- Replace `hasError: boolean` with `stage: 'primary' | 'fallback' | 'initials'` reset via `useEffect(() => { setStage('primary'); }, [src, fallbackSrc])`.
- Resolution:
  1. `stage === 'primary'` && `src` -> renders `<img src={src} onError={() => setStage(fallbackSrc && fallbackSrc !== src ? 'fallback' : 'initials')} />`
  2. `stage === 'fallback'` && `fallbackSrc` -> renders `<img src={fallbackSrc} onError={() => setStage('initials')} />`
  3. Otherwise -> renders existing 2-letter initials badge (`getAvatarInitials(alt)`).
- Pass `fallbackSrc={chat.fallbackAvatar}` / `fallbackSrc={activeChat.fallbackAvatar}` in:
  - `/src/components/entryPages/ChatsPage/sections/ChatListItem.tsx:20-25`
  - `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx:117, 188-193, 218-223`
  - `/src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx:109-115`

### B. Compact `WorkspacePage.tsx` Control Card (inserted right after line 171 — No Settings Modal)
- Uses ONLY existing `/src/components/entryPages/WorkspacePage/ui` (`Card`, `PillTab`) and `lucide-react` icons (`Users`, `RefreshCw`, `RotateCcw`).
- Controls:
  1. **Mode `<select>` (`id="profile-mode-select"`):** `Auto (randomuser.me API + Built-in Fallback)` | `Built-in Offline (Local Assets)` | `Baseline Default`
  2. **Scope `<select>` (`id="profile-scope-select"`):** `Direct Chats Only (Recommended)` | `All Chats (Include Groups)`
  3. **Action Buttons:** `Shuffle Profiles` (generates new seed & calls `onApplyProfiles`) + `Reset Default` (restores `CHAT_LIST` baseline)
  4. **Compact 1-Line Status:** Displays current active source (`Live randomuser.me API`, `Built-in Fallback (API Offline)`, `Built-in Local Assets`, or `Baseline Default`) + loading state while shuffling.

---

## 5. Exact File-Touch Map (All 5 Phases Combined)

| Action | File Path | Phase |
| :--- | :--- | :---: |
| Create (`12` files) | `/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-{01..12}.webp` | Phase 01 |
| Modify | `/src/globalAsset/index.ts`, `/src/globalAsset/globalAsset.test.ts` | Phase 01 |
| Modify (1 line) | `/src/data/mockChats.ts` (`fallbackAvatar?: string`) | Phase 02 |
| Create (`2` files) | `/src/data/profileGenerator.ts`, `/src/data/profileGenerator.test.ts` | Phase 02 |
| Modify | `/server.ts`, `/server.test.ts`, `/src/core/apiClient.ts` | Phase 03 |
| Modify | `/src/components/entryPages/ChatsPage/ui/Avatar.tsx`, `sections/{ChatListItem,ChatArea,ChatInfoPanel}.tsx` | Phase 04 |
| Modify | `/src/core/workspaceStore.ts`, `/src/core/workspaceStore.test.ts`, `/src/App.tsx`, `/src/entryPages/WorkspacePage.tsx` | Phase 04 |
| Sync Docs | `/notes/**`, `/project/**`, `/docs/**` | Phase 05 |
