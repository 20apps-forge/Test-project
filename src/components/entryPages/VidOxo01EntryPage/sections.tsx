import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Flame,
  Heart,
  Info,
  Menu,
  SlidersHorizontal,
  Upload,
  User,
  X,
} from 'lucide-react';
import type {
  VidOxo01HeaderConfig,
  VidOxo01NavBarConfig,
  VidOxo01NavBarItem,
  VidOxo01ThemeConfig,
  VidOxo01TopBarConfig,
  VidOxo01VideoGridConfig,
  VidOxo01VideoItem,
} from './page.config';
import { VidOxoLogo, VidOxoSearchBar, VidOxoVideoCard } from './ui';

export interface VidOxoTopThinBarProps {
  config: VidOxo01TopBarConfig;
  mutedTextColor: string;
  textColor: string;
  onTrigger: (trigger: string) => void;
}

export function VidOxoTopThinBar({
  config,
  mutedTextColor,
  textColor,
  onTrigger,
}: VidOxoTopThinBarProps) {
  if (!config.enabled || config.links.length === 0) {
    return null;
  }

  return (
    <div
      className="vidoxo-topbar w-full border-b border-white/[0.08]"
      role="navigation"
      aria-label="Network links"
    >
      <div className="vidoxo-container h-[36px] flex items-center justify-center max-[1024px]:justify-start gap-5 overflow-x-auto whitespace-nowrap">
        {config.links.map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => onTrigger(link.trigger)}
            className="inline-flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer uppercase text-[10px] font-medium tracking-[0.06em] shrink-0 transition-colors focus-visible:outline-none focus-visible:underline"
            style={{ color: mutedTextColor }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = textColor;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = mutedTextColor;
            }}
          >
            <span>{link.label}</span>
            {link.showInfoIcon && <Info className="w-2.5 h-2.5 opacity-60" />}
          </button>
        ))}
      </div>
    </div>
  );
}

export type VidOxoPreferenceFilter = 'all' | 'verified' | 'popular';

export interface VidOxoMainHeaderProps {
  header: VidOxo01HeaderConfig;
  topBar: VidOxo01TopBarConfig;
  navBar: VidOxo01NavBarConfig;
  theme: VidOxo01ThemeConfig;
  searchQuery: string;
  activeCategory: string;
  favoritesOnly: boolean;
  preferenceFilter: VidOxoPreferenceFilter;
  onSearchChange: (value: string) => void;
  onSelectCategory: (item: VidOxo01NavBarItem) => void;
  onToggleFavorites: () => void;
  onChangePreference: (pref: VidOxoPreferenceFilter) => void;
  onResetHome: () => void;
  onTrigger: (trigger: string) => void;
}

