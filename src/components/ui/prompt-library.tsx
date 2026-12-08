import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, RotateCcw, Sparkles, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface PromptVariableDef {
  key: string;
  placeholder: string;
  example: string;
  required?: boolean;
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: string;
  agentVariant: AgentMarkVariant;
  agentColor: string;
  /** Template text using {{variable}} tokens */
  template: string;
  variables: Record<string, PromptVariableDef>;
}

export interface PromptLibraryProps {
  templates: PromptTemplate[];
  onUsePrompt?: (assembled: string, template: PromptTemplate) => void;
  className?: string;
}

type Segment =
  | { type: 'text'; value: string }
  | { type: 'var'; key: string };

function parseTemplate(template: string): Segment[] {
  const regex = /\{\{([a-zA-Z0-9_]+)\}\}/g;
  const segments: Segment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(template)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: template.slice(lastIndex, match.index) });
    }
    segments.push({ type: 'var', key: match[1] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < template.length) {
    segments.push({ type: 'text', value: template.slice(lastIndex) });
  }
  return segments;
}

export const PromptLibrary: React.FC<PromptLibraryProps> = ({
  templates,
  onUsePrompt,
  className,
}) => {
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? '');
  const [valuesByTemplate, setValuesByTemplate] = useState<Record<string, Record<string, string>>>(
    () => ({})
  );
  const [copied, setCopied] = useState(false);
  const [usedBanner, setUsedBanner] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedId) ?? templates[0],
    [templates, selectedId]
  );

  const currentValues = useMemo(
    () => (activeTemplate ? valuesByTemplate[activeTemplate.id] ?? {} : {}),
    [activeTemplate, valuesByTemplate]
  );

  const segments = useMemo(
    () => (activeTemplate ? parseTemplate(activeTemplate.template) : []),
    [activeTemplate]
  );

  const uniqueVarKeys = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const seg of segments) {
      if (seg.type === 'var' && !seen.has(seg.key)) {
        seen.add(seg.key);
        list.push(seg.key);
      }
    }
    return list;
  }, [segments]);

  const requiredKeys = useMemo(() => {
    if (!activeTemplate) return [];
    return uniqueVarKeys.filter((k) => activeTemplate.variables[k]?.required !== false);
  }, [activeTemplate, uniqueVarKeys]);

  const filledRequiredCount = requiredKeys.filter(
    (k) => (currentValues[k] ?? '').trim().length > 0
  ).length;
  const allRequiredFilled =
    requiredKeys.length > 0 && filledRequiredCount === requiredKeys.length;

  const assembledPrompt = useMemo(() => {
    if (!activeTemplate) return '';
    return segments
      .map((seg) => {
        if (seg.type === 'text') return seg.value;
        const val = (currentValues[seg.key] ?? '').trim();
        return val ? val : `{{${seg.key}}}`;
      })
      .join('');
  }, [activeTemplate, segments, currentValues]);

  const updateVar = (key: string, val: string) => {
    if (!activeTemplate) return;
    setValuesByTemplate((prev) => ({
      ...prev,
      [activeTemplate.id]: {
        ...(prev[activeTemplate.id] ?? {}),
        [key]: val,
      },
    }));
  };

  const handleFillExamples = () => {
    if (!activeTemplate) return;
    const filled: Record<string, string> = {};
    for (const key of uniqueVarKeys) {
      filled[key] = activeTemplate.variables[key]?.example ?? '';
    }
    setValuesByTemplate((prev) => ({
      ...prev,
      [activeTemplate.id]: filled,
    }));
  };

  const handleClear = () => {
    if (!activeTemplate) return;
    setValuesByTemplate((prev) => ({
      ...prev,
      [activeTemplate.id]: {},
    }));
  };

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(assembledPrompt).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const handleUse = () => {
    if (!activeTemplate || !allRequiredFilled) return;
    onUsePrompt?.(assembledPrompt, activeTemplate);
    setUsedBanner(`Inserted "${activeTemplate.title}" into composer`);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setUsedBanner(null), 2600);
  };

  if (!activeTemplate) return null;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 sm:p-5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Template Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {templates.map((tpl) => {
            const isSelected = tpl.id === activeTemplate.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSelectedId(tpl.id);
                  setUsedBanner(null);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all duration-150',
                  isSelected
                    ? 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                    : 'border-transparent bg-transparent text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                )}
              >
                <AgentPixelMark
                  variant={tpl.agentVariant}
                  color={tpl.agentColor}
                  size={12}
                />
                <span>{tpl.title}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleFillExamples}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
          >
            <Sparkles className="h-3 w-3" />
            Fill sample
          </button>
          {Object.values(currentValues).some((v) => v.trim().length > 0) && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
              title="Clear variables"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Editable Template Sentence */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
            {activeTemplate.category} Template
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
              allRequiredFilled
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
            )}
          >
            {allRequiredFilled ? (
              <Check className="h-3 w-3" />
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            )}
            {filledRequiredCount}/{requiredKeys.length} required
          </span>
        </div>

        <p className="text-sm leading-8 text-[var(--text)]">
          {segments.map((seg, idx) => {
            if (seg.type === 'text') {
              return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
            }
            const def = activeTemplate.variables[seg.key];
            const val = currentValues[seg.key] ?? '';
            const isFilled = val.trim().length > 0;
            const isRequired = def?.required !== false;
            const displayLength = Math.max(
              (val || def?.placeholder || seg.key).length + 1,
              8
            );

            return (
              <span
                key={`${seg.key}-${idx}`}
                className={cn(
                  'inline-flex items-center align-baseline mx-0.5 rounded-md border px-1.5 py-0.5 transition-all duration-150 focus-within:ring-2 focus-within:ring-[var(--accent-soft)] focus-within:border-[var(--accent)]',
                  isFilled
                    ? 'border-emerald-500/35 bg-emerald-500/[0.07]'
                    : isRequired
                      ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)]'
                      : 'border-[var(--border)] bg-[var(--muted-bg)]'
                )}
              >
                <span className="font-mono text-[10px] text-[var(--text-subtle)] select-none mr-1">
                  {seg.key}:
                </span>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => updateVar(seg.key, e.target.value)}
                  placeholder={def?.placeholder ?? seg.key}
                  aria-label={`Variable ${seg.key}`}
                  style={{ width: `${Math.min(displayLength, 28)}ch` }}
                  className="bg-transparent font-mono text-xs font-medium text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none leading-5"
                />
              </span>
            );
          })}
        </p>
      </div>

      {/* Live Assembled Prompt Preview */}
      <div className="mt-3 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] p-3.5">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            Assembled prompt preview
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <p className="font-mono text-xs leading-relaxed text-[var(--text)] break-words">
          {segments.map((seg, idx) => {
            if (seg.type === 'text') {
              return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
            }
            const val = (currentValues[seg.key] ?? '').trim();
            if (val) {
              return (
                <span
                  key={idx}
                  className="rounded px-1 py-0.5 bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                >
                  {val}
                </span>
              );
            }
            return (
              <span
                key={idx}
                className="rounded px-1 py-0.5 bg-[var(--muted-bg)] text-[var(--text-subtle)]"
              >
                {`{{${seg.key}}}`}
              </span>
            );
          })}
        </p>
      </div>

      {/* Footer Action Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="min-h-[20px] text-xs">
          {usedBanner ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400 animate-aui-fade-up">
              <Check className="h-3.5 w-3.5" />
              {usedBanner}
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">
              {allRequiredFilled
                ? 'Ready to run in composer'
                : 'Fill all required inline pills to continue'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleUse}
          disabled={!allRequiredFilled}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-medium transition-all',
            allRequiredFilled
              ? 'aui-btn-primary cursor-pointer'
              : 'border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text-subtle)] cursor-not-allowed'
          )}
        >
          <span>Use prompt</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

const DEMO_TEMPLATES: PromptTemplate[] = [
  {
    id: 'code-review',
    title: 'Code Review',
    category: 'Engineering',
    agentVariant: 'code',
    agentColor: '#1d93d2',
    template:
      'Review {{module}} for {{focus_area}} regressions and propose a minimal diff compatible with {{runtime}}.',
    variables: {
      module: {
        key: 'module',
        placeholder: 'auth/session.ts',
        example: 'src/auth/token-refresh.ts',
        required: true,
      },
      focus_area: {
        key: 'focus_area',
        placeholder: 'race condition',
        example: 'concurrency & token expiry',
        required: true,
      },
      runtime: {
        key: 'runtime',
        placeholder: 'Node 22',
        example: 'Node 22 + Edge Workers',
        required: true,
      },
    },
  },
  {
    id: 'release-notes',
    title: 'Release Notes',
    category: 'Product',
    agentVariant: 'spark',
    agentColor: '#8b5cf6',
    template:
      'Summarize {{version}} changes for {{audience}} in a {{tone}} voice, highlighting migration steps if needed.',
    variables: {
      version: {
        key: 'version',
        placeholder: 'v2.4.0',
        example: 'v2.4.0',
        required: true,
      },
      audience: {
        key: 'audience',
        placeholder: 'API developers',
        example: 'enterprise SDK teams',
        required: true,
      },
      tone: {
        key: 'tone',
        placeholder: 'concise',
        example: 'crisp, changelog-ready',
        required: false,
      },
    },
  },
  {
    id: 'sql-tune',
    title: 'SQL Audit',
    category: 'Database',
    agentVariant: 'grid',
    agentColor: '#10b981',
    template:
      'Inspect the slow query on {{table_name}} (p99 {{latency}}) and suggest composite indexes without locking writes.',
    variables: {
      table_name: {
        key: 'table_name',
        placeholder: 'agent_runs',
        example: 'agent_trace_spans',
        required: true,
      },
      latency: {
        key: 'latency',
        placeholder: '840ms',
        example: '1.4s',
        required: true,
      },
    },
  },
];

export default function PromptLibraryDemo() {
  return <PromptLibrary templates={DEMO_TEMPLATES} />;
}
