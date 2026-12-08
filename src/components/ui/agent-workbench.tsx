import React, { useState, useEffect } from 'react';
import {
  FileCode,
  FileText,
  Pause,
  Play,
  User,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo, resolveBrandKey } from '../../lib/brand-logos';

export type WorkbenchNodeKind = 'file' | 'tool';

export interface WorkbenchPeripheral {
  id: string;
  label: string;
  sublabel: string;
  kind: WorkbenchNodeKind;
  color: string;
  previewTitle: string;
  previewCode: string;
  metric: string;
  // Position in 660x320 SVG space
  x: number;
  y: number;
  side: 'left' | 'right';
}

export interface AgentWorkbenchProps {
  requester?: { name: string; prompt: string };
  peripherals?: WorkbenchPeripheral[];
  className?: string;
}

const DEFAULT_PERIPHERALS: WorkbenchPeripheral[] = [
  {
    id: 'file-webhook',
    label: 'webhooks.ts',
    sublabel: '214 lines · attached',
    kind: 'file',
    color: '#6366f1',
    previewTitle: 'Reading webhooks.ts:84–112',
    previewCode: 'if (!verifySignature(rawBody, sig)) throw new HttpError(401);',
    metric: '420 tok',
    x: 16,
    y: 190,
    side: 'left',
  },
  {
    id: 'file-schema',
    label: 'retries.sql',
    sublabel: '48 lines · attached',
    kind: 'file',
    color: '#0ea5e9',
    previewTitle: 'Inspecting retries.sql schema',
    previewCode: 'ALTER TABLE webhook_jobs ADD COLUMN next_retry_at TIMESTAMPTZ;',
    metric: '190 tok',
    x: 16,
    y: 252,
    side: 'left',
  },
  {
    id: 'tool-github',
    label: 'GitHub MCP',
    sublabel: 'repo & diff tools',
    kind: 'tool',
    color: '#8b5cf6',
    previewTitle: 'github.get_pull_diff(#418)',
    previewCode: '+18 / -4 lines across src/webhooks.ts, tests/retry.spec.ts',
    metric: '112ms',
    x: 492,
    y: 34,
    side: 'right',
  },
  {
    id: 'tool-postgres',
    label: 'Postgres',
    sublabel: 'staging-read-write',
    kind: 'tool',
    color: '#10b981',
    previewTitle: 'pg.explain_query("webhook_jobs")',
    previewCode: 'Index Scan using idx_webhook_next_retry (cost=0.14..4.21)',
    metric: '38ms',
    x: 492,
    y: 112,
    side: 'right',
  },
  {
    id: 'tool-vercel',
    label: 'Vercel Sandbox',
    sublabel: 'preview & vitest',
    kind: 'tool',
    color: '#1d93d2',
    previewTitle: 'vercel preview · tests/retry.spec.ts',
    previewCode: '✓ exponential backoff jitter (12ms) · 16/16 passing',
    metric: '640ms',
    x: 492,
    y: 190,
    side: 'right',
  },
  {
    id: 'tool-linear',
    label: 'Linear MCP',
    sublabel: 'ENG-418 sync',
    kind: 'tool',
    color: '#5E6AD2',
    previewTitle: 'linear.update_issue("ENG-418")',
    previewCode: 'Status: In Review · linked PR #418 + staging benchmark',
    metric: '185ms',
    x: 492,
    y: 258,
    side: 'right',
  },
];

// Center Agent Card box in 660x320 SVG
const AGENT_BOX = { x: 222, y: 74, w: 214, h: 172 };
const REQUESTER_BOX = { x: 16, y: 56, w: 152, h: 80 };

function fileIcon(id: string) {
  return id.includes('sql') ? FileText : FileCode;
}

function toolBrandName(p: WorkbenchPeripheral): string {
  if (resolveBrandKey(p.label)) return p.label;
  if (resolveBrandKey(p.id)) return p.id;
  if (p.id.includes('vitest')) return 'terminal';
  return p.label;
}

