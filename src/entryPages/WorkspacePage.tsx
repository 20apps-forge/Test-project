import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import { WorkspaceTask, WorkspaceTaskStatus } from '../core/config';
import { ChatItem } from '../data/mockChats';
import {
  ProfileConfig,
  ProfileMode,
  ProfileScope,
  ProfileSourceUsed,
} from '../data/profileGenerator';
import { ENTRY_PAGE_LIST, EntryPageId } from '../runner/entryRouting';
import { TRG_PAGE_LIST, TrgPageId } from '../trgCore/trgRouting';
import { ENTRY_PAGE_IDS } from '../App.Config';
import { Card, PillTab } from '../components/entryPages/WorkspacePage/ui';

export const WORKSPACE_ENTRY_PAGE_ID = ENTRY_PAGE_IDS.workspace;

export interface WorkspacePageProps {
  tasks: WorkspaceTask[];
  chats: ChatItem[];
  activeEntryPageId: EntryPageId;
  activeTrgPageId: TrgPageId;
  profileConfig: ProfileConfig;
  isUpdatingProfiles?: boolean;
  profileNotice?: string | null;
  onAddTask: (title: string, linkedChatId?: number) => void;
  onCycleTaskStatus: (taskId: number) => void;
  onOpenChat: (chatId: number) => void;
  onBackToChats: () => void;
  onSelectEntryPage: (entryPageId: EntryPageId) => void;
  onSelectTrgPage: (trgPageId: TrgPageId) => void;
  onTriggerEntryPopup: () => void;
  onOpenSupportDirect: () => void;
  onApplyProfiles: (input: {
    mode: ProfileMode;
    scope: ProfileScope;
    seed?: number;
  }) => void;
}

const STATUS_LABEL: Record<WorkspaceTaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  done: 'Done',
};

const PROFILE_SOURCE_LABEL: Record<ProfileSourceUsed, string> = {
  'baseline-default': 'Baseline Default',
  'randomuser-api': 'Live randomuser.me API',
  'builtin-local': 'Built-in Local Assets',
  'builtin-fallback': 'Built-in Fallback (API Offline)',
};

