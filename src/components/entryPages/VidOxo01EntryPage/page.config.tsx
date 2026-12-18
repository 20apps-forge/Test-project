/**
 * Per-Page Self Configuration: VidOxo01EntryPage (`vid-oxo-01`)
 *
 * - 100% JSON-serializable (zero imports, zero JSX, zero DOM globals) so
 *   `src/App.Config.ts`, `src/core/pageManifest.ts`, Express, and Cloudflare
 *   Workers can store, validate, merge, and hydrate this config safely.
 */

export interface VidOxo01ThemeConfig {
  pageBg: string;
  topBarBg: string;
  headerBg: string;
  navBarBg: string;
  cardThumbBg: string;
  searchBg: string;
  accentColor: string;
  accentTextColor: string;
  textColor: string;
  mutedTextColor: string;
  verifiedBadgeColor: string;
}

export interface VidOxo01LayoutConfig {
  contentWidthPercent: number;
  maxWidthPx: number;
  desktopColumns: number;
  tabletColumns: number;
  portraitColumns: number;
  mobileColumns: number;
  cardRadiusPx: number;
}

export interface VidOxo01TopBarLink {
  id: string;
  label: string;
  showInfoIcon: boolean;
  trigger: string;
}

export interface VidOxo01TopBarConfig {
  enabled: boolean;
  hideOnSmallDesktop: boolean;
  links: VidOxo01TopBarLink[];
}

export interface VidOxo01HeaderConfig {
  showMenuButton: boolean;
  showGenderSwitch: boolean;
  showHeartButton: boolean;
  showBrandLogo: boolean;
  brandLeftText: string;
  brandRightText: string;
  showSearchBar: boolean;
  searchPlaceholder: string;
  showPromoButton: boolean;
  promoButtonLabel: string;
  promoShowInfoIcon: boolean;
  promoTrigger: string;
  showUploadButton: boolean;
  uploadTrigger: string;
  showProfileButton: boolean;
  profileTrigger: string;
}

export interface VidOxo01NavBarItem {
  id: string;
  label: string;
  category: string;
  hasDropdown: boolean;
  hasInfoIcon: boolean;
  trigger: string;
}

export interface VidOxo01NavBarConfig {
  enabled: boolean;
  items: VidOxo01NavBarItem[];
}

export interface VidOxo01VideoItem {
  id: string;
  title: string;
  owner: string;
  verified: boolean;
  views: string;
  duration: string;
  category: string;
  thumbnailUrl: string;
  trigger: string;
}

export interface VidOxo01VideoGridConfig {
  videosPerPage: number;
  showDurationBadge: boolean;
  showVerifiedBadge: boolean;
  showViewsCount: boolean;
  viewsSuffix: string;
  defaultTrigger: string;
  emptySearchMessage: string;
  resetFiltersLabel: string;
  videos: VidOxo01VideoItem[];
}

export interface VidOxo01EntryPopupConfig {
  enabled: boolean;
  autoShowOnEntry: boolean;
  autoShowDelayMs: number;
  brandTitle: string;
  message: string;
  acceptLabel: string;
  ignoreLabel: string;
  closeAriaLabel: string;
}

export interface VidOxo01PageConfig {
  pageId: 'vid-oxo-01';
  theme: VidOxo01ThemeConfig;
  layout: VidOxo01LayoutConfig;
  topBar: VidOxo01TopBarConfig;
  header: VidOxo01HeaderConfig;
  navBar: VidOxo01NavBarConfig;
  videoGrid: VidOxo01VideoGridConfig;
  entryPopup: VidOxo01EntryPopupConfig;
}

export interface PartialVidOxo01PageConfig {
  theme?: Partial<VidOxo01ThemeConfig>;
  layout?: Partial<VidOxo01LayoutConfig>;
  topBar?: {
    enabled?: boolean;
    hideOnSmallDesktop?: boolean;
    links?: Partial<VidOxo01TopBarLink>[];
  };
  header?: Partial<VidOxo01HeaderConfig>;
  navBar?: {
    enabled?: boolean;
    items?: Partial<VidOxo01NavBarItem>[];
  };
  videoGrid?: {
    videosPerPage?: number;
    showDurationBadge?: boolean;
    showVerifiedBadge?: boolean;
    showViewsCount?: boolean;
    viewsSuffix?: string;
    defaultTrigger?: string;
    emptySearchMessage?: string;
    resetFiltersLabel?: string;
    videos?: Partial<VidOxo01VideoItem>[];
  };
  entryPopup?: Partial<VidOxo01EntryPopupConfig>;
}

