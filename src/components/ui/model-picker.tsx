import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  Zap,
  Sparkles,
  Clock,
  Sliders,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../../lib/brand-logos';

export type EffortLevel = 'low' | 'medium' | 'high';

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  tagline: string;
  ttftSeconds: number;
  pricePerMillion: string;
  speedScore: number; // 0-100
  qualityScore: number; // 0-100
  costScore: number; // 0-100 (higher = more expensive)
  supportsThinking: boolean;
  accent: string;
}

export interface ModelPickerProps {
  models?: ModelOption[];
  defaultModelId?: string;
  defaultOpen?: boolean;
  onSelect?: (payload: {
    model: ModelOption;
    extendedThinking: boolean;
    effort: EffortLevel;
  }) => void;
  className?: string;
}

const DEFAULT_MODELS: ModelOption[] = [
  {
    id: 'claude-sonnet-4',
    name: 'Claude Sonnet 4',
    provider: 'Anthropic',
    tagline: 'Balanced coding & agentic tool use',
    ttftSeconds: 0.42,
    pricePerMillion: '$3 / $15',
    speedScore: 84,
    qualityScore: 92,
    costScore: 46,
    supportsThinking: true,
    accent: '#1d93d2',
  },
  {
    id: 'claude-opus-4',
    name: 'Claude Opus 4',
    provider: 'Anthropic',
    tagline: 'Deepest architecture & multi-file reasoning',
    ttftSeconds: 0.96,
    pricePerMillion: '$15 / $75',
    speedScore: 54,
    qualityScore: 99,
    costScore: 92,
    supportsThinking: true,
    accent: '#8b5cf6',
  },
  {
    id: 'gpt-4.1',
    name: 'GPT-4.1',
    provider: 'OpenAI',
    tagline: '1M context with crisp instruction following',
    ttftSeconds: 0.36,
    pricePerMillion: '$2 / $8',
    speedScore: 90,
    qualityScore: 89,
    costScore: 34,
    supportsThinking: false,
    accent: '#10b981',
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'Google',
    tagline: '2M multimodal context & structured thinking',
    ttftSeconds: 0.48,
    pricePerMillion: '$1.25 / $10',
    speedScore: 86,
    qualityScore: 93,
    costScore: 28,
    supportsThinking: true,
    accent: '#4285F4',
  },
];

const EFFORT_META: Record<
  EffortLevel,
  { label: string; budget: string; extraLatency: string }
> = {
  low: { label: 'Low', budget: '2k tokens', extraLatency: '+0.4s' },
  medium: { label: 'Medium', budget: '8k tokens', extraLatency: '+1.6s' },
  high: { label: 'High', budget: '24k tokens', extraLatency: '+4.2s' },
};

