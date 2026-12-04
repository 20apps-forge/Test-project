import { Eye, EyeOff, LogOut, Menu, Moon, RefreshCw, Sun } from 'lucide-react';
import type { AdminHealth, AdminTheme } from '../types';

interface TopBarProps {
  health: AdminHealth | null;
  dirty: boolean;
  previewOpen: boolean;
  theme: AdminTheme;
  onToggleMobileNav: () => void;
  onTogglePreview: () => void;
  onToggleTheme: () => void;
  onRefresh: () => void;
  onDisconnect: () => void;
}

export function TopBar({
  health,
  dirty,
  previewOpen,
  theme,
  onToggleMobileNav,
  onTogglePreview,
  onToggleTheme,
  onRefresh,
  onDisconnect,
}: TopBarProps) {
  const healthy = Boolean(health?.storageHealthy);

  return (
    <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleMobileNav}
          aria-label="Toggle navigation"
          className="inline-flex rounded-md border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-100 md:hidden dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <Menu className="h-4 w-4" />
        </button>
        <span className="rounded border border-zinc-900 px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-wider dark:border-zinc-200">
          ADMIN V2
        </span>
        <strong className="hidden text-sm font-semibold sm:inline">Control Center</strong>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 font-mono text-[11px] dark:border-zinc-700 dark:bg-zinc-800">
          <span
            className={`h-2 w-2 rounded-full ${
              !health ? 'bg-zinc-400' : healthy ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
          <span>
            {health
              ? `${health.storageMode} (${healthy ? 'healthy' : 'error'})`
              : 'Offline'}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        {dirty && (
          <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            Unsaved edits
          </span>
        )}
        <button
          type="button"
          aria-pressed={previewOpen}
          onClick={onTogglePreview}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
            previewOpen
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
              : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
          }`}
        >
          {previewOpen ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">
            {previewOpen ? 'Hide Preview' : 'Live Preview'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        <button
          type="button"
          onClick={onDisconnect}
          aria-label="Disconnect"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Disconnect</span>
        </button>
      </div>
    </header>
  );
}
