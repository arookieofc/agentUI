import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  CornerDownLeft,
  ArrowUp,
  ArrowDown,
  X,
  Plus,
  FileText,
  Settings,
  Share2,
  Terminal,
  Sparkles,
  CheckCircle2,
  GitBranch,
  Shield,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface CommandItem {
  id: string;
  label: string;
  subtitle?: string;
  group: 'tools' | 'commands';
  shortcut?: string;
  hotkeyDigit?: string;
  badge?: string;
  icon: React.ReactNode;
  keywords?: string[];
}

export interface CommandMenuProps {
  items: CommandItem[];
  placeholder?: string;
  onSelect?: (item: CommandItem) => void;
  className?: string;
}

const ToolBadgeLogo: React.FC<{ kind: 'linear' | 'github' | 'slack' | 'vercel' | 'agent' }> = ({
  kind,
}) => {
  if (kind === 'agent') {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent-soft)] border border-[var(--border)]">
        <AgentPixelMark variant="spark" size={13} color="#1d93d2" />
      </span>
    );
  }
  if (kind === 'linear') {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none">
          <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3.5 9.5L6.5 12.5M4.5 6.5L9.5 11.5M6.5 4.5L11.5 9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (kind === 'github') {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--muted-bg)] border border-[var(--border)] text-[var(--text)]">
        <GitBranch className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (kind === 'slack') {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <rect x="6.5" y="2" width="2" height="5" rx="1" />
          <rect x="7.5" y="9" width="2" height="5" rx="1" />
          <rect x="2" y="7.5" width="5" height="2" rx="1" />
          <rect x="9" y="6.5" width="5" height="2" rx="1" />
        </svg>
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
        <path d="M8 2.5L14 13H2L8 2.5Z" />
      </svg>
    </span>
  );
};

