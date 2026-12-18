# Page-Isolated Component Architecture, Layout & Messenger Sections

All UI primitives, layout wrappers, and feature sections are scoped by page under `src/components/entryPages/<Page>/` and `src/components/trgpages/<Page>/` so multiple entry and target pages can evolve independently without cross-page styling or symbol collisions. Only `src/components/shared/` (`ErrorBoundary.tsx` and `MainLayout.tsx`) is shared globally at the app root.

---

## 1. Shared Root Wrappers (`src/components/shared/`)
- `ErrorBoundary.tsx` (`ErrorBoundary`): React ErrorBoundary catching runtime render exceptions with a `"Reload view"` recovery card, exported via `/src/components/shared/index.ts` and wrapping `<App />` in `/src/main.tsx`.
- `MainLayout.tsx` (`MainLayout`): Shared full-viewport `h-screen flex-col` application shell placing optional `topNav` above the flexible page region, imported by `/src/App.tsx` and re-exported by `ChatsPage/layout/MainLayout.tsx`.

---

## 2. `ChatsPage` Components (`src/components/entryPages/ChatsPage/`)

### A. UI Primitives (`ChatsPage/ui/`)
Exported cleanly via `/src/components/entryPages/ChatsPage/ui/index.ts`. Theme tokens (`--color-fb-bg`, `--color-fb-active`, `--color-call-accent`) are defined in `/src/index.css`.

| File | Exports | What It Does & Why Used | Where Used |
| :--- | :--- | :--- | :--- |
| `Avatar.tsx` | `Avatar`, `getAvatarInitials` | Renders circular contact avatar (`xs`–`xl`), optional green active dot (`isOnline`), and synchronous key-scoped 3-stage fallback (`primary` `src` -> optional `fallbackSrc` local `globalAsset` portrait -> 2-letter `getAvatarInitials(alt)`) without stale-frame flashes on chat switch or shuffle. | `TopNav`, `ChatListItem`, `ChatArea`, `ChatInfoPanel` |
| `IconButton.tsx` | `IconButton` | Circular action button (`neutral`, `ghost`, `accent`; sizes `sm`, `md`, `lg`, `auto`) with optional red notification `badgeCount`. | `TopNav`, `ChatSidebar`, `ChatArea`, `ChatComposer` |
| `SearchInput.tsx` | `SearchInput` | Pill search input (`rounded-full bg-fb-bg`) with leading Lucide `Search` icon. | `TopNav`, `ChatSidebar`, `ChatArea` |
| `PillTab.tsx` | `PillTab` | Filter button with `aria-pressed={active}` and Messenger blue active fill (`bg-blue-50 text-blue-600`). | `ChatSidebar` |
| `Card.tsx` | `Card` | Rounded container (`bubble` variant `#f0f2f5`, `surface` variant white + hairline border). | `ChatArea` |
| `Accordion.tsx` | `Accordion` | Accessible expandable row (`aria-expanded`) with rotating `ChevronDown` icon. | `ChatInfoPanel` |

### B. Layout Shell (`ChatsPage/layout/`)
- `MainLayout.tsx` (`MainLayout`): Re-exports shared `MainLayout` from `src/components/shared/MainLayout.tsx`.
- `TopNav.tsx` (`TopNav`): Renders a 3-column-aligned top navigation bar matching desktop `ChatSidebar` (`md:w-[232px] lg:w-[276px] xl:w-[340px] 2xl:w-[360px]`) and `ChatInfoPanel` (`md:w-[204px] lg:w-[244px] xl:w-[310px] 2xl:w-[340px]`) widths: left Facebook logo image (`src/globalAsset/entryPages/ChatsPage/photos/logo.webp`) + read-only `Search Facebook` input, 5 evenly distributed full-height center navigation tabs (`Home`, `Video`, `Friends`, `Marketplace`, `Gaming`; `flex-1 min-w-0 max-w-[128px] h-full` with flush `bottom-0` active bar and `aria-current="page"`), and right `Menu`, `Notifications` (`13` badge), and `Account profile` avatar button (wired to `onAccountProfileClick`).

### C. Messenger Sections (`ChatsPage/sections/`)
- `ChatSidebar.tsx` (`ChatSidebar`): Progressive desktop (`md:w-[232px] lg:w-[276px] xl:w-[340px] 2xl:w-[360px]`) / full-width mobile sidebar with `Chats` header, `Chat options`, `New message` button, `Search Messenger` input, 4 compact filter chips (`All`, `Unread`, `Groups`, `Communities`), scrollable `ChatListItem` rows, and `"No conversations match your filter."` + `"Reset filters"` empty state.
- `ChatListItem.tsx` (`ChatListItem`): Individual conversation row displaying `Avatar` (with `fallbackSrc={chat.fallbackAvatar}`), bold unread styling, missed-call red text, timestamp, and `hasBlueDot`.
- `ChatArea.tsx` (`ChatArea`): Active read-only thread panel with mobile `Back to chats` button (`md:hidden`), contact header (`Phone`, `Video`, `Info`), collapsible `"Search in conversation"` bar (`Close conversation search`), dismissible `role="alert"` `errorBanner`, auto-scrolling call/message timeline (`Missed audio call` cards + incoming/outgoing text bubbles; all 3 `Avatar` sites wired with `fallbackSrc={activeChat.fallbackAvatar}`), and read-only bottom `ChatComposer` preview bar.
- `ChatComposer.tsx` (`ChatComposer`): Read-only composer bar displaying configured placeholder and action icons.
- `ChatInfoPanel.tsx` (`ChatInfoPanel`): Right panel visible on all desktop widths (`hidden md:flex md:w-[204px] lg:w-[244px] xl:w-[310px] 2xl:w-[340px]`) showing avatar/name (`fallbackSrc={activeChat.fallbackAvatar}`), `Profile` (toggles `Chat info`), `Mute`/`Muted` status indicator, `Search` (toggles in-chat search), and 4 `Accordion` sections (`Chat info`, `Customize chat`, `Media, files and links`, `Privacy & support` with `"Open Support Center"` trigger).

