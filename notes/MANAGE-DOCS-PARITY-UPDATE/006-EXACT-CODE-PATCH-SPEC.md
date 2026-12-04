# `006` — Exact Code Patch Spec (`MANAGE-DOCS-PARITY-UPDATE`)

> **Scope:** `Phase 01` (`MD-01`, `MD-02`, `MD-03`, `MD-04`)

---

## Patch 1 (`MD-01`) — `manage/schema/trg-page.props.schema.md` (L28–29)

### Before
```markdown
- Optional decision-logging callback (used by `windowsLight`):
  `onLogAction?: (title: string, linkedChatId?: number, details?: string) => Promise<boolean> | boolean | void;`
```

### After
```markdown
- Optional decision callback (used by `windowsLight`, passed as `onDecision={props.onWindowsLightDecision}` in `TrgPageRenderer.tsx` L55):
  `onDecision?: (decision: 'allow' | 'deny') => void;`
```

---

## Patch 2 (`MD-02`) — `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md` (L70–72)

### Before
```markdown
1. Add the new ID to `ENTRY_PAGE_IDS` and `ProviderEntryPageId` in `src/App.Config.ts`.
2. Add default page config handling in `src/App.Config.ts` (`DEFAULT_GLOBAL_APP_CONFIG.pages`).
3. Ensure `src/runner/entryRouting.tsx` recognizes the page ID in `EntryPageRenderer`.
```

### After
```markdown
1. Add the new ID to `ENTRY_PAGE_IDS` and `PROVIDER_ENTRY_PAGE_IDS` in `src/App.Config.ts` (`ProviderEntryPageId` is derived automatically).
2. Add default page config handling to `PAGES_CONFIG` (exposed via `GLOBAL_APP_CONFIG.pages`) in `src/App.Config.ts`.
3. Ensure `src/runner/entryRouting.tsx` recognizes the page ID in `EntryPageRenderer`.
```

---

## Patch 3 (`MD-03`) — `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md` (L80)

### Before
```markdown
1. Add route ID(s) to `TRG_PAGE_IDS` / `TrgPageId` in `src/App.Config.ts`.
```

### After
```markdown
1. Add page/route IDs to `TRG_PAGE_IDS` and `TRG_ROUTE_IDS` in `src/App.Config.ts` (`TrgPageId` is aliased in `src/trgCore/trgRouting.ts`).
```

---

## Patch 4 (`MD-04`) — `scripts/sync-pages.ts` (L60–66)

### Before
```ts
    if (validation.manifest.group !== group) {
      throw new Error(
        `[pages:sync] Group mismatch in ${path.relative(ROOT_DIR, manifestPath)}: expected "${group}", got "${validation.manifest.group}"`
      );
    }

    manifests.push(validation.manifest);
```

### After
```ts
    if (validation.manifest.group !== group) {
      throw new Error(
        `[pages:sync] Group mismatch in ${path.relative(ROOT_DIR, manifestPath)}: expected "${group}", got "${validation.manifest.group}"`
      );
    }

    if (validation.manifest.folderName !== folderName) {
      throw new Error(
        `[pages:sync] Folder mismatch in ${path.relative(ROOT_DIR, manifestPath)}: expected "${folderName}", got "${validation.manifest.folderName}"`
      );
    }

    manifests.push(validation.manifest);
```
