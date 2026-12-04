import { useMemo, useState } from 'react';
import type { AdminSchema, AdminSection } from '../types';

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
          const meta = manifests[pageId]?.meta;
          return {
            pageId,
            group,
            title: meta?.title || pageId,
            description: meta?.description || '',
          };
        })
        .filter((item) => {
          if (!query) return true;
          return (
            item.pageId.toLowerCase().includes(query) ||
            item.title.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            item.group.includes(query)
          );
        });

    return [...mapGroup(entryIds, 'entry'), ...mapGroup(trgIds, 'trg')];
  }, [schema, searchQuery]);

  const navBtnClass = (section: AdminSection) =>
    `flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-[13px] transition-colors ${
      activeSection === section
        ? 'border-zinc-200 bg-zinc-100 font-semibold text-zinc-950 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50'
        : 'border-transparent text-zinc-700 hover:bg-zinc-100/70 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
    }`;

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-x-0 top-12 bottom-0 z-20 bg-black/35 md:hidden"
        />
      )}
      <aside
        aria-label="Admin Navigation"
        className={`fixed top-12 bottom-0 left-0 z-25 flex w-60 shrink-0 flex-col gap-5 overflow-y-auto border-r border-zinc-200 bg-white p-3 transition-transform md:static md:translate-x-0 dark:border-zinc-800 dark:bg-zinc-900 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="grid gap-1">
          <div className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            System
          </div>
          <button
            type="button"
            onClick={() => onSelectSection('overview')}
            className={navBtnClass('overview')}
          >
            <span>Overview &amp; DB Health</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('global')}
            className={navBtnClass('global')}
          >
            <span>Global App Config</span>
          </button>
        </div>

        <div className="grid gap-1.5">
          <div className="px-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Pages <span className="font-mono font-normal lowercase">(auto-synced)</span>
          </div>
          <input
            id="page-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter pages..."
            aria-label="Filter pages"
            className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus:border-blue-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <div className="grid gap-0.5">
            {pageItems.length === 0 ? (
              <div className="px-2.5 py-1.5 text-xs text-zinc-400">No matching pages</div>
            ) : (
              pageItems.map((item) => {
                const sectionKey: AdminSection = `page:${item.pageId}`;
                return (
                  <button
                    key={item.pageId}
                    type="button"
                    onClick={() => onSelectSection(sectionKey)}
                    className={navBtnClass(sectionKey)}
                  >
                    <span className="truncate">{item.title}</span>
                    <span className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                      {item.group}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="grid gap-1">
          <div className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Database
          </div>
          <button
            type="button"
            onClick={() => onSelectSection('live-data')}
            className={navBtnClass('live-data')}
          >
            <span>Live Data</span>
            <span className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
              DB
            </span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('history')}
            className={navBtnClass('history')}
          >
            <span>Config History</span>
            <span className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
              REV
            </span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('json-inspector')}
            className={navBtnClass('json-inspector')}
          >
            <span>JSON Inspector</span>
            <span className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
              JSON
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
