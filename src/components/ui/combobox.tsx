import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface ComboboxOption {
  id: string;
  label: string;
  group: string;
  subtitle?: string;
  avatarColor?: string;
  initials?: string;
  agentVariant?: AgentMarkVariant;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value: string[];
  onChange: (nextIds: string[]) => void;
  onCreateOption?: (label: string) => ComboboxOption;
  mode?: 'single' | 'multi';
  placeholder?: string;
  creatable?: boolean;
  className?: string;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const lowerText = text.toLowerCase();
  const lowerQuery = q.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <strong className="font-semibold text-[var(--text)] underline decoration-[var(--accent)]/60 underline-offset-2">
        {text.slice(idx, idx + q.length)}
      </strong>
      {text.slice(idx + q.length)}
    </>
  );
}

function OptionAvatar({ option, size = 'md' }: { option: ComboboxOption; size?: 'sm' | 'md' }) {
  const color = option.avatarColor ?? '#1d93d2';
  const dim = size === 'sm' ? 'h-4 w-4 text-[9px]' : 'h-6 w-6 text-[10px]';
  if (option.agentVariant) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-md bg-[var(--muted-bg)]',
          size === 'sm' ? 'h-4 w-4' : 'h-6 w-6'
        )}
      >
        <AgentPixelMark
          variant={option.agentVariant}
          color={color}
          size={size === 'sm' ? 11 : 14}
        />
      </span>
    );
  }
  const initials =
    option.initials ??
    option.label
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white',
        dim
      )}
      style={{ backgroundColor: color }}
    >
      {initials}
    </span>
  );
}

