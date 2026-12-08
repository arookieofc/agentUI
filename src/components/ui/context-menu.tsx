import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Edit3,
  Trash2,
  Check,
  ChevronRight,
  Download,
  Lock,
  Unlock,
  Layers,
  Sparkles,
  Share2,
  MoreHorizontal,
  Grid,
  FileCode,
  FileText,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type ContextMenuEntry =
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
      children?: ContextMenuEntry[];
    };

export interface ContextMenuProps {
  items: ContextMenuEntry[];
  children: React.ReactNode;
  className?: string;
  showFallbackButton?: boolean;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  items,
  children,
  className,
  showFallbackButton = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 16, y: 16 });
  const [openSubmenuId, setOpenSubmenuId] = useState<string | null>(null);
  const [submenuFlipLeft, setSubmenuFlipLeft] = useState(false);

  const openAt = (clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const menuWidth = 224;
    const menuHeight = 290;
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    const clampedX = Math.max(8, Math.min(relX, rect.width - menuWidth - 8));
    const clampedY = Math.max(8, Math.min(relY, rect.height - menuHeight - 8));
    setPos({ x: clampedX, y: clampedY });
    setSubmenuFlipLeft(clampedX + menuWidth + 184 > rect.width);
    setOpenSubmenuId(null);
    setOpen(true);
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    openAt(e.clientX, e.clientY);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') {
      e.preventDefault();
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        openAt(rect.left + rect.width * 0.45, rect.top + rect.height * 0.35);
      }
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleFallbackClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    openAt(rect.left - 160, rect.bottom + 6);
  };

  const renderEntry = (entry: ContextMenuEntry, isSubmenu = false) => {
    if (entry.type === 'separator') {
      return <div key={entry.id} role="separator" className="my-1 h-px bg-[var(--border)]" />;
    }

    const hasChildren = Boolean(entry.children && entry.children.length > 0);
    const isSubOpen = openSubmenuId === entry.id;

    return (
      <div
        key={entry.id}
        className="relative"
        onMouseEnter={() => {
          if (!isSubmenu) {
            setOpenSubmenuId(hasChildren ? entry.id : null);
          }
        }}
      >
        <button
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
            setOpen(false);
          }}
          className={cn(
            'w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer',
            entry.destructive
              ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
              : 'text-[var(--text)] hover:bg-[var(--hover-bg)]',
            isSubOpen && !entry.destructive && 'bg-[var(--hover-bg)]',
            entry.disabled && 'opacity-45 pointer-events-none'
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="inline-flex w-4 h-4 items-center justify-center shrink-0 text-[var(--text-muted)]">
              {entry.checked !== undefined ? (
                entry.checked ? (
                  <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                ) : null
              ) : (
                <span className={cn(entry.destructive && 'text-rose-600 dark:text-rose-400')}>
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
            {hasChildren && <ChevronRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />}
          </span>
        </button>

        {hasChildren && isSubOpen && (
          <div
            role="menu"
            className={cn(
              'absolute top-0 z-50 w-[180px] rounded-xl p-1',
              'bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)] animate-aui-fade-up',
              submenuFlipLeft ? 'right-full mr-1.5' : 'left-full ml-1.5'
            )}
          >
            {entry.children!.map((child) => renderEntry(child, true))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onContextMenu={handleContextMenu}
      onKeyDown={handleKeyDown}
      className={cn(
        'relative rounded-[var(--radius-panel)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
        className
      )}
    >
      {showFallbackButton && (
        <button
          type="button"
          onClick={handleFallbackClick}
          aria-label="Open context menu"
          className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)]/90 backdrop-blur px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] shadow-[var(--shadow-card)] transition-colors cursor-pointer"
        >
          <MoreHorizontal className="w-3.5 h-3.5" />
          <span>Menu</span>
        </button>
      )}

      {children}

      {open && (
        <div
          ref={menuRef}
          role="menu"
          style={{ left: pos.x, top: pos.y }}
          className={cn(
            'absolute z-50 w-[224px] rounded-xl p-1',
            'bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)] animate-aui-fade-up'
          )}
        >
          {items.map((item) => renderEntry(item))}
        </div>
      )}
    </div>
  );
};

interface AgentOption {
  id: string;
  name: string;
  variant: AgentMarkVariant;
  color: string;
}

const AGENTS: AgentOption[] = [
  { id: 'planner', name: 'Planner Agent', variant: 'orbit', color: '#1d93d2' },
  { id: 'coder', name: 'Coder Agent', variant: 'code', color: '#8b5cf6' },
  { id: 'reviewer', name: 'Security Reviewer', variant: 'shield', color: '#10b981' },
];

export default function ContextMenuDemo() {
  const [showGrid, setShowGrid] = useState(true);
  const [locked, setLocked] = useState(false);
  const [copies, setCopies] = useState(1);
  const [assignedAgent, setAssignedAgent] = useState<AgentOption>(AGENTS[0]);
  const [deleted, setDeleted] = useState(false);
  const [lastAction, setLastAction] = useState('Right-click anywhere on the canvas or press Shift+F10');

  const menuItems: ContextMenuEntry[] = [
    {
      type: 'item',
      id: 'duplicate',
      label: 'Duplicate Node',
      icon: <Copy className="w-3.5 h-3.5" />,
      shortcut: '⌘D',
      disabled: locked || deleted,
      onSelect: () => {
        setCopies((c) => c + 1);
        setLastAction(`Duplicated node (count: ${copies + 1})`);
      },
    },
    {
      type: 'item',
      id: 'rename',
      label: 'Inspect Prompt',
      icon: <Edit3 className="w-3.5 h-3.5" />,
      shortcut: '⌘E',
      disabled: deleted,
      onSelect: () => setLastAction('Opened prompt inspector'),
    },
    {
      type: 'item',
      id: 'assign',
      label: 'Assign Agent',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      disabled: deleted,
      children: AGENTS.map((agent) => ({
        type: 'item',
        id: `agent-${agent.id}`,
        label: agent.name,
        checked: assignedAgent.id === agent.id,
        onSelect: () => {
          setAssignedAgent(agent);
          setLastAction(`Assigned to ${agent.name}`);
        },
      })),
    },
    {
      type: 'item',
      id: 'export',
      label: 'Export As',
      icon: <Download className="w-3.5 h-3.5" />,
      disabled: deleted,
      children: [
        {
          type: 'item',
          id: 'exp-json',
          label: 'Trace JSON',
          icon: <FileCode className="w-3.5 h-3.5" />,
          onSelect: () => setLastAction('Exported workflow as Trace JSON'),
        },
        {
          type: 'item',
          id: 'exp-md',
          label: 'Markdown Spec',
          icon: <FileText className="w-3.5 h-3.5" />,
          onSelect: () => setLastAction('Exported workflow as Markdown'),
        },
        {
          type: 'item',
          id: 'exp-share',
          label: 'Copy Permalink',
          icon: <Share2 className="w-3.5 h-3.5" />,
          onSelect: () => setLastAction('Copied shareable canvas link'),
        },
      ],
    },
    { type: 'separator', id: 'sep-1' },
    {
      type: 'item',
      id: 'grid',
      label: 'Show Dot Grid',
      checked: showGrid,
      shortcut: "⌘'",
      onSelect: () => {
        setShowGrid((v) => !v);
        setLastAction(!showGrid ? 'Enabled canvas dot grid' : 'Hid canvas dot grid');
      },
    },
    {
      type: 'item',
      id: 'lock',
      label: locked ? 'Unlock Node' : 'Lock Node',
      checked: locked,
      shortcut: '⌘L',
      onSelect: () => {
        setLocked((v) => !v);
        setLastAction(!locked ? 'Locked workflow node' : 'Unlocked workflow node');
      },
    },
    { type: 'separator', id: 'sep-2' },
    {
      type: 'item',
      id: 'delete',
      label: deleted ? 'Restore Node' : 'Delete Node',
      icon: <Trash2 className="w-3.5 h-3.5" />,
      shortcut: '⌘⌫',
      destructive: !deleted,
      onSelect: () => {
        setDeleted((v) => !v);
        setLastAction(!deleted ? 'Removed node from canvas' : 'Restored node to canvas');
      },
    },
  ];

  return (
    <div className="w-full max-w-[620px] mx-auto space-y-2.5">
      <ContextMenu items={menuItems}>
        <div
          className={cn(
            'relative min-h-[270px] rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--preview)] p-6 flex flex-col items-center justify-center select-none overflow-hidden transition-colors'
          )}
          style={
            showGrid
              ? {
                  backgroundImage:
                    'radial-gradient(var(--border) 1.15px, transparent 1.15px)',
                  backgroundSize: '18px 18px',
                }
              : undefined
          }
        >
          <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Grid className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
            <span>Interactive Canvas</span>
            <span className="font-mono text-[10px] rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-[var(--text-subtle)]">
              Right-click / ⇧F10
            </span>
          </div>

          {deleted ? (
            <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--border)] bg-[var(--card)]/70 px-5 py-4 text-center">
              <p className="text-[13px] font-medium text-[var(--text-muted)]">Node removed</p>
              <p className="text-[11.5px] text-[var(--text-subtle)] mt-1">
                Right-click canvas to restore node
              </p>
            </div>
          ) : (
            <div className="w-full max-w-[300px] rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-[var(--muted-bg)] border border-[var(--border)] flex items-center justify-center shrink-0">
                    <AgentPixelMark
                      variant={assignedAgent.variant}
                      color={assignedAgent.color}
                      size={16}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[var(--text)] truncate">
                      {assignedAgent.name}
                    </p>
                    <p className="text-[11.5px] text-[var(--text-muted)] font-mono tabular-nums">
                      node_04 · {copies} {copies === 1 ? 'instance' : 'instances'}
                    </p>
                  </div>
                </div>
                {locked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10.5px] font-medium text-amber-600 dark:text-amber-400 shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                    <Unlock className="w-2.5 h-2.5" />
                    Active
                  </span>
                )}
              </div>
              <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--text-subtle)]">
                <span className="inline-flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  <span>Step 2 of 4</span>
                </span>
                <span className="font-mono tabular-nums">99.4% pass</span>
              </div>
            </div>
          )}
        </div>
      </ContextMenu>

      <div className="flex items-center justify-between px-1 text-[11.5px] text-[var(--text-muted)]">
        <span className="truncate">{lastAction}</span>
        <span className="font-mono text-[10.5px] text-[var(--text-subtle)] shrink-0">
          {showGrid ? 'grid:on' : 'grid:off'} · {locked ? 'locked' : 'editable'}
        </span>
      </div>
    </div>
  );
}
