import { useState, type FormEvent } from 'react';
import type { AdminChat, AdminTask, AdminThreadItem, LiveDataTab } from '../types';

interface LiveDataSectionProps {
  chats: AdminChat[];
  threadsByChatId: Record<string, AdminThreadItem[]>;
  tasks: AdminTask[];
  selectedChatId: number;
  onSelectChatId: (id: number) => void;
  onPatchChat: (
    chatId: number,
    patch: { name?: string; isUnread?: boolean; isMuted?: boolean }
  ) => Promise<void>;
  onSendMessage: (chatId: number, text: string) => Promise<void>;
  onDeleteMessage: (chatId: number, messageId: number) => Promise<void>;
  onCreateTask: (title: string) => Promise<void>;
  onPatchTaskStatus: (taskId: number, status: AdminTask['status']) => Promise<void>;
  onDeleteTask: (taskId: number) => Promise<void>;
}

export function LiveDataSection({
  chats,
  threadsByChatId,
  tasks,
  selectedChatId,
  onSelectChatId,
  onPatchChat,
  onSendMessage,
  onDeleteMessage,
  onCreateTask,
  onPatchTaskStatus,
  onDeleteTask,
}: LiveDataSectionProps) {
  const [tab, setTab] = useState<LiveDataTab>('chats');
  const [chatNames, setChatNames] = useState<Record<number, string>>({});
  const [msgText, setMsgText] = useState('');
  const [taskTitle, setTaskTitle] = useState('');

  const items = threadsByChatId[String(selectedChatId)] || [];

  const handleSendMsg = async (e: FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    await onSendMessage(selectedChatId, msgText.trim());
    setMsgText('');
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await onCreateTask(taskTitle.trim());
    setTaskTitle('');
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
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
              <tr>
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Last Message</th>
                <th className="px-3 py-2.5">Unread</th>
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
                        onClick={() => void onPatchChat(chat.id, { isMuted: !chat.isMuted })}
                        className="rounded border border-zinc-200 px-2 py-1 text-[11px] hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                      >
                        {chat.isMuted ? 'Muted' : 'Active'}
                      </button>
                    </td>
                    <td className="flex gap-1.5 px-3 py-2">
                      <button
                        type="button"
                        onClick={() => void onPatchChat(chat.id, { name: draftName })}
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
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Send Message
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
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Add Task
            </button>
          </form>

          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
                <tr>
                  <th className="px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Title</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Priority</th>
                  <th className="px-3 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td className="px-3 py-2 font-mono">{task.id}</td>
                    <td className="px-3 py-2">{task.title}</td>
                    <td className="px-3 py-2">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          void onPatchTaskStatus(
                            task.id,
                            e.target.value as AdminTask['status']
                          )
                        }
                        className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                      >
                        <option value="pending">pending</option>
                        <option value="in_progress">in_progress</option>
                        <option value="done">done</option>
                      </select>
                    </td>
                    <td className="px-3 py-2 font-mono">{task.priority || 'normal'}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => void onDeleteTask(task.id)}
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
    </div>
  );
}
