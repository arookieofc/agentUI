import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  X,
  Plus,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type UploadFileType = 'PDF' | 'CSV' | 'JSON' | 'PNG';
export type UploadStatus = 'uploading' | 'complete' | 'error';

export interface UploadItem {
  id: string;
  name: string;
  sizeBytes: number;
  type: UploadFileType;
  progress: number; // 0..100
  status: UploadStatus;
  etaSeconds: number;
  errorMessage?: string;
}

export interface DropzoneProps {
  files: UploadItem[];
  onAddFiles: (incoming: { name: string; sizeBytes: number; type: UploadFileType; shouldFail?: boolean }[]) => void;
  onRetryFile: (id: string) => void;
  onRemoveFile: (id: string) => void;
  acceptLabel?: string;
  maxSizeLabel?: string;
  className?: string;
}

const TYPE_BADGE_STYLES: Record<UploadFileType, string> = {
  PDF: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/20',
  CSV: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  JSON: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/20',
  PNG: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border-violet-500/20',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function inferType(fileName: string): UploadFileType {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.csv')) return 'CSV';
  if (lower.endsWith('.json')) return 'JSON';
  if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.webp')) return 'PNG';
  return 'PDF';
}

function FanningDocumentsIllustration({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 164 102"
      className="h-20 w-36 overflow-visible select-none"
      aria-hidden="true"
    >
      <defs>
        <filter id="aui-doc-shadow-side" x="-25%" y="-20%" width="150%" height="155%">
          <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.11" />
        </filter>
        <filter id="aui-doc-shadow-hero" x="-25%" y="-20%" width="150%" height="155%">
          <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#000000" floodOpacity="0.15" />
        </filter>
        <linearGradient id="aui-doc-upload-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#1d93d2" />
        </linearGradient>
      </defs>

      {/* Soft ground ellipse shadow */}
      <ellipse
        cx="82"
        cy="91"
        rx={active ? '46' : '38'}
        ry="5"
        fill="var(--text)"
        opacity={active ? '0.09' : '0.06'}
        style={{ transition: 'all 300ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      />

      {/* Left fanned document card — CSV (emerald) */}
      <g
        filter="url(#aui-doc-shadow-side)"
        style={{
          transformOrigin: '82px 84px',
          transform: active
            ? 'translate(-24px, -5px) rotate(-17deg)'
            : 'translate(-10px, 2px) rotate(-7deg)',
          transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Document body with folded top-right dog-ear */}
        <path
          d="M54 20C54 16.7 56.7 14 60 14H92L106 28V76C106 79.3 103.3 82 100 82H60C56.7 82 54 79.3 54 76V20Z"
          fill="var(--card)"
          stroke="var(--border)"
          strokeWidth="1.4"
        />
        {/* Folded dog-ear flap */}
        <path
          d="M92 14V23C92 25.8 94.2 28 97 28H106L92 14Z"
          fill="var(--panel)"
          stroke="var(--border)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Vibrant CSV badge */}
        <rect x="61" y="23" width="24" height="12" rx="3.5" fill="#10b981" />
        <text
          x="73"
          y="31.5"
          textAnchor="middle"
          fontSize="6.5"
          fontWeight="800"
          fill="#ffffff"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          letterSpacing="0.4"
        >
          CSV
        </text>
        {/* Mini spreadsheet grid lines */}
        <rect x="61" y="42" width="16" height="4" rx="1.5" fill="#10b981" opacity="0.22" />
        <rect x="80" y="42" width="18" height="4" rx="1.5" fill="var(--muted-bg)" />
        <rect x="61" y="50" width="16" height="3.5" rx="1.5" fill="var(--border)" opacity="0.7" />
        <rect x="80" y="50" width="18" height="3.5" rx="1.5" fill="var(--border)" opacity="0.5" />
        <rect x="61" y="58" width="16" height="3.5" rx="1.5" fill="var(--border)" opacity="0.6" />
        <rect x="80" y="58" width="14" height="3.5" rx="1.5" fill="var(--border)" opacity="0.4" />
        <rect x="61" y="66" width="26" height="3.5" rx="1.5" fill="var(--border)" opacity="0.4" />
      </g>

      {/* Right fanned document card — JSON (amber) */}
      <g
        filter="url(#aui-doc-shadow-side)"
        style={{
          transformOrigin: '82px 84px',
          transform: active
            ? 'translate(24px, -5px) rotate(17deg)'
            : 'translate(10px, 2px) rotate(7deg)',
          transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Document body with folded top-right dog-ear */}
        <path
          d="M58 20C58 16.7 60.7 14 64 14H96L110 28V76C110 79.3 107.3 82 104 82H64C60.7 82 58 79.3 58 76V20Z"
          fill="var(--card)"
          stroke="var(--border)"
          strokeWidth="1.4"
        />
        {/* Folded dog-ear flap */}
        <path
          d="M96 14V23C96 25.8 98.2 28 101 28H110L96 14Z"
          fill="var(--panel)"
          stroke="var(--border)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Vibrant JSON badge */}
        <rect x="65" y="23" width="27" height="12" rx="3.5" fill="#f59e0b" />
        <text
          x="78.5"
          y="31.5"
          textAnchor="middle"
          fontSize="6.2"
          fontWeight="800"
          fill="#ffffff"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          letterSpacing="0.3"
        >
          JSON
        </text>
        {/* Indented JSON structure lines */}
        <rect x="65" y="42" width="12" height="3.5" rx="1.5" fill="#f59e0b" opacity="0.38" />
        <rect x="70" y="50" width="26" height="3.5" rx="1.5" fill="var(--border)" opacity="0.75" />
        <rect x="74" y="58" width="22" height="3.5" rx="1.5" fill="var(--border)" opacity="0.55" />
        <rect x="65" y="66" width="16" height="3.5" rx="1.5" fill="var(--border)" opacity="0.45" />
      </g>

      {/* Center hero document card — PDF (rose) */}
      <g
        filter="url(#aui-doc-shadow-hero)"
        style={{
          transformOrigin: '82px 52px',
          transform: active ? 'translateY(-7px) scale(1.04)' : 'translateY(0px) scale(1)',
          transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Document body with folded top-right dog-ear */}
        <path
          d="M54 16C54 12.1 57.1 9 61 9H94L110 25V77C110 80.9 106.9 84 103 84H61C57.1 84 54 80.9 54 77V16Z"
          fill="var(--card)"
          stroke={active ? '#1d93d2' : 'var(--border)'}
          strokeWidth={active ? '1.8' : '1.45'}
          style={{ transition: 'stroke 240ms ease' }}
        />
        {/* Folded dog-ear flap */}
        <path
          d="M94 9V20C94 22.8 96.2 25 99 25H110L94 9Z"
          fill="var(--panel)"
          stroke={active ? '#1d93d2' : 'var(--border)'}
          strokeWidth="1.25"
          strokeLinejoin="round"
          style={{ transition: 'stroke 240ms ease' }}
        />
        {/* Vibrant PDF badge */}
        <rect x="62" y="19" width="25" height="12.5" rx="3.5" fill="#e11d48" />
        <text
          x="74.5"
          y="27.8"
          textAnchor="middle"
          fontSize="6.6"
          fontWeight="800"
          fill="#ffffff"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          letterSpacing="0.5"
        >
          PDF
        </text>
        {/* Crisp document prose lines */}
        <rect x="62" y="39" width="38" height="3.5" rx="1.75" fill="var(--text-subtle)" opacity="0.55" />
        <rect x="62" y="47" width="32" height="3.2" rx="1.6" fill="var(--text-subtle)" opacity="0.38" />
        <rect x="62" y="55" width="36" height="3.2" rx="1.6" fill="var(--text-subtle)" opacity="0.38" />
        <rect x="62" y="63" width="24" height="3.2" rx="1.6" fill="var(--text-subtle)" opacity="0.28" />

        {/* Floating upload badge */}
        <g
          style={{
            transform: active ? 'translate(2px, -3px) scale(1.06)' : 'translate(0px, 0px) scale(1)',
            transformOrigin: '105px 74px',
            transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <circle cx="105" cy="74" r="11" fill="url(#aui-doc-upload-grad)" stroke="var(--card)" strokeWidth="2.2" />
          <path
            d="M105 78.5V69.8M105 69.8L101.6 73.2M105 69.8L108.4 73.2"
            stroke="#ffffff"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </svg>
  );
}

export const Dropzone: React.FC<DropzoneProps> = ({
  files,
  onAddFiles,
  onRetryFile,
  onRemoveFile,
  acceptLabel = 'PDF, CSV, JSON, PNG',
  maxSizeLabel = 'Up to 25 MB each',
  className,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleNativeFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const mapped = Array.from(fileList).map((f) => ({
      name: f.name,
      sizeBytes: Math.max(1024, f.size),
      type: inferType(f.name),
    }));
    onAddFiles(mapped);
  };

  return (
    <div className={cn('w-full space-y-3', className)}>
      {/* Drop target area */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          if (e.currentTarget === e.target) setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleNativeFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center justify-center rounded-[var(--radius-card)] border-2 border-dashed px-5 py-6 text-center transition cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]',
          isDragging
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border)] bg-[var(--panel)] hover:border-[var(--focus-ring)] hover:bg-[var(--preview)]'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            handleNativeFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <FanningDocumentsIllustration active={isDragging || isHovering} />

        <div className="mt-1 text-[13px] font-semibold text-[var(--text)]">
          {isDragging ? 'Release to attach files' : 'Drop context files here, or browse'}
        </div>
        <div className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
          {acceptLabel} · {maxSizeLabel}
        </div>
      </div>

      {/* Upload Queue */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((item) => {
            const isUploading = item.status === 'uploading';
            const isError = item.status === 'error';
            const isDone = item.status === 'complete';

            return (
              <div
                key={item.id}
                className={cn(
                  'rounded-xl border px-3 py-2.5 transition',
                  isError
                    ? 'border-rose-500/40 bg-rose-500/[0.04]'
                    : 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'inline-flex h-7 w-11 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] font-bold tracking-tight',
                      TYPE_BADGE_STYLES[item.type]
                    )}
                  >
                    {item.type}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] font-medium text-[var(--text)]">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isDone && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                        {isError && (
                          <button
                            type="button"
                            onClick={() => onRetryFile(item.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-rose-500/12 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 transition hover:bg-rose-500/20"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Retry
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => onRemoveFile(item.id)}
                          className="rounded-md p-0.5 text-[var(--text-subtle)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-0.5 flex items-center justify-between text-[11px] tabular-nums">
                      {isError ? (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          {item.errorMessage ?? 'Upload interrupted'}
                        </span>
                      ) : isUploading ? (
                        <span className="text-[var(--text-muted)]">
                          {formatBytes(item.sizeBytes)} · ~{Math.max(1, Math.ceil(item.etaSeconds))}s left
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">
                          {formatBytes(item.sizeBytes)} · Indexed
                        </span>
                      )}

                      {isUploading && (
                        <span className="font-mono font-medium text-[var(--accent)]">
                          {Math.round(item.progress)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {isUploading && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-150"
                      style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const INITIAL_UPLOADS: UploadItem[] = [
  {
    id: 'f-1',
    name: 'q1-usage-ledger.csv',
    sizeBytes: 1_840_000,
    type: 'CSV',
    progress: 100,
    status: 'complete',
    etaSeconds: 0,
  },
  {
    id: 'f-2',
    name: 'eval-traces-batch.json',
    sizeBytes: 4_620_000,
    type: 'JSON',
    progress: 42,
    status: 'uploading',
    etaSeconds: 4,
  },
  {
    id: 'f-3',
    name: 'architecture-diagram.png',
    sizeBytes: 6_180_000,
    type: 'PNG',
    progress: 68,
    status: 'error',
    etaSeconds: 0,
    errorMessage: 'Network timeout at 68% — click Retry',
  },
];

const SIMULATED_SAMPLES: { name: string; sizeBytes: number; type: UploadFileType }[] = [
  { name: 'enterprise-sla-v4.pdf', sizeBytes: 2_950_000, type: 'PDF' },
  { name: 'agent-benchmarks.csv', sizeBytes: 1_120_000, type: 'CSV' },
  { name: 'prompt-schema.json', sizeBytes: 540_000, type: 'JSON' },
  { name: 'wireframe-spec.png', sizeBytes: 3_410_000, type: 'PNG' },
];

export default function DropzoneDemo() {
  const [files, setFiles] = useState<UploadItem[]>(INITIAL_UPLOADS);
  const sampleIdxRef = useRef(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFiles((prev) => {
        let changed = false;
        const next = prev.map((f) => {
          if (f.status !== 'uploading') return f;
          changed = true;
          const nextProg = Math.min(100, f.progress + 9);
          const remainingRatio = (100 - nextProg) / 100;
          if (nextProg >= 100) {
            return { ...f, progress: 100, status: 'complete' as const, etaSeconds: 0 };
          }
          return {
            ...f,
            progress: nextProg,
            etaSeconds: Math.max(1, Math.round(remainingRatio * 6)),
          };
        });
        return changed ? next : prev;
      });
    }, 350);
    return () => window.clearInterval(timer);
  }, []);

  const addFiles = (
    incoming: { name: string; sizeBytes: number; type: UploadFileType; shouldFail?: boolean }[]
  ) => {
    const created: UploadItem[] = incoming.map((item, i) => ({
      id: `up-${Date.now().toString(36)}-${i}`,
      name: item.name,
      sizeBytes: item.sizeBytes,
      type: item.type,
      progress: item.shouldFail ? 55 : 8,
      status: item.shouldFail ? 'error' : 'uploading',
      etaSeconds: item.shouldFail ? 0 : 5,
      errorMessage: item.shouldFail ? 'Checksum mismatch — retry upload' : undefined,
    }));
    setFiles((prev) => [...created, ...prev]);
  };

  const simulateUpload = (shouldFail = false) => {
    const sample = SIMULATED_SAMPLES[sampleIdxRef.current % SIMULATED_SAMPLES.length];
    sampleIdxRef.current += 1;
    addFiles([{ ...sample, shouldFail }]);
  };

  const retryFile = (id: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, status: 'uploading', progress: 12, etaSeconds: 5, errorMessage: undefined }
          : f
      )
    );
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <div className="w-full max-w-[520px] mx-auto space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text)]">Knowledge attachments</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => simulateUpload(false)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] transition hover:bg-[var(--hover-bg)]"
          >
            <Upload className="h-3 w-3 text-[var(--accent)]" />
            Simulate upload
          </button>
          <button
            type="button"
            onClick={() => simulateUpload(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 transition hover:bg-rose-500/10"
          >
            <Plus className="h-3 w-3" />
            Simulate error
          </button>
        </div>
      </div>

      <Dropzone
        files={files}
        onAddFiles={addFiles}
        onRetryFile={retryFile}
        onRemoveFile={removeFile}
      />
    </div>
  );
}
