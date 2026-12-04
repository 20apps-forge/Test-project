import { Bell, Gamepad2, Grid, Home, Store, Tv, Users } from 'lucide-react';
import { AppView, TopNavTabId } from '../../../../core/config';
import { CURRENT_USER_AVATAR } from '../../../../data/mockChats';
import facebookLogo from '../../../../globalAsset/entryPages/ChatsPage/photos/logo.webp';
import { CHATS_PAGE_CONFIG, type ChatsPageConfig } from '../page.config';
import { Avatar, IconButton, SearchInput } from '../ui';

const NAV_TABS: ReadonlyArray<{
  id: TopNavTabId;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tv', label: 'Video', icon: Tv },
  { id: 'users', label: 'Friends', icon: Users },
  { id: 'store', label: 'Marketplace', icon: Store },
  { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
];

export interface TopNavProps {
  activeView?: AppView;
  activeTopTab?: TopNavTabId;
  searchQuery?: string;
  notificationsCount?: number;
  config?: ChatsPageConfig['topNav'];
  onSearchChange?: (query: string) => void;
  onSelectTopTab?: (tab: TopNavTabId) => void;
  onToggleWorkspace?: () => void;
  onNotificationsClick?: () => void;
  onAccountProfileClick?: () => void;
}

export function TopNav({
  activeView = 'chats',
  activeTopTab = 'home',
  searchQuery = '',
  notificationsCount = 13,
  config = CHATS_PAGE_CONFIG.topNav,
  onSearchChange,
  onSelectTopTab,
  onToggleWorkspace,
  onNotificationsClick,
  onAccountProfileClick,
}: TopNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="h-12 xl:h-14 bg-white border-b border-gray-200/80 flex items-center justify-between z-10 relative flex-shrink-0"
    >
      {/* Left: Logo & Search — matches ChatSidebar width on desktop */}
      <div className="flex items-center gap-1.5 xl:gap-2 min-w-0 pl-2.5 md:pl-3 xl:pl-4 pr-1.5 md:pr-2 md:w-[232px] lg:w-[276px] xl:w-[340px] 2xl:w-[360px] flex-shrink-0">
        <button
          type="button"
          onClick={() => onSelectTopTab?.('home')}
          aria-label="Messenger Home"
          className="rounded-full flex-shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0866ff]"
        >
          <img
            src={facebookLogo}
            alt="Facebook logo"
            className="w-8 h-8 xl:w-10 xl:h-10 rounded-full object-cover flex-shrink-0"
          />
        </button>
        <SearchInput
          wrapperClassName="flex-1 min-w-0 max-w-[240px] hidden md:block"
          value={searchQuery}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder={config.searchPlaceholder}
          aria-label={config.searchPlaceholder}
        />
      </div>

      {/* Center: Main Tabs — evenly distributed & centered directly over ChatArea */}
      <div className="flex items-stretch justify-center flex-1 min-w-0 h-full px-1 md:px-2">
        <div className="flex items-stretch justify-center w-full max-w-[660px] h-full gap-0.5 md:gap-1">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isTabActive = activeView === 'chats' && activeTopTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTopTab?.(tab.id)}
                aria-label={tab.label}
                title={tab.id === 'home' ? 'Home' : `${tab.label} (Demo tab)`}
                aria-current={isTabActive ? 'page' : undefined}
                className={`group relative flex-1 min-w-0 max-w-[128px] h-full flex items-center justify-center cursor-pointer transition-colors ${
                  isTabActive ? 'text-[#0866ff]' : 'text-[#65676b]'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-full h-[calc(100%-8px)] rounded-lg transition-colors ${
                    isTabActive ? '' : 'group-hover:bg-[#f2f2f2]'
                  }`}
                >
                  <Icon
                    className="w-5 h-5 lg:w-[22px] lg:h-[22px] xl:w-[25px] xl:h-[25px]"
                    strokeWidth={1.85}
                  />
                </span>
                {isTabActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#0866ff] rounded-t-sm" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: User Menus — matches ChatInfoPanel width on desktop */}
      <div className="flex items-center gap-1.5 xl:gap-2 justify-end flex-shrink-0 pr-2.5 md:pr-3 xl:pr-4 pl-1.5 md:pl-2 md:w-[204px] lg:w-[244px] xl:w-[310px] 2xl:w-[340px]">
        <IconButton
          size="lg"
          variant="neutral"
          aria-label={
            activeView === 'workspace' ? 'Back to Messenger chats' : 'Menu'
          }
          aria-pressed={activeView === 'workspace'}
          onClick={onToggleWorkspace}
          className={activeView === 'workspace' ? 'text-blue-600 bg-blue-50' : ''}
        >
          <Grid className="w-4 h-4 xl:w-5 xl:h-5" />
        </IconButton>
        <IconButton
          size="lg"
          variant="neutral"
          badgeCount={notificationsCount}
          aria-label={
            notificationsCount > 0
              ? `Notifications, ${notificationsCount} unread`
              : config.notificationsLabel
          }
          onClick={onNotificationsClick}
        >
          <Bell className="w-4 h-4 xl:w-5 xl:h-5" />
        </IconButton>
        <button
          type="button"
          aria-label="Account profile"
          onClick={onAccountProfileClick}
          className="ml-0.5 xl:ml-1 rounded-full cursor-pointer hidden sm:block flex-shrink-0"
        >
          <Avatar
            src={CURRENT_USER_AVATAR}
            alt="Current User"
            size="sm"
            imgClassName="border border-gray-200"
          />
        </button>
      </div>
    </nav>
  );
}
