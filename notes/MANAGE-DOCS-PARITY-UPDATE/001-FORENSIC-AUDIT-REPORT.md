# `001` — Forensic Audit Report (`MANAGE-DOCS-PARITY-UPDATE`)

> **Matched Baseline:** [`notes/BASELINE/17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md`](../BASELINE/17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md)  
> **Source Audit:** [`notes/016-MANAGE-DOCS-AND-GUIDELINES-FORENSIC-AUDIT-REPORT.md`](../016-MANAGE-DOCS-AND-GUIDELINES-FORENSIC-AUDIT-REPORT.md)

---

## Verified Findings (`MD-01` – `MD-04`)

### `MD-01` — `manage/schema/trg-page.props.schema.md` (`onLogAction` vs `onDecision`)
- **Doc ([`manage/schema/trg-page.props.schema.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/schema/trg-page.props.schema.md#L28-L29) L28–29):**
```markdown
- Optional decision-logging callback (used by `windowsLight`):
  `onLogAction?: (title: string, linkedChatId?: number, details?: string) => Promise<boolean> | boolean | void;`
```
- **Live Code ([`src/trgCore/TrgPageRenderer.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/trgCore/TrgPageRenderer.tsx#L25) L25, L55 & [`src/pages/trg/windowsLight/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/trg/windowsLight/Page.tsx#L21) L21):**
```tsx
  onWindowsLightDecision?: (decision: 'allow' | 'deny') => void;
...
      onDecision={props.onWindowsLightDecision}
```

### `MD-02` — `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md` (`DEFAULT_GLOBAL_APP_CONFIG.pages` & `ProviderEntryPageId`)
- **Doc ([`manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md#L70-L72) L70–72):**
```markdown
1. Add the new ID to `ENTRY_PAGE_IDS` and `ProviderEntryPageId` in `src/App.Config.ts`.
2. Add default page config handling in `src/App.Config.ts` (`DEFAULT_GLOBAL_APP_CONFIG.pages`).
3. Ensure `src/runner/entryRouting.tsx` recognizes the page ID in `EntryPageRenderer`.
```
- **Live Code ([`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts#L67-L91) L67–70, L91, L207–223):** `PROVIDER_ENTRY_PAGE_IDS` feeds `ProviderEntryPageId`, and `PAGES_CONFIG` feeds `GLOBAL_APP_CONFIG.pages` (no `DEFAULT_GLOBAL_APP_CONFIG` exists).

### `MD-03` — `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md` (`TrgPageId` Location)
- **Doc ([`manage/docs/03-CREATE-TRG-PAGE-GUIDE.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/docs/03-CREATE-TRG-PAGE-GUIDE.md#L80) L80):**
```markdown
1. Add route ID(s) to `TRG_PAGE_IDS` / `TrgPageId` in `src/App.Config.ts`.
```
- **Live Code ([`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts#L75-L94) L75–94 & [`src/trgCore/trgRouting.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/trgCore/trgRouting.ts#L11) L11):** `src/App.Config.ts` defines `TRG_PAGE_IDS` and `TRG_ROUTE_IDS`, while `TrgPageId` is exported from `src/trgCore/trgRouting.ts`.

### `MD-04` — `scripts/sync-pages.ts` Missing `folderName` Parity Check
- **Rule ([`manage/AGENTS.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/AGENTS.md#L21) L21 & [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js#L153-L156) L153–156):** `manifest.folderName` must equal the exact directory name.
- **Live Code ([`scripts/sync-pages.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/scripts/sync-pages.ts#L60-L66) L60–66):** Checks `validation.manifest.group !== group` only, omitting `validation.manifest.folderName !== folderName`.
