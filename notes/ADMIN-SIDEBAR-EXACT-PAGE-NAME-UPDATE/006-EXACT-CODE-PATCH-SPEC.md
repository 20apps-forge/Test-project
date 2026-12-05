# 006 — Exact Code Patch Specification (`ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE`)

**Baseline Reference:** `Baseline 49` (`notes/BASELINE/49_PRE_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md`)

---

## Phase 01 Exact Code Patches

### 1. `admin/src/types.ts` (Lines 15–19) — `PageN-01`

#### BEFORE:
```ts
export interface PageManifestSummary {
  pageId: string;
  group?: string;
  meta?: PageManifestMeta;
}
```

#### AFTER:
```ts
export interface PageManifestSummary {
  pageId: string;
  folderName?: string;
  group?: string;
  meta?: PageManifestMeta;
}
```

---

### 2. `admin/src/components/Sidebar.tsx` (Lines 37–59 & 171–189) — `PageN-02`

#### BEFORE (Lines 37–59):
```tsx
  const allPages = useMemo(() => {
    const entryIds = schema?.entryPageIds || [];
    const trgIds = schema?.trgPageIds || [];
    const manifests = schema?.manifests || {};

    const mapPage = (pageId: string, group: 'entry' | 'trg') => {
      const meta = manifests[pageId]?.meta;
      return {
        pageId,
        group,
        title: meta?.title || pageId,
        description: meta?.description || '',
      };
    };

    return [
      ...entryIds.map((id) => mapPage(id, 'entry')),
      ...trgIds.map((id) => mapPage(id, 'trg')),
    ];
  }, [schema]);

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allPages;
    return allPages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.pageId.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q)
    );
  }, [allPages, searchQuery]);
```

#### AFTER (Lines 37–64):
```tsx
  const allPages = useMemo(() => {
    const entryIds = schema?.entryPageIds || [];
    const trgIds = schema?.trgPageIds || [];
    const manifests = schema?.manifests || {};

    const mapPage = (pageId: string, group: 'entry' | 'trg') => {
      const manifest = manifests[pageId];
      const meta = manifest?.meta;
      return {
        pageId,
        group,
        title: manifest?.folderName || meta?.title || pageId,
        metaTitle: meta?.title || '',
        description: meta?.description || '',
      };
    };

    return [
      ...entryIds.map((id) => mapPage(id, 'entry')),
      ...trgIds.map((id) => mapPage(id, 'trg')),
    ];
  }, [schema]);

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allPages;
    return allPages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.pageId.toLowerCase().includes(q) ||
        p.metaTitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q)
    );
  }, [allPages, searchQuery]);
```

#### BEFORE (Lines 170–182):
```tsx
              filteredPages.map((page) => {
                const sectionKey: NavSection = `page:${page.pageId}`;
                const isActive = activeSection === sectionKey;
                return (
                  <button
                    key={page.pageId}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    title={`${page.title} (${page.pageId}) — ${page.description}`}
                    onClick={() => selectAndClose(sectionKey)}
                    className={navItemClass(isActive)}
                  >
```

#### AFTER (Lines 172–188):
```tsx
              filteredPages.map((page) => {
                const sectionKey: NavSection = `page:${page.pageId}`;
                const isActive = activeSection === sectionKey;
                return (
                  <button
                    key={page.pageId}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    title={
                      page.description
                        ? `${page.title} (${page.pageId}) — ${page.description}`
                        : `${page.title} (${page.pageId})`
                    }
                    onClick={() => selectAndClose(sectionKey)}
                    className={navItemClass(isActive)}
                  >
```

---

### 3. `admin/src/App.tsx` (Lines 378–381) — `PageN-03`

#### BEFORE:
```tsx
  } else if (activePageId) {
    const manifest = schema?.manifests?.[activePageId];
    sectionTitle = manifest?.meta?.title || activePageId;
  }
```

#### AFTER:
```tsx
  } else if (activePageId) {
    const manifest = schema?.manifests?.[activePageId];
    sectionTitle = manifest?.folderName || manifest?.meta?.title || activePageId;
  }
```

---

## Phase 02 Exact Code Patch

### 4. `scripts/adminApp.test.ts` — `PageN-04`

Append test block verifying `folderName` priority across `admin/src/types.ts`, `admin/src/components/Sidebar.tsx`, and `admin/src/App.tsx`:

```ts
test('ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE (PageN-01..04): Sidebar and App header resolve exact page folderName (ChatsPage, InstagramEntryPage, SupportPage, windowsLight)', () => {
  const typesTs = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'types.ts'), 'utf8');
  const sidebarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'Sidebar.tsx'),
    'utf8'
  );
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');

  assert.ok(typesTs.includes('folderName?: string;'));
  assert.ok(sidebarTsx.includes('title: manifest?.folderName || meta?.title || pageId'));
  assert.ok(sidebarTsx.includes('p.metaTitle.toLowerCase().includes(q)'));
  assert.ok(
    appTsx.includes('sectionTitle = manifest?.folderName || manifest?.meta?.title || activePageId')
  );
});
```