export const Combobox: React.FC<ComboboxProps> = ({
  options,
  value,
  onChange,
  onCreateOption,
  mode = 'multi',
  placeholder = 'Assign agents or reviewers...',
  creatable = true,
  className,
}) => {
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOptions = useMemo(
    () => value.map((id) => options.find((o) => o.id === id)).filter(Boolean) as ComboboxOption[],
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.group.toLowerCase().includes(q) ||
        (opt.subtitle?.toLowerCase().includes(q) ?? false)
    );
  }, [options, query]);

  const trimmedQuery = query.trim();
  const hasExactMatch = useMemo(
    () => options.some((o) => o.label.toLowerCase() === trimmedQuery.toLowerCase()),
    [options, trimmedQuery]
  );
  const showCreateRow = Boolean(creatable && onCreateOption && trimmedQuery.length > 0 && !hasExactMatch);

  // Group filtered options preserving original group order
  const grouped = useMemo(() => {
    const map = new Map<string, ComboboxOption[]>();
    for (const opt of filteredOptions) {
      const list = map.get(opt.group) ?? [];
      list.push(opt);
      map.set(opt.group, list);
    }
    return Array.from(map.entries());
  }, [filteredOptions]);

  const flatSelectableCount = filteredOptions.length + (showCreateRow ? 1 : 0);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, filteredOptions.length, showCreateRow]);

  useEffect(() => {
    const onDocPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocPointerDown);
    return () => document.removeEventListener('mousedown', onDocPointerDown);
  }, []);

  const toggleOption = (opt: ComboboxOption) => {
    if (mode === 'single') {
      onChange([opt.id]);
      setQuery('');
      setOpen(false);
      return;
    }
    const exists = value.includes(opt.id);
    onChange(exists ? value.filter((id) => id !== opt.id) : [...value, opt.id]);
    setQuery('');
    inputRef.current?.focus();
  };

  const handleCreate = () => {
    if (!onCreateOption || !trimmedQuery) return;
    const created = onCreateOption(trimmedQuery);
    if (mode === 'single') {
      onChange([created.id]);
      setOpen(false);
    } else {
      onChange([...value, created.id]);
    }
    setQuery('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (flatSelectableCount > 0) {
        setActiveIndex((prev) => (prev + 1) % flatSelectableCount);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (flatSelectableCount > 0) {
        setActiveIndex((prev) => (prev - 1 + flatSelectableCount) % flatSelectableCount);
      }
    } else if (e.key === 'Enter') {
      if (!open) {
        setOpen(true);
        return;
      }
      e.preventDefault();
      if (activeIndex < filteredOptions.length) {
        toggleOption(filteredOptions[activeIndex]);
      } else if (showCreateRow && activeIndex === filteredOptions.length) {
        handleCreate();
      }
    } else if (e.key === 'Backspace' && query === '' && value.length > 0 && mode === 'multi') {
      onChange(value.slice(0, -1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  // Precompute flat index for each option for keyboard highlight
  const flatIndexMap = new Map<string, number>();
  filteredOptions.forEach((opt, i) => flatIndexMap.set(opt.id, i));

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {/* Input shell */}
      <div
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
        className={cn(
          'flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-xl border bg-[var(--card)] px-2.5 py-1.5 shadow-[var(--shadow-card)] transition cursor-text',
          open
            ? 'border-[var(--accent)] ring-2 ring-[var(--accent-soft)]'
            : 'border-[var(--border)] hover:border-[var(--focus-ring)]'
        )}
      >
        {mode === 'multi' &&
          selectedOptions.map((opt) => (
            <span
              key={opt.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--preview)] pl-1 pr-1.5 py-0.5 text-[12px] font-medium text-[var(--text)]"
            >
              <OptionAvatar option={opt} size="sm" />
              <span className="max-w-[130px] truncate">{opt.label}</span>
              <button
                type="button"
                aria-label={`Remove ${opt.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(value.filter((id) => id !== opt.id));
                }}
                className="rounded-full p-0.5 text-[var(--text-subtle)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}

        {mode === 'single' && selectedOptions[0] && !query && (
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text)]">
            <OptionAvatar option={selectedOptions[0]} size="sm" />
            <span>{selectedOptions[0].label}</span>
          </span>
        )}

        <div className="flex min-w-[110px] flex-1 items-center gap-1.5">
          {selectedOptions.length === 0 && (
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
          )}
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'single' && selectedOptions[0]
                ? ''
                : selectedOptions.length > 0
                ? 'Add more...'
                : placeholder
            }
            className="w-full bg-transparent py-0.5 text-[12.5px] text-[var(--text)] outline-none placeholder:text-[var(--text-subtle)]"
          />
        </div>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle options"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((o) => !o);
          }}
          className="ml-auto rounded-md p-1 text-[var(--text-subtle)] transition hover:text-[var(--text)]"
        >
          <ChevronDown
            className={cn('h-4 w-4 transition-transform duration-150', open && 'rotate-180')}
          />
        </button>
      </div>

      {/* Dropdown listbox */}
      {open && (
        <div
          role="listbox"
          aria-multiselectable={mode === 'multi'}
          className="mt-1.5 max-h-[264px] overflow-y-auto aui-scroll rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-[var(--shadow-pop)] animate-aui-fade-up"
        >
          {grouped.map(([groupName, groupItems]) => (
            <div key={groupName} className="mb-1.5 last:mb-0">
              <div className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                {groupName}
              </div>
              {groupItems.map((opt) => {
                const idx = flatIndexMap.get(opt.id) ?? 0;
                const isSelected = value.includes(opt.id);
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => toggleOption(opt)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition',
                      isHighlighted ? 'bg-[var(--hover-bg)]' : 'bg-transparent'
                    )}
                  >
                    <OptionAvatar option={opt} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] text-[var(--text-muted)] truncate">
                        <HighlightMatch text={opt.label} query={query} />
                      </div>
                      {opt.subtitle && (
                        <div className="text-[11px] text-[var(--text-subtle)] truncate">
                          <HighlightMatch text={opt.subtitle} query={query} />
                        </div>
                      )}
                    </div>
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition',
                        isSelected
                          ? 'bg-[var(--accent)] text-white'
                          : 'border border-[var(--border)]'
                      )}
                    >
                      {isSelected && <Check className="h-2.5 w-2.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}

          {showCreateRow && (
            <button
              type="button"
              onMouseEnter={() => setActiveIndex(filteredOptions.length)}
              onClick={handleCreate}
              className={cn(
                'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[12.5px] font-medium text-[var(--accent)] transition',
                activeIndex === filteredOptions.length
                  ? 'bg-[var(--accent-soft)]'
                  : 'hover:bg-[var(--accent-soft)]/60'
              )}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create “{trimmedQuery}”</span>
            </button>
          )}

          {filteredOptions.length === 0 && !showCreateRow && (
            <div className="py-5 text-center text-[12px] text-[var(--text-muted)]">
              No matching options found.
            </div>
          )}

          <div className="mt-1 flex items-center justify-between border-t border-[var(--border)] px-2 pt-1.5 text-[10px] text-[var(--text-subtle)]">
            <span>↑↓ navigate · ↵ select</span>
            <span>⌫ remove chip</span>
          </div>
        </div>
      )}
    </div>
  );
};

const INITIAL_OPTIONS: ComboboxOption[] = [
  {
    id: 'agent-planner',
    label: 'Atlas Planner',
    group: 'AI Agents',
    subtitle: 'Architecture & task breakdown',
    avatarColor: '#1d93d2',
    agentVariant: 'orbit',
  },
  {
    id: 'agent-sec',
    label: 'Sentinel Guard',
    group: 'AI Agents',
    subtitle: 'Policy & security diff review',
    avatarColor: '#7c3aed',
    agentVariant: 'shield',
  },
  {
    id: 'agent-coder',
    label: 'Forge Coder',
    group: 'AI Agents',
    subtitle: 'TypeScript implementation & tests',
    avatarColor: '#10b981',
    agentVariant: 'code',
  },
  {
    id: 'rev-maya',
    label: 'Maya Lin',
    group: 'Reviewers',
    subtitle: 'Staff Frontend Engineer',
    avatarColor: '#dd0674',
    initials: 'ML',
  },
  {
    id: 'rev-devon',
    label: 'Devon Brooks',
    group: 'Reviewers',
    subtitle: 'Platform Infra Lead',
    avatarColor: '#f59e0b',
    initials: 'DB',
  },
];

export default function ComboboxDemo() {
  const [mode, setMode] = useState<'multi' | 'single'>('multi');
  const [options, setOptions] = useState<ComboboxOption[]>(INITIAL_OPTIONS);
  const [selected, setSelected] = useState<string[]>(['agent-planner', 'rev-maya']);

  const handleCreate = (label: string): ComboboxOption => {
    const next: ComboboxOption = {
      id: `custom-${Date.now().toString(36)}`,
      label,
      group: 'Custom',
      subtitle: 'Created on the fly',
      avatarColor: '#06b6d4',
    };
    setOptions((prev) => [...prev, next]);
    return next;
  };

  return (
    <div className="w-full max-w-[460px] mx-auto space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[12px] font-medium text-[var(--text)]">Assignees</span>
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--panel)] p-0.5 text-[11px]">
          {(['multi', 'single'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                if (m === 'single' && selected.length > 1) {
                  setSelected([selected[0]]);
                }
              }}
              className={cn(
                'rounded-md px-2 py-0.5 font-medium capitalize transition',
                mode === m
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <Combobox
        options={options}
        value={selected}
        onChange={setSelected}
        onCreateOption={handleCreate}
        mode={mode}
      />
    </div>
  );
}
