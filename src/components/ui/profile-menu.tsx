import React, { useState } from 'react';
import {
  Settings,
  KeyRound,
  CreditCard,
  ArrowLeftRight,
  LogOut,
  Check,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  Circle,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ProfileUser {
  name: string;
  email: string;
  initials: string;
  plan: 'Pro' | 'Team' | 'Free';
  workspace: string;
}

export interface ProfileSetupStep {
  id: string;
  label: string;
  completed: boolean;
}

export interface ProfileMenuProps {
  user: ProfileUser;
  workspaces: string[];
  setupSteps: ProfileSetupStep[];
  onAction?: (actionId: string) => void;
  onSwitchWorkspace?: (workspace: string) => void;
  onToggleStep?: (stepId: string) => void;
  className?: string;
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  user,
  workspaces,
  setupSteps,
  onAction,
  onSwitchWorkspace,
  onToggleStep,
  className,
}) => {
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);

  const completedCount = setupSteps.filter((s) => s.completed).length;
  const totalCount = setupSteps.length;
  const percent = totalCount === 0 ? 100 : Math.round((completedCount / totalCount) * 100);
  const nextStep = setupSteps.find((s) => !s.completed) ?? null;

  return (
    <div
      className={cn(
        'w-full max-w-[300px] rounded-[var(--radius-panel)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)] overflow-hidden',
        className
      )}
    >
      {/* Signed-in identity header */}
      <div className="p-3.5 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#1d93d2] to-[#5e3ee0] text-white flex items-center justify-center text-[13px] font-semibold tracking-tight shadow-sm">
              {user.initials}
            </div>
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-[var(--card)]"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-[13.5px] font-semibold text-[var(--text)] truncate">
                {user.name}
              </p>
              <span
                className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide shrink-0"
                style={{
                  background: 'var(--pro-bg)',
                  color: 'var(--pro-from)',
                }}
              >
                {user.plan}
              </span>
            </div>
            <p className="text-[12px] text-[var(--text-muted)] truncate">{user.email}</p>
          </div>
        </div>

        {/* Profile setup progress bar + interactive next-step toggle */}
        <div className="mt-3 rounded-xl bg-[var(--preview)] border border-[var(--border)] p-2.5">
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <button
              type="button"
              onClick={() => setChecklistOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors cursor-pointer"
            >
              {percent === 100 ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              )}
              <span>{percent === 100 ? 'Profile complete' : 'Profile setup'}</span>
            </button>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              {completedCount}/{totalCount} · {percent}%
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--muted-bg)] overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                percent === 100 ? 'bg-emerald-500' : 'bg-[var(--accent)]'
              )}
              style={{
                width: `${percent}%`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>

          {!checklistOpen && nextStep && (
            <button
              type="button"
              onClick={() => onToggleStep?.(nextStep.id)}
              className="mt-2 w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
            >
              <span className="truncate">Next: {nextStep.label}</span>
              <span className="text-[11px] font-medium text-[var(--accent)] shrink-0">
                Complete
              </span>
            </button>
          )}

          {checklistOpen && (
            <div className="mt-2 pt-2 border-t border-[var(--border)] space-y-1 animate-aui-fade-up">
              {setupSteps.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onToggleStep?.(step.id)}
                  className="w-full flex items-center gap-2 rounded-md px-1.5 py-1 text-left text-[11.5px] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                >
                  {step.completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
                  )}
                  <span
                    className={cn(
                      'truncate',
                      step.completed
                        ? 'line-through text-[var(--text-subtle)]'
                        : 'text-[var(--text)]'
                    )}
                  >
                    {step.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Menu actions */}
      <div className="p-1.5 space-y-0.5">
        <button
          type="button"
          onClick={() => onAction?.('settings')}
          className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-[var(--text-muted)]" />
            <span>Settings</span>
          </span>
          <kbd className="font-mono text-[10.5px] text-[var(--text-subtle)]">⌘,</kbd>
        </button>

        <button
          type="button"
          onClick={() => onAction?.('api-keys')}
          className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-[var(--text-muted)]" />
            <span>API Keys</span>
          </span>
          <span className="font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
            3 active
          </span>
        </button>

        <button
          type="button"
          onClick={() => onAction?.('billing')}
          className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <CreditCard className="w-4 h-4 text-[var(--text-muted)]" />
            <span>Billing</span>
          </span>
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">$49/mo</span>
        </button>

        {/* Switch workspace expandable row */}
        <div>
          <button
            type="button"
            aria-expanded={workspaceOpen}
            onClick={() => setWorkspaceOpen((v) => !v)}
            className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <ArrowLeftRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
              <span className="truncate">Switch workspace</span>
            </span>
            <span className="flex items-center gap-1 shrink-0">
              <span className="text-[11px] text-[var(--text-muted)] max-w-[82px] truncate">
                {user.workspace}
              </span>
              <ChevronRight
                className={cn(
                  'w-3.5 h-3.5 text-[var(--text-subtle)] transition-transform duration-150',
                  workspaceOpen && 'rotate-90'
                )}
              />
            </span>
          </button>

          {workspaceOpen && (
            <div className="mt-1 ml-6 mr-1 mb-1 rounded-lg bg-[var(--preview)] border border-[var(--border)] p-1 space-y-0.5 animate-aui-fade-up">
              {workspaces.map((ws) => {
                const active = ws === user.workspace;
                return (
                  <button
                    key={ws}
                    type="button"
                    onClick={() => {
                      onSwitchWorkspace?.(ws);
                      setWorkspaceOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between rounded-md px-2 py-1.5 text-[12px] transition-colors cursor-pointer',
                      active
                        ? 'bg-[var(--card)] text-[var(--text)] font-medium shadow-[var(--shadow-card)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)]'
                    )}
                  >
                    <span className="truncate">{ws}</span>
                    {active && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="my-1 h-px bg-[var(--border)]" />

        <button
          type="button"
          onClick={() => onAction?.('sign-out')}
          className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
};

const INITIAL_STEPS: ProfileSetupStep[] = [
  { id: 'sso', label: 'Verify domain email', completed: true },
  { id: 'key', label: 'Generate first API key', completed: true },
  { id: 'hook', label: 'Connect webhook endpoint', completed: true },
  { id: 'mfa', label: 'Enable hardware 2FA', completed: false },
];

export default function ProfileMenuDemo() {
  const [workspace, setWorkspace] = useState('Acme Core');
  const [steps, setSteps] = useState<ProfileSetupStep[]>(INITIAL_STEPS);
  const [feedback, setFeedback] = useState('Click "Complete" or "Profile setup" to toggle checklist');

  const handleToggleStep = (stepId: string) => {
    setSteps((prev) =>
      prev.map((step) => {
        if (step.id !== stepId) return step;
        const nextCompleted = !step.completed;
        setFeedback(
          nextCompleted ? `Completed "${step.label}"` : `Reopened "${step.label}"`
        );
        return { ...step, completed: nextCompleted };
      })
    );
  };

  return (
    <div className="w-full max-w-[440px] mx-auto flex flex-col items-center gap-3">
      <ProfileMenu
        user={{
          name: 'Maya Lin',
          email: 'maya.lin@acme.dev',
          initials: 'ML',
          plan: 'Pro',
          workspace,
        }}
        workspaces={['Acme Core', 'Research Sandbox', 'Staging Cluster']}
        setupSteps={steps}
        onSwitchWorkspace={(ws) => {
          setWorkspace(ws);
          setFeedback(`Switched active workspace to ${ws}`);
        }}
        onToggleStep={handleToggleStep}
        onAction={(actionId) => {
          const labels: Record<string, string> = {
            settings: 'Opened account settings',
            'api-keys': 'Opened API key manager',
            billing: 'Opened billing & invoices',
            'sign-out': 'Signed out of current session',
          };
          setFeedback(labels[actionId] ?? `Triggered ${actionId}`);
        }}
      />

      <p className="text-[11.5px] text-[var(--text-muted)] text-center">{feedback}</p>
    </div>
  );
}
