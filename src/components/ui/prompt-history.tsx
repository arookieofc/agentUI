import React, { useMemo, useState } from 'react';
import {
  GitBranch,
  Edit3,
  Check,
  X,
  User,
  CornerDownRight,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface PromptTurn {
  id: string;
  parentId: string | null;
  branchId: string;
  branchLabel: string;
  prompt: string;
  reply: string;
  timestamp: string;
  tokens: number;
}

export interface PromptHistoryProps {
  initialTurns?: PromptTurn[];
  className?: string;
}

const INITIAL_TURNS: PromptTurn[] = [
  {
    id: 'p1',
    parentId: null,
    branchId: 'main',
    branchLabel: 'main',
    prompt: 'Draft a migration plan to add idempotency keys to webhook_events.',
    reply: 'Proposed a 2-phase migration: nullable column + concurrent unique index, then NOT NULL backfill.',
    timestamp: '14:02',
    tokens: 318,
  },
  {
    id: 'p2',
    parentId: 'p1',
    branchId: 'main',
    branchLabel: 'main',
    prompt: 'Use Redis TTL for 1 hour so we avoid touching Postgres schema.',
    reply: 'Switched design to Redis SETNX with 3600s TTL; noted caveat around Redis eviction under memory pressure.',
    timestamp: '14:04',
    tokens: 284,
  },
  {
    id: 'p3',
    parentId: 'p2',
    branchId: 'main',
    branchLabel: 'main',
    prompt: 'Write the Node worker middleware using ioredis.',
    reply: 'Generated withIdempotency() wrapper using SET key value NX EX 3600 and 409 replay handling.',
    timestamp: '14:06',
    tokens: 462,
  },
  {
    id: 'p2-b',
    parentId: 'p1',
    branchId: 'pg-acid',
    branchLabel: 'pg-acid',
    prompt: 'Keep it strictly ACID in Postgres with a 24h partial index instead.',
    reply: 'Updated to transactional INSERT ... ON CONFLICT DO NOTHING returning cached HTTP status + JSON body.',
    timestamp: '14:08',
    tokens: 410,
  },
  {
    id: 'p3-b',
    parentId: 'p2-b',
    branchId: 'pg-acid',
    branchLabel: 'pg-acid',
    prompt: 'Add a vitest replay test proving zero double-charges under concurrency.',
    reply: 'Added Promise.all(10) race test asserting exactly 1 ledger row and 9 cached 200 responses.',
    timestamp: '14:09',
    tokens: 515,
  },
];

function synthesizeReply(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes('test') || lower.includes('vitest')) {
    return 'Generated deterministic concurrency test suite verifying idempotent replay invariants.';
  }
  if (lower.includes('sql') || lower.includes('postgres') || lower.includes('schema')) {
    return 'Prepared zero-downtime Postgres migration with unique composite index and rollback script.';
  }
  return `Forked execution context and synthesized updated response tailored to: "${prompt.slice(0, 68)}${prompt.length > 68 ? '…' : ''}"`;
}

