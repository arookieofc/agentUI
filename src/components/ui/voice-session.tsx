import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Volume2,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export type SpeakerRole = 'user' | 'agent';

export interface VoiceTurn {
  id: string;
  role: SpeakerRole;
  text: string;
  pauseMs?: number;
  latency?: { sttMs: number; llmMs: number; ttsMs: number };
}

export interface VoiceSessionProps {
  agentName?: string;
  targetBudgetMs?: number;
  className?: string;
}

const SCRIPT_TURNS: VoiceTurn[] = [
  {
    id: 'v-1',
    role: 'user',
    text: 'Can you move tomorrow’s infrastructure review to Thursday afternoon?',
  },
  {
    id: 'v-2',
    role: 'agent',
    pauseMs: 310,
    latency: { sttMs: 118, llmMs: 264, ttsMs: 142 },
    text: 'Checking everyone’s calendar — Thursday at 2:30 PM is open for all four engineers. Shall I send the updated invite?',
  },
  {
    id: 'v-3',
    role: 'user',
    text: 'Yes, send it and attach the latency benchmark doc.',
  },
  {
    id: 'v-4',
    role: 'agent',
    pauseMs: 285,
    latency: { sttMs: 105, llmMs: 240, ttsMs: 135 },
    text: 'Done. Invite updated for Thursday 2:30 PM with the Q2 benchmark brief attached.',
  },
];

const BAR_COUNT = 28;