export const AgentWorkbench: React.FC<AgentWorkbenchProps> = ({
  requester = { name: 'You', prompt: 'Ship idempotent webhook retries with backoff' },
  peripherals = DEFAULT_PERIPHERALS,
  className,
}) => {
  const [activeId, setActiveId] = useState<string>(peripherals[4]?.id ?? peripherals[0]?.id ?? 'tool-vercel');
  const [autoCycle, setAutoCycle] = useState<boolean>(true);

  useEffect(() => {
    if (!autoCycle) return;
    const ids = peripherals.map((p) => p.id);
    const interval = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = ids.indexOf(prev);
        return ids[(idx + 1) % ids.length] ?? ids[0];
      });
    }, 2400);
    return () => window.clearInterval(interval);
  }, [autoCycle, peripherals]);

  const activeNode = peripherals.find((p) => p.id === activeId) ?? peripherals[0];

  const requesterPath = `M ${REQUESTER_BOX.x + REQUESTER_BOX.w} ${REQUESTER_BOX.y + REQUESTER_BOX.h / 2} C ${REQUESTER_BOX.x + REQUESTER_BOX.w + 26} ${REQUESTER_BOX.y + REQUESTER_BOX.h / 2}, ${AGENT_BOX.x - 26} ${AGENT_BOX.y + 42}, ${AGENT_BOX.x} ${AGENT_BOX.y + 42}`;

  const getPeripheralPath = (p: WorkbenchPeripheral) => {
    if (p.side === 'left') {
      const startX = p.x + 152;
      const startY = p.y + 23;
      const endX = AGENT_BOX.x;
      const endY = AGENT_BOX.y + 124;
      return `M ${startX} ${startY} C ${startX + 26} ${startY}, ${endX - 24} ${endY}, ${endX} ${endY}`;
    } else {
      const startX = AGENT_BOX.x + AGENT_BOX.w;
      const startY = AGENT_BOX.y + AGENT_BOX.h / 2;
      const endX = p.x;
      const endY = p.y + 23;
      const midX = (startX + endX) / 2;
      return `M ${startX} ${startY} C ${midX + 6} ${startY}, ${midX - 6} ${endY}, ${endX} ${endY}`;
    }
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
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="bot" color={activeNode.color} size={14} active={autoCycle} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Agent Workbench
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium"
                style={{
                  backgroundColor: `${activeNode.color}18`,
                  color: activeNode.color,
                }}
              >
                {activeNode.kind === 'tool' ? (
                  <BrandLogo name={toolBrandName(activeNode)} size={13} />
                ) : (
                  <span
                    className="h-1.5 w-1.5 animate-pulse rounded-full"
                    style={{ backgroundColor: activeNode.color }}
                  />
                )}
                {activeNode.label}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Click any attached file or connected tool to inspect live agent activity
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAutoCycle((c) => !c)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          {autoCycle ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {autoCycle ? 'Auto-cycling' : 'Paused'}
        </button>
      </div>

      {/* Spatial SVG Workbench */}
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-2">
        <svg viewBox="0 0 660 320" className="h-auto w-full select-none" role="img" aria-label="Spatial agent workbench diagram">
          <defs>
            <pattern id="wb-grid" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="0.85" fill="var(--border)" opacity="0.65" />
            </pattern>
            <filter id="wb-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="660" height="320" fill="url(#wb-grid)" opacity="0.6" />

          {/* Requester -> Agent curved edge */}
          <path
            d={requesterPath}
            fill="none"
            stroke="var(--border)"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />

          {/* Peripheral curved SVG connectors + travelling light pulse on active tool/file */}
          {peripherals.map((p) => {
            const path = getPeripheralPath(p);
            const isActive = p.id === activeNode.id;
            return (
              <g key={p.id}>
                <path
                  d={path}
                  fill="none"
                  stroke={isActive ? p.color : 'var(--border)'}
                  strokeWidth={isActive ? 2.2 : 1.2}
                  strokeOpacity={isActive ? 0.9 : 0.8}
                />
                {isActive && (
                  <>
                    <path
                      d={path}
                      fill="none"
                      stroke={p.color}
                      strokeWidth="5.5"
                      strokeOpacity="0.14"
                    />
                    <circle r="4.5" fill={p.color} opacity="0.4" filter="url(#wb-glow)">
                      <animateMotion dur="1.4s" repeatCount="indefinite" path={path} />
                    </circle>
                    <circle r="2.8" fill={p.color} filter="url(#wb-glow)">
                      <animateMotion dur="1.4s" repeatCount="indefinite" path={path} />
                    </circle>
                    <circle r="1.3" fill="#ffffff">
                      <animateMotion dur="1.4s" repeatCount="indefinite" path={path} />
                    </circle>
                  </>
                )}
              </g>
            );
          })}

          {/* Requester Pill Card (Top Left) */}
          <g transform={`translate(${REQUESTER_BOX.x}, ${REQUESTER_BOX.y})`}>
            <rect
              width={REQUESTER_BOX.w}
              height={REQUESTER_BOX.h}
              rx="14"
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth="1.1"
            />
            <circle cx={REQUESTER_BOX.w} cy={REQUESTER_BOX.h / 2} r="3" fill="var(--text-subtle)" />
            <foreignObject x="10" y="9" width={REQUESTER_BOX.w - 20} height={REQUESTER_BOX.h - 18}>
              <div className="flex h-full flex-col justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--muted-bg)] text-[var(--text)]">
                    <User className="h-3 w-3" />
                  </span>
                  <span className="text-[10.5px] font-semibold text-[var(--text)]">
                    {requester.name}
                  </span>
                  <span className="ml-auto rounded-full bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[8px] text-[var(--text-muted)]">
                    PROMPT
                  </span>
                </div>
                <p className="line-clamp-2 text-[9.5px] leading-snug text-[var(--text-muted)]">
                  “{requester.prompt}”
                </p>
              </div>
            </foreignObject>
          </g>

          {/* Attached Files label */}
          <text
            x="20"
            y="179"
            fontSize="8.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--text-subtle)"
          >
            ATTACHED FILES
          </text>

          {/* Connected Tools label */}
          <text
            x="496"
            y="24"
            fontSize="8.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--text-subtle)"
          >
            CONNECTED TOOLS
          </text>

          {/* Central Agent Card with Active Work Preview */}
          <g transform={`translate(${AGENT_BOX.x}, ${AGENT_BOX.y})`}>
            <rect
              x="-4"
              y="-4"
              width={AGENT_BOX.w + 8}
              height={AGENT_BOX.h + 8}
              rx="18"
              fill={activeNode.color}
              opacity="0.1"
            />
            <rect
              width={AGENT_BOX.w}
              height={AGENT_BOX.h}
              rx="14"
              fill="var(--card)"
              stroke={activeNode.color}
              strokeWidth="1.5"
            />
            <circle cx="0" cy="42" r="3" fill="var(--text-subtle)" />
            <circle
              cx="0"
              cy="124"
              r="3"
              fill={activeNode.side === 'left' ? activeNode.color : 'var(--border)'}
            />
            <circle
              cx={AGENT_BOX.w}
              cy={AGENT_BOX.h / 2}
              r="3.2"
              fill={activeNode.side === 'right' ? activeNode.color : 'var(--border)'}
            />

            <foreignObject x="12" y="12" width={AGENT_BOX.w - 24} height={AGENT_BOX.h - 24}>
              <div className="flex h-full flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-7 w-7 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${activeNode.color}1a` }}
                    >
                      <AgentPixelMark variant="bot" color={activeNode.color} size={14} active />
                    </div>
                    <div>
                      <div className="text-[11.5px] font-semibold text-[var(--text)]">
                        Builder Agent
                      </div>
                      <div className="flex items-center gap-1 font-mono text-[8.5px] text-[var(--text-muted)]">
                        <BrandLogo name="claude" size={10} />
                        <span>claude-3.7-sonnet</span>
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[8px] font-semibold text-emerald-600 dark:text-emerald-400">
                    LIVE
                  </span>
                </div>

                {/* Active Work Preview Pane */}
                <div className="rounded-lg border border-[var(--border)] bg-[var(--preview)] p-2">
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span
                      className="truncate font-mono text-[8.5px] font-semibold"
                      style={{ color: activeNode.color }}
                    >
                      {activeNode.previewTitle}
                    </span>
                    <span className="shrink-0 font-mono text-[8px] text-[var(--text-subtle)] tabular-nums">
                      {activeNode.metric}
                    </span>
                  </div>
                  <div className="line-clamp-3 font-mono text-[8.5px] leading-relaxed text-[var(--text-muted)]">
                    {activeNode.previewCode}
                  </div>
                </div>

                <div className="flex items-center justify-between font-mono text-[8.5px] text-[var(--text-subtle)] tabular-nums">
                  <span>2 files · 4 tools</span>
                  <span>step 4/6</span>
                </div>
              </div>
            </foreignObject>
          </g>

          {/* Peripheral Cards (Files & Tools) */}
          {peripherals.map((p) => {
            const isActive = p.id === activeNode.id;
            const FileIcon = fileIcon(p.id);
            const cardW = 152;
            const cardH = 46;

            return (
              <g
                key={p.id}
                transform={`translate(${p.x}, ${p.y})`}
                className="cursor-pointer"
                onClick={() => {
                  setAutoCycle(false);
                  setActiveId(p.id);
                }}
              >
                {isActive && (
                  <rect
                    x="-3"
                    y="-3"
                    width={cardW + 6}
                    height={cardH + 6}
                    rx="13"
                    fill={p.color}
                    opacity="0.14"
                  />
                )}
                <rect
                  width={cardW}
                  height={cardH}
                  rx="10"
                  fill="var(--card)"
                  stroke={isActive ? p.color : 'var(--border)'}
                  strokeWidth={isActive ? 1.5 : 1}
                />
                <circle
                  cx={p.side === 'left' ? cardW : 0}
                  cy={cardH / 2}
                  r="3"
                  fill={isActive ? p.color : 'var(--border)'}
                />
                <foreignObject x="8" y="6" width={cardW - 16} height={cardH - 12}>
                  <div className="flex h-full items-center gap-2">
                    <div
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text)]"
                      style={{
                        backgroundColor: isActive ? `${p.color}1c` : 'var(--muted-bg)',
                        color: p.kind === 'file' ? (isActive ? p.color : 'var(--text-muted)') : undefined,
                      }}
                    >
                      {p.kind === 'tool' ? (
                        <BrandLogo name={toolBrandName(p)} size={18} />
                      ) : (
                        <FileIcon className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[10px] font-semibold text-[var(--text)]">
                        {p.label}
                      </div>
                      <div className="truncate font-mono text-[8.5px] text-[var(--text-muted)]">
                        {p.sublabel}
                      </div>
                    </div>
                    {isActive && (
                      <span
                        className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                    )}
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default function AgentWorkbenchDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AgentWorkbench />
    </div>
  );
}
