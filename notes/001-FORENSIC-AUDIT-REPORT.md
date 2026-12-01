# 001 — Pre-Phase 01 Forensic Source Code Audit Report

> **Archive Status:** Historical pre-refactor baseline audit (2026-12-01). All 7 findings below were resolved across Phases 01–06 (`src/components/TopNav.tsx` moved to `src/components/layout/`, flat section components moved to `src/components/sections/`, and views organized into `src/entryPages/`).

Every finding below reflects the baseline state at initial capture alongside `/public/assets/aistudio/msg_9769a4b7.html`.

---

## Finding 1 — Missing Node.js Full-Stack Server Entry (`server.ts`)
- **Severity:** High (Architectural Requirement)
- **Evidence Path:** `/package.json` (lines 6–24)
- **Code Proof:**
```json
  "scripts": {
    "dev": "vite --port=3000 --host=0.0.0.0",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
```
- **Audit Note:** `express` (`^4.21.2`), `dotenv` (`^17.2.3`), and `tsx` (`^4.21.0`) are already installed in `/package.json` (lines 21–22, 32), but no `server.ts` exists. All state is ephemeral in React memory (`/src/App.tsx` lines 15–18).
- **Fix Target:** Phase 03 (`server.ts` + `/api/*` + `vite.middlewares` in dev + static `dist/` in production + `"dev": "tsx server.ts"` / `"start": "tsx server.ts"`).

---

## Finding 2 — Duplicated Inline Tailwind Styles Across 4 Feature Components
- **Severity:** Medium (Maintainability / Global UI System)
- **Evidence Paths:**
  - `/src/components/TopNav.tsx` (lines 30–35, 66–82)
  - `/src/components/ChatSidebar.tsx` (lines 34–47, 55–62, 69–82)
  - `/src/components/ChatArea.tsx` (lines 47–67, 96–108)
  - `/src/components/ChatInfoPanel.tsx` (lines 24–50, 54–65)
- **Code Proof (`/src/components/TopNav.tsx` lines 66–72 vs `/src/components/ChatSidebar.tsx` lines 34–40):**
```tsx
// TopNav.tsx lines 66-72
<button
  type="button"
  aria-label="Menu"
  className="relative w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center cursor-pointer transition-colors text-gray-800"
>
  <Grid className="w-5 h-5" />
</button>

// ChatSidebar.tsx lines 34-40
<button
  type="button"
  aria-label="Chat options"
  className="w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors cursor-pointer"
>
  <MoreHorizontal className="w-5 h-5" />
</button>
```
- **Audit Note:** Circular icon buttons, pill search inputs (`bg-[#f0f2f5] rounded-full w-full py-2 pl-9 pr-4...`), filter chips, avatars with status dots, and cards are copy-pasted across components instead of living in a global `src/components/ui/` design kit and `src/index.css` tokens.
- **Fix Target:** Phase 01 (`src/index.css` `@theme` tokens + `src/components/ui/*`).

---

## Finding 3 — `Groups` and `Communities` Filter Logic Is Unimplemented (Silent No-Op)
- **Severity:** High (Broken UI Control)
- **Evidence Path:** `/src/data/mockChats.ts` (lines 122–137) & `/src/components/ChatSidebar.tsx` (lines 4, 65–84)
- **Code Proof (`/src/data/mockChats.ts` lines 124–137):**
```ts
export function filterChats(
  chats: ChatItem[],
  query: string,
  filter: ChatFilter
): ChatItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  return chats.filter((chat) => {
    if (filter === 'Unread' && !chat.isUnread) return false;
    if (normalizedQuery && !chat.name.toLowerCase().includes(normalizedQuery)) {
      return false;
    }
    return true;
  });
}
```
- **Audit Note:** `ChatItem` (`lines 1–11`) has no `category` / `isGroup` / `isCommunity` field, and `filterChats` ignores `filter === 'Groups'` and `filter === 'Communities'`, returning all 9 chats identically to `'All'`.
- **Fix Target:** Phase 04 (Add optional `chatType?: 'direct' | 'group' | 'community'` preserving existing items such as `id: 5` `عيلة 7 نجوم 🥰🥰😂` as group, plus unit test).

---

## Finding 4 — Empty Array Null-Safety Edge Case in `getActiveChat` & Missing Empty List State
- **Severity:** High (Runtime Edge-Case Bug)
- **Evidence Paths:**
  - `/src/data/mockChats.ts` (lines 139–145)
  - `/src/components/ChatSidebar.tsx` (lines 87–137)
