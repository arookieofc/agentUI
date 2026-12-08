import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Globe,
  Loader2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface ResearchSource {
  id: string;
  title: string;
  domain: string;
  credibility: 'Primary' | 'Benchmark' | 'Filing';
  feedsSections: string[];
  excerpt: string;
}

export interface ReportSection {
  id: string;
  heading: string;
  summary: string;
  targetWords: number;
}

export interface DeepResearchProgressProps {
  topic?: string;
  sources?: ResearchSource[];
  sections?: ReportSection[];
  className?: string;
}

const DEFAULT_SOURCES: ResearchSource[] = [
  {
    id: 'src-1',
    title: 'MLPerf Inference v4.1 Datacenter Results',
    domain: 'mlcommons.org',
    credibility: 'Benchmark',
    feedsSections: ['sec-1', 'sec-2'],
    excerpt: 'FP8 throughput improved 2.4x YoY on 8-GPU inference clusters.',
  },
  {
    id: 'src-2',
    title: 'Hyperscaler CapEx Q3 10-Q Breakdown',
    domain: 'sec.gov',
    credibility: 'Filing',
    feedsSections: ['sec-1', 'sec-3'],
    excerpt: 'Combined AI cluster spend rose 61% YoY to $58.4B.',
  },
  {
    id: 'src-3',
    title: 'vLLM PagedAttention Production Latency Study',
    domain: 'arxiv.org',
    credibility: 'Primary',
    feedsSections: ['sec-2'],
    excerpt: 'Continuous batching cuts P99 TTFT by 43% under bursty agent traffic.',
  },
  {
    id: 'src-4',
    title: 'Cloud Token Pricing Index — Nov 2026',
    domain: 'artificialanalysis.ai',
    credibility: 'Benchmark',
    feedsSections: ['sec-3', 'sec-4'],
    excerpt: 'Blended frontier token price fell 74% over 18 months.',
  },
  {
    id: 'src-5',
    title: 'Enterprise AI Governance Survey (n=420)',
    domain: 'stanford.edu',
    credibility: 'Primary',
    feedsSections: ['sec-4'],
    excerpt: '68% require deterministic routing logs before production sign-off.',
  },
];

const DEFAULT_SECTIONS: ReportSection[] = [
  {
    id: 'sec-1',
    heading: '1. Executive Summary & Market Scale',
    summary: 'Synthesizes hyperscaler spend with cluster throughput gains.',
    targetWords: 420,
  },
  {
    id: 'sec-2',
    heading: '2. Inference Latency & Serving Stack',
    summary: 'Compares FP8 quantization and PagedAttention P99 profiles.',
    targetWords: 680,
  },
  {
    id: 'sec-3',
    heading: '3. Unit Economics & Token Deflation',
    summary: 'Models cost-per-million-tokens against hardware depreciation.',
    targetWords: 540,
  },
  {
    id: 'sec-4',
    heading: '4. Enterprise Rollout Risks & Controls',
    summary: 'Maps auditability and pricing stability into Q1 recommendations.',
    targetWords: 490,
  },
];

