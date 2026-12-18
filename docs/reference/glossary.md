# Glossary

| Term | Meaning in `messenger-clone` |
| :--- | :--- |
| **`entryPages`** | Top-level read-only entry view surfaces (`src/pages/entry/` & `src/entryPages/`): `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`), and `VidOxo01EntryPage` (`vid-oxo-01`). |
| **`trgpages`** | Target destination pages (`src/trgpages/`) rendered via `TrgPageRenderer` after confirming an entry popup or timed `autoTrgRouting`: `SupportPage` (`support-center`) and `WindowsLightPage` (`windows-light-page`). |
| **`TrgRouteId`** | Target route identifier in `TRG_ROUTE_IDS`: `'support-help' | 'support-privacy' | 'support-account' | 'windows-light'`. |
| **`EntryPopup` vs `<Page>EntryPopup`** | `src/runner/entryPopup.tsx` renders the shared config-driven confirmation dialog triggered by UI actions; `<Page>EntryPopup` (e.g., `ChatsEntryPopup`) lives inside page-isolated component directories for timed/surface-specific entry modals. |
| **`trgPopup` & `NoticeModel`** | Target-page popup dialogs (`TopBannerTrgPopup`, `MainDialogTrgPopup`, `SupportTrgPopup`) and persistent/floating notice components (`FloatingCardNoticeModel`, `BottomBarNoticeModel`) inside `src/components/trgpages/`. |
| **`apiEngine`** | Runtime-agnostic Web Standard request handler (`src/core/apiEngine.ts`) shared identically by Node Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`). |
| **`globalAsset`** | Centralized typed media registry (`src/globalAsset/index.ts`) and per-page directory tree copied selectively into `dist/src/globalAsset/` at build time. |
| **`autoTrgRouting`** | Boolean flag in `src/App.Config.ts` (`ROUTING_CONFIG`) enabling one-shot automatic routing from `chats` to `activeTrgPageId` after `autoTrgRoutingDelayMs`. |
