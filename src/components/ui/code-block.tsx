import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, FileCode, WrapText } from 'lucide-react';
import { cn } from '../../lib/utils';

export type CodeLanguage = 'typescript' | 'json' | 'text';

export interface CodeBlockProps {
  code: string;
  language?: CodeLanguage;
  filename?: string;
  highlightLines?: number[];
  onToggleLineHighlight?: (lineNumber: number) => void;
  showLineNumbers?: boolean;
  className?: string;
}

interface Token {
  type: 'plain' | 'comment' | 'string' | 'keyword' | 'type' | 'number' | 'key' | 'fn' | 'bool';
  value: string;
}

const TS_KEYWORDS = new Set([
  'import', 'export', 'from', 'const', 'let', 'var', 'function', 'async', 'await',
  'return', 'if', 'else', 'for', 'of', 'in', 'try', 'catch', 'throw', 'new',
  'type', 'interface', 'default', 'as', 'readonly', 'typeof', 'extends',
]);

const TS_TYPES = new Set([
  'Promise', 'Record', 'string', 'number', 'boolean', 'void', 'unknown', 'never',
  'AgentStep', 'ToolPolicy', 'RunResult', 'Array', 'Partial',
]);

const BOOLS = new Set(['true', 'false', 'null', 'undefined']);

