# 006 — Exact Code & Patch Specification (`VID-OXO-01-ENTRY-PAGE-UPDATE`)

- **Matched Baseline:** `Baseline 65` (`notes/BASELINE/65_PRE_VID_OXO_01_ENTRY_PAGE_BASELINE_FREEZE.md`)
- **Reference HTML:** `public/assets/aistudio/vedio-pages_1a26b014.html`

---

## 1. Phase 01 File Blueprint & Exact Contracts

### 1.1 Pure-JSON Config Contract (`src/components/entryPages/VidOxo01EntryPage/page.config.tsx`)
- **Mandatory Constraint (`src/components/pageConfig.test.ts:35-50`):** Zero `import` statements, zero JSX tags, zero `window`/`document` refs.
- **Top-Level Sections (Every section renders as its own `<Card>` in `admin/src/components/ConfigSection.tsx:629-638`):**
  1. `pageId: 'vid-oxo-01'` *(read-only in Admin)*
  2. `theme`:
     - `pageBg: '#0f0f0f'`
     - `topBarBg: '#000000'`
     - `headerBg: '#1b1b1b'`
     - `navBarBg: '#000000'`
     - `cardThumbBg: '#222222'`
     - `searchBg: '#333333'`
     - `accentColor: '#ff9900'`
     - `accentTextColor: '#000000'`
     - `textColor: '#ffffff'`
     - `mutedTextColor: '#aaaaaa'`
     - `verifiedBadgeColor: '#1da1f2'`
  3. `layout`:
     - `contentWidthPercent: 84` *(clamped `50..100`)*
     - `maxWidthPx: 1800` *(clamped `600..2400`)*
     - `desktopColumns: 4` *(clamped `1..6`)*
     - `tabletColumns: 3` *(clamped `1..6`)*
     - `portraitColumns: 2` *(clamped `1..4`)*
     - `mobileColumns: 1` *(clamped `1..4`)*
     - `cardRadiusPx: 8` *(clamped `0..24`)*
  4. `topBar`:
     - `enabled: true`
     - `hideOnSmallDesktop: true`
     - `links: [{ id: string, label: string, showInfoIcon: boolean, trigger: string }]`
  5. `header`:
     - `showMenuButton: true`
     - `showGenderSwitch: true`
     - `showHeartButton: true`
     - `showBrandLogo: true`
     - `brandLeftText: 'VID'`
     - `brandRightText: 'OXO'`
     - `showSearchBar: true`
     - `searchPlaceholder: 'Search Videos'`
     - `showPromoButton: true`
     - `promoButtonLabel: 'Featured Clips'`
     - `promoShowInfoIcon: true`
     - `promoTrigger: 'manual'`
     - `showUploadButton: true`
     - `uploadTrigger: 'manual'`
     - `showProfileButton: true`
     - `profileTrigger: 'manual'`
  6. `navBar`:
     - `enabled: true`
     - `items: [{ id: string, label: string, category: string, hasDropdown: boolean, hasInfoIcon: boolean, trigger: string }]`
  7. `videoGrid`:
     - `videosPerPage: 24` *(clamped `1..100`)*
     - `showDurationBadge: true`
     - `showVerifiedBadge: true`
     - `showViewsCount: true`
     - `viewsSuffix: 'views'`
     - `defaultTrigger: 'manual'`
     - `emptySearchMessage: 'No videos match your active filters.'`
     - `resetFiltersLabel: 'Reset filters'`
     - `videos: [{ id: string, title: string, owner: string, verified: boolean, views: string, duration: string, category: string, thumbnailUrl: string, trigger: string }]` *(24 deterministic default cards seeded with `https://picsum.photos/seed/{10..33}/600/338` matching `vedio-pages_1a26b014.html:361`)*
  8. `entryPopup`:
     - `enabled: true`
     - `autoShowOnEntry: true`
     - `autoShowDelayMs: 2500` *(clamped `0..120000`)*
     - `brandTitle: 'VIDOXO'`
     - `message: 'Continue to verify age preferences, recommended creator channels, and video playback settings.'`
     - `acceptLabel: 'Accept'`
     - `ignoreLabel: 'Ignore'`
     - `closeAriaLabel: 'Close notice'`

### 1.2 Manifest Contract (`src/pages/entry/VidOxo01EntryPage/page.manifest.json`)
- Passed directly to `validatePageManifest()` (`src/core/pageManifest.ts:397-523`):
  ```json
  {
    "schemaVersion": 1,
    "pageId": "vid-oxo-01",
    "group": "entry",
    "folderName": "VidOxo01EntryPage",
    "routeIds": ["vid-oxo-01"],
    "meta": {
      "providerName": "VidOxo 01",
      "title": "VidOxo 01 Tube UI",
      "label": "VidOxo 01 Video Entry",
      "description": "Responsive full-config-freedom dark video grid entry page."
    },
    "assets": { "photos": {}, "videos": {}, "audio": {} },
    "config": { "...": "1:1 parity with VID_OXO_01_PAGE_CONFIG" }
  }
  ```

