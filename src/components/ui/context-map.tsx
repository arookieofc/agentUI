import React, { useState, useMemo } from 'react';
import {
  Plus,
  Minimize2,
  RotateCcw,
  FilePlus2,
  Layers,
} from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';

export interface ContextMapBlock {
  id: string;
  label: string;
  tokens: number;
  color: string;
  softBg: string;
  border: string;
  description: string;
}

export interface ContextMapProps {
  maxTokens?: number;
  className?: string;
}

interface LayoutRect {
  block: ContextMapBlock;
  x: number;
  y: number;
  w: number;
  h: number;
}

// Binary slice-and-dice proportional treemap (deterministic, smooth transitions)
function computeTreemap(
  items: ContextMapBlock[],
  x: number,
  y: number,
  w: number,
  h: number
): LayoutRect[] {
  const valid = items.filter((i) => i.tokens > 0);
  if (valid.length === 0) return [];
  if (valid.length === 1) {
    return [{ block: valid[0], x, y, w, h }];
  }

  const total = valid.reduce((sum, i) => sum + i.tokens, 0);
  const half = total / 2;
  let running = 0;
  let splitIdx = 1;
  for (let i = 0; i < valid.length - 1; i++) {
    running += valid[i].tokens;
    splitIdx = i + 1;
    if (running >= half) break;
  }

  const first = valid.slice(0, splitIdx);
  const second = valid.slice(splitIdx);
  const firstRatio = first.reduce((s, i) => s + i.tokens, 0) / total;

  if (w >= h) {
    const w1 = w * firstRatio;
    return [
      ...computeTreemap(first, x, y, w1, h),
      ...computeTreemap(second, x + w1, y, w - w1, h),
    ];
  } else {
    const h1 = h * firstRatio;
    return [
      ...computeTreemap(first, x, y, w, h1),
      ...computeTreemap(second, x, y + h1, w, h - h1),
    ];
  }
}

interface MapState {
  system: number;
  tools: number;
  memory: number;
  files: number;
  oldTurns: number;
  recentTurns: number;
  turnCount: number;
  fileCount: number;
}

const INITIAL_STATE: MapState = {
  system: 9_400,
  tools: 14_200,
  memory: 8_600,
  files: 24_800,
  oldTurns: 36_400,
  recentTurns: 15_200,
  turnCount: 16,
  fileCount: 4,
};

