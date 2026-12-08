import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Copy,
  Check,
  Globe,
  Clock,
  KeyRound,
  AlertCircle,
  RotateCcw,
  Save,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../../lib/brand-logos';

export interface IntegrationConfig {
  enabled: boolean;
  apiKey: string;
  siteUrl: string;
  timezone: string;
}

export interface IntegrationSettingsProps {
  serviceName: string;
  serviceDescription: string;
  brandName?: string;
  value: IntegrationConfig;
  onSave: (next: IntegrationConfig) => void;
  className?: string;
}

const TIMEZONES = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time, +00:00)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (Los Angeles, −08:00)' },
  { value: 'America/New_York', label: 'Eastern Time (New York, −05:00)' },
  { value: 'Europe/London', label: 'London (GMT/BST, +00:00)' },
  { value: 'Europe/Berlin', label: 'Central European (Berlin, +01:00)' },
  { value: 'Asia/Tokyo', label: 'Japan Standard (Tokyo, +09:00)' },
];

function validateHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Webhook or workspace URL is required.';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return 'URL must use HTTPS for signed payload delivery.';
    }
    if (!parsed.hostname.includes('.')) {
      return 'Enter a valid fully qualified domain name.';
    }
    return null;
  } catch {
    return 'Enter a valid URL (e.g., https://api.linear.app/graphql).';
  }
}

function maskKey(key: string): string {
  if (key.length <= 10) return '••••••••••';
  const prefix = key.slice(0, 8);
  const suffix = key.slice(-4);
  return `${prefix}${'•'.repeat(Math.min(14, Math.max(6, key.length - 12)))}${suffix}`;
}

export const IntegrationSettings: React.FC<IntegrationSettingsProps> = ({
  serviceName,
  serviceDescription,
  brandName,
  value,
  onSave,
  className,
}) => {
  const [draft, setDraft] = useState<IntegrationConfig>(value);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const copyTimer = useRef<number | null>(null);
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    };
  }, []);

  const urlError = useMemo(() => validateHttpsUrl(draft.siteUrl), [draft.siteUrl]);
  const keyError = draft.apiKey.trim().length < 12 ? 'API key must be at least 12 characters.' : null;

  const isDirty =
    draft.enabled !== value.enabled ||
    draft.apiKey !== value.apiKey ||
    draft.siteUrl !== value.siteUrl ||
    draft.timezone !== value.timezone;

  const canSave = isDirty && !urlError && !keyError;

  const handleCopyKey = () => {
    navigator.clipboard?.writeText(draft.apiKey).catch(() => {});
    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const handleSave = () => {
    if (!canSave) return;
    onSave(draft);
    setJustSaved(true);
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setJustSaved(false), 2000);
  };

  const handleReset = () => {
    setDraft(value);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Service Header + Master Switch */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-xs transition-opacity',
              !draft.enabled && 'opacity-55 grayscale'
            )}
          >
            <BrandLogo name={brandName ?? serviceName} size={22} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[13.5px] font-semibold text-[var(--text)] truncate">
                {serviceName}
              </h3>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium',
                  draft.enabled
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    draft.enabled ? 'bg-emerald-500' : 'bg-[var(--text-subtle)]'
                  )}
                />
                {draft.enabled ? 'Connected' : 'Paused'}
              </span>
            </div>
            <p className="text-[11.5px] text-[var(--text-muted)] truncate">
              {serviceDescription}
            </p>
          </div>
        </div>

        {/* Master Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={draft.enabled}
          aria-label={`Toggle ${serviceName} integration`}
          onClick={() => setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
          className={cn(
            'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]',
            draft.enabled ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
          )}
        >
          <span
            className={cn(
              'h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-150',
              draft.enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
            )}
          />
        </button>
      </div>

      {/* Form fields */}
      <div
        className={cn(
          'space-y-4 p-4 transition-opacity',
          !draft.enabled && 'opacity-60'
        )}
      >
        {/* Masked API Key with reveal & copy */}
        <div className="space-y-1.5">
          <label
            htmlFor="int-api-key"
            className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--text)]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
            API key
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <input
                id="int-api-key"
                type="text"
                value={revealed ? draft.apiKey : maskKey(draft.apiKey)}
                readOnly={!revealed}
                onChange={(e) => setDraft((prev) => ({ ...prev, apiKey: e.target.value }))}
                aria-invalid={Boolean(keyError)}
                className={cn(
                  'w-full rounded-xl border bg-[var(--preview)] pl-3 pr-9 py-2 font-mono text-[12px] text-[var(--text)] outline-none transition',
                  keyError
                    ? 'border-rose-500/80'
                    : 'border-[var(--border)] focus:border-[var(--accent)]'
                )}
              />
              <button
                type="button"
                onClick={() => setRevealed((r) => !r)}
                aria-label={revealed ? 'Hide API key' : 'Reveal API key'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              >
                {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopyKey}
              className="inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-2.5 text-[11.5px] font-medium text-[var(--text)] transition hover:bg-[var(--hover-bg)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          {keyError ? (
            <p className="flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3 w-3 shrink-0" />
              {keyError}
            </p>
          ) : (
            <p className="text-[11px] text-[var(--text-subtle)]">
              Click the eye icon to reveal or edit the workspace secret token.
            </p>
          )}
        </div>

        {/* Validated Site URL */}
        <div className="space-y-1.5">
          <label
            htmlFor="int-site-url"
            className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--text)]"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
            Webhook endpoint URL
          </label>
          <input
            id="int-site-url"
            type="url"
            value={draft.siteUrl}
            onChange={(e) => setDraft((prev) => ({ ...prev, siteUrl: e.target.value }))}
            aria-invalid={Boolean(urlError)}
            placeholder="https://hooks.workspace.dev/linear"
            className={cn(
              'w-full rounded-xl border bg-[var(--preview)] px-3 py-2 font-mono text-[12px] text-[var(--text)] outline-none transition',
              urlError
                ? 'border-rose-500/80 focus:ring-2 focus:ring-rose-500/20'
                : 'border-[var(--border)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]'
            )}
          />
          {urlError && (
            <p role="alert" className="flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3 w-3 shrink-0" />
              {urlError}
            </p>
          )}
        </div>

        {/* Timezone select */}
        <div className="space-y-1.5">
          <label
            htmlFor="int-timezone"
            className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--text)]"
          >
            <Clock className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
            Sync &amp; digest timezone
          </label>
          <select
            id="int-timezone"
            value={draft.timezone}
            onChange={(e) => setDraft((prev) => ({ ...prev, timezone: e.target.value }))}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[12.5px] text-[var(--text)] outline-none transition focus:border-[var(--accent)] cursor-pointer"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value} className="bg-[var(--card)] text-[var(--text)]">
                {tz.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dirty-state Save / Reset bar */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 transition-colors',
          isDirty
            ? 'border-amber-500/30 bg-amber-500/[0.06]'
            : 'border-[var(--border)] bg-[var(--panel)]'
        )}
      >
        <div className="flex items-center gap-2 text-[11.5px]">
          {isDirty ? (
            <>
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="font-medium text-amber-700 dark:text-amber-400">
                Unsaved changes
              </span>
            </>
          ) : justSaved ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                Settings saved
              </span>
            </>
          ) : (
            <span className="text-[var(--text-subtle)]">All changes synced</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!isDirty}
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11.5px] font-medium disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save className="h-3 w-3" />
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
};

