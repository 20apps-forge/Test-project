import { useEffect, useState, type FormEvent } from 'react';
import type {
  AdminChat,
  AdminTask,
  AdminThreadItem,
  LiveDataTab,
  ProfileConfig,
} from '../types';

interface LiveDataSectionProps {
  chats: AdminChat[];
  threadsByChatId: Record<string, AdminThreadItem[]>;
  profileConfig: ProfileConfig | null;
  tasks: AdminTask[];
  selectedChatId: number;
  onSelectChatId: (id: number) => void;
  onApplyProfiles: (payload: {
    mode: 'default' | 'auto' | 'builtin';
    scope: 'direct' | 'all';
    seed?: number;
  }) => Promise<void>;
  onPatchChat: (
    chatId: number,
    patch: { name?: string; isUnread?: boolean; isMuted?: boolean; hasBlueDot?: boolean }
  ) => Promise<boolean>;
  onSendMessage: (chatId: number, text: string) => Promise<boolean>;
  onDeleteMessage: (chatId: number, messageId: number) => Promise<void>;
  onCreateTask: (payload: {
    title: string;
    details?: string;
    linkedChatId?: number;
  }) => Promise<boolean>;
  onPatchTask: (
    taskId: number,
    patch: {
      status?: AdminTask['status'];
      title?: string;
      priority?: 'normal' | 'high';
      details?: string | null;
    }
  ) => Promise<boolean>;
  onDeleteTask: (taskId: number) => Promise<void>;
}