export function VidOxoMainHeader({
  header,
  topBar,
  navBar,
  theme,
  searchQuery,
  activeCategory,
  favoritesOnly,
  preferenceFilter,
  onSearchChange,
  onSelectCategory,
  onToggleFavorites,
  onChangePreference,
  onResetHome,
  onTrigger,
}: VidOxoMainHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [prefMenuOpen, setPrefMenuOpen] = useState(false);
  const prefContainerRef = useRef<HTMLDivElement | null>(null);
  const headerContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!prefMenuOpen && !drawerOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        prefMenuOpen &&
        prefContainerRef.current &&
        target &&
        !prefContainerRef.current.contains(target)
      ) {
        setPrefMenuOpen(false);
      }
      if (
        drawerOpen &&
        headerContainerRef.current &&
        target &&
        !headerContainerRef.current.contains(target)
      ) {
        setDrawerOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (prefMenuOpen) setPrefMenuOpen(false);
      if (drawerOpen) setDrawerOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen, prefMenuOpen]);

  return (
    <div ref={headerContainerRef} className="sticky top-0 z-40">
      <header className="vidoxo-header w-full border-b border-white/[0.08]">
        <div className="vidoxo-container h-[56px] md:h-[64px] flex items-center justify-between gap-3">
          {/* Header Left: Menu + Brand + Quick Filters */}
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            {header.showMenuButton && (
              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={drawerOpen}
                className="w-8 h-8 rounded-[4px] bg-transparent border-0 p-0 cursor-pointer flex items-center justify-center hover:bg-white/[0.07] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                style={{ color: drawerOpen ? theme.accentColor : theme.textColor }}
              >
                {drawerOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
              </button>
            )}

            {header.showBrandLogo && (
              <VidOxoLogo
                leftText={header.brandLeftText}
                rightText={header.brandRightText}
                accentColor={theme.accentColor}
                accentTextColor={theme.accentTextColor}
                textColor={theme.textColor}
                onClick={onResetHome}
              />
            )}

            {(header.showGenderSwitch || header.showHeartButton) && (
              <span className="h-4 w-px bg-white/10 mx-1 hidden sm:inline-block" aria-hidden="true" />
            )}

            {header.showGenderSwitch && (
              <div ref={prefContainerRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPrefMenuOpen((prev) => !prev)}
                  aria-label="Content preference filter"
                  aria-expanded={prefMenuOpen}
                  className="h-8 px-2 rounded-[4px] inline-flex items-center gap-1 bg-transparent border-0 cursor-pointer hover:bg-white/[0.07] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                  style={{
                    color:
                      preferenceFilter !== 'all'
                        ? theme.accentColor
                        : theme.mutedTextColor,
                  }}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>

                {prefMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Preference filter options"
                    className="absolute left-0 top-full mt-1.5 w-44 py-1 rounded-[4px] border border-white/15 z-50"
                    style={{ backgroundColor: theme.headerBg }}
                  >
                    {(
                      [
                        { id: 'all', label: 'All Creators' },
                        { id: 'verified', label: 'Verified Only' },
                        { id: 'popular', label: 'Featured & Trending' },
                      ] as const
                    ).map((opt) => {
                      const selected = preferenceFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            onChangePreference(opt.id);
                            setPrefMenuOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 text-[12px] font-medium border-0 bg-transparent cursor-pointer hover:bg-white/[0.08] flex items-center justify-between"
                          style={{
                            color: selected ? theme.accentColor : theme.textColor,
                          }}
                        >
                          <span>{opt.label}</span>
                          {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {header.showHeartButton && (
              <button
                type="button"
                onClick={onToggleFavorites}
                aria-label={
                  favoritesOnly ? 'Show all videos' : 'Filter favorite videos'
                }
                aria-pressed={favoritesOnly}
                className="w-8 h-8 rounded-[4px] bg-transparent border-0 p-0 cursor-pointer flex items-center justify-center hover:bg-white/[0.07] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                style={{
                  color: favoritesOnly ? theme.accentColor : theme.mutedTextColor,
                }}
              >
                <Heart
                  className="w-4 h-4"
                  fill={favoritesOnly ? theme.accentColor : 'none'}
                />
              </button>
            )}
          </div>

          {/* Header Center: Desktop & Tablet Search Box */}
          {header.showSearchBar && (
            <div className="hidden md:flex items-center justify-center flex-1 max-w-[460px] mx-2">
              <VidOxoSearchBar
                value={searchQuery}
                placeholder={header.searchPlaceholder}
                searchBg={theme.searchBg}
                textColor={theme.textColor}
                mutedTextColor={theme.mutedTextColor}
                onChange={onSearchChange}
              />
            </div>
          )}

          {/* Header Right: Promo CTA + Upload + Account */}
          <div className="flex items-center gap-2 shrink-0">
            {header.showPromoButton && (
              <button
                type="button"
                onClick={() => onTrigger(header.promoTrigger)}
                className="hidden sm:inline-flex items-center gap-1.5 h-[30px] rounded-[4px] px-2.5 text-[12px] font-medium border-0 cursor-pointer whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/60"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentTextColor,
                }}
              >
                <span>{header.promoButtonLabel}</span>
                {header.promoShowInfoIcon && <Info className="w-3 h-3 opacity-80" />}
              </button>
            )}

            {header.showUploadButton && (
              <button
                type="button"
                onClick={() => onTrigger(header.uploadTrigger)}
                aria-label="Upload video"
                className="w-8 h-8 rounded-[4px] bg-transparent border-0 p-0 flex items-center justify-center cursor-pointer shrink-0 hover:bg-white/[0.07] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                style={{ color: theme.mutedTextColor }}
              >
                <Upload className="w-4 h-4" />
              </button>
            )}

            {header.showProfileButton && (
              <button
                type="button"
                onClick={() => onTrigger(header.profileTrigger)}
                aria-label="Account profile"
                className="w-8 h-8 rounded-[4px] border border-white/10 p-0 flex items-center justify-center cursor-pointer transition-colors hover:border-white/25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/60"
                style={{
                  backgroundColor: theme.searchBg,
                  color: theme.textColor,
                }}
              >
                <User className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Compact Search Sub-Row (<768px) */}
        {header.showSearchBar && (
          <div className="vidoxo-container md:hidden pt-2 pb-3.5">
            <VidOxoSearchBar
              value={searchQuery}
              placeholder={header.searchPlaceholder}
              searchBg={theme.searchBg}
              textColor={theme.textColor}
              mutedTextColor={theme.mutedTextColor}
              onChange={onSearchChange}
            />
          </div>
        )}
      </header>

      {/* Compact Slide-Down Menu Drawer */}
      {drawerOpen && (
        <div
          role="region"
          aria-label="Navigation drawer"
          className="w-full border-b border-white/10 z-30"
          style={{ backgroundColor: theme.headerBg }}
        >
          <div className="vidoxo-container py-4 flex flex-col gap-3.5">
            {header.showPromoButton && (
              <div className="flex sm:hidden items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onTrigger(header.promoTrigger);
                    setDrawerOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 h-[30px] rounded-[4px] px-3 text-[12px] font-medium border-0 cursor-pointer"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.accentTextColor,
                  }}
                >
                  <span>{header.promoButtonLabel}</span>
                  {header.promoShowInfoIcon && <Info className="w-3 h-3 opacity-80" />}
                </button>
              </div>
            )}

            {navBar.enabled && navBar.items.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {navBar.items.map((item) => {
                  const isActive = activeCategory === item.category;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectCategory(item);
                        setDrawerOpen(false);
                      }}
                      className="text-left px-2.5 py-1.5 rounded-[4px] text-[11.5px] font-medium uppercase border border-white/10 cursor-pointer flex items-center justify-between gap-2 transition-colors hover:bg-white/[0.06]"
                      style={{
                        backgroundColor: isActive
                          ? theme.accentColor
                          : theme.navBarBg,
                        color: isActive ? theme.accentTextColor : theme.textColor,
                      }}
                    >
                      <span className="truncate">{item.label}</span>
                      {item.hasDropdown && (
                        <ChevronDown className="w-3 h-3 shrink-0 opacity-70" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {topBar.enabled && topBar.links.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 border-t border-white/10">
                {topBar.links.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => {
                      onTrigger(link.trigger);
                      setDrawerOpen(false);
                    }}
                    className="bg-transparent border-0 p-0 text-[10.5px] font-medium uppercase tracking-[0.04em] cursor-pointer hover:underline"
                    style={{ color: theme.mutedTextColor }}
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export interface VidOxoCategoryNavBarProps {
  config: VidOxo01NavBarConfig;
  theme: VidOxo01ThemeConfig;
  activeCategory: string;
  onSelectCategory: (item: VidOxo01NavBarItem) => void;
}

export function VidOxoCategoryNavBar({
  config,
  theme,
  activeCategory,
  onSelectCategory,
}: VidOxoCategoryNavBarProps) {
  if (!config.enabled || config.items.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Video categories"
      className="vidoxo-navbar w-full border-b border-white/[0.08]"
    >
      <div className="vidoxo-container h-[44px] flex items-center justify-start gap-2 overflow-x-auto whitespace-nowrap">
        {config.items.map((item) => {
          const isActive = activeCategory === item.category;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectCategory(item)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-full inline-flex items-center gap-1 px-2.5 bg-transparent border-0 border-b-2 cursor-pointer text-[11.5px] font-medium uppercase tracking-[0.04em] shrink-0 transition-colors hover:bg-white/[0.04] focus-visible:outline-none ${
                isActive ? '' : 'border-transparent'
              }`}
              style={{
                color: isActive ? theme.accentColor : theme.mutedTextColor,
                borderBottomColor: isActive ? theme.accentColor : 'transparent',
              }}
            >
              <span>{item.label}</span>
              {item.category === 'featured' && (
                <Flame
                  className="w-3 h-3 shrink-0 opacity-85"
                  style={{ color: theme.accentColor }}
                />
              )}
              {item.hasDropdown && (
                <ChevronDown className="w-3 h-3 shrink-0 opacity-55" />
              )}
              {item.hasInfoIcon && (
                <Info className="w-3 h-3 shrink-0 opacity-55" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export interface VidOxoVideoGridProps {
  videos: VidOxo01VideoItem[];
  config: VidOxo01VideoGridConfig;
  theme: VidOxo01ThemeConfig;
  onSelectVideo: (video: VidOxo01VideoItem) => void;
  onResetFilters: () => void;
}

export function VidOxoVideoGrid({
  videos,
  config,
  theme,
  onSelectVideo,
  onResetFilters,
}: VidOxoVideoGridProps) {
  const visibleVideos = videos.slice(0, config.videosPerPage);

  return (
    <main className="vidoxo-main-content">
      {visibleVideos.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-16 px-4 gap-4 border border-white/10 rounded-lg">
          <p
            className="text-[14px] m-0"
            style={{ color: theme.mutedTextColor }}
          >
            {config.emptySearchMessage}
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 rounded font-semibold text-[13px] border-0 cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: theme.accentColor,
              color: theme.accentTextColor,
            }}
          >
            {config.resetFiltersLabel}
          </button>
        </div>
      ) : (
        <div className="vidoxo-grid">
          {visibleVideos.map((video) => (
            <VidOxoVideoCard
              key={video.id}
              video={video}
              showDurationBadge={config.showDurationBadge}
              showVerifiedBadge={config.showVerifiedBadge}
              showViewsCount={config.showViewsCount}
              viewsSuffix={config.viewsSuffix}
              theme={theme}
              onSelect={onSelectVideo}
            />
          ))}
        </div>
      )}
    </main>
  );
}
