import { ExternalLink, Monitor, RotateCw, Smartphone } from 'lucide-react';
import { normalizeBaseUrl } from '../api';
import type { PreviewViewport } from '../types';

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
  const base = normalizeBaseUrl(apiBaseUrl) || window.location.origin;
  const previewUrl = `${base}/?_preview_ts=${previewNonce}`;

  return (
    <aside
      id="preview-pane"
      aria-label="Live Split Preview"
      className="flex h-[640px] w-full shrink-0 flex-col border-t border-zinc-200 bg-zinc-100 xl:sticky xl:top-12 xl:h-[calc(100vh-3rem)] xl:w-[46%] xl:min-w-[360px] xl:max-w-[680px] xl:border-t-0 xl:border-l dark:border-zinc-800 dark:bg-zinc-950"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2">
          <strong className="text-xs font-semibold">Live Public Preview</strong>
          <span className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
            {viewport === 'mobile' ? '390px' : '1440px'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeViewport('desktop')}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${
              viewport === 'desktop'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
            }`}
          >
            <Monitor className="h-3 w-3" /> Desktop 1440px
          </button>
          <button
            type="button"
            onClick={() => onChangeViewport('mobile')}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${
              viewport === 'mobile'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
            }`}
          >
            <Smartphone className="h-3 w-3" /> Mobile 390px
          </button>
          <button
            type="button"
            onClick={onReload}
            className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
          >
            <RotateCw className="h-3 w-3" /> Reload
          </button>
          <a
            href={`${base}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
          >
            Open <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      <div className="flex flex-1 items-start justify-center overflow-auto p-3">
        <div
          className={`h-full min-h-[540px] overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm transition-all dark:border-zinc-800 ${
            viewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full max-w-[1440px]'
          }`}
        >
          <iframe
            src={previewUrl}
            title="Public App Live Preview"
            className="block h-full min-h-[540px] w-full border-0"
          />
        </div>
      </div>
    </aside>
  );
}
