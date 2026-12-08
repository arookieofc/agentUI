import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Send,
  FileCode,
  CheckCircle2,
  Sparkles,
  Loader2,
  AtSign,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface ChangeDetail {
  file: string;
  added: number;
  removed: number;
  diffLines: Array<{ type: 'add' | 'del' | 'ctx'; text: string }>;
  durationMs: number;
}

export interface ThreadComment {
  id: string;
  author: string;
  initials: string;
  role: 'human' | 'agent';
  timestamp: string;
  body: string;
  changeDetail?: ChangeDetail;
}

export interface CommentThreadProps {
  anchorFile?: string;
  anchorLine?: string;
  initialComments?: ThreadComment[];
  className?: string;
}

const DEFAULT_COMMENTS: ThreadComment[] = [
  {
    id: 'c-1',
    author: 'Maya Lin',
    initials: 'ML',
    role: 'human',
    timestamp: '12m ago',
    body: '@agent Can we tighten the card padding on mobile and switch the plan price to tabular-nums so toggling Monthly/Annual stops jittering?',
  },
  {
    id: 'c-2',
    author: 'affectUI Agent',
    initials: 'AI',
    role: 'agent',
    timestamp: '11m ago',
    body: 'Done — tightened mobile padding to 16px (`p-4 sm:p-6`) and applied `tabular-nums` to both billing cadence totals.',
    changeDetail: {
      file: 'src/components/pricing-card.tsx',
      added: 4,
      removed: 2,
      durationMs: 1420,
      diffLines: [
        { type: 'del', text: '- <div className="rounded-2xl p-6">' },
        { type: 'add', text: '+ <div className="rounded-2xl p-4 sm:p-6">' },
        { type: 'del', text: '-   <span className="text-3xl font-semibold">${price}</span>' },
        { type: 'add', text: '+   <span className="text-3xl font-semibold tabular-nums">${price}</span>' },
      ],
    },
  },
];

function buildSimulatedReply(userText: string): ThreadComment {
  const lower = userText.toLowerCase();
  if (lower.includes('dark') || lower.includes('contrast') || lower.includes('border')) {
    return {
      id: `c-ai-${Date.now()}`,
      author: 'affectUI Agent',
      initials: 'AI',
      role: 'agent',
      timestamp: 'Just now',
      body: 'Updated dark-mode border contrast using `var(--panel-stroke)` and verified WCAG AA contrast across card captions.',
      changeDetail: {
        file: 'src/components/pricing-card.tsx',
        added: 3,
        removed: 1,
        durationMs: 980,
        diffLines: [
          { type: 'del', text: '- border-neutral-200 dark:border-neutral-800' },
          { type: 'add', text: '+ border-[var(--border)] bg-[var(--card)]' },
          { type: 'add', text: '+ text-[var(--text-muted)]' },
        ],
      },
    };
  }

  return {
    id: `c-ai-${Date.now()}`,
    author: 'affectUI Agent',
    initials: 'AI',
    role: 'agent',
    timestamp: 'Just now',
    body: 'Applied your follow-up request and verified the responsive layout across 375px and 1280px viewports.',
    changeDetail: {
      file: 'src/components/pricing-card.tsx',
      added: 5,
      removed: 2,
      durationMs: 1180,
      diffLines: [
        { type: 'ctx', text: '  // Applied @agent thread revision' },
        { type: 'del', text: '- gap-6 transition-none' },
        { type: 'add', text: '+ gap-4 sm:gap-6 transition-all duration-150' },
      ],
    },
  };
}

