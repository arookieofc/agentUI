import React, { useEffect, useMemo, useState } from 'react';
import { FileCode, Pause, Play, RotateCcw } from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface RepoFileNode {
  id: string;
  name: string;
  dir: string;
  lines: number;
  lang: string;
}

export interface CodingAgent {
  id: string;
  name: string;
  variant: AgentMarkVariant;
  color: string;
  route: string[];
  actions: string[];
}

export interface RepoMapProps {
  repoName?: string;
  files: RepoFileNode[];
  agents: CodingAgent[];
  className?: string;
}

interface LayoutRect {
  file: RepoFileNode;
  x: number;
  y: number;
  w: number;
  h: number;
}

const DEFAULT_FILES: RepoFileNode[] = [
  { id: 'f1', name: 'engine.ts', dir: 'src/core', lines: 920, lang: 'TS' },
  { id: 'f2', name: 'scheduler.ts', dir: 'src/core', lines: 680, lang: 'TS' },
  { id: 'f3', name: 'router.ts', dir: 'src/api', lines: 560, lang: 'TS' },
  { id: 'f4', name: 'canvas.tsx', dir: 'src/ui', lines: 510, lang: 'TSX' },
  { id: 'f5', name: 'webhooks.ts', dir: 'src/api', lines: 430, lang: 'TS' },
  { id: 'f6', name: 'inspector.tsx', dir: 'src/ui', lines: 380, lang: 'TSX' },
  { id: 'f7', name: 'auth.ts', dir: 'src/api', lines: 340, lang: 'TS' },
  { id: 'f8', name: 'ledger.sql', dir: 'db/migrations', lines: 310, lang: 'SQL' },
  { id: 'f9', name: 'store.ts', dir: 'src/state', lines: 290, lang: 'TS' },
  { id: 'f10', name: 'engine.test.ts', dir: 'tests', lines: 260, lang: 'TEST' },
  { id: 'f11', name: 'tokens.css', dir: 'src/ui', lines: 210, lang: 'CSS' },
  { id: 'f12', name: 'utils.ts', dir: 'src/lib', lines: 180, lang: 'TS' },
];

const DEFAULT_AGENTS: CodingAgent[] = [
  {
    id: 'a1',
    name: 'Architect',
    variant: 'orbit',
    color: '#1d93d2',
    route: ['f1', 'f2', 'f3', 'f5', 'f9', 'f1'],
    actions: ['Tracing dependency graph', 'Updating queue lock', 'Checking API schema', 'Patching retry guard', 'Syncing state types', 'Verifying core exports'],
  },
  {
    id: 'a2',
    name: 'UI Craft',
    variant: 'spark',
    color: '#8b5cf6',
    route: ['f4', 'f6', 'f11', 'f12', 'f4'],
    actions: ['Optimizing canvas paint', 'Refining inspector panel', 'Tuning CSS tokens', 'Extracting format helper', 'Auditing dark contrast'],
  },
  {
    id: 'a3',
    name: 'Verifier',
    variant: 'shield',
    color: '#10b981',
    route: ['f10', 'f8', 'f7', 'f5', 'f10'],
    actions: ['Running engine unit suite', 'Validating SQL migration', 'Auditing JWT middleware', 'Simulating replay storm', 'All 48 assertions passing'],
  },
];

/** Deterministic binary slice-and-dice proportional treemap */
function computeTreemap(
  items: RepoFileNode[],
  x: number,
  y: number,
  w: number,
  h: number
): LayoutRect[] {
  if (items.length === 0) return [];
  if (items.length === 1) {
    return [{ file: items[0], x, y, w, h }];
  }

  const total = items.reduce((sum, it) => sum + it.lines, 0);
  let acc = 0;
  let splitIndex = 1;
  for (let i = 0; i < items.length - 1; i++) {
    acc += items[i].lines;
    splitIndex = i + 1;
    if (acc >= total * 0.46) break;
  }

  const leftItems = items.slice(0, splitIndex);
  const rightItems = items.slice(splitIndex);
  const leftSum = leftItems.reduce((s, it) => s + it.lines, 0);
  const ratio = total > 0 ? leftSum / total : 0.5;

  if (w >= h) {
    const leftW = w * ratio;
    return [
      ...computeTreemap(leftItems, x, y, leftW, h),
      ...computeTreemap(rightItems, x + leftW, y, w - leftW, h),
    ];
  } else {
    const topH = h * ratio;
    return [
      ...computeTreemap(leftItems, x, y, w, topH),
      ...computeTreemap(rightItems, x, y + topH, w, h - topH),
    ];
  }
}

