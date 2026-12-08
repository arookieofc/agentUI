import React, { useEffect, useState } from 'react';
import {
  Play,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type PlaceId =
  | 'p_start'
  | 'p_code_in'
  | 'p_sec_in'
  | 'p_code_out'
  | 'p_sec_out'
  | 'p_approved'
  | 'p_done';

export type TransitionId = 't_fanout' | 't_coder' | 't_audit' | 't_human' | 't_release';

export interface PetriPlace {
  id: PlaceId;
  label: string;
  x: number;
  y: number;
}

export interface PetriTransition {
  id: TransitionId;
  label: string;
  sublabel: string;
  kind: 'agent' | 'human' | 'sync';
  x: number;
  y: number;
  inputs: PlaceId[];
  outputs: PlaceId[];
}

export interface PetriNetProps {
  className?: string;
}

const PLACES: PetriPlace[] = [
  { id: 'p_start', label: 'Task Spec', x: 56, y: 126 },
  { id: 'p_code_in', label: 'Code Queue', x: 214, y: 66 },
  { id: 'p_sec_in', label: 'Audit Queue', x: 214, y: 186 },
  { id: 'p_code_out', label: 'Tests Pass', x: 392, y: 66 },
  { id: 'p_sec_out', label: 'Scan Clean', x: 392, y: 186 },
  { id: 'p_approved', label: 'Signed Off', x: 552, y: 126 },
  { id: 'p_done', label: 'Deployed', x: 678, y: 126 },
];

const TRANSITIONS: PetriTransition[] = [
  {
    id: 't_fanout',
    label: 'Fork',
    sublabel: 'Planner',
    kind: 'sync',
    x: 134,
    y: 126,
    inputs: ['p_start'],
    outputs: ['p_code_in', 'p_sec_in'],
  },
  {
    id: 't_coder',
    label: 'Coder',
    sublabel: 'Agent',
    kind: 'agent',
    x: 302,
    y: 66,
    inputs: ['p_code_in'],
    outputs: ['p_code_out'],
  },
  {
    id: 't_audit',
    label: 'Audit',
    sublabel: 'Agent',
    kind: 'agent',
    x: 302,
    y: 186,
    inputs: ['p_sec_in'],
    outputs: ['p_sec_out'],
  },
  {
    id: 't_human',
    label: 'Approve',
    sublabel: 'Human',
    kind: 'human',
    x: 472,
    y: 126,
    inputs: ['p_code_out', 'p_sec_out'],
    outputs: ['p_approved'],
  },
  {
    id: 't_release',
    label: 'Deploy',
    sublabel: 'Sync',
    kind: 'sync',
    x: 614,
    y: 126,
    inputs: ['p_approved'],
    outputs: ['p_done'],
  },
];

const INITIAL_MARKING: Record<PlaceId, number> = {
  p_start: 1,
  p_code_in: 0,
  p_sec_in: 0,
  p_code_out: 0,
  p_sec_out: 0,
  p_approved: 0,
  p_done: 0,
};

export const PetriNet: React.FC<PetriNetProps> = ({ className }) => {
  // Start partially advanced so users immediately see tokens synchronizing before Human Approval
  const [marking, setMarking] = useState<Record<PlaceId, number>>({
    p_start: 0,
    p_code_in: 0,
    p_sec_in: 0,
    p_code_out: 1,
    p_sec_out: 1,
    p_approved: 0,
    p_done: 0,
  });
  const [lastFired, setLastFired] = useState<string>('Coder & Audit synchronized — click Human Approve');
  const [autoRunning, setAutoRunning] = useState(false);

  const isEnabled = (t: PetriTransition, m = marking) =>
    t.inputs.every((pId) => m[pId] > 0);

  const fireTransition = (t: PetriTransition) => {
    setMarking((prev) => {
      if (!isEnabled(t, prev)) return prev;
      const next = { ...prev };
      t.inputs.forEach((pId) => {
        next[pId] = Math.max(0, next[pId] - 1);
      });
      t.outputs.forEach((pId) => {
        next[pId] = next[pId] + 1;
      });
      return next;
    });
    setLastFired(`Fired ${t.label} (${t.sublabel})`);
  };

  // Auto-run advances non-human enabled transitions every 650ms, pausing cleanly at Human Approval
  useEffect(() => {
    if (!autoRunning) return;
    const id = window.setTimeout(() => {
      const nextAuto = TRANSITIONS.find(
        (t) => t.kind !== 'human' && isEnabled(t, marking)
      );
      if (nextAuto) {
        fireTransition(nextAuto);
      } else {
        setAutoRunning(false);
        const humanReady = TRANSITIONS.find(
          (t) => t.kind === 'human' && isEnabled(t, marking)
        );
        if (humanReady) {
          setLastFired('Paused at Human Approval — click the amber transition to fire');
        }
      }
    }, 650);
    return () => window.clearTimeout(id);
  }, [autoRunning, marking]);

  const handleReset = () => {
    setAutoRunning(false);
    setMarking(INITIAL_MARKING);
    setLastFired('Reset to Task Spec — click Fork or Auto-run');
  };

  const humanTransition = TRANSITIONS.find((t) => t.id === 't_human')!;
  const humanEnabled = isEnabled(humanTransition);
  const completed = marking.p_done > 0;

  const placeMap = new Map(PLACES.map((p) => [p.id, p]));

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
            <AgentPixelMark variant="grid" color="#1d93d2" size={15} />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              Agent Synchronization Petri Net
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Transitions fire only when all incoming circular places hold tokens
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (completed) {
                setMarking(INITIAL_MARKING);
                setAutoRunning(true);
              } else {
                setAutoRunning(true);
              }
            }}
            disabled={autoRunning || humanEnabled}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] transition hover:bg-[var(--hover-bg)] disabled:opacity-45"
          >
            <Play className="h-3 w-3 text-[#1d93d2]" />
            Auto-run
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Petri Net SVG */}
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)]">
        <svg
          viewBox="0 0 732 248"
          className="block h-auto w-full min-w-[560px] select-none"
          role="img"
          aria-label="Interactive Petri net synchronization diagram"
        >
          <defs>
            <marker
              id="pn-arrow"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1 L 7 4 L 1 7 z" fill="var(--text-subtle)" />
            </marker>
            <marker
              id="pn-arrow-active"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 1 L 7 4 L 1 7 z" fill="#1d93d2" />
            </marker>
            <marker
              id="pn-arrow-amber"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 1 L 7 4 L 1 7 z" fill="#f59e0b" />
            </marker>
          </defs>

          {/* Directed Arcs: Place -> Transition & Transition -> Place */}
          {TRANSITIONS.map((t) => {
            const enabled = isEnabled(t);
            const tHalfW = 24;
            const pR = 20;

            return (
              <g key={`arcs-${t.id}`}>
                {t.inputs.map((pId) => {
                  const p = placeMap.get(pId)!;
                  const dx = t.x - p.x;
                  const dy = t.y - p.y;
                  const len = Math.hypot(dx, dy) || 1;
                  const x1 = p.x + (dx / len) * (pR + 2);
                  const y1 = p.y + (dy / len) * (pR + 2);
                  const x2 = t.x - (dx / len) * (tHalfW + 3);
                  const y2 = t.y - (dy / len) * (tHalfW + 3);
                  const hasToken = marking[pId] > 0;
                  const color = enabled
                    ? t.kind === 'human'
                      ? '#f59e0b'
                      : '#1d93d2'
                    : hasToken
                    ? '#10b981'
                    : 'var(--border)';

                  return (
                    <line
                      key={`${pId}-${t.id}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={color}
                      strokeWidth={enabled || hasToken ? 1.8 : 1.2}
                      strokeDasharray={enabled ? '5 3' : undefined}
                      className={enabled ? 'animate-aui-dash' : undefined}
                      markerEnd={
                        enabled
                          ? t.kind === 'human'
                            ? 'url(#pn-arrow-amber)'
                            : 'url(#pn-arrow-active)'
                          : 'url(#pn-arrow)'
                      }
                    />
                  );
                })}

                {t.outputs.map((pId) => {
                  const p = placeMap.get(pId)!;
                  const dx = p.x - t.x;
                  const dy = p.y - t.y;
                  const len = Math.hypot(dx, dy) || 1;
                  const x1 = t.x + (dx / len) * (tHalfW + 2);
                  const y1 = t.y + (dy / len) * (tHalfW + 2);
                  const x2 = p.x - (dx / len) * (pR + 4);
                  const y2 = p.y - (dy / len) * (pR + 4);
                  return (
                    <line
                      key={`${t.id}-${pId}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="var(--border)"
                      strokeWidth={1.3}
                      markerEnd="url(#pn-arrow)"
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Circular Places holding animated token dots */}
          {PLACES.map((p) => {
            const tokens = marking[p.id];
            const hasToken = tokens > 0;
            const isFinal = p.id === 'p_done';
            const accent = isFinal && hasToken ? '#10b981' : '#1d93d2';

            return (
              <g key={p.id}>
                {hasToken && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={25}
                    fill={accent}
                    fillOpacity={0.12}
                    className="animate-pulse"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={20}
                  fill="var(--panel)"
                  stroke={hasToken ? accent : 'var(--border)'}
                  strokeWidth={hasToken ? 1.8 : 1.3}
                />

                {/* Token dot(s) inside place */}
                {tokens === 1 && (
                  <circle cx={p.x} cy={p.y} r={6} fill={accent} />
                )}
                {tokens > 1 && (
                  <>
                    <circle cx={p.x - 5} cy={p.y} r={4.5} fill={accent} />
                    <circle cx={p.x + 5} cy={p.y} r={4.5} fill={accent} />
                  </>
                )}

                <text
                  x={p.x}
                  y={p.y + 34}
                  textAnchor="middle"
                  className="fill-[var(--text-muted)] text-[9.5px] font-medium"
                >
                  {p.label}
                </text>
              </g>
            );
          })}

          {/* Rectangular Transitions (clickable when enabled) */}
          {TRANSITIONS.map((t) => {
            const enabled = isEnabled(t);
            const isHuman = t.kind === 'human';
            const w = 48;
            const h = 44;
            const fill = enabled
              ? isHuman
                ? 'rgba(245, 158, 11, 0.16)'
                : 'rgba(29, 147, 210, 0.14)'
              : 'var(--preview)';
            const stroke = enabled
              ? isHuman
                ? '#f59e0b'
                : '#1d93d2'
              : 'var(--border)';

            return (
              <g
                key={t.id}
                onClick={() => enabled && fireTransition(t)}
                className={enabled ? 'cursor-pointer' : 'cursor-not-allowed'}
                role="button"
                tabIndex={enabled ? 0 : -1}
                aria-label={`Transition ${t.label}: ${enabled ? 'enabled, click to fire' : 'waiting for tokens'}`}
              >
                {enabled && (
                  <rect
                    x={t.x - w / 2 - 4}
                    y={t.y - h / 2 - 4}
                    width={w + 8}
                    height={h + 8}
                    rx={11}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={1.3}
                    strokeOpacity={0.45}
                    className="animate-pulse"
                  />
                )}
                <rect
                  x={t.x - w / 2}
                  y={t.y - h / 2}
                  width={w}
                  height={h}
                  rx={8}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={enabled ? 1.8 : 1.2}
                />
                <text
                  x={t.x}
                  y={t.y - 2}
                  textAnchor="middle"
                  className={cn(
                    'text-[10px] font-semibold',
                    enabled
                      ? isHuman
                        ? 'fill-amber-600 dark:fill-amber-400'
                        : 'fill-[#1d93d2]'
                      : 'fill-[var(--text-muted)]'
                  )}
                >
                  {t.label}
                </text>
                <text
                  x={t.x}
                  y={t.y + 11}
                  textAnchor="middle"
                  className="fill-[var(--text-subtle)] text-[8.5px]"
                >
                  {t.sublabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Interactive Status + Direct Human Approval Action */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2">
        <div className="flex items-center gap-2 text-[11.5px]">
          {completed ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : humanEnabled ? (
            <UserCheck className="h-4 w-4 text-amber-500" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-[#1d93d2]" />
          )}
          <span className="text-[var(--text)]">{lastFired}</span>
        </div>

        {humanEnabled ? (
          <button
            type="button"
            onClick={() => {
              fireTransition(humanTransition);
              setAutoRunning(true);
            }}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[11px] font-medium"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Fire Human Approval
          </button>
        ) : (
          <span className="font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
            Tokens active:{' '}
            {Object.values(marking).reduce((a, b) => a + b, 0)}
          </span>
        )}
      </div>
    </div>
  );
};

export default function PetriNetDemo() {
  return <PetriNet />;
}