export function WorkspacePage({
  tasks,
  chats,
  activeEntryPageId,
  activeTrgPageId,
  profileConfig,
  isUpdatingProfiles = false,
  profileNotice = null,
  onAddTask,
  onCycleTaskStatus,
  onOpenChat,
  onBackToChats,
  onSelectEntryPage,
  onSelectTrgPage,
  onTriggerEntryPopup,
  onOpenSupportDirect,
  onApplyProfiles,
}: WorkspacePageProps) {
  const [newTitle, setNewTitle] = useState('');
  const [linkedChatId, setLinkedChatId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkspaceTaskStatus>(
    'all'
  );
  const [errorMsg, setErrorMsg] = useState('');

  const visibleTasks =
    statusFilter === 'all'
      ? tasks
      : tasks.filter((task) => task.status === statusFilter);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setErrorMsg('Please enter a workspace task title.');
      return;
    }
    setErrorMsg('');
    onAddTask(newTitle, linkedChatId ? Number(linkedChatId) : undefined);
    setNewTitle('');
    setLinkedChatId('');
  };

  return (
    <main className="flex-1 overflow-y-auto p-6 bg-fb-bg">
      <div className="max-w-3xl mx-auto flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Task & Workspace Control
            </h1>
            <p className="text-sm text-gray-600">
              Manage conversation follow-ups, entry providers, and target pages without modals.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToChats}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 hover:bg-gray-100 text-sm font-semibold text-gray-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Chats
          </button>
        </div>

        {/* Runner & Target Page Control (Entry Routing + trgCore) */}
        <Card variant="surface" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-gray-900">
                Entry Provider & Target Support Runner
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onTriggerEntryPopup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-fb-active text-blue-600 text-xs font-semibold hover:bg-blue-100 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Trigger Entry Popup
              </button>
              <button
                type="button"
                onClick={onOpenSupportDirect}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 text-gray-800 text-xs font-semibold hover:bg-gray-200 cursor-pointer transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Support Page
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="runner-entry-select"
                className="text-xs font-medium text-gray-600"
              >
                Active Entry Page (runner/entryRouting)
              </label>
              <select
                id="runner-entry-select"
                value={activeEntryPageId}
                onChange={(e) => onSelectEntryPage(e.target.value as EntryPageId)}
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none"
              >
                {ENTRY_PAGE_LIST.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.providerName} ({entry.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="runner-trg-select"
                className="text-xs font-medium text-gray-600"
              >
                Active Target Page (trgCore/trgRouting)
              </label>
              <select
                id="runner-trg-select"
                value={activeTrgPageId}
                onChange={(e) => onSelectTrgPage(e.target.value as TrgPageId)}
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none"
              >
                {TRG_PAGE_LIST.map((trg) => (
                  <option key={trg.id} value={trg.id}>
                    {trg.title} ({trg.id})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Hybrid USA Girls Mockup Chat Profiles Control (No Settings Modal) */}
        <Card variant="surface" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-gray-900">
                Mockup Chat Profiles
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isUpdatingProfiles}
                onClick={() =>
                  onApplyProfiles({
                    mode:
                      profileConfig.mode === 'default'
                        ? 'auto'
                        : profileConfig.mode,
                    scope: profileConfig.scope,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-fb-active text-blue-600 text-xs font-semibold hover:bg-blue-100 disabled:opacity-50 cursor-pointer transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isUpdatingProfiles ? 'animate-spin' : ''}`}
                />
                {isUpdatingProfiles ? 'Shuffling...' : 'Shuffle Profiles'}
              </button>
              <button
                type="button"
                disabled={isUpdatingProfiles || profileConfig.mode === 'default'}
                onClick={() =>
                  onApplyProfiles({
                    mode: 'default',
                    scope: profileConfig.scope,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 text-gray-800 text-xs font-semibold hover:bg-gray-200 disabled:opacity-50 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Default
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-mode-select"
                className="text-xs font-medium text-gray-600"
              >
                Profile Source Mode
              </label>
              <select
                id="profile-mode-select"
                disabled={isUpdatingProfiles}
                value={profileConfig.mode}
                onChange={(e) =>
                  onApplyProfiles({
                    mode: e.target.value as ProfileMode,
                    scope: profileConfig.scope,
                  })
                }
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none disabled:opacity-60"
              >
                <option value="auto">
                  Auto (randomuser.me API + Built-in Fallback)
                </option>
                <option value="builtin">
                  Built-in Offline (Local Assets)
                </option>
                <option value="default">Baseline Default</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-scope-select"
                className="text-xs font-medium text-gray-600"
              >
                Profile Scope
              </label>
              <select
                id="profile-scope-select"
                disabled={isUpdatingProfiles}
                value={profileConfig.scope}
                onChange={(e) =>
                  onApplyProfiles({
                    mode: profileConfig.mode,
                    scope: e.target.value as ProfileScope,
                  })
                }
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none disabled:opacity-60"
              >
                <option value="direct">
                  Direct Chats Only (Recommended)
                </option>
                <option value="all">All Chats (Include Groups)</option>
              </select>
            </div>
          </div>

          <div
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 pt-1 border-t border-gray-100"
          >
            <span>
              Active Source:{' '}
              <strong className="font-semibold text-gray-800">
                {PROFILE_SOURCE_LABEL[profileConfig.sourceUsed]}
              </strong>
            </span>
            {profileNotice && (
              <span className="text-amber-700 font-medium">{profileNotice}</span>
            )}
          </div>
        </Card>

        <Card variant="surface">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Add follow-up task..."
                aria-label="Workspace task title"
                className="flex-1 bg-fb-bg rounded-full px-4 py-2 text-[15px] focus:outline-none placeholder-gray-500"
              />
              <select
                value={linkedChatId}
                onChange={(e) => setLinkedChatId(e.target.value)}
                aria-label="Link conversation"
                className="bg-fb-bg rounded-full px-4 py-2 text-[14px] text-gray-700 focus:outline-none"
              >
                <option value="">No linked chat</option>
                {chats.map((chat) => (
                  <option key={chat.id} value={chat.id}>
                    {chat.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Task
              </button>
            </div>
            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-red-600 px-2">
                {errorMsg}
              </p>
            )}
          </form>
        </Card>

        <div className="flex gap-2 text-sm font-semibold">
          {(['all', 'pending', 'in_progress', 'done'] as const).map((status) => (
            <PillTab
              key={status}
              active={statusFilter === status}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'all' ? 'All Tasks' : STATUS_LABEL[status]}
            </PillTab>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          {visibleTasks.map((task) => {
            const linkedChat = chats.find((c) => c.id === task.linkedChatId);
            return (
              <Card
                key={task.id}
                variant="surface"
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onCycleTaskStatus(task.id)}
                    aria-label={`Toggle status for ${task.title}`}
                    className="cursor-pointer text-blue-600 flex-shrink-0"
                  >
                    {task.status === 'done' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : task.status === 'in_progress' ? (
                      <Clock className="w-5 h-5 text-amber-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-gray-400" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-[15px] font-medium truncate ${
                        task.status === 'done'
                          ? 'line-through text-gray-400'
                          : 'text-gray-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      Status: {STATUS_LABEL[task.status]}
                      {linkedChat ? ` · Linked: ${linkedChat.name}` : ''}
                    </p>
                  </div>
                </div>
                {linkedChat && (
                  <button
                    type="button"
                    onClick={() => onOpenChat(linkedChat.id)}
                    className="px-3 py-1.5 rounded-full bg-fb-active text-blue-600 text-xs font-semibold hover:bg-blue-100 cursor-pointer flex-shrink-0 transition-colors"
                  >
                    Open Chat
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </main>
  );
}