const DEFAULT_TOP_BAR_LINKS: VidOxo01TopBarLink[] = [
  { id: 'featured-channels', label: 'FEATURED CHANNELS', showInfoIcon: true, trigger: 'manual' },
  { id: 'creator-studio', label: 'CREATOR STUDIO', showInfoIcon: false, trigger: 'manual' },
  { id: 'creator-wellness', label: 'CREATOR WELLNESS', showInfoIcon: false, trigger: 'manual' },
  { id: 'insights', label: 'INSIGHTS', showInfoIcon: false, trigger: 'manual' },
  { id: 'network-sites', label: 'SITES', showInfoIcon: false, trigger: 'manual' },
  { id: 'merch-shop', label: 'SHOP', showInfoIcon: true, trigger: 'manual' },
  { id: 'trust-safety', label: 'TRUST & SAFETY', showInfoIcon: false, trigger: 'manual' },
  { id: 'lang-en', label: 'EN', showInfoIcon: false, trigger: 'manual' },
];

const DEFAULT_NAV_BAR_ITEMS: VidOxo01NavBarItem[] = [
  { id: 'home', label: 'HOME', category: 'all', hasDropdown: false, hasInfoIcon: false, trigger: 'filter' },
  { id: 'trending-videos', label: 'TRENDING VIDEOS', category: 'trending', hasDropdown: true, hasInfoIcon: false, trigger: 'filter' },
  { id: 'categories', label: 'CATEGORIES', category: 'categories', hasDropdown: true, hasInfoIcon: false, trigger: 'filter' },
  { id: 'live-streams', label: 'LIVE STREAMS', category: 'live', hasDropdown: true, hasInfoIcon: false, trigger: 'manual' },
  { id: 'top-creators', label: 'TOP CREATORS', category: 'creators', hasDropdown: true, hasInfoIcon: false, trigger: 'filter' },
  { id: 'explore-picks', label: 'EXPLORE PICKS', category: 'featured', hasDropdown: false, hasInfoIcon: true, trigger: 'manual' },
  { id: 'community', label: 'COMMUNITY', category: 'community', hasDropdown: true, hasInfoIcon: false, trigger: 'filter' },
  { id: 'photos-clips', label: 'PHOTOS & CLIPS', category: 'clips', hasDropdown: true, hasInfoIcon: false, trigger: 'filter' },
];

