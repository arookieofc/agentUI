import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  MessageSquare,
  Play,
  RotateCcw,
  Send,
  Terminal,
  Undo2,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SlashCommand {
  command: string;
  label: string;
  status: 'idle' | 'running' | 'applied';
  diffSummary: string;
}

export interface PanelComment {
  id: string;
  author: string;
  initials: string;
  timestamp: string;
  location: string;
  body: string;
  resolved: boolean;
  slashCommand?: SlashCommand;
}

export interface CommentsPanelProps {
  initialComments?: PanelComment[];
  className?: string;
}

const DEFAULT_PANEL_COMMENTS: PanelComment[] = [
  {
    id: 'p-1',
    author: 'Elena Park',
    initials: 'EP',
    timestamp: '18m ago',
    location: 'Hero.tsx · L28',
    body: 'Headline feels slightly tall on 1280px screens. Let’s tighten vertical rhythm and test.',
    resolved: false,
    slashCommand: {
      command: '/edit tighten hero spacing',
      label: 'Tighten hero padding & leading',
      status: 'idle',
      diffSummary: '+3 −3 lines · Hero.tsx',
    },
  },
  {
    id: 'p-2',
    author: 'Devon Brooks',
    initials: 'DB',
    timestamp: '42m ago',
    location: 'BillingModal.tsx · L91',
    body: 'Button border blends into the card in dark theme — swap to semantic stroke token.',
    resolved: false,
    slashCommand: {
      command: '/edit use --panel-stroke token',
      label: 'Replace hardcoded border color',
      status: 'idle',
      diffSummary: '+2 −2 lines · BillingModal.tsx',
    },
  },
  {
    id: 'p-3',
    author: 'Sora Chen',
    initials: 'SC',
    timestamp: '2h ago',
    location: 'useUsageStats.ts · L14',
    body: 'Added memoization around token aggregation so charts don’t re-animate on hover.',
    resolved: true,
    slashCommand: {
      command: '/edit memoize usage totals',
      label: 'Wrap reducer in useMemo',
      status: 'applied',
      diffSummary: '+6 −2 lines · useUsageStats.ts',
    },
  },
];

type FilterTab = 'all' | 'open' | 'resolved';

