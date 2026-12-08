import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Pause,
  Play,
  Trash2,
  Undo2,
  Check,
  X,
  Plus,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type MemoryCategory = 'Preferences' | 'Projects' | 'Style' | 'Facts';

export interface MemoryItem {
  id: string;
  category: MemoryCategory;
  content: string;
  source: string;
  updatedAt: string;
  paused: boolean;
}

export interface MemoryPanelProps {
  initialMemories?: MemoryItem[];
  className?: string;
}

const CATEGORIES: MemoryCategory[] = ['Preferences', 'Projects', 'Style', 'Facts'];

const CATEGORY_COLORS: Record<MemoryCategory, string> = {
  Preferences: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  Projects: 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
  Style: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  Facts: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
};

const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: 'mem-1',
    category: 'Preferences',
    content: 'Default to TypeScript strict mode and Tailwind CSS v4 utility tokens.',
    source: 'Chat · 2d ago',
    updatedAt: '2d ago',
    paused: false,
  },
  {
    id: 'mem-2',
    category: 'Projects',
    content: 'Working on affectUI design system — monochrome chrome with semantic accent colors.',
    source: 'Repo · 3h ago',
    updatedAt: '3h ago',
    paused: false,
  },
  {
    id: 'mem-3',
    category: 'Style',
    content: 'Keep engineering summaries concise: lead with root cause, diff, and verification command.',
    source: 'Chat · 5d ago',
    updatedAt: '5d ago',
    paused: false,
  },
  {
    id: 'mem-4',
    category: 'Facts',
    content: 'Production cluster runs in us-east-1 with Postgres 17 and Redis 7.4.',
    source: 'Docs · 1w ago',
    updatedAt: '1w ago',
    paused: false,
  },
  {
    id: 'mem-5',
    category: 'Preferences',
    content: 'Always request explicit approval before running destructive migrations or git push --force.',
    source: 'Policy · 2w ago',
    updatedAt: '2w ago',
    paused: false,
  },
  {
    id: 'mem-6',
    category: 'Style',
    content: 'Avoid emojis in commit messages, PR titles, and inline code comments.',
    source: 'Chat · 4d ago',
    updatedAt: '4d ago',
    paused: true,
  },
];