const DEMO_INTEGRATIONS: Record<
  'linear' | 'slack' | 'github' | 'stripe',
  {
    label: string;
    serviceName: string;
    serviceDescription: string;
    initial: IntegrationConfig;
  }
> = {
  linear: {
    label: 'Linear',
    serviceName: 'Linear Webhook Sync',
    serviceDescription: 'Bi-directional issue triage and automated PR status updates.',
    initial: {
      enabled: true,
      apiKey: 'lin_api_8f92d4a1e7c3b0429a4f',
      siteUrl: 'https://hooks.affectui.dev/v1/linear',
      timezone: 'America/Los_Angeles',
    },
  },
  slack: {
    label: 'Slack',
    serviceName: 'Slack Approvals & Alerts',
    serviceDescription: 'Stream human-in-the-loop approval gates directly to #eng-ops.',
    initial: {
      enabled: true,
      apiKey: 'xoxb-7192840192-8841290412-k9xP2q',
      siteUrl: 'https://hooks.affectui.dev/v1/slack',
      timezone: 'America/New_York',
    },
  },
  github: {
    label: 'GitHub',
    serviceName: 'GitHub App Automation',
    serviceDescription: 'Automated PR reviews, CI checks, and release branch merges.',
    initial: {
      enabled: true,
      apiKey: 'ghp_9a4f7c2e8b1d6f0a3c5e8a2f',
      siteUrl: 'https://hooks.affectui.dev/v1/github',
      timezone: 'UTC',
    },
  },
  stripe: {
    label: 'Stripe',
    serviceName: 'Stripe Billing Ledger',
    serviceDescription: 'Monitor invoice settlement retries and dispute webhooks.',
    initial: {
      enabled: true,
      apiKey: 'rk_live_51N9xK2L8qW4vZ7mR3pT',
      siteUrl: 'https://hooks.affectui.dev/v1/stripe',
      timezone: 'Europe/London',
    },
  },
};

export default function IntegrationSettingsDemo() {
  const [activeKey, setActiveKey] = useState<'linear' | 'slack' | 'github' | 'stripe'>('linear');
  const [configs, setConfigs] = useState<Record<'linear' | 'slack' | 'github' | 'stripe', IntegrationConfig>>({
    linear: DEMO_INTEGRATIONS.linear.initial,
    slack: DEMO_INTEGRATIONS.slack.initial,
    github: DEMO_INTEGRATIONS.github.initial,
    stripe: DEMO_INTEGRATIONS.stripe.initial,
  });

  const active = DEMO_INTEGRATIONS[activeKey];

  return (
    <div className="w-full max-w-[520px] mx-auto space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {(['linear', 'slack', 'github', 'stripe'] as const).map((key) => {
          const selected = key === activeKey;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveKey(key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
                selected
                  ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--text)]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              <BrandLogo name={key} size={13} />
              <span>{DEMO_INTEGRATIONS[key].label}</span>
            </button>
          );
        })}
      </div>

      <IntegrationSettings
        serviceName={active.serviceName}
        serviceDescription={active.serviceDescription}
        brandName={activeKey}
        value={configs[activeKey]}
        onSave={(next) =>
          setConfigs((prev) => ({
            ...prev,
            [activeKey]: next,
          }))
        }
      />
    </div>
  );
}