function tokenizeLine(line: string, lang: CodeLanguage): Token[] {
  if (lang === 'text') return [{ type: 'plain', value: line }];

  const tokens: Token[] = [];
  let i = 0;

  while (i < line.length) {
    // Line comment
    if (lang === 'typescript' && line[i] === '/' && line[i + 1] === '/') {
      tokens.push({ type: 'comment', value: line.slice(i) });
      break;
    }

    // Strings
    if (line[i] === '"' || line[i] === "'" || line[i] === '`') {
      const quote = line[i];
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      const str = line.slice(i, j);
      if (lang === 'json') {
        const rest = line.slice(j).trimStart();
        tokens.push({ type: rest.startsWith(':') ? 'key' : 'string', value: str });
      } else {
        tokens.push({ type: 'string', value: str });
      }
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(line[i]) && (i === 0 || !/[a-zA-Z_$]/.test(line[i - 1]))) {
      let j = i;
      while (j < line.length && /[0-9._]/.test(line[j])) j++;
      tokens.push({ type: 'number', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Identifiers
    if (/[a-zA-Z_$]/.test(line[i])) {
      let j = i;
      while (j < line.length && /[a-zA-Z0-9_$]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (BOOLS.has(word)) {
        tokens.push({ type: 'bool', value: word });
      } else if (lang === 'typescript' && TS_KEYWORDS.has(word)) {
        tokens.push({ type: 'keyword', value: word });
      } else if (lang === 'typescript' && (TS_TYPES.has(word) || /^[A-Z][a-zA-Z0-9]*$/.test(word))) {
        tokens.push({ type: 'type', value: word });
      } else if (lang === 'typescript' && line[j] === '(') {
        tokens.push({ type: 'fn', value: word });
      } else {
        tokens.push({ type: 'plain', value: word });
      }
      i = j;
      continue;
    }

    tokens.push({ type: 'plain', value: line[i] });
    i++;
  }

  return tokens;
}

const TOKEN_CLASSES: Record<Token['type'], string> = {
  plain: 'text-[var(--text)]',
  comment: 'text-[var(--text-subtle)] italic',
  string: 'text-emerald-600 dark:text-emerald-400',
  keyword: 'text-violet-600 dark:text-violet-400 font-medium',
  type: 'text-[#0f74ad] dark:text-[#5cc2f5]',
  number: 'text-amber-600 dark:text-amber-400',
  key: 'text-[#0f74ad] dark:text-[#5cc2f5]',
  fn: 'text-sky-600 dark:text-sky-300',
  bool: 'text-rose-600 dark:text-rose-400',
};

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language = 'typescript',
  filename,
  highlightLines = [],
  onToggleLineHighlight,
  showLineNumbers = true,
  className,
}) => {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const lines = useMemo(() => code.replace(/\n$/, '').split('\n'), [code]);
  const highlightSet = useMemo(() => new Set(highlightLines), [highlightLines]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(code);
    } catch {
      // Clipboard fallback ignored in restricted contexts
    }
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--preview)] px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
          {filename ? (
            <span className="truncate font-mono text-xs font-medium text-[var(--text)]">
              {filename}
            </span>
          ) : (
            <span className="rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-[var(--text-muted)]">
              {language}
            </span>
          )}
          {filename && (
            <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {language === 'typescript' ? 'ts' : language}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWrap((w) => !w)}
            title={wrap ? 'Disable line wrap' : 'Enable line wrap'}
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors',
              wrap
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
            )}
          >
            <WrapText className="h-3 w-3" />
            <span className="hidden sm:inline">Wrap</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className={cn(
              'inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-all',
              copied
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
            )}
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Code body */}
      <div className="aui-scroll overflow-x-auto bg-[var(--panel)] py-3 font-mono text-[12px] leading-[1.65]">
        <div className="min-w-fit">
          {lines.map((line, index) => {
            const lineNo = index + 1;
            const isHighlighted = highlightSet.has(lineNo);
            const tokens = tokenizeLine(line, language);

            return (
              <div
                key={lineNo}
                className={cn(
                  'group relative flex px-3.5 transition-colors',
                  isHighlighted
                    ? 'bg-[var(--accent-soft)]'
                    : 'hover:bg-[var(--hover-bg)]/50'
                )}
              >
                {/* Left accent bar for highlighted lines */}
                {isHighlighted && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 top-0 w-[3px] bg-[var(--accent)]"
                  />
                )}

                {showLineNumbers && (
                  <button
                    type="button"
                    onClick={() => onToggleLineHighlight?.(lineNo)}
                    title="Click to highlight line"
                    className={cn(
                      'mr-4 w-6 shrink-0 select-none text-right tabular-nums transition-colors',
                      isHighlighted
                        ? 'font-semibold text-[var(--accent)]'
                        : 'text-[var(--text-subtle)] group-hover:text-[var(--text-muted)]',
                      onToggleLineHighlight ? 'cursor-pointer' : 'cursor-default'
                    )}
                  >
                    {lineNo}
                  </button>
                )}

                <span
                  className={cn(
                    'flex-1',
                    wrap ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'
                  )}
                >
                  {tokens.length === 0 ? (
                    '\u00A0'
                  ) : (
                    tokens.map((tok, tIdx) => (
                      <span key={tIdx} className={TOKEN_CLASSES[tok.type]}>
                        {tok.value}
                      </span>
                    ))
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const TS_SAMPLE = `// Execute a guarded agent step with automatic budget enforcement
export async function runGuardedStep(step: AgentStep, policy: ToolPolicy): Promise<RunResult> {
  const startedAt = performance.now();
  if (policy.requireApproval && step.riskLevel === "high") {
    return { status: "awaiting_approval", costUsd: 0, elapsedMs: 0 };
  }

  const output = await step.execute({ timeoutMs: 15_000, sandbox: true, traceId: step.id });
  const elapsedMs = Math.round(performance.now() - startedAt);
  return { status: "completed", costUsd: output.usage.totalCostUsd, elapsedMs };
}`;

const JSON_SAMPLE = `{
  "policyId": "pol_prod_agent_v4",
  "maxSpendUsd": 12.50,
  "requireApproval": true,
  "allowedTools": ["repo.read", "tests.run", "git.diff", "deploy.staging"],
  "blockedPatterns": ["rm -rf", "DROP TABLE", "curl * | sh"],
  "retry": { "attempts": 3, "backoffMs": 750 }
}`;

export default function CodeBlockDemo() {
  const [tab, setTab] = useState<'ts' | 'json'>('ts');
  const [tsHighlights, setTsHighlights] = useState<number[]>([4, 5, 8]);
  const [jsonHighlights, setJsonHighlights] = useState<number[]>([4, 5]);

  const toggleLine = (line: number) => {
    const setter = tab === 'ts' ? setTsHighlights : setJsonHighlights;
    setter((prev) =>
      prev.includes(line) ? prev.filter((n) => n !== line) : [...prev, line].sort((a, b) => a - b)
    );
  };

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
          <button
            type="button"
            onClick={() => setTab('ts')}
            className={cn(
              'rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors',
              tab === 'ts'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            agent-runner.ts
          </button>
          <button
            type="button"
            onClick={() => setTab('json')}
            className={cn(
              'rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors',
              tab === 'json'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            tool-policy.json
          </button>
        </div>
        <span className="text-[11px] text-[var(--text-muted)]">
          Click any line number to toggle highlight
        </span>
      </div>

      {tab === 'ts' ? (
        <CodeBlock
          filename="src/runtime/agent-runner.ts"
          language="typescript"
          code={TS_SAMPLE}
          highlightLines={tsHighlights}
          onToggleLineHighlight={toggleLine}
        />
      ) : (
        <CodeBlock
          filename="config/tool-policy.json"
          language="json"
          code={JSON_SAMPLE}
          highlightLines={jsonHighlights}
          onToggleLineHighlight={toggleLine}
        />
      )}
    </div>
  );
}
