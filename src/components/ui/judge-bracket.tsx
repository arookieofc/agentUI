import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Scale, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';
import { type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export interface CandidateAttempt {
  id: string;
  label: string;
  model: string;
  variant: AgentMarkVariant;
  score: number;
  rubric: {
    accuracy: number;
    conciseness: number;
    grounding: number;
  };
  response: string;
}

export interface BracketMatch {
  id: string;
  round: number; // 0 = QF (in 8-mode) or SF (in 4-mode), etc.
  roundLabel: string;
  aId: string;
  bId: string;
  winnerId: string;
  rationale: string;
}

export interface JudgeBracketProps {
  prompt?: string;
  judgeModel?: string;
  candidates: CandidateAttempt[];
  matches: BracketMatch[];
  className?: string;
}

const CANDIDATES_8: CandidateAttempt[] = [
  {
    id: 'c1',
    label: 'Attempt #1',
    model: 'Claude 3.7 Sonnet',
    variant: 'spark',
    score: 94.2,
    rubric: { accuracy: 96, conciseness: 92, grounding: 95 },
    response:
      'Use an idempotency key persisted in Postgres with a unique constraint on (tenant_id, key). Return the cached HTTP payload on replay and expire keys after 24h via a partial index.',
  },
  {
    id: 'c2',
    label: 'Attempt #2',
    model: 'GPT-4o',
    variant: 'orbit',
    score: 86.5,
    rubric: { accuracy: 89, conciseness: 85, grounding: 85 },
    response:
      'Store a UUID header in Redis with SETNX and a 1-hour TTL. If the key exists, reject the duplicate request with HTTP 409 Conflict so clients know it was already processed.',
  },
  {
    id: 'c3',
    label: 'Attempt #3',
    model: 'o3-mini',
    variant: 'code',
    score: 91.0,
    rubric: { accuracy: 93, conciseness: 88, grounding: 92 },
    response:
      'Combine a transactional outbox with an idempotency_keys table. Lock the key row with SELECT FOR UPDATE SKIP LOCKED while in-flight, then persist status_code + body atomically.',
  },
  {
    id: 'c4',
    label: 'Attempt #4',
    model: 'Gemini 2.5 Pro',
    variant: 'grid',
    score: 82.8,
    rubric: { accuracy: 84, conciseness: 80, grounding: 84 },
    response:
      'Hash the request body on the API gateway and cache responses in memory for 10 minutes. This prevents double charges from accidental retries without database changes.',
  },
  {
    id: 'c5',
    label: 'Attempt #5',
    model: 'DeepSeek R1',
    variant: 'bot',
    score: 88.4,
    rubric: { accuracy: 91, conciseness: 84, grounding: 90 },
    response:
      'Require client-generated Idempotency-Key headers, store a SHA-256 fingerprint of parameters to detect key reuse with mismatched payloads, and return 422 on mismatch.',
  },
  {
    id: 'c6',
    label: 'Attempt #6',
    model: 'Claude 3.5 Haiku',
    variant: 'shield',
    score: 79.1,
    rubric: { accuracy: 81, conciseness: 82, grounding: 74 },
    response:
      'Add a unique token to every POST request and check a local map before executing the charge. Clear old tokens every few minutes in a background timer.',
  },
  {
    id: 'c7',
    label: 'Attempt #7',
    model: 'Llama 3.3 70B',
    variant: 'orbit',
    score: 84.0,
    rubric: { accuracy: 85, conciseness: 86, grounding: 81 },
    response:
      'Use Stripe-style idempotency keys stored in DynamoDB with conditional PutItem expressions. Return the saved receipt when a conditional check fails.',
  },
  {
    id: 'c8',
    label: 'Attempt #8',
    model: 'GPT-4.1',
    variant: 'spark',
    score: 89.7,
    rubric: { accuracy: 90, conciseness: 91, grounding: 88 },
    response:
      'Persist idempotency keys alongside the ledger write inside the same ACID transaction. Distinguish in-flight locks (409 Retry-After) from completed replays (200 cached).',
  },
];

function buildBracket(size: 4 | 8, seedOffset = 0): {
  candidates: CandidateAttempt[];
  matches: BracketMatch[];
} {
  const pool =
    size === 4
      ? [CANDIDATES_8[0], CANDIDATES_8[2], CANDIDATES_8[4], CANDIDATES_8[7]]
      : CANDIDATES_8;

  const adjusted = pool.map((c, idx) => {
    const jitter = seedOffset === 0 ? 0 : (((idx * 7 + seedOffset * 5) % 9) - 4) * 1.1;
    const score = Number(Math.max(72, Math.min(98.5, c.score + jitter)).toFixed(1));
    return { ...c, score };
  });

  const pickWinner = (a: CandidateAttempt, b: CandidateAttempt) =>
    a.score >= b.score ? a : b;

  const matches: BracketMatch[] = [];

  if (size === 4) {
    const sf1W = pickWinner(adjusted[0], adjusted[1]);
    const sf2W = pickWinner(adjusted[2], adjusted[3]);
    const finalW = pickWinner(sf1W, sf2W);

    matches.push(
      {
        id: 'sf1',
        round: 0,
        roundLabel: 'Semifinal 1',
        aId: adjusted[0].id,
        bId: adjusted[1].id,
        winnerId: sf1W.id,
        rationale: `${sf1W.model} gave a clearer persistence + replay contract with explicit key scoping and expiry.`,
      },
      {
        id: 'sf2',
        round: 0,
        roundLabel: 'Semifinal 2',
        aId: adjusted[2].id,
        bId: adjusted[3].id,
        winnerId: sf2W.id,
        rationale: `${sf2W.model} handled atomic ledger persistence and in-flight lock semantics cleanly without extra infrastructure.`,
      },
      {
        id: 'final',
        round: 1,
        roundLabel: 'Championship',
        aId: sf1W.id,
        bId: sf2W.id,
        winnerId: finalW.id,
        rationale: `${finalW.model} scored highest on operational grounding and conciseness, avoiding race conditions on concurrent retries.`,
      }
    );
  } else {
    const qfWinners: CandidateAttempt[] = [];
    for (let i = 0; i < 4; i++) {
      const a = adjusted[i * 2];
      const b = adjusted[i * 2 + 1];
      const w = pickWinner(a, b);
      qfWinners.push(w);
      matches.push({
        id: `qf${i + 1}`,
        round: 0,
        roundLabel: `Quarterfinal ${i + 1}`,
        aId: a.id,
        bId: b.id,
        winnerId: w.id,
        rationale: `${w.model} outperformed on correctness and avoided brittle in-memory/TTL edge cases.`,
      });
    }
    const sf1W = pickWinner(qfWinners[0], qfWinners[1]);
    const sf2W = pickWinner(qfWinners[2], qfWinners[3]);
    const finalW = pickWinner(sf1W, sf2W);

    matches.push(
      {
        id: 'sf1',
        round: 1,
        roundLabel: 'Semifinal 1',
        aId: qfWinners[0].id,
        bId: qfWinners[1].id,
        winnerId: sf1W.id,
        rationale: `${sf1W.model} provided tighter transactional guarantees and cleaner replay handling.`,
      },
      {
        id: 'sf2',
        round: 1,
        roundLabel: 'Semifinal 2',
        aId: qfWinners[2].id,
        bId: qfWinners[3].id,
        winnerId: sf2W.id,
        rationale: `${sf2W.model} distinguished in-flight conflicts from cached replays more accurately.`,
      },
      {
        id: 'final',
        round: 2,
        roundLabel: 'Championship',
        aId: sf1W.id,
        bId: sf2W.id,
        winnerId: finalW.id,
        rationale: `${finalW.model} delivered the most production-ready architecture with zero ambiguity on failure modes.`,
      }
    );
  }

  return { candidates: adjusted, matches };
}

export const JudgeBracket: React.FC<JudgeBracketProps> = ({
  prompt = 'Design idempotent billing retries for webhook workers',
  judgeModel = 'Judge · Claude 3.7 Opus',
  candidates,
  matches,
  className,
}) => {
  const [selectedMatchId, setSelectedMatchId] = useState<string>('final');

  const candMap = useMemo(() => {
    const m = new Map<string, CandidateAttempt>();
    candidates.forEach((c) => m.set(c.id, c));
    return m;
  }, [candidates]);

  const maxRound = useMemo(
    () => Math.max(...matches.map((m) => m.round)),
    [matches]
  );

  const rounds = useMemo(() => {
    const list: BracketMatch[][] = [];
    for (let r = 0; r <= maxRound; r++) {
      list.push(matches.filter((m) => m.round === r));
    }
    return list;
  }, [matches, maxRound]);

  const finalMatch = matches.find((m) => m.round === maxRound);
  const champion = finalMatch ? candMap.get(finalMatch.winnerId) : undefined;
  const selectedMatch =
    matches.find((m) => m.id === selectedMatchId) ?? finalMatch ?? matches[0];

  const matchA = selectedMatch ? candMap.get(selectedMatch.aId) : undefined;
  const matchB = selectedMatch ? candMap.get(selectedMatch.bId) : undefined;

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
            <Scale className="h-3.5 w-3.5 text-[var(--accent)]" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-[13px] font-semibold tracking-tight text-[var(--text)]">
              LLM-as-a-Judge Bracket
            </h3>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {prompt}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
          <BrandLogo name={judgeModel} size={15} />
          {judgeModel}
        </span>
      </div>

      {/* Tournament Tree */}
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3">
        <div
          className="grid min-w-[540px] items-stretch gap-4"
          style={{
            gridTemplateColumns: `repeat(${rounds.length}, minmax(145px, 1fr)) minmax(132px, 0.9fr)`,
          }}
        >
          {rounds.map((roundMatches, rIdx) => {
            const roundTitle =
              rounds.length === 3
                ? rIdx === 0
                  ? 'Quarterfinals'
                  : rIdx === 1
                  ? 'Semifinals'
                  : 'Final'
                : rIdx === 0
                ? 'Semifinals'
                : 'Final';

            return (
              <div key={rIdx} className="flex flex-col">
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  {roundTitle}
                </div>
                <div className="flex flex-1 flex-col justify-around gap-2.5">
                  {roundMatches.map((m) => {
                    const ca = candMap.get(m.aId);
                    const cb = candMap.get(m.bId);
                    if (!ca || !cb) return null;
                    const isSelected = selectedMatch?.id === m.id;

                    return (
                      <div key={m.id} className="relative flex items-center">
                        <button
                          type="button"
                          onClick={() => setSelectedMatchId(m.id)}
                          className={cn(
                            'w-full rounded-xl border p-1.5 text-left transition',
                            isSelected
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 shadow-[var(--shadow-card)]'
                              : 'border-[var(--border)] bg-[var(--panel)] hover:border-[var(--text-subtle)]'
                          )}
                        >
                          {[ca, cb].map((c, idx) => {
                            const isWinner = m.winnerId === c.id;
                            return (
                              <div
                                key={c.id}
                                className={cn(
                                  'flex items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-[11px]',
                                  idx === 0 && 'mb-0.5',
                                  isWinner
                                    ? 'bg-emerald-500/10 font-medium text-[var(--text)]'
                                    : 'text-[var(--text-muted)] opacity-75'
                                )}
                              >
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <BrandLogo name={c.model} size={15} />
                                  <span className="truncate">{c.model}</span>
                                </span>
                                <span
                                  className={cn(
                                    'shrink-0 font-mono text-[10.5px] tabular-nums',
                                    isWinner
                                      ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                                      : 'text-[var(--text-subtle)]'
                                  )}
                                >
                                  {c.score.toFixed(1)}
                                </span>
                              </div>
                            );
                          })}
                        </button>
                        {/* Connector stub to next round */}
                        <div className="pointer-events-none -mr-4 h-px w-4 bg-[var(--border)]" />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Champion Column */}
          <div className="flex flex-col">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Champion
            </div>
            <div className="flex flex-1 items-center">
              {champion && (
                <div className="w-full rounded-xl border border-emerald-500/40 bg-emerald-500/8 p-3">
                  <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <Award className="h-3 w-3" />
                    Winner
                  </div>
                  <div className="flex items-center gap-1.5">
                    <BrandLogo name={champion.model} size={15} />
                    <span className="truncate text-[12px] font-semibold text-[var(--text)]">
                      {champion.model}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[18px] font-semibold leading-none text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {champion.score.toFixed(1)}
                    <span className="ml-0.5 text-[10px] font-normal text-[var(--text-muted)]">
                      /100
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Match Side-by-Side Comparison */}
      {selectedMatch && matchA && matchB && (
        <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent)]">
                <BrandLogo name={judgeModel} size={15} />
                {selectedMatch.roundLabel}
              </span>
              <span className="text-[11.5px] text-[var(--text-muted)]">
                {selectedMatch.rationale}
              </span>
            </div>
          </div>

          <div className="grid gap-2.5 md:grid-cols-2">
            {[matchA, matchB].map((cand) => {
              const isWinner = selectedMatch.winnerId === cand.id;
              return (
                <div
                  key={cand.id}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border p-3',
                    isWinner
                      ? 'border-emerald-500/35 bg-emerald-500/[0.04]'
                      : 'border-[var(--border)] bg-[var(--panel)]'
                  )}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <BrandLogo name={cand.model} size={15} />
                        <span className="text-[12px] font-semibold text-[var(--text)]">
                          {cand.model}
                        </span>
                        {isWinner && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            Advanced
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[12px] font-semibold text-[var(--text)] tabular-nums">
                        {cand.score.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-[11.5px] leading-relaxed text-[var(--text-muted)]">
                      {cand.response}
                    </p>
                  </div>

                  {/* Rubric Breakdown */}
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-2">
                    {(
                      [
                        ['Accuracy', cand.rubric.accuracy],
                        ['Concise', cand.rubric.conciseness],
                        ['Grounded', cand.rubric.grounding],
                      ] as const
                    ).map(([label, val]) => (
                      <div key={label}>
                        <div className="flex items-center justify-between text-[10px] text-[var(--text-subtle)] tabular-nums">
                          <span>{label}</span>
                          <span className="font-mono text-[var(--text)]">{val}</span>
                        </div>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]">
                          <div
                            className={cn(
                              'h-full rounded-full',
                              isWinner ? 'bg-emerald-500' : 'bg-[var(--text-subtle)]'
                            )}
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default function JudgeBracketDemo() {
  const [bracketSize, setBracketSize] = useState<4 | 8>(4);
  const [seed, setSeed] = useState(0);

  const { candidates, matches } = useMemo(
    () => buildBracket(bracketSize, seed),
    [bracketSize, seed]
  );

  return (
    <div className="w-full space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5">
          {([4, 8] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setBracketSize(sz)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium transition tabular-nums',
                bracketSize === sz
                  ? 'bg-[var(--text)] text-[var(--card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {sz} Candidates
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          <RefreshCw className="h-3 w-3" />
          Re-evaluate
        </button>
      </div>

      <JudgeBracket candidates={candidates} matches={matches} />
    </div>
  );
}
