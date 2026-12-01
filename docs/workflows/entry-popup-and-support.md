# Entry Popup & Support Center Workflow

Connects provider inbox views (`src/entryPages/`), the confirmation dialog (`src/runner/entryPopup.tsx`), target routing (`src/trgCore/trgRouting.ts`), and Support Center views (`src/trgpages/SupportPage.tsx`).

---

## Step 1: Trigger `EntryPopup`
Open the interstitial dialog from any entry trigger:
- **Messenger `ChatInfoPanel` -> `Privacy & support` -> `Open Support Center`** (`sourceTrigger: 'privacy-support'` -> defaults to `support-privacy`).
- **TopNav `Account profile` avatar** (`sourceTrigger: 'account-help'` -> defaults to `support-account`).
- **Instagram Direct `Support` or `Support Center` button** (`sourceTrigger: 'instagram-support'` -> defaults to `ACTIVE_TRG_PAGE_ID`, `support-help`).
- **Workspace `Trigger Entry Popup` button** (`sourceTrigger: 'manual'` -> preselects the currently configured `activeTrgPageId`).

## Step 2: Review or Override Destination Inside `EntryPopup`
Inside the popup (`role="dialog"`):
1. Inspect the active provider and category subtitle (e.g., `Facebook Messenger · Privacy & Safety`).
2. Optionally change **Destination Support Page** in the dropdown (`Messenger Help Center`, `Privacy & Safety Support`, or `Account & Provider Diagnostics`).
3. Choose an action:
   - **`Continue`:** Sets `activeTrgPageId`, closes the popup, and opens `SupportPage` (`activeView: 'support'`).
   - **`Workspace`:** Closes the popup and opens `WorkspacePage`.
   - **`Cancel`**, **`Close popup` (`X`)**, or **`Escape` key:** Dismisses the popup without leaving the current view.

## Step 3: Browse Help Topics & Submit a Support Ticket
On `SupportPage`:
1. Switch between **`General Support`**, **`Privacy & Safety`**, and **`Account Diagnostics`** using the top pill tabs to preview each category's SLA (`responseEta`) and 3 recommended help topics.
2. Fill out **Submit a Support Request**:
   - **`Support request subject`** (required; submitting blank triggers `"Please enter a support subject before submitting."`).
   - **`Support request details`** (optional context).
3. Click **`Submit Support Ticket`**:
   - Creates a task via `POST /api/workspace/tasks` titled `[Support: <Category>] <Subject>` and links it to `activeChat?.id` when a chat is active.
   - Displays a green confirmation banner (`Ticket logged: ...`) with a **`View in Workspace`** link.
4. Click **`Back to Entry`** (or press `Escape`) to return to your active provider screen (`ChatsPage` or `InstagramEntryPage`).
