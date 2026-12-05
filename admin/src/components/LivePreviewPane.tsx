import { ExternalLink, Monitor, RotateCw, Smartphone } from 'lucide-react';
import { resolveSafeHttpBaseUrl } from '../api';
import type { PreviewViewport } from '../types';
import { Badge, Button } from './ui';

interface LivePreviewPaneProps {
  apiBaseUrl: string;
  viewport: PreviewViewport;
  previewNonce: number;
  onChangeViewport: (viewport: PreviewViewport) => void;
  onReload: () => void;
}

export function LivePreviewPane({
  apiBaseUrl,
  viewport,
  previewNonce,
  onChangeViewport,
  onReload,
}: LivePreviewPaneProps) {
  const base = resolveSafeHttpBaseUrl(apiBaseUrl);
  const previewUrl = `${base}/?_preview_ts=${previewNonce}`;
  let isCrossOrigin = false;
  try {
    if (typeof window !== 'undefined') {
      isCrossOrigin = new URL(base).origin !== window.location.origin;
    }
  } catch {
    isCrossOrigin = false;
  }

  return (
    <aside
      id="preview-pane"
      aria-label="Live Split Preview"
      className="flex h-[620px] w-full shrink-0 flex-col border-t border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] xl:sticky xl:top-11 xl:h-[calc(100vh-2.75rem)] xl:w-[46%] xl:min-w-[360px] xl:max-w-[680px] xl:border-t-0 xl:border-l"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--ui-text)]">Live Preview</span>
          <Badge>{viewport === 'mobile' ? '390px' : '1440px'}</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <Button
            variant={viewport === 'desktop' ? 'primary' : 'secondary'}
            size="xs"
            onClick={() => onChangeViewport('desktop')}
          >
            <Monitor className="h-3 w-3" /> Desktop 1440px
          </Button>
          <Button
            variant={viewport === 'mobile' ? 'primary' : 'secondary'}
            size="xs"
            onClick={() => onChangeViewport('mobile')}
          >
            <Smartphone className="h-3 w-3" /> Mobile 390px
          </Button>
          <Button variant="secondary" size="xs" onClick={onReload}>
            <RotateCw className="h-3 w-3" /> Reload
          </Button>
          <a
            href={`${base}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-none border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-subtle)]"
          >
            Open <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {isCrossOrigin && (
        <div
          role="note"
          className="border-b border-[var(--ui-warn)]/40 bg-[var(--ui-warn-soft)] px-3 py-2 text-[11px] text-[var(--ui-warn)]"
        >
          Cross-origin preview ({base}): allow this admin origin via{' '}
          <code className="font-mono">ADMIN_FRAME_ANCESTORS</code> (Express) or{' '}
          <code className="font-mono">public/_headers</code>{' '}
          <code className="font-mono">frame-ancestors</code> (Cloudflare Pages), or use{' '}
          <strong>Open</strong>.
        </div>
      )}

      <div className="flex flex-1 items-start justify-center overflow-auto p-3">
        <div
          className={`h-full min-h-[520px] overflow-hidden border border-[var(--ui-border)] bg-white transition-all ${
            viewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full max-w-[1440px]'
          }`}
        >
          <iframe
            src={previewUrl}
            title="Public App Live Preview"
            className="block h-full min-h-[520px] w-full border-0"
          />
        </div>
      </div>
    </aside>
  );
}
