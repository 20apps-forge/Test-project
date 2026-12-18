import { useState, type CSSProperties } from 'react';
import { CheckCircle2, Info, Search, X } from 'lucide-react';
import type {
  VidOxo01LayoutConfig,
  VidOxo01ThemeConfig,
  VidOxo01VideoItem,
} from './page.config';

export interface VidOxoStyleVariables extends CSSProperties {
  '--vidoxo-page-bg': string;
  '--vidoxo-topbar-bg': string;
  '--vidoxo-header-bg': string;
  '--vidoxo-navbar-bg': string;
  '--vidoxo-thumb-bg': string;
  '--vidoxo-search-bg': string;
  '--vidoxo-accent': string;
  '--vidoxo-accent-text': string;
  '--vidoxo-text': string;
  '--vidoxo-muted': string;
  '--vidoxo-verified': string;
  '--vidoxo-content-width': string;
  '--vidoxo-max-width': string;
  '--vidoxo-cols-desktop': string;
  '--vidoxo-cols-tablet': string;
  '--vidoxo-cols-portrait': string;
  '--vidoxo-cols-mobile': string;
  '--vidoxo-card-radius': string;
}

export function buildVidOxoStyleVars(
  theme: VidOxo01ThemeConfig,
  layout: VidOxo01LayoutConfig
): VidOxoStyleVariables {
  return {
    '--vidoxo-page-bg': theme.pageBg,
    '--vidoxo-topbar-bg': theme.topBarBg,
    '--vidoxo-header-bg': theme.headerBg,
    '--vidoxo-navbar-bg': theme.navBarBg,
    '--vidoxo-thumb-bg': theme.cardThumbBg,
    '--vidoxo-search-bg': theme.searchBg,
    '--vidoxo-accent': theme.accentColor,
    '--vidoxo-accent-text': theme.accentTextColor,
    '--vidoxo-text': theme.textColor,
    '--vidoxo-muted': theme.mutedTextColor,
    '--vidoxo-verified': theme.verifiedBadgeColor,
    '--vidoxo-content-width': `${layout.contentWidthPercent}%`,
    '--vidoxo-max-width': `${layout.maxWidthPx}px`,
    '--vidoxo-cols-desktop': `${layout.desktopColumns}`,
    '--vidoxo-cols-tablet': `${layout.tabletColumns}`,
    '--vidoxo-cols-portrait': `${layout.portraitColumns}`,
    '--vidoxo-cols-mobile': `${layout.mobileColumns}`,
    '--vidoxo-card-radius': `${layout.cardRadiusPx}px`,
  };
}

export function VidOxoScopedStyles({
  hideTopBarOnSmallDesktop,
}: {
  hideTopBarOnSmallDesktop: boolean;
}) {
  return (
    <style>{`
      .vidoxo-root {
        background-color: var(--vidoxo-page-bg);
        color: var(--vidoxo-text);
        font-family: "Segoe UI", "Segoe UI Web", system-ui, -apple-system, "Helvetica Neue", sans-serif;
      }
      .vidoxo-container {
        width: var(--vidoxo-content-width);
        max-width: var(--vidoxo-max-width);
        margin: 0 auto;
      }
      .vidoxo-topbar {
        background-color: var(--vidoxo-topbar-bg);
        color: var(--vidoxo-muted);
        scrollbar-width: none;
      }
      .vidoxo-topbar::-webkit-scrollbar {
        display: none;
      }
      .vidoxo-header {
        background-color: var(--vidoxo-header-bg);
      }
      .vidoxo-navbar {
        background-color: var(--vidoxo-navbar-bg);
        scrollbar-width: none;
      }
      .vidoxo-navbar::-webkit-scrollbar {
        display: none;
      }
      .vidoxo-main-content {
        width: var(--vidoxo-content-width);
        max-width: var(--vidoxo-max-width);
        margin: 0 auto;
        padding: 24px 0 32px;
      }
      .vidoxo-grid {
        display: grid;
        grid-template-columns: repeat(var(--vidoxo-cols-desktop), minmax(0, 1fr));
        gap: 22px 18px;
      }
      .vidoxo-thumb-wrap {
        background-color: var(--vidoxo-thumb-bg);
        border-radius: var(--vidoxo-card-radius);
      }
      .vidoxo-card:hover .vidoxo-thumb-img {
        transform: scale(1.05);
      }
      @media (max-width: 1200px) {
        .vidoxo-container,
        .vidoxo-main-content {
          width: 92%;
        }
        .vidoxo-main-content {
          padding: 20px 0 26px;
        }
        .vidoxo-grid {
          gap: 15px;
        }
        ${hideTopBarOnSmallDesktop ? '.vidoxo-topbar { display: none; }' : ''}
      }
      @media (max-width: 1024px) {
        .vidoxo-container,
        .vidoxo-main-content {
          width: 95%;
        }
        .vidoxo-grid {
          grid-template-columns: repeat(var(--vidoxo-cols-tablet), minmax(0, 1fr));
          gap: 18px 14px;
        }
      }
      @media (max-width: 768px) {
        .vidoxo-grid {
          grid-template-columns: repeat(var(--vidoxo-cols-portrait), minmax(0, 1fr));
        }
      }
      @media (max-width: 600px) {
        .vidoxo-container,
        .vidoxo-main-content {
          width: 94%;
        }
        .vidoxo-main-content {
          padding: 18px 0 24px;
        }
        .vidoxo-grid {
          grid-template-columns: repeat(var(--vidoxo-cols-mobile), minmax(0, 1fr));
          gap: 16px;
        }
      }
    `}</style>
  );
}