---

## 3. Isolated `InstagramEntryPage`, `VidOxo01EntryPage`, `SupportPage` & `windowsLight` Components
Each remaining page owns its own independent `{layout,sections,ui}/` tree plus optional page-scoped popup modules (`entryPopup.tsx` / `trgPopup.tsx`) with zero runtime imports from `ChatsPage`:
- **`src/components/entryPages/ChatsPage/entryPopup.tsx` & `page.config.tsx`**: Exported `ChatsEntryPopup` (accepts optional `config?: ChatsPageConfig['entryPopup']`) — compact Facebook-header consent modal timed on `ChatsPage` entry via `resolveTimedEntryPopupSettings(pageConfig.entryPopup, popupConfig)` (`pageConfig.entryPopup.{enabled, autoShowOnEntry, autoShowDelayMs}` with nullish `popupConfig` fallback), backdrop-click locked (explicit `Accept`, `Ignore`, `×` controls only); plus `page.config.tsx` exporting pure JSON-serializable `CHATS_PAGE_CONFIG` & `resolveChatsPageConfig()`, consumed across `TopNav`, `ChatSidebar`, `ChatArea`, `ChatComposer`, `ChatInfoPanel`, and `ChatsEntryPopup` with 1:1 defaults.
- **`src/components/entryPages/InstagramEntryPage/`** (`ui/{Avatar,IconButton,SearchInput,index}.ts`, `entryPopup.tsx` exporting `InstagramEntryPopup` with optional `config` timed independently via `resolveTimedEntryPopupSettings(pageConfig.entryPopup, popupConfig)`, `page.config.tsx` exporting `INSTAGRAM_PAGE_CONFIG` & `resolveInstagramPageConfig()` wired via `InstagramEntryPage`, plus placeholder `layout/.gitkeep`, `sections/.gitkeep`): Neutral-toned UI primitives (`bg-neutral-100`, `text-neutral-800`) tailored for Instagram Direct.
- **`src/components/entryPages/VidOxo01EntryPage/`** (`page.config.tsx` exporting pure JSON-serializable `VID_OXO_01_PAGE_CONFIG` & `resolveVidOxo01PageConfig()` with numeric clamping and array-item fallback; `ui.tsx` exporting `buildVidOxoStyleVars`, `VidOxoScopedStyles`, `VidOxoLogo`, `VidOxoSearchBar`, `VidOxoVideoCard`; `sections.tsx` exporting `VidOxoTopThinBar`, `VidOxoMainHeader`, `VidOxoCategoryNavBar`, `VidOxoVideoGrid`; `entryPopup.tsx` exporting `VidOxoEntryPopup`; `index.ts`): Responsive full-config-freedom dark video catalog entry kit using `lucide-react` icons only.
- **`src/components/trgpages/SupportPage/`** (`ui/{Card,PillTab,index}.ts`, `trgPopup.tsx` exporting `SUPPORT_TRG_POPUPS` derived from `SUPPORT_PAGE_CONFIG.trgPopups`, `resolveSupportTrgPopup`, `SupportTrgPopup` with optional `trgPopupsConfig`, `page.config.tsx` exporting `SUPPORT_PAGE_CONFIG` & `resolveSupportPageConfig()` wired via `SupportPage`, plus placeholder `layout/.gitkeep`, `sections/.gitkeep`): Isolated surface `Card` and `PillTab` controls for read-only `SupportPage.tsx`.
- **`src/components/trgpages/windowsLight/`** (`backgroundResolver.ts`, `trgPopup.tsx` exporting `TopBannerTrgPopup` & `MainDialogTrgPopup` with optional `config` and icons loaded from `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos`, `sections/NoticeModels.tsx` exporting fixed bottom-right `FloatingCardNoticeModel` (`fixed bottom-11 right-3 z-40`) & read-only `BottomBarNoticeModel` with optional `config`, `page.config.tsx` exporting `WINDOWS_LIGHT_PAGE_CONFIG` & `resolveWindowsLightPageConfig()` wired via `WindowsLightPage`, `windowsLight.test.ts`, `index.ts`): Compact responsive light-theme popup & notice model stack for `WindowsLightPage`.
- Namespace barrels `/src/components/entryPages/index.ts` and `/src/components/trgpages/index.ts` re-export each page bundle (`ChatsPageComponents`, `InstagramEntryPageComponents`, `SupportPageComponents`, `WindowsLightComponents`, including each page's `page.config.tsx` exports) without symbol collisions.
