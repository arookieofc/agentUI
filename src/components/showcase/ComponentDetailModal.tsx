import React, { Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Eye,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import type { ComponentMeta } from '../../data/catalog';
import { getLazyComponent, loadComponentSource } from '../../registry';

interface ComponentDetailModalProps {
  meta: ComponentMeta;
  globalTheme: 'light' | 'dark';
  onClose: () => void;
}

export const ComponentDetailModal: React.FC<ComponentDetailModalProps> = ({
  meta,
  globalTheme,
  onClose,
}) => {
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>(globalTheme);
  const [resetKey, setResetKey] = useState(0);
  const [source, setSource] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPreviewTheme(globalTheme);
  }, [globalTheme]);

  useEffect(() => {
    let active = true;
    loadComponentSource(meta.slug).then((code) => {
      if (active) setSource(code ?? '// Source unavailable');
    });
    return () => {
      active = false;
    };
  }, [meta.slug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const LazyDemo = getLazyComponent(meta.slug);

  const handleCopy = async () => {
    if (!source) return;
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1040px] animate-aui-fade-up px-5 pt-6 pb-20 sm:px-7">
      {/* Top breadcrumb + controls */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-[30px] items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-medium transition-colors cursor-pointer hover:bg-[var(--hover-bg)]"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Components</span>
        </button>

        <div className="flex items-center gap-2">
          {/* Segmented Preview / Code switch */}
          <div
            className="inline-flex h-[32px] items-center rounded-[9px] p-[3px]"
            style={{ background: 'var(--muted-bg)' }}
          >
            <button
              type="button"
              onClick={() => setTab('preview')}
              className="inline-flex h-full items-center gap-1.5 rounded-[7px] px-2.5 text-[12px] font-medium transition-all cursor-pointer"
              style={{
                background: tab === 'preview' ? 'var(--card)' : 'transparent',
                color: tab === 'preview' ? 'var(--text)' : 'var(--text-muted)',
                boxShadow: tab === 'preview' ? 'var(--shadow-card)' : 'none',
              }}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => setTab('code')}
              className="inline-flex h-full items-center gap-1.5 rounded-[7px] px-2.5 text-[12px] font-medium transition-all cursor-pointer"
              style={{
                background: tab === 'code' ? 'var(--card)' : 'transparent',
                color: tab === 'code' ? 'var(--text)' : 'var(--text-muted)',
                boxShadow: tab === 'code' ? 'var(--shadow-card)' : 'none',
              }}
            >
              <Code2 className="h-3.5 w-3.5" />
              Code
            </button>
          </div>

          {tab === 'preview' && (
            <>
              <button
                type="button"
                onClick={() => setPreviewTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                title="Toggle stage theme"
                className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] transition-colors cursor-pointer hover:bg-[var(--hover-bg)]"
                style={{
                  background: 'var(--card)',
                  color: 'var(--text-muted)',
                  boxShadow: '0 0 0 1px var(--card-stroke)',
                }}
              >
                {previewTheme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setResetKey((k) => k + 1)}
                title="Replay / reset demo"
                className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] transition-colors cursor-pointer hover:bg-[var(--hover-bg)]"
                style={{
                  background: 'var(--card)',
                  color: 'var(--text-muted)',
                  boxShadow: '0 0 0 1px var(--card-stroke)',
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="aui-btn-primary inline-flex h-[32px] items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-medium cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy TSX'}
          </button>
        </div>
      </div>

      {/* Title & calm description */}
      <div className="mb-6">
        <div className="flex items-baseline gap-2.5">
          <h1
            className="text-[24px] font-medium leading-[30px] tracking-[-0.025em]"
            style={{ color: 'var(--text)' }}
          >
            {meta.name}
          </h1>
          <span
            className="rounded-full px-2 py-0.5 text-[11px] font-medium capitalize"
            style={{ background: 'var(--muted-bg)', color: 'var(--text-muted)' }}
          >
            {meta.category.replace('-', ' ')}
          </span>
        </div>
        <p
          className="mt-1.5 max-w-2xl text-[14px] leading-[22px]"
          style={{ color: 'var(--text-muted)' }}
        >
          {meta.description}
        </p>
      </div>

      {/* affectUI 1:1 spacious .stage */}
      {tab === 'preview' ? (
        <div
          data-theme={previewTheme}
          className={`${previewTheme === 'dark' ? 'dark' : ''} relative flex min-h-[520px] items-center justify-center overflow-x-auto rounded-[18px] p-6 sm:p-11`}
          style={{
            background: 'var(--preview)',
            color: 'var(--text)',
            boxShadow: 'inset 0 0 0 1px var(--border-soft)',
          }}
        >
          <div className="w-full max-w-[780px]">
            {LazyDemo ? (
              <Suspense
                fallback={
                  <div className="flex h-60 items-center justify-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
                    Loading component…
                  </div>
                }
              >
                <LazyDemo key={resetKey} />
              </Suspense>
            ) : (
              <div className="text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
                Component not found.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          className="overflow-hidden rounded-[14px]"
          style={{
            background: 'var(--card)',
            boxShadow: '0 0 0 1px var(--border)',
          }}
        >
          <div
            className="flex items-center justify-between border-b px-4 py-2.5 text-[12px]"
            style={{ background: 'var(--panel)', borderColor: 'var(--panel-stroke)' }}
          >
            <span className="font-mono" style={{ color: 'var(--text-muted)' }}>
              src/components/ui/{meta.slug}.tsx
            </span>
            <span className="tabular-nums" style={{ color: 'var(--text-subtle)' }}>
              {source.split('\n').length} lines
            </span>
          </div>
          <pre
            className="aui-scroll max-h-[620px] overflow-auto p-5 font-mono text-[12px] leading-[1.65]"
            style={{ color: 'var(--text)' }}
          >
            <code>{source}</code>
          </pre>
        </div>
      )}
    </div>
  );
};