export interface VidOxoLogoProps {
  leftText: string;
  rightText: string;
  accentColor: string;
  accentTextColor: string;
  textColor: string;
  onClick?: () => void;
}

export function VidOxoLogo({
  leftText,
  rightText,
  accentColor,
  accentTextColor,
  textColor,
  onClick,
}: VidOxoLogoProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${leftText} ${rightText} home`}
      className="inline-flex items-center h-[26px] rounded-[3px] overflow-hidden font-semibold text-[13.5px] tracking-tight cursor-pointer border border-white/10 p-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/60 shrink-0"
    >
      <span
        className="h-full px-2 flex items-center justify-center bg-black leading-none"
        style={{ color: textColor }}
      >
        {leftText}
      </span>
      <span
        className="h-full px-2 flex items-center justify-center leading-none"
        style={{ backgroundColor: accentColor, color: accentTextColor }}
      >
        {rightText}
      </span>
    </button>
  );
}

export interface VidOxoSearchBarProps {
  value: string;
  placeholder: string;
  searchBg: string;
  textColor: string;
  mutedTextColor: string;
  onChange: (value: string) => void;
  className?: string;
}

export function VidOxoSearchBar({
  value,
  placeholder,
  searchBg,
  textColor,
  mutedTextColor,
  onChange,
  className = '',
}: VidOxoSearchBarProps) {
  return (
    <div
      className={`flex items-center h-[32px] rounded-[4px] px-2.5 w-full border border-white/10 focus-within:border-[#ff9900]/75 transition-colors ${className}`}
      style={{ backgroundColor: searchBg }}
    >
      <Search className="w-3.5 h-3.5 shrink-0 opacity-75" style={{ color: mutedTextColor }} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="bg-transparent border-0 outline-none w-full ml-2 text-[12.5px] leading-none placeholder:opacity-65"
        style={{ color: textColor }}
      />
      {value.trim().length > 0 && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search query"
          className="ml-1.5 w-5 h-5 rounded-[3px] flex items-center justify-center hover:bg-white/10 cursor-pointer border-0 bg-transparent shrink-0"
          style={{ color: mutedTextColor }}
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

export interface VidOxoVideoCardProps {
  video: VidOxo01VideoItem;
  showDurationBadge: boolean;
  showVerifiedBadge: boolean;
  showViewsCount: boolean;
  viewsSuffix: string;
  theme: VidOxo01ThemeConfig;
  onSelect: (video: VidOxo01VideoItem) => void;
}

export function VidOxoVideoCard({
  video,
  showDurationBadge,
  showVerifiedBadge,
  showViewsCount,
  viewsSuffix,
  theme,
  onSelect,
}: VidOxoVideoCardProps) {
  const [thumbFailed, setThumbFailed] = useState(false);

  return (
    <article className="flex flex-col">
      <button
        type="button"
        onClick={() => onSelect(video)}
        aria-label={`${video.title} by ${video.owner}`}
        className="vidoxo-card group flex flex-col gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9900]"
      >
        <div className="vidoxo-thumb-wrap relative w-full aspect-video overflow-hidden">
          {!thumbFailed ? (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setThumbFailed(true)}
              className="vidoxo-thumb-img w-full h-full object-cover transition-transform duration-300 ease-out"
            />
          ) : (
            <div
              className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-3 text-center"
              style={{ backgroundColor: theme.cardThumbBg, color: theme.mutedTextColor }}
            >
              <Info className="w-5 h-5 opacity-75" />
              <span className="text-[11px] font-medium line-clamp-1">
                {video.owner}
              </span>
            </div>
          )}

          {showDurationBadge && (
            <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[12px] font-semibold px-1.5 py-0.5 rounded-[4px] tracking-wide tabular-nums">
              {video.duration}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5 px-1 w-full">
          <h3
            className="text-[14px] max-[1200px]:text-[13px] max-[600px]:text-[14px] font-semibold leading-[1.4] line-clamp-2 m-0"
            style={{ color: theme.textColor }}
          >
            {video.title}
          </h3>
          <div
            className="flex items-center justify-between gap-2 text-[12px] max-[1200px]:text-[11px] max-[600px]:text-[12px]"
            style={{ color: theme.mutedTextColor }}
          >
            <span className="inline-flex items-center gap-1 min-w-0 truncate">
              <span className="truncate">{video.owner}</span>
              {showVerifiedBadge && video.verified && (
                <CheckCircle2
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: theme.verifiedBadgeColor }}
                  aria-label="Verified creator"
                />
              )}
            </span>
            {showViewsCount && (
              <span className="shrink-0 tabular-nums">
                {video.views} {viewsSuffix}
              </span>
            )}
          </div>
        </div>
      </button>
    </article>
  );
}