export const MemoryPanel: React.FC<MemoryPanelProps> = ({
  initialMemories = INITIAL_MEMORIES,
  className,
}) => {
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [memories, setMemories] = useState<MemoryItem[]>(initialMemories);
  const [activeCategory, setActiveCategory] = useState<'All' | MemoryCategory>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [forgottenStack, setForgottenStack] = useState<MemoryItem[]>([]);
  const [addingNew, setAddingNew] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('Preferences');

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: memories.length };
    CATEGORIES.forEach((c) => {
      map[c] = memories.filter((m) => m.category === c).length;
    });
    return map;
  }, [memories]);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return memories;
    return memories.filter((m) => m.category === activeCategory);
  }, [memories, activeCategory]);

  const grouped = useMemo(() => {
    const cats = activeCategory === 'All' ? CATEGORIES : [activeCategory];
    return cats
      .map((cat) => ({
        category: cat,
        items: filtered.filter((m) => m.category === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [filtered, activeCategory]);

  const startEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setEditDraft(item.content);
  };

  const saveEdit = () => {
    if (!editingId || !editDraft.trim()) return;
    setMemories((prev) =>
      prev.map((m) =>
        m.id === editingId
          ? { ...m, content: editDraft.trim(), updatedAt: 'Just now' }
          : m
      )
    );
    setEditingId(null);
    setEditDraft('');
  };

  const togglePause = (id: string) => {
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, paused: !m.paused } : m))
    );
  };

  const forgetMemory = (item: MemoryItem) => {
    setMemories((prev) => prev.filter((m) => m.id !== item.id));
    setForgottenStack((prev) => [item, ...prev]);
    if (editingId === item.id) setEditingId(null);
  };

  const undoLastForgotten = () => {
    if (forgottenStack.length === 0) return;
    const [latest, ...rest] = forgottenStack;
    setMemories((prev) => [latest, ...prev]);
    setForgottenStack(rest);
  };

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    const created: MemoryItem = {
      id: `mem-${Date.now()}`,
      category: newCategory,
      content: newContent.trim(),
      source: 'Manual · Just now',
      updatedAt: 'Just now',
      paused: false,
    };
    setMemories((prev) => [created, ...prev]);
    setNewContent('');
    setAddingNew(false);
  };

  const activeRecallCount = memories.filter((m) => !m.paused).length;

  return (
    <div
      className={cn(
        'relative w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header + Master Memory Switch */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark
              variant="spark"
              color={memoryEnabled ? '#1d93d2' : '#737373'}
              size={15}
            />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              Assistant Memory
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {memoryEnabled
                ? `${activeRecallCount} active · ${memories.length - activeRecallCount} paused`
                : 'Memory recall is paused globally'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAddingNew((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <Plus className="h-3 w-3" />
            Add
          </button>

          {/* Master Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={memoryEnabled}
            onClick={() => setMemoryEnabled((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] py-1 pl-2.5 pr-1.5 text-[11px] font-medium text-[var(--text)] transition hover:bg-[var(--hover-bg)]"
          >
            <span>Memory {memoryEnabled ? 'On' : 'Off'}</span>
            <span
              className={cn(
                'relative inline-flex h-4 w-7 items-center rounded-full transition-colors',
                memoryEnabled ? 'bg-[#1d93d2]' : 'bg-[var(--text-subtle)]/40'
              )}
            >
              <span
                className={cn(
                  'inline-block h-3 w-3 rounded-full bg-white shadow transition-transform',
                  memoryEnabled ? 'translate-x-3.5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {(['All', ...CATEGORIES] as const).map((cat) => {
          const isSelected = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition tabular-nums',
                isSelected
                  ? 'border-[var(--text)] bg-[var(--text)] text-[var(--card)]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              <span>{cat}</span>
              <span
                className={cn(
                  'font-mono text-[10px]',
                  isSelected ? 'opacity-75' : 'text-[var(--text-subtle)]'
                )}
              >
                {counts[cat] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Optional Add Memory Inline Form */}
      {addingNew && (
        <form
          onSubmit={handleAddMemory}
          className="animate-aui-fade-up mb-3 flex flex-col gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--card)] p-3 sm:flex-row sm:items-center"
        >
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
            className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2 py-1.5 text-[11.5px] text-[var(--text)] outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="e.g., Always format SQL keywords in uppercase..."
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1.5 text-[12px] text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              className="aui-btn-primary rounded-lg px-2.5 py-1.5 text-[11px] font-medium"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setAddingNew(false)}
              className="rounded-lg border border-[var(--border)] px-2 py-1.5 text-[11px] text-[var(--text-muted)] hover:bg-[var(--hover-bg)]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Grouped Memory Rows */}
      <div
        className={cn(
          'space-y-3 transition-opacity',
          !memoryEnabled && 'opacity-50'
        )}
      >
        {grouped.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--border)] bg-[var(--card)] py-8 text-center text-[12px] text-[var(--text-muted)]">
            No memories saved in this category.
          </div>
        ) : (
          grouped.map((group) => (
            <div
              key={group.category}
              className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--muted-bg)] px-3 py-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                    CATEGORY_COLORS[group.category]
                  )}
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  {group.category}
                </span>
                <span className="font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                  {group.items.length} {group.items.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <div className="divide-y divide-[var(--border)]">
                {group.items.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'group flex items-start justify-between gap-3 px-3.5 py-2.5 transition hover:bg-[var(--hover-bg)]/60',
                        item.paused && 'bg-[var(--muted-bg)]/40'
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEdit();
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              autoFocus
                              className="w-full rounded-lg border border-[var(--accent)] bg-[var(--panel)] px-2.5 py-1 text-[12px] text-[var(--text)] outline-none"
                            />
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              aria-label="Save memory edit"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)]"
                              aria-label="Cancel memory edit"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <p
                              className={cn(
                                'text-[12.5px] leading-snug',
                                item.paused
                                  ? 'text-[var(--text-muted)] line-through decoration-[var(--text-subtle)]/50'
                                  : 'text-[var(--text)]'
                              )}
                            >
                              {item.content}
                            </p>
                            <div className="mt-1 flex items-center gap-2 text-[10.5px] text-[var(--text-subtle)]">
                              <span>{item.source}</span>
                              {item.paused && (
                                <span className="rounded bg-amber-500/12 px-1.5 py-0.2 text-[9.5px] font-medium text-amber-600 dark:text-amber-400">
                                  Paused
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Row Actions */}
                      {!isEditing && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] transition hover:bg-[var(--card)] hover:text-[var(--text)]"
                            title="Edit memory"
                            aria-label="Edit memory"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePause(item.id)}
                            className={cn(
                              'inline-flex h-6 w-6 items-center justify-center rounded-md transition',
                              item.paused
                                ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                                : 'text-[var(--text-muted)] hover:bg-[var(--card)] hover:text-[var(--text)]'
                            )}
                            title={item.paused ? 'Resume memory' : 'Pause memory'}
                            aria-label={item.paused ? 'Resume memory' : 'Pause memory'}
                          >
                            {item.paused ? (
                              <Play className="h-3.5 w-3.5" />
                            ) : (
                              <Pause className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => forgetMemory(item)}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] transition hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-400"
                            title="Forget memory"
                            aria-label="Forget memory"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Floating Undo Tray */}
      {forgottenStack.length > 0 && (
        <div className="animate-aui-fade-up mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 shadow-[var(--shadow-pop)]">
          <div className="flex min-w-0 items-center gap-2 text-[11.5px]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />
            <span className="truncate text-[var(--text-muted)]">
              Forgot{' '}
              <strong className="font-medium text-[var(--text)]">
                &ldquo;{forgottenStack[0].content}&rdquo;
              </strong>
              {forgottenStack.length > 1 && (
                <span className="ml-1 font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                  (+{forgottenStack.length - 1} more)
                </span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={undoLastForgotten}
              className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium"
            >
              <Undo2 className="h-3 w-3" />
              Undo
            </button>
            <button
              type="button"
              onClick={() => setForgottenStack([])}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              aria-label="Dismiss undo tray"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default function MemoryPanelDemo() {
  return <MemoryPanel />;
}
