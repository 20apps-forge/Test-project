# Interface Overview

**Messaging Workspace** wraps the entire screen inside `MainLayout` (`h-screen w-screen flex flex-col overflow-hidden bg-fb-bg`): a fixed `56px` (`h-14`) **Top Navigation Bar** (`TopNav`) above a full-height workspace body that renders one of three views (`AppView`: `'chats'`, `'workspace'`, `'support'`), plus an optional modal overlay (`EntryPopup`).

---

## 1. Global Top Navigation (`TopNav`)
- **Left zone:**
  - `Facebook logo` (`src/globalAsset/entryPages/ChatsPage/photos/logo.webp`).
  - `Search Facebook` input (`hidden md:block`): live-filters conversations in the active entry page via `searchQuery`.
- **Center tabs:**
  - `Home`, `Video`, `Friends`, `Marketplace`, `Gaming`. Clicking any tab sets `activeTopTab` and returns `activeView` to `'chats'`.
- **Right controls:**
  - Grid icon (`Menu` when viewing chats/support, `Back to Messenger chats` when inside Workspace): toggles between `'chats'` and `'workspace'`.
  - Bell icon (`Notifications, 13 unread`) showing badge count `13` (static visual indicator).
  - `Account profile` avatar button (`hidden sm:block`): opens `EntryPopup` with `sourceTrigger: 'account-help'` (defaults to `support-account`).

---

## 2. View `'chats'` — Entry Provider Views (`src/entryPages/`)
Controlled by `EntryPageRenderer` in `src/runner/entryRouting.tsx`:

### A. `facebook-messenger` (`ChatsPage.tsx` — Default)
Three-column responsive layout:
1. **Left — `ChatSidebar` (`w-full md:w-[360px]`):**
   - Header: `Chats` title, `Chat options` (`...` button -> opens `WorkspacePage`), `New message` (pencil icon, visual button).
   - `Search Messenger` input (synced with `searchQuery`).
   - Filter pills: `All`, `Unread`, `Groups`, `Communities`.
   - Scrollable `#chat-list` or empty-state message (`"No conversations match your filter."` + `"Reset filters"` button).
2. **Center — `ChatArea` (`flex-1`):**
   - Header: mobile `Back to chats` button (`md:hidden`), contact avatar & name, `Start a voice call` (visual), `Start a video call` (visual), and `Conversation information` (`Info` icon -> toggles the in-chat search bar).
   - Optional bars: `Search in conversation` bar with `Close conversation search` (`X`), and dismissible red `errorBanner` if sending a message fails.
   - Scrollable `#chat-messages` timeline showing contact hero header, timestamps, incoming text bubbles, `Missed audio call` cards, and blue outgoing bubbles.
   - Bottom `ChatComposer`: 4 media icon buttons (`Open more actions`, `Attach a photo or video`, `Choose a sticker`, `Choose a GIF` — visual controls), `Aa` (`Message`) text input + `Choose an emoji` button, and right action button (`Send message` when text is entered, `Send a like` `👍` when empty).
3. **Right — `ChatInfoPanel` (`w-[340px] hidden lg:flex`):**
   - Contact hero avatar & name.
   - 3 quick action buttons: `Profile` (toggles `Chat info` accordion), `Mute`/`Muted` (toggles server/client mute state), `Search` (toggles in-chat search bar).
   - 4 collapsible accordions: `Chat info`, `Customize chat` (includes `Workspace Tasks` link), `Media, files and links` (lists `http` links found in the thread), and `Privacy & support` (includes `Mute`/`Unmute` and `Open Support Center`, which opens `EntryPopup` with `sourceTrigger: 'privacy-support'`).

### B. `instagram-direct` (`InstagramEntryPage.tsx`)
Two-column responsive layout sharing the same backend `chats`, `threadItems`, and `messageDraft` state:
- **Left (`Direct Messages`):** `"Instagram Entry · N conversations"` subtitle, `Support` button (`onOpenEntryPopup('instagram-support')`), `Search Direct` input, and thread list with active status dots.
- **Center (Direct Thread):** Mobile `Back to chats`, header `Support Center` button (`hidden sm:inline-flex`), visual `Voice call`/`Video call` icons, `Open Workspace` (`Info` icon -> opens `WorkspacePage`), message timeline, and `"Message..."` composer with `Send` (`Send message`) / heart (`Send heart`, sends `'👍'`).

---

## 3. Interstitial Dialog — `EntryPopup` (`src/runner/entryPopup.tsx`)
Opens as a centered modal (`role="dialog"`) over the active view whenever triggered from an entry surface or Workspace:
- Shows `<ProviderName> · <TargetCategory>` badge and `Continue to <TargetTitle>` heading.
- Provides a **Destination Support Page** dropdown (`TRG_PAGE_LIST`: `Messenger Help Center`, `Privacy & Safety Support`, `Account & Provider Diagnostics`).
- Footer buttons: `Workspace` shortcut (closes popup and opens `WorkspacePage`), `Cancel` (closes popup), and `Continue` (routes through `trgCore` to open `SupportPage` with the chosen target).

---

## 4. View `'support'` — `SupportPage` (`src/trgpages/SupportPage.tsx`)
Full-page target screen powered by `src/trgCore/trgRouting.ts`:
- Top action bar: `Workspace Tasks` button and `Back to Entry` button.
- Variant tabs (`role="tablist"`): `General Support` (`support-help`), `Privacy & Safety` (`support-privacy`), `Account Diagnostics` (`support-account`).
- **Recommended Help Topics** card: shows response SLA (`responseEta`), active conversation name, and 3 topic cards.
- **Submit a Support Request** form: `Support request subject` (required), `Support request details` (optional), validation alert if empty, green confirmation banner with `View in Workspace`, and `Submit Support Ticket` button (creates a real task via `POST /api/workspace/tasks` linked to `activeChat?.id`).

---

## 5. View `'workspace'` — `WorkspacePage` (`src/entryPages/WorkspacePage.tsx`)
Full-page control center (`Task & Workspace Control`). See [Dashboard Guide](./dashboard.md) for every field and control.
