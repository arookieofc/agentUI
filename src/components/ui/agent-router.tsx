import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Code2,
  CreditCard,
  Database,
  Headphones,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type SpecialistId = 'billing' | 'code' | 'support' | 'data' | 'human';

export interface RouterSpecialist {
  id: SpecialistId;
  name: string;
  subtitle: string;
  variant: AgentMarkVariant;
  color: string;
  isEscalation?: boolean;
}

export interface RouterRequest {
  id: string;
  label: string;
  sender: string;
  channel: string;
  prompt: string;
  target: SpecialistId;
  confidence: number;
  latencyMs: number;
  reason: string;
  scores: Record<SpecialistId, number>;
}

export interface AgentRouterProps {
  requests?: RouterRequest[];
  confidenceThreshold?: number;
  className?: string;
}

const SPECIALISTS: RouterSpecialist[] = [
  {
    id: 'billing',
    name: 'Billing Agent',
    subtitle: 'Invoices & refunds',
    variant: 'grid',
    color: '#10b981',
  },
  {
    id: 'code',
    name: 'Code Agent',
    subtitle: 'PRs, bugs & builds',
    variant: 'code',
    color: '#1d93d2',
  },
  {
    id: 'support',
    name: 'Support Agent',
    subtitle: 'Docs & onboarding',
    variant: 'spark',
    color: '#8b5cf6',
  },
  {
    id: 'data',
    name: 'Data Agent',
    subtitle: 'SQL & metrics',
    variant: 'orbit',
    color: '#0ea5e9',
  },
  {
    id: 'human',
    name: 'Human Escalation',
    subtitle: 'On-call review queue',
    variant: 'shield',
    color: '#f59e0b',
    isEscalation: true,
  },
];

const DEFAULT_REQUESTS: RouterRequest[] = [
  {
    id: 'req-code',
    label: 'Stack trace fix',
    sender: 'maya@acme.dev',
    channel: 'GitHub',
    prompt: 'TypeError in webhook signature verifier after Node 22 upgrade — can you patch & add a test?',
    target: 'code',
    confidence: 0.96,
    latencyMs: 84,
    reason: 'Detected stack trace, runtime version, and test request → Code specialist.',
    scores: { billing: 0.01, code: 0.96, support: 0.02, data: 0.01, human: 0.0 },
  },
  {
    id: 'req-billing',
    label: 'Duplicate charge',
    sender: 'finance@northstar.io',
    channel: 'Email',
    prompt: 'Invoice #INV-4092 was billed twice on our annual Pro seat renewal. Please issue a credit note.',
    target: 'billing',
    confidence: 0.93,
    latencyMs: 71,
    reason: 'Invoice ID + credit note intent matches Billing policy playbooks.',
    scores: { billing: 0.93, code: 0.01, support: 0.04, data: 0.02, human: 0.0 },
  },
  {
    id: 'req-data',
    label: 'Funnel query',
    sender: 'alex@acme.dev',
    channel: 'Slack',
    prompt: 'Compare 7-day trial-to-paid conversion by signup cohort for Q1 vs Q2 in Snowflake.',
    target: 'data',
    confidence: 0.91,
    latencyMs: 92,
    reason: 'Cohort conversion + warehouse name maps directly to Data SQL specialist.',
    scores: { billing: 0.03, code: 0.03, support: 0.03, data: 0.91, human: 0.0 },
  },
  {
    id: 'req-support',
    label: 'SSO setup',
    sender: 'it@kestrel.co',
    channel: 'Chat',
    prompt: 'Where do we paste our Okta SAML metadata XML and map SCIM groups to workspace roles?',
    target: 'support',
    confidence: 0.88,
    latencyMs: 68,
    reason: 'Product configuration question covered by indexed SSO documentation.',
    scores: { billing: 0.02, code: 0.07, support: 0.88, data: 0.03, human: 0.0 },
  },
  {
    id: 'req-escalate',
    label: 'Low confidence',
    sender: 'legal@globex.com',
    channel: 'Email',
    prompt: 'We need a custom DPA addendum, retroactive SLA credit for Tuesday, and API rate override.',
    target: 'human',
    confidence: 0.43,
    latencyMs: 118,
    reason: 'Split intent across legal, billing, and infra (<65% threshold) → routed to Human Escalation.',
    scores: { billing: 0.43, code: 0.24, support: 0.29, data: 0.04, human: 0.43 },
  },
];

