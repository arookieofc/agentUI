import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Shield,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<DialogProps['size']>, string> = {
  sm: 'max-w-[400px]',
  md: 'max-w-[500px]',
  lg: 'max-w-[620px]',
};

export const Dialog: React.FC<DialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  className,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeOnEscape) {
        e.stopPropagation();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, closeOnEscape, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
    >
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0 bg-black/45 dark:bg-black/65 backdrop-blur-[2px] transition-opacity"
        onClick={() => {
          if (closeOnBackdrop) onOpenChange(false);
        }}
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'relative z-10 flex max-h-[82vh] w-full flex-col overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-pop)] outline-none animate-aui-fade-up',
          SIZE_CLASSES[size],
          className
        )}
      >
        {/* Fixed Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--panel)] px-5 py-4">
          <div className="min-w-0 space-y-1">
            <h2
              id={titleId}
              className="text-[15px] font-semibold tracking-tight text-[var(--text)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="text-[12.5px] leading-relaxed text-[var(--text-muted)]"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close dialog"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="aui-scroll flex-1 overflow-y-auto px-5 py-4 text-[13px] text-[var(--text)]">
          {children}
        </div>

        {/* Fixed Footer */}
        {footer && (
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--panel)] px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export interface AlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  details?: React.ReactNode;
  closeOnBackdrop?: boolean;
}

export const AlertDialog: React.FC<AlertDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  onConfirm,
  details,
  closeOnBackdrop = false,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
    >
      <div
        className="fixed inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-[2px]"
        onClick={() => {
          if (closeOnBackdrop) onOpenChange(false);
        }}
        aria-hidden="true"
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative z-10 w-full max-w-[420px] overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-pop)] animate-aui-fade-up"
      >
        <div className="p-5">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <h2
                id={titleId}
                className="text-[15px] font-semibold tracking-tight text-[var(--text)]"
              >
                {title}
              </h2>
              <p
                id={descriptionId}
                className="text-[13px] leading-relaxed text-[var(--text-muted)]"
              >
                {description}
              </p>
            </div>
          </div>

          {details && <div className="mt-4">{details}</div>}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--panel)] px-5 py-3.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-[12.5px] font-medium text-white shadow-sm transition-colors hover:bg-rose-700 active:scale-[0.99] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface PermissionItem {
  id: string;
  name: string;
  scope: string;
  description: string;
  enabled: boolean;
}

const INITIAL_PERMISSIONS: PermissionItem[] = [
  {
    id: 'read-repo',
    name: 'Repository read access',
    scope: 'git:read',
    description: 'Inspect branches, diffs, and commit history across connected projects.',
    enabled: true,
  },
  {
    id: 'run-tests',
    name: 'Sandbox test runner',
    scope: 'ci:execute',
    description: 'Run isolated unit and typecheck suites inside ephemeral containers.',
    enabled: true,
  },
  {
    id: 'create-pr',
    name: 'Draft pull requests',
    scope: 'git:pr:draft',
    description: 'Open draft PRs with summaries and linked verification logs.',
    enabled: true,
  },
  {
    id: 'deploy-preview',
    name: 'Preview environments',
    scope: 'deploy:preview',
    description: 'Provision temporary preview URLs for reviewer inspection.',
    enabled: false,
  },
  {
    id: 'slack-notify',
    name: 'Channel notifications',
    scope: 'notify:write',
    description: 'Post completion digests and approval prompts to designated channels.',
    enabled: true,
  },
  {
    id: 'audit-export',
    name: 'Audit log streaming',
    scope: 'audit:export',
    description: 'Stream signed JSONL traces to your external SIEM endpoint.',
    enabled: false,
  },
];

export default function DialogDemo() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [permissions, setPermissions] = useState<PermissionItem[]>(INITIAL_PERMISSIONS);
  const [lastOutcome, setLastOutcome] = useState<string | null>(null);

  const togglePerm = (id: string) => {
    setPermissions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const enabledCount = permissions.filter((p) => p.enabled).length;

  return (
    <div className="w-full max-w-[600px] mx-auto space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Standard Dialog trigger card */}
        <div className="flex flex-col justify-between rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
          <div className="space-y-1.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text)]">
              <Sliders className="h-4 w-4" />
            </div>
            <p className="pt-1 text-[13.5px] font-semibold text-[var(--text)]">
              Standard Dialog
            </p>
            <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
              Scrollable permissions list under a fixed header &amp; footer. Esc or backdrop closes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="aui-btn-primary mt-4 inline-flex w-full items-center justify-center rounded-lg px-3.5 py-2 text-[12.5px] font-medium cursor-pointer"
          >
            Configure scopes
          </button>
        </div>

        {/* Destructive AlertDialog trigger card */}
        <div className="flex flex-col justify-between rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
          <div className="space-y-1.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Shield className="h-4 w-4" />
            </div>
            <p className="pt-1 text-[13.5px] font-semibold text-[var(--text)]">
              Alert Dialog
            </p>
            <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
              Destructive confirmation requiring explicit Cancel or red confirm action.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAlertOpen(true)}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-[12.5px] font-medium text-rose-600 dark:text-rose-400 transition-colors hover:bg-rose-500/15 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Revoke API key
          </button>
        </div>
      </div>

      {lastOutcome && (
        <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3.5 py-2 text-[12px] text-[var(--text-muted)] animate-aui-fade-up">
          <span className="inline-flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{lastOutcome}</span>
          </span>
          <button
            type="button"
            onClick={() => setLastOutcome(null)}
            className="text-[11px] text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Standard scrollable Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Agent runtime scopes"
        description="Control which workspace capabilities autonomous runs can invoke without extra approval."
        footer={
          <>
            <span className="mr-auto text-[12px] text-[var(--text-muted)] tabular-nums">
              {enabledCount} of {permissions.length} enabled
            </span>
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setLastOutcome(`Saved ${enabledCount} active runtime scopes`);
                setDialogOpen(false);
              }}
              className="aui-btn-primary inline-flex items-center justify-center rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer"
            >
              Save policy
            </button>
          </>
        }
      >
        <div className="space-y-2.5">
          {permissions.map((perm) => (
            <label
              key={perm.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--preview)] p-3 transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-medium text-[var(--text)]">
                    {perm.name}
                  </span>
                  <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                    {perm.scope}
                  </span>
                </div>
                <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
                  {perm.description}
                </p>
              </div>
              <input
                type="checkbox"
                checked={perm.enabled}
                onChange={() => togglePerm(perm.id)}
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)] cursor-pointer"
              />
            </label>
          ))}
        </div>
      </Dialog>

      {/* Destructive AlertDialog */}
      <AlertDialog
        open={alertOpen}
        onOpenChange={setAlertOpen}
        title="Revoke production API key?"
        description="This immediately invalidates token prod_live_9f8a. Running webhooks and scheduled agents using this key will stop authenticating."
        confirmLabel="Revoke key"
        cancelLabel="Keep key"
        onConfirm={() => setLastOutcome('Revoked prod_live_9f8a (simulated)')}
        details={
          <div className="rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3.5 py-2.5 font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
            <div className="flex items-center justify-between">
              <span>Key ID</span>
              <span className="text-[var(--text)]">prod_live_9f8a…31c</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Active integrations</span>
              <span className="text-rose-600 dark:text-rose-400">3 agents affected</span>
            </div>
          </div>
        }
      />
    </div>
  );
}
