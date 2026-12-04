import { FormEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  LifeBuoy,
  Monitor,
  Send,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { ChatItem } from '../../../data/mockChats';
import {
  resolveTargetPage,
  TRG_PAGE_LIST,
  TrgPageId,
} from '../../../trgCore/trgRouting';
import { TRG_PAGE_IDS } from '../../../App.Config';
import { SupportTrgPopup } from '../../../components/trgpages/SupportPage/trgPopup';
import { Card, PillTab } from '../../../components/trgpages/SupportPage/ui';
import {
  SUPPORT_PAGE_CONFIG,
  type SupportPageConfig,
} from '../../../components/trgpages/SupportPage/page.config';
import { getLastTaskSubmitError } from '../../../core/workspaceStore';

export const SUPPORT_TRG_PAGE_ID = TRG_PAGE_IDS.support;

export interface SupportPageProps {
  activeTrgPageId: TrgPageId;
  activeChat: ChatItem | null;
  entryProviderLabel: string;
  onSelectTrgPage: (id: TrgPageId) => void;
  onSubmitTicket: (
    title: string,
    linkedChatId?: number,
    details?: string
  ) => Promise<boolean> | boolean | void;
  onBackToEntry: () => void;
  onOpenWorkspace: () => void;
  pageConfig?: SupportPageConfig;
}

const PAGE_ICON: Record<string, typeof LifeBuoy> = {
  'support-help': LifeBuoy,
  'support-privacy': ShieldCheck,
  'support-account': Wrench,
  'windows-light': Monitor,
};

export function SupportPage({
  activeTrgPageId,
  activeChat,
  entryProviderLabel,
  onSelectTrgPage,
  onSubmitTicket,
  onBackToEntry,
  onOpenWorkspace,
  pageConfig = SUPPORT_PAGE_CONFIG,
}: SupportPageProps) {
  const targetRouteMeta = resolveTargetPage(activeTrgPageId);
  const Icon = PAGE_ICON[targetRouteMeta.id] ?? LifeBuoy;

  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);
  const [isConfirmPopupOpen, setIsConfirmPopupOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const ticketPrefix = `[Support: ${targetRouteMeta.category}] `;
  const maxSubjectLength = Math.max(1, 200 - ticketPrefix.length);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    const trimmed = subject.trim();
    if (!trimmed) {
      setErrorMsg(pageConfig.form.emptySubjectError);
      return;
    }
    if (trimmed.length > maxSubjectLength) {
      setErrorMsg(
        `Support request subject must be ${maxSubjectLength} characters or fewer.`
      );
      return;
    }
    const trimmedDetails = details.trim();
    if (trimmedDetails.length > 2000) {
      setErrorMsg('Support request details must be 2000 characters or fewer.');
      return;
    }
    setErrorMsg('');
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const ticketTitle = `${ticketPrefix}${trimmed}`;
      const result = await onSubmitTicket(
        ticketTitle,
        activeChat?.id,
        trimmedDetails || undefined
      );
      if (result === false) {
        setSubmittedTitle(null);
        setErrorMsg(
          getLastTaskSubmitError() ||
            'Unable to submit support ticket. Please try again.'
        );
        return;
      }
      setSubmittedTitle(ticketTitle);
      setIsConfirmPopupOpen(true);
      setSubject('');
      setDetails('');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-fb-bg p-4 md:p-6">
      <div className="max-w-4xl mx-auto flex flex-col gap-5">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500">
              {pageConfig.header.sectionPrefix} · {entryProviderLabel} ·{' '}
              {targetRouteMeta.category}
            </p>
            <h1 className="text-2xl font-bold text-gray-900 mt-0.5">
              {targetRouteMeta.title}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              {targetRouteMeta.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="px-4 py-2 rounded-full bg-white border border-gray-200 hover:bg-gray-100 text-sm font-semibold text-gray-700 cursor-pointer whitespace-nowrap transition-colors"
            >
              {pageConfig.header.workspaceTasksLabel}
            </button>
            <button
              type="button"
              onClick={onBackToEntry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white cursor-pointer whitespace-nowrap transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {pageConfig.header.backToEntryLabel}
            </button>
          </div>
        </div>

        {/* Target Support Variant Switcher (Controlled by trgCore) */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Support target pages"
        >
          {TRG_PAGE_LIST.map((variant) => (
            <PillTab
              key={variant.id}
              active={variant.id === targetRouteMeta.id}
              onClick={() => {
                onSelectTrgPage(variant.id);
                setSubmittedTitle(null);
              }}
            >
              {variant.category}
            </PillTab>
          ))}
        </div>

        {/* Primary Support Overview Card */}
        <Card variant="surface" className="flex flex-col gap-4">
          <div className="flex items-start gap-3 pb-3 border-b border-gray-100">
            <div className="w-10 h-10 rounded-full bg-fb-active text-blue-600 flex items-center justify-center flex-shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-gray-900">
                {pageConfig.overview.topicsHeading}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {targetRouteMeta.responseEta}
                {activeChat ? ` · Active conversation: ${activeChat.name}` : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {targetRouteMeta.topics.map((topic) => (
              <div
                key={topic.id}
                className="p-3 rounded-lg bg-fb-bg flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <span>{topic.heading}</span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {topic.summary}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Submit Support Ticket Form (Persists via Express Workspace API) */}
        <Card variant="surface" className="flex flex-col gap-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              {pageConfig.form.heading}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {pageConfig.form.description}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <input
              type="text"
              value={subject}
              maxLength={maxSubjectLength}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder={pageConfig.form.subjectPlaceholder}
              aria-label="Support request subject"
              className="w-full bg-fb-bg rounded-xl px-4 py-2.5 text-sm focus:outline-none placeholder-gray-500"
            />
            <textarea
              rows={3}
              value={details}
              maxLength={2000}
              onChange={(e) => {
                setDetails(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder={pageConfig.form.detailsPlaceholder}
              aria-label="Support request details"
              className="w-full bg-fb-bg rounded-xl px-4 py-2.5 text-sm focus:outline-none placeholder-gray-500 resize-none"
            />
            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {errorMsg}
              </p>
            )}
            {submittedTitle && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 bg-green-50 border border-green-200 text-green-800 px-3 py-2 rounded-lg text-xs font-medium"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  Ticket logged: {submittedTitle}
                </span>
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="text-green-700 font-semibold underline cursor-pointer flex-shrink-0"
                >
                  {pageConfig.form.viewInWorkspaceLabel}
                </button>
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
                {pageConfig.form.submitLabel}
              </button>
            </div>
          </form>
        </Card>
      </div>
      <SupportTrgPopup
        isOpen={isConfirmPopupOpen}
        popupId="ticket-confirm"
        trgPopupsConfig={pageConfig.trgPopups}
        onConfirm={() => {
          setIsConfirmPopupOpen(false);
          onOpenWorkspace();
        }}
        onClose={() => setIsConfirmPopupOpen(false)}
      />
    </main>
  );
}

export default SupportPage;
