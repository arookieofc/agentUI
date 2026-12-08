import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Copy,
  Undo2,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface DataTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
  numeric?: boolean;
  width?: string;
}

export interface DataTableRow {
  id: string;
  cells: Record<string, string>;
}

export interface DataTableProps {
  columns: DataTableColumn[];
  initialRows: DataTableRow[];
  title?: string;
  className?: string;
}

interface CellCoord {
  r: number;
  c: number;
}

type SortState = { key: string; dir: 'asc' | 'desc' } | null;

function normalizeRange(a: CellCoord, b: CellCoord) {
  return {
    r1: Math.min(a.r, b.r),
    r2: Math.max(a.r, b.r),
    c1: Math.min(a.c, b.c),
    c2: Math.max(a.c, b.c),
  };
}

function parseNumeric(val: string): number {
  const cleaned = val.replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : Number.NEGATIVE_INFINITY;
}

function colLetter(index: number): string {
  return String.fromCharCode(65 + (index % 26));
}

export const DataTable: React.FC<DataTableProps> = ({
  columns,
  initialRows,
  title = 'Model Eval Matrix',
  className,
}) => {
  const [rows, setRows] = useState<DataTableRow[]>(initialRows);
  const [history, setHistory] = useState<DataTableRow[][]>([]);
  const [sort, setSort] = useState<SortState>(null);
  const [anchor, setAnchor] = useState<CellCoord | null>({ r: 0, c: 1 });
  const [focus, setFocus] = useState<CellCoord | null>({ r: 0, c: 1 });
  const [editing, setEditing] = useState<CellCoord | null>(null);
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const internalClipboardRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1600);
  }, []);

  const displayedRows = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = a.cells[sort.key] ?? '';
      const bv = b.cells[sort.key] ?? '';
      if (col?.numeric) {
        return (parseNumeric(av) - parseNumeric(bv)) * dir;
      }
      return av.localeCompare(bv) * dir;
    });
  }, [rows, sort, columns]);

  const selection = useMemo(() => {
    if (!anchor || !focus) return null;
    return normalizeRange(anchor, focus);
  }, [anchor, focus]);

  const commitRows = useCallback((nextRows: DataTableRow[]) => {
    setRows((prev) => {
      setHistory((h) => [...h.slice(-24), prev]);
      return nextRows;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setRows(previous);
      setEditing(null);
      flashToast('Undid last change');
      return h.slice(0, -1);
    });
  }, [flashToast]);

  const startEditing = useCallback(
    (coord: CellCoord) => {
      const row = displayedRows[coord.r];
      const col = columns[coord.c];
      if (!row || !col) return;
      setEditing(coord);
      setDraft(row.cells[col.key] ?? '');
    },
    [displayedRows, columns]
  );

  const commitEdit = useCallback(
    (moveNext = false) => {
      if (!editing) return;
      const targetRow = displayedRows[editing.r];
      const targetCol = columns[editing.c];
      if (targetRow && targetCol) {
        const currentVal = targetRow.cells[targetCol.key] ?? '';
        if (draft !== currentVal) {
          const next = rows.map((r) =>
            r.id === targetRow.id
              ? { ...r, cells: { ...r.cells, [targetCol.key]: draft } }
              : r
          );
          commitRows(next);
        }
      }
      const nextR = Math.min(displayedRows.length - 1, editing.r + (moveNext ? 1 : 0));
      const curC = editing.c;
      setEditing(null);
      setAnchor({ r: nextR, c: curC });
      setFocus({ r: nextR, c: curC });
      containerRef.current?.focus();
    },
    [editing, displayedRows, columns, draft, rows, commitRows]
  );

  const copySelection = useCallback(async () => {
    if (!selection) return;
    const lines: string[] = [];
    for (let r = selection.r1; r <= selection.r2; r++) {
      const row = displayedRows[r];
      if (!row) continue;
      const vals: string[] = [];
      for (let c = selection.c1; c <= selection.c2; c++) {
        const col = columns[c];
        vals.push(col ? row.cells[col.key] ?? '' : '');
      }
      lines.push(vals.join('\t'));
    }
    const tsv = lines.join('\n');
    internalClipboardRef.current = tsv;
    try {
      await navigator.clipboard?.writeText(tsv);
    } catch {
      // Fallback internal buffer still allows in-table paste
    }
    const rCount = selection.r2 - selection.r1 + 1;
    const cCount = selection.c2 - selection.c1 + 1;
    flashToast(`Copied ${rCount}×${cCount} ${rCount * cCount === 1 ? 'cell' : 'cells'}`);
  }, [selection, displayedRows, columns, flashToast]);

  const pasteIntoSelection = useCallback(
    (rawText: string) => {
      if (!selection || !rawText) return;
      const grid = rawText
        .replace(/\r\n/g, '\n')
        .replace(/\n$/, '')
        .split('\n')
        .map((line) => line.split('\t'));

      const updatesById = new Map<string, Record<string, string>>();
      let changed = 0;

      grid.forEach((lineCells, rOff) => {
        const targetRow = displayedRows[selection.r1 + rOff];
        if (!targetRow) return;
        const patch: Record<string, string> = {};
        lineCells.forEach((val, cOff) => {
          const col = columns[selection.c1 + cOff];
          if (!col) return;
          patch[col.key] = val;
          changed++;
        });
        updatesById.set(targetRow.id, patch);
      });

      if (changed === 0) return;

      const nextRows = rows.map((r) => {
        const patch = updatesById.get(r.id);
        return patch ? { ...r, cells: { ...r.cells, ...patch } } : r;
      });
      commitRows(nextRows);
      setAnchor({ r: selection.r1, c: selection.c1 });
      setFocus({
        r: Math.min(displayedRows.length - 1, selection.r1 + grid.length - 1),
        c: Math.min(columns.length - 1, selection.c1 + (grid[0]?.length ?? 1) - 1),
      });
      flashToast(`Pasted ${changed} ${changed === 1 ? 'cell' : 'cells'}`);
    },
    [selection, displayedRows, columns, rows, commitRows, flashToast]
  );

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (editing) return;
    const mod = e.metaKey || e.ctrlKey;

    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      handleUndo();
      return;
    }
    if (mod && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      await copySelection();
      return;
    }
    if (mod && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      try {
        const clip = await navigator.clipboard?.readText();
        pasteIntoSelection(clip || internalClipboardRef.current);
      } catch {
        pasteIntoSelection(internalClipboardRef.current);
      }
      return;
    }

    if (!focus) return;

    if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      startEditing(focus);
      return;
    }

    let dr = 0;
    let dc = 0;
    if (e.key === 'ArrowUp') dr = -1;
    else if (e.key === 'ArrowDown') dr = 1;
    else if (e.key === 'ArrowLeft') dc = -1;
    else if (e.key === 'ArrowRight') dc = 1;
    else return;

    e.preventDefault();
    const next: CellCoord = {
      r: Math.max(0, Math.min(displayedRows.length - 1, focus.r + dr)),
      c: Math.max(0, Math.min(columns.length - 1, focus.c + dc)),
    };
    setFocus(next);
    if (!e.shiftKey) setAnchor(next);
  };

  const toggleSort = (key: string) => {
    setSort((cur) => {
      if (!cur || cur.key !== key) return { key, dir: 'asc' };
      if (cur.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
  };

  const rangeLabel = selection
    ? selection.r1 === selection.r2 && selection.c1 === selection.c2
      ? `${colLetter(selection.c1)}${selection.r1 + 1}`
      : `${colLetter(selection.c1)}${selection.r1 + 1}:${colLetter(selection.c2)}${selection.r2 + 1}`
    : '—';

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPaste={(e) => {
        if (editing) return;
        const txt = e.clipboardData?.getData('text/plain');
        if (txt) {
          e.preventDefault();
          pasteIntoSelection(txt);
        }
      }}
      className={cn(
        'w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40',
        className
      )}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--preview)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text)]">{title}</span>
          <span className="rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
            {rangeLabel}
          </span>
          {toast && (
            <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)] animate-aui-fade-up">
              {toast}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void copySelection()}
            disabled={!selection}
            title="Copy selected cells (⌘C)"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-40"
          >
            <Copy className="h-3 w-3" />
            <span className="hidden sm:inline">Copy</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo (⌘Z)"
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-40"
          >
            <Undo2 className="h-3 w-3" />
            <span>Undo</span>
            <kbd className="rounded bg-[var(--muted-bg)] px-1 font-mono text-[9px] text-[var(--text-subtle)]">
              ⌘Z
            </kbd>
          </button>

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setRows(initialRows);
                setHistory([]);
                setEditing(null);
                flashToast('Reset table');
              }}
              title="Reset table"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Spreadsheet Grid */}
      <div className="aui-scroll overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs select-none">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--panel)]">
              <th className="w-9 border-r border-[var(--border)] px-2 py-2 text-center font-mono text-[10px] font-medium text-[var(--text-subtle)]">
                #
              </th>
              {columns.map((col, cIdx) => {
                const isSorted = sort?.key === col.key;
                return (
                  <th
                    key={col.key}
                    style={{ width: col.width }}
                    className={cn(
                      'border-r border-[var(--border)] last:border-r-0 p-0 font-medium text-[var(--text-muted)]',
                      col.align === 'right' && 'text-right'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={cn(
                        'flex w-full items-center gap-1.5 px-3 py-2 text-[11px] font-medium transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]',
                        col.align === 'right' && 'justify-end'
                      )}
                    >
                      <span className="font-mono text-[9px] text-[var(--text-subtle)]">
                        {colLetter(cIdx)}
                      </span>
                      <span className="truncate">{col.label}</span>
                      {isSorted ? (
                        sort.dir === 'asc' ? (
                          <ArrowUp className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                        ) : (
                          <ArrowDown className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 shrink-0 opacity-35" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--border)]">
            {displayedRows.map((row, rIdx) => (
              <tr key={row.id} className="bg-[var(--card)]">
                <td className="border-r border-[var(--border)] bg-[var(--panel)] px-2 py-2 text-center font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                  {rIdx + 1}
                </td>
                {columns.map((col, cIdx) => {
                  const inSelection =
                    selection !== null &&
                    rIdx >= selection.r1 &&
                    rIdx <= selection.r2 &&
                    cIdx >= selection.c1 &&
                    cIdx <= selection.c2;
                  const isActive = focus?.r === rIdx && focus?.c === cIdx;
                  const isEditing = editing?.r === rIdx && editing?.c === cIdx;
                  const value = row.cells[col.key] ?? '';

                  return (
                    <td
                      key={col.key}
                      onClick={(e) => {
                        if (isEditing) return;
                        if (editing) commitEdit(false);
                        const coord = { r: rIdx, c: cIdx };
                        if (e.shiftKey && anchor) {
                          setFocus(coord);
                        } else {
                          setAnchor(coord);
                          setFocus(coord);
                        }
                        containerRef.current?.focus();
                      }}
                      onDoubleClick={() => {
                        const coord = { r: rIdx, c: cIdx };
                        setAnchor(coord);
                        setFocus(coord);
                        startEditing(coord);
                      }}
                      className={cn(
                        'relative border-r border-[var(--border)] last:border-r-0 px-3 py-2 transition-colors',
                        col.align === 'right' && 'text-right',
                        col.numeric && 'font-mono tabular-nums',
                        inSelection && 'bg-[var(--accent-soft)]',
                        !inSelection && 'hover:bg-[var(--hover-bg)]/60',
                        isActive && 'ring-2 ring-inset ring-[#1d93d2] z-10'
                      )}
                    >
                      {isEditing ? (
                        <input
                          ref={inputRef}
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onBlur={() => commitEdit(false)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitEdit(true);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              setEditing(null);
                              containerRef.current?.focus();
                            }
                            e.stopPropagation();
                          }}
                          className={cn(
                            'w-full bg-transparent text-xs text-[var(--text)] outline-none',
                            col.align === 'right' && 'text-right',
                            col.numeric && 'font-mono tabular-nums'
                          )}
                        />
                      ) : (
                        <span className="block truncate text-[var(--text)]">{value}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer helper */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--preview)] px-3.5 py-1.5 text-[10px] text-[var(--text-subtle)]">
        <span>Click or Shift+click range · Double-click or Enter to edit</span>
        <span className="font-mono">⌘C copy · ⌘V paste · ⌘Z undo</span>
      </div>
    </div>
  );
};

const DEMO_COLUMNS: DataTableColumn[] = [
  { key: 'model', label: 'Model', width: '32%' },
  { key: 'passRate', label: 'Pass %', align: 'right', numeric: true },
  { key: 'latency', label: 'p50 Latency', align: 'right', numeric: true },
  { key: 'cost', label: 'Cost / 1k', align: 'right', numeric: true },
  { key: 'tier', label: 'Tier', align: 'left' },
];

const DEMO_ROWS: DataTableRow[] = [
  { id: 'r1', cells: { model: 'Claude 3.7 Sonnet', passRate: '94.2%', latency: '1,140ms', cost: '$3.80', tier: 'Production' } },
  { id: 'r2', cells: { model: 'GPT-4.1', passRate: '92.8%', latency: '980ms', cost: '$3.10', tier: 'Production' } },
  { id: 'r3', cells: { model: 'Gemini 2.5 Pro', passRate: '93.5%', latency: '1,060ms', cost: '$2.45', tier: 'Canary' } },
  { id: 'r4', cells: { model: 'Claude 3.5 Haiku', passRate: '86.4%', latency: '410ms', cost: '$0.85', tier: 'Fast Route' } },
  { id: 'r5', cells: { model: 'Llama 3.3 70B', passRate: '84.9%', latency: '520ms', cost: '$0.62', tier: 'Self-Host' } },
];

export default function DataTableDemo() {
  return <DataTable title="Eval Benchmark Sheet" columns={DEMO_COLUMNS} initialRows={DEMO_ROWS} />;
}
