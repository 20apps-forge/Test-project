# 001 — Scope Lock & Implementation Plan (`WINDOWS-LIGHT-BG-AUDIO-UPDATE`)

- **Locked Starting Baseline:** [`../BASELINE/59_POST_POPUP_SETTINGS_HYBRID_BASELINE_FREEZE.md`](../BASELINE/59_POST_POPUP_SETTINGS_HYBRID_BASELINE_FREEZE.md) (`Baseline 59` — `138/138` tests PASS)
- **Date:** `2026-12-15`

---

## 1. Requirements Locked
1. Download `https://res.cloudinary.com/qunqg4us/video/upload/v1797375296/win.mp3` into `src/globalAsset/trgpages/windowsLight/audio/win.mp3` and register it in `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.audio.bgMusic` and `src/pages/trg/windowsLight/page.manifest.json`.
2. Resolve audio local-first via `resolveWindowsLightAudio()` (mirroring `resolveWindowsLightBackground()`), and fall back directly to `https://res.cloudinary.com/qunqg4us/video/upload/v1797375296/win.mp3` both when no local audio asset is present AND when `<audio>` encounters a runtime `onError` load failure (guarded to a single fallback transition so no infinite loop occurs).
3. Play continuously (`loop = true`, `volume = 1.0`, `muted = false`) on `WindowsLightPage` with **zero user mute/control UI**:
   - Attempt `audio.play()` immediately on mount (succeeds immediately when routed from an Entry Page click).
   - Attach unlock listeners on `pointerdown`, `click`, `touchstart`, `keydown`, `wheel`, `scroll`, and `mousemove` (`passive: true`), calling `audio.play().catch(() => {})` until playback actually starts, then removing the unlock listeners automatically once playing (`!audio.paused`).
   - Pause and reset cleanly on `WindowsLightPage` unmount.

---

## 2. Strict Scope Lock

### Allowed Files ONLY
- `src/globalAsset/trgpages/windowsLight/audio/win.mp3` *(new downloaded binary)*
- `src/globalAsset/index.ts`
- `src/globalAsset/globalAsset.test.ts`
- `src/components/trgpages/windowsLight/audioResolver.ts` *(new pure resolver)*
- `src/components/trgpages/windowsLight/index.ts`
- `src/components/trgpages/windowsLight/windowsLight.test.ts`
- `src/pages/trg/windowsLight/page.manifest.json`
- `src/pages/trg/windowsLight/Page.tsx`
- `src/generated/pages.manifest.gen.ts` *(via `npm run pages:sync`)*
- `notes/WINDOWS-LIGHT-BG-AUDIO-UPDATE/*`, `notes/{MANIFEST,003-PHASE-COMPLETION-LOG,005-ACTUAL-IMPLEMENTATION-STATUS}.md`, `project/changelog/phase-and-update-logs.md`, `project/modules/data-and-testing.md`, `/MEMORY.md`

### Forbidden Files (Zero Edits)
- `src/pages/entry/**`, `src/components/entryPages/**`, `src/pages/trg/SupportPage/**`, `src/App.tsx`, `src/App.Config.ts`, `src/runner/**`, `src/trgCore/**`, `admin/**`, `functions/**`, `server.ts`, `manage/**`
