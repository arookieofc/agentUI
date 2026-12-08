import React, { useMemo, useState } from 'react';
import { Plus, Minus, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarStatus = 'online' | 'busy' | 'away' | 'offline';
export type AvatarShape = 'circle' | 'square';
export type AvatarVariant = 'person' | 'workspace' | 'agent';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: AvatarSize;
  shape?: AvatarShape;
  variant?: AvatarVariant;
  status?: AvatarStatus;
  agentVariant?: AgentMarkVariant;
  agentColor?: string;
  agentActive?: boolean;
  toneIndex?: number;
  className?: string;
  title?: string;
}

const SIZE_STYLES: Record<
  AvatarSize,
  { box: string; text: string; dot: string; mark: number; squareRadius: string }
> = {
  xs: { box: 'h-6 w-6', text: 'text-[10px]', dot: 'h-2 w-2', mark: 12, squareRadius: 'rounded-md' },
  sm: { box: 'h-8 w-8', text: 'text-[11px]', dot: 'h-2.5 w-2.5', mark: 14, squareRadius: 'rounded-lg' },
  md: { box: 'h-10 w-10', text: 'text-xs', dot: 'h-2.5 w-2.5', mark: 18, squareRadius: 'rounded-[10px]' },
  lg: { box: 'h-12 w-12', text: 'text-sm', dot: 'h-3 w-3', mark: 22, squareRadius: 'rounded-xl' },
  xl: { box: 'h-14 w-14', text: 'text-base', dot: 'h-3.5 w-3.5', mark: 26, squareRadius: 'rounded-2xl' },
};

const SOFT_HUES = [
  'bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300 border-sky-500/20',
  'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300 border-emerald-500/20',
  'bg-violet-500/12 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300 border-violet-500/20',
  'bg-amber-500/14 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300 border-amber-500/25',
  'bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300 border-rose-500/20',
  'bg-cyan-500/12 text-cyan-700 dark:bg-cyan-400/15 dark:text-cyan-300 border-cyan-500/20',
  'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300 border-indigo-500/20',
];

