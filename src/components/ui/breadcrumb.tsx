import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Folder,
  FileCode,
  MoreHorizontal,
  Home,
  RotateCcw,
  Layers,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface BreadcrumbItem {
  id: string;
  label: string;
  href?: string;
  icon?: React.ReactNode;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  maxVisible?: number;
  maxLabelWidth?: number;
  onNavigate?: (item: BreadcrumbItem, index: number) => void;
  className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  maxVisible = 4,
  maxLabelWidth = 136,
  onNavigate,
  className,
}) => {
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!overflowOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOverflowOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOverflowOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [overflowOpen]);

  if (items.length === 0) return null;

  const shouldCollapse = items.length > maxVisible && maxVisible >= 3;
  const firstItem = items[0];
  const tailCount = Math.max(2, maxVisible - 1);
  const hiddenItems = shouldCollapse ? items.slice(1, items.length - tailCount) : [];
  const visibleTail = shouldCollapse ? items.slice(items.length - tailCount) : items.slice(1);

  const renderLabel = (item: BreadcrumbItem, isCurrent: boolean) => {
    const isLong = item.label.length > 18;
    return (
      <span
        className="relative inline-flex items-center gap-1.5 min-w-0"
        onMouseEnter={() => isLong && setHoveredId(item.id)}
        onMouseLeave={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
      >
        {item.icon && <span className="shrink-0 opacity-75">{item.icon}</span>}
        <span
          className="truncate block"
          style={{ maxWidth: `${maxLabelWidth}px` }}
          title={item.label}
        >
          {item.label}
        </span>
        {isLong && hoveredId === item.id && (
          <span
            role="tooltip"
            className={cn(
              'pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-40',
              'whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium',
              'bg-[var(--card)] text-[var(--text)] border border-[var(--border)] shadow-[var(--shadow-pop)]',
              'animate-aui-fade-up',
              isCurrent && 'font-medium'
            )}
          >
            {item.label}
          </span>
        )}
      </span>
    );
  };

  const renderSegment = (item: BreadcrumbItem, realIndex: number, isCurrent: boolean) => {
    if (isCurrent) {
      return (
        <span
          aria-current="page"
          className="inline-flex items-center rounded-md px-1.5 py-1 text-[13px] font-medium text-[var(--text)] min-w-0"
        >
          {renderLabel(item, true)}
        </span>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onNavigate?.(item, realIndex)}
        className={cn(
          'inline-flex items-center rounded-md px-1.5 py-1 text-[13px] text-[var(--text-muted)]',
          'hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors duration-150 cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] min-w-0'
        )}
      >
        {renderLabel(item, false)}
      </button>
    );
  };

  return (
    <nav aria-label="Breadcrumb" className={cn('w-full', className)}>
      <ol className="flex items-center flex-wrap gap-0.5 text-[13px] leading-none">
        <li className="inline-flex items-center min-w-0">
          {renderSegment(firstItem, 0, items.length === 1)}
        </li>

        {shouldCollapse && hiddenItems.length > 0 && (
          <>
            <li aria-hidden="true" className="text-[var(--text-subtle)] px-0.5 select-none">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li className="relative inline-flex items-center">
              <button
                ref={triggerRef}
                type="button"
                aria-label={`Show ${hiddenItems.length} hidden path segments`}
                aria-expanded={overflowOpen}
                aria-haspopup="menu"
                onClick={() => setOverflowOpen((v) => !v)}
                className={cn(
                  'inline-flex items-center justify-center h-6 w-7 rounded-md text-[var(--text-muted)]',
                  'hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                  overflowOpen && 'bg-[var(--hover-bg)] text-[var(--text)]'
                )}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {overflowOpen && (
                <div
                  ref={menuRef}
                  role="menu"
                  className={cn(
                    'absolute left-0 top-full mt-1.5 z-50 min-w-[200px] max-w-[280px] rounded-xl p-1',
                    'bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)]',
                    'animate-aui-fade-up'
                  )}
                >
                  <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
                    Hidden levels ({hiddenItems.length})
                  </div>
                  {hiddenItems.map((hidden, idx) => {
                    const realIndex = idx + 1;
                    return (
                      <button
                        key={hidden.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOverflowOpen(false);
                          onNavigate?.(hidden, realIndex);
                        }}
                        className={cn(
                          'w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px]',
                          'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)]',
                          'transition-colors cursor-pointer'
                        )}
                      >
                        <Folder className="w-3.5 h-3.5 shrink-0 text-[var(--text-subtle)]" />
                        <span className="truncate" title={hidden.label}>
                          {hidden.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </li>
          </>
        )}

        {visibleTail.map((item, idx) => {
          const realIndex = shouldCollapse
            ? items.length - tailCount + idx
            : idx + 1;
          const isCurrent = realIndex === items.length - 1;
          return (
            <React.Fragment key={item.id}>
              <li aria-hidden="true" className="text-[var(--text-subtle)] px-0.5 select-none">
                <ChevronRight className="w-3.5 h-3.5" />
              </li>
              <li className="inline-flex items-center min-w-0">
                {renderSegment(item, realIndex, isCurrent)}
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
};

interface PathPreset {
  id: string;
  label: string;
  items: BreadcrumbItem[];
}

const PRESETS: PathPreset[] = [
  {
    id: 'deep',
    label: 'Deep (6)',
    items: [
      { id: 'ws', label: 'Workspace', icon: <Home className="w-3.5 h-3.5" /> },
      { id: 'agents', label: 'Agents' },
      { id: 'prod', label: 'Production Clusters' },
      { id: 'evals', label: 'Regression Suites' },
      { id: 'run', label: 'run-2026-04-nightly-verification' },
      { id: 'trace', label: 'tool-call-trace.json', icon: <FileCode className="w-3.5 h-3.5" /> },
    ],
  },
  {
    id: 'long',
    label: 'Long names',
    items: [
      { id: 'org', label: 'Acme Autonomous Labs', icon: <Home className="w-3.5 h-3.5" /> },
      { id: 'eng', label: 'Platform Engineering Infrastructure' },
      { id: 'spec', label: 'multi-agent-routing-specification-v4.md', icon: <FileCode className="w-3.5 h-3.5" /> },
    ],
  },
  {
    id: 'short',
    label: 'Short (3)',
    items: [
      { id: 'home', label: 'Home', icon: <Home className="w-3.5 h-3.5" /> },
      { id: 'prompts', label: 'Prompts' },
      { id: 'system', label: 'System Policy' },
    ],
  },
];

const EXTRA_CHILDREN: BreadcrumbItem[] = [
  { id: 'spans', label: 'Span Breakdown' },
  { id: 'tokens', label: 'token-usage-attribution-report.csv', icon: <FileCode className="w-3.5 h-3.5" /> },
];

export default function BreadcrumbDemo() {
  const [presetId, setPresetId] = useState<string>('deep');
  const [path, setPath] = useState<BreadcrumbItem[]>(PRESETS[0].items);
  const [lastNav, setLastNav] = useState<string>('Viewing current leaf');

  const selectPreset = (preset: PathPreset) => {
    setPresetId(preset.id);
    setPath(preset.items);
    setLastNav(`Loaded ${preset.label.toLowerCase()} path`);
  };

  const handleNavigate = (item: BreadcrumbItem, index: number) => {
    setPath((prev) => prev.slice(0, index + 1));
    setLastNav(`Jumped back to "${item.label}" (depth ${index + 1})`);
  };

  const handleDrillDown = (child: BreadcrumbItem) => {
    if (path.some((p) => p.id === child.id)) return;
    setPath((prev) => [...prev, child]);
    setLastNav(`Opened "${child.label}"`);
  };

  const currentPreset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const canReset = path.length !== currentPreset.items.length;

  return (
    <div className="w-full max-w-[680px] mx-auto rounded-[var(--radius-panel)] bg-[var(--panel)] border border-[var(--panel-stroke)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          <span className="text-[12px] font-medium text-[var(--text-muted)]">Path Preset</span>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[var(--muted-bg)] p-0.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => selectPreset(preset)}
              className={cn(
                'px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all cursor-pointer',
                presetId === preset.id
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Breadcrumb bar */}
      <div className="rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] px-3.5 py-3 shadow-[var(--shadow-card)]">
        <Breadcrumb
          items={path}
          maxVisible={4}
          maxLabelWidth={144}
          onNavigate={handleNavigate}
        />
      </div>

      {/* Interactive footer / drill-down */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-2 text-[12px] text-[var(--text-muted)] min-w-0">
          <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0" />
          <span className="truncate">{lastNav}</span>
          <span className="font-mono text-[11px] text-[var(--text-subtle)] tabular-nums shrink-0">
            ({path.length} {path.length === 1 ? 'level' : 'levels'})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {EXTRA_CHILDREN.filter((c) => !path.some((p) => p.id === c.id))
            .slice(0, 1)
            .map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => handleDrillDown(child)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              >
                <Folder className="w-3 h-3 text-[var(--text-muted)]" />
                <span>Open child</span>
              </button>
            ))}
          {canReset && (
            <button
              type="button"
              onClick={() => selectPreset(currentPreset)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