export function DeepResearchProgress({
  topic = 'Q4 Enterprise AI Infrastructure & Inference Economics',
  sources = DEFAULT_SOURCES,
  sections = DEFAULT_SECTIONS,
  className,
}: DeepResearchProgressProps) {
  // step runs 0..(sources.length + 2)
  const maxStep = sources.length + 2;
  const [step, setStep] = useState<number>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [hoveredSourceId, setHoveredSourceId] = useState<string | null>(null);
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);

  useEffect(() => {
    if (isPaused || step >= maxStep) return;
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(s + 1, maxStep));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [step, isPaused, maxStep]);

  const discoveredCount = Math.min(step, sources.length);
  const discoveredSources = sources.slice(0, discoveredCount);

  const getSectionState = (secId: string) => {
    const feedingTotal = sources.filter((s) => s.feedsSections.includes(secId)).length;
    const feedingReady = discoveredSources.filter((s) =>
      s.feedsSections.includes(secId)
    ).length;

    if (feedingReady === 0) return { status: 'queued' as const, progress: 0, citations: 0 };
    if (feedingReady < feedingTotal || step < maxStep) {
      const pct = Math.min(
        92,
        Math.round((feedingReady / Math.max(feedingTotal, 1)) * 75 + (step >= sources.length ? 15 : 0))
      );
      return { status: 'writing' as const, progress: pct, citations: feedingReady };
    }
    return { status: 'done' as const, progress: 100, citations: feedingReady };
  };

  const totalCitations = discoveredSources.reduce(
    (sum, s) => sum + s.feedsSections.length,
    0
  );
  const isComplete = step >= maxStep;

  // Deterministic SVG coordinate helpers for left (5 items) and right (4 items)
  const svgHeight = 296;
  const leftY = (index: number) => ((index + 0.5) / sources.length) * svgHeight;
  const rightY = (index: number) => ((index + 0.5) / sections.length) * svgHeight;

  const isPairHighlighted = (sourceId: string, sectionId: string) => {
    if (hoveredSourceId) return hoveredSourceId === sourceId;
    if (hoveredSectionId) return hoveredSectionId === sectionId;
    return false;
  };

  const hasHover = Boolean(hoveredSourceId || hoveredSectionId);

  const handleReplay = () => {
    setIsPaused(false);
    setStep(0);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--panel-shadow)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="spark" active={!isComplete && !isPaused} size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Deep Research Progress
              </span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums',
                  isComplete
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-[var(--accent-soft)] text-[#1d93d2]'
                )}
              >
                {isComplete ? 'Report ready' : `Crawling ${discoveredCount}/${sources.length}`}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">{topic}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!isComplete && (
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReplay}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Replay</span>
          </button>
        </div>
      </div>

      {/* Telemetry Strip */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span>Hover any source or section to trace live citation feeds</span>
        <div className="flex items-center gap-3 font-mono text-[10px] tabular-nums">
          <span>
            sources <strong className="text-[var(--text)]">{discoveredCount}</strong>/{sources.length}
          </span>
          <span>
            links <strong className="text-[var(--text)]">{totalCitations}</strong>
          </span>
        </div>
      </div>

      {/* Split View + Curved SVG Connector Bridge */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_76px_minmax(0,1.12fr)] md:gap-0 items-stretch">
          {/* Left: Discovered Sources */}
          <div className="flex flex-col justify-between gap-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-0.5 flex items-center gap-1">
              <Globe className="h-3 w-3" />
              Discovered Sources
            </div>
            <div className="flex flex-col justify-between gap-2 flex-1">
              {sources.map((src, idx) => {
                const isDiscovered = idx < discoveredCount;
                const isConnectedToHover = hoveredSectionId
                  ? src.feedsSections.includes(hoveredSectionId)
                  : hoveredSourceId === src.id;

                return (
                  <div
                    key={src.id}
                    onMouseEnter={() => isDiscovered && setHoveredSourceId(src.id)}
                    onMouseLeave={() => setHoveredSourceId(null)}
                    className={cn(
                      'relative rounded-xl border px-2.5 py-2 transition-all h-[52px] flex flex-col justify-center',
                      !isDiscovered
                        ? 'border-dashed border-[var(--border)] bg-[var(--card)]/40 opacity-40'
                        : isConnectedToHover
                          ? 'border-[#1d93d2]/60 bg-[var(--card)] ring-1 ring-[#1d93d2]/20 shadow-[var(--shadow-card)]'
                          : hasHover
                            ? 'border-[var(--border)] bg-[var(--card)] opacity-45'
                            : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--text-subtle)]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-medium text-[var(--text)] truncate">
                        {isDiscovered ? src.title : 'Scanning web index…'}
                      </span>
                      {isDiscovered && (
                        <span className="shrink-0 rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--text-muted)]">
                          {src.credibility}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                      <span className="font-mono truncate">
                        {isDiscovered ? src.domain : 'queued'}
                      </span>
                      {isDiscovered && (
                        <span className="font-mono text-[9px] text-[#1d93d2] shrink-0 tabular-nums">
                          → {src.feedsSections.length} sec
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Center: Crisp Curved SVG Connector Lines */}
          <div className="hidden md:flex flex-col pt-5">
            <svg
              viewBox={`0 0 80 ${svgHeight}`}
              preserveAspectRatio="none"
              className="w-full h-full min-h-[296px]"
              aria-hidden="true"
            >
              {sources.map((src, sIdx) => {
                const isDiscovered = sIdx < discoveredCount;
                const y1 = leftY(sIdx);
                return src.feedsSections.map((secId) => {
                  const secIdx = sections.findIndex((sec) => sec.id === secId);
                  if (secIdx === -1) return null;
                  const y2 = rightY(secIdx);
                  const highlighted = isDiscovered && isPairHighlighted(src.id, secId);
                  const dimmed = hasHover && !highlighted;

                  return (
                    <g key={`${src.id}-${secId}`}>
                      <path
                        d={`M 2 ${y1} C 34 ${y1}, 46 ${y2}, 78 ${y2}`}
                        fill="none"
                        stroke={
                          !isDiscovered
                            ? 'var(--border)'
                            : highlighted
                              ? '#1d93d2'
                              : isComplete
                                ? '#10b981'
                                : '#1d93d2'
                        }
                        strokeOpacity={
                          !isDiscovered ? 0.28 : dimmed ? 0.14 : highlighted ? 1 : 0.42
                        }
                        strokeWidth={highlighted ? 2.2 : 1.35}
                        strokeDasharray={highlighted ? '4 3' : !isDiscovered ? '2 3' : undefined}
                        className={highlighted ? 'animate-aui-dash' : undefined}
                      />
                      {isDiscovered && (
                        <>
                          <circle
                            cx="3"
                            cy={y1}
                            r={highlighted ? 3 : 2}
                            fill={highlighted ? '#1d93d2' : 'var(--text-subtle)'}
                            opacity={dimmed ? 0.2 : 0.9}
                          />
                          <circle
                            cx="77"
                            cy={y2}
                            r={highlighted ? 3 : 2}
                            fill={highlighted ? '#1d93d2' : isComplete ? '#10b981' : '#1d93d2'}
                            opacity={dimmed ? 0.2 : 0.9}
                          />
                        </>
                      )}
                    </g>
                  );
                });
              })}
            </svg>
          </div>

          {/* Right: Live Report Outline */}
          <div className="flex flex-col justify-between gap-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-0.5 flex items-center gap-1">
              <FileText className="h-3 w-3" />
              Live Report Outline
            </div>
            <div className="flex flex-col justify-between gap-2 flex-1">
              {sections.map((sec) => {
                const state = getSectionState(sec.id);
                const isConnectedToHover = hoveredSourceId
                  ? sources
                      .find((s) => s.id === hoveredSourceId)
                      ?.feedsSections.includes(sec.id) ?? false
                  : hoveredSectionId === sec.id;

                const currentWords = Math.round((sec.targetWords * state.progress) / 100);

                return (
                  <div
                    key={sec.id}
                    onMouseEnter={() => setHoveredSectionId(sec.id)}
                    onMouseLeave={() => setHoveredSectionId(null)}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 transition-all h-[68px] flex flex-col justify-between',
                      isConnectedToHover
                        ? 'border-[#1d93d2]/60 bg-[var(--card)] ring-1 ring-[#1d93d2]/20 shadow-[var(--shadow-card)]'
                        : hasHover
                          ? 'border-[var(--border)] bg-[var(--card)] opacity-45'
                          : 'border-[var(--border)] bg-[var(--card)]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text)] truncate">
                        {sec.heading}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0 text-[10px] font-mono tabular-nums">
                        {state.status === 'done' ? (
                          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                        ) : state.status === 'writing' ? (
                          <Loader2 className="h-3 w-3 text-[#1d93d2] animate-spin" />
                        ) : null}
                        <span className="text-[var(--text-muted)]">{currentWords}w</span>
                      </span>
                    </div>

                    <p className="text-[10px] text-[var(--text-muted)] truncate">
                      {sec.summary}
                    </p>

                    <div className="flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--muted-bg)]">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-500',
                            state.status === 'done' ? 'bg-emerald-500' : 'bg-[#1d93d2]'
                          )}
                          style={{ width: `${state.progress}%` }}
                        />
                      </div>
                      <span className="font-mono text-[9px] text-[var(--text-muted)] tabular-nums shrink-0">
                        {state.citations} cite{state.citations === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Hovered Excerpt Footer */}
      {hoveredSourceId && (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#1d93d2]/25 bg-[var(--accent-soft)] px-3 py-2 text-[11px] animate-aui-fade-up">
          <span className="font-mono text-[10px] font-semibold text-[#1d93d2] shrink-0">
            EXCERPT
          </span>
          <span className="text-[var(--text)] truncate">
            {sources.find((s) => s.id === hoveredSourceId)?.excerpt}
          </span>
        </div>
      )}
    </div>
  );
}

export default function DeepResearchProgressDemo() {
  return <DeepResearchProgress />;
}