export const ContextMap: React.FC<ContextMapProps> = ({
  maxTokens = 128_000,
  className,
}) => {
  const [state, setState] = useState<MapState>(INITIAL_STATE);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const used =
    state.system +
    state.tools +
    state.memory +
    state.files +
    state.oldTurns +
    state.recentTurns;
  const free = Math.max(0, maxTokens - used);

  const blocks: ContextMapBlock[] = useMemo(
    () => [
      {
        id: 'old-turns',
        label: 'Old Chat Turns',
        tokens: state.oldTurns,
        color: '#dd0674',
        softBg: 'rgba(221, 6, 116, 0.14)',
        border: 'rgba(221, 6, 116, 0.36)',
        description: `${Math.max(1, state.turnCount - 3)} earlier turns eligible for summarization`,
      },
      {
        id: 'files',
        label: 'Files',
        tokens: state.files,
        color: '#d97706',
        softBg: 'rgba(217, 119, 6, 0.14)',
        border: 'rgba(217, 119, 6, 0.36)',
        description: `${state.fileCount} pinned source files loaded in full`,
      },
      {
        id: 'recent-turns',
        label: 'Recent Chat',
        tokens: state.recentTurns,
        color: '#1d93d2',
        softBg: 'rgba(29, 147, 210, 0.16)',
        border: 'rgba(29, 147, 210, 0.42)',
        description: 'Last 3 turns kept verbatim for immediate reasoning',
      },
      {
        id: 'tools',
        label: 'Tools',
        tokens: state.tools,
        color: '#8b5cf6',
        softBg: 'rgba(139, 92, 246, 0.14)',
        border: 'rgba(139, 92, 246, 0.36)',
        description: '18 MCP tool JSON schemas & parameter descriptions',
      },
      {
        id: 'system',
        label: 'System Prompt',
        tokens: state.system,
        color: '#64748b',
        softBg: 'rgba(100, 116, 139, 0.14)',
        border: 'rgba(100, 116, 139, 0.36)',
        description: 'Core behavioral rules, safety policy, and coding style',
      },
      {
        id: 'memory',
        label: 'Memory',
        tokens: state.memory,
        color: '#059669',
        softBg: 'rgba(5, 150, 105, 0.14)',
        border: 'rgba(5, 150, 105, 0.36)',
        description: 'Retrieved workspace facts & user preferences',
      },
      {
        id: 'free',
        label: 'Free Headroom',
        tokens: free,
        color: '#737373',
        softBg: 'var(--preview)',
        border: 'var(--border)',
        description: 'Available space before next auto-compaction trigger',
      },
    ],
    [state, free]
  );

  const rects = useMemo(() => computeTreemap(blocks, 0, 0, 100, 100), [blocks]);

  const activeBlock =
    blocks.find((b) => b.id === hoveredId) ??
    blocks.find((b) => b.id === 'old-turns') ??
    blocks[0];

  const handleAddTurn = () => {
    setState((prev) => {
      const nextUsed =
        prev.system + prev.tools + prev.memory + prev.files + prev.oldTurns + prev.recentTurns;
      if (nextUsed + 6_400 > maxTokens) return prev;
      return {
        ...prev,
        oldTurns: prev.oldTurns + 4_200,
        recentTurns: prev.recentTurns + 2_200,
        turnCount: prev.turnCount + 1,
      };
    });
  };

  const handleAttachFile = () => {
    setState((prev) => {
      const nextUsed =
        prev.system + prev.tools + prev.memory + prev.files + prev.oldTurns + prev.recentTurns;
      if (nextUsed + 7_500 > maxTokens) return prev;
      return {
        ...prev,
        files: prev.files + 7_500,
        fileCount: prev.fileCount + 1,
      };
    });
  };

  const handleCompactOld = () => {
    setState((prev) => ({
      ...prev,
      oldTurns: Math.min(prev.oldTurns, 2_800),
    }));
  };

  const handleReset = () => {
    setState(INITIAL_STATE);
    setHoveredId(null);
  };

  const usedPct = (used / maxTokens) * 100;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[var(--accent)]" />
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
              Context Map
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {formatCompactNumber(used)} / {formatCompactNumber(maxTokens)} tokens ({usedPct.toFixed(1)}% full)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={free < 6_400}
            onClick={handleAddTurn}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors',
              free >= 6_400
                ? 'border-[var(--border)] bg-[var(--preview)] text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer'
                : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] cursor-not-allowed'
            )}
          >
            <Plus className="h-3 w-3" />
            Add turn
          </button>

          <button
            type="button"
            disabled={free < 7_500}
            onClick={handleAttachFile}
            className={cn(
              'hidden sm:inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors',
              free >= 7_500
                ? 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer'
                : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] cursor-not-allowed'
            )}
          >
            <FilePlus2 className="h-3 w-3" />
            Add file
          </button>

          <button
            type="button"
            disabled={state.oldTurns <= 2_800}
            onClick={handleCompactOld}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition-all',
              state.oldTurns > 2_800
                ? 'aui-btn-primary cursor-pointer'
                : 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] cursor-not-allowed'
            )}
          >
            <Minimize2 className="h-3 w-3" />
            Compact old turns
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset map"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Living Proportional Treemap */}
      <div className="p-4 space-y-3">
        <div
          className="relative w-full h-[250px] rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] overflow-hidden"
          onMouseLeave={() => setHoveredId(null)}
        >
          {rects.map(({ block, x, y, w, h }) => {
            const share = (block.tokens / maxTokens) * 100;
            const isHovered = hoveredId === block.id;
            const isDimmed = hoveredId !== null && !isHovered;
            const isCompactTile = w < 18 || h < 22;
            const isFree = block.id === 'free';

            return (
              <div
                key={block.id}
                onMouseEnter={() => setHoveredId(block.id)}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: `${w}%`,
                  height: `${h}%`,
                }}
                className="absolute p-[3px] transition-all duration-300 ease-out"
              >
                <div
                  style={{
                    backgroundColor: block.softBg,
                    borderColor: isHovered ? block.color : block.border,
                  }}
                  className={cn(
                    'flex h-full w-full flex-col justify-between rounded-[8px] border p-2 overflow-hidden transition-all duration-200',
                    isFree && 'border-dashed',
                    isDimmed && 'opacity-55',
                    isHovered && 'shadow-sm'
                  )}
                >
                  <div className="flex items-start justify-between gap-1 min-w-0">
                    <span
                      className={cn(
                        'truncate font-semibold leading-tight',
                        isCompactTile ? 'text-[10px]' : 'text-[11.5px]',
                        isFree ? 'text-[var(--text-muted)]' : 'text-[var(--text)]'
                      )}
                    >
                      {block.label}
                    </span>
                    {!isCompactTile && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full mt-0.5"
                        style={{ backgroundColor: block.color }}
                      />
                    )}
                  </div>

                  {h >= 16 && (
                    <div className="flex items-baseline justify-between gap-1 font-mono tabular-nums">
                      <span
                        className={cn(
                          'font-semibold',
                          isCompactTile ? 'text-[10px]' : 'text-[12px]'
                        )}
                        style={{ color: isFree ? 'var(--text-muted)' : block.color }}
                      >
                        {formatCompactNumber(block.tokens)}
                      </span>
                      {w >= 16 && (
                        <span className="text-[10px] text-[var(--text-subtle)]">
                          {share.toFixed(1)}%
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Live hover & percentage readout bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-[12px]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: activeBlock.color }}
            />
            <span className="font-semibold text-[var(--text)]">{activeBlock.label}</span>
            <span className="hidden sm:inline text-[var(--text-subtle)]">·</span>
            <span className="truncate text-[11.5px] text-[var(--text-muted)]">
              {activeBlock.description}
            </span>
          </div>
          <div className="shrink-0 flex items-center gap-2 font-mono text-[11.5px] tabular-nums">
            <span className="font-semibold text-[var(--text)]">
              {formatCompactNumber(activeBlock.tokens)} tok
            </span>
            <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-muted)]">
              {((activeBlock.tokens / maxTokens) * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ContextMapDemo() {
  return (
    <div className="w-full max-w-[700px] mx-auto">
      <ContextMap />
    </div>
  );
}
