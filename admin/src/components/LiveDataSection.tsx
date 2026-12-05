import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ConfirmBar } from './ConfirmBar';
import {
  Badge,
  Button,
  Card,
  Input,
  Select,
  Table,
  TableEmptyRow,
  TableWrap,
  Td,
  Th,
} from './ui';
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
  syncNonce?: number;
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
  onValidationError?: (message: string) => void;
}

export function LiveDataSection({
  chats,
  threadsByChatId,
  profileConfig,
  tasks,
  selectedChatId,
  syncNonce = 0,
  onSelectChatId,
  onApplyProfiles,
  onPatchChat,
  onSendMessage,
  onDeleteMessage,
  onCreateTask,
  onPatchTask,
  onDeleteTask,
  onValidationError,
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
  const [pendingDeleteMsg, setPendingDeleteMsg] = useState<{
    chatId: number;
    messageId: number;
    preview: string;
  } | null>(null);
  const [deletingMsgId, setDeletingMsgId] = useState<number | null>(null);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDetails, setTaskDetails] = useState('');
  const [taskLinkedChatId, setTaskLinkedChatId] = useState('');
  const [taskBusy, setTaskBusy] = useState(false);
  const [pendingDeleteTask, setPendingDeleteTask] = useState<{
    taskId: number;
    title: string;
  } | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<number | null>(null);
  const [busyChatIds, setBusyChatIds] = useState<Record<number, boolean>>({});
  const [busyTaskIds, setBusyTaskIds] = useState<Record<number, boolean>>({});
  const [taskDrafts, setTaskDrafts] = useState<
    Record<number, { title: string; priority: 'normal' | 'high'; details: string }>
  >({});
  const prevSyncNonceRef = useRef(syncNonce);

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

  const chatsSyncKey = chats.map((c) => c.id).join('|');
  useEffect(() => {
    const validChatIds = new Set(chats.map((c) => c.id));
    setChatNames((prev) => {
      let changed = false;
      const next: Record<number, string> = {};
      for (const [key, val] of Object.entries(prev)) {
        const idNum = Number(key);
        if (validChatIds.has(idNum)) {
          next[idNum] = val;
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [chatsSyncKey, chats]);

  const tasksSyncKey = tasks.map((t) => t.id).join('|');
  useEffect(() => {
    const validTaskIds = new Set(tasks.map((t) => t.id));
    setTaskDrafts((prev) => {
      let changed = false;
      const next: Record<number, { title: string; priority: 'normal' | 'high'; details: string }> =
        {};
      for (const [key, val] of Object.entries(prev)) {
        const idNum = Number(key);
        if (validTaskIds.has(idNum)) {
          next[idNum] = val;
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    setPendingDeleteTask((prev) => (prev && !validTaskIds.has(prev.taskId) ? null : prev));
  }, [tasksSyncKey, tasks]);

  useEffect(() => {
    if (prevSyncNonceRef.current !== syncNonce) {
      prevSyncNonceRef.current = syncNonce;
      setChatNames({});
      setTaskDrafts({});
      setPendingDeleteMsg(null);
      setPendingDeleteTask(null);
    }
  }, [syncNonce]);

  useEffect(() => {
    setPendingDeleteMsg(null);
  }, [selectedChatId]);

  const items = threadsByChatId[String(selectedChatId)] || [];

  const runChatRowPatch = async (
    chatId: number,
    patch: Parameters<LiveDataSectionProps['onPatchChat']>[1]
  ): Promise<boolean> => {
    if (busyChatIds[chatId]) return false;
    setBusyChatIds((prev) => ({ ...prev, [chatId]: true }));
    try {
      return await onPatchChat(chatId, patch);
    } finally {
      setBusyChatIds((prev) => {
        const next = { ...prev };
        delete next[chatId];
        return next;
      });
    }
  };

  const runTaskRowPatch = async (
    taskId: number,
    patch: Parameters<LiveDataSectionProps['onPatchTask']>[1]
  ): Promise<boolean> => {
    if (busyTaskIds[taskId]) return false;
    setBusyTaskIds((prev) => ({ ...prev, [taskId]: true }));
    try {
      return await onPatchTask(taskId, patch);
    } finally {
      setBusyTaskIds((prev) => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    }
  };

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
      setChatNames({});
    } finally {
      setProfileBusy(false);
    }
  };

  const handleSendMsg = async (e: FormEvent) => {
    e.preventDefault();
    if (msgBusy) return;
    if (!msgText.trim()) {
      onValidationError?.('Enter message text before sending.');
      return;
    }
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
    if (taskBusy) return;
    if (!taskTitle.trim()) {
      onValidationError?.('Enter a task title before adding.');
      return;
    }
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

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1 border-b border-[var(--ui-border)] pb-2.5">
        <Button
          variant={tab === 'chats' ? 'primary' : 'secondary'}
          size="xs"
          onClick={() => setTab('chats')}
        >
          Chats ({chats.length})
        </Button>
        <Button
          variant={tab === 'messages' ? 'primary' : 'secondary'}
          size="xs"
          onClick={() => setTab('messages')}
        >
          Messages (Chat #{selectedChatId})
        </Button>
        <Button
          variant={tab === 'tasks' ? 'primary' : 'secondary'}
          size="xs"
          onClick={() => setTab('tasks')}
        >
          Admin Tasks ({tasks.length})
        </Button>
      </div>

      {tab === 'chats' && (
        <div className="flex flex-col gap-3">
          <Card className="p-2.5">
            <form
              onSubmit={handleProfilesSubmit}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-medium text-[var(--ui-text)]">
                  USA Girls Profiles:
                </span>
                <Select
                  compact
                  autoWidth
                  aria-label="Profile mode"
                  value={profileMode}
                  onChange={(e) =>
                    setProfileMode(e.target.value as 'default' | 'auto' | 'builtin')
                  }
                  className="max-w-full min-w-[190px]"
                >
                  <option value="auto">auto (RandomUser + Fallback)</option>
                  <option value="builtin">builtin (Local USA Girls)</option>
                  <option value="default">default (Baseline Reset)</option>
                </Select>
                <Select
                  compact
                  autoWidth
                  aria-label="Profile scope"
                  value={profileScope}
                  onChange={(e) => setProfileScope(e.target.value as 'direct' | 'all')}
                  className="max-w-full min-w-[115px]"
                >
                  <option value="all">all chats</option>
                  <option value="direct">direct only</option>
                </Select>
                <Input
                  type="number"
                  compact
                  autoWidth
                  value={profileSeed}
                  onChange={(e) => setProfileSeed(e.target.value)}
                  placeholder="Seed (optional)"
                  className="w-28 max-w-full"
                />
                <Button type="submit" variant="primary" size="xs" disabled={profileBusy}>
                  {profileBusy ? 'Applying...' : 'Apply Profiles'}
                </Button>
              </div>
              {profileConfig && (
                <Badge>
                  {profileConfig.mode}/{profileConfig.scope} ({profileConfig.sourceUsed || 'ok'}
                  {profileConfig.seed !== undefined ? `, #${profileConfig.seed}` : ''})
                </Badge>
              )}
            </form>
          </Card>

          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>ID</Th>
                  <Th>Name</Th>
                  <Th>Last Message</Th>
                  <Th>Unread</Th>
                  <Th>Blue Dot</Th>
                  <Th>Muted</Th>
                  <Th>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {chats.length === 0 ? (
                  <TableEmptyRow colSpan={7} message="No chats in database." />
                ) : (
                  chats.map((chat) => {
                    const draftName = chatNames[chat.id] ?? chat.name;
                    const rowBusy = Boolean(busyChatIds[chat.id]);
                    return (
                      <tr key={chat.id}>
                        <Td className="font-mono text-[var(--ui-text-muted)]">{chat.id}</Td>
                        <Td>
                          <Input
                            type="text"
                            compact
                            aria-label={`Chat ${chat.id} name`}
                            value={draftName}
                            disabled={rowBusy}
                            onChange={(e) =>
                              setChatNames((prev) => ({ ...prev, [chat.id]: e.target.value }))
                            }
                            className="min-w-36"
                          />
                        </Td>
                        <Td className="max-w-[200px] truncate text-[var(--ui-text-muted)]">
                          {String(chat.lastMsg || '').slice(0, 48)}
                        </Td>
                        <Td>
                          <Button
                            variant={chat.isUnread ? 'primary' : 'secondary'}
                            size="xs"
                            disabled={rowBusy}
                            onClick={() =>
                              void runChatRowPatch(chat.id, { isUnread: !chat.isUnread })
                            }
                          >
                            {chat.isUnread ? 'Unread' : 'Read'}
                          </Button>
                        </Td>
                        <Td>
                          <Button
                            variant={chat.hasBlueDot ? 'primary' : 'secondary'}
                            size="xs"
                            disabled={rowBusy}
                            onClick={() =>
                              void runChatRowPatch(chat.id, { hasBlueDot: !chat.hasBlueDot })
                            }
                          >
                            {chat.hasBlueDot ? 'Blue Dot' : 'None'}
                          </Button>
                        </Td>
                        <Td>
                          <Button
                            variant={chat.isMuted ? 'danger' : 'secondary'}
                            size="xs"
                            disabled={rowBusy}
                            onClick={() => void runChatRowPatch(chat.id, { isMuted: !chat.isMuted })}
                          >
                            {chat.isMuted ? 'Muted' : 'Active'}
                          </Button>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="primary"
                              size="xs"
                              disabled={rowBusy}
                              onClick={async () => {
                                const trimmedName = draftName.trim();
                                if (!trimmedName) {
                                  onValidationError?.(`Chat #${chat.id} name cannot be empty.`);
                                  return;
                                }
                                const ok = await runChatRowPatch(chat.id, { name: trimmedName });
                                if (ok) {
                                  setChatNames((prev) => {
                                    const next = { ...prev };
                                    delete next[chat.id];
                                    return next;
                                  });
                                }
                              }}
                            >
                              {rowBusy ? 'Saving...' : 'Save'}
                            </Button>
                            <Button
                              variant="secondary"
                              size="xs"
                              onClick={() => {
                                onSelectChatId(chat.id);
                                setTab('messages');
                              }}
                            >
                              Messages
                            </Button>
                          </div>
                        </Td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </TableWrap>
        </div>
      )}

      {tab === 'messages' && (
        <div className="flex flex-col gap-3">
          <Card className="p-2.5">
            <form onSubmit={handleSendMsg} className="flex flex-wrap items-center gap-1.5">
              <Select
                compact
                autoWidth
                aria-label="Target chat"
                value={String(selectedChatId)}
                onChange={(e) => onSelectChatId(Number(e.target.value))}
                className="max-w-full min-w-[170px]"
              >
                {chats.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    #{c.id} — {c.name}
                  </option>
                ))}
              </Select>
              <Input
                type="text"
                compact
                autoWidth
                aria-label="New message text"
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Send new message as admin..."
                className="min-w-44 max-w-full flex-1"
              />
              <Button type="submit" variant="primary" size="xs" disabled={msgBusy}>
                {msgBusy ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          </Card>

          {pendingDeleteMsg && (
            <ConfirmBar
              message={`Delete message #${pendingDeleteMsg.messageId} ("${pendingDeleteMsg.preview}") from Chat #${pendingDeleteMsg.chatId}?`}
              confirmLabel="Delete Message"
              busy={deletingMsgId !== null}
              onCancel={() => setPendingDeleteMsg(null)}
              onConfirm={async () => {
                if (deletingMsgId !== null) return;
                const target = pendingDeleteMsg;
                setDeletingMsgId(target.messageId);
                try {
                  await onDeleteMessage(target.chatId, target.messageId);
                  setPendingDeleteMsg(null);
                } finally {
                  setDeletingMsgId(null);
                }
              }}
            />
          )}

          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>ID</Th>
                  <Th>Kind</Th>
                  <Th>Sender</Th>
                  <Th>Text / Call</Th>
                  <Th>Time</Th>
                  <Th>Action</Th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <TableEmptyRow
                    colSpan={6}
                    message={`No messages in Chat #${selectedChatId}. Send a message above to add one.`}
                  />
                ) : (
                  items.map((m) => (
                    <tr key={m.id}>
                      <Td className="font-mono text-[var(--ui-text-muted)]">{m.id}</Td>
                      <Td>
                        <Badge>{m.kind}</Badge>
                      </Td>
                      <Td>{m.sender || '-'}</Td>
                      <Td className="max-w-xs break-words">{m.text || m.date || '-'}</Td>
                      <Td className="font-mono text-[var(--ui-text-muted)] whitespace-nowrap">
                        {m.time || '-'}
                      </Td>
                      <Td>
                        <Button
                          variant="danger"
                          size="xs"
                          disabled={deletingMsgId !== null}
                          aria-label={`Delete message ${m.id}`}
                          onClick={() =>
                            setPendingDeleteMsg({
                              chatId: selectedChatId,
                              messageId: m.id,
                              preview: String(m.text || m.date || `#${m.id}`).slice(0, 48),
                            })
                          }
                        >
                          {deletingMsgId === m.id ? 'Deleting...' : 'Delete'}
                        </Button>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </TableWrap>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="flex flex-col gap-3">
          <Card className="p-2.5">
            <form onSubmit={handleAddTask} className="flex flex-wrap items-center gap-1.5">
              <Input
                type="text"
                compact
                autoWidth
                aria-label="New admin task title"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="New admin task title..."
                className="min-w-44 max-w-full flex-1"
              />
              <Input
                type="text"
                compact
                autoWidth
                aria-label="Task details"
                value={taskDetails}
                onChange={(e) => setTaskDetails(e.target.value)}
                placeholder="Details (optional)..."
                className="min-w-40 max-w-full flex-1"
              />
              <Select
                compact
                autoWidth
                aria-label="Linked chat"
                value={taskLinkedChatId}
                onChange={(e) => setTaskLinkedChatId(e.target.value)}
                className="max-w-full min-w-[140px]"
              >
                <option value="">No linked chat</option>
                {chats.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    Chat #{c.id} — {c.name}
                  </option>
                ))}
              </Select>
              <Button type="submit" variant="primary" size="xs" disabled={taskBusy}>
                {taskBusy ? 'Adding...' : 'Add Task'}
              </Button>
            </form>
          </Card>

          {pendingDeleteTask && (
            <ConfirmBar
              message={`Delete admin task #${pendingDeleteTask.taskId} ("${pendingDeleteTask.title}")?`}
              confirmLabel="Delete Task"
              busy={deletingTaskId !== null}
              onCancel={() => setPendingDeleteTask(null)}
              onConfirm={async () => {
                if (deletingTaskId !== null) return;
                const targetId = pendingDeleteTask.taskId;
                setDeletingTaskId(targetId);
                try {
                  await onDeleteTask(targetId);
                  setPendingDeleteTask(null);
                  setTaskDrafts((prev) => {
                    const next = { ...prev };
                    delete next[targetId];
                    return next;
                  });
                } finally {
                  setDeletingTaskId(null);
                }
              }}
            />
          )}

          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>ID</Th>
                  <Th>Title &amp; Details</Th>
                  <Th>Chat</Th>
                  <Th>Status</Th>
                  <Th>Priority</Th>
                  <Th>Action</Th>
                </tr>
              </thead>
              <tbody>
                {tasks.length === 0 ? (
                  <TableEmptyRow
                    colSpan={6}
                    message="No admin tasks yet. Create a task above."
                  />
                ) : (
                  tasks.map((task) => {
                    const draft = taskDrafts[task.id] ?? {
                      title: task.title,
                      priority: (task.priority === 'high' ? 'high' : 'normal') as
                        | 'normal'
                        | 'high',
                      details: task.details || '',
                    };
                    const rowBusy = Boolean(busyTaskIds[task.id]);
                    return (
                      <tr key={task.id}>
                        <Td className="font-mono text-[var(--ui-text-muted)]">{task.id}</Td>
                        <Td>
                          <div className="flex min-w-44 flex-col gap-1">
                            <Input
                              type="text"
                              compact
                              aria-label={`Task ${task.id} title`}
                              value={draft.title}
                              disabled={rowBusy}
                              onChange={(e) =>
                                setTaskDrafts((prev) => ({
                                  ...prev,
                                  [task.id]: { ...draft, title: e.target.value },
                                }))
                              }
                            />
                            <Input
                              type="text"
                              compact
                              aria-label={`Task ${task.id} details`}
                              value={draft.details}
                              disabled={rowBusy}
                              placeholder="Details..."
                              onChange={(e) =>
                                setTaskDrafts((prev) => ({
                                  ...prev,
                                  [task.id]: { ...draft, details: e.target.value },
                                }))
                              }
                              className="text-[11px] text-[var(--ui-text-muted)]"
                            />
                          </div>
                        </Td>
                        <Td className="font-mono text-[var(--ui-text-muted)]">
                          {task.linkedChatId ? `#${task.linkedChatId}` : '-'}
                        </Td>
                        <Td>
                          <Select
                            compact
                            autoWidth
                            aria-label={`Task ${task.id} status`}
                            value={task.status}
                            disabled={rowBusy}
                            onChange={(e) =>
                              void runTaskRowPatch(task.id, {
                                status: e.target.value as AdminTask['status'],
                              })
                            }
                          >
                            <option value="pending">pending</option>
                            <option value="in_progress">in_progress</option>
                            <option value="done">done</option>
                          </Select>
                        </Td>
                        <Td>
                          <Select
                            compact
                            autoWidth
                            aria-label={`Task ${task.id} priority`}
                            value={draft.priority}
                            disabled={rowBusy}
                            onChange={(e) =>
                              setTaskDrafts((prev) => ({
                                ...prev,
                                [task.id]: {
                                  ...draft,
                                  priority: e.target.value as 'normal' | 'high',
                                },
                              }))
                            }
                            className="font-mono"
                          >
                            <option value="normal">normal</option>
                            <option value="high">high</option>
                          </Select>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="primary"
                              size="xs"
                              disabled={rowBusy || deletingTaskId !== null}
                              onClick={async () => {
                                const trimmedTitle = draft.title.trim();
                                if (!trimmedTitle) {
                                  onValidationError?.(`Task #${task.id} title cannot be empty.`);
                                  return;
                                }
                                const ok = await runTaskRowPatch(task.id, {
                                  title: trimmedTitle,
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
                            >
                              {rowBusy ? 'Saving...' : 'Save'}
                            </Button>
                            <Button
                              variant="danger"
                              size="xs"
                              disabled={rowBusy || deletingTaskId !== null}
                              aria-label={`Delete task ${task.id}`}
                              onClick={() =>
                                setPendingDeleteTask({
                                  taskId: task.id,
                                  title: task.title,
                                })
                              }
                            >
                              {deletingTaskId === task.id ? 'Deleting...' : 'Delete'}
                            </Button>
                          </div>
                        </Td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </TableWrap>
        </div>
      )}
    </div>
  );
}
