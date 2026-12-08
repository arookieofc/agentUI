import React, { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ComponentMeta } from '../../data/catalog';
import { getLazyComponent } from '../../registry';

class PreviewErrorBoundary extends React.Component<
  { name: string; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { name: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-36 items-center justify-center text-xs text-rose-500">
          Preview error in {this.props.name}
        </div>
      );
    }
    return this.props.children;
  }
}

interface ComponentCardProps {
  meta: ComponentMeta;
  onInspect: (slug: string) => void;
}

const COMPACT_CATEGORIES = new Set(['buttons', 'feedback', 'cards', 'inputs']);

export const ComponentCard: React.FC<ComponentCardProps> = ({ meta, onInspect }) => {
  const cardRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const virtualWidth = COMPACT_CATEGORIES.has(meta.category) ? 460 : 560;
  const [inView, setInView] = useState(false);
  const [stageSize, setStageSize] = useState({ w: 360, h: 225 });
  const [contentHeight, setContentHeight] = useState(240);

  // Viewport virtualization: only mount components near/in viewport
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
      },
      { rootMargin: '160px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Track stage box dimensions for crisp proportional scaling
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track mounted component natural height to fit gracefully in the 16:10 window
  useEffect(() => {
    if (!inView) return;
    const el = contentRef.current;
    if (!el) return;
    const update = () => {
      const h = el.scrollHeight;
      if (h > 40) setContentHeight(h);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [inView]);

  const LazyDemo = inView ? getLazyComponent(meta.slug) : null;

  // Compute crisp optical scale so the virtual stage sits centered with generous breathing room
  const padX = 24;
  const padY = 20;
  const scaleX = (stageSize.w - padX) / virtualWidth;
  const targetH = Math.min(contentHeight, 420);
  const scaleY = (stageSize.h - padY) / Math.max(targetH, 160);
  const scale = Math.max(0.5, Math.min(0.92, Math.min(scaleX, scaleY)));
  const overflowsVertically = contentHeight * scale > stageSize.h - 14;

  return (
    <article ref={cardRef} className="aui-gallery-card group flex flex-col">
      {/* 6px-inset 16:10 stage matching affectUI */}
      <div
        ref={stageRef}
        className="aui-card-stage w-full"
      >
        {!inView ? (
          <div className="flex h-full w-full items-center justify-center p-6">
            <div className="flex w-full max-w-[220px] flex-col gap-2.5 opacity-45">
              <div className="h-2.5 w-2/5 rounded-full" style={{ background: 'var(--border)' }} />
              <div className="h-14 w-full rounded-lg" style={{ background: 'var(--muted-bg)' }} />
              <div className="h-2 w-3/4 rounded-full" style={{ background: 'var(--border)' }} />
            </div>
          </div>
        ) : LazyDemo ? (
          <div
            className="absolute inset-0 flex justify-center overflow-hidden"
            style={{
              alignItems: overflowsVertically ? 'flex-start' : 'center',
              paddingTop: overflowsVertically ? '12px' : undefined,
            }}
          >
            <div
              ref={contentRef}
              style={{
                width: `${virtualWidth}px`,
                transform: `scale(${scale})`,
                transformOrigin: overflowsVertically ? 'top center' : 'center center',
                willChange: 'transform',
              }}
              className="shrink-0"
            >
              <PreviewErrorBoundary name={meta.name}>
                <Suspense
                  fallback={
                    <div className="flex h-44 items-center justify-center">
                      <div
                        className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"
                        style={{ borderColor: 'var(--border)', borderTopColor: 'var(--text-muted)' }}
                      />
                    </div>
                  }
                >
                  <LazyDemo />
                </Suspense>
              </PreviewErrorBoundary>
            </div>
          </div>
        ) : null}

        {/* Subtle bottom feather only when tall content overflows the 16:10 frame */}
        {inView && overflowsVertically && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-9"
            style={{
              background: 'linear-gradient(to bottom, transparent, var(--preview) 92%)',
            }}
          />
        )}

        {/* Quiet corner Inspect trigger on hover */}
        <button
          type="button"
          onClick={() => onInspect(meta.slug)}
          aria-label={`Open ${meta.name}`}
          className="absolute right-[9px] top-[9px] inline-flex h-[24px] items-center gap-1 rounded-full px-2 text-[11px] font-medium opacity-0 transition-all duration-150 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
          style={{
            background: 'var(--card)',
            color: 'var(--text)',
            boxShadow: '0 0 0 1px var(--border-soft), 0 2px 6px rgba(0, 0, 0, 0.06)',
          }}
        >
          <span>Inspect</span>
          <ArrowUpRight className="h-3 w-3 opacity-70" />
        </button>
      </div>

      {/* Ultra-calm affectUI single-line footer */}
      <button
        type="button"
        onClick={() => onInspect(meta.slug)}
        className="flex w-full items-center justify-between gap-3 py-[10px] pl-[11px] pr-[6px] text-left cursor-pointer"
      >
        <div className="min-w-0 flex-1">
          <div
            className="truncate text-[13px] font-medium leading-[18.5px] group-hover:underline underline-offset-[3px]"
            style={{ color: 'var(--text)' }}
          >
            {meta.name}
          </div>
          <p
            className="truncate text-[12.5px] leading-[18px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {meta.description}
          </p>
        </div>
      </button>
    </article>
  );
};
