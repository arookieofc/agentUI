import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  FileCode,
  FileText,
  Folder,
  FolderOpen,
  Lock,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface TreeNode {
  id: string;
  name: string;
  type: 'folder' | 'file';
  kind?: 'code' | 'doc' | 'config' | 'secret' | 'prompt';
  meta?: string;
  children?: TreeNode[];
}

export interface TreeViewProps {
  nodes: TreeNode[];
  selectedId?: string;
  onSelect?: (node: TreeNode) => void;
  defaultExpandedIds?: string[];
  expandedIds?: Set<string>;
  onExpandedChange?: (next: Set<string>) => void;
  className?: string;
}

interface FlatItem {
  node: TreeNode;
  depth: number;
  parentId: string | null;
}

function getFileIcon(node: TreeNode, isExpanded: boolean) {
  if (node.type === 'folder') {
    return isExpanded ? (
      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#1d93d2]" />
    ) : (
      <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
    );
  }
  switch (node.kind) {
    case 'code':
      return <FileCode className="h-3.5 w-3.5 shrink-0 text-[#1d93d2]" />;
    case 'config':
      return <Settings className="h-3.5 w-3.5 shrink-0 text-amber-500" />;
    case 'secret':
      return <Lock className="h-3.5 w-3.5 shrink-0 text-rose-500" />;
    case 'prompt':
      return <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-500" />;
    default:
      return <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />;
  }
}

