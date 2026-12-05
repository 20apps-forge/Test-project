import { useMemo, useState } from 'react';
import {
  Activity,
  Braces,
  Database,
  FileText,
  History,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AdminSchema, AdminSection } from '../types';
import { Badge, Input } from './ui';

interface SidebarProps {
  schema: AdminSchema | null;
  activeSection: AdminSection;
  mobileOpen: boolean;
  onSelectSection: (section: AdminSection) => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  schema,
  activeSection,
  mobileOpen,
  onSelectSection,
  onCloseMobile,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const pageItems = useMemo(() => {
    const manifests = schema?.manifests || {};
    const entryIds = schema?.entryPageIds || [];
    const trgIds = schema?.trgPageIds || [];
    const query = searchQuery.trim().toLowerCase();

    const mapGroup = (ids: string[], group: 'entry' | 'trg') =>
      ids
        .map((pageId) => {
          const manifest = manifests[pageId];
          const meta = manifest?.meta;
          return {
            pageId,
            group,
            title: manifest?.folderName || meta?.title || pageId,
            metaTitle: meta?.title || '',
            description: meta?.description || '',
          };
        })
        .filter((item) => {
          if (!query) return true;
          return (
            item.pageId.toLowerCase().includes(query) ||
            item.title.toLowerCase().includes(query) ||
            item.metaTitle.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            item.group.includes(query)
          );
        });

    return [...mapGroup(entryIds, 'entry'), ...mapGroup(trgIds, 'trg')];
  }, [schema, searchQuery]);

  const totalPages = (schema?.entryPageIds?.length ?? 0) + (schema?.trgPageIds?.length ?? 0);

  const navBtnClass = (section: AdminSection) =>
    `flex w-full min-w-0 cursor-pointer items-center justify-between gap-1.5 overflow-hidden rounded-none border-l-2 px-2 py-2 text-left text-xs transition-colors focus:outline-none focus-visible:outline-1 focus-visible:outline-[var(--ui-accent)] focus-visible:-outline-offset-1 md:py-1.5 ${
      activeSection === section
        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] font-medium text-[var(--ui-text)]'
        : 'border-transparent text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-text)]'
    }`;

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
        className={`fixed top-11 bottom-0 left-0 z-30 flex w-64 shrink-0 flex-col gap-4 overflow-x-hidden overflow-y-auto border-r border-[var(--ui-border)] bg-[var(--ui-surface)] p-2.5 pb-4 transition-all md:sticky md:top-11 md:h-[calc(100vh-2.75rem)] md:translate-x-0 md:visible md:pointer-events-auto ${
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

        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="px-2 py-1 text-[10px] font-medium tracking-wider text-[var(--ui-text-muted)] uppercase">
            System
          </div>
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
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center justify-between px-2 text-[10px] font-medium tracking-wider text-[var(--ui-text-muted)] uppercase">
            <span>Pages</span>
            <span className="font-mono font-normal">
              {searchQuery.trim() ? `${pageItems.length}/${totalPages}` : totalPages}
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
          <div className="flex min-w-0 flex-col gap-0.5">
            {pageItems.length === 0 ? (
              <div className="px-2 py-1.5 text-xs text-[var(--ui-text-muted)]">
                {totalPages === 0 ? 'No pages loaded' : 'No matching pages'}
              </div>
            ) : (
              pageItems.map((item) => {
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
                    <Badge tone={item.group === 'entry' ? 'accent' : 'neutral'}>
                      {item.group}
                    </Badge>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="px-2 py-1 text-[10px] font-medium tracking-wider text-[var(--ui-text-muted)] uppercase">
            Database
          </div>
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
      </aside>
    </>
  );
}