export const PromptHistory: React.FC<PromptHistoryProps> = ({
  initialTurns = INITIAL_TURNS,
  className,
}) => {
  const [turns, setTurns] = useState<PromptTurn[]>(initialTurns);
  const [activeBranchId, setActiveBranchId] = useState<string>('pg-acid');
  const [editingTurnId, setEditingTurnId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  // Find root turn(s) and distinct branches after the fork point
  const rootTurns = useMemo(
    () => turns.filter((t) => t.parentId === null),
    [turns]
  );

  const branches = useMemo(() => {
    const map = new Map<string, { id: string; label: string; turns: PromptTurn[] }>();
    turns
      .filter((t) => t.parentId !== null)
      .forEach((t) => {
        const entry = map.get(t.branchId) ?? {
          id: t.branchId,
          label: t.branchLabel,
          turns: [],
        };
        entry.turns.push(t);
        map.set(t.branchId, entry);
      });
    return Array.from(map.values());
  }, [turns]);

  const startBranchEdit = (turn: PromptTurn) => {
    setEditingTurnId(turn.id);
    setEditDraft(turn.prompt);
  };

  const commitForkBranch = (sourceTurn: PromptTurn) => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    const branchNum = branches.length + 1;
    const newBranchId = `fork-${branchNum}`;
    const newBranchLabel = `branch-${branchNum}`;
    const parentId = sourceTurn.parentId ?? sourceTurn.id;
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const forkedTurn: PromptTurn = {
      id: `p-${Date.now()}`,
      parentId,
      branchId: newBranchId,
      branchLabel: newBranchLabel,
      prompt: trimmed,
      reply: synthesizeReply(trimmed),
      timestamp: ts,
      tokens: 240 + (trimmed.length % 220),
    };

    setTurns((prev) => [...prev, forkedTurn]);
    setActiveBranchId(newBranchId);
    setEditingTurnId(null);
    setEditDraft('');
  };

  const handleReset = () => {
    setTurns(INITIAL_TURNS);
    setActiveBranchId('pg-acid');
    setEditingTurnId(null);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <GitBranch className="h-3.5 w-3.5 text-[#1d93d2]" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              Branching Prompt History
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Edit &amp; branch any prompt to fork beside the prior thread; click dimmed branches to switch back
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[var(--accent)] tabular-nums">
            <GitBranch className="h-3 w-3" />
            {activeBranchId} · {branches.length} branches
          </span>
          {turns.length > INITIAL_TURNS.length && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              title="Reset branches"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Shared Root Prompt on Git Rail */}
      <div className="space-y-0">
        {rootTurns.map((root) => {
          const isEditing = editingTurnId === root.id;
          return (
            <div key={root.id} className="relative pl-7">
              {/* Vertical rail down from root node */}
              <div className="absolute bottom-0 left-[11px] top-4 w-[2px] bg-[#1d93d2]" />
              {/* Commit dot */}
              <div className="absolute left-[6px] top-3.5 h-3 w-3 rounded-full border-2 border-[#1d93d2] bg-[var(--card)]" />

              <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--muted-bg)] text-[var(--text-muted)]">
                      <User className="h-2.5 w-2.5" />
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                      root · {root.timestamp}
                    </span>
                  </div>

                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startBranchEdit(root)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit &amp; branch
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <BranchEditor
                    value={editDraft}
                    onChange={setEditDraft}
                    onCancel={() => setEditingTurnId(null)}
                    onSubmit={() => commitForkBranch(root)}
                  />
                ) : (
                  <>
                    <p className="text-[12.5px] font-medium text-[var(--text)]">
                      {root.prompt}
                    </p>
                    <div className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-[var(--muted-bg)]/60 px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                      <AgentPixelMark variant="bot" color="#1d93d2" size={11} className="mt-0.5" />
                      <span>{root.reply}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {/* Crisp SVG Git-Style Fork Connector */}
        <div className="relative h-7 pl-2">
          <svg
            viewBox="0 0 420 28"
            className="h-7 w-full overflow-visible"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Left branch straight down */}
            <path
              d="M 4 0 L 4 28"
              fill="none"
              stroke={branches[0]?.id === activeBranchId ? '#1d93d2' : 'var(--border)'}
              strokeWidth={2}
            />
            {/* Fork curve to parallel branch(es) */}
            {branches.length > 1 && (
              <path
                d="M 4 0 C 4 16, 214 10, 214 28"
                fill="none"
                stroke={branches[0]?.id !== activeBranchId ? '#1d93d2' : 'var(--border)'}
                strokeWidth={2}
              />
            )}
          </svg>
        </div>

        {/* Parallel Branches Side-by-Side (Active crisp, Abandoned dimmed & clickable) */}
        <div
          className={cn(
            'grid gap-3',
            branches.length >= 2 ? 'md:grid-cols-2' : 'grid-cols-1'
          )}
        >
          {branches.map((branch) => {
            const isActive = branch.id === activeBranchId;

            return (
              <div
                key={branch.id}
                onClick={() => !isActive && setActiveBranchId(branch.id)}
                className={cn(
                  'relative rounded-[var(--radius-card)] border p-2.5 transition-all',
                  isActive
                    ? 'border-[#1d93d2]/45 bg-[var(--card)] shadow-[var(--shadow-card)]'
                    : 'cursor-pointer border-[var(--border)] bg-[var(--card)]/70 opacity-50 hover:opacity-85'
                )}
              >
                {/* Branch Header Pill */}
                <div className="mb-2 flex items-center justify-between gap-2 px-1">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                    )}
                  >
                    <GitBranch className="h-2.5 w-2.5" />
                    {branch.label}
                  </span>
                  <span className="text-[10px] text-[var(--text-subtle)]">
                    {isActive ? 'Live branch' : 'Click to restore'}
                  </span>
                </div>

                {/* Vertical rail inside branch */}
                <div className="relative space-y-2.5 pl-5">
                  <div
                    className={cn(
                      'absolute bottom-3 left-[6px] top-2 w-[2px]',
                      isActive ? 'bg-[#1d93d2]/60' : 'bg-[var(--border)]'
                    )}
                  />

                  {branch.turns.map((turn) => {
                    const isEditing = editingTurnId === turn.id;
                    return (
                      <div key={turn.id} className="relative">
                        <div
                          className={cn(
                            'absolute -left-[18px] top-2.5 h-2.5 w-2.5 rounded-full border-2',
                            isActive
                              ? 'border-[#1d93d2] bg-[#1d93d2]'
                              : 'border-[var(--text-subtle)] bg-[var(--card)]'
                          )}
                        />

                        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-2.5">
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                              {turn.timestamp} · {turn.tokens} tok
                            </span>

                            {isActive && !isEditing && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startBranchEdit(turn);
                                }}
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                              >
                                <Edit3 className="h-2.5 w-2.5" />
                                Edit &amp; branch
                              </button>
                            )}
                          </div>

                          {isEditing ? (
                            <BranchEditor
                              value={editDraft}
                              onChange={setEditDraft}
                              onCancel={() => setEditingTurnId(null)}
                              onSubmit={() => commitForkBranch(turn)}
                            />
                          ) : (
                            <>
                              <p className="text-[12px] font-medium leading-snug text-[var(--text)]">
                                {turn.prompt}
                              </p>
                              <div className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-snug text-[var(--text-muted)]">
                                <CornerDownRight className="mt-0.5 h-3 w-3 shrink-0 text-[var(--text-subtle)]" />
                                <span>{turn.reply}</span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface BranchEditorProps {
  value: string;
  onChange: (v: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

const BranchEditor: React.FC<BranchEditorProps> = ({
  value,
  onChange,
  onCancel,
  onSubmit,
}) => (
  <div
    onClick={(e) => e.stopPropagation()}
    className="mt-1 space-y-2"
  >
    <textarea
      rows={2}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoFocus
      className="w-full resize-none rounded-lg border border-[var(--accent)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] text-[var(--text)] outline-none"
      placeholder="Rewrite prompt to fork a new branch..."
    />
    <div className="flex items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-1 text-[10.5px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)]"
      >
        <X className="h-3 w-3" />
        Cancel
      </button>
      <button
        type="button"
        onClick={onSubmit}
        className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-medium"
      >
        <Check className="h-3 w-3" />
        Fork branch
      </button>
    </div>
  </div>
);

export default function PromptHistoryDemo() {
  return <PromptHistory />;
}
