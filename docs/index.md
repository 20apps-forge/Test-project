# Messaging Workspace & Support Desk — User & Operator Documentation

Welcome to the official documentation hub for **Messaging Workspace** (`Messenger Clone` in `metadata.json`), an open-source **React 19 + TypeScript + Tailwind CSS v4 + Express** web application featuring switchable inbox views (`Facebook Messenger` and `Instagram Direct`), a confirmation dialog runner (`EntryPopup` in `src/runner/`), an integrated **Support Center** (`src/trgpages/` + `src/trgCore/`), and a **Task & Workspace Control** dashboard (`src/entryPages/WorkspacePage.tsx`).

---

## Documentation Sections

### 1. [Getting Started](./getting-started/index.md)
- [System Requirements](./getting-started/system-requirements.md) — Verified Node.js, TypeScript, Vite, and Express versions.
- [Installation](./getting-started/installation.md) — Installing npm dependencies cleanly.
- [First-Time Setup](./getting-started/first-time-setup.md) — Environment variables (`.env.example`), port `3000`, and seed state behavior.
- [Activation & Startup Verification](./getting-started/activation.md) — Starting dev/production servers and verifying `GET /api/health`.

### 2. [Interface & Navigation Guides](./guides/index.md)
- [Interface Overview](./guides/interface-overview.md) — Every view (`chats`, `workspace`, `support`), responsive breakpoints, and layout zones.
- [Navigation](./guides/navigation.md) — TopNav tabs, Messenger/Direct switching, mobile back button, and `Escape` key hierarchy.
- [Task & Workspace Control Dashboard](./guides/dashboard.md) — Provider/Target runner controls, task creation, status cycling, and chat jump links.

### 3. [Step-by-Step Workflows](./workflows/index.md)
- [Messaging, Search & Filters](./workflows/messaging-and-filters.md) — Selecting chats, searching, filtering (`All`, `Unread`, `Groups`, `Communities`), sending text/likes, and muting.
- [Entry Popup & Support Center](./workflows/entry-popup-and-support.md) — Triggering `EntryPopup`, switching destination support categories, and submitting support tickets.
- [Workspace Tasks](./workflows/workspace-tasks.md) — Creating linked tasks, cycling `Pending -> In Progress -> Done`, and navigating back to threads.

### 4. [Application Settings & Configuration](./settings/index.md)
- [Application Settings](./settings/application-settings.md) — Why there is no Settings modal, live Workspace provider/target selectors, and source-level defaults (`ACTIVE_ENTRY_PAGE_ID`, `ACTIVE_TRG_PAGE_ID`, `buildEntryPopupConfig`, `APP_CONFIG`).

### 5. [Help & Reference](./help/index.md)
- [Troubleshooting](./help/troubleshooting.md) — Resolving API errors, port `3000` conflicts, build issues, and ErrorBoundary fallbacks.
- [FAQ](./help/faq.md) — Common questions about persistence, providers, support routing, and tests.
- [Current Limitations](./help/limitations.md) — Exact list of in-memory storage boundaries and visual-only placeholder buttons.
