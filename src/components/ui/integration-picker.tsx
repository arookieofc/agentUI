import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  CheckCircle2,
  X,
  Loader2,
  RefreshCw,
  Shield,
  ArrowUpRight,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface IntegrationService {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  workspace?: string;
  lastSynced: string;
  latencyMs: number;
  eventsPerDay: number;
  scopes: string[];
  accent: string;
}

export interface IntegrationPickerProps {
  services: IntegrationService[];
  onToggleConnect?: (id: string, nextConnected: boolean) => void;
  className?: string;
}

const ServiceGlyph: React.FC<{ id: string; className?: string }> = ({ id, className }) => {
  switch (id) {
    case 'linear':
      return (
        <svg viewBox="0 0 20 20" className={cn('w-4 h-4', className)} fill="none">
          <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M4.5 11.8L8.2 15.5M5.5 8L12 14.5M8 5.5L14.5 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 20 20" className={cn('w-4 h-4', className)} fill="currentColor">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10 2.2a7.8 7.8 0 00-2.46 15.2c.39.07.53-.17.53-.38v-1.33c-2.17.47-2.63-1.05-2.63-1.05-.36-.9-.87-1.14-.87-1.14-.71-.49.05-.48.05-.48.79.05 1.2.81 1.2.81.7 1.2 1.83.85 2.28.65.07-.5.27-.85.5-1.05-1.73-.2-3.55-.87-3.55-3.86 0-.85.3-1.55.81-2.1-.08-.2-.35-1 .08-2.07 0 0 .66-.21 2.15.8a7.45 7.45 0 013.92 0c1.49-1.01 2.15-.8 2.15-.8.43 1.07.16 1.87.08 2.07.5.55.81 1.25.81 2.1 0 3-1.83 3.66-3.57 3.85.28.24.53.72.53 1.46v2.16c0 .21.14.46.54.38A7.8 7.8 0 0010 2.2z"
          />
        </svg>
      );
    case 'slack':
      return (
        <svg viewBox="0 0 20 20" className={cn('w-4 h-4', className)} fill="currentColor">
          <rect x="8.2" y="2.5" width="2.4" height="6" rx="1.2" />
          <rect x="9.4" y="11.5" width="2.4" height="6" rx="1.2" />
          <rect x="2.5" y="9.4" width="6" height="2.4" rx="1.2" />
          <rect x="11.5" y="8.2" width="6" height="2.4" rx="1.2" />
        </svg>
      );
    case 'notion':
      return (
        <svg viewBox="0 0 20 20" className={cn('w-4 h-4', className)} fill="none">
          <rect x="3.2" y="3.2" width="13.6" height="13.6" rx="2.6" stroke="currentColor" strokeWidth="1.6" />
          <path d="M7.2 13.5V6.6l5.6 6.9V6.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'figma':
      return (
        <svg viewBox="0 0 20 20" className={cn('w-4 h-4', className)} fill="none">
          <rect x="6" y="2.8" width="4" height="4.8" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="10" y="2.8" width="4" height="4.8" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="6" y="7.6" width="4" height="4.8" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="6" y="12.4" width="4" height="4.8" rx="2" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'stripe':
      return (
        <svg viewBox="0 0 20 20" className={cn('w-4 h-4', className)} fill="none">
          <rect x="2.8" y="4.2" width="14.4" height="11.6" rx="2.4" stroke="currentColor" strokeWidth="1.6" />
          <path d="M2.8 8.2h14.4M6.2 12.2h3.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" className={cn('w-4 h-4', className)} fill="none">
          <ellipse cx="10" cy="5.2" rx="6.2" ry="2.6" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3.8 5.2v9.6c0 1.44 2.78 2.6 6.2 2.6s6.2-1.16 6.2-2.6V5.2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3.8 10c0 1.44 2.78 2.6 6.2 2.6s6.2-1.16 6.2-2.6" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
};

export const IntegrationPicker: React.FC<IntegrationPickerProps> = ({
  services,
  onToggleConnect,
  className,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'connected' | 'available'>('all');
  const [selectedId, setSelectedId] = useState<string>(services[0]?.id ?? '');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);
  const timerRef = useRef<number | null>(null);
  const pingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (pingTimerRef.current !== null) window.clearTimeout(pingTimerRef.current);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((svc) => {
      if (filter === 'connected' && !svc.connected) return false;
      if (filter === 'available' && svc.connected) return false;
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q)
      );
    });
  }, [services, query, filter]);

  const activeService =
    filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? services[0] ?? null;

  useEffect(() => {
    if (activeService && activeService.id !== selectedId) {
      setSelectedId(activeService.id);
    }
  }, [activeService, selectedId]);

  const connectedCount = services.filter((s) => s.connected).length;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (filtered.length === 0) return;
    const idx = filtered.findIndex((s) => s.id === activeService?.id);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedId(filtered[(idx + 1) % filtered.length].id);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedId(filtered[(idx - 1 + filtered.length) % filtered.length].id);
    }
  };

  const handleToggle = (svc: IntegrationService) => {
    if (pendingId) return;
    setPendingId(svc.id);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      onToggleConnect?.(svc.id, !svc.connected);
      setPendingId(null);
    }, 420);
  };

  const handlePing = () => {
    if (pinging) return;
    setPinging(true);
    if (pingTimerRef.current !== null) window.clearTimeout(pingTimerRef.current);
    pingTimerRef.current = window.setTimeout(() => {
      setPinging(false);
    }, 650);
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className={cn(
        'w-full rounded-[var(--radius-panel)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)] overflow-hidden',
        className
      )}
    >
      {/* Search + filter header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 flex-1 min-w-[160px]">
          <Search className="w-4 h-4 text-[var(--text-subtle)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search integrations..."
            aria-label="Search integrations"
            className="w-full bg-transparent text-[13px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[var(--muted-bg)] p-0.5 text-[11px]">
          {(['all', 'connected', 'available'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={cn(
                'px-2 py-0.5 rounded-md font-medium capitalize transition-all cursor-pointer tabular-nums',
                filter === tab
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {tab}
              {tab === 'connected' && ` (${connectedCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable services list */}
      <div
        role="listbox"
        aria-label="Available integrations"
        className="max-h-[188px] overflow-y-auto p-1.5 border-b border-[var(--border)] aui-scroll"
      >
        {filtered.length === 0 ? (
          <div className="py-8 text-center text-[12.5px] text-[var(--text-muted)]">
            No integrations match &ldquo;{query}&rdquo;
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {filtered.map((svc) => {
              const isSelected = activeService?.id === svc.id;
              return (
                <button
                  key={svc.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(svc.id)}
                  className={cn(
                    'flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all cursor-pointer border',
                    isSelected
                      ? 'bg-[var(--hover-bg)] border-[var(--border)] text-[var(--text)]'
                      : 'border-transparent hover:bg-[var(--muted-bg)] text-[var(--text-muted)]'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)] shrink-0"
                      style={{ color: svc.accent }}
                    >
                      <ServiceGlyph id={svc.id} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-medium text-[var(--text)] truncate">
                        {svc.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-subtle)] truncate">
                        {svc.category}
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      'inline-flex h-2 w-2 rounded-full shrink-0',
                      svc.connected
                        ? 'bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.16)]'
                        : 'bg-[var(--border)]'
                    )}
                    title={svc.connected ? 'Connected' : 'Not connected'}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Two side-by-side detail tiles */}
      {activeService && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-[var(--panel)]">
          {/* Tile 1: Picked Service Identity & Scopes */}
          <div className="rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] p-3.5 shadow-[var(--shadow-card)] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)] shrink-0"
                    style={{ color: activeService.accent }}
                  >
                    <ServiceGlyph id={activeService.id} />
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-[13px] font-semibold text-[var(--text)] truncate">
                      {activeService.name}
                    </h4>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {activeService.workspace ?? activeService.category}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
              </div>

              <p className="mt-2.5 text-[12px] leading-relaxed text-[var(--text-muted)]">
                {activeService.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-[var(--border)]">
              <Shield className="w-3 h-3 text-[var(--text-subtle)] mr-0.5 shrink-0" />
              {activeService.scopes.map((scope) => (
                <span
                  key={scope}
                  className="rounded-md bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
                >
                  {scope}
                </span>
              ))}
            </div>
          </div>

          {/* Tile 2: Live Connection Status & Toggle */}
          <div className="rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] p-3.5 shadow-[var(--shadow-card)] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
                  Connection
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                    activeService.connected
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                  )}
                >
                  {activeService.connected ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      Live
                    </>
                  ) : (
                    'Disconnected'
                  )}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[var(--preview)] border border-[var(--border)] px-2.5 py-2">
                  <p className="text-[10.5px] text-[var(--text-subtle)]">Latency</p>
                  <p className="mt-0.5 font-mono text-[13px] font-semibold text-[var(--text)] tabular-nums">
                    {activeService.connected ? `${activeService.latencyMs}ms` : '—'}
                  </p>
                </div>
                <div className="rounded-lg bg-[var(--preview)] border border-[var(--border)] px-2.5 py-2">
                  <p className="text-[10.5px] text-[var(--text-subtle)]">Events / 24h</p>
                  <p className="mt-0.5 font-mono text-[13px] font-semibold text-[var(--text)] tabular-nums">
                    {activeService.connected
                      ? activeService.eventsPerDay.toLocaleString()
                      : '0'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                disabled={pendingId === activeService.id}
                onClick={() => handleToggle(activeService)}
                className={cn(
                  'flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all cursor-pointer',
                  activeService.connected
                    ? 'border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/25'
                    : 'aui-btn-primary'
                )}
              >
                {pendingId === activeService.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{activeService.connected ? 'Disconnecting...' : 'Connecting...'}</span>
                  </>
                ) : activeService.connected ? (
                  <span>Disconnect</span>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>Connect {activeService.name}</span>
                  </>
                )}
              </button>

              {activeService.connected && (
                <button
                  type="button"
                  onClick={handlePing}
                  aria-label="Test connection"
                  title={`Last synced ${activeService.lastSynced}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', pinging && 'animate-spin')} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const INITIAL_SERVICES: IntegrationService[] = [
  {
    id: 'linear',
    name: 'Linear',
    category: 'Issue Tracking',
    description: 'Sync agent tasks, triage bug reports, and link pull requests to Linear cycles.',
    connected: true,
    workspace: 'acme-eng',
    lastSynced: '14s ago',
    latencyMs: 68,
    eventsPerDay: 412,
    scopes: ['issues:write', 'cycles:read'],
    accent: '#5e6ad2',
  },
  {
    id: 'github',
    name: 'GitHub',
    category: 'Source Control',
    description: 'Read repositories, review pull request diffs, and dispatch CI status checks.',
    connected: true,
    workspace: 'github.com/acme-labs',
    lastSynced: '8s ago',
    latencyMs: 54,
    eventsPerDay: 1284,
    scopes: ['repo:read', 'checks:write'],
    accent: '#737373',
  },
  {
    id: 'slack',
    name: 'Slack',
    category: 'Messaging',
    description: 'Deliver approval prompts and structured incident summaries directly in channels.',
    connected: true,
    workspace: '#agent-ops',
    lastSynced: '2m ago',
    latencyMs: 92,
    eventsPerDay: 295,
    scopes: ['chat:write', 'reactions:read'],
    accent: '#10b981',
  },
  {
    id: 'notion',
    name: 'Notion',
    category: 'Knowledge Base',
    description: 'Index team runbooks, RFCs, and architecture specs for grounded agent citations.',
    connected: false,
    lastSynced: 'Never',
    latencyMs: 112,
    eventsPerDay: 180,
    scopes: ['pages:read', 'search:query'],
    accent: '#737373',
  },
  {
    id: 'figma',
    name: 'Figma',
    category: 'Design Systems',
    description: 'Extract component tokens, frame specs, and design redlines into code tasks.',
    connected: false,
    lastSynced: 'Never',
    latencyMs: 134,
    eventsPerDay: 64,
    scopes: ['files:read', 'variables:read'],
    accent: '#ec4899',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    category: 'Billing & Revenue',
    description: 'Query invoice status, MRR anomalies, and customer subscription telemetry.',
    connected: true,
    workspace: 'acct_1N9kLive',
    lastSynced: '1m ago',
    latencyMs: 81,
    eventsPerDay: 538,
    scopes: ['billing:read', 'events:listen'],
    accent: '#635bff',
  },
  {
    id: 'postgres',
    name: 'Postgres',
    category: 'Database',
    description: 'Run parameterized read-only SQL diagnostics with row-level safety guardrails.',
    connected: false,
    lastSynced: 'Never',
    latencyMs: 19,
    eventsPerDay: 910,
    scopes: ['sql:readonly', 'schema:inspect'],
    accent: '#1d93d2',
  },
];

export default function IntegrationPickerDemo() {
  const [services, setServices] = useState<IntegrationService[]>(INITIAL_SERVICES);

  const handleToggle = (id: string, nextConnected: boolean) => {
    setServices((prev) =>
      prev.map((svc) =>
        svc.id === id
          ? {
              ...svc,
              connected: nextConnected,
              lastSynced: nextConnected ? 'Just now' : 'Disconnected',
              workspace: nextConnected ? svc.workspace ?? `acme-${svc.id}` : svc.workspace,
            }
          : svc
      )
    );
  };

  return (
    <div className="w-full max-w-[660px] mx-auto">
      <IntegrationPicker services={services} onToggleConnect={handleToggle} />
    </div>
  );
}