export const ModelPicker: React.FC<ModelPickerProps> = ({
  models = DEFAULT_MODELS,
  defaultModelId = DEFAULT_MODELS[0].id,
  defaultOpen = true,
  onSelect,
  className,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [selectedId, setSelectedId] = useState(defaultModelId);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [extendedThinking, setExtendedThinking] = useState(true);
  const [effort, setEffort] = useState<EffortLevel>('medium');

  const selectedModel =
    models.find((m) => m.id === selectedId) ?? models[0];
  const inspectedModel =
    models.find((m) => m.id === (hoveredId ?? selectedId)) ?? selectedModel;

  const selectModel = (model: ModelOption) => {
    setSelectedId(model.id);
    const thinking = model.supportsThinking ? extendedThinking : false;
    setExtendedThinking(thinking);
    onSelect?.({ model, extendedThinking: thinking, effort });
  };

  const toggleThinking = () => {
    if (!selectedModel.supportsThinking) return;
    const next = !extendedThinking;
    setExtendedThinking(next);
    onSelect?.({ model: selectedModel, extendedThinking: next, effort });
  };

  const chooseEffort = (level: EffortLevel) => {
    setEffort(level);
    onSelect?.({ model: selectedModel, extendedThinking, effort: level });
  };

  return (
    <div className={cn('w-full space-y-2', className)}>
      {/* Trigger Pill */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--text)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--hover-bg)]"
        >
          <BrandLogo name={selectedModel.name} size={18} className="text-[var(--text)]" />
          <span>{selectedModel.name}</span>
          {extendedThinking && selectedModel.supportsThinking && (
            <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)] capitalize">
              {effort}
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-150',
              open && 'rotate-180'
            )}
          />
        </button>

        <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
          TTFT {selectedModel.ttftSeconds.toFixed(2)}s · {selectedModel.pricePerMillion}/1M
        </span>
      </div>

      {/* Selector Menu Card */}
      {open && (
        <div className="rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-pop)] overflow-hidden animate-aui-fade-up">
          {/* Live Telemetry Bars for Hovered / Focused Model */}
          <div className="border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-3">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <BrandLogo
                  name={inspectedModel.name}
                  size={16}
                  className="text-[var(--text)]"
                />
                <span className="truncate text-[12.5px] font-semibold text-[var(--text)]">
                  {inspectedModel.name}
                </span>
                <span className="text-[11px] text-[var(--text-subtle)]">
                  {inspectedModel.provider}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[11px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {inspectedModel.ttftSeconds.toFixed(2)}s
                </span>
                <span>{inspectedModel.pricePerMillion} / 1M</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: 'Speed',
                  value: inspectedModel.speedScore,
                  barColor: '#10b981',
                },
                {
                  label: 'Quality',
                  value: inspectedModel.qualityScore,
                  barColor: '#1d93d2',
                },
                {
                  label: 'Cost',
                  value: inspectedModel.costScore,
                  barColor: '#f59e0b',
                },
              ].map((metric) => (
                <div key={metric.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--text-muted)]">{metric.label}</span>
                    <span className="font-mono font-medium text-[var(--text)] tabular-nums">
                      {metric.value}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]">
                    <div
                      className="h-full rounded-full transition-all duration-300 ease-out"
                      style={{
                        width: `${metric.value}%`,
                        backgroundColor: metric.barColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Model Options List */}
          <div className="p-1.5 space-y-0.5">
            {models.map((model) => {
              const isSelected = model.id === selectedModel.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(model.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(model.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => selectModel(model)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors',
                    isSelected
                      ? 'bg-[var(--accent-soft)]'
                      : 'hover:bg-[var(--hover-bg)]'
                  )}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--preview)] border border-[var(--border)]">
                      <BrandLogo name={model.name} size={18} className="text-[var(--text)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-medium text-[var(--text)]">
                          {model.name}
                        </span>
                        {model.supportsThinking && (
                          <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                            Thinking
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11.5px] text-[var(--text-muted)]">
                        {model.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right font-mono text-[11px] tabular-nums">
                      <div className="text-[var(--text)]">
                        {model.ttftSeconds.toFixed(2)}s{' '}
                        <span className="text-[var(--text-subtle)]">TTFT</span>
                      </div>
                      <div className="text-[var(--text-muted)]">
                        {model.pricePerMillion}
                      </div>
                    </div>
                    <div className="flex h-4 w-4 items-center justify-center">
                      {isSelected && (
                        <Check className="h-4 w-4 text-[var(--accent)]" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Extended Thinking Toggle & Effort Selector */}
          <div className="border-t border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-[var(--text)]">
                    Extended Thinking
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {selectedModel.supportsThinking
                      ? 'Allocates scratchpad tokens before replying'
                      : `${selectedModel.name} uses standard direct decoding`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={extendedThinking && selectedModel.supportsThinking}
                disabled={!selectedModel.supportsThinking}
                onClick={toggleThinking}
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-40',
                  extendedThinking && selectedModel.supportsThinking
                    ? 'bg-[var(--accent)]'
                    : 'bg-[var(--border)]'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200',
                    extendedThinking && selectedModel.supportsThinking
                      ? 'translate-x-[18px]'
                      : 'translate-x-[3px]'
                  )}
                />
              </button>
            </div>

            {extendedThinking && selectedModel.supportsThinking && (
              <div className="space-y-1.5 pt-0.5 animate-aui-fade-up">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)]">
                    <Sliders className="h-3 w-3" />
                    Effort level
                  </span>
                  <span className="font-mono text-[var(--text-muted)] tabular-nums">
                    {EFFORT_META[effort].budget} · {EFFORT_META[effort].extraLatency}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--card)] p-1">
                  {(['low', 'medium', 'high'] as EffortLevel[]).map((lvl) => {
                    const active = effort === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => chooseEffort(lvl)}
                        className={cn(
                          'flex items-center justify-center gap-1 rounded-md py-1.5 text-[11.5px] font-medium transition-all',
                          active
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-2xs'
                            : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                        )}
                      >
                        {lvl === 'high' && <Zap className="h-3 w-3" />}
                        <span>{EFFORT_META[lvl].label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function ModelPickerDemo() {
  return (
    <div className="w-full max-w-[520px] mx-auto">
      <ModelPicker defaultOpen />
    </div>
  );
}
