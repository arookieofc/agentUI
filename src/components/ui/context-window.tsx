import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Minimize2,
  RotateCcw,
  FileCode,
  Cpu,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type ContextSegmentKey = 'system' | 'tools' | 'files' | 'conversation' | 'free';

export interface AttachedContextFile {
  id: string;
  name: string;
  cells: number; // 1 cell = 1k tokens
}

export interface ContextWindowProps {
  totalCells?: number; // default 128 (16x8, 1 cell = 1k tokens)
  className?: string;
}

const INITIAL_FILES: AttachedContextFile[] = [
  { id: 'f-1', name: 'src/auth/oauth.ts', cells: 11 },
  { id: 'f-2', name: 'src/db/schema.prisma', cells: 9 },
  { id: 'f-3', name: 'docs/api-spec.yaml', cells: 14 },
];

const SEGMENT_META: Record<
  ContextSegmentKey,
  { label: string; color: string; dotClass: string }
> = {
  system: { label: 'System', color: '#64748b', dotClass: 'bg-slate-500' },
  tools: { label: 'Tools', color: '#8b5cf6', dotClass: 'bg-violet-500' },
  files: { label: 'Files', color: '#d97706', dotClass: 'bg-amber-500' },
  conversation: { label: 'Conversation', color: '#1d93d2', dotClass: 'bg-[#1d93d2]' },
  free: { label: 'Free', color: 'transparent', dotClass: 'bg-[var(--border)]' },
};