const DEFAULT_VIDEOS: VidOxo01VideoItem[] = [
  { id: 'v01', title: 'Beautiful Sunset View From The Mountains - 4K Drone Footage', owner: 'NatureVibes', verified: true, views: '1.2M', duration: '14:22', category: 'trending', thumbnailUrl: 'https://picsum.photos/seed/10/600/338', trigger: 'manual' },
  { id: 'v02', title: 'Relaxing Coding Session - ASMR Keyboard Sounds & Lo-Fi Beats', owner: 'TechGuru', verified: true, views: '450K', duration: '28:15', category: 'categories', thumbnailUrl: 'https://picsum.photos/seed/11/600/338', trigger: 'manual' },
  { id: 'v03', title: 'Retro Gaming Setup Tour 2024 - Ultimate Cable Management', owner: 'RetroPlayer', verified: true, views: '890K', duration: '18:04', category: 'creators', thumbnailUrl: 'https://picsum.photos/seed/12/600/338', trigger: 'manual' },
  { id: 'v04', title: 'Exploring The Hidden Lakes of Switzerland - Travel Vlog', owner: 'Wanderlust', verified: true, views: '2.5M', duration: '22:41', category: 'featured', thumbnailUrl: 'https://picsum.photos/seed/13/600/338', trigger: 'manual' },
  { id: 'v05', title: 'Ultimate Home Workout - No Equipment Needed', owner: 'FitPro', verified: true, views: '120K', duration: '16:30', category: 'community', thumbnailUrl: 'https://picsum.photos/seed/14/600/338', trigger: 'manual' },
  { id: 'v06', title: 'Top 10 Secret Spots in Tokyo, Japan', owner: 'TokyoExplorer', verified: true, views: '3.1M', duration: '19:50', category: 'trending', thumbnailUrl: 'https://picsum.photos/seed/15/600/338', trigger: 'manual' },
  { id: 'v07', title: 'How to Make the Perfect Pasta Carbonara', owner: 'ChefMario', verified: true, views: '780K', duration: '11:12', category: 'clips', thumbnailUrl: 'https://picsum.photos/seed/16/600/338', trigger: 'manual' },
  { id: 'v08', title: 'Unboxing the Newest Tech Gadgets of 2024', owner: 'GadgetGeek', verified: true, views: '45K', duration: '15:08', category: 'categories', thumbnailUrl: 'https://picsum.photos/seed/17/600/338', trigger: 'manual' },
  { id: 'v09', title: 'Deep Focus Music for Studying and Concentration', owner: 'NatureVibes', verified: true, views: '1.8M', duration: '44:10', category: 'community', thumbnailUrl: 'https://picsum.photos/seed/18/600/338', trigger: 'manual' },
  { id: 'v10', title: "Cinematic Drone Shots of Iceland's Waterfalls", owner: 'Wanderlust', verified: true, views: '2.1M', duration: '12:45', category: 'featured', thumbnailUrl: 'https://picsum.photos/seed/19/600/338', trigger: 'manual' },
  { id: 'v11', title: 'Night City Drive - Cyberpunk Ambience', owner: 'RetroPlayer', verified: true, views: '930K', duration: '36:19', category: 'trending', thumbnailUrl: 'https://picsum.photos/seed/20/600/338', trigger: 'manual' },
  { id: 'v12', title: 'Searing a Restaurant-Style Steak at Home', owner: 'ChefMario', verified: true, views: '1.4M', duration: '10:33', category: 'clips', thumbnailUrl: 'https://picsum.photos/seed/21/600/338', trigger: 'manual' },
  { id: 'v13', title: 'Building a Custom PC from Scratch', owner: 'TechGuru', verified: true, views: '610K', duration: '31:27', category: 'creators', thumbnailUrl: 'https://picsum.photos/seed/22/600/338', trigger: 'manual' },
  { id: 'v14', title: 'Reviewing the Latest Smart Home Devices', owner: 'GadgetGeek', verified: true, views: '340K', duration: '13:55', category: 'categories', thumbnailUrl: 'https://picsum.photos/seed/23/600/338', trigger: 'manual' },
  { id: 'v15', title: 'Best Budget Travel Destinations for Backpackers', owner: 'TokyoExplorer', verified: true, views: '820K', duration: '24:09', category: 'featured', thumbnailUrl: 'https://picsum.photos/seed/24/600/338', trigger: 'manual' },
  { id: 'v16', title: 'Learning to Play the Guitar in 30 Days', owner: 'FitPro', verified: false, views: '295K', duration: '20:14', category: 'community', thumbnailUrl: 'https://picsum.photos/seed/25/600/338', trigger: 'manual' },
  { id: 'v17', title: 'A Day in the Life of a Software Engineer', owner: 'TechGuru', verified: true, views: '1.1M', duration: '17:48', category: 'creators', thumbnailUrl: 'https://picsum.photos/seed/26/600/338', trigger: 'manual' },
  { id: 'v18', title: 'Exploring Abandoned Historical Ruins', owner: 'Wanderlust', verified: true, views: '670K', duration: '26:02', category: 'trending', thumbnailUrl: 'https://picsum.photos/seed/27/600/338', trigger: 'manual' },
  { id: 'v19', title: 'Top 5 Photography Tips for Beginners', owner: 'TokyoExplorer', verified: true, views: '510K', duration: '09:42', category: 'clips', thumbnailUrl: 'https://picsum.photos/seed/28/600/338', trigger: 'manual' },
  { id: 'v20', title: 'The Science Behind Black Holes', owner: 'GadgetGeek', verified: true, views: '1.9M', duration: '29:16', category: 'categories', thumbnailUrl: 'https://picsum.photos/seed/29/600/338', trigger: 'manual' },
  { id: 'v21', title: 'Making Art with Spray Paint - Street Art', owner: 'RetroPlayer', verified: false, views: '215K', duration: '14:07', category: 'clips', thumbnailUrl: 'https://picsum.photos/seed/30/600/338', trigger: 'manual' },
  { id: 'v22', title: 'Extreme Sports Compilation - Action Cam Highlights', owner: 'FitPro', verified: true, views: '2.8M', duration: '11:58', category: 'trending', thumbnailUrl: 'https://picsum.photos/seed/31/600/338', trigger: 'manual' },
  { id: 'v23', title: 'Aerial View of Tropical Island Paradise', owner: 'NatureVibes', verified: true, views: '1.6M', duration: '16:20', category: 'featured', thumbnailUrl: 'https://picsum.photos/seed/32/600/338', trigger: 'manual' },
  { id: 'v24', title: 'The History of Space Exploration', owner: 'ChefMario', verified: true, views: '740K', duration: '42:05', category: 'creators', thumbnailUrl: 'https://picsum.photos/seed/33/600/338', trigger: 'manual' },
];