// Coordinates in 660x308 viewBox
const INCOMING_ANCHOR = { x: 176, y: 154 };
const ROUTER_CENTER = { x: 318, y: 154 };
const ROUTER_LEFT = { x: 254, y: 154 };
const ROUTER_RIGHT = { x: 382, y: 154 };

const TARGET_Y: Record<SpecialistId, number> = {
  billing: 34,
  code: 94,
  support: 154,
  data: 214,
  human: 274,
};

function specialistIcon(id: SpecialistId) {
  switch (id) {
    case 'billing':
      return CreditCard;
    case 'code':
      return Code2;
    case 'support':
      return Headphones;
    case 'data':
      return Database;
    case 'human':
      return ShieldAlert;
  }
}

export const AgentRouter: React.FC<AgentRouterProps> = ({
  requests = DEFAULT_REQUESTS,
  confidenceThreshold = 0.65,
  className,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [isRouting, setIsRouting] = useState(false);

  const current = requests[activeIndex] ?? requests[0];
  const isEscalated = current.confidence < confidenceThreshold || current.target === 'human';
  const effectiveTarget: SpecialistId = isEscalated ? 'human' : current.target;
  const activeSpecialist = SPECIALISTS.find((s) => s.id === effectiveTarget) ?? SPECIALISTS[0];

  useEffect(() => {
    setIsRouting(true);
    const t = window.setTimeout(() => setIsRouting(false), 620);
    return () => window.clearTimeout(t);
  }, [activeIndex, pulseKey]);

  const handleSelect = (idx: number) => {
    setActiveIndex(idx);
    setPulseKey((k) => k + 1);
  };

  const incomingPath = `M ${INCOMING_ANCHOR.x} ${INCOMING_ANCHOR.y} C ${INCOMING_ANCHOR.x + 28} ${INCOMING_ANCHOR.y}, ${ROUTER_LEFT.x - 28} ${ROUTER_LEFT.y}, ${ROUTER_LEFT.x} ${ROUTER_LEFT.y}`;

  const getSpecialistPath = (id: SpecialistId) => {
    const ty = TARGET_Y[id];
    const startX = ROUTER_RIGHT.x;
    const startY = ROUTER_CENTER.y;
    const endX = 480;
    const midX = (startX + endX) / 2;
    return `M ${startX} ${startY} C ${midX + 10} ${startY}, ${midX - 10} ${ty}, ${endX} ${ty}`;
  };

  const activeColor = isEscalated ? '#f59e0b' : activeSpecialist.color;
  const activeTargetY = TARGET_Y[effectiveTarget];
  const pillX = 432;
  const pillY = (ROUTER_CENTER.y + activeTargetY) / 2 + (activeTargetY === ROUTER_CENTER.y ? -15 : 0);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header & sample switcher */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="orbit" color={activeColor} size={15} active={isRouting} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Intent Router
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                threshold ≥ {Math.round(confidenceThreshold * 100)}%
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Routes incoming prompts to specialists or escalates low-confidence requests
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPulseKey((k) => k + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          title="Replay routing pulse"
        >
          <RefreshCw className={cn('h-3 w-3', isRouting && 'animate-spin')} />
          Replay
        </button>
      </div>

      {/* Request preset pills */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {requests.map((req, idx) => {
          const selected = idx === activeIndex;
          const lowConf = req.confidence < confidenceThreshold || req.target === 'human';
          return (
            <button
              key={req.id}
              type="button"
              onClick={() => handleSelect(idx)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all',
                selected
                  ? lowConf
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              {lowConf ? (
                <AlertTriangle className="h-3 w-3 shrink-0" />
              ) : (
                <Sparkles className="h-3 w-3 shrink-0 opacity-75" />
              )}
              <span>{req.label}</span>
              <span className="font-mono text-[10px] opacity-75 tabular-nums">
                {Math.round(req.confidence * 100)}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive SVG Routing Canvas */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-2">
        <svg
          key={pulseKey}
          viewBox="0 0 660 308"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Routing ${current.label} to ${activeSpecialist.name} with ${Math.round(current.confidence * 100)}% confidence`}
        >
          <defs>
            <filter id="router-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="active-edge-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={activeColor} stopOpacity="0.35" />
              <stop offset="50%" stopColor={activeColor} stopOpacity="0.95" />
              <stop offset="100%" stopColor={activeColor} stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* Subtle dot grid */}
          <pattern id="router-dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="0.8" fill="var(--border)" opacity="0.7" />
          </pattern>
          <rect x="0" y="0" width="660" height="308" fill="url(#router-dots)" opacity="0.55" />

          {/* Incoming curved edge */}
          <path
            d={incomingPath}
            fill="none"
            stroke="var(--border)"
            strokeWidth="2"
          />
          <path
            d={incomingPath}
            fill="none"
            stroke={activeColor}
            strokeWidth="2"
            strokeOpacity="0.7"
            strokeDasharray="4 4"
            className="animate-aui-dash"
          />
          {/* Travelling light pulse on incoming edge */}
          <circle r="4" fill={activeColor} filter="url(#router-glow)">
            <animateMotion dur="1.4s" repeatCount="indefinite" path={incomingPath} />
          </circle>
          <circle r="2" fill="#ffffff">
            <animateMotion dur="1.4s" repeatCount="indefinite" path={incomingPath} />
          </circle>

          {/* Edges from Router to all Specialists */}
          {SPECIALISTS.map((spec) => {
            const path = getSpecialistPath(spec.id);
            const isChosen = spec.id === effectiveTarget;
            return (
              <g key={spec.id}>
                <path
                  d={path}
                  fill="none"
                  stroke={isChosen ? 'url(#active-edge-grad)' : 'var(--border)'}
                  strokeWidth={isChosen ? 2.4 : 1.25}
                  strokeDasharray={spec.isEscalation && !isChosen ? '3 3' : undefined}
                  opacity={isChosen ? 1 : 0.75}
                />
                {isChosen && (
                  <>
                    <path
                      d={path}
                      fill="none"
                      stroke={activeColor}
                      strokeWidth="5"
                      strokeOpacity="0.14"
                    />
                    <circle r="5" fill={activeColor} opacity="0.35" filter="url(#router-glow)">
                      <animateMotion
                        dur="1.55s"
                        begin="0.2s"
                        repeatCount="indefinite"
                        path={path}
                      />
                    </circle>
                    <circle r="3.2" fill={activeColor} filter="url(#router-glow)">
                      <animateMotion
                        dur="1.55s"
                        begin="0.2s"
                        repeatCount="indefinite"
                        path={path}
                      />
                    </circle>
                    <circle r="1.5" fill="#ffffff">
                      <animateMotion
                        dur="1.55s"
                        begin="0.2s"
                        repeatCount="indefinite"
                        path={path}
                      />
                    </circle>
                  </>
                )}
              </g>
            );
          })}

          {/* Incoming Request Node (Left) */}
          <g transform="translate(12, 92)">
            <rect
              width="164"
              height="124"
              rx="12"
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <rect
              x="10"
              y="10"
              width="58"
              height="18"
              rx="9"
              fill="var(--muted-bg)"
            />
            <text
              x="39"
              y="22.5"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill="var(--text-muted)"
            >
              {current.channel}
            </text>
            <text
              x="152"
              y="22"
              textAnchor="end"
              fontSize="9"
              fontFamily="var(--font-mono)"
              fill="var(--text-subtle)"
            >
              INCOMING
            </text>
            <text x="12" y="46" fontSize="11.5" fontWeight="600" fill="var(--text)">
              {current.label}
            </text>
            <text x="12" y="61" fontSize="9.5" fill="var(--text-muted)">
              {current.sender}
            </text>
            <foreignObject x="12" y="68" width="140" height="48">
              <div
                style={{
                  fontSize: '9.5px',
                  lineHeight: '1.35',
                  color: 'var(--text-muted)',
                  overflow: 'hidden',
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                }}
              >
                “{current.prompt}”
              </div>
            </foreignObject>
            <circle cx="164" cy="62" r="3.5" fill={activeColor} />
          </g>

          {/* Central Router Agent Node */}
          <g transform="translate(254, 108)">
            <rect
              x="-4"
              y="-4"
              width="136"
              height="100"
              rx="16"
              fill={activeColor}
              opacity={isRouting ? 0.16 : 0.08}
            />
            <rect
              width="128"
              height="92"
              rx="13"
              fill="var(--card)"
              stroke={activeColor}
              strokeWidth="1.5"
            />
            <circle cx="0" cy="46" r="3.5" fill={activeColor} />
            <circle cx="128" cy="46" r="3.5" fill={activeColor} />
            <foreignObject x="10" y="10" width="108" height="72">
              <div className="flex h-full flex-col justify-between">
                <div className="flex items-center gap-1.5">
                  <div
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                    style={{ backgroundColor: `${activeColor}1a` }}
                  >
                    <AgentPixelMark variant="orbit" color={activeColor} size={13} active={isRouting} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[10.5px] font-semibold text-[var(--text)]">
                      Router Agent
                    </div>
                    <div className="font-mono text-[8.5px] text-[var(--text-muted)]">
                      gpt-4o-mini
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--border)] pt-1.5 font-mono text-[9px] text-[var(--text-muted)] tabular-nums">
                  <span>{current.latencyMs}ms</span>
                  <span style={{ color: activeColor }} className="font-semibold">
                    {isEscalated ? 'ESCALATE' : 'ROUTED'}
                  </span>
                </div>
              </div>
            </foreignObject>
          </g>

          {/* Specialist Nodes (Right column) */}
          {SPECIALISTS.map((spec) => {
            const cy = TARGET_Y[spec.id];
            const isChosen = spec.id === effectiveTarget;
            const Icon = specialistIcon(spec.id);
            const scorePct = Math.round((current.scores[spec.id] ?? 0) * 100);
            return (
              <g
                key={spec.id}
                transform={`translate(480, ${cy - 22})`}
                className="cursor-pointer"
                onClick={() => {
                  const matchIdx = requests.findIndex(
                    (r) => (r.confidence < confidenceThreshold ? 'human' : r.target) === spec.id
                  );
                  if (matchIdx >= 0) handleSelect(matchIdx);
                }}
              >
                {isChosen && (
                  <rect
                    x="-3"
                    y="-3"
                    width="174"
                    height="50"
                    rx="13"
                    fill={spec.color}
                    opacity="0.14"
                  />
                )}
                <rect
                  width="168"
                  height="44"
                  rx="10"
                  fill="var(--card)"
                  stroke={isChosen ? spec.color : 'var(--border)'}
                  strokeWidth={isChosen ? 1.6 : 1}
                  strokeDasharray={spec.isEscalation && !isChosen ? '4 3' : undefined}
                  opacity={isChosen ? 1 : 0.72}
                />
                <circle
                  cx="0"
                  cy="22"
                  r="3.2"
                  fill={isChosen ? spec.color : 'var(--border)'}
                />
                <foreignObject x="8" y="5" width="154" height="34">
                  <div className="flex h-full items-center justify-between gap-1.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <div
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                        style={{
                          borderColor: isChosen ? `${spec.color}55` : 'var(--border)',
                          backgroundColor: isChosen ? `${spec.color}18` : 'var(--muted-bg)',
                          color: isChosen ? spec.color : 'var(--text-muted)',
                        }}
                      >
                        {spec.isEscalation ? (
                          <User className="h-3.5 w-3.5" />
                        ) : (
                          <Icon className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[10.5px] font-semibold text-[var(--text)]">
                          {spec.name}
                        </div>
                        <div className="truncate text-[8.5px] text-[var(--text-muted)]">
                          {spec.subtitle}
                        </div>
                      </div>
                    </div>
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-medium tabular-nums"
                      style={{
                        backgroundColor: isChosen ? `${spec.color}1a` : 'var(--muted-bg)',
                        color: isChosen ? spec.color : 'var(--text-subtle)',
                      }}
                    >
                      {spec.isEscalation && isEscalated
                        ? 'FALLBACK'
                        : `${scorePct}%`}
                    </span>
                  </div>
                </foreignObject>
              </g>
            );
          })}

          {/* Floating confidence percentage pill on active curved edge */}
          <g transform={`translate(${pillX - 30}, ${pillY - 11})`}>
            <rect
              width="60"
              height="22"
              rx="11"
              fill="var(--card)"
              stroke={activeColor}
              strokeWidth="1.4"
            />
            <text
              x="30"
              y="14.5"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              fill={activeColor}
            >
              {Math.round(current.confidence * 100)}%
            </text>
          </g>
        </svg>
      </div>

      {/* Footer decision trace */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--card)] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2 text-[11.5px]">
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium',
              isEscalated
                ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
            )}
          >
            {isEscalated ? (
              <>
                <AlertTriangle className="h-3 w-3" />
                Low confidence
              </>
            ) : (
              <>
                <ArrowRight className="h-3 w-3" />
                {activeSpecialist.name}
              </>
            )}
          </span>
          <span className="truncate text-[var(--text-muted)]">{current.reason}</span>
        </div>
        <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
          {current.latencyMs}ms · p={current.confidence.toFixed(2)}
        </span>
      </div>
    </div>
  );
};

export default function AgentRouterDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AgentRouter />
    </div>
  );
}
