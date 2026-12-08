import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RotateCcw,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface ThreatFlow {
  id: string;
  label: string;
  fixedLabel?: string;
  from: string;
  to: string;
  classification: string;
  fixedClassification?: string;
  transport: string;
  isRisky?: boolean;
}

export interface ThreatModelProps {
  defaultFixed?: boolean;
  className?: string;
}

const FLOWS: ThreatFlow[] = [
  {
    id: 'browser-runtime',
    label: 'Prompt + Session JWT',
    from: 'User Browser',
    to: 'Agent Orchestrator',
    classification: 'Authenticated user input',
    transport: 'TLS 1.3 · HttpOnly JWT',
  },
  {
    id: 'runtime-pii-llm',
    label: 'Unredacted SSN + Email',
    fixedLabel: 'Tokenized [PII_1] + [PII_2]',
    from: 'Agent Orchestrator',
    to: 'External LLM API',
    classification: 'CRITICAL: Raw PII crossing trust boundary',
    fixedClassification: 'SAFE: Redacted vault tokens only',
    transport: 'TLS 1.3 · Egress policy',
    isRisky: true,
  },
  {
    id: 'runtime-webhook',
    label: 'Scoped Tool Query',
    from: 'Tool Sandbox',
    to: 'CRM Webhook',
    classification: 'Read-only customer ID',
    transport: 'mTLS · Scoped OAuth',
  },
  {
    id: 'llm-runtime',
    label: 'Structured Completion',
    from: 'External LLM API',
    to: 'Agent Orchestrator',
    classification: 'Untrusted model output (schema-validated)',
    transport: 'TLS 1.3 · JSON schema guard',
  },
];