function renderWithMentions(body: string): React.ReactNode {
  const parts = body.split(/(@agent)/gi);
  return parts.map((part, idx) =>
    part.toLowerCase() === '@agent' ? (
      <span
        key={idx}
        className="inline-flex items-center rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[12px] font-medium text-[var(--accent)]"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const CommentThread: React.FC<CommentThreadProps> = ({
  anchorFile = 'pricing-card.tsx',
  anchorLine = 'L42–L58',
  initialComments = DEFAULT_COMMENTS,
  className,
}) => {
  const [comments, setComments] = useState<ThreadComment[]>(initialComments);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({
    'c-2': true,
  });
  const [draft, setDraft] = useState('');
  const [agentThinking, setAgentThinking] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const toggleDetail = (id: string) => {
    setExpandedDetails((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || agentThinking) return;

    const newComment: ThreadComment = {
      id: `c-u-${Date.now()}`,
      author: 'You',
      initials: 'YO',
      role: 'human',
      timestamp: 'Just now',
      body: trimmed,
    };

    setComments((prev) => [...prev, newComment]);
    setDraft('');

    if (trimmed.toLowerCase().includes('@agent')) {
      setAgentThinking(true);
      timerRef.current = window.setTimeout(() => {
        const aiReply = buildSimulatedReply(trimmed);
        setComments((prev) => [...prev, aiReply]);
        setExpandedDetails((prev) => ({ ...prev, [aiReply.id]: true }));
        setAgentThinking(false);
      }, 900);
    }
  };

  const insertMention = () => {
    setDraft((prev) =>
      prev.toLowerCase().includes('@agent')
        ? prev
        : prev
          ? `@agent ${prev}`
          : '@agent Check dark-mode border contrast too'
    );
  };

  const showMentionHint = draft.endsWith('@') || draft === '';

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Anchor header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
          <span className="truncate font-mono text-[12px] font-medium text-[var(--text)]">
            {anchorFile}
          </span>
          <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
            {anchorLine}
          </span>
        </div>
        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
          {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
        </span>
      </div>

      {/* Thread items */}
      <div className="p-4 space-y-3">
        {comments.map((comment, index) => {
          const isLast = index === comments.length - 1 && !agentThinking;
          const isOpen = !!expandedDetails[comment.id];

          return (
            <div key={comment.id} className="relative flex gap-3 animate-aui-fade-up">
              {/* Vertical thread connector */}
              {!isLast && (
                <div
                  className="absolute left-[13px] top-8 bottom-[-14px] w-px bg-[var(--border)]"
                  aria-hidden="true"
                />
              )}

              {/* Avatar */}
              <div className="shrink-0 pt-0.5">
                {comment.role === 'agent' ? (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)]">
                    <AgentPixelMark variant="code" size={14} />
                  </div>
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--muted-bg)] text-[11px] font-semibold text-[var(--text)]">
                    {comment.initials}
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12.5px] font-semibold text-[var(--text)]">
                    {comment.author}
                  </span>
                  {comment.role === 'agent' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                      <Sparkles className="h-2.5 w-2.5" />
                      AI
                    </span>
                  )}
                  <span className="text-[11px] text-[var(--text-subtle)]">
                    {comment.timestamp}
                  </span>
                </div>

                <p className="text-[13px] leading-relaxed text-[var(--text)]">
                  {renderWithMentions(comment.body)}
                </p>

                {/* Collapsible AI change details */}
                {comment.changeDetail && (
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--preview)] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleDetail(comment.id)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-[var(--hover-bg)]"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span className="truncate font-mono text-[11.5px] text-[var(--text)]">
                          {comment.changeDetail.file}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] tabular-nums">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          +{comment.changeDetail.added}
                        </span>
                        <span className="text-rose-600 dark:text-rose-400">
                          −{comment.changeDetail.removed}
                        </span>
                        <span className="hidden sm:inline text-[var(--text-subtle)]">
                          {formatDuration(comment.changeDetail.durationMs)}
                        </span>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-[var(--panel-stroke)] bg-[var(--card)] px-3 py-2 font-mono text-[11.5px] leading-5 overflow-x-auto">
                        {comment.changeDetail.diffLines.map((line, i) => (
                          <div
                            key={i}
                            className={cn(
                              'rounded px-1.5 whitespace-pre',
                              line.type === 'add' &&
                                'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                              line.type === 'del' &&
                                'bg-rose-500/10 text-rose-700 dark:text-rose-300',
                              line.type === 'ctx' && 'text-[var(--text-muted)]'
                            )}
                          >
                            {line.text}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Thinking placeholder while agent simulates response */}
        {agentThinking && (
          <div className="flex items-center gap-3 animate-aui-fade-up">
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)]">
              <AgentPixelMark variant="code" size={14} active />
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--preview)] px-3 py-1 text-[12px] text-[var(--text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              <span>affectUI Agent is applying changes…</span>
            </div>
          </div>
        )}
      </div>

      {/* Reply Input with @agent mention */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--panel-stroke)] bg-[var(--panel)] px-3.5 py-2.5"
      >
        <div className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--focus-ring)]">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Reply or mention @agent to apply an edit…"
            className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
          {showMentionHint && (
            <button
              type="button"
              onClick={insertMention}
              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--accent)] transition-opacity hover:opacity-85"
            >
              <AtSign className="h-3 w-3" />
              <span>agent</span>
            </button>
          )}
          <button
            type="submit"
            disabled={!draft.trim() || agentThinking}
            aria-label="Send reply"
            className="aui-btn-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-lg disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default function CommentThreadDemo() {
  return (
    <div className="w-full max-w-[600px] mx-auto">
      <CommentThread />
    </div>
  );
}
