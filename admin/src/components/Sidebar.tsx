import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  AppWindow,
  Braces,
  ChevronDown,
  ChevronRight,
  Database,
  FileText,
  History,
  PanelsTopLeft,
  Settings2,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import type { AdminSchema, AdminSection } from '../types';
import { Input } from './ui';

interface SidebarProps {
  schema: AdminSchema | null;
  activeSection: AdminSection;
  mobileOpen: boolean;
  onSelectSection: (section: AdminSection) => void;
  onCloseMobile: () => void;
}

interface PageNavItem {
  pageId: string;
  group: string;
  title: string;
  metaTitle: string;
  description: string;
}

interface PageGroupBucket {
  id: string;
  groupKey: string;
  label: string;
  icon: ReactNode;
  allItems: PageNavItem[];
  filteredItems: PageNavItem[];
}

function formatGroupLabel(groupKey: string): string {
  if (groupKey === 'entry') return 'Entry Pages';
  if (groupKey === 'trg') return 'Target Pages';
  const cleaned = groupKey.replace(/[-_]+/g, ' ').trim();
  if (!cleaned) return 'Other Pages';
  return `${cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase())} Pages`;
}

export function Sidebar({
  schema,
  activeSection,
  mobileOpen,
  onSelectSection,
  onCloseMobile,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => ({
    system:
      activeSection === 'overview' ||
      activeSection === 'global' ||
      activeSection === 'messaging',
    database:
      activeSection === 'live-data' ||
      activeSection === 'history' ||
      activeSection === 'json-inspector',
  }));
  const lastAutoExpandedRef = useRef<string | null>(null);

  const query = searchQuery.trim().toLowerCase();
  const isSearching = query.length > 0;

  const { pageGroups, totalPages, matchedPages } = useMemo(() => {
    const manifests = schema?.manifests || {};
    const entryIds = schema?.entryPageIds || [];
    const trgIds = schema?.trgPageIds || [];

    const buildItem = (pageId: string, fallbackGroup: string): PageNavItem => {
      const manifest = manifests[pageId];
      const meta = manifest?.meta;
      const group = (manifest?.group || fallbackGroup || 'other').trim().toLowerCase();
      return {
        pageId,
        group,
        title: manifest?.folderName || meta?.title || pageId,
        metaTitle: meta?.title || '',
        description: meta?.description || '',
      };
    };

    const matchesFilter = (item: PageNavItem) => {
      if (!query) return true;
      return (
        item.pageId.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.metaTitle.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.group.toLowerCase().includes(query)
      );
    };

    const entrySet = new Set<string>();
    const trgSet = new Set<string>();
    const entryItems: PageNavItem[] = [];
    const trgItems: PageNavItem[] = [];
    const customBuckets = new Map<string, PageNavItem[]>();

    for (const id of entryIds) {
      if (entrySet.has(id)) continue;
      entrySet.add(id);
      entryItems.push(buildItem(id, 'entry'));
    }

    for (const id of trgIds) {
      if (trgSet.has(id) || entrySet.has(id)) continue;
      trgSet.add(id);
      trgItems.push(buildItem(id, 'trg'));
    }

    for (const [pageId, manifest] of Object.entries(manifests)) {
      if (entrySet.has(pageId) || trgSet.has(pageId)) continue;
      const item = buildItem(pageId, manifest?.group || 'other');
      if (item.group === 'entry') {
        entrySet.add(pageId);
        entryItems.push(item);
      } else if (item.group === 'trg') {
        trgSet.add(pageId);
        trgItems.push(item);
      } else {
        const list = customBuckets.get(item.group) || [];
        list.push(item);
        customBuckets.set(item.group, list);
      }
    }

    const buckets: PageGroupBucket[] = [
      {
        id: 'page-group:entry',
        groupKey: 'entry',
        label: formatGroupLabel('entry'),
        icon: <PanelsTopLeft className="h-3.5 w-3.5 shrink-0 opacity-75" />,
        allItems: entryItems,
        filteredItems: entryItems.filter(matchesFilter),
      },
      {
        id: 'page-group:trg',
        groupKey: 'trg',
        label: formatGroupLabel('trg'),
        icon: <AppWindow className="h-3.5 w-3.5 shrink-0 opacity-75" />,
        allItems: trgItems,
        filteredItems: trgItems.filter(matchesFilter),
      },
    ];

    for (const [groupKey, items] of customBuckets.entries()) {
      buckets.push({
        id: `page-group:${groupKey}`,
        groupKey,
        label: formatGroupLabel(groupKey),
        icon: <FileText className="h-3.5 w-3.5 shrink-0 opacity-75" />,
        allItems: items,
        filteredItems: items.filter(matchesFilter),
      });
    }

    const nonEmptyBuckets = buckets.filter((b) => b.allItems.length > 0);
    const total = nonEmptyBuckets.reduce((sum, b) => sum + b.allItems.length, 0);
    const matched = nonEmptyBuckets.reduce((sum, b) => sum + b.filteredItems.length, 0);

    return {
      pageGroups: nonEmptyBuckets,
      totalPages: total,
      matchedPages: matched,
    };
  }, [schema, query]);

  useEffect(() => {
    let targetGroupId: string | null = null;
    if (
      activeSection === 'overview' ||
      activeSection === 'global' ||
      activeSection === 'messaging'
    ) {
      targetGroupId = 'system';
    } else if (
      activeSection === 'live-data' ||
      activeSection === 'history' ||
      activeSection === 'json-inspector'
    ) {
      targetGroupId = 'database';
    } else if (activeSection.startsWith('page:')) {
      const activePageId = activeSection.slice(5);
      const ownerBucket = pageGroups.find((bucket) =>
        bucket.allItems.some((item) => item.pageId === activePageId)
      );
      if (ownerBucket) {
        targetGroupId = ownerBucket.id;
      }
    }

    if (!targetGroupId) return;
    const syncToken = `${activeSection}::${targetGroupId}`;
    if (lastAutoExpandedRef.current === syncToken) return;
    lastAutoExpandedRef.current = syncToken;

    setOpenGroups((prev) =>
      prev[targetGroupId] ? prev : { ...prev, [targetGroupId]: true }
    );
  }, [activeSection, pageGroups]);

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const navBtnClass = (section: AdminSection) =>
    `flex w-full min-w-0 cursor-pointer items-center justify-between gap-1.5 overflow-hidden rounded-none border-l-2 px-2 py-2 text-left text-xs transition-colors focus:outline-none focus-visible:outline-1 focus-visible:outline-[var(--ui-accent)] focus-visible:-outline-offset-1 md:py-1.5 ${
      activeSection === section
        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] font-medium text-[var(--ui-text)]'
        : 'border-transparent text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-text)]'
    }`;

  const groupHeaderBtnClass = (hasActiveChild: boolean, isOpen: boolean) =>
    `flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-none border-l-2 px-2 py-2 text-left text-xs font-medium transition-colors focus:outline-none focus-visible:outline-1 focus-visible:outline-[var(--ui-accent)] focus-visible:-outline-offset-1 md:py-1.5 ${
      hasActiveChild && !isOpen
        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-text)]'
        : isOpen
          ? 'border-transparent bg-[var(--ui-surface-subtle)]/60 text-[var(--ui-text)] hover:bg-[var(--ui-surface-subtle)]'
          : 'border-transparent text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-text)]'
    }`;

  const systemOpen = Boolean(openGroups.system);
  const systemActive =
    activeSection === 'overview' ||
    activeSection === 'global' ||
    activeSection === 'messaging';
  const databaseOpen = Boolean(openGroups.database);
  const databaseActive =
    activeSection === 'live-data' ||
    activeSection === 'history' ||
    activeSection === 'json-inspector';

  const visiblePageGroups = isSearching
    ? pageGroups.filter((bucket) => bucket.filteredItems.length > 0)
    : pageGroups;

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-x-0 top-11 bottom-0 z-20 bg-black/40 md:hidden"
        />
      )}
      <aside
        id="admin-sidebar"
        aria-label="Admin Navigation"
        className={`fixed top-11 bottom-0 left-0 z-30 flex w-64 shrink-0 flex-col gap-3 overflow-x-hidden overflow-y-auto border-r border-[var(--ui-border)] bg-[var(--ui-surface)] p-2.5 pb-4 transition-all md:sticky md:top-11 md:h-[calc(100vh-2.75rem)] md:translate-x-0 md:visible md:pointer-events-auto ${
          mobileOpen
            ? 'translate-x-0 visible pointer-events-auto'
            : '-translate-x-full invisible pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--ui-border)] pb-2 md:hidden">
          <span className="px-2 text-[10px] font-medium tracking-wider text-[var(--ui-text-muted)] uppercase">
            Navigation
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-none border border-[var(--ui-border)] text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-text)] focus:outline-none focus-visible:outline-1 focus-visible:outline-[var(--ui-accent)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* System Group Dropdown */}
        <div className="flex min-w-0 flex-col gap-1">
          <button
            type="button"
            aria-expanded={systemOpen}
            aria-controls="sidebar-group-system"
            onClick={() => toggleGroup('system')}
            className={groupHeaderBtnClass(systemActive, systemOpen)}
          >
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <Settings2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span className="min-w-0 truncate">System</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-[var(--ui-text-muted)]">
              <span className="font-mono text-[10px] font-normal">3</span>
              {systemOpen ? (
                <ChevronDown className="h-3.5 w-3.5 opacity-75" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 opacity-75" />
              )}
            </span>
          </button>

          {systemOpen && (
            <div
              id="sidebar-group-system"
              role="group"
              aria-label="System submenu"
              className="ml-2.5 flex min-w-0 flex-col gap-0.5 border-l border-[var(--ui-border)] pl-1.5"
            >
              <button
                type="button"
                aria-current={activeSection === 'overview' ? 'page' : undefined}
                onClick={() => onSelectSection('overview')}
                className={navBtnClass('overview')}
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="min-w-0 truncate">Overview &amp; DB Health</span>
                </span>
              </button>
              <button
                type="button"
                aria-current={activeSection === 'global' ? 'page' : undefined}
                onClick={() => onSelectSection('global')}
                className={navBtnClass('global')}
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="min-w-0 truncate">Global App Config</span>
                </span>
              </button>
              <button
                type="button"
                aria-current={activeSection === 'messaging' ? 'page' : undefined}
                onClick={() => onSelectSection('messaging')}
                className={navBtnClass('messaging')}
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="min-w-0 truncate">Chat &amp; Profile Defaults</span>
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Groupwise Pages Section */}
        <div className="flex min-w-0 flex-col gap-1.5 border-t border-[var(--ui-border)] pt-2.5">
          <div className="flex items-center justify-between px-2 text-[10px] font-medium tracking-wider text-[var(--ui-text-muted)] uppercase">
            <span>Pages</span>
            <span className="font-mono font-normal">
              {isSearching ? `${matchedPages}/${totalPages}` : totalPages}
            </span>
          </div>

          <div className="relative min-w-0">
            <Input
              id="page-search-input"
              type="text"
              compact
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && searchQuery) {
                  e.stopPropagation();
                  setSearchQuery('');
                }
              }}
              placeholder="Filter pages..."
              aria-label="Filter pages"
              className={searchQuery ? 'pr-7' : ''}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear page filter"
                className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer p-0.5 text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            {totalPages === 0 ? (
              <div className="px-2 py-1.5 text-xs text-[var(--ui-text-muted)]">
                No pages loaded
              </div>
            ) : visiblePageGroups.length === 0 ? (
              <div className="px-2 py-1.5 text-xs text-[var(--ui-text-muted)]">
                No matching pages
              </div>
            ) : (
              visiblePageGroups.map((bucket) => {
                const isOpen = isSearching || Boolean(openGroups[bucket.id]);
                const hasActivePage = bucket.allItems.some(
                  (item) => activeSection === `page:${item.pageId}`
                );
                const submenuId = `sidebar-submenu-${bucket.groupKey}`;
                const countLabel = isSearching
                  ? `${bucket.filteredItems.length}/${bucket.allItems.length}`
                  : String(bucket.allItems.length);

                return (
                  <div key={bucket.id} className="flex min-w-0 flex-col gap-0.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={submenuId}
                      onClick={() => toggleGroup(bucket.id)}
                      className={groupHeaderBtnClass(hasActivePage, isOpen)}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-1.5">
                        {bucket.icon}
                        <span className="min-w-0 truncate">{bucket.label}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[var(--ui-text-muted)]">
                        <span className="font-mono text-[10px] font-normal">
                          {countLabel}
                        </span>
                        {isOpen ? (
                          <ChevronDown className="h-3.5 w-3.5 opacity-75" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 opacity-75" />
                        )}
                      </span>
                    </button>

                    {isOpen && (
                      <div
                        id={submenuId}
                        role="group"
                        aria-label={`${bucket.label} submenu`}
                        className="ml-2.5 flex min-w-0 flex-col gap-0.5 border-l border-[var(--ui-border)] pl-1.5"
                      >
                        {bucket.filteredItems.map((item) => {
                          const sectionKey: AdminSection = `page:${item.pageId}`;
                          return (
                            <button
                              key={item.pageId}
                              type="button"
                              title={
                                item.description
                                  ? `${item.title} (${item.pageId}) — ${item.description}`
                                  : `${item.title} (${item.pageId})`
                              }
                              aria-current={activeSection === sectionKey ? 'page' : undefined}
                              onClick={() => onSelectSection(sectionKey)}
                              className={navBtnClass(sectionKey)}
                            >
                              <span className="flex min-w-0 flex-1 items-center gap-1.5">
                                <FileText className="h-3.5 w-3.5 shrink-0 opacity-70" />
                                <span className="min-w-0 truncate">{item.title}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Database Group Dropdown */}
        <div className="flex min-w-0 flex-col gap-1 border-t border-[var(--ui-border)] pt-2.5">
          <button
            type="button"
            aria-expanded={databaseOpen}
            aria-controls="sidebar-group-database"
            onClick={() => toggleGroup('database')}
            className={groupHeaderBtnClass(databaseActive, databaseOpen)}
          >
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <Database className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span className="min-w-0 truncate">Database</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-[var(--ui-text-muted)]">
              <span className="font-mono text-[10px] font-normal">3</span>
              {databaseOpen ? (
                <ChevronDown className="h-3.5 w-3.5 opacity-75" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 opacity-75" />
              )}
            </span>
          </button>

          {databaseOpen && (
            <div
              id="sidebar-group-database"
              role="group"
              aria-label="Database submenu"
              className="ml-2.5 flex min-w-0 flex-col gap-0.5 border-l border-[var(--ui-border)] pl-1.5"
            >
              <button
                type="button"
                aria-current={activeSection === 'live-data' ? 'page' : undefined}
                onClick={() => onSelectSection('live-data')}
                className={navBtnClass('live-data')}
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="min-w-0 truncate">Live Data</span>
                </span>
              </button>
              <button
                type="button"
                aria-current={activeSection === 'history' ? 'page' : undefined}
                onClick={() => onSelectSection('history')}
                className={navBtnClass('history')}
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <History className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="min-w-0 truncate">Config History</span>
                </span>
              </button>
              <button
                type="button"
                aria-current={activeSection === 'json-inspector' ? 'page' : undefined}
                onClick={() => onSelectSection('json-inspector')}
                className={navBtnClass('json-inspector')}
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <Braces className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="min-w-0 truncate">JSON Inspector</span>
                </span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