export const ThreatModel: React.FC<ThreatModelProps> = ({
  defaultFixed = false,
  className,
}) => {
  const [piiFixed, setPiiFixed] = useState(defaultFixed);
  const [selectedFlowId, setSelectedFlowId] = useState<string>('runtime-pii-llm');

  const selectedFlow = FLOWS.find((f) => f.id === selectedFlowId) ?? FLOWS[1];
  const riskyActive = !piiFixed;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] transition-colors',
              riskyActive ? 'bg-rose-500/10' : 'bg-emerald-500/10'
            )}
          >
            <AgentPixelMark
              variant="shield"
              size={16}
              color={riskyActive ? '#e11d48' : '#10b981'}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight">
                Threat Model
              </h3>
              {riskyActive ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-3 w-3" />
                  1 Critical PII Leak
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3 w-3" />
                  All Boundaries Safe
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Trust boundaries &amp; live data-flow inspection across browser, runtime, and external APIs
            </p>
          </div>
        </div>

        {/* One-click Fix / Revert Action */}
        <div className="flex items-center gap-2">
          {riskyActive ? (
            <button
              type="button"
              onClick={() => {
                setPiiFixed(true);
                setSelectedFlowId('runtime-pii-llm');
              }}
              className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              Apply PII redaction fix
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPiiFixed(false);
                setSelectedFlowId('runtime-pii-llm');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Simulate leak
            </button>
          )}
        </div>
      </div>

      {/* Interactive SVG Trust-Boundary Diagram */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2 overflow-hidden">
        <svg
          viewBox="0 0 760 300"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Agent threat model data-flow diagram"
        >
          <defs>
            <marker
              id="tm-arrow-neutral"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d93d2" />
            </marker>
            <marker
              id="tm-arrow-risk"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48" />
            </marker>
            <marker
              id="tm-arrow-safe"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
            <filter id="tm-glow-red" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Trust Boundary 1: User Browser */}
          <g>
            <rect
              x="16"
              y="22"
              width="174"
              height="256"
              rx="14"
              fill="var(--preview)"
              stroke="var(--text-subtle)"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
            <text
              x="30"
              y="44"
              fill="var(--text-muted)"
              fontSize="10.5"
              fontWeight="600"
              letterSpacing="0.04em"
            >
              USER BROWSER
            </text>
            <text x="30" y="59" fill="var(--text-subtle)" fontSize="9.5" fontFamily="var(--font-mono)">
              Untrusted Client
            </text>

            {/* Browser Node */}
            <rect
              x="32"
              y="98"
              width="142"
              height="74"
              rx="10"
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <text x="46" y="124" fill="var(--text)" fontSize="12" fontWeight="600">
              Web Chat UI
            </text>
            <text x="46" y="142" fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-mono)">
              user_input + cookie
            </text>
            <rect x="46" y="151" width="66" height="13" rx="6" fill="rgba(29,147,210,0.12)" />
            <text x="54" y="160.5" fill="#1d93d2" fontSize="8.5" fontWeight="600">
              TLS 1.3
            </text>
          </g>

          {/* Trust Boundary 2: Agent Runtime */}
          <g>
            <rect
              x="252"
              y="22"
              width="256"
              height="256"
              rx="14"
              fill="var(--preview)"
              stroke="#1d93d2"
              strokeOpacity="0.45"
              strokeWidth="1.3"
              strokeDasharray="5 4"
            />
            <text
              x="266"
              y="44"
              fill="#1d93d2"
              fontSize="10.5"
              fontWeight="600"
              letterSpacing="0.04em"
            >
              AGENT RUNTIME
            </text>
            <text x="266" y="59" fill="var(--text-subtle)" fontSize="9.5" fontFamily="var(--font-mono)">
              VPC Private Zone
            </text>

            {/* Orchestrator Node */}
            <rect
              x="270"
              y="76"
              width="220"
              height="68"
              rx="10"
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <circle cx="288" cy="100" r="6" fill="#1d93d2" fillOpacity="0.18" />
            <circle cx="288" cy="100" r="3" fill="#1d93d2" />
            <text x="301" y="104" fill="var(--text)" fontSize="12" fontWeight="600">
              Agent Orchestrator
            </text>
            <text x="284" y="124" fill="var(--text-muted)" fontSize="9.8" fontFamily="var(--font-mono)">
              context + tool_router
            </text>

            {/* PII Guardrail Node (lights emerald when active) */}
            <rect
              x="270"
              y="156"
              width="220"
              height="44"
              rx="9"
              fill={piiFixed ? 'rgba(16,185,129,0.12)' : 'rgba(225,29,72,0.08)'}
              stroke={piiFixed ? '#10b981' : '#e11d48'}
              strokeWidth="1.2"
              strokeDasharray={piiFixed ? undefined : '4 3'}
            />
            <text
              x="284"
              y="175"
              fill={piiFixed ? '#10b981' : '#e11d48'}
              fontSize="11"
              fontWeight="600"
            >
              {piiFixed ? 'PII Redactor: ACTIVE' : 'PII Redactor: BYPASSED'}
            </text>
            <text x="284" y="191" fill="var(--text-muted)" fontSize="9.2" fontFamily="var(--font-mono)">
              {piiFixed ? 'SSN / Email masked -> vault' : 'Raw entities leaking to egress'}
            </text>

            {/* Tool Sandbox Node */}
            <rect
              x="270"
              y="212"
              width="220"
              height="52"
              rx="10"
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <text x="284" y="234" fill="var(--text)" fontSize="11.5" fontWeight="600">
              Tool Sandbox
            </text>
            <text x="284" y="251" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-mono)">
              scoped_oauth · read_only
            </text>
          </g>

          {/* Trust Boundary 3: External APIs */}
          <g>
            <rect
              x="570"
              y="22"
              width="174"
              height="256"
              rx="14"
              fill="var(--preview)"
              stroke="var(--text-subtle)"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
            <text
              x="584"
              y="44"
              fill="var(--text-muted)"
              fontSize="10.5"
              fontWeight="600"
              letterSpacing="0.04em"
            >
              EXTERNAL APIS
            </text>
            <text x="584" y="59" fill="var(--text-subtle)" fontSize="9.5" fontFamily="var(--font-mono)">
              3rd-Party Egress
            </text>

            {/* LLM API Node */}
            <rect
              x="586"
              y="78"
              width="142"
              height="74"
              rx="10"
              fill="var(--card)"
              stroke={riskyActive ? '#e11d48' : 'var(--border)'}
              strokeWidth={riskyActive ? '1.6' : '1.2'}
            />
            <text x="600" y="104" fill="var(--text)" fontSize="12" fontWeight="600">
              LLM Provider
            </text>
            <text x="600" y="122" fill="var(--text-muted)" fontSize="9.8" fontFamily="var(--font-mono)">
              api.model.cloud
            </text>
            <text
              x="600"
              y="140"
              fill={riskyActive ? '#e11d48' : '#10b981'}
              fontSize="9"
              fontWeight="600"
            >
              {riskyActive ? 'Receives raw PII!' : 'Zero PII exposure'}
            </text>

            {/* CRM Webhook Node */}
            <rect
              x="586"
              y="196"
              width="142"
              height="66"
              rx="10"
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <text x="600" y="222" fill="var(--text)" fontSize="12" fontWeight="600">
              CRM Webhook
            </text>
            <text x="600" y="240" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-mono)">
              GET /customers/:id
            </text>
          </g>

          {/* Flow 1: Browser -> Runtime */}
          <g
            onClick={() => setSelectedFlowId('browser-runtime')}
            className="cursor-pointer"
          >
            <path
              d="M 174 128 C 214 128, 224 106, 268 106"
              fill="none"
              stroke="#1d93d2"
              strokeWidth={selectedFlowId === 'browser-runtime' ? 2.6 : 1.8}
              markerEnd="url(#tm-arrow-neutral)"
            />
            <rect
              x="179"
              y="79"
              width="86"
              height="20"
              rx="10"
              fill="var(--card)"
              stroke={selectedFlowId === 'browser-runtime' ? '#1d93d2' : 'var(--border)'}
            />
            <text
              x="222"
              y="92.5"
              textAnchor="middle"
              fill="var(--text)"
              fontSize="8.5"
              fontWeight="600"
            >
              Prompt + JWT
            </text>
          </g>

          {/* Flow 2: Runtime -> LLM (CRITICAL PII or FIXED EMERALD) */}
          <g
            onClick={() => setSelectedFlowId('runtime-pii-llm')}
            className="cursor-pointer"
          >
            <path
              d={
                piiFixed
                  ? 'M 490 176 C 534 176, 536 106, 584 106'
                  : 'M 490 100 C 532 100, 540 100, 584 100'
              }
              fill="none"
              stroke={piiFixed ? '#10b981' : '#e11d48'}
              strokeWidth={selectedFlowId === 'runtime-pii-llm' ? 3 : 2.3}
              strokeDasharray={piiFixed ? undefined : '6 4'}
              className={piiFixed ? undefined : 'animate-aui-dash'}
              filter={piiFixed ? undefined : 'url(#tm-glow-red)'}
              markerEnd={piiFixed ? 'url(#tm-arrow-safe)' : 'url(#tm-arrow-risk)'}
            />
            <rect
              x="491"
              y={piiFixed ? 68 : 66}
              width="98"
              height="22"
              rx="11"
              fill={piiFixed ? 'rgba(16,185,129,0.16)' : 'rgba(225,29,72,0.16)'}
              stroke={piiFixed ? '#10b981' : '#e11d48'}
              strokeWidth="1.2"
            />
            <text
              x="540"
              y={piiFixed ? 82 : 80}
              textAnchor="middle"
              fill={piiFixed ? '#10b981' : '#e11d48'}
              fontSize="8.5"
              fontWeight="700"
            >
              {piiFixed ? 'Masked [PII_1]' : 'SSN + Email (PII)'}
            </text>
          </g>

          {/* Flow 4: LLM -> Runtime return */}
          <g
            onClick={() => setSelectedFlowId('llm-runtime')}
            className="cursor-pointer"
          >
            <path
              d="M 586 130 C 546 130, 536 124, 492 124"
              fill="none"
              stroke="#1d93d2"
              strokeOpacity="0.7"
              strokeWidth={selectedFlowId === 'llm-runtime' ? 2.4 : 1.5}
              markerEnd="url(#tm-arrow-neutral)"
            />
            <rect
              x="498"
              y="135"
              width="82"
              height="18"
              rx="9"
              fill="var(--card)"
              stroke={selectedFlowId === 'llm-runtime' ? '#1d93d2' : 'var(--border)'}
            />
            <text
              x="539"
              y="147"
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="8.2"
              fontWeight="500"
            >
              JSON Response
            </text>
          </g>

          {/* Flow 3: Sandbox -> CRM Webhook */}
          <g
            onClick={() => setSelectedFlowId('runtime-webhook')}
            className="cursor-pointer"
          >
            <path
              d="M 490 236 L 584 236"
              fill="none"
              stroke="#10b981"
              strokeWidth={selectedFlowId === 'runtime-webhook' ? 2.6 : 1.8}
              markerEnd="url(#tm-arrow-safe)"
            />
            <rect
              x="497"
              y="246"
              width="82"
              height="19"
              rx="9.5"
              fill="var(--card)"
              stroke={selectedFlowId === 'runtime-webhook' ? '#10b981' : 'var(--border)'}
            />
            <text
              x="538"
              y="258.5"
              textAnchor="middle"
              fill="var(--text)"
              fontSize="8.3"
              fontWeight="600"
            >
              Scoped Query
            </text>
          </g>
        </svg>
      </div>

      {/* Selected Flow Inspector + Inline Remediation */}
      <div
        className={cn(
          'mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border px-3 py-2.5 text-[11px] transition-colors',
          selectedFlow.isRisky && !piiFixed
            ? 'border-rose-500/40 bg-rose-500/8'
            : selectedFlow.isRisky && piiFixed
              ? 'border-emerald-500/40 bg-emerald-500/8'
              : 'border-[var(--border)] bg-[var(--preview)]'
        )}
      >
        <div className="flex items-start gap-2 min-w-0 flex-1">
          {selectedFlow.isRisky && !piiFixed ? (
            <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
          ) : selectedFlow.isRisky && piiFixed ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
          ) : (
            <Lock className="h-3.5 w-3.5 text-[#1d93d2] shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[var(--text)]">
                {selectedFlow.from} → {selectedFlow.to}
              </span>
              <span className="rounded bg-[var(--card)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text)]">
                {selectedFlow.isRisky && piiFixed
                  ? selectedFlow.fixedLabel
                  : selectedFlow.label}
              </span>
            </div>
            <p className="mt-0.5 text-[var(--text-muted)]">
              {selectedFlow.isRisky && piiFixed
                ? selectedFlow.fixedClassification
                : selectedFlow.classification}{' '}
              · <span className="font-mono text-[10px]">{selectedFlow.transport}</span>
            </p>
          </div>
        </div>

        {selectedFlow.isRisky && !piiFixed && (
          <button
            type="button"
            onClick={() => setPiiFixed(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors cursor-pointer shrink-0"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Apply PII redaction fix
          </button>
        )}
      </div>
    </div>
  );
};

export default function ThreatModelDemo() {
  return <ThreatModel />;
}
