# AUTO-TRG-ROUTING-ENTRY-POPUP-FIX

## Purpose
Records the scope lock, root-cause forensic note, implementation plan, and completion verification for fixing the bug where enabling `Global App Config -> Auto Target Routing` suppressed Entry Page timed popups (`ChatsPage` and `InstagramEntryPage`).

## When to Use
- Before and after implementing the `Auto Target Routing` + Entry Popup decoupling fix.
- When auditing how `routing.autoTrgRouting` interacts with per-page `entryPopup.autoShowDelayMs`.

## Update Instructions
Update `MANIFEST.md` whenever any file is added or renamed in this folder, and record final verification evidence in `003-PHASE-COMPLETION-LOG.md`.
