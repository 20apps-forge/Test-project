import { FormEvent, useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle, Clock, Plus } from 'lucide-react';
import { WorkspaceTask, WorkspaceTaskStatus } from '../core/config';
import { ChatItem } from '../data/mockChats';
import { Card, PillTab } from '../components/ui';

export interface WorkspacePageProps {
  tasks: WorkspaceTask[];
  chats: ChatItem[];
  onAddTask: (title: string, linkedChatId?: number) => void;
  onCycleTaskStatus: (taskId: number) => void;
  onOpenChat: (chatId: number) => void;
  onBackToChats: () => void;
}

const STATUS_LABEL: Record<WorkspaceTaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  done: 'Done',
};

export function WorkspacePage({
  tasks,
  chats,
  onAddTask,
  onCycleTaskStatus,
  onOpenChat,
  onBackToChats,
}: WorkspacePageProps) {
  const [newTitle, setNewTitle] = useState('');
  const [linkedChatId, setLinkedChatId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkspaceTaskStatus>('all');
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
              Manage conversation follow-ups and workspace actions directly without modals.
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
              <Card key={task.id} variant="surface" className="flex items-center justify-between gap-4">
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