export const CommentsPanel: React.FC<CommentsPanelProps> = ({
  initialComments = DEFAULT_PANEL_COMMENTS,
  className,
}) => {
  const [comments, setComments] = useState<PanelComment[]>(initialComments);
  const [tab, setTab] = useState<FilterTab>('all');
  const [composerText, setComposerText] = useState('');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const openCount = comments.filter((c) => !c.resolved).length;
  const resolvedCount = comments.filter((c) => c.resolved).length;

  const visibleComments = comments.filter((c) => {
    if (tab === 'open') return !c.resolved;
    if (tab === 'resolved') return c.resolved;
    return true;
  });

  const runSlashCommand = (commentId: string) => {
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId && c.slashCommand
          ? { ...c, slashCommand: { ...c.slashCommand, status: 'running' } }
          : c
      )
    );

    const t = window.setTimeout(() => {
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId && c.slashCommand
            ? { ...c, slashCommand: { ...c.slashCommand, status: 'applied' } }
            : c
        )
      );
    }, 850);
    timersRef.current.push(t);
  };

  const undoSlashCommand = (commentId: string) => {
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId && c.slashCommand
          ? { ...c, slashCommand: { ...c.slashCommand, status: 'idle' } }
          : c
      )
    );
  };

  const toggleResolve = (commentId: string) => {
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, resolved: !c.resolved } : c))
    );
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed) return;

    const editMatch = trimmed.match(/(\/edit\s+.+)$/i);
    const bodyText = editMatch
      ? trimmed.replace(editMatch[1], '').trim() || 'Requested inline edit via slash command.'
      : trimmed;

    const newItem: PanelComment = {
      id: `p-${Date.now()}`,
      author: 'You',
      initials: 'YO',
      timestamp: 'Just now',
      location: 'Current view',
      body: bodyText,
      resolved: false,
      slashCommand: editMatch
        ? {
            command: editMatch[1].trim(),
            label: 'Executable inline edit',
            status: 'idle',
            diffSummary: '+4 −1 lines · updated',
          }
        : undefined,
    };

    setComments((prev) => [newItem, ...prev]);
    setComposerText('');
    if (tab === 'resolved') setTab('open');
  };

  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: comments.length },
    { id: 'open', label: 'Open', count: openCount },
    { id: 'resolved', label: 'Resolved', count: resolvedCount },
  ];

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden flex flex-col',
        className
      )}
    >
      {/* Header & Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[var(--text-muted)]" />
          <h3 className="text-[13px] font-semibold text-[var(--text)]">Comments</h3>
        </div>

        <div
          role="tablist"
          aria-label="Filter comments"
          className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5"
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-all',
                  active
                    ? 'bg-[var(--muted-bg)] text-[var(--text)] shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <span>{item.label}</span>
                <span className="rounded-full bg-[var(--panel)] px-1.5 text-[10px] tabular-nums text-[var(--text-muted)]">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feed */}
      <div className="divide-y divide-[var(--panel-stroke)] max-h-[380px] overflow-y-auto aui-scroll">
        {visibleComments.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            <p className="text-[12.5px] font-medium text-[var(--text)]">
              No {tab} comments
            </p>
            <p className="text-[11.5px] text-[var(--text-muted)]">
              Add a note or run an inline /edit command below.
            </p>
          </div>
        ) : (
          visibleComments.map((item) => (
            <div
              key={item.id}
              className={cn(
                'p-4 transition-colors',
                item.resolved && 'bg-[var(--preview)]/60'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--muted-bg)] text-[10.5px] font-semibold text-[var(--text)]">
                    {item.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12.5px] font-semibold text-[var(--text)]">
                        {item.author}
                      </span>
                      <span className="text-[11px] text-[var(--text-subtle)]">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="truncate font-mono text-[10.5px] text-[var(--text-muted)]">
                      {item.location}
                    </p>
                  </div>
                </div>

                {/* Resolve / Reopen Toggle */}
                <button
                  type="button"
                  onClick={() => toggleResolve(item.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all',
                    item.resolved
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                  )}
                >
                  {item.resolved ? (
                    <>
                      <RotateCcw className="h-3 w-3" />
                      <span>Reopen</span>
                    </>
                  ) : (
                    <>
                      <Circle className="h-3 w-3" />
                      <span>Resolve</span>
                    </>
                  )}
                </button>
              </div>

              <p
                className={cn(
                  'mt-2 text-[13px] leading-relaxed',
                  item.resolved ? 'text-[var(--text-muted)]' : 'text-[var(--text)]'
                )}
              >
                {item.body}
              </p>

              {/* Runnable /edit Slash-Command Chip */}
              {item.slashCommand && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--preview)] px-2.5 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11.5px] font-medium text-[var(--accent)]">
                      <Terminal className="h-3 w-3 shrink-0" />
                      <span className="truncate">{item.slashCommand.command}</span>
                    </span>
                    {item.slashCommand.status === 'applied' && (
                      <span className="hidden sm:inline font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                        {item.slashCommand.diffSummary}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.slashCommand.status === 'idle' && (
                      <button
                        type="button"
                        onClick={() => runSlashCommand(item.id)}
                        className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>Run</span>
                      </button>
                    )}

                    {item.slashCommand.status === 'running' && (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)]">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Applying…</span>
                      </span>
                    )}

                    {item.slashCommand.status === 'applied' && (
                      <>
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          <Check className="h-3 w-3" />
                          <span>Applied</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => undoSlashCommand(item.id)}
                          title="Undo edit"
                          className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                        >
                          <Undo2 className="h-3 w-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Bottom Composer */}
      <form
        onSubmit={handleAddComment}
        className="border-t border-[var(--panel-stroke)] bg-[var(--panel)] p-3"
      >
        <div className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--focus-ring)]">
          <button
            type="button"
            onClick={() =>
              setComposerText((prev) =>
                prev.includes('/edit')
                  ? prev
                  : prev
                    ? `${prev} /edit `
                    : '/edit add keyboard shortcut hint'
              )
            }
            className="shrink-0 rounded-md bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
          >
            /edit
          </button>
          <input
            type="text"
            value={composerText}
            onChange={(e) => setComposerText(e.target.value)}
            placeholder="Add a comment or type /edit <change>…"
            className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!composerText.trim()}
            aria-label="Post comment"
            className="aui-btn-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-lg disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default function CommentsPanelDemo() {
  return (
    <div className="w-full max-w-[620px] mx-auto">
      <CommentsPanel />
    </div>
  );
}