export const ContextWindow: React.FC<ContextWindowProps> = ({
  totalCells = 128,
  className,
}) => {
  const systemCells = 10;
  const toolCells = 14;

  const [files, setFiles] = useState<AttachedContextFile[]>(INITIAL_FILES);
  const [conversationCells, setConversationCells] = useState(52);
  const [hoveredSegment, setHoveredSegment] = useState<ContextSegmentKey | null>(null);
  const [shimmering, setShimmering] = useState(false);
  const [compactedOnce, setCompactedOnce] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const fileCells = files.reduce((sum, f) => sum + f.cells, 0);
  const usedCells = Math.min(totalCells, systemCells + toolCells + fileCells + conversationCells);
  const freeCells = Math.max(0, totalCells - usedCells);

  // Build flat 128-cell array (16 cols x 8 rows)
  const cells: Array<{ index: number; segment: ContextSegmentKey }> = [];
  for (let i = 0; i < totalCells; i++) {
    let segment: ContextSegmentKey = 'free';
    if (i < systemCells) segment = 'system';
    else if (i < systemCells + toolCells) segment = 'tools';
    else if (i < systemCells + toolCells + fileCells) segment = 'files';
    else if (i < systemCells + toolCells + fileCells + conversationCells) segment = 'conversation';
    cells.push({ index: i, segment });
  }

  const segmentCounts: Record<ContextSegmentKey, number> = {
    system: systemCells,
    tools: toolCells,
    files: fileCells,
    conversation: conversationCells,
    free: freeCells,
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleCompactConversation = () => {
    if (shimmering || conversationCells <= 14) return;
    setShimmering(true);
    timerRef.current = window.setTimeout(() => {
      setConversationCells(14);
      setShimmering(false);
      setCompactedOnce(true);
    }, 680);
  };

  const handleReset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setShimmering(false);
    setCompactedOnce(false);
    setFiles(INITIAL_FILES);
    setConversationCells(52);
    setHoveredSegment(null);
  };

  const pct = (usedCells / totalCells) * 100;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20">
            <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
          </div>
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
              Context Window
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {usedCells}k / {totalCells}k tokens · {pct.toFixed(1)}% · 1 cell = 1k
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={shimmering || conversationCells <= 14}
            onClick={handleCompactConversation}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-all',
              !shimmering && conversationCells > 14
                ? 'aui-btn-primary cursor-pointer'
                : 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] cursor-not-allowed'
            )}
          >
            <Minimize2 className="h-3 w-3" />
            {shimmering ? 'Compacting…' : 'Compact conversation'}
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset context window"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3.5">
        {/* 16x8 Dot/Cell Matrix Grid */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3.5">
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
            role="img"
            aria-label={`Context window matrix: ${usedCells}k of ${totalCells}k tokens used`}
          >
            {cells.map(({ index, segment }) => {
              const isFree = segment === 'free';
              const isHovered = hoveredSegment === segment;
              const isDimmed = hoveredSegment !== null && !isHovered;
              const isConvShimmer = shimmering && segment === 'conversation';

              return (
                <div
                  key={index}
                  onMouseEnter={() => setHoveredSegment(segment)}
                  onMouseLeave={() => setHoveredSegment(null)}
                  style={{
                    backgroundColor: isFree ? undefined : SEGMENT_META[segment].color,
                    animationDelay: isConvShimmer ? `${(index % 16) * 28}ms` : undefined,
                  }}
                  className={cn(
                    'aspect-square w-full rounded-[4px] transition-all duration-200',
                    isFree
                      ? 'bg-[var(--muted-bg)] border border-[var(--border)]/70'
                      : 'shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
                    isHovered && !isFree && 'scale-110 ring-2 ring-[var(--text)]/20 z-10',
                    isHovered && isFree && 'border-[var(--text-subtle)] scale-105',
                    isDimmed && 'opacity-20',
                    isConvShimmer && 'animate-pulse scale-90 opacity-60'
                  )}
                  title={`${SEGMENT_META[segment].label} · Cell ${index + 1} (${segmentCounts[segment]}k)`}
                />
              );
            })}
          </div>

          {/* Interactive Legend */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['system', 'tools', 'files', 'conversation', 'free'] as ContextSegmentKey[]).map(
                (key) => {
                  const meta = SEGMENT_META[key];
                  const active = hoveredSegment === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onMouseEnter={() => setHoveredSegment(key)}
                      onMouseLeave={() => setHoveredSegment(null)}
                      onFocus={() => setHoveredSegment(key)}
                      onBlur={() => setHoveredSegment(null)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition-colors cursor-pointer',
                        active
                          ? 'border-[var(--text-subtle)] bg-[var(--hover-bg)] text-[var(--text)] font-medium'
                          : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)]'
                      )}
                    >
                      <span className={cn('h-2 w-2 rounded-[2px]', meta.dotClass)} />
                      <span>{meta.label}</span>
                      <span className="font-mono text-[10.5px] tabular-nums text-[var(--text-subtle)]">
                        {segmentCounts[key]}k
                      </span>
                    </button>
                  );
                }
              )}
            </div>
            {compactedOnce && (
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                38k freed
              </span>
            )}
          </div>
        </div>

        {/* Attached Files with removable × chips */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="font-medium">
              Attached files ({files.length}) · click × to free cells
            </span>
            <span className="font-mono tabular-nums text-[var(--text-subtle)]">
              {fileCells}k tokens
            </span>
          </div>

          {files.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border)] px-3 py-2 text-[11.5px] text-[var(--text-subtle)]">
              All attached files removed — {freeCells}k tokens available.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {files.map((file) => (
                <div
                  key={file.id}
                  onMouseEnter={() => setHoveredSegment('files')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/[0.07] pl-2.5 pr-1.5 py-1 text-[11.5px]"
                >
                  <FileCode className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="font-mono text-[var(--text)]">{file.name}</span>
                  <span className="font-mono text-[10.5px] tabular-nums text-amber-700 dark:text-amber-400">
                    {file.cells}k
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFile(file.id)}
                    aria-label={`Remove ${file.name}`}
                    className="ml-0.5 flex h-4 w-4 items-center justify-center rounded hover:bg-amber-500/20 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function ContextWindowDemo() {
  return (
    <div className="w-full max-w-[660px] mx-auto">
      <ContextWindow />
    </div>
  );
}
