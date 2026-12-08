import React, { useState } from 'react';
import {
  Send,
  Pause,
  Play,
  Cpu,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';
import { useAnimationFrame } from '../../lib/use-raf';

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  color: string;
  variant: AgentMarkVariant;
  task: string;
  contextUsed: number;
  contextMax: number;
  tools: string[];
  status: 'active' | 'handoff' | 'idle';
}

export interface HandoffPulse {
  id: number;
  targetIndex: number; // 0, 1, 2
  direction: 'down' | 'up';
  label: string;
  progress: number; // 0..1
  color: string;
}

export interface AgentCrewProps {
  lead: CrewMember;
  subAgents: CrewMember[];
  className?: string;
}

// Evaluate cubic bezier point at t in [0,1]
function cubicPoint(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number]
): [number, number] {
  const mt = 1 - t;
  const x =
    mt * mt * mt * p0[0] +
    3 * mt * mt * t * p1[0] +
    3 * mt * t * t * p2[0] +
    t * t * t * p3[0];
  const y =
    mt * mt * mt * p0[1] +
    3 * mt * mt * t * p1[1] +
    3 * mt * t * t * p2[1] +
    t * t * t * p3[1];
  return [x, y];
}

export const AgentCrew: React.FC<AgentCrewProps> = ({
  lead,
  subAgents,
  className,
}) => {
  const [selectedId, setSelectedId] = useState<string>(lead.id);
  const [live, setLive] = useState<boolean>(true);
  const [pulses, setPulses] = useState<HandoffPulse[]>([
    {
      id: 1,
      targetIndex: 0,
      direction: 'down',
      label: 'spec.json',
      progress: 0.25,
      color: subAgents[0]?.color ?? '#8b5cf6',
    },
    {
      id: 2,
      targetIndex: 1,
      direction: 'up',
      label: 'patch.diff',
      progress: 0.65,
      color: subAgents[1]?.color ?? '#10b981',
    },
  ]);
  const [lastHandoffNote, setLastHandoffNote] = useState<string>(
    'Orchestrator delegated test matrix to Verifier'
  );

  useAnimationFrame((dtMs) => {
    if (subAgents.length === 0) return;
    const step = (0.032 / 50) * dtMs;
    setPulses((prev) =>
      prev.map((p) => {
        const next = p.progress + step;
        if (next >= 1) {
          const nextTarget = (p.targetIndex + 1) % subAgents.length;
          const nextDir = p.direction === 'down' ? 'up' : 'down';
          return {
            ...p,
            targetIndex: nextTarget,
            direction: nextDir,
            progress: next % 1,
            color: subAgents[nextTarget]?.color ?? '#1d93d2',
          };
        }
        return { ...p, progress: next };
      })
    );
  }, live);

  const triggerManualHandoff = (idx: number) => {
    const target = subAgents[idx];
    if (!target) return;
    setSelectedId(target.id);
    setLastHandoffNote(`Dispatched fresh context packet → ${target.name}`);
    setPulses((prev) => [
      ...prev.slice(-2),
      {
        id: Date.now(),
        targetIndex: idx,
        direction: 'down',
        label: 'task',
        progress: 0.02,
        color: target.color,
      },
    ]);
  };

  // SVG geometry for 3 child branches: viewBox 0 0 600 72
  const childAnchorsX = subAgents.map((_, i) => {
    const count = subAgents.length;
    return ((i + 0.5) / count) * 600;
  });

  const renderCard = (member: CrewMember, isLead = false, subIdx?: number) => {
    const pct = Math.round((member.contextUsed / member.contextMax) * 100);
    const isSelected = selectedId === member.id;
    const meterColor =
      pct >= 80 ? '#e11d48' : pct >= 60 ? '#f59e0b' : member.color;

    return (
      <div
        key={member.id}
        onClick={() => setSelectedId(member.id)}
        className={cn(
          'rounded-2xl border p-3 transition-all cursor-pointer bg-[var(--preview)]',
          isSelected
            ? 'border-[var(--accent)] bg-[var(--card)] shadow-[var(--lift-shadow)]'
            : 'border-[var(--border)] hover:border-[var(--focus-ring)]',
          isLead && 'max-w-[360px] mx-auto w-full'
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--card)] flex items-center justify-center shrink-0">
              <AgentPixelMark
                variant={member.variant}
                color={member.color}
                size={15}
                active={live && member.status === 'active'}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[12.5px] font-semibold truncate">
                  {member.name}
                </span>
                {isLead && (
                  <span className="text-[9.5px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)]">
                    Lead
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                {member.role}
              </div>
            </div>
          </div>

          {!isLead && subIdx !== undefined && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerManualHandoff(subIdx);
              }}
              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              title={`Send handoff pulse to ${member.name}`}
            >
              <Send className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Current Task */}
        <p className="mt-2 text-[11.5px] text-[var(--text)] leading-snug line-clamp-2">
          {member.task}
        </p>

        {/* Context Usage Meter */}
        <div className="mt-2.5">
          <div className="flex items-center justify-between text-[10.5px] font-mono tabular-nums text-[var(--text-muted)] mb-1">
            <span className="inline-flex items-center gap-1">
              <Cpu className="w-2.5 h-2.5" />
              Context
            </span>
            <span>
              {formatCompactNumber(member.contextUsed)} /{' '}
              {formatCompactNumber(member.contextMax)} ({pct}%)
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--muted-bg)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct}%`, backgroundColor: meterColor }}
            />
          </div>
        </div>

        {/* Active Tools */}
        <div className="mt-2.5 flex flex-wrap gap-1">
          {member.tools.map((tool) => (
            <span
              key={tool}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-[var(--border)] bg-[var(--card)] font-mono text-[10px] text-[var(--text-muted)]"
            >
              <BrandLogo name={tool} size={13} />
              {tool}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[var(--accent)]" />
          <h3 className="text-[13px] font-semibold">Live Agent Crew</h3>
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {subAgents.length + 1} online
          </span>
        </div>

        <button
          type="button"
          onClick={() => setLive((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text)] transition-colors cursor-pointer"
        >
          {live ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {live ? 'Pause pulses' : 'Resume pulses'}
        </button>
      </div>

      {/* Tree Canvas */}
      <div className="p-4 bg-[var(--card)]">
        {/* Lead Orchestrator */}
        {renderCard(lead, true)}

        {/* Curved Connector SVG with Animated Handoff Pulses */}
        <div className="w-full h-[64px] relative select-none">
          <svg
            viewBox="0 0 600 64"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
          >
            {subAgents.map((sub, i) => {
              const tx = childAnchorsX[i];
              const isSelected = selectedId === sub.id || selectedId === lead.id;
              return (
                <path
                  key={sub.id}
                  d={`M 300 0 C 300 32, ${tx} 28, ${tx} 64`}
                  fill="none"
                  stroke={isSelected ? sub.color : 'var(--border)'}
                  strokeWidth={isSelected ? 2 : 1.5}
                  strokeOpacity={isSelected ? 0.55 : 0.7}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            {/* Moving Handoff Pulses */}
            {pulses.map((p) => {
              const tx = childAnchorsX[p.targetIndex] ?? 300;
              const t = p.direction === 'down' ? p.progress : 1 - p.progress;
              const [cx, cy] = cubicPoint(
                t,
                [300, 0],
                [300, 32],
                [tx, 28],
                [tx, 64]
              );
              return (
                <g key={p.id}>
                  <circle cx={cx} cy={cy} r={7} fill={p.color} opacity={0.2} />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={3.5}
                    fill={p.color}
                    stroke="var(--card)"
                    strokeWidth={1.2}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Sub-Agents Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {subAgents.map((sub, idx) => renderCard(sub, false, idx))}
        </div>
      </div>

      {/* Footer status */}
      <div className="px-4 py-2 border-t border-[var(--border)] bg-[var(--panel)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          {lastHandoffNote}
        </span>
        <span className="text-[var(--text-subtle)]">
          Click any card&apos;s send icon to fire a handoff pulse
        </span>
      </div>
    </div>
  );
};

const DEMO_LEAD: CrewMember = {
  id: 'lead-1',
  name: 'Conductor',
  role: 'Lead Orchestrator · claude-4.5',
  color: '#1d93d2',
  variant: 'bot',
  task: 'Coordinating OAuth2 PKCE migration across SDK, docs, and integration suite.',
  contextUsed: 48200,
  contextMax: 200000,
  tools: ['linear.plan', 'slack.dispatch', 'github.status'],
  status: 'active',
};

const DEMO_SUBS: CrewMember[] = [
  {
    id: 'sub-1',
    name: 'Cartographer',
    role: 'Codebase Scout',
    color: '#8b5cf6',
    variant: 'orbit',
    task: 'Tracing legacy implicit-grant call sites across 4 client packages.',
    contextUsed: 84600,
    contextMax: 128000,
    tools: ['github.search', 'postgres.schema'],
    status: 'active',
  },
  {
    id: 'sub-2',
    name: 'Artisan',
    role: 'Patch Writer',
    color: '#10b981',
    variant: 'code',
    task: 'Implementing S256 code_verifier generator and token refresh rotation.',
    contextUsed: 62100,
    contextMax: 128000,
    tools: ['github.patch', 'terminal.tsc'],
    status: 'active',
  },
  {
    id: 'sub-3',
    name: 'Sentinel',
    role: 'Test Verifier',
    color: '#f59e0b',
    variant: 'shield',
    task: 'Running PKCE replay-attack and clock-skew integration assertions.',
    contextUsed: 104200,
    contextMax: 128000,
    tools: ['vercel.preview', 'sentry.trace'],
    status: 'active',
  },
];

export default function AgentCrewDemo() {
  return <AgentCrew lead={DEMO_LEAD} subAgents={DEMO_SUBS} />;
}
