import React, { useEffect, useRef, useState } from 'react';
import { Check, Paperclip, RotateCcw, Send, Trash2, Undo2, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type EmailTone = 'concise' | 'friendly' | 'formal';

export interface EmailRecipient {
  id: string;
  name: string;
  firstName: string;
  email: string;
  role: string;
}

export interface EmailAttachment {
  id: string;
  name: string;
  size: string;
}

export interface EmailDraftProps {
  recipients?: EmailRecipient[];
  defaultTone?: EmailTone;
  attachment?: EmailAttachment;
  onSend?: (payload: { recipient: EmailRecipient; tone: EmailTone; subject: string; body: string; attachment: EmailAttachment | null }) => void;
  onDiscard?: () => void;
  className?: string;
}

const DEFAULT_RECIPIENTS: EmailRecipient[] = [
  { id: 'maya', name: 'Maya Lin', firstName: 'Maya', email: 'maya@acme.io', role: 'Design Lead' },
  { id: 'david', name: 'David Park', firstName: 'David', email: 'david@northstar.dev', role: 'VP Engineering' },
  { id: 'team', name: 'Launch Team', firstName: 'team', email: 'launch@acme.io', role: '6 members' },
];

const DEFAULT_ATTACHMENT: EmailAttachment = {
  id: 'att-1',
  name: 'Q3_Launch_Brief.pdf',
  size: '420 KB',
};

function composeDraft(recipient: EmailRecipient, tone: EmailTone): { subject: string; body: string } {
  if (tone === 'concise') {
    return {
      subject: 'Q3 rollout timeline — ready for final sign-off',
      body: `Hi ${recipient.firstName},\n\nAttached is the finalized Q3 brief. Telemetry checks passed at 99.4%, and we are green to enable the rollout flag Thursday at 10:00 AM PT.\n\nReply if anything needs adjusting before freeze.\n\n— Alex`,
    };
  }
  if (tone === 'friendly') {
    return {
      subject: 'Quick check-in on the Q3 launch brief!',
      body: `Hey ${recipient.firstName},\n\nHope your week is going great! I pulled together the Q3 launch brief and attached it below. Everything from our dry run looked super smooth, so we're planning to flip the switch Thursday morning.\n\nLet me know if you'd like to tweak anything before we share it more broadly!\n\nBest,\nAlex`,
    };
  }
  return {
    subject: 'Approval Request: Q3 Launch Readiness Brief',
    body: `Dear ${recipient.name},\n\nPlease find attached the Q3 Launch Readiness Brief for your review. All staging benchmarks have met our reliability thresholds, and engineering is prepared to initiate production rollout on Thursday at 10:00 AM PT.\n\nPlease confirm your approval or advise of any required revisions prior to Wednesday EOD.\n\nKind regards,\nAlex Rivera`,
  };
}

const TONES: Array<{ id: EmailTone; label: string }> = [
  { id: 'concise', label: 'Concise' },
  { id: 'friendly', label: 'Friendly' },
  { id: 'formal', label: 'Formal' },
];

export const EmailDraft: React.FC<EmailDraftProps> = ({
  recipients = DEFAULT_RECIPIENTS,
  defaultTone = 'concise',
  attachment = DEFAULT_ATTACHMENT,
  onSend,
  onDiscard,
  className,
}) => {
  const [recipientId, setRecipientId] = useState(recipients[0]?.id ?? 'maya');
  const [tone, setTone] = useState<EmailTone>(defaultTone);
  const currentRecipient = recipients.find((r) => r.id === recipientId) ?? recipients[0];

  const initial = composeDraft(currentRecipient, tone);
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [isEdited, setIsEdited] = useState(false);
  const [activeAttachment, setActiveAttachment] = useState<EmailAttachment | null>(attachment);
  const [status, setStatus] = useState<'draft' | 'sent' | 'discarded'>('draft');
  const [undoSeconds, setUndoSeconds] = useState(8);
  const intervalRef = useRef<number | null>(null);

  const clearCountdown = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearCountdown();
  }, []);

  const applyTemplate = (nextRecipient: EmailRecipient, nextTone: EmailTone) => {
    const next = composeDraft(nextRecipient, nextTone);
    setSubject(next.subject);
    setBody(next.body);
    setIsEdited(false);
  };

  const handleRecipientChange = (nextId: string) => {
    setRecipientId(nextId);
    const nextRec = recipients.find((r) => r.id === nextId);
    if (nextRec) applyTemplate(nextRec, tone);
  };

  const handleToneChange = (nextTone: EmailTone) => {
    setTone(nextTone);
    applyTemplate(currentRecipient, nextTone);
  };

  const startUndoTimer = (nextStatus: 'sent' | 'discarded') => {
    clearCountdown();
    setStatus(nextStatus);
    setUndoSeconds(8);
    intervalRef.current = window.setInterval(() => {
      setUndoSeconds((s) => {
        if (s <= 1) {
          clearCountdown();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const handleSend = () => {
    onSend?.({ recipient: currentRecipient, tone, subject, body, attachment: activeAttachment });
    startUndoTimer('sent');
  };

  const handleDiscard = () => {
    onDiscard?.();
    startUndoTimer('discarded');
  };

  const handleUndo = () => {
    clearCountdown();
    setStatus('draft');
  };

  if (status !== 'draft') {
    const isSent = status === 'sent';
    return (
      <div
        className={cn(
          'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] animate-aui-fade-up',
          className
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                isSent
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
              )}
            >
              {isSent ? <Check className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[var(--text)]">
                {isSent ? `Email sent to ${currentRecipient.name}` : 'Draft discarded'}
              </div>
              <div className="truncate text-xs text-[var(--text-muted)]">
                {subject}
                {undoSeconds > 0 && (
                  <span className="ml-1.5 tabular-nums text-[var(--text-subtle)]">
                    · Undo window {undoSeconds}s
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top agent header & tone selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <AgentPixelMark variant="spark" size={16} />
          <span className="text-xs font-semibold text-[var(--text)]">Email draft</span>
          {isEdited && (
            <button
              type="button"
              onClick={() => applyTemplate(currentRecipient, tone)}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Reset draft
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Email tone"
          className="inline-flex items-center rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5"
        >
          {TONES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleToneChange(t.id)}
              className={cn(
                'rounded-[6px] px-2 py-0.5 text-[11px] font-medium transition-all cursor-pointer',
                tone === t.id
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recipient switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--panel-stroke)] px-4 py-2 text-xs">
        <span className="w-12 shrink-0 text-[var(--text-subtle)]">To</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {recipients.map((rec) => {
            const active = rec.id === recipientId;
            return (
              <button
                key={rec.id}
                type="button"
                onClick={() => handleRecipientChange(rec.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] transition-all cursor-pointer',
                  active
                    ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <span>{rec.name}</span>
                <span className="hidden text-[10px] opacity-70 sm:inline">&lt;{rec.email}&gt;</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline editable Subject */}
      <div className="flex items-center gap-2 border-b border-[var(--panel-stroke)] px-4 py-2 text-xs">
        <span className="w-12 shrink-0 text-[var(--text-subtle)]">Subject</span>
        <input
          type="text"
          aria-label="Email subject"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            setIsEdited(true);
          }}
          className="min-w-0 flex-1 bg-transparent font-medium text-[var(--text)] focus:outline-none"
        />
      </div>

      {/* Inline editable Body */}
      <div className="px-4 py-3">
        <textarea
          aria-label="Email body"
          value={body}
          rows={6}
          onChange={(e) => {
            setBody(e.target.value);
            setIsEdited(true);
          }}
          className="w-full resize-none bg-transparent text-[12.5px] leading-relaxed text-[var(--text)] focus:outline-none aui-scroll"
        />

        {/* Attachment chip */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {activeAttachment ? (
            <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11px] text-[var(--text)]">
              <Paperclip className="h-3 w-3 text-[var(--text-muted)]" />
              <span className="font-medium">{activeAttachment.name}</span>
              <span className="tabular-nums text-[var(--text-subtle)]">{activeAttachment.size}</span>
              <button
                type="button"
                aria-label={`Remove ${activeAttachment.name}`}
                onClick={() => setActiveAttachment(null)}
                className="ml-0.5 rounded p-0.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setActiveAttachment(attachment)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-dashed border-[var(--border)] px-2.5 py-1 text-[11px] text-[var(--text-muted)] transition-colors hover:border-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
            >
              <Paperclip className="h-3 w-3" />
              Re-attach {attachment.name}
            </button>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-2.5">
        <button
          type="button"
          onClick={handleDiscard}
          className="inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Discard
        </button>

        <button
          type="button"
          onClick={handleSend}
          className="aui-btn-primary inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-xs font-medium cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          Send email
        </button>
      </div>
    </div>
  );
};

export default function EmailDraftDemo() {
  return <EmailDraft />;
}