export const TreeView: React.FC<TreeViewProps> = ({
  nodes,
  selectedId: controlledSelectedId,
  onSelect,
  defaultExpandedIds = [],
  expandedIds: controlledExpanded,
  onExpandedChange,
  className,
}) => {
  const [internalExpanded, setInternalExpanded] = useState<Set<string>>(
    () => new Set(defaultExpandedIds)
  );
  const expanded = controlledExpanded ?? internalExpanded;
  const setExpanded = useCallback(
    (updater: (prev: Set<string>) => Set<string>) => {
      const next = updater(expanded);
      if (!controlledExpanded) {
        setInternalExpanded(next);
      }
      onExpandedChange?.(next);
    },
    [controlledExpanded, expanded, onExpandedChange]
  );

  const [internalSelected, setInternalSelected] = useState<string>(
    controlledSelectedId ?? ''
  );
  const selectedId = controlledSelectedId ?? internalSelected;

  const flatItems = useMemo<FlatItem[]>(() => {
    const out: FlatItem[] = [];
    const walk = (list: TreeNode[], depth: number, parentId: string | null) => {
      for (const node of list) {
        out.push({ node, depth, parentId });
        if (node.type === 'folder' && node.children && expanded.has(node.id)) {
          walk(node.children, depth + 1, node.id);
        }
      }
    };
    walk(nodes, 0, null);
    return out;
  }, [nodes, expanded]);

  const [focusedId, setFocusedId] = useState<string>(
    selectedId || flatItems[0]?.node.id || ''
  );
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const typeAheadRef = useRef<{ buffer: string; timer: number | null }>({
    buffer: '',
    timer: null,
  });

  useEffect(() => {
    return () => {
      if (typeAheadRef.current.timer !== null) {
        window.clearTimeout(typeAheadRef.current.timer);
      }
    };
  }, []);

  const focusNode = useCallback((id: string) => {
    setFocusedId(id);
    window.requestAnimationFrame(() => {
      rowRefs.current.get(id)?.focus();
    });
  }, []);

  const toggleFolder = useCallback(
    (id: string) => {
      setExpanded((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [setExpanded]
  );

  const selectNode = useCallback(
    (node: TreeNode) => {
      if (controlledSelectedId === undefined) {
        setInternalSelected(node.id);
      }
      onSelect?.(node);
    },
    [controlledSelectedId, onSelect]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, idx: number) => {
    const item = flatItems[idx];
    if (!item) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = flatItems[idx + 1];
      if (next) focusNode(next.node.id);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = flatItems[idx - 1];
      if (prev) focusNode(prev.node.id);
      return;
    }

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (item.node.type === 'folder') {
        if (!expanded.has(item.node.id)) {
          toggleFolder(item.node.id);
        } else if (item.node.children && item.node.children.length > 0) {
          focusNode(item.node.children[0].id);
        }
      }
      return;
    }

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (item.node.type === 'folder' && expanded.has(item.node.id)) {
        toggleFolder(item.node.id);
      } else if (item.parentId) {
        focusNode(item.parentId);
      }
      return;
    }

    if (e.key === 'Home') {
      e.preventDefault();
      if (flatItems[0]) focusNode(flatItems[0].node.id);
      return;
    }

    if (e.key === 'End') {
      e.preventDefault();
      const last = flatItems[flatItems.length - 1];
      if (last) focusNode(last.node.id);
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectNode(item.node);
      if (item.node.type === 'folder') {
        toggleFolder(item.node.id);
      }
      return;
    }

    // WAI-ARIA type-ahead search
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const ta = typeAheadRef.current;
      ta.buffer = (ta.buffer + e.key).toLowerCase();
      if (ta.timer !== null) window.clearTimeout(ta.timer);
      ta.timer = window.setTimeout(() => {
        ta.buffer = '';
      }, 650);

      const searchOrder = [
        ...flatItems.slice(idx + 1),
        ...flatItems.slice(0, idx + 1),
      ];
      const match = searchOrder.find((it) =>
        it.node.name.toLowerCase().startsWith(ta.buffer)
      );
      if (match) {
        focusNode(match.node.id);
      }
    }
  };

  return (
    <div
      role="tree"
      aria-label="Workspace files"
      className={cn('w-full select-none py-1', className)}
    >
      {flatItems.map((item, idx) => {
        const { node, depth } = item;
        const isFolder = node.type === 'folder';
        const isExpanded = isFolder && expanded.has(node.id);
        const isSelected = selectedId === node.id;
        const isFocusable =
          focusedId === node.id || (!flatItems.some((f) => f.node.id === focusedId) && idx === 0);

        return (
          <div
            key={node.id}
            ref={(el) => {
              if (el) rowRefs.current.set(node.id, el);
              else rowRefs.current.delete(node.id);
            }}
            role="treeitem"
            tabIndex={isFocusable ? 0 : -1}
            aria-level={depth + 1}
            aria-selected={isSelected}
            aria-expanded={isFolder ? isExpanded : undefined}
            onClick={() => {
              setFocusedId(node.id);
              selectNode(node);
              if (isFolder) toggleFolder(node.id);
            }}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            style={{ paddingLeft: `${8 + depth * 18}px` }}
            className={cn(
              'group relative flex items-center justify-between gap-2 rounded-md py-1.5 pr-2.5 text-[12.5px] outline-none cursor-pointer transition-colors',
              isSelected
                ? 'bg-[var(--accent-soft)] text-[var(--text)] font-medium'
                : 'text-[var(--text)] hover:bg-[var(--hover-bg)]',
              'focus-visible:ring-2 focus-visible:ring-[#1d93d2]/45 focus-visible:ring-inset'
            )}
          >
            {/* Crisp vertical indent guides */}
            {Array.from({ length: depth }).map((_, level) => (
              <span
                key={level}
                aria-hidden="true"
                style={{ left: `${14 + level * 18}px` }}
                className="pointer-events-none absolute top-0 bottom-0 w-px bg-[var(--border)] opacity-75"
              />
            ))}

            <div className="flex items-center gap-1.5 min-w-0">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {isFolder && (
                  <ChevronRight
                    className={cn(
                      'h-3.5 w-3.5 text-[var(--text-subtle)] transition-transform duration-150',
                      isExpanded && 'rotate-90 text-[var(--text-muted)]'
                    )}
                  />
                )}
              </span>
              {getFileIcon(node, isExpanded)}
              <span className="truncate">{node.name}</span>
            </div>

            {node.meta && (
              <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                {node.meta}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

const WORKSPACE_TREE: TreeNode[] = [
  {
    id: 'agents',
    name: 'agents',
    type: 'folder',
    meta: '3 files',
    children: [
      { id: 'planner', name: 'planner.prompt.md', type: 'file', kind: 'prompt', meta: '2.4 KB' },
      { id: 'reviewer', name: 'code-review.prompt.md', type: 'file', kind: 'prompt', meta: '1.8 KB' },
      { id: 'policies', name: 'guardrails.json', type: 'file', kind: 'config', meta: '940 B' },
    ],
  },
  {
    id: 'src',
    name: 'src',
    type: 'folder',
    meta: '2 dirs',
    children: [
      {
        id: 'components',
        name: 'components',
        type: 'folder',
        children: [
          { id: 'metering', name: 'metering-chart.tsx', type: 'file', kind: 'code', meta: '8.1 KB' },
          { id: 'forecast', name: 'token-forecast.tsx', type: 'file', kind: 'code', meta: '7.4 KB' },
          { id: 'tree', name: 'tree-view.tsx', type: 'file', kind: 'code', meta: '6.2 KB' },
        ],
      },
      {
        id: 'lib',
        name: 'lib',
        type: 'folder',
        children: [
          { id: 'stream', name: 'event-stream.ts', type: 'file', kind: 'code', meta: '3.1 KB' },
          { id: 'utils', name: 'utils.ts', type: 'file', kind: 'code', meta: '710 B' },
        ],
      },
    ],
  },
  { id: 'env', name: '.env.local', type: 'file', kind: 'secret', meta: 'Protected' },
  { id: 'readme', name: 'README.md', type: 'file', kind: 'doc', meta: '4.3 KB' },
];

function collectFolderIds(nodes: TreeNode[]): string[] {
  const ids: string[] = [];
  for (const n of nodes) {
    if (n.type === 'folder') {
      ids.push(n.id);
      if (n.children) ids.push(...collectFolderIds(n.children));
    }
  }
  return ids;
}

function filterTree(nodes: TreeNode[], query: string): TreeNode[] {
  if (!query.trim()) return nodes;
  const q = query.toLowerCase();
  const out: TreeNode[] = [];
  for (const node of nodes) {
    const matchesSelf = node.name.toLowerCase().includes(q);
    if (node.type === 'folder' && node.children) {
      const filteredChildren = filterTree(node.children, q);
      if (matchesSelf || filteredChildren.length > 0) {
        out.push({ ...node, children: filteredChildren.length ? filteredChildren : node.children });
      }
    } else if (matchesSelf) {
      out.push(node);
    }
  }
  return out;
}

export default function TreeViewDemo() {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(['agents', 'src', 'components'])
  );
  const [selected, setSelected] = useState<TreeNode>({
    id: 'metering',
    name: 'metering-chart.tsx',
    type: 'file',
    kind: 'code',
    meta: '8.1 KB',
  });

  const allFolders = useMemo(() => collectFolderIds(WORKSPACE_TREE), []);
  const visibleTree = useMemo(() => filterTree(WORKSPACE_TREE, query), [query]);

  return (
    <div className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-stroke)] bg-[var(--preview)] px-3 py-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim()) {
                setExpanded(new Set(allFolders));
              }
            }}
            placeholder="Filter files..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--card)] py-1 pl-8 pr-7 text-[12px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[#1d93d2] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text)]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setExpanded(new Set(allFolders))}
            className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
          >
            Expand all
          </button>
          <button
            type="button"
            onClick={() => setExpanded(new Set())}
            className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
          >
            Collapse
          </button>
        </div>
      </div>

      {/* Tree */}
      <div className="p-2">
        {visibleTree.length > 0 ? (
          <TreeView
            nodes={visibleTree}
            selectedId={selected.id}
            onSelect={setSelected}
            expandedIds={expanded}
            onExpandedChange={setExpanded}
          />
        ) : (
          <div className="py-6 text-center text-[12px] text-[var(--text-muted)]">
            No matching files for &ldquo;{query}&rdquo;
          </div>
        )}
      </div>

      {/* Selected Node Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--panel-stroke)] bg-[var(--preview)] px-3.5 py-2 text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[var(--text-subtle)]">Selected:</span>
          <span className="truncate font-mono font-medium text-[var(--text)]">
            {selected.name}
          </span>
          {selected.meta && (
            <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">
              ({selected.meta})
            </span>
          )}
        </div>
        <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">
          ↑↓←→ + Type-ahead
        </span>
      </div>
    </div>
  );
}
