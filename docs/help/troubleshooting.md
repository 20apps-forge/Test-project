# Troubleshooting

All error messages and codes below are verified directly against `src/core/apiClient.ts`, `server.ts`, `src/components/shared/ErrorBoundary.tsx`, and `src/components/entryPages/ChatsPage/sections/ChatArea.tsx`.

---

## 1. Error Banner When Sending a Message
- **Symptom:** A red banner (`role="alert"`) appears above the message timeline.
- **Common Causes & Fixes:**
  - `"Message text must be between 1 and 2000 characters"` (`INVALID_MESSAGE`): Shorten the message to `2000` characters or fewer, or ensure it isn't whitespace only.
  - `"Unable to reach the server."` (`NETWORK_ERROR`): Confirm the Express server (`npm run dev` or `npm start`) is running and reachable on port `3000`.
  - `"Request timed out. Please try again."` (`TIMEOUT`, triggered after `8000ms` in `apiClient.ts`): Retry sending after verifying server responsiveness via `GET /api/health`.
- Click **Dismiss** inside the banner (or send a valid message) to clear the alert.

## 2. "No conversations match your filter." / "No Direct threads match your search."
- **Cause:** Active search text (`searchQuery`) combined with a filter pill (`Unread`, `Groups`, `Communities`) matched `0` chats.
- **Fix:** Click **Reset filters** (Messenger) / **Reset search** (Instagram Direct), or press `Escape` when the sidebar search query is non-empty.

## 3. Blank Screen or "Something went wrong" Fallback (`ErrorBoundary`)
- **Cause:** Uncaught React rendering exception caught by `src/components/shared/ErrorBoundary.tsx`.
- **Fix:** Click **Reload view** to reset `ErrorBoundary` state, or reload the browser tab.

## 4. Production Mode (`npm start`) Serves Blank or 404 UI
- **Cause:** `NODE_ENV=production tsx server.ts` serves static files from `dist/`, which does not exist until built.
- **Fix:** Run `npm run build` before `npm start`.

## 5. Missing Contact Profile Pictures (Colored Initials Circles Shown Instead)
- **Cause:** Offline environment or blocked requests to `https://i.pravatar.cc/150?u=...`.
- **Behavior:** Not an error — `Avatar.tsx` (in `src/components/entryPages/ChatsPage/ui/` and `InstagramEntryPage/ui/`) intentionally falls back to two-letter initials (`getAvatarInitials`) when an avatar image fails to load.

## 6. Empty Form Validation Alerts
- **Workspace task form:** Submitting without text shows `"Please enter a workspace task title."`
- **Support ticket form (`SupportPage`):** Submitting without a subject shows `"Please enter a support subject before submitting."`