export function LiveDataSection({
  chats,
  threadsByChatId,
  profileConfig,
  tasks,
  selectedChatId,
  onSelectChatId,
  onApplyProfiles,
  onPatchChat,
  onSendMessage,
  onDeleteMessage,
  onCreateTask,
  onPatchTask,
  onDeleteTask,
}: LiveDataSectionProps) {
  const [tab, setTab] = useState<LiveDataTab>('chats');
  const [profileMode, setProfileMode] = useState<'default' | 'auto' | 'builtin'>(
    profileConfig?.mode || 'auto'
  );
  const [profileScope, setProfileScope] = useState<'direct' | 'all'>(
    profileConfig?.scope || 'all'
  );
  const [profileSeed, setProfileSeed] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);

  const [chatNames, setChatNames] = useState<Record<number, string>>({});
  const [msgText, setMsgText] = useState('');
  const [msgBusy, setMsgBusy] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDetails, setTaskDetails] = useState('');
  const [taskLinkedChatId, setTaskLinkedChatId] = useState('');
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskDrafts, setTaskDrafts] = useState<
    Record<number, { title: string; priority: 'normal' | 'high'; details: string }>
  >({});

  const profileConfigMode = profileConfig?.mode;
  const profileConfigScope = profileConfig?.scope;
  useEffect(() => {
    if (profileConfigMode) {
      setProfileMode(profileConfigMode);
    }
  }, [profileConfigMode]);

  useEffect(() => {
    if (profileConfigScope) {
      setProfileScope(profileConfigScope);
    }
  }, [profileConfigScope]);

  const chatsSyncKey = chats.map((c) => `${c.id}:${c.name}`).join('|');
  useEffect(() => {
    setChatNames({});
  }, [chatsSyncKey]);

  const items = threadsByChatId[String(selectedChatId)] || [];

  const handleProfilesSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (profileBusy) return;
    setProfileBusy(true);
    try {
      const trimmedSeed = profileSeed.trim();
      const parsedSeed = trimmedSeed ? Number(trimmedSeed) : undefined;
      await onApplyProfiles({
        mode: profileMode,
        scope: profileScope,
        seed:
          parsedSeed !== undefined && Number.isSafeInteger(parsedSeed)
            ? parsedSeed
            : undefined,
      });
    } finally {
      setProfileBusy(false);
    }
  };

  const handleSendMsg = async (e: FormEvent) => {
    e.preventDefault();
    if (msgBusy || !msgText.trim()) return;
    setMsgBusy(true);
    try {
      const ok = await onSendMessage(selectedChatId, msgText.trim());
      if (ok) {
        setMsgText('');
      }
    } finally {
      setMsgBusy(false);
    }
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (taskBusy || !taskTitle.trim()) return;
    setTaskBusy(true);
    try {
      const parsedLinked = taskLinkedChatId ? Number(taskLinkedChatId) : undefined;
      const ok = await onCreateTask({
        title: taskTitle.trim(),
        details: taskDetails.trim() || undefined,
        linkedChatId:
          parsedLinked && Number.isSafeInteger(parsedLinked) ? parsedLinked : undefined,
      });
      if (ok) {
        setTaskTitle('');
        setTaskDetails('');
        setTaskLinkedChatId('');
      }
    } finally {
      setTaskBusy(false);
    }
  };

  const tabClass = (active: boolean) =>
    `rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
      active
        ? 'border-blue-600 bg-zinc-100 font-semibold text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50'
        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400'
    }`;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <button type="button" onClick={() => setTab('chats')} className={tabClass(tab === 'chats')}>
          Chats ({chats.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('messages')}
          className={tabClass(tab === 'messages')}
        >
          Messages (Chat #{selectedChatId})
        </button>
        <button type="button" onClick={() => setTab('tasks')} className={tabClass(tab === 'tasks')}>
          Admin Tasks ({tasks.length})
        </button>
      </div>

      {tab === 'chats' && (
        <div className="grid gap-3">
          <form
            onSubmit={handleProfilesSubmit}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold">USA Girls Profiles:</span>
              <select
                aria-label="Profile mode"
                value={profileMode}
                onChange={(e) =>
                  setProfileMode(e.target.value as 'default' | 'auto' | 'builtin')
                }
                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="auto">auto (RandomUser + Fallback)</option>
                <option value="builtin">builtin (Local USA Girls)</option>
                <option value="default">default (Baseline Reset)</option>
              </select>
              <select
                aria-label="Profile scope"
                value={profileScope}
                onChange={(e) => setProfileScope(e.target.value as 'direct' | 'all')}
                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="all">all chats</option>
                <option value="direct">direct only</option>
              </select>
              <input
                type="number"
                value={profileSeed}
                onChange={(e) => setProfileSeed(e.target.value)}
                placeholder="Seed (optional)"
                className="w-32 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
              />
              <button
                type="submit"
                disabled={profileBusy}
                className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {profileBusy ? 'Applying...' : 'Apply Profiles'}
              </button>
            </div>
            {profileConfig && (
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                Active: {profileConfig.mode}/{profileConfig.scope} (
                {profileConfig.sourceUsed || 'unknown'}, seed {profileConfig.seed ?? '-'})
              </span>
            )}
          </form>

          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
                <tr>
                  <th className="px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Last Message</th>
                  <th className="px-3 py-2.5">Unread</th>
                  <th className="px-3 py-2.5">Blue Dot</th>
                  <th className="px-3 py-2.5">Muted</th>
                  <th className="px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {chats.map((chat) => {
                  const draftName = chatNames[chat.id] ?? chat.name;
                  return (
                    <tr key={chat.id}>
                      <td className="px-3 py-2 font-mono">{chat.id}</td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={draftName}
                          onChange={(e) =>
                            setChatNames((prev) => ({ ...prev, [chat.id]: e.target.value }))
                          }
                          className="min-w-36 rounded border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </td>
                      <td className="px-3 py-2 text-zinc-500 dark:text-zinc-400">
                        {String(chat.lastMsg || '').slice(0, 48)}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => void onPatchChat(chat.id, { isUnread: !chat.isUnread })}
                          className="rounded border border-zinc-200 px-2 py-1 text-[11px] hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          {chat.isUnread ? 'Unread' : 'Read'}
                        </button>
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() =>
                            void onPatchChat(chat.id, { hasBlueDot: !chat.hasBlueDot })
                          }
                          className="rounded border border-zinc-200 px-2 py-1 text-[11px] hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          {chat.hasBlueDot ? 'Blue Dot' : 'None'}
                        </button>
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => void onPatchChat(chat.id, { isMuted: !chat.isMuted })}
                          className="rounded border border-zinc-200 px-2 py-1 text-[11px] hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          {chat.isMuted ? 'Muted' : 'Active'}
                        </button>
                      </td>
                      <td className="flex gap-1.5 px-3 py-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await onPatchChat(chat.id, { name: draftName });
                            if (ok) {
                              setChatNames((prev) => {
                                const next = { ...prev };
                                delete next[chat.id];
                                return next;
                              });
                            }
                          }}
                          className="rounded bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectChatId(chat.id);
                            setTab('messages');
                          }}
                          className="rounded border border-zinc-200 px-2.5 py-1 text-[11px] hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          Messages
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'messages' && (
        <div className="grid gap-3">
          <form
            onSubmit={handleSendMsg}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <select
              value={String(selectedChatId)}
              onChange={(e) => onSelectChatId(Number(e.target.value))}
              className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            >
              {chats.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  #{c.id} — {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Send new message as admin..."
              className="min-w-48 flex-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            />
            <button
              type="submit"
              disabled={msgBusy}
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {msgBusy ? 'Sending...' : 'Send Message'}
            </button>
          </form>

          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
                <tr>
                  <th className="px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Kind</th>
                  <th className="px-3 py-2.5">Sender</th>
                  <th className="px-3 py-2.5">Text / Call</th>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {items.map((m) => (
                  <tr key={m.id}>
                    <td className="px-3 py-2 font-mono">{m.id}</td>
                    <td className="px-3 py-2 font-mono">{m.kind}</td>
                    <td className="px-3 py-2">{m.sender || '-'}</td>
                    <td className="px-3 py-2">{m.text || m.date || '-'}</td>
                    <td className="px-3 py-2 font-mono text-zinc-400">{m.time || '-'}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => void onDeleteMessage(selectedChatId, m.id)}
                        className="rounded border border-red-200 px-2 py-1 text-[11px] text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="grid gap-3">
          <form
            onSubmit={handleAddTask}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="New admin task title..."
              className="min-w-48 flex-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            />
            <input
              type="text"
              value={taskDetails}
              onChange={(e) => setTaskDetails(e.target.value)}
              placeholder="Details (optional)..."
              className="min-w-44 flex-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            />
            <select
              aria-label="Linked chat"
              value={taskLinkedChatId}
              onChange={(e) => setTaskLinkedChatId(e.target.value)}
              className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="">No linked chat</option>
              {chats.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  Chat #{c.id} — {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={taskBusy}
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {taskBusy ? 'Adding...' : 'Add Task'}
            </button>
          </form>

          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
                <tr>
                  <th className="px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Title & Details</th>
                  <th className="px-3 py-2.5">Chat</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Priority</th>
                  <th className="px-3 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {tasks.map((task) => {
                  const draft = taskDrafts[task.id] ?? {
                    title: task.title,
                    priority: (task.priority === 'high' ? 'high' : 'normal') as
                      | 'normal'
                      | 'high',
                    details: task.details || '',
                  };
                  return (
                    <tr key={task.id}>
                      <td className="px-3 py-2 font-mono">{task.id}</td>
                      <td className="grid gap-1 px-3 py-2">
                        <input
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            setTaskDrafts((prev) => ({
                              ...prev,
                              [task.id]: { ...draft, title: e.target.value },
                            }))
                          }
                          className="min-w-44 rounded border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        />
                        <input
                          type="text"
                          value={draft.details}
                          placeholder="Details..."
                          onChange={(e) =>
                            setTaskDrafts((prev) => ({
                              ...prev,
                              [task.id]: { ...draft, details: e.target.value },
                            }))
                          }
                          className="min-w-44 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
                        />
                      </td>
                      <td className="px-3 py-2 font-mono text-zinc-500">
                        {task.linkedChatId ? `#${task.linkedChatId}` : '-'}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            void onPatchTask(task.id, {
                              status: e.target.value as AdminTask['status'],
                            })
                          }
                          className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        >
                          <option value="pending">pending</option>
                          <option value="in_progress">in_progress</option>
                          <option value="done">done</option>
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={draft.priority}
                          onChange={(e) =>
                            setTaskDrafts((prev) => ({
                              ...prev,
                              [task.id]: {
                                ...draft,
                                priority: e.target.value as 'normal' | 'high',
                              },
                            }))
                          }
                          className="rounded border border-zinc-200 bg-white px-2 py-1 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        >
                          <option value="normal">normal</option>
                          <option value="high">high</option>
                        </select>
                      </td>
                      <td className="flex gap-1.5 px-3 py-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await onPatchTask(task.id, {
                              title: draft.title,
                              priority: draft.priority,
                              details: draft.details.trim() ? draft.details.trim() : null,
                            });
                            if (ok) {
                              setTaskDrafts((prev) => {
                                const next = { ...prev };
                                delete next[task.id];
                                return next;
                              });
                            }
                          }}
                          className="rounded bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteTask(task.id)}
                          className="rounded border border-red-200 px-2 py-1 text-[11px] text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