### 1.3 Page Wrapper & Auto-Codegen Targets
- `src/pages/entry/VidOxo01EntryPage/Page.tsx`:
  - Exports `VID_OXO_01_ENTRY_PAGE_ID = 'vid-oxo-01'`, `VID_OXO_01_POPUP_SESSION_KEY = 'entry_popup_seen:vid-oxo-01'`, `readSessionPopupDismissed`, `markSessionPopupDismissed`, `resolveTimedEntryPopupSettings`, `VidOxo01EntryPage`, and `export default VidOxo01EntryPage`.
  - Uses `resolveVidOxo01PageConfig(pageConfig)` defensively so missing/partial overrides always render safely.
- `npm run pages:sync` regenerates:
  - `src/generated/pages.manifest.gen.ts` (`PAGE_MANIFESTS['vid-oxo-01']`, `INSTALLED_ENTRY_MANIFESTS`, `INSTALLED_ENTRY_PAGE_IDS`, `DEFAULT_PAGES_CONFIG['vid-oxo-01']`)
  - `src/generated/pages.ui.gen.ts` (`ENTRY_PAGE_COMPONENTS['vid-oxo-01'] = EntryPage_2`)

---

## 2. Phase 02 Exact Code Patch (`admin/src/components/ConfigSection.tsx`)

### Target: `admin/src/components/ConfigSection.tsx:106-131` (`VID-04`, `ERR-VID-06`)

**BEFORE (Live Baseline 65):**
```ts
function getNumericRule(pathStr: string, leafKey: string): NumericRule | null {
  if (pathStr === 'profiles.apiTimeoutMs' || leafKey === 'apiTimeoutMs') {
    return {
      min: 500,
      max: 60000,
      integer: true,
      hint: 'Enter an integer between 500 and 60000 ms.',
    };
  }
  if (pathStr === 'site.defaultChatId' || leafKey === 'defaultChatId') {
    return {
      min: 1,
      integer: true,
      hint: 'Enter a positive integer (>= 1).',
    };
  }
  if (leafKey.endsWith('DelayMs') || pathStr.startsWith('pages.')) {
    return {
      min: 0,
      max: 120000,
      integer: true,
      hint: 'Enter an integer between 0 and 120000 ms.',
    };
  }
  return null;
}
```

**AFTER (Phase 02 Patch):**
```ts
function getNumericRule(pathStr: string, leafKey: string): NumericRule | null {
  if (pathStr === 'profiles.apiTimeoutMs' || leafKey === 'apiTimeoutMs') {
    return {
      min: 500,
      max: 60000,
      integer: true,
      hint: 'Enter an integer between 500 and 60000 ms.',
    };
  }
  if (pathStr === 'site.defaultChatId' || leafKey === 'defaultChatId') {
    return {
      min: 1,
      integer: true,
      hint: 'Enter a positive integer (>= 1).',
    };
  }
  if (leafKey.endsWith('DelayMs')) {
    return {
      min: 0,
      max: 120000,
      integer: true,
      hint: 'Enter an integer between 0 and 120000 ms.',
    };
  }
  if (leafKey === 'mobileColumns' || leafKey === 'portraitColumns') {
    return {
      min: 1,
      max: 4,
      integer: true,
      hint: 'Enter an integer between 1 and 4.',
    };
  }
  if (leafKey.endsWith('Columns')) {
    return {
      min: 1,
      max: 6,
      integer: true,
      hint: 'Enter an integer between 1 and 6.',
    };
  }
  if (leafKey === 'contentWidthPercent') {
    return {
      min: 50,
      max: 100,
      integer: true,
      hint: 'Enter an integer between 50 and 100 (%).',
    };
  }
  if (leafKey === 'maxWidthPx') {
    return {
      min: 600,
      max: 2400,
      integer: true,
      hint: 'Enter an integer between 600 and 2400 px.',
    };
  }
  if (leafKey === 'videosPerPage') {
    return {
      min: 1,
      max: 100,
      integer: true,
      hint: 'Enter an integer between 1 and 100.',
    };
  }
  if (leafKey === 'cardRadiusPx') {
    return {
      min: 0,
      max: 24,
      integer: true,
      hint: 'Enter an integer between 0 and 24 px.',
    };
  }
  if (pathStr.startsWith('pages.')) {
    return {
      min: 0,
      max: 120000,
      integer: true,
      hint: 'Enter an integer between 0 and 120000.',
    };
  }
  return null;
}
```
- Note: Also export `getNumericRule` (or test via existing exported test helpers) so `scripts/adminApp.test.ts` can verify every numeric branch directly.