export const VID_OXO_01_PAGE_CONFIG: VidOxo01PageConfig = {
  pageId: 'vid-oxo-01',
  theme: {
    pageBg: '#0f0f0f',
    topBarBg: '#000000',
    headerBg: '#1b1b1b',
    navBarBg: '#000000',
    cardThumbBg: '#222222',
    searchBg: '#333333',
    accentColor: '#ff9900',
    accentTextColor: '#000000',
    textColor: '#ffffff',
    mutedTextColor: '#aaaaaa',
    verifiedBadgeColor: '#1da1f2',
  },
  layout: {
    contentWidthPercent: 84,
    maxWidthPx: 1800,
    desktopColumns: 4,
    tabletColumns: 3,
    portraitColumns: 2,
    mobileColumns: 1,
    cardRadiusPx: 8,
  },
  topBar: {
    enabled: true,
    hideOnSmallDesktop: true,
    links: DEFAULT_TOP_BAR_LINKS,
  },
  header: {
    showMenuButton: true,
    showGenderSwitch: true,
    showHeartButton: true,
    showBrandLogo: true,
    brandLeftText: 'VID',
    brandRightText: 'OXO',
    showSearchBar: true,
    searchPlaceholder: 'Search Videos',
    showPromoButton: true,
    promoButtonLabel: 'Featured Clips',
    promoShowInfoIcon: true,
    promoTrigger: 'manual',
    showUploadButton: true,
    uploadTrigger: 'manual',
    showProfileButton: true,
    profileTrigger: 'manual',
  },
  navBar: {
    enabled: true,
    items: DEFAULT_NAV_BAR_ITEMS,
  },
  videoGrid: {
    videosPerPage: 24,
    showDurationBadge: true,
    showVerifiedBadge: true,
    showViewsCount: true,
    viewsSuffix: 'views',
    defaultTrigger: 'manual',
    emptySearchMessage: 'No videos match your active filters.',
    resetFiltersLabel: 'Reset filters',
    videos: DEFAULT_VIDEOS,
  },
  entryPopup: {
    enabled: true,
    autoShowOnEntry: true,
    autoShowDelayMs: 2500,
    brandTitle: 'VIDOXO',
    message:
      'Continue to verify age preferences, recommended creator channels, and video playback settings.',
    acceptLabel: 'Accept',
    ignoreLabel: 'Ignore',
    closeAriaLabel: 'Close notice',
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampInt(
  raw: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return fallback;
  }
  const truncated = Math.trunc(raw);
  if (truncated < min) return min;
  if (truncated > max) return max;
  return truncated;
}

function readNonEmptyString(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  return fallback;
}

function readBool(raw: unknown, fallback: boolean): boolean {
  return typeof raw === 'boolean' ? raw : fallback;
}

function mergeThemeSection(
  base: VidOxo01ThemeConfig,
  override: unknown
): VidOxo01ThemeConfig {
  const merged: VidOxo01ThemeConfig = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  merged.pageBg = readNonEmptyString(override.pageBg, base.pageBg);
  merged.topBarBg = readNonEmptyString(override.topBarBg, base.topBarBg);
  merged.headerBg = readNonEmptyString(override.headerBg, base.headerBg);
  merged.navBarBg = readNonEmptyString(override.navBarBg, base.navBarBg);
  merged.cardThumbBg = readNonEmptyString(override.cardThumbBg, base.cardThumbBg);
  merged.searchBg = readNonEmptyString(override.searchBg, base.searchBg);
  merged.accentColor = readNonEmptyString(override.accentColor, base.accentColor);
  merged.accentTextColor = readNonEmptyString(
    override.accentTextColor,
    base.accentTextColor
  );
  merged.textColor = readNonEmptyString(override.textColor, base.textColor);
  merged.mutedTextColor = readNonEmptyString(
    override.mutedTextColor,
    base.mutedTextColor
  );
  merged.verifiedBadgeColor = readNonEmptyString(
    override.verifiedBadgeColor,
    base.verifiedBadgeColor
  );
  return merged;
}

function mergeLayoutSection(
  base: VidOxo01LayoutConfig,
  override: unknown
): VidOxo01LayoutConfig {
  const merged: VidOxo01LayoutConfig = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  merged.contentWidthPercent = clampInt(
    override.contentWidthPercent,
    base.contentWidthPercent,
    50,
    100
  );
  merged.maxWidthPx = clampInt(override.maxWidthPx, base.maxWidthPx, 600, 2400);
  merged.desktopColumns = clampInt(
    override.desktopColumns,
    base.desktopColumns,
    1,
    6
  );
  merged.tabletColumns = clampInt(
    override.tabletColumns,
    base.tabletColumns,
    1,
    6
  );
  merged.portraitColumns = clampInt(
    override.portraitColumns,
    base.portraitColumns,
    1,
    4
  );
  merged.mobileColumns = clampInt(
    override.mobileColumns,
    base.mobileColumns,
    1,
    4
  );
  merged.cardRadiusPx = clampInt(
    override.cardRadiusPx,
    base.cardRadiusPx,
    0,
    24
  );
  return merged;
}

function mergeTopBarSection(
  base: VidOxo01TopBarConfig,
  override: unknown
): VidOxo01TopBarConfig {
  const sample = base.links[0] ?? DEFAULT_TOP_BAR_LINKS[0];
  const merged: VidOxo01TopBarConfig = {
    enabled: base.enabled,
    hideOnSmallDesktop: base.hideOnSmallDesktop,
    links: base.links.map((item) => ({ ...item })),
  };
  if (!isPlainObject(override)) {
    return merged;
  }
  merged.enabled = readBool(override.enabled, base.enabled);
  merged.hideOnSmallDesktop = readBool(
    override.hideOnSmallDesktop,
    base.hideOnSmallDesktop
  );
  if (Array.isArray(override.links)) {
    const cleanLinks: VidOxo01TopBarLink[] = [];
    for (let i = 0; i < override.links.length; i++) {
      const rawItem = override.links[i];
      if (!isPlainObject(rawItem)) {
        return {
          ...merged,
          links: base.links.map((item) => ({ ...item })),
        };
      }
      const fallbackItem = base.links[i] ?? sample;
      cleanLinks.push({
        id: readNonEmptyString(rawItem.id, `${fallbackItem.id}-${i + 1}`),
        label: readNonEmptyString(rawItem.label, fallbackItem.label),
        showInfoIcon: readBool(rawItem.showInfoIcon, fallbackItem.showInfoIcon),
        trigger: readNonEmptyString(rawItem.trigger, fallbackItem.trigger),
      });
    }
    merged.links = cleanLinks;
  }
  return merged;
}

function mergeHeaderSection(
  base: VidOxo01HeaderConfig,
  override: unknown
): VidOxo01HeaderConfig {
  const merged: VidOxo01HeaderConfig = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  merged.showMenuButton = readBool(override.showMenuButton, base.showMenuButton);
  merged.showGenderSwitch = readBool(
    override.showGenderSwitch,
    base.showGenderSwitch
  );
  merged.showHeartButton = readBool(
    override.showHeartButton,
    base.showHeartButton
  );
  merged.showBrandLogo = readBool(override.showBrandLogo, base.showBrandLogo);
  merged.brandLeftText = readNonEmptyString(
    override.brandLeftText,
    base.brandLeftText
  );
  merged.brandRightText = readNonEmptyString(
    override.brandRightText,
    base.brandRightText
  );
  merged.showSearchBar = readBool(override.showSearchBar, base.showSearchBar);
  merged.searchPlaceholder = readNonEmptyString(
    override.searchPlaceholder,
    base.searchPlaceholder
  );
  merged.showPromoButton = readBool(
    override.showPromoButton,
    base.showPromoButton
  );
  merged.promoButtonLabel = readNonEmptyString(
    override.promoButtonLabel,
    base.promoButtonLabel
  );
  merged.promoShowInfoIcon = readBool(
    override.promoShowInfoIcon,
    base.promoShowInfoIcon
  );
  merged.promoTrigger = readNonEmptyString(
    override.promoTrigger,
    base.promoTrigger
  );
  merged.showUploadButton = readBool(
    override.showUploadButton,
    base.showUploadButton
  );
  merged.uploadTrigger = readNonEmptyString(
    override.uploadTrigger,
    base.uploadTrigger
  );
  merged.showProfileButton = readBool(
    override.showProfileButton,
    base.showProfileButton
  );
  merged.profileTrigger = readNonEmptyString(
    override.profileTrigger,
    base.profileTrigger
  );
  return merged;
}

function mergeNavBarSection(
  base: VidOxo01NavBarConfig,
  override: unknown
): VidOxo01NavBarConfig {
  const sample = base.items[0] ?? DEFAULT_NAV_BAR_ITEMS[0];
  const merged: VidOxo01NavBarConfig = {
    enabled: base.enabled,
    items: base.items.map((item) => ({ ...item })),
  };
  if (!isPlainObject(override)) {
    return merged;
  }
  merged.enabled = readBool(override.enabled, base.enabled);
  if (Array.isArray(override.items)) {
    const cleanItems: VidOxo01NavBarItem[] = [];
    for (let i = 0; i < override.items.length; i++) {
      const rawItem = override.items[i];
      if (!isPlainObject(rawItem)) {
        return {
          ...merged,
          items: base.items.map((item) => ({ ...item })),
        };
      }
      const fallbackItem = base.items[i] ?? sample;
      cleanItems.push({
        id: readNonEmptyString(rawItem.id, `${fallbackItem.id}-${i + 1}`),
        label: readNonEmptyString(rawItem.label, fallbackItem.label),
        category: readNonEmptyString(rawItem.category, fallbackItem.category),
        hasDropdown: readBool(rawItem.hasDropdown, fallbackItem.hasDropdown),
        hasInfoIcon: readBool(rawItem.hasInfoIcon, fallbackItem.hasInfoIcon),
        trigger: readNonEmptyString(rawItem.trigger, fallbackItem.trigger),
      });
    }
    merged.items = cleanItems;
  }
  return merged;
}

function mergeVideoGridSection(
  base: VidOxo01VideoGridConfig,
  override: unknown
): VidOxo01VideoGridConfig {
  const sample = base.videos[0] ?? DEFAULT_VIDEOS[0];
  const merged: VidOxo01VideoGridConfig = {
    videosPerPage: base.videosPerPage,
    showDurationBadge: base.showDurationBadge,
    showVerifiedBadge: base.showVerifiedBadge,
    showViewsCount: base.showViewsCount,
    viewsSuffix: base.viewsSuffix,
    defaultTrigger: base.defaultTrigger,
    emptySearchMessage: base.emptySearchMessage,
    resetFiltersLabel: base.resetFiltersLabel,
    videos: base.videos.map((item) => ({ ...item })),
  };
  if (!isPlainObject(override)) {
    return merged;
  }
  merged.videosPerPage = clampInt(
    override.videosPerPage,
    base.videosPerPage,
    1,
    100
  );
  merged.showDurationBadge = readBool(
    override.showDurationBadge,
    base.showDurationBadge
  );
  merged.showVerifiedBadge = readBool(
    override.showVerifiedBadge,
    base.showVerifiedBadge
  );
  merged.showViewsCount = readBool(
    override.showViewsCount,
    base.showViewsCount
  );
  merged.viewsSuffix = readNonEmptyString(
    override.viewsSuffix,
    base.viewsSuffix
  );
  merged.defaultTrigger = readNonEmptyString(
    override.defaultTrigger,
    base.defaultTrigger
  );
  merged.emptySearchMessage = readNonEmptyString(
    override.emptySearchMessage,
    base.emptySearchMessage
  );
  merged.resetFiltersLabel = readNonEmptyString(
    override.resetFiltersLabel,
    base.resetFiltersLabel
  );
  if (Array.isArray(override.videos)) {
    const cleanVideos: VidOxo01VideoItem[] = [];
    for (let i = 0; i < override.videos.length; i++) {
      const rawItem = override.videos[i];
      if (!isPlainObject(rawItem)) {
        return {
          ...merged,
          videos: base.videos.map((item) => ({ ...item })),
        };
      }
      const fallbackItem = base.videos[i] ?? sample;
      cleanVideos.push({
        id: readNonEmptyString(rawItem.id, `${fallbackItem.id}-${i + 1}`),
        title: readNonEmptyString(rawItem.title, fallbackItem.title),
        owner: readNonEmptyString(rawItem.owner, fallbackItem.owner),
        verified: readBool(rawItem.verified, fallbackItem.verified),
        views: readNonEmptyString(rawItem.views, fallbackItem.views),
        duration: readNonEmptyString(rawItem.duration, fallbackItem.duration),
        category: readNonEmptyString(rawItem.category, fallbackItem.category),
        thumbnailUrl: readNonEmptyString(
          rawItem.thumbnailUrl,
          fallbackItem.thumbnailUrl
        ),
        trigger: readNonEmptyString(rawItem.trigger, fallbackItem.trigger),
      });
    }
    merged.videos = cleanVideos;
  }
  return merged;
}

function mergeEntryPopupSection(
  base: VidOxo01EntryPopupConfig,
  override: unknown
): VidOxo01EntryPopupConfig {
  const merged: VidOxo01EntryPopupConfig = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  merged.enabled = readBool(override.enabled, base.enabled);
  merged.autoShowOnEntry = readBool(
    override.autoShowOnEntry,
    base.autoShowOnEntry
  );
  if (
    typeof override.autoShowDelayMs === 'number' &&
    Number.isFinite(override.autoShowDelayMs) &&
    override.autoShowDelayMs >= 0 &&
    override.autoShowDelayMs <= 120000
  ) {
    merged.autoShowDelayMs = Math.trunc(override.autoShowDelayMs);
  }
  merged.brandTitle = readNonEmptyString(override.brandTitle, base.brandTitle);
  merged.message = readNonEmptyString(override.message, base.message);
  merged.acceptLabel = readNonEmptyString(
    override.acceptLabel,
    base.acceptLabel
  );
  merged.ignoreLabel = readNonEmptyString(
    override.ignoreLabel,
    base.ignoreLabel
  );
  merged.closeAriaLabel = readNonEmptyString(
    override.closeAriaLabel,
    base.closeAriaLabel
  );
  return merged;
}

export function resolveVidOxo01PageConfig(
  override?: PartialVidOxo01PageConfig | null,
  base: VidOxo01PageConfig = VID_OXO_01_PAGE_CONFIG
): VidOxo01PageConfig {
  const safe: VidOxo01PageConfig = {
    pageId: 'vid-oxo-01',
    theme: { ...base.theme },
    layout: { ...base.layout },
    topBar: {
      enabled: base.topBar.enabled,
      hideOnSmallDesktop: base.topBar.hideOnSmallDesktop,
      links: base.topBar.links.map((item) => ({ ...item })),
    },
    header: { ...base.header },
    navBar: {
      enabled: base.navBar.enabled,
      items: base.navBar.items.map((item) => ({ ...item })),
    },
    videoGrid: {
      ...base.videoGrid,
      videos: base.videoGrid.videos.map((item) => ({ ...item })),
    },
    entryPopup: { ...base.entryPopup },
  };

  if (!isPlainObject(override)) {
    return safe;
  }

  safe.theme = mergeThemeSection(safe.theme, override.theme);
  safe.layout = mergeLayoutSection(safe.layout, override.layout);
  safe.topBar = mergeTopBarSection(safe.topBar, override.topBar);
  safe.header = mergeHeaderSection(safe.header, override.header);
  safe.navBar = mergeNavBarSection(safe.navBar, override.navBar);
  safe.videoGrid = mergeVideoGridSection(safe.videoGrid, override.videoGrid);
  safe.entryPopup = mergeEntryPopupSection(safe.entryPopup, override.entryPopup);

  return safe;
}
