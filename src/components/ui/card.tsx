import React, { useState } from 'react';
import { ArrowUpRight, Check, Cpu, MoreHorizontal, Shield, Sparkles, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  selected?: boolean;
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ selected = false, interactive = false, padding = 'none', className, onClick, onKeyDown, children, ...props }, ref) => {
    const isClickable = interactive || Boolean(onClick);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onClick?.(e as unknown as React.MouseEvent<HTMLDivElement>);
      }
    };

    return (
      <div
        ref={ref}
        role={isClickable ? 'button' : undefined}
        tabIndex={isClickable ? 0 : undefined}
        aria-pressed={isClickable ? selected : undefined}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        className={cn(
          'rounded-[14px] border transition-all duration-150 text-left',
          selected
            ? 'border-[var(--text)]/20 bg-neutral-100/90 dark:bg-white/[0.06] shadow-none'
            : 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
          isClickable &&
            'cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
          isClickable &&
            !selected &&
            'hover:border-[var(--text)]/20 hover:shadow-[var(--lift-shadow)] active:scale-[0.995]',
          padding === 'sm' && 'p-3',
          padding === 'md' && 'p-4',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export interface CardHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ title, subtitle, action, className, ...props }) => (
  <div className={cn('flex items-start justify-between gap-3 px-4 pt-3.5 pb-2.5', className)} {...props}>
    <div className="min-w-0 flex-1">
      <div className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[var(--text)]">{title}</div>
      {subtitle && <div className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{subtitle}</div>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const CardBody: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('px-4 py-2 text-xs text-[var(--text-muted)]', className)} {...props} />
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn(
      'flex items-center justify-between gap-2 border-t border-[var(--panel-stroke)] px-4 py-2.5 text-[11px] text-[var(--text-muted)]',
      className
    )}
    {...props}
  />
);

interface ProfileOption {
  id: string;
  title: string;
  subtitle: string;
  metric: string;
  footerLeft: string;
  footerRight: string;
  icon: React.ReactNode;
}

const PROFILES: ProfileOption[] = [
  {
    id: 'balanced',
    title: 'Balanced Runtime',
    subtitle: 'Auto-routes routine steps to fast models',
    metric: '1.1s median · $0.008 / run',
    footerLeft: 'Recommended default',
    footerRight: '99.4% pass',
    icon: <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />,
  },
  {
    id: 'deep',
    title: 'Deep Reasoning',
    subtitle: 'Extended thinking on planning & review',
    metric: '3.4s median · $0.031 / run',
    footerLeft: 'Complex multi-file tasks',
    footerRight: '99.9% pass',
    icon: <Cpu className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />,
  },
  {
    id: 'strict',
    title: 'Guarded Sandbox',
    subtitle: 'Requires sign-off on external side effects',
    metric: '1.4s median · Zero writes',
    footerLeft: 'Production read-only',
    footerRight: 'SOC2 locked',
    icon: <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />,
  },
];

export default function CardDemo() {
  const [selectedId, setSelectedId] = useState<string>('balanced');
  const [inspectNotice, setInspectNotice] = useState<string | null>(null);

  return (
    <div className="w-full space-y-3">
      {/* Clickable + selectable cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {PROFILES.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <Card
              key={item.id}
              interactive
              selected={isSelected}
              onClick={() => setSelectedId(item.id)}
              className="flex flex-col justify-between"
            >
              <div>
                <CardHeader
                  title={
                    <span className="inline-flex items-center gap-1.5">
                      {item.icon}
                      <span className="truncate">{item.title}</span>
                    </span>
                  }
                  subtitle={item.subtitle}
                  action={
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full border transition-all',
                        isSelected
                          ? 'border-[var(--text)] bg-[var(--text)] text-[var(--card)]'
                          : 'border-[var(--border)] bg-[var(--card)] text-transparent'
                      )}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  }
                />
                <CardBody className="pt-0.5 pb-3">
                  <div className="font-mono text-[11px] tabular-nums text-[var(--text)]">{item.metric}</div>
                </CardBody>
              </div>
              <CardFooter>
                <span className="truncate">{item.footerLeft}</span>
                <span className="shrink-0 font-medium tabular-nums text-[var(--text)]">{item.footerRight}</span>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Standard non-clickable card with header action + footer */}
      <Card>
        <CardHeader
          title="Workspace deployment policy"
          subtitle="Applied to all agents running under the selected runtime profile"
          action={
            <button
              type="button"
              onClick={() => setInspectNotice(`Inspected "${PROFILES.find((p) => p.id === selectedId)?.title}"`)}
              className="inline-flex items-center gap-1 rounded-[7px] border border-[var(--border)] bg-[var(--preview)] px-2 py-1 text-[11px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3 w-3 text-[var(--text-muted)]" />
            </button>
          }
        />
        <CardBody className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <span>
            Active profile:{' '}
            <strong className="font-medium text-[var(--text)]">
              {PROFILES.find((p) => p.id === selectedId)?.title}
            </strong>
          </span>
          {inspectNotice && (
            <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)] animate-aui-fade-up">
              {inspectNotice}
            </span>
          )}
        </CardBody>
        <CardFooter>
          <span className="inline-flex items-center gap-1.5">
            <Zap className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            Synced 4s ago
          </span>
          <span className="inline-flex items-center gap-1 text-[var(--text-subtle)]">
            <MoreHorizontal className="h-3.5 w-3.5" />
            Click any card above to select
          </span>
        </CardFooter>
      </Card>
    </div>
  );
}
