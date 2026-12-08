import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Pause,
  Shield,
  ShieldAlert,
  Undo2,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type RiskLevel = 'low' | 'medium' | 'high';

export interface ApprovalPromptItem {
  id: string;
  risk: RiskLevel;
  title: string;
  agentName: string;
  target: string;
  toolBrand?: string;
  previewLabel: string;
  previewCode: string;
  impactNotes: string[];
  timeoutSeconds: number;
}

export interface ApprovalCardProps {
  item?: ApprovalPromptItem;
  onDecision?: (decision: 'approved' | 'denied' | 'expired') => void;
  className?: string;
}

const PRESET_PROMPTS: Record<RiskLevel, ApprovalPromptItem> = {
  high: {
    id: 'apr-sql',
    risk: 'high',
    title: 'Run production SQL migration',
    agentName: 'Migration Agent',
    target: 'prod-us-east-primary',
    toolBrand: 'postgres',
    previewLabel: 'migrations/2026_05_invoices_idx.sql',
    previewCode: `ALTER TABLE invoices
  ADD COLUMN settled_at TIMESTAMPTZ,
  ALTER COLUMN status TYPE invoice_status_v2 USING status::text::invoice_status_v2;
CREATE INDEX CONCURRENTLY idx_invoices_settled ON invoices (org_id, settled_at);`,
    impactNotes: ['Writes to 1.4M rows', 'Brief ACCESS EXCLUSIVE lock (~180ms)', 'Reversible via down.sql'],
    timeoutSeconds: 30,
  },
  medium: {
    id: 'apr-deploy',
    risk: 'medium',
    title: 'Promote PR #418 to production canary',
    agentName: 'Release Agent',
    target: 'prod-canary (10% traffic)',
    toolBrand: 'vercel',
    previewLabel: 'vercel deploy · canary rollout',
    previewCode: `deploy promote --pr 418 --env production --canary 10% --auto-rollback-5xx 0.5%`,
    impactNotes: ['10% live traffic shift', 'Auto-rollback armed'],
    timeoutSeconds: 25,
  },
  low: {
    id: 'apr-pr',
    risk: 'low',
    title: 'Open draft PR with dependency bump',
    agentName: 'Code Agent',
    target: 'acme/web-app (branch: chore/vite-bump)',
    toolBrand: 'github',
    previewLabel: 'git push & gh pr create',
    previewCode: `gh pr create --draft --title "chore: upgrade vite 6.3.5" --label dependencies`,
    impactNotes: ['Non-destructive draft PR', 'CI checks run automatically'],
    timeoutSeconds: 20,
  },
};

const RISK_STYLES: Record<
  RiskLevel,
  { label: string; badge: string; border: string; bar: string; icon: React.ComponentType<{ className?: string }> }
> = {
  low: {
    label: 'Low risk',
    badge: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    border: 'border-[var(--border)]',
    bar: 'bg-emerald-500',
    icon: Shield,
  },
  medium: {
    label: 'Medium risk',
    badge: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/30',
    border: 'border-amber-500/30',
    bar: 'bg-amber-500',
    icon: AlertTriangle,
  },
  high: {
    label: 'High risk',
    badge: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30',
    border: 'border-rose-500/35',
    bar: 'bg-rose-500',
    icon: ShieldAlert,
  },
};

