import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, CornerDownLeft, X } from 'lucide-react';
import { CATALOG } from '../../data/catalog';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (slug: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose, onSelect }) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CATALOG.slice(0, 18);
    return CATALOG.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.includes(q)
    ).slice(0, 24);
  }, [query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      onSelect(results[selectedIdx].slug);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[12vh] backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] animate-aui-fade-up overflow-hidden rounded-[14px]"
        style={{
          background: 'var(--card)',
          boxShadow: 'var(--shadow-pop)',
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div
          className="flex items-center gap-2.5 border-b px-3.5 py-2.5"
          style={{ borderColor: 'var(--panel-stroke)' }}
        >
          <Search className="h-[15px] w-[15px] shrink-0" style={{ color: 'var(--text-subtle)' }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 175 components…"
            className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[var(--text-muted)]"
            style={{ color: 'var(--text)' }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
            style={{ color: 'var(--text-subtle)' }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="aui-scroll max-h-[380px] overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
              No components match “{query}”
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    onSelect(item.slug);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-[8px] px-2.5 py-[7px] text-left transition-colors cursor-pointer"
                  style={{
                    background: active ? 'var(--hover-bg)' : 'transparent',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="truncate text-[13px] font-medium"
                        style={{ color: 'var(--text)' }}
                      >
                        {item.name}
                      </span>
                      <span
                        className="rounded-full px-1.5 py-[1px] text-[10.5px] capitalize"
                        style={{ background: 'var(--muted-bg)', color: 'var(--text-subtle)' }}
                      >
                        {item.category.replace('-', ' ')}
                      </span>
                    </div>
                    <p
                      className="truncate text-[12px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.description}
                    </p>
                  </div>
                  {active && (
                    <CornerDownLeft
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--text-subtle)' }}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