export const CommandMenu: React.FC<CommandMenuProps> = ({
  items,
  placeholder = 'Search tools, actions, or jump to...',
  onSelect,
  className,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const haystack = [
        item.label,
        item.subtitle ?? '',
        item.badge ?? '',
        ...(item.keywords ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, query]);

  const toolItems = useMemo(() => filtered.filter((i) => i.group === 'tools'), [filtered]);
  const commandItems = useMemo(() => filtered.filter((i) => i.group === 'commands'), [filtered]);
  const ordered = useMemo(() => [...toolItems, ...commandItems], [toolItems, commandItems]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-cmd-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const execute = (item: CommandItem) => {
    onSelect?.(item);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && /^[1-5]$/.test(e.key)) {
      const target = items.find((item) => item.hotkeyDigit === e.key);
      if (target) {
        e.preventDefault();
        execute(target);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (ordered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % ordered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (ordered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + ordered.length) % ordered.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = ordered[activeIndex];
      if (chosen) execute(chosen);
    } else if (e.key === 'Escape' && query) {
      e.preventDefault();
      setQuery('');
    }
  };

  let runningIndex = -1;

  return (
    <div
      onKeyDown={handleKeyDown}
      className={cn(
        'w-full rounded-[var(--radius-panel)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)] overflow-hidden',
        className
      )}
    >
      {/* Search field */}
      <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[var(--border)]">
        <Search className="w-4 h-4 text-[var(--text-subtle)] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label="Command search"
          className="w-full bg-transparent text-[13.5px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-md border border-[var(--border)] bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] shrink-0">
            ⌘K
          </kbd>
        )}
      </div>

      {/* Results list */}
      <div
        ref={listRef}
        role="listbox"
        aria-label="Commands"
        className="max-h-[320px] overflow-y-auto p-1.5 aui-scroll"
      >
        {ordered.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[13px] font-medium text-[var(--text)]">No matching commands</p>
            <p className="text-[12px] text-[var(--text-muted)] mt-1">
              Try searching for &ldquo;Linear&rdquo;, &ldquo;trace&rdquo;, or &ldquo;theme&rdquo;.
            </p>
          </div>
        ) : (
          <>
            {toolItems.length > 0 && (
              <div className="mb-1.5">
                <div className="flex items-center justify-between px-2.5 py-1.5">
                  <span className="text-[10.5px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
                    Tool Actions
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                    ⌘1–⌘{toolItems.length}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {toolItems.map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        data-cmd-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => execute(item)}
                        className={cn(
                          'w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer',
                          isActive
                            ? 'bg-[var(--hover-bg)] text-[var(--text)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.icon}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-medium text-[var(--text)] truncate">
                                {item.label}
                              </span>
                              {item.badge && (
                                <span className="inline-flex items-center rounded-full bg-[var(--muted-bg)] border border-[var(--border)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)] shrink-0">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            {item.subtitle && (
                              <p className="text-[11.5px] text-[var(--text-muted)] truncate">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </div>
                        {item.shortcut && (
                          <kbd className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--panel)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] shrink-0 tabular-nums">
                            {item.shortcut}
                          </kbd>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {commandItems.length > 0 && (
              <div>
                <div className="px-2.5 py-1.5">
                  <span className="text-[10.5px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
                    Everyday Commands
                  </span>
                </div>
                <div className="space-y-0.5">
                  {commandItems.map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        data-cmd-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => execute(item)}
                        className={cn(
                          'w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer',
                          isActive
                            ? 'bg-[var(--hover-bg)] text-[var(--text)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] shrink-0">
                            {item.icon}
                          </span>
                          <span className="text-[13px] font-medium text-[var(--text)] truncate">
                            {item.label}
                          </span>
                        </div>
                        {item.shortcut && (
                          <kbd className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--panel)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] shrink-0">
                            {item.shortcut}
                          </kbd>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer keyboard hints */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-t border-[var(--border)] bg-[var(--panel)] text-[11px] text-[var(--text-subtle)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <ArrowUp className="w-3 h-3" />
            <ArrowDown className="w-3 h-3" />
            <span>Navigate</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" />
            <span>Run</span>
          </span>
        </div>
        <span className="font-mono tabular-nums">
          {ordered.length} {ordered.length === 1 ? 'result' : 'results'}
        </span>
      </div>
    </div>
  );
};

const DEMO_COMMANDS: CommandItem[] = [
  {
    id: 'run-agent',
    label: 'Run Autonomous Audit',
    subtitle: 'Inspect open PRs and verify policy checks',
    group: 'tools',
    shortcut: '⌘1',
    hotkeyDigit: '1',
    badge: 'Agent',
    icon: <ToolBadgeLogo kind="agent" />,
    keywords: ['audit', 'ai', 'verify', 'spark'],
  },
  {
    id: 'linear-issue',
    label: 'Create Linear Issue',
    subtitle: 'File bug or spec into Engineering backlog',
    group: 'tools',
    shortcut: '⌘2',
    hotkeyDigit: '2',
    badge: 'Linear',
    icon: <ToolBadgeLogo kind="linear" />,
    keywords: ['ticket', 'task', 'tracker'],
  },
  {
    id: 'github-pr',
    label: 'Summarize Pull Request',
    subtitle: 'Generate diff risk review on main branch',
    group: 'tools',
    shortcut: '⌘3',
    hotkeyDigit: '3',
    badge: 'GitHub',
    icon: <ToolBadgeLogo kind="github" />,
    keywords: ['git', 'diff', 'code', 'merge'],
  },
  {
    id: 'slack-digest',
    label: 'Post Slack Digest',
    subtitle: 'Send daily agent run summary to #ops-alerts',
    group: 'tools',
    shortcut: '⌘4',
    hotkeyDigit: '4',
    badge: 'Slack',
    icon: <ToolBadgeLogo kind="slack" />,
    keywords: ['notify', 'message', 'channel'],
  },
  {
    id: 'vercel-deploy',
    label: 'Promote Preview Deploy',
    subtitle: 'Roll out latest passing build to production',
    group: 'tools',
    shortcut: '⌘5',
    hotkeyDigit: '5',
    badge: 'Deploy',
    icon: <ToolBadgeLogo kind="vercel" />,
    keywords: ['release', 'ship', 'build'],
  },
  {
    id: 'new-session',
    label: 'New Agent Session',
    group: 'commands',
    shortcut: 'N',
    icon: <Plus className="w-4 h-4" />,
    keywords: ['create', 'chat', 'thread'],
  },
  {
    id: 'export-trace',
    label: 'Export Execution Trace (JSON)',
    group: 'commands',
    shortcut: '⇧⌘E',
    icon: <FileText className="w-4 h-4" />,
    keywords: ['download', 'logs', 'audit'],
  },
  {
    id: 'open-sandbox',
    label: 'Attach Terminal Sandbox',
    group: 'commands',
    shortcut: '⌘J',
    icon: <Terminal className="w-4 h-4" />,
    keywords: ['shell', 'console', 'cli'],
  },
  {
    id: 'guardrails',
    label: 'Configure Guardrail Policies',
    group: 'commands',
    shortcut: 'G P',
    icon: <Shield className="w-4 h-4" />,
    keywords: ['safety', 'permissions', 'rules'],
  },
  {
    id: 'share-link',
    label: 'Copy Read-Only Share Link',
    group: 'commands',
    shortcut: '⇧⌘C',
    icon: <Share2 className="w-4 h-4" />,
    keywords: ['url', 'invite'],
  },
  {
    id: 'workspace-settings',
    label: 'Workspace Settings',
    group: 'commands',
    shortcut: '⌘,',
    icon: <Settings className="w-4 h-4" />,
    keywords: ['preferences', 'theme', 'billing'],
  },
];

export default function CommandMenuDemo() {
  const [toast, setToast] = useState<{ label: string; shortcut?: string; count: number } | null>(
    null
  );
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSelect = (item: CommandItem) => {
    setToast((prev) => ({
      label: item.label,
      shortcut: item.shortcut,
      count: (prev?.count ?? 0) + 1,
    }));
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  return (
    <div className="w-full max-w-[560px] mx-auto space-y-3">
      <CommandMenu items={DEMO_COMMANDS} onSelect={handleSelect} />

      <div className="min-h-[42px] flex items-center justify-center">
        {toast ? (
          <div
            role="status"
            aria-live="polite"
            className="w-full flex items-center justify-between gap-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] px-3.5 py-2 shadow-[var(--shadow-card)] animate-aui-fade-up"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-[12.5px] text-[var(--text)] truncate">
                Executed <span className="font-medium">{toast.label}</span>
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {toast.shortcut && (
                <kbd className="rounded border border-[var(--border)] bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {toast.shortcut}
                </kbd>
              )}
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss toast"
                className="text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[11.5px] text-[var(--text-subtle)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Type to filter, use arrows + Enter, or press ⌘1–⌘5</span>
          </p>
        )}
      </div>
    </div>
  );
}
