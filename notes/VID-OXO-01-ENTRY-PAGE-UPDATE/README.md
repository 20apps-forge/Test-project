# `notes/VID-OXO-01-ENTRY-PAGE-UPDATE/` — Scope-Locked Update Track

## Purpose
This directory holds the complete **Baseline 65**-locked forensic audit, strict per-phase **Scope Lock** (`001`), 3-phase A–Z roadmap (`002`), phase completion log (`003`), error-handling specification (`004`), actual implementation tracker (`005`), and verbatim code patch specification (`006`) for creating the new **`vid-oxo-01`** ("Full Config Freedom" Responsive Video Tube Entry Page) based on `public/assets/aistudio/vedio-pages_1a26b014.html`.

## When To Use
- **Before implementing Phase 01, 02, or 03:** Read `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`, `002-PHASE-ROADMAP.md`, and `006-EXACT-CODE-PATCH-SPEC.md`.
- **Immediately after completing each phase:** Update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, `project/changelog/phase-and-update-logs.md`, and root `MEMORY.md` with exact verified test/lint/build/browser results.

## Non-Negotiable Track Rules
- Never modify files outside the active phase's **Allowed Files** Scope Lock.
- Keep existing pages (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`), `manage/`, `server.ts`, `functions/`, and `migrations/` 100% untouched.
- Replace all CDN FontAwesome `<i class="fa-*">` icons from `vedio-pages_1a26b014.html` with `lucide-react` icons.
