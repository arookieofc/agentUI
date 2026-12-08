import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface PaginationProps {
  totalItems: number;
  page: number;
  pageSize: number;
  pageSizeOptions?: number[];
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
  className?: string;
}

type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

function buildPageTokens(current: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];

  if (current <= 4) {
    tokens.push(2, 3, 4, 5, 'ellipsis-right', totalPages);
  } else if (current >= totalPages - 3) {
    tokens.push(
      'ellipsis-left',
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages
    );
  } else {
    tokens.push('ellipsis-left', current - 1, current, current + 1, 'ellipsis-right', totalPages);
  }

  return tokens;
}

export const Pagination: React.FC<PaginationProps> = ({
  totalItems,
  page,
  pageSize,
  pageSizeOptions = [10, 25, 50, 100],
  onPageChange,
  onPageSizeChange,
  className,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  const tokens = useMemo(() => buildPageTokens(safePage, totalPages), [safePage, totalPages]);

  // Keep button width stable even for 5-digit page numbers (e.g., 10,000)
  const digitCount = String(totalPages).length;
  const pageBtnMinWidth = digitCount >= 5 ? 'min-w-[46px]' : digitCount === 4 ? 'min-w-[40px]' : 'min-w-[32px]';

  return (
    <div
      className={cn(
        'w-full flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
        'rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] px-3.5 py-2.5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Left: Visible range summary + rows-per-page */}
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
        <p className="text-[12.5px] text-[var(--text-muted)] tabular-nums">
          Showing{' '}
          <span className="font-medium text-[var(--text)]">
            {startItem.toLocaleString()}–{endItem.toLocaleString()}
          </span>{' '}
          of{' '}
          <span className="font-medium text-[var(--text)]">
            {totalItems.toLocaleString()}
          </span>
        </p>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)]">
            <span className="hidden xs:inline">Rows</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className={cn(
                'h-7 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2 text-[12px] font-medium text-[var(--text)] tabular-nums',
                'hover:bg-[var(--hover-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] cursor-pointer'
              )}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Right: Page controls */}
      <nav aria-label="Pagination" className="flex items-center justify-center sm:justify-end gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 text-[12px] font-medium text-[var(--text)]',
            'hover:bg-[var(--hover-bg)] transition-colors cursor-pointer',
            'disabled:opacity-40 disabled:pointer-events-none'
          )}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Prev</span>
        </button>

        <div className="flex items-center gap-0.5">
          {tokens.map((token) => {
            if (token === 'ellipsis-left' || token === 'ellipsis-right') {
              const jumpTarget =
                token === 'ellipsis-left'
                  ? Math.max(1, safePage - 5)
                  : Math.min(totalPages, safePage + 5);
              return (
                <button
                  key={token}
                  type="button"
                  onClick={() => onPageChange(jumpTarget)}
                  aria-label={
                    token === 'ellipsis-left' ? 'Jump back 5 pages' : 'Jump forward 5 pages'
                  }
                  title={`Jump to page ${jumpTarget.toLocaleString()}`}
                  className="inline-flex h-8 w-7 items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                >
                  <MoreHorizontal className="w-3.5 h-3.5" />
                </button>
              );
            }

            const isActive = token === safePage;
            return (
              <button
                key={token}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onPageChange(token)}
                className={cn(
                  'inline-flex h-8 items-center justify-center rounded-lg px-2 text-[12.5px] font-medium tabular-nums transition-all cursor-pointer',
                  pageBtnMinWidth,
                  isActive
                    ? 'aui-btn-primary'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)]'
                )}
              >
                {token.toLocaleString()}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 text-[12px] font-medium text-[var(--text)]',
            'hover:bg-[var(--hover-bg)] transition-colors cursor-pointer',
            'disabled:opacity-40 disabled:pointer-events-none'
          )}
        >
          <span className="hidden md:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </nav>
    </div>
  );
};

interface ScalePreset {
  id: string;
  label: string;
  totalItems: number;
  initialPage: number;
}

const PRESETS: ScalePreset[] = [
  { id: 'standard', label: '1,240 rows', totalItems: 1240, initialPage: 3 },
  { id: 'massive', label: '100,000 rows (10k pages)', totalItems: 100000, initialPage: 4998 },
  { id: 'small', label: '48 rows', totalItems: 48, initialPage: 1 },
];

const AGENT_LABELS = ['planner-v2', 'code-synth', 'eval-judge', 'sec-audit', 'sql-runner'];
const STATUS_LABELS = ['Completed', 'Completed', 'Verified', 'Cached'];

export default function PaginationDemo() {
  const [presetId, setPresetId] = useState<string>('standard');
  const [totalItems, setTotalItems] = useState<number>(1240);
  const [page, setPage] = useState<number>(3);
  const [pageSize, setPageSize] = useState<number>(10);

  const selectPreset = (preset: ScalePreset) => {
    setPresetId(preset.id);
    setTotalItems(preset.totalItems);
    setPageSize(10);
    setPage(preset.initialPage);
  };

  const handlePageSizeChange = (nextSize: number) => {
    const firstVisibleIndex = (page - 1) * pageSize;
    const nextPage = Math.max(1, Math.floor(firstVisibleIndex / nextSize) + 1);
    setPageSize(nextSize);
    setPage(nextPage);
  };

  // Generate 3 preview rows for the current slice
  const previewRows = useMemo(() => {
    const start = (page - 1) * pageSize + 1;
    const count = Math.min(3, Math.max(0, totalItems - start + 1));
    return Array.from({ length: count }, (_, idx) => {
      const rowNum = start + idx;
      return {
        id: `run_${String(rowNum).padStart(6, '0')}`,
        agent: AGENT_LABELS[rowNum % AGENT_LABELS.length],
        status: STATUS_LABELS[rowNum % STATUS_LABELS.length],
        latencyMs: 140 + ((rowNum * 37) % 680),
      };
    });
  }, [page, pageSize, totalItems]);

  return (
    <div className="w-full max-w-[740px] mx-auto rounded-[var(--radius-panel)] bg-[var(--panel)] border border-[var(--panel-stroke)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text-muted)]">Dataset Scale</span>
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--muted-bg)] p-0.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => selectPreset(preset)}
              className={cn(
                'px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all cursor-pointer tabular-nums',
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

      {/* Mini live slice preview */}
      <div className="rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] overflow-hidden">
        <div className="grid grid-cols-4 px-3.5 py-2 border-b border-[var(--border)] bg-[var(--preview)] text-[11px] font-medium text-[var(--text-subtle)]">
          <span>Trace ID</span>
          <span>Agent</span>
          <span>Status</span>
          <span className="text-right">Duration</span>
        </div>
        <div className="divide-y divide-[var(--border)]">
          {previewRows.map((row) => (
            <div
              key={row.id}
              className="grid grid-cols-4 items-center px-3.5 py-2 text-[12px] hover:bg-[var(--hover-bg)] transition-colors"
            >
              <span className="font-mono text-[11.5px] text-[var(--text)] tabular-nums truncate">
                {row.id}
              </span>
              <span className="font-mono text-[11.5px] text-[var(--text-muted)] truncate">
                {row.agent}
              </span>
              <span>
                <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
                  {row.status}
                </span>
              </span>
              <span className="text-right font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                {row.latencyMs}ms
              </span>
            </div>
          ))}
        </div>
      </div>

      <Pagination
        totalItems={totalItems}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={handlePageSizeChange}
      />
    </div>
  );
}
