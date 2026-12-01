import { Bell, Gamepad2, Grid, Home, Store, Tv, Users } from 'lucide-react';
import { AppView, TopNavTabId } from '../../../../core/config';
import { CURRENT_USER_AVATAR } from '../../../../data/mockChats';
import facebookLogo from '../../../../globalAsset/entryPages/ChatsPage/photos/logo.webp';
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
  onSearchChange?: (query: string) => void;
  onSelectTopTab?: (tab: TopNavTabId) => void;
  onToggleWorkspace?: () => void;
  onAccountProfileClick?: () => void;
}

export function TopNav({
  activeView = 'chats',
  activeTopTab = 'home',
  searchQuery = '',
  onSearchChange,
  onSelectTopTab,
  onToggleWorkspace,
  onAccountProfileClick,
}: TopNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="h-14 bg-white shadow-sm flex items-center justify-between px-3 md:px-4 z-10 relative flex-shrink-0"
    >
      {/* Left: Logo & Search */}
      <div className="flex items-center gap-2 md:w-1/4">
        <img
          src={facebookLogo}
          alt="Facebook logo"
          className="w-10 h-10 rounded-full object-cover flex-shrink-0"
        />
        <SearchInput
          wrapperClassName="flex-1 max-w-[240px] hidden md:block"
          value={searchQuery}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder="Search Facebook"
          aria-label="Search Facebook"
        />
      </div>

      {/* Center: Main Tabs */}
      <div className="flex items-center gap-1 justify-center flex-1 max-w-2xl">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isTabActive = activeView === 'chats' && activeTopTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTopTab?.(tab.id)}
              aria-label={tab.label}
              aria-current={isTabActive ? 'page' : undefined}
              className={`flex items-center justify-center w-11 sm:w-16 md:w-32 h-12 rounded-lg cursor-pointer transition-colors relative ${
                isTabActive
                  ? 'text-blue-600'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              <Icon className="w-6 h-6 md:w-7 md:h-7" />
              {isTabActive && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-lg" />
              )}
            </button>
          );
        })}
      </div>

      {/* Right: User Menus */}
      <div className="flex items-center gap-2 justify-end md:w-1/4">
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
          <Grid className="w-5 h-5" />
        </IconButton>
        <IconButton
          size="lg"
          variant="neutral"
          badgeCount={13}
          aria-label="Notifications, 13 unread"
        >
          <Bell className="w-5 h-5" />
        </IconButton>
        <button
          type="button"
          aria-label="Account profile"
          onClick={onAccountProfileClick}
          className="ml-1 rounded-full cursor-pointer hidden sm:block"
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