const STATUS_DOT: Record<AvatarStatus, { bg: string; label: string; pulse?: boolean }> = {
  online: { bg: 'bg-emerald-500', label: 'Online', pulse: true },
  busy: { bg: 'bg-rose-500', label: 'Busy' },
  away: { bg: 'bg-amber-500', label: 'Away' },
  offline: { bg: 'bg-neutral-400 dark:bg-neutral-500', label: 'Offline' },
};

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'md',
  shape,
  variant = 'person',
  status,
  agentVariant = 'bot',
  agentColor = '#1d93d2',
  agentActive = false,
  toneIndex,
  className,
  title,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedShape: AvatarShape = shape ?? (variant === 'workspace' ? 'square' : 'circle');
  const dims = SIZE_STYLES[size];
  const hueClass = useMemo(
    () => SOFT_HUES[(toneIndex ?? hashName(name)) % SOFT_HUES.length],
    [name, toneIndex]
  );
  const initials = useMemo(() => getInitials(name), [name]);
  const showImage = Boolean(src) && !imgFailed && variant !== 'agent';

  return (
    <span
      title={title ?? (status ? `${name} · ${STATUS_DOT[status].label}` : name)}
      className={cn('relative inline-flex shrink-0 select-none', className)}
    >
      <span
        className={cn(
          'relative inline-flex items-center justify-center overflow-hidden border font-medium tracking-tight transition-colors',
          dims.box,
          dims.text,
          resolvedShape === 'square' ? dims.squareRadius : 'rounded-full',
          variant === 'agent'
            ? 'bg-[var(--accent-soft)] border-[#1d93d2]/25 text-[var(--accent)]'
            : showImage
              ? 'bg-[var(--muted-bg)] border-[var(--border)]'
              : hueClass
        )}
      >
        {variant === 'agent' ? (
          <AgentPixelMark
            variant={agentVariant}
            color={agentColor}
            size={dims.mark}
            active={agentActive}
          />
        ) : showImage ? (
          <img
            src={src}
            alt={name}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </span>

      {status && (
        <span
          aria-label={STATUS_DOT[status].label}
          className={cn(
            'absolute -bottom-0.5 -right-0.5 inline-flex items-center justify-center rounded-full ring-2 ring-[var(--card)]',
            dims.dot,
            STATUS_DOT[status].bg
          )}
        >
          {STATUS_DOT[status].pulse && (
            <span
              className="absolute inset-0 rounded-full bg-emerald-500/70"
              style={{ animation: 'aui-pulse-ring 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite' }}
            />
          )}
        </span>
      )}
    </span>
  );
};

export interface AvatarGroupItem {
  id: string;
  name: string;
  role?: string;
  src?: string;
  status?: AvatarStatus;
  variant?: AvatarVariant;
  agentVariant?: AgentMarkVariant;
  agentColor?: string;
}

export interface AvatarGroupProps {
  items: AvatarGroupItem[];
  max?: number;
  size?: AvatarSize;
  className?: string;
}

const OVERLAP_STYLES: Record<AvatarSize, string> = {
  xs: '-space-x-1.5',
  sm: '-space-x-2',
  md: '-space-x-2.5',
  lg: '-space-x-3',
  xl: '-space-x-3.5',
};

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
  items,
  max = 4,
  size = 'md',
  className,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const visible = items.slice(0, max);
  const overflow = Math.max(0, items.length - max);
  const dims = SIZE_STYLES[size];

  return (
    <div className={cn('inline-flex items-center', OVERLAP_STYLES[size], className)}>
      {visible.map((item) => {
        const isHovered = hoveredId === item.id;
        return (
          <div
            key={item.id}
            onMouseEnter={() => setHoveredId(item.id)}
            onMouseLeave={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
            className={cn(
              'relative rounded-full ring-2 ring-[var(--card)] transition-transform duration-150',
              isHovered ? 'z-20 -translate-y-0.5' : 'z-0'
            )}
          >
            <Avatar
              name={item.name}
              src={item.src}
              size={size}
              status={item.status}
              variant={item.variant}
              agentVariant={item.agentVariant}
              agentColor={item.agentColor}
            />
            {isHovered && (
              <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] shadow-[var(--shadow-pop)] animate-aui-fade-up">
                <div className="font-medium text-[var(--text)]">{item.name}</div>
                {item.role && <div className="text-[10px] text-[var(--text-muted)]">{item.role}</div>}
              </div>
            )}
          </div>
        );
      })}

      {overflow > 0 && (
        <span
          title={`${overflow} more`}
          className={cn(
            'relative z-10 inline-flex items-center justify-center rounded-full border border-[var(--border)] bg-[var(--preview)] font-medium text-[var(--text-muted)] ring-2 ring-[var(--card)] tabular-nums',
            dims.box,
            dims.text
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
};

// Crisp inline SVG photo-style portrait data URL for realistic demo without network dependency
const PORTRAIT_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#dbeafe"/>
        <stop offset="100%" stop-color="#c7d2fe"/>
      </linearGradient>
    </defs>
    <rect width="80" height="80" fill="url(#bg)"/>
    <circle cx="40" cy="31" r="14" fill="#334155"/>
    <path d="M16 74c2-15 11-23 24-23s22 8 24 23" fill="#1e293b"/>
    <circle cx="40" cy="32" r="11.5" fill="#f1c7a6"/>
    <path d="M28 29c2-9 22-10 24 0-4-4-20-4-24 0z" fill="#1e293b"/>
  </svg>`
)}`;

const INITIAL_ROSTER: AvatarGroupItem[] = [
  { id: '1', name: 'Elena Rostova', role: 'Staff Engineer', src: PORTRAIT_SVG, status: 'online' },
  { id: '2', name: 'Marcus Chen', role: 'Design Systems', status: 'online' },
  { id: '3', name: 'Triage Agent', role: 'Autonomous Worker', variant: 'agent', agentVariant: 'spark', status: 'online' },
  { id: '4', name: 'Priya Nair', role: 'ML Infra', status: 'busy' },
  { id: '5', name: 'Jonas Lind', role: 'Security Lead', status: 'away' },
  { id: '6', name: 'Verifier Bot', role: 'Eval Runner', variant: 'agent', agentVariant: 'shield', agentColor: '#7c3aed', status: 'online' },
  { id: '7', name: 'Hana Sato', role: 'Product Lead', status: 'offline' },
];

export default function AvatarDemo() {
  const [size, setSize] = useState<AvatarSize>('md');
  const [liveStatus, setLiveStatus] = useState<AvatarStatus>('online');
  const [maxGroup, setMaxGroup] = useState(4);

  return (
    <div className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text)]">Identity &amp; Presence</h3>
          <p className="text-xs text-[var(--text-muted)]">
            People, workspaces, AI agents, and stacked groups
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(['sm', 'md', 'lg'] as AvatarSize[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={cn(
                'rounded-md px-2 py-1 text-[11px] font-medium uppercase tracking-wide transition-colors',
                size === s
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'bg-[var(--muted-bg)] text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {/* People */}
        <div className="rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">People</span>
            <button
              type="button"
              onClick={() => {
                const order: AvatarStatus[] = ['online', 'busy', 'away', 'offline'];
                setLiveStatus((cur) => order[(order.indexOf(cur) + 1) % order.length]);
              }}
              className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              Status: {liveStatus}
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <Avatar name="Elena Rostova" src={PORTRAIT_SVG} size={size} status={liveStatus} />
            <Avatar name="Marcus Chen" size={size} status="busy" />
            <Avatar name="Priya Nair" size={size} status="away" />
            <Avatar name="Jonas Lind" size={size} status="offline" />
          </div>
        </div>

        {/* Workspaces */}
        <div className="rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">Workspaces</span>
            <span className="font-mono text-[10px] text-[var(--text-subtle)]">square</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Avatar name="Acme Core" variant="workspace" size={size} toneIndex={0} />
            <Avatar name="Eval Lab" variant="workspace" size={size} toneIndex={2} />
            <Avatar name="Billing Ops" variant="workspace" size={size} toneIndex={1} />
            <Avatar name="Infra HQ" variant="workspace" size={size} toneIndex={3} />
          </div>
        </div>

        {/* AI Agents */}
        <div className="rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
              <Sparkles className="h-3 w-3 text-[var(--accent)]" />
              AI Agents
            </span>
            <span className="font-mono text-[10px] text-[var(--text-subtle)]">pixel mark</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Avatar name="Planner" variant="agent" agentVariant="bot" size={size} status="online" agentActive />
            <Avatar name="Coder" variant="agent" agentVariant="code" agentColor="#7c3aed" size={size} status="online" />
            <Avatar name="Auditor" variant="agent" agentVariant="shield" agentColor="#059669" size={size} status="away" />
          </div>
        </div>
      </div>

      {/* Group row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)] px-4 py-3">
        <div className="flex items-center gap-3">
          <AvatarGroup items={INITIAL_ROSTER} max={maxGroup} size={size} />
          <div className="text-xs">
            <div className="font-medium text-[var(--text)]">Release Review</div>
            <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {INITIAL_ROSTER.length} participants · hover to inspect
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[var(--text-muted)]">Visible:</span>
          <button
            type="button"
            aria-label="Decrease visible avatars"
            onClick={() => setMaxGroup((m) => Math.max(2, m - 1))}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="w-5 text-center font-mono text-xs text-[var(--text)] tabular-nums">
            {maxGroup}
          </span>
          <button
            type="button"
            aria-label="Increase visible avatars"
            onClick={() => setMaxGroup((m) => Math.min(INITIAL_ROSTER.length, m + 1))}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
