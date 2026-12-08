import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Check,
  Play,
  Copy,
  Download,
  Sliders,
  Trash2,
  Share2,
  Terminal,
  Shield,
  Sparkles,
  FileCode,
  FileText,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type DropdownMenuEntry =
  | {
      type: 'separator';
      id: string;
    }
  | {
      type: 'item';
      id: string;
      label: string;
      icon?: React.ReactNode;
      shortcut?: string;
      checked?: boolean;
      destructive?: boolean;
      disabled?: boolean;
      onSelect?: () => void;
      children?: DropdownMenuEntry[];
    };

export interface DropdownMenuProps {
  trigger: React.ReactNode;
  items: DropdownMenuEntry[];
  align?: 'start' | 'end';
  defaultOpen?: boolean;
  className?: string;
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger,
  items,
  align = 'start',
  defaultOpen = false,
  className,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openSubmenuId, setOpenSubmenuId] = useState<string | null>(null);
  const [typeAhead, setTypeAhead] = useState('');
  const [highlightStyle, setHighlightStyle] = useState<{
    top: number;
    height: number;
    visible: boolean;
    destructive: boolean;
  }>({ top: 0, height: 0, visible: false, destructive: false });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const typeAheadTimerRef = useRef<number | null>(null);

  const actionableItems = useMemo(
    () =>
      items.filter(
        (entry): entry is Extract<DropdownMenuEntry, { type: 'item' }> =>
          entry.type === 'item' && !entry.disabled
      ),
    [items]
  );

  // Update gliding highlight position whenever activeId changes
  useEffect(() => {
    if (!open || !activeId) {
      setHighlightStyle((prev) => ({ ...prev, visible: false }));
      return;
    }
    const el = itemRefs.current.get(activeId);
    const listEl = listRef.current;
    if (!el || !listEl) return;
    const item = actionableItems.find((i) => i.id === activeId);
    const top = el.offsetTop;
    const height = el.offsetHeight;
    setHighlightStyle({
      top,
      height,
      visible: true,
      destructive: Boolean(item?.destructive),
    });
  }, [activeId, open, actionableItems]);

  // Dismiss on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setOpenSubmenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        setOpenSubmenuId(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Cleanup type-ahead timer
  useEffect(() => {
    return () => {
      if (typeAheadTimerRef.current !== null) {
        window.clearTimeout(typeAheadTimerRef.current);
      }
    };
  }, []);

  // Keyboard navigation + type-ahead inside menu
  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (actionableItems.length === 0) return;

    const currentIdx = actionableItems.findIndex((i) => i.id === activeId);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = actionableItems[(currentIdx + 1) % actionableItems.length];
      setActiveId(next.id);
      setOpenSubmenuId(null);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev =
        actionableItems[(currentIdx - 1 + actionableItems.length) % actionableItems.length];
      setActiveId(prev.id);
      setOpenSubmenuId(null);
      return;
    }
    if (e.key === 'ArrowRight') {
      const current = actionableItems[currentIdx];
      if (current?.children && current.children.length > 0) {
        e.preventDefault();
        setOpenSubmenuId(current.id);
      }
      return;
    }
    if (e.key === 'ArrowLeft') {
      if (openSubmenuId) {
        e.preventDefault();
        setOpenSubmenuId(null);
      }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      const current = actionableItems[currentIdx];
      if (current) {
        e.preventDefault();
        if (current.children && current.children.length > 0) {
          setOpenSubmenuId((prev) => (prev === current.id ? null : current.id));
        } else {
          current.onSelect?.();
          if (current.checked === undefined) {
            setOpen(false);
            triggerRef.current?.focus();
          }
        }
      }
      return;
    }

    // Type-ahead letter matching
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const nextQuery = (typeAhead + e.key).toLowerCase();
      setTypeAhead(nextQuery);
      if (typeAheadTimerRef.current !== null) {
        window.clearTimeout(typeAheadTimerRef.current);
      }
      typeAheadTimerRef.current = window.setTimeout(() => {
        setTypeAhead('');
      }, 900);

      const match =
        actionableItems.find((i) => i.label.toLowerCase().startsWith(nextQuery)) ??
        actionableItems.find((i) => i.label.toLowerCase().includes(nextQuery));
      if (match) {
        setActiveId(match.id);
        setOpenSubmenuId(null);
      }
    }
  };

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.focus();
      if (!activeId && actionableItems[0]) {
        setActiveId(actionableItems[0].id);
      }
    }
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative inline-block text-left', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => {
            const next = !v;
            if (!next) setOpenSubmenuId(null);
            return next;
          });
        }}
        className={cn(
          'inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5',
          'text-[13px] font-medium text-[var(--text)] shadow-[var(--shadow-card)]',
          'hover:bg-[var(--hover-bg)] transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]'
        )}
      >
        {trigger}
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-[var(--text-muted)] transition-transform duration-150',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div
          ref={listRef}
          role="menu"
          tabIndex={-1}
          onKeyDown={handleMenuKeyDown}
          onMouseLeave={() => {
            if (!openSubmenuId) setActiveId(null);
          }}
          className={cn(
            'absolute top-full mt-2 z-50 w-[240px] rounded-xl p-1 outline-none',
            'bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)] animate-aui-fade-up',
            align === 'end' ? 'right-0' : 'left-0'
          )}
        >
          {/* Type-ahead indicator pill */}
          {typeAhead && (
            <div className="flex items-center justify-between px-2 py-1 mb-1 rounded-lg bg-[var(--accent-soft)] text-[11px] font-mono text-[var(--accent)]">
              <span>Jump: &ldquo;{typeAhead}&rdquo;</span>
              <span className="opacity-70">ESC</span>
            </div>
          )}

          {/* Gliding highlight pill */}
          <div className="relative">
            <div
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute left-0 right-0 rounded-lg transition-all duration-150',
                highlightStyle.destructive ? 'bg-rose-500/10' : 'bg-[var(--hover-bg)]',
                highlightStyle.visible ? 'opacity-100' : 'opacity-0'
              )}
              style={{
                transform: `translateY(${highlightStyle.top}px)`,
                height: `${highlightStyle.height}px`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />

            {items.map((entry) => {
              if (entry.type === 'separator') {
                return (
                  <div
                    key={entry.id}
                    role="separator"
                    className="my-1 h-px bg-[var(--border)]"
                  />
                );
              }

              const hasChildren = Boolean(entry.children && entry.children.length > 0);
              const isSubOpen = openSubmenuId === entry.id;

              return (
                <div
                  key={entry.id}
                  className="relative"
                  onMouseEnter={() => {
                    if (!entry.disabled) {
                      setActiveId(entry.id);
                      setOpenSubmenuId(hasChildren ? entry.id : null);
                    }
                  }}
                >
                  <button
                    ref={(node) => {
                      if (node) itemRefs.current.set(entry.id, node);
                      else itemRefs.current.delete(entry.id);
                    }}
                    type="button"
                    role={entry.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'}
                    aria-checked={entry.checked}
                    disabled={entry.disabled}
                    onClick={() => {
                      if (hasChildren) {
                        setOpenSubmenuId((prev) => (prev === entry.id ? null : entry.id));
                        return;
                      }
                      entry.onSelect?.();
                      if (entry.checked === undefined) {
                        setOpen(false);
                        triggerRef.current?.focus();
                      }
                    }}
                    className={cn(
                      'relative z-10 w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] cursor-pointer',
                      entry.destructive
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-[var(--text)]',
                      entry.disabled && 'opacity-45 pointer-events-none'
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex h-4 w-4 items-center justify-center shrink-0 text-[var(--text-muted)]">
                        {entry.checked !== undefined ? (
                          entry.checked ? (
                            <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                          ) : null
                        ) : (
                          <span
                            className={cn(
                              entry.destructive && 'text-rose-600 dark:text-rose-400'
                            )}
                          >
                            {entry.icon}
                          </span>
                        )}
                      </span>
                      <span className="truncate">{entry.label}</span>
                    </span>

                    <span className="flex items-center gap-1 shrink-0">
                      {entry.shortcut && (
                        <kbd className="font-mono text-[10.5px] text-[var(--text-subtle)]">
                          {entry.shortcut}
                        </kbd>
                      )}
                      {hasChildren && (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                      )}
                    </span>
                  </button>

                  {hasChildren && isSubOpen && (
                    <div
                      role="menu"
                      className={cn(
                        'absolute top-0 z-50 w-[184px] rounded-xl p-1',
                        'bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)] animate-aui-fade-up',
                        align === 'end' ? 'right-full mr-1.5' : 'left-full ml-1.5'
                      )}
                    >
                      {entry.children!.map((sub) => {
                        if (sub.type === 'separator') {
                          return (
                            <div
                              key={sub.id}
                              role="separator"
                              className="my-1 h-px bg-[var(--border)]"
                            />
                          );
                        }
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            role={sub.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'}
                            aria-checked={sub.checked}
                            onClick={() => {
                              sub.onSelect?.();
                              setOpen(false);
                              setOpenSubmenuId(null);
                              triggerRef.current?.focus();
                            }}
                            className={cn(
                              'w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer',
                              sub.destructive
                                ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
                                : 'text-[var(--text)] hover:bg-[var(--hover-bg)]'
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span className="inline-flex h-4 w-4 items-center justify-center shrink-0 text-[var(--text-muted)]">
                                {sub.icon}
                              </span>
                              <span className="truncate">{sub.label}</span>
                            </span>
                            {sub.shortcut && (
                              <kbd className="font-mono text-[10.5px] text-[var(--text-subtle)]">
                                {sub.shortcut}
                              </kbd>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default function DropdownMenuDemo() {
  const [autoApprove, setAutoApprove] = useState(true);
  const [verboseLogs, setVerboseLogs] = useState(false);
  const [sandboxGuard, setSandboxGuard] = useState(true);
  const [lastAction, setLastAction] = useState('Hover items to see gliding highlight, or type to jump');

  const items: DropdownMenuEntry[] = [
    {
      type: 'item',
      id: 'run',
      label: 'Run Agent Pipeline',
      icon: <Play className="w-3.5 h-3.5" />,
      shortcut: '⌘R',
      onSelect: () => setLastAction('Started agent pipeline run'),
    },
    {
      type: 'item',
      id: 'clone',
      label: 'Clone Configuration',
      icon: <Copy className="w-3.5 h-3.5" />,
      shortcut: '⌘D',
      onSelect: () => setLastAction('Cloned agent configuration'),
    },
    {
      type: 'item',
      id: 'export',
      label: 'Export Artifacts',
      icon: <Download className="w-3.5 h-3.5" />,
      children: [
        {
          type: 'item',
          id: 'exp-json',
          label: 'Trace JSON',
          icon: <FileCode className="w-3.5 h-3.5" />,
          shortcut: 'J',
          onSelect: () => setLastAction('Exported trace as JSON'),
        },
        {
          type: 'item',
          id: 'exp-md',
          label: 'Report Markdown',
          icon: <FileText className="w-3.5 h-3.5" />,
          shortcut: 'M',
          onSelect: () => setLastAction('Exported report as Markdown'),
        },
        {
          type: 'item',
          id: 'exp-share',
          label: 'Share Snapshot',
          icon: <Share2 className="w-3.5 h-3.5" />,
          onSelect: () => setLastAction('Copied snapshot link'),
        },
      ],
    },
    {
      type: 'item',
      id: 'terminal',
      label: 'Open Debug Shell',
      icon: <Terminal className="w-3.5 h-3.5" />,
      shortcut: '⌘J',
      onSelect: () => setLastAction('Attached debug shell'),
    },
    { type: 'separator', id: 'sep-1' },
    {
      type: 'item',
      id: 'auto-approve',
      label: 'Auto-approve safe reads',
      checked: autoApprove,
      onSelect: () => {
        setAutoApprove((v) => !v);
        setLastAction(!autoApprove ? 'Enabled auto-approve' : 'Disabled auto-approve');
      },
    },
    {
      type: 'item',
      id: 'verbose',
      label: 'Verbose tool payloads',
      checked: verboseLogs,
      onSelect: () => {
        setVerboseLogs((v) => !v);
        setLastAction(!verboseLogs ? 'Enabled verbose tool logs' : 'Disabled verbose logs');
      },
    },
    {
      type: 'item',
      id: 'guard',
      label: 'Enforce sandbox guard',
      checked: sandboxGuard,
      onSelect: () => {
        setSandboxGuard((v) => !v);
        setLastAction(!sandboxGuard ? 'Enabled sandbox guard' : 'Disabled sandbox guard');
      },
    },
    { type: 'separator', id: 'sep-2' },
    {
      type: 'item',
      id: 'purge',
      label: 'Purge Session Cache',
      icon: <Trash2 className="w-3.5 h-3.5" />,
      shortcut: '⌘⌫',
      destructive: true,
      onSelect: () => setLastAction('Purged local session cache'),
    },
  ];

  return (
    <div className="w-full max-w-[560px] mx-auto rounded-[var(--radius-panel)] bg-[var(--panel)] border border-[var(--panel-stroke)] p-5 shadow-[var(--shadow-card)] min-h-[340px] flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <DropdownMenu
          defaultOpen
          items={items}
          trigger={
            <span className="inline-flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span>Agent Actions</span>
            </span>
          }
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium border',
              autoApprove
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-[var(--muted-bg)] text-[var(--text-muted)] border-[var(--border)]'
            )}
          >
            <Sparkles className="w-3 h-3" />
            Auto {autoApprove ? 'On' : 'Off'}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium border',
              sandboxGuard
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/20'
                : 'bg-[var(--muted-bg)] text-[var(--text-muted)] border-[var(--border)]'
            )}
          >
            <Shield className="w-3 h-3" />
            Guard {sandboxGuard ? 'On' : 'Off'}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
        <span className="truncate">{lastAction}</span>
        <span className="font-mono text-[10.5px] text-[var(--text-subtle)] shrink-0">
          {verboseLogs ? 'logs:verbose' : 'logs:compact'}
        </span>
      </div>
    </div>
  );
}
