import { useEffect, useRef, useState } from 'react';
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

const DESKTOP_VIRTUAL_WIDTH = 1440;
const MOBILE_PREVIEW_WIDTH = 390;

export function LivePreviewPane({
  apiBaseUrl,
  viewport,
  previewNonce,
  onChangeViewport,
  onReload,
}: LivePreviewPaneProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 635, height: 720 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measure = () => {
      const nextWidth = Math.max(240, el.clientWidth - 24);
      const nextHeight = Math.max(420, el.clientHeight - 24);
      setStageSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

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

  const desktopScale = Math.min(1, stageSize.width / DESKTOP_VIRTUAL_WIDTH);
  const desktopScaledWidth = Math.round(DESKTOP_VIRTUAL_WIDTH * desktopScale);
  const desktopVirtualHeight = Math.max(
    720,
    Math.round(stageSize.height / Math.max(0.2, desktopScale))
  );
  const desktopScaledHeight = Math.round(desktopVirtualHeight * desktopScale);

  return (
    <aside
      id="preview-pane"
      aria-label="Live Split Preview"
      className="flex h-[620px] w-full shrink-0 flex-col border-t border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] xl:sticky xl:top-11 xl:h-[calc(100vh-2.75rem)] xl:w-[46%] xl:min-w-[360px] xl:max-w-[680px] xl:border-t-0 xl:border-l"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--ui-text)]">Live Preview</span>
          <Badge>
            {viewport === 'mobile'
              ? `${MOBILE_PREVIEW_WIDTH}px`
              : `${DESKTOP_VIRTUAL_WIDTH}px (${Math.round(desktopScale * 100)}%)`}
          </Badge>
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

      <div ref={stageRef} className="flex flex-1 items-start justify-center overflow-auto p-3">
        {viewport === 'mobile' ? (
          <div className="h-full min-h-[520px] w-[390px] max-w-full overflow-hidden border border-[var(--ui-border)] bg-white">
            <iframe
              src={previewUrl}
              title="Public App Live Preview"
              className="block h-full min-h-[520px] w-full border-0"
            />
          </div>
        ) : (
          <div
            style={{
              width: `${desktopScaledWidth}px`,
              height: `${desktopScaledHeight}px`,
            }}
            className="shrink-0 overflow-hidden border border-[var(--ui-border)] bg-white"
          >
            <iframe
              src={previewUrl}
              title="Public App Live Preview"
              style={{
                width: `${DESKTOP_VIRTUAL_WIDTH}px`,
                height: `${desktopVirtualHeight}px`,
                transform: `scale(${desktopScale})`,
              }}
              className="block origin-top-left border-0"
            />
          </div>
        )}
      </div>
    </aside>
  );
}

