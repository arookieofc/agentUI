import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, ClipboardPaste, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface TagItem {
  id: string;
  value: string;
  valid: boolean;
}

export interface TagInputProps {
  label?: string;
  hint?: string;
  tags: TagItem[];
  onChange: (tags: TagItem[]) => void;
  validate?: (value: string) => boolean;
  placeholder?: string;
  className?: string;
}

let tagSeq = 1;
const nextTagId = () => `tag-${tagSeq++}`;

export const TagInput: React.FC<TagInputProps> = ({
  label,
  hint,
  tags,
  onChange,
  validate = (v) => v.trim().length > 0,
  placeholder = 'Add email or paste a list…',
  className,
}) => {
  const [draft, setDraft] = useState('');
  const [focusedTagIndex, setFocusedTagIndex] = useState<number | null>(null);
  const [duplicateFlashId, setDuplicateFlashId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const chipRefs = useRef<Array<HTMLDivElement | null>>([]);
  const flashTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const flashDuplicate = useCallback((existing: TagItem) => {
    setDuplicateFlashId(existing.id);
    setNotice(`"${existing.value}" is already added`);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setDuplicateFlashId(null), 650);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2200);
  }, []);

  const addValues = useCallback(
    (rawValues: string[]) => {
      const nextTags = [...tags];
      let addedCount = 0;
      let duplicateHit: TagItem | null = null;

      for (const raw of rawValues) {
        const cleaned = raw.trim();
        if (!cleaned) continue;
        const existing = nextTags.find(
          (t) => t.value.toLowerCase() === cleaned.toLowerCase()
        );
        if (existing) {
          duplicateHit = existing;
          continue;
        }
        nextTags.push({
          id: nextTagId(),
          value: cleaned,
          valid: validate(cleaned),
        });
        addedCount++;
      }

      if (addedCount > 0) {
        onChange(nextTags);
      }
      if (duplicateHit) {
        flashDuplicate(duplicateHit);
      }
    },
    [tags, onChange, validate, flashDuplicate]
  );

  const commitDraft = () => {
    if (!draft.trim()) return;
    const parts = draft.split(/[,;\n]+/);
    addValues(parts);
    setDraft('');
  };

  const removeTagAt = (index: number) => {
    const next = tags.filter((_, i) => i !== index);
    onChange(next);
    setFocusedTagIndex(null);
    inputRef.current?.focus();
  };

  const editTagAt = (index: number) => {
    const target = tags[index];
    if (!target) return;
    const next = tags.filter((_, i) => i !== index);
    onChange(next);
    setDraft(target.value);
    setFocusedTagIndex(null);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (/[,\n;\t]/.test(text)) {
      e.preventDefault();
      const parts = text.split(/[,\n;\t]+/);
      addValues(parts);
      setDraft('');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitDraft();
      return;
    }

    if (e.key === 'Backspace' && draft === '' && tags.length > 0) {
      e.preventDefault();
      // Edit last chip inline so user can quickly fix or press Backspace again to clear
      editTagAt(tags.length - 1);
      return;
    }

    if (e.key === 'ArrowLeft' && inputRef.current?.selectionStart === 0 && tags.length > 0) {
      e.preventDefault();
      const last = tags.length - 1;
      setFocusedTagIndex(last);
      chipRefs.current[last]?.focus();
    }
  };

  const handleChipKeyDown = (index: number, e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (index > 0) {
        setFocusedTagIndex(index - 1);
        chipRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (index < tags.length - 1) {
        setFocusedTagIndex(index + 1);
        chipRefs.current[index + 1]?.focus();
      } else {
        setFocusedTagIndex(null);
        inputRef.current?.focus();
      }
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      const nextIndex = Math.max(0, index - 1);
      const next = tags.filter((_, i) => i !== index);
      onChange(next);
      if (next.length === 0) {
        setFocusedTagIndex(null);
        inputRef.current?.focus();
      } else {
        setFocusedTagIndex(nextIndex);
        window.requestAnimationFrame(() => chipRefs.current[nextIndex]?.focus());
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      editTagAt(index);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setFocusedTagIndex(null);
      inputRef.current?.focus();
    }
  };

  const validCount = tags.filter((t) => t.valid).length;
  const invalidCount = tags.length - validCount;

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className="text-xs font-medium text-[var(--text)]">{label}</label>
          <div className="flex items-center gap-2 text-[11px] tabular-nums">
            <span className="text-[var(--text-muted)]">{tags.length} total</span>
            {invalidCount > 0 && (
              <span className="rounded-full bg-rose-500/10 px-1.5 py-0.5 font-medium text-rose-600 dark:text-rose-400">
                {invalidCount} invalid
              </span>
            )}
          </div>
        </div>
      )}

      {/* Unified Multi-Value Field */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-[11px] border border-[var(--border)] bg-[var(--card)] px-2.5 py-2 shadow-[var(--shadow-card)] transition-all duration-150 focus-within:border-[var(--accent)] focus-within:ring-[3px] focus-within:ring-[var(--accent-soft)] cursor-text"
      >
        {tags.map((tag, idx) => {
          const isFlashing = duplicateFlashId === tag.id;
          const isFocused = focusedTagIndex === idx;
          return (
            <div
              key={tag.id}
              ref={(el) => {
                chipRefs.current[idx] = el;
              }}
              tabIndex={0}
              role="listitem"
              onClick={(e) => {
                e.stopPropagation();
                setFocusedTagIndex(idx);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                editTagAt(idx);
              }}
              onBlur={() => setFocusedTagIndex((prev) => (prev === idx ? null : prev))}
              onKeyDown={(e) => handleChipKeyDown(idx, e)}
              title={
                tag.valid
                  ? 'Valid · Double-click or press Enter to edit'
                  : 'Invalid format · Double-click or press Enter to fix'
              }
              className={cn(
                'inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium outline-none transition-all duration-200 select-none',
                tag.valid
                  ? 'border-[var(--border)] bg-[var(--preview)] text-[var(--text)]'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
                isFocused && 'ring-2 ring-[var(--accent)] border-[var(--accent)]',
                isFlashing &&
                  'ring-2 ring-amber-500/70 border-amber-500 bg-amber-500/15 scale-[1.03]'
              )}
            >
              {tag.valid ? (
                <Check className="h-3 w-3 shrink-0 text-emerald-500" />
              ) : (
                <AlertTriangle className="h-3 w-3 shrink-0 text-rose-500" />
              )}
              <span className="truncate font-mono text-[11px]">{tag.value}</span>
              <button
                type="button"
                tabIndex={-1}
                aria-label={`Remove ${tag.value}`}
                onClick={(e) => {
                  e.stopPropagation();
                  removeTagAt(idx);
                }}
                className="ml-0.5 rounded p-0.5 text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}

        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleInputKeyDown}
          onPaste={handlePaste}
          onBlur={commitDraft}
          placeholder={tags.length === 0 ? placeholder : 'Add another…'}
          className="min-w-[120px] flex-1 bg-transparent px-1 py-0.5 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none"
        />
      </div>

      {/* Footer status / hint */}
      <div className="mt-1.5 min-h-[18px] flex items-center justify-between gap-2 text-[11px]">
        {notice ? (
          <span className="font-medium text-amber-600 dark:text-amber-400 animate-aui-fade-up">
            {notice}
          </span>
        ) : (
          <span className="text-[var(--text-muted)]">
            {hint ?? 'Press Enter or comma to add · Backspace edits last · ← → navigates'}
          </span>
        )}
      </div>
    </div>
  );
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const INITIAL_TAGS: TagItem[] = [
  { id: 'init-1', value: 'maya@affectui.com', valid: true },
  { id: 'init-2', value: 'ops-alerts@acme.io', valid: true },
  { id: 'init-3', value: 'not-an-email', valid: false },
];

export default function TagInputDemo() {
  const [tags, setTags] = useState<TagItem[]>(INITIAL_TAGS);

  const handlePasteSample = () => {
    const sample = 'dev@affectui.com, maya@affectui.com\nqa@acme.io, bad-entry';
    const parts = sample.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
    const next = [...tags];
    for (const part of parts) {
      if (!next.some((t) => t.value.toLowerCase() === part.toLowerCase())) {
        next.push({
          id: nextTagId(),
          value: part,
          valid: EMAIL_RE.test(part),
        });
      }
    }
    setTags(next);
  };

  return (
    <div className="w-full max-w-lg mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)] space-y-3">
      <TagInput
        label="Alert recipients"
        tags={tags}
        onChange={setTags}
        validate={(v) => EMAIL_RE.test(v)}
      />

      <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePasteSample}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] shadow-[var(--shadow-card)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
        >
          <ClipboardPaste className="h-3.5 w-3.5 text-[var(--accent)]" />
          Simulate list paste
        </button>

        {tags.some((t) => !t.valid) && (
          <button
            type="button"
            onClick={() => setTags((prev) => prev.filter((t) => t.valid))}
            className="text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            Remove invalid
          </button>
        )}
      </div>
    </div>
  );
}
