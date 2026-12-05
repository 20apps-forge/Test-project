import { Eye, EyeOff, LogOut, Menu, Moon, RefreshCw, Sun } from 'lucide-react';
import type { AdminHealth, AdminTheme } from '../types';
import { Badge, Button } from './ui';

interface TopBarProps {
  health: AdminHealth | null;
  dirty: boolean;
  previewOpen: boolean;
  mobileOpen?: boolean;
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
  mobileOpen = false,
  theme,
  onToggleMobileNav,
  onTogglePreview,
  onToggleTheme,
  onRefresh,
  onDisconnect,
}: TopBarProps) {
  const healthy = Boolean(health?.storageHealthy);

  return (
    <header className="sticky top-0 z-30 flex h-11 min-w-0 items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-3">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="secondary"
          size="xs"
          onClick={onToggleMobileNav}
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
          aria-controls="admin-sidebar"
          className="px-1.5 md:hidden"
        >
          <Menu className="h-3.5 w-3.5" />
        </Button>

        <span className="shrink-0 border border-[var(--ui-text)] px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[var(--ui-text)]">
          ADMIN
        </span>

        <span className="hidden truncate text-xs font-medium text-[var(--ui-text)] sm:inline">
          Control Center
        </span>

        <Badge
          tone={!health ? 'neutral' : healthy ? 'ok' : 'danger'}
          className="max-w-[140px] truncate sm:max-w-none"
        >
          <span
            className={`h-1.5 w-1.5 shrink-0 ${
              !health
                ? 'bg-[var(--ui-text-muted)]'
                : healthy
                  ? 'bg-[var(--ui-ok)]'
                  : 'bg-[var(--ui-danger)]'
            }`}
          />
          <span className="truncate">
            {health ? `${health.storageMode} (${healthy ? 'healthy' : 'error'})` : 'Offline'}
          </span>
        </Badge>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {dirty && (
          <Badge tone="warn" className="mr-0.5">
            Unsaved
          </Badge>
        )}

        <Button
          variant={previewOpen ? 'secondary' : 'ghost'}
          size="xs"
          aria-pressed={previewOpen}
          aria-label={previewOpen ? 'Hide Preview' : 'Live Preview'}
          onClick={onTogglePreview}
          className={
            previewOpen
              ? 'border-[var(--ui-accent)]/50 bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]'
              : ''
          }
        >
          {previewOpen ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">
            {previewOpen ? 'Hide Preview' : 'Live Preview'}
          </span>
        </Button>

        <Button variant="ghost" size="xs" onClick={onToggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </Button>

        <Button variant="ghost" size="xs" onClick={onRefresh} aria-label="Refresh">
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Refresh</span>
        </Button>

        <Button variant="ghost" size="xs" onClick={onDisconnect} aria-label="Disconnect">
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Disconnect</span>
        </Button>
      </div>
    </header>
  );
}