- **Code Proof (`/src/data/mockChats.ts` lines 139–145):**
```ts
export function getActiveChat(chats: ChatItem[], activeChatId: number): ChatItem {
  return (
    chats.find((chat) => chat.id === activeChatId) ??
    chats.find((chat) => chat.isActive) ??
    chats[0]
  );
}
```
- **Audit Note:** If `chats` is empty (`[]`) — for example during async API loading or error recovery — `chats[0]` is `undefined`, causing `activeChat.id` in `/src/App.tsx` (line 29) and `activeChat.avatar` in `/src/components/ChatArea.tsx` (line 36) to throw `TypeError: Cannot read properties of undefined`. Also `/src/components/ChatSidebar.tsx` renders blank space when `filteredChats.length === 0`.
- **Fix Target:** Phase 04 & Phase 05 (Null-safe `getActiveChat` returning `ChatItem | null`, fallback empty state UI in `ChatSidebar` and `ChatArea`).

---

## Finding 5 — Shared Hardcoded `CALL_HISTORY` Shown for Every Contact
- **Severity:** Medium (Data Coupling Bug)
- **Evidence Paths:** `/src/App.tsx` (lines 36–41) & `/src/data/mockChats.ts` (lines 106–113)
- **Code Proof (`/src/App.tsx` lines 36–41):**
```tsx
        <ChatArea
          activeChat={activeChat}
          callHistory={CALL_HISTORY}
          messageDraft={messageDraft}
          onMessageDraftChange={setMessageDraft}
        />
```
- **Audit Note:** Switching to any other conversation (e.g., `Hesham Qarawi` id `1` or `Wafaa Qarawi` id `3`) updates the header avatar/name (`activeChat`), but still renders Ahmed's 6 `CALL_HISTORY` timestamps (`5/3/21`, `2/15/25`, etc.).
- **Fix Target:** Phase 03 / Phase 04 (Per-chat message/call timeline map seeded with Ahmed's exact 6 calls on `id: 4` and realistic thread entries for chats `1–3, 5–9`).

---

## Finding 6 — Unwired Toolbar Controls (Composer Submit, TopNav Tabs, InfoPanel Accordions & Quick Actions)
- **Severity:** Medium (Incomplete Interactivity)
- **Evidence Paths:**
  - `/src/components/ChatArea.tsx` (lines 156–189): `input` has no `onKeyDown` / `<form onSubmit>` and `ThumbsUp` button has no `onClick`.
  - `/src/components/TopNav.tsx` (lines 4–10, 30–35, 44–60): `NAV_TABS` has static `active: true` on Home; `Search Facebook` input is uncontrolled.
  - `/src/components/ChatInfoPanel.tsx` (lines 24–65): `Profile`, `Mute`, `Search` buttons and `ACCORDION_TITLES` buttons have no click state or collapsible content.
- **Audit Note:** None of these controls should open a "Settings modal"; instead they must integrate cleanly into the Task/Workspace control layer (`src/core/`) and inline UI panels.
- **Fix Target:** Phase 02 (`src/core/` Workspace & Task state) + Phase 05 (Interactive wiring without altering default visual appearance).

---

## Finding 7 — Missing Image Fallback & Responsive Mobile Drawer Handling
- **Severity:** Low / Medium (Resilience & Small Viewport Polish)
- **Evidence Paths:**
  - `/src/components/ChatSidebar.tsx` (lines 28, 101–105): Fixed `w-[360px]` causes cramped center pane on `< 640px` mobile viewports; `<img>` tags lack `onError` fallback.
  - `/src/components/ChatArea.tsx` (lines 35–39, 77–81, 91–95) & `/src/components/ChatInfoPanel.tsx` (lines 15–19): External `pravatar.cc` images lack fallback initials/avatar handling.
- **Fix Target:** Phase 01 (`Avatar` global UI component with `onError` fallback) + Phase 05 (Responsive mobile chat toggle preserving desktop 3-column layout).

---

## Global Scope Lock Rules (Mandatory for All Phases)
1. **Never delete or break** the 9 baseline chats, Ahmed's 6 missed call items, the 3-column Messenger desktop layout (`1440x900`), or the exact baseline palette (`#f0f2f5`, `#ebf5ff`, `#8b5cf6`, `blue-600`, `red-500`).
2. **No Settings Modal:** All app/workspace/task controls live in `src/core/` and workspace views/bars — never inside a Settings popup modal.
3. **One Phase at a Time:** Each phase may ONLY modify files listed in its **Scope Lock Allowed Files** table.
4. **Gate Before Advancing:** Every phase must pass `npx --yes tsx --test`, `npm run lint`, and `npm run build` before updating `notes/003-PHASE-COMPLETION-LOG.md`.
