import { AppView } from './config';

export type EscapeResult = 'clear-search' | 'return-chats' | 'none';

export function resolveEscapeAction(params: {
  searchQuery: string;
  activeView: AppView;
}): EscapeResult {
  if (params.searchQuery.trim().length > 0) {
    return 'clear-search';
  }
  if (params.activeView === 'workspace' || params.activeView === 'support') {
    return 'return-chats';
  }
  return 'none';
}