export const ApprovalCard: React.FC<ApprovalCardProps> = ({
  item = PRESET_PROMPTS.high,
  onDecision,
  className,
}) => {
  const [status, setStatus] = useState<'pending' | 'approved' | 'denied' | 'expired'>('pending');
  const [remaining, setRemaining] = useState<number>(item.timeoutSeconds);
  const [hovered, setHovered] = useState<boolean>(false);
  const [resolvedAt, setResolvedAt] = useState<string>('');

  // Reset when item changes
  useEffect(() => {
    setStatus('pending');
    setRemaining(item.timeoutSeconds);
    setResolvedAt('');
  }, [item.id, item.timeoutSeconds]);

  const resolve = useCallback(
    (next: 'approved' | 'denied' | 'expired') => {
      setStatus(next);
      setResolvedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      onDecision?.(next);
    },
    [onDecision]
  );

  // Countdown timer that pauses automatically on hover
  useEffect(() => {
    if (status !== 'pending' || hovered) return;
    if (remaining <= 0) {
      resolve('expired');
      return;
    }
    const timer = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, hovered, remaining, resolve]);

  // Keyboard shortcuts: Cmd/Ctrl+Enter approves, Escape denies
  useEffect(() => {
    if (status !== 'pending') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        resolve('approved');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        resolve('denied');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, resolve]);

  const handleUndo = () => {
    setStatus('pending');
    setRemaining(item.timeoutSeconds);
  };

  const riskMeta = RISK_STYLES[item.risk];
  const RiskIcon = riskMeta.icon;
  const pct = Math.max(0, Math.min(100, (remaining / item.timeoutSeconds) * 100));
  const brandName =
    item.toolBrand ??
    (`${item.previewLabel} ${item.target} ${item.title}`.toLowerCase().includes('gh ')
      ? 'github'
      : `${item.previewLabel} ${item.target} ${item.title}`);

  // Morphed compact single-line resolved row
  if (status !== 'pending') {
    const approved = status === 'approved';
    return (
      <div
        className={cn(
          'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 shadow-[var(--shadow-card)] transition-all duration-300 animate-aui-fade-up',
          className
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            {approved ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
            )}
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                approved
                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
              )}
            >
              {approved ? 'Approved' : status === 'expired' ? 'Timed out' : 'Denied'}
            </span>
            <BrandLogo name={brandName} size={16} />
            <span className="truncate text-[12.5px] font-medium text-[var(--text)]">
              {item.title}
            </span>
            <span className="hidden font-mono text-[10.5px] text-[var(--text-subtle)] sm:inline">
              · {item.target}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
              {resolvedAt}
            </span>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1 text-[11px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)]"
            >
              <Undo2 className="h-3 w-3" />
              Undo
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'relative w-full overflow-hidden rounded-[var(--radius-panel)] border bg-[var(--card)] p-4 shadow-[var(--shadow-card)] transition-all duration-300',
        riskMeta.border,
        className
      )}
    >
      {/* Top countdown progress hairline */}
      <div className="absolute inset-x-0 top-0 h-[2.5px] bg-[var(--muted-bg)]">
        <div
          className={cn('h-full transition-all duration-500', riskMeta.bar)}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Header */}
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 pt-0.5">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--preview)]">
            <AgentPixelMark
              variant={item.risk === 'high' ? 'shield' : 'bot'}
              color={item.risk === 'high' ? '#e11d48' : item.risk === 'medium' ? '#f59e0b' : '#10b981'}
              size={15}
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
                {item.title}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                  riskMeta.badge
                )}
              >
                <RiskIcon className="h-2.5 w-2.5" />
                {riskMeta.label}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <span>{item.agentName}</span>
              <span className="text-[var(--text-subtle)]">→</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[var(--text)]">
                <BrandLogo name={brandName} size={14} />
                {item.target}
              </span>
            </div>
          </div>
        </div>

        {/* Auto-pausing countdown pill */}
        <div
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors',
            hovered
              ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
              : remaining <= 8
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)]'
          )}
        >
          {hovered ? (
            <>
              <Pause className="h-3 w-3" />
              <span>Paused · {remaining}s</span>
            </>
          ) : (
            <>
              <Clock className="h-3 w-3" />
              <span>Auto-deny in {remaining}s</span>
            </>
          )}
        </div>
      </div>

      {/* Exact Action Preview */}
      <div className="overflow-hidden rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-1.5 font-mono text-[10px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <BrandLogo name={brandName} size={16} />
            <span className="truncate">{item.previewLabel}</span>
          </span>
          <span className="shrink-0">exact command</span>
        </div>
        <pre className="aui-scroll overflow-x-auto px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[var(--text)]">
          {item.previewCode}
        </pre>
      </div>

      {/* Impact tags */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {item.impactNotes.map((note) => (
          <span
            key={note}
            className="rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 text-[10.5px] text-[var(--text-muted)]"
          >
            {note}
          </span>
        ))}
      </div>

      {/* Action Buttons with Shortcuts */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        <span className="text-[11px] text-[var(--text-subtle)]">
          {hovered ? 'Timer paused while reviewing' : 'Hover card to pause countdown'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => resolve('denied')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[12px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)]"
          >
            <X className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Deny
            <kbd className="ml-0.5 rounded border border-[var(--border)] bg-[var(--card)] px-1 py-0.2 font-mono text-[9.5px] text-[var(--text-subtle)]">
              Esc
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => resolve('approved')}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12px] font-medium"
          >
            <Check className="h-3.5 w-3.5" />
            Approve
            <kbd className="ml-0.5 rounded bg-white/15 px-1 py-0.2 font-mono text-[9.5px] opacity-85 dark:bg-black/15">
              ⌘↵
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
};

export default function ApprovalCardDemo() {
  const [risk, setRisk] = useState<RiskLevel>('high');

  return (
    <div className="w-full max-w-[680px] mx-auto space-y-2.5">
      <div className="flex items-center justify-end gap-1">
        {(['low', 'medium', 'high'] as RiskLevel[]).map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setRisk(level)}
            className={cn(
              'rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium capitalize transition-colors',
              risk === level
                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            {level} risk
          </button>
        ))}
      </div>
      <ApprovalCard item={PRESET_PROMPTS[risk]} />
    </div>
  );
}