export const RepoMap: React.FC<RepoMapProps> = ({
  repoName = 'acme/agent-runtime',
  files,
  agents,
  className,
}) => {
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [touchedMap, setTouchedMap] = useState<Record<string, { color: string; diff: string }>>({
    f1: { color: '#1d93d2', diff: '+18 -4' },
    f4: { color: '#8b5cf6', diff: '+9 -2' },
    f10: { color: '#10b981', diff: '+24 -0' },
  });

  const sortedFiles = useMemo(() => [...files].sort((a, b) => b.lines - a.lines), [files]);
  const totalLines = useMemo(() => files.reduce((s, f) => s + f.lines, 0), [files]);

  const rects = useMemo(() => computeTreemap(sortedFiles, 0, 0, 100, 100), [sortedFiles]);
  const rectById = useMemo(() => {
    const map = new Map<string, LayoutRect>();
    for (const r of rects) map.set(r.file.id, r);
    return map;
  }, [rects]);

  const agentStates = useMemo(() => {
    return agents.map((agent, idx) => {
      const stepIndex = (tick + idx) % agent.route.length;
      const fileId = agent.route[stepIndex];
      const action = agent.actions[stepIndex % agent.actions.length];
      return { agent, fileId, action };
    });
  }, [agents, tick]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTick((prev) => {
        const next = prev + 1;
        setTouchedMap((curr) => {
          const updated = { ...curr };
          agents.forEach((agent, idx) => {
            const fId = agent.route[(next + idx) % agent.route.length];
            const adds = 4 + ((next * 7 + idx * 11) % 28);
            const dels = (next * 3 + idx * 5) % 9;
            updated[fId] = { color: agent.color, diff: `+${adds} -${dels}` };
          });
          return updated;
        });
        return next;
      });
    }, 1850);
    return () => window.clearInterval(id);
  }, [playing, agents]);

  const activeFileMap = useMemo(() => {
    const map = new Map<string, CodingAgent>();
    for (const st of agentStates) {
      map.set(st.fileId, st.agent);
    }
    return map;
  }, [agentStates]);

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? null;

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode className="h-4 w-4 text-[#1d93d2] shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-mono text-[12.5px] font-semibold text-[var(--text)]">
                {repoName}
              </span>
              <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                {files.length} files · {formatCompactNumber(totalLines)} LOC
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTick(0);
              setSelectedFileId(null);
            }}
            aria-label="Reset traversal"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Treemap Canvas */}
      <div className="relative p-3 bg-[var(--preview)]">
        <div className="relative w-full aspect-[16/9] min-h-[240px] rounded-[10px] overflow-hidden">
          {rects.map(({ file, x, y, w, h }) => {
            const activeAgent = activeFileMap.get(file.id);
            const touched = touchedMap[file.id];
            const isSelected = selectedFileId === file.id;
            const showMeta = w > 17 && h > 22;

            return (
              <button
                key={file.id}
                type="button"
                onClick={() =>
                  setSelectedFileId((cur) => (cur === file.id ? null : file.id))
                }
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: `${w}%`,
                  height: `${h}%`,
                }}
                className="group absolute p-[2.5px] text-left cursor-pointer focus:outline-none"
              >
                <div
                  style={{
                    borderColor: activeAgent
                      ? activeAgent.color
                      : isSelected
                        ? 'var(--text)'
                        : touched
                          ? `${touched.color}55`
                          : 'var(--border)',
                    backgroundColor: activeAgent
                      ? `${activeAgent.color}1c`
                      : touched
                        ? `${touched.color}0a`
                        : 'var(--card)',
                    boxShadow: activeAgent
                      ? `0 0 0 1px ${activeAgent.color}44, inset 0 0 18px ${activeAgent.color}14`
                      : undefined,
                  }}
                  className={cn(
                    'relative flex h-full w-full flex-col justify-between rounded-[7px] border p-2 transition-all duration-500 overflow-hidden',
                    !activeAgent && 'group-hover:border-[var(--text-subtle)]'
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          'truncate font-mono text-[10.5px] font-medium transition-colors',
                          activeAgent ? 'text-[var(--text)]' : 'text-[var(--text)]/90'
                        )}
                      >
                        {file.name}
                      </span>
                      {activeAgent && (
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full animate-pulse"
                          style={{ backgroundColor: activeAgent.color }}
                        />
                      )}
                    </div>
                    {showMeta && (
                      <div className="truncate font-mono text-[9.5px] text-[var(--text-subtle)]">
                        {file.dir}
                      </div>
                    )}
                  </div>

                  <div className="flex items-end justify-between gap-1">
                    <span className="font-mono text-[9.5px] text-[var(--text-muted)] tabular-nums">
                      {file.lines}L
                    </span>
                    {touched && showMeta && (
                      <span
                        className="rounded px-1 py-0.5 font-mono text-[9px] font-medium tabular-nums"
                        style={{
                          color: touched.color,
                          backgroundColor: `${touched.color}18`,
                        }}
                      >
                        {touched.diff}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Animated Hopping Agent Pixel Marks */}
          {agentStates.map(({ agent, fileId }) => {
            const target = rectById.get(fileId);
            if (!target) return null;
            const cx = target.x + target.w * 0.72;
            const cy = target.y + target.h * 0.52;

            return (
              <div
                key={agent.id}
                style={{
                  left: `${cx}%`,
                  top: `${cy}%`,
                  transition:
                    'left 680ms cubic-bezier(0.22, 1, 0.36, 1), top 680ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20"
              >
                <div
                  style={{
                    borderColor: agent.color,
                    boxShadow: `0 4px 14px -2px ${agent.color}55`,
                  }}
                  className="flex items-center gap-1 rounded-full border bg-[var(--card)]/95 px-1.5 py-1 backdrop-blur-sm"
                >
                  <AgentPixelMark
                    variant={agent.variant}
                    color={agent.color}
                    size={13}
                    active={playing}
                  />
                  <span
                    className="hidden sm:inline text-[9.5px] font-semibold leading-none pr-0.5"
                    style={{ color: agent.color }}
                  >
                    {agent.name}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected File Inspector Pill */}
        {selectedFile && (
          <div className="animate-aui-fade-up mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-[11.5px]">
            <div className="flex items-center gap-2 font-mono">
              <span className="font-semibold text-[var(--text)]">
                {selectedFile.dir}/{selectedFile.name}
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                {selectedFile.lang}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[var(--text-muted)] tabular-nums">
              <span>{selectedFile.lines} lines ({((selectedFile.lines / totalLines) * 100).toFixed(1)}% of repo)</span>
              {touchedMap[selectedFile.id] && (
                <span
                  className="font-mono font-medium"
                  style={{ color: touchedMap[selectedFile.id].color }}
                >
                  {touchedMap[selectedFile.id].diff}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live Agent Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] border-t border-[var(--border)] bg-[var(--card)]">
        {agentStates.map(({ agent, fileId, action }) => {
          const currentFile = files.find((f) => f.id === fileId);
          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => setSelectedFileId(fileId)}
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)]">
                <AgentPixelMark
                  variant={agent.variant}
                  color={agent.color}
                  size={13}
                  active={playing}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11.5px] font-semibold text-[var(--text)]">
                    {agent.name}
                  </span>
                  <span
                    className="truncate font-mono text-[10px] font-medium"
                    style={{ color: agent.color }}
                  >
                    {currentFile?.name}
                  </span>
                </div>
                <p className="truncate text-[10.5px] text-[var(--text-muted)]">{action}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default function RepoMapDemo() {
  return <RepoMap files={DEFAULT_FILES} agents={DEFAULT_AGENTS} />;
}
