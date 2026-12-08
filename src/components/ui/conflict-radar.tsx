import React, { useState } from 'react';
import {
  GitBranch,
  GitMerge,
  AlertTriangle,
  Check,
  CheckCircle2,
  FileCode,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface RadarAgent {
  id: string;
  name: string;
  branch: string;
  variant: AgentMarkVariant;
  color: string;
}

export interface AgentFileEdit {
  lines: string;
  intent: string;
  additions: number;
  deletions: number;
}

export interface RadarFileRow {
  path: string;
  edits: Record<string, AgentFileEdit | undefined>;
}

export interface ConflictRadarProps {
  agents: RadarAgent[];
  files: RadarFileRow[];
  onMergeAll?: (resolutions: Record<string, string>) => void;
  className?: string;
}

const DEMO_AGENTS: RadarAgent[] = [
  {
    id: 'a-pkce',
    name: 'Auth Agent',
    branch: 'feat/pkce-flow',
    variant: 'shield',
    color: '#1d93d2',
  },
  {
    id: 'a-cache',
    name: 'Perf Agent',
    branch: 'perf/token-cache',
    variant: 'spark',
    color: '#8b5cf6',
  },
  {
    id: 'a-fix',
    name: 'Fix Agent',
    branch: 'fix/session-race',
    variant: 'code',
    color: '#059669',
  },
];

const DEMO_FILES: RadarFileRow[] = [
  {
    path: 'src/auth/session.ts',
    edits: {
      'a-pkce': {
        lines: 'L38–L74',
        intent: 'Replaces implicit cookie refresh with PKCE code verifier checks on session hydrate.',
        additions: 46,
        deletions: 18,
      },
      'a-fix': {
        lines: 'L42–L68',
        intent: 'Adds an in-flight mutex promise so parallel tabs share a single refresh request.',
        additions: 29,
        deletions: 11,
      },
    },
  },
  {
    path: 'src/api/middleware.ts',
    edits: {
      'a-pkce': {
        lines: 'L12–L31',
        intent: 'Validates X-PKCE-State header and rejects replayed authorization nonces.',
        additions: 24,
        deletions: 4,
      },
      'a-cache': {
        lines: 'L15–L39',
        intent: 'Introduces a 30s LRU token verification cache to cut Redis round-trips by 82%.',
        additions: 37,
        deletions: 9,
      },
      'a-fix': {
        lines: 'L22–L35',
        intent: 'Propagates AbortSignal down to token lookup so cancelled requests exit cleanly.',
        additions: 14,
        deletions: 6,
      },
    },
  },
  {
    path: 'src/db/tokens.ts',
    edits: {
      'a-cache': {
        lines: 'L88–L114',
        intent: 'Batches token expiry lookups with a single MGET pipeline call.',
        additions: 28,
        deletions: 12,
      },
    },
  },
  {
    path: 'src/types/session.ts',
    edits: {
      'a-pkce': {
        lines: 'L4–L19',
        intent: 'Adds optional codeChallenge and verifierIssuedAt fields to SessionPayload.',
        additions: 11,
        deletions: 2,
      },
      'a-cache': {
        lines: 'L6–L21',
        intent: 'Adds cacheTtlMs and cachedAt metadata fields to SessionPayload.',
        additions: 9,
        deletions: 1,
      },
    },
  },
];

export const ConflictRadar: React.FC<ConflictRadarProps> = ({
  agents,
  files,
  onMergeAll,
  className,
}) => {
  const conflictedFiles = files.filter(
    (f) => Object.values(f.edits).filter(Boolean).length > 1
  );

  const [selectedCell, setSelectedCell] = useState<{
    path: string;
    agentId: string;
  }>({
    path: conflictedFiles[0]?.path ?? files[0]?.path ?? '',
    agentId: Object.keys(conflictedFiles[0]?.edits ?? {})[0] ?? agents[0]?.id ?? '',
  });

  const [resolutions, setResolutions] = useState<Record<string, string>>({});
  const [merged, setMerged] = useState(false);

  const resolvedCount = conflictedFiles.filter((f) => Boolean(resolutions[f.path])).length;
  const allSettled = resolvedCount === conflictedFiles.length;

  const selectedRow = files.find((f) => f.path === selectedCell.path);
  const collidingAgentIds = selectedRow
    ? agents.filter((a) => Boolean(selectedRow.edits[a.id])).map((a) => a.id)
    : [];
  const isSelectedConflicted = collidingAgentIds.length > 1;

  const pickWinner = (path: string, agentId: string) => {
    setMerged(false);
    setResolutions((prev) => ({ ...prev, [path]: agentId }));
  };

  const handleMergeAll = () => {
    if (!allSettled) return;
    setMerged(true);
    onMergeAll?.(resolutions);
  };

  const handleReset = () => {
    setResolutions({});
    setMerged(false);
  };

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
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 border border-amber-500/20">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
              Conflict Radar
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {agents.length} parallel branches · {resolvedCount}/{conflictedFiles.length} file
              conflicts settled
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {Object.keys(resolutions).length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              title="Reset resolutions"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            disabled={!allSettled || merged}
            onClick={handleMergeAll}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all',
              merged
                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 cursor-default'
                : allSettled
                  ? 'aui-btn-primary cursor-pointer'
                  : 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] cursor-not-allowed'
            )}
          >
            {merged ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Merged all
              </>
            ) : (
              <>
                <GitMerge className="h-3.5 w-3.5" />
                Merge all
              </>
            )}
          </button>
        </div>
      </div>

      {/* Merged confirmation banner */}
      {merged && (
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-emerald-500/10 px-4 py-2 text-[12px] text-emerald-700 dark:text-emerald-400 animate-aui-fade-up">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            All {agents.length} agent branches merged cleanly into main with chosen file strategies.
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="text-[11px] font-medium underline underline-offset-2 cursor-pointer"
          >
            Reset
          </button>
        </div>
      )}

      {/* Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--preview)]">
              <th className="py-2.5 pl-4 pr-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                File
              </th>
              {agents.map((agent) => (
                <th key={agent.id} className="px-2.5 py-2 text-center">
                  <div className="inline-flex flex-col items-center gap-0.5">
                    <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--text)]">
                      <AgentPixelMark variant={agent.variant} color={agent.color} size={13} />
                      <span>{agent.name}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-subtle)]">
                      <GitBranch className="h-2.5 w-2.5" />
                      {agent.branch}
                    </span>
                  </div>
                </th>
              ))}
              <th className="py-2.5 pl-2 pr-4 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {files.map((row) => {
              const editCount = agents.filter((a) => Boolean(row.edits[a.id])).length;
              const isConflict = editCount > 1;
              const winnerId = resolutions[row.path];
              const isRowSelected = selectedCell.path === row.path;

              return (
                <tr
                  key={row.path}
                  className={cn(
                    'transition-colors',
                    isRowSelected ? 'bg-[var(--card)]' : 'hover:bg-[var(--hover-bg)]/50'
                  )}
                >
                  <td className="py-2.5 pl-4 pr-3">
                    <button
                      type="button"
                      onClick={() => {
                        const firstEditor = agents.find((a) => Boolean(row.edits[a.id]));
                        if (firstEditor) {
                          setSelectedCell({ path: row.path, agentId: firstEditor.id });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-left font-mono text-[11.5px] font-medium text-[var(--text)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      <FileCode className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
                      <span className="truncate">{row.path}</span>
                    </button>
                  </td>

                  {agents.map((agent) => {
                    const edit = row.edits[agent.id];
                    if (!edit) {
                      return (
                        <td key={agent.id} className="px-2 py-2 text-center">
                          <span className="inline-block h-1.5 w-4 rounded-full bg-[var(--border)]" />
                        </td>
                      );
                    }

                    const isWinner = winnerId === agent.id;
                    const isDropped = Boolean(winnerId) && !isWinner;
                    const isFocused =
                      selectedCell.path === row.path && selectedCell.agentId === agent.id;

                    return (
                      <td key={agent.id} className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedCell({ path: row.path, agentId: agent.id })}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10.5px] font-medium transition-all tabular-nums cursor-pointer',
                            isWinner
                              ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                              : isDropped
                                ? 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] line-through opacity-60'
                                : isConflict
                                  ? 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20'
                                  : 'border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]',
                            isFocused && 'ring-2 ring-[var(--accent)]/40 ring-offset-1 ring-offset-[var(--panel)]'
                          )}
                        >
                          {isWinner ? (
                            <Check className="h-3 w-3" />
                          ) : isConflict ? (
                            <AlertTriangle className="h-2.5 w-2.5" />
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                          )}
                          <span>{edit.lines}</span>
                        </button>
                      </td>
                    );
                  })}

                  <td className="py-2.5 pl-2 pr-4 text-right">
                    {!isConflict ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                        Clean
                      </span>
                    ) : winnerId ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                        <Check className="h-3 w-3" />
                        Settled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10.5px] font-medium text-rose-700 dark:text-rose-400 tabular-nums">
                        {editCount} collide
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Selected File Strategy Inspector */}
      {selectedRow && (
        <div className="border-t border-[var(--border)] bg-[var(--card)] p-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[12px] font-semibold text-[var(--text)]">
                {selectedRow.path}
              </span>
              {isSelectedConflicted ? (
                <span className="text-[11px] text-[var(--text-muted)]">
                  Pick the winning agent strategy for this file
                </span>
              ) : (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  No overlap · auto-merges cleanly
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {collidingAgentIds.map((agentId) => {
              const agent = agents.find((a) => a.id === agentId);
              const edit = selectedRow.edits[agentId];
              if (!agent || !edit) return null;

              const isWinner = resolutions[selectedRow.path] === agentId;
              const isHighlighted = selectedCell.agentId === agentId;

              return (
                <div
                  key={agentId}
                  onClick={() => setSelectedCell({ path: selectedRow.path, agentId })}
                  className={cn(
                    'flex flex-col justify-between rounded-[var(--radius-preview)] border p-2.5 transition-all cursor-pointer',
                    isWinner
                      ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                      : isHighlighted
                        ? 'border-[var(--accent)]/45 bg-[var(--preview)]'
                        : 'border-[var(--border)] bg-[var(--preview)]/60 hover:border-[var(--text-subtle)]'
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <AgentPixelMark variant={agent.variant} color={agent.color} size={13} />
                        <span className="text-[12px] font-semibold text-[var(--text)]">
                          {agent.name}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] tabular-nums text-[var(--text-subtle)]">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          +{edit.additions}
                        </span>{' '}
                        <span className="text-rose-600 dark:text-rose-400">-{edit.deletions}</span>
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--text-muted)]">
                      {edit.intent}
                    </p>
                  </div>

                  {isSelectedConflicted && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        pickWinner(selectedRow.path, agentId);
                      }}
                      className={cn(
                        'mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                        isWinner
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:border-[var(--accent)]/50 hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
                      )}
                    >
                      {isWinner ? (
                        <>
                          <Check className="h-3 w-3" />
                          Selected winner
                        </>
                      ) : (
                        'Pick this strategy'
                      )}
                    </button>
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

export default function ConflictRadarDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <ConflictRadar agents={DEMO_AGENTS} files={DEMO_FILES} />
    </div>
  );
}
