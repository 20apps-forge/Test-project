# Global UI Kit, Layout & Messenger Sections

## 1. Global UI Primitives (`src/components/ui/`)
Exported cleanly via `/src/components/ui/index.ts`. Theme tokens (`--color-fb-bg`, `--color-fb-active`, `--color-call-accent`) are defined in `/src/index.css`.

| File | Exports | What It Does & Why Used | Where Used |
| :--- | :--- | :--- | :--- |
| `Avatar.tsx` | `Avatar`, `getAvatarInitials` | Renders circular contact avatar (`xs`–`xl`), optional green active dot (`isOnline`), and automatic 2-letter initials fallback (`getAvatarInitials`) if image load fails (`onError`). | `TopNav`, `ChatListItem`, `ChatArea`, `ChatInfoPanel`, `InstagramEntryPage` |
| `IconButton.tsx` | `IconButton` | Circular action button (`neutral`, `ghost`, `accent`; sizes `sm`, `md`, `lg`, `auto`) with optional red notification `badgeCount`. | `TopNav`, `ChatSidebar`, `ChatArea`, `ChatComposer`, `InstagramEntryPage` |
| `SearchInput.tsx` | `SearchInput` | Pill search input (`rounded-full bg-fb-bg`) with leading Lucide `Search` icon. | `TopNav`, `ChatSidebar`, `ChatArea`, `InstagramEntryPage` |
| `PillTab.tsx` | `PillTab` | Filter/tab button with `aria-pressed={active}` and Messenger blue active fill (`bg-fb-active text-blue-600`). | `ChatSidebar`, `WorkspacePage`, `SupportPage` |
| `Card.tsx` | `Card` | Rounded container (`bubble` variant `#f0f2f5`, `surface` variant white + hairline border). | `ChatArea`, `WorkspacePage`, `SupportPage` |
| `Accordion.tsx` | `Accordion` | Accessible expandable row (`aria-expanded`) with rotating `ChevronDown` icon. | `ChatInfoPanel` |
| `ErrorBoundary.tsx` | `ErrorBoundary` | React ErrorBoundary catching runtime render exceptions with a `"Reload view"` recovery card. | `/src/main.tsx` wrapping `<App />` |

---

## 2. Layout Shell (`src/components/layout/`)
- `MainLayout.tsx` (`MainLayout`): Full-viewport `h-screen flex-col` shell placing `topNav` above the flexible page region.
- `TopNav.tsx` (`TopNav`): Renders left Facebook logo image (`src/globalAsset/entryPages/ChatsPage/photos/logo.webp`) + `Search Facebook` input, 5 center navigation tabs (`Home`, `Video`, `Friends`, `Marketplace`, `Gaming`) with `aria-current="page"`, and right `Menu` (`Grid` toggle for Workspace), `Notifications` (`13` badge), and `Account profile` avatar button (wired to `onAccountProfileClick`).

---

## 3. Messenger Sections (`src/components/sections/`)
- `ChatSidebar.tsx` (`ChatSidebar`): `360px` desktop / full-width mobile sidebar with `Chats` header, `Chat options` (`onOpenWorkspace`), `New message` button, `Search Messenger` input, 4 filter chips (`All`, `Unread`, `Groups`, `Communities`), scrollable `ChatListItem` rows, and `"No conversations match your filter."` + `"Reset filters"` empty state.
- `ChatListItem.tsx` (`ChatListItem`): Individual conversation row displaying `Avatar`, bold unread styling, missed-call red text, timestamp, and `hasBlueDot`.
- `ChatArea.tsx` (`ChatArea`): Active thread panel with mobile `Back to chats` button (`md:hidden`), contact header (`Phone`, `Video`, `Info`), collapsible `"Search in conversation"` bar (`Close conversation search`), dismissible `role="alert"` `errorBanner`, auto-scrolling call/message timeline (`Missed audio call` cards + incoming/outgoing text bubbles), and bottom `ChatComposer`.
- `ChatComposer.tsx` (`ChatComposer`): Controlled `<form>` composer switching dynamically between `"Send a like"` (`ThumbsUp` -> `'👍'`) when empty and `"Send message"` (`SendHorizontal`) when text is entered.
- `ChatInfoPanel.tsx` (`ChatInfoPanel`): Right `340px` panel (`hidden lg:flex`) showing avatar/name, `Profile` (toggles `Chat info`), `Mute`/`Muted` (`PATCH /api/chats/:id/mute`), `Search` (toggles in-chat search), and 4 `Accordion` sections (`Chat info`, `Customize chat`, `Media, files and links`, `Privacy & support` with `"Open Support Center"` trigger).