export const VoiceSession: React.FC<VoiceSessionProps> = ({
  agentName = 'Aria Voice Agent',
  targetBudgetMs = 750,
  className,
}) => {
  const [connected, setConnected] = useState(true);
  const [muted, setMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(42);
  const [turnIndex, setTurnIndex] = useState(1);
  const [wordCount, setWordCount] = useState(12);
  const [waveFrame, setWaveFrame] = useState({ phase: 0, userAmp: 0.1, agentAmp: 1 });

  const waveRef = useRef({ phase: 0, userAmp: 0.1, agentAmp: 1 });
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const currentTurn = SCRIPT_TURNS[turnIndex % SCRIPT_TURNS.length];
  const currentWords = currentTurn.text.split(' ');
  const activeSpeaker: SpeakerRole | 'pause' = !connected
    ? 'pause'
    : currentTurn.role === 'user' && muted
      ? 'pause'
      : currentTurn.role;

  // Call duration timer
  useEffect(() => {
    if (!connected) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [connected]);

  // Smooth 60/120fps sinusoidal/perlin-like audio waveform animation
  useAnimationFrame((dtMs) => {
    const dtSec = dtMs / 1000;
    const smooth = 1 - Math.exp(-dtMs * 0.012);
    const targetUser = activeSpeaker === 'user' ? 1 : 0;
    const targetAgent = activeSpeaker === 'agent' ? 1 : 0;

    waveRef.current.phase += dtSec;
    waveRef.current.userAmp += (targetUser - waveRef.current.userAmp) * smooth;
    waveRef.current.agentAmp += (targetAgent - waveRef.current.agentAmp) * smooth;

    setWaveFrame({
      phase: waveRef.current.phase,
      userAmp: waveRef.current.userAmp,
      agentAmp: waveRef.current.agentAmp,
    });
  }, connected);

  // Live word-by-word streaming transcript
  useEffect(() => {
    if (!connected) return;
    const id = window.setInterval(() => {
      setWordCount((w) => {
        if (w < currentWords.length) return w + 1;
        // Advance to next turn seamlessly
        setTurnIndex((ti) => (ti + 1) % SCRIPT_TURNS.length);
        return 1;
      });
    }, 240);
    return () => window.clearInterval(id);
  }, [connected, currentWords.length]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turnIndex, wordCount]);

  // Latency numbers from latest agent turn
  const activeLatency =
    currentTurn.latency ??
    SCRIPT_TURNS[1].latency ?? { sttMs: 118, llmMs: 264, ttsMs: 142 };
  const pauseMs = currentTurn.pauseMs ?? 310;
  const totalLatencyMs = activeLatency.sttMs + activeLatency.llmMs + activeLatency.ttsMs;
  const withinBudget = totalLatencyMs <= targetBudgetMs;
  const scaleMax = Math.max(targetBudgetMs * 1.15, totalLatencyMs * 1.05);

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  const renderWaveBars = (role: SpeakerRole, color: string) => {
    const speaking = activeSpeaker === role;
    const amp = connected ? (role === 'user' ? waveFrame.userAmp : waveFrame.agentAmp) : 0;
    const t = waveFrame.phase;
    const seed = role === 'agent' ? 1.85 : 0.35;

    return Array.from({ length: BAR_COUNT }).map((_, i) => {
      const norm = (i - (BAR_COUNT - 1) / 2) / (BAR_COUNT / 2);
      const centerWeight = Math.exp(-norm * norm * 1.45);
      // Multi-harmonic sinusoidal/perlin-like organic speech envelope
      const n1 = Math.sin(t * 5.4 + i * 0.48 + seed);
      const n2 = Math.sin(t * 3.2 - i * 0.76 + seed * 1.7);
      const n3 = Math.cos(t * 8.1 + i * 0.27 - seed * 0.9);
      const combined = Math.abs(n1 * 0.5 + n2 * 0.32 + n3 * 0.18);
      const raw = 0.08 + amp * (0.18 + 0.82 * combined);
      const height = Math.max(4, 3.5 + raw * 31 * (0.38 + 0.62 * centerWeight));
      const x = 6 + i * 9;
      const y = 22 - height / 2;
      return (
        <rect
          key={i}
          x={x}
          y={y}
          width={4.5}
          height={height}
          rx={2.25}
          fill={color}
          fillOpacity={0.28 + amp * 0.64 + (speaking ? 0.02 : 0)}
        />
      );
    });
  };

  const visibleTurns = SCRIPT_TURNS.slice(0, (turnIndex % SCRIPT_TURNS.length) + 1);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark
              variant="spark"
              size={16}
              color={connected ? '#1d93d2' : '#8f8f8f'}
              active={connected && activeSpeaker === 'agent'}
            />
            <span
              className={cn(
                'absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--panel)]',
                connected ? 'bg-emerald-500' : 'bg-zinc-400'
              )}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight truncate">
                {agentName}
              </h3>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                  connected
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                )}
              >
                {connected
                  ? activeSpeaker === 'agent'
                    ? 'Speaking'
                    : muted
                      ? 'Mic muted'
                      : 'Listening'
                  : 'Ended'}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
              WebRTC · 24kHz PCM · {mm}:{ss}
            </p>
          </div>
        </div>

        {/* Call Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!connected}
            onClick={() => setMuted((m) => !m)}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-45',
              muted
                ? 'border-amber-500/40 bg-amber-500/12 text-amber-600 dark:text-amber-400'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:bg-[var(--hover-bg)]'
            )}
          >
            {muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {muted ? 'Unmute' : 'Mute'}
          </button>

          {connected ? (
            <button
              type="button"
              onClick={() => setConnected(false)}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors cursor-pointer"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              End Call
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConnected(true);
                setTurnIndex(0);
                setWordCount(1);
                setElapsedSec(0);
              }}
              className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Reconnect
            </button>
          )}
        </div>
      </div>

      {/* Dual Waveforms + Turn-Taking Pause Pill */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3">
        {/* User Track */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-medium text-[var(--text)] flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#1d93d2]" />
              User {muted && <span className="text-amber-500">(muted)</span>}
            </span>
            <span className="font-mono text-[9.5px] text-[var(--text-subtle)]">
              {activeSpeaker === 'user' ? 'LIVE' : 'IDLE'}
            </span>
          </div>
          <svg
            viewBox="0 0 260 44"
            className="w-full h-10 rounded-lg bg-[var(--preview)] border border-[var(--border-soft)]"
            aria-label="User audio waveform"
          >
            {renderWaveBars('user', '#1d93d2')}
          </svg>
        </div>

        {/* Measured Turn-Taking Pause Bridge */}
        <div className="flex sm:flex-col items-center justify-center gap-1 px-1.5">
          <span className="text-[9px] uppercase tracking-wider text-[var(--text-subtle)]">
            Turn gap
          </span>
          <span className="rounded-full border border-[var(--border)] bg-[var(--preview)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text)] tabular-nums">
            {pauseMs}ms
          </span>
        </div>

        {/* Agent Track */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-medium text-[var(--text)] flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#7c3aed]" />
              Agent
            </span>
            <span className="font-mono text-[9.5px] text-[var(--text-subtle)] flex items-center gap-1">
              <Volume2 className="h-3 w-3" />
              {activeSpeaker === 'agent' ? 'LIVE' : 'IDLE'}
            </span>
          </div>
          <svg
            viewBox="0 0 260 44"
            className="w-full h-10 rounded-lg bg-[var(--preview)] border border-[var(--border-soft)]"
            aria-label="Agent audio waveform"
          >
            {renderWaveBars('agent', '#7c3aed')}
          </svg>
        </div>
      </div>

      {/* Live Scrolling Transcript */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3 max-h-[126px] overflow-y-auto aui-scroll flex flex-col gap-2">
        {visibleTurns.map((t, idx) => {
          const isCurrent = idx === visibleTurns.length - 1;
          const words = t.text.split(' ');
          const shownText = isCurrent ? words.slice(0, wordCount).join(' ') : t.text;
          return (
            <div key={t.id} className="flex items-start gap-2 text-[12px] leading-relaxed">
              <span
                className={cn(
                  'mt-0.5 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase shrink-0',
                  t.role === 'user'
                    ? 'bg-[var(--accent-soft)] text-[#1d93d2]'
                    : 'bg-violet-500/12 text-violet-600 dark:text-violet-400'
                )}
              >
                {t.role}
              </span>
              <p className="m-0 text-[var(--text)]">
                {shownText}
                {isCurrent && connected && (
                  <span className="ml-0.5 inline-block h-3 w-1.5 align-middle rounded-xs bg-[#1d93d2] animate-pulse" />
                )}
              </p>
            </div>
          );
        })}
        <div ref={transcriptEndRef} />
      </div>

      {/* Segmented Voice-to-Voice Latency Budget Bar */}
      <div className="mt-3 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px]">
          <span className="font-semibold text-[var(--text)]">
            Voice-to-Voice Latency Budget
          </span>
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span
              className={cn(
                'font-semibold',
                withinBudget
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {totalLatencyMs}ms
            </span>
            <span className="text-[var(--text-subtle)]">/ {targetBudgetMs}ms target</span>
          </div>
        </div>

        {/* Stacked bar + target budget marker */}
        <div className="relative h-3.5 w-full rounded-full bg-[var(--muted-bg)] overflow-visible">
          <div className="flex h-full w-full overflow-hidden rounded-full">
            <div
              className="h-full bg-[#1d93d2] transition-all duration-300"
              style={{ width: `${(activeLatency.sttMs / scaleMax) * 100}%` }}
              title={`STT: ${activeLatency.sttMs}ms`}
            />
            <div
              className="h-full bg-[#7c3aed] transition-all duration-300"
              style={{ width: `${(activeLatency.llmMs / scaleMax) * 100}%` }}
              title={`LLM: ${activeLatency.llmMs}ms`}
            />
            <div
              className="h-full bg-[#10b981] transition-all duration-300"
              style={{ width: `${(activeLatency.ttsMs / scaleMax) * 100}%` }}
              title={`TTS: ${activeLatency.ttsMs}ms`}
            />
          </div>

          {/* Target vertical budget marker */}
          <div
            className="pointer-events-none absolute -top-1 -bottom-1 w-[2px] bg-[var(--text)] rounded-full"
            style={{ left: `${(targetBudgetMs / scaleMax) * 100}%` }}
            title={`Target budget: ${targetBudgetMs}ms`}
          />
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono tabular-nums text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#1d93d2]" />
              STT <strong className="text-[var(--text)]">{activeLatency.sttMs}ms</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#7c3aed]" />
              LLM <strong className="text-[var(--text)]">{activeLatency.llmMs}ms</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#10b981]" />
              TTS <strong className="text-[var(--text)]">{activeLatency.ttsMs}ms</strong>
            </span>
          </div>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-sans font-medium">
            {targetBudgetMs - totalLatencyMs}ms headroom
          </span>
        </div>
      </div>
    </div>
  );
};

export default function VoiceSessionDemo() {
  return <VoiceSession />;
}
