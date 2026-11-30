'use client';
import { Fragment, forwardRef, memo, useMemo, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Clock, Terminal, XCircle } from 'lucide-react';
import { Button, CopyButton } from './Button';
import { CodeBlock } from './DataVisualization';
import { Spinner } from './Progress';
import { useMosaicLocale } from './core/i18n';

export interface CitationItem {
  label: string;
  href?: string;
}

export interface StreamingMessageProps {
  role: 'assistant' | 'user';
  content: string;
  streaming?: boolean;
  reasoning?: string;
  citations?: readonly CitationItem[];
  /** Parse fenced code blocks, lists, headings, inline code, bold, and safe links without dangerouslySetInnerHTML. */
  markdown?: boolean;
  className?: string;
  style?: import('react').CSSProperties;
}

function isSafeHref(url: string): boolean {
  const clean = url.trim();
  return /^(https?:\/\/|\/(?!\/)|#)/i.test(clean);
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe =
    /(`[^`]+`|~~[^~]+~~|\*\*[^*]+\*\*|(?<![*\w])\*([^*\s][^*]*?[^*\s]|[^*\s])\*(?![*\w])|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<Fragment key={key++}>{text.slice(lastIndex, match.index)}</Fragment>);
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(<del key={key++}>{token.slice(2, -2)}</del>);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (match[2] !== undefined) {
      nodes.push(<em key={key++}>{match[2]}</em>);
    } else if (match[3] && match[4]) {
      if (isSafeHref(match[4])) {
        nodes.push(
          <a key={key++} href={match[4]} target="_blank" rel="noreferrer noopener">
            {match[3]}
          </a>
        );
      } else {
        nodes.push(<Fragment key={key++}>{match[3]}</Fragment>);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(<Fragment key={key++}>{text.slice(lastIndex)}</Fragment>);
  }
  return nodes;
}

function renderTextBlocks(segment: string, keyPrefix: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  const lines = segment.split(/\r?\n/);
  let i = 0;
  let bIdx = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();
    if (!line.trim()) {
      i++;
      continue;
    }

    if (/^###\s+/.test(line)) {
      blocks.push(<h4 key={`${keyPrefix}-h4-${bIdx++}`}>{renderInlineMarkdown(line.replace(/^###\s+/, ''))}</h4>);
      i++;
      continue;
    }
    if (/^##\s+/.test(line)) {
      blocks.push(<h3 key={`${keyPrefix}-h3-${bIdx++}`}>{renderInlineMarkdown(line.replace(/^##\s+/, ''))}</h3>);
      i++;
      continue;
    }
    if (/^#\s+/.test(line)) {
      blocks.push(<h2 key={`${keyPrefix}-h2-${bIdx++}`}>{renderInlineMarkdown(line.replace(/^#\s+/, ''))}</h2>);
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote key={`${keyPrefix}-bq-${bIdx++}`} className="ui-blockquote">
          {renderInlineMarkdown(quoteLines.join('\n'))}
        </blockquote>
      );
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`${keyPrefix}-ul-${bIdx++}`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`${keyPrefix}-ol-${bIdx++}`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    const isTableStart = (idx: number) =>
      idx + 1 < lines.length &&
      lines[idx].includes('|') &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[idx + 1]);

    if (isTableStart(i)) {
      const splitRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(line);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        bodyRows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`${keyPrefix}-tbl-${bIdx++}`} className="ui-table-wrap">
          <table className="ui-table ui-table--compact">
            <thead>
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi}>{renderInlineMarkdown(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, ri) => (
                <tr key={ri}>
                  {headers.map((_h, ci) => (
                    <td key={ci}>{renderInlineMarkdown(row[ci] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|>\s?|[-*]\s+|\d+\.\s+)/.test(lines[i]) &&
      !isTableStart(i)
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push(<p key={`${keyPrefix}-p-${bIdx++}`}>{renderInlineMarkdown(paraLines.join('\n'))}</p>);
  }

  return blocks;
}

interface MarkdownSegment {
  kind: 'code' | 'text';
  lang?: string;
  body: string;
}

function splitMarkdownSegments(content: string): MarkdownSegment[] {
  const segments: MarkdownSegment[] = [];
  const fenceRe = /```([a-zA-Z0-9_.-]*)\r?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushTextChunks = (raw: string) => {
    // Split text on double-newline block boundaries so completed paragraphs/lists/tables stay memoized
    const chunks = raw.split(/\r?\n\s*\r?\n/);
    for (const chunk of chunks) {
      if (chunk.trim()) segments.push({ kind: 'text', body: chunk });
    }
  };

  while ((match = fenceRe.exec(content)) !== null) {
    if (match.index > lastIndex) {
      pushTextChunks(content.slice(lastIndex, match.index));
    }
    segments.push({
      kind: 'code',
      lang: match[1] || 'code',
      body: match[2].replace(/\n$/, ''),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    const tail = content.slice(lastIndex);
    const unclosedMatch = tail.match(/^([\s\S]*?)```([a-zA-Z0-9_.-]*)\r?\n([\s\S]*)$/);
    if (unclosedMatch) {
      if (unclosedMatch[1]) pushTextChunks(unclosedMatch[1]);
      segments.push({
        kind: 'code',
        lang: unclosedMatch[2] || 'code',
        body: unclosedMatch[3],
      });
    } else {
      pushTextChunks(tail);
    }
  }
  return segments;
}

const MemoMarkdownSegment = memo(function MemoMarkdownSegment({
  kind,
  lang,
  body,
  segKey,
}: MarkdownSegment & { segKey: string }) {
  if (kind === 'code') {
    return <CodeBlock filename={lang || 'code'} code={body} />;
  }
  return <>{renderTextBlocks(body, segKey)}</>;
});

function IncrementalMarkdown({ content }: { content: string }) {
  const segments = useMemo(() => splitMarkdownSegments(content), [content]);
  return (
    <>
      {segments.map((seg, idx) => (
        <MemoMarkdownSegment
          key={`${seg.kind}-${idx}`}
          kind={seg.kind}
          lang={seg.lang}
          body={seg.body}
          segKey={`seg-${idx}`}
        />
      ))}
    </>
  );
}

/**
 * AI/Agent conversation message with XSS-safe Markdown, collapsible reasoning trace, citations, and streaming caret.
 * EN: Renders assistant responses with optional thought trace, code blocks, and grounded citation links.
 * VI: Khối hội thoại AI hỗ trợ Markdown an toàn, code block có nút copy, phần suy luận thu gọn và trích dẫn nguồn.
 */
export const StreamingMessage = forwardRef<HTMLElement, StreamingMessageProps>(
  function StreamingMessage(
    { role, content, streaming = false, reasoning, citations, markdown = true, className = '', style },
    ref,
  ) {
    const [traceOpen, setTraceOpen] = useState(false);
    const { messages } = useMosaicLocale();

    return (
      <article
        ref={ref}
        className={`ui-agent-msg ${role === 'user' ? 'ui-agent-msg--user' : ''} ${className}`.trim()}
        style={style}
        aria-label={`${role} message`}
      >
      <div className="ui-agent-msg__head">
        <span className="ui-agent-msg__role">
          {role === 'assistant' ? messages.assistant : messages.user}
        </span>
        {role === 'assistant' && !streaming && <CopyButton value={content} size="sm" variant="ghost" />}
      </div>

      {reasoning && (
        <div className="ui-agent-msg__trace">
          <button
            type="button"
            aria-expanded={traceOpen}
            className="ui-agent-msg__trace-btn"
            onClick={() => setTraceOpen((p) => !p)}
          >
            <span>{messages.reasoningTrace}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              style={{
                transform: traceOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform var(--dur-fast) var(--ease-out)',
              }}
            />
          </button>
          {traceOpen && <div className="ui-agent-msg__trace-body">{reasoning}</div>}
        </div>
      )}

      <div className={markdown ? 'ui-agent-md' : 'ui-agent-msg__content'} aria-live={streaming ? 'polite' : undefined}>
        {markdown ? <IncrementalMarkdown content={content} /> : content}
        {streaming && <span className="ui-agent-cursor" aria-hidden="true" />}
      </div>

      {citations && citations.length > 0 && (
        <div className="ui-agent-msg__citations">
          {citations.map((c, idx) =>
            c.href && isSafeHref(c.href) ? (
              <a key={`${c.label}-${idx}`} href={c.href} className="ui-agent-citation" target="_blank" rel="noreferrer noopener">
                {c.label}
              </a>
            ) : (
              <span key={`${c.label}-${idx}`} className="ui-agent-citation">
                {c.label}
              </span>
            )
          )}
        </div>
      )}
    </article>
    );
  },
);

export type ToolCallStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'success'
  | 'error';

export interface ToolCallCardProps {
  toolName: string;
  status: ToolCallStatus;
  durationMs?: number;
  argsJson?: string;
  outputText?: string;
  requiresApproval?: boolean;
  onApprove?: () => void;
  onReject?: () => void;
  className?: string;
  style?: import('react').CSSProperties;
}

/**
 * Execution card for agent tool invocations with optional human-in-the-loop approval.
 * EN: Displays tool status, elapsed time, input payload, output, and Approve/Reject actions.
 * VI: Thẻ hiển thị lượt gọi tool của Agent kèm trạng thái, thời gian, input/output và nút Duyệt/Từ chối.
 */
export function ToolCallCard({
  toolName,
  status,
  durationMs,
  argsJson,
  outputText,
  requiresApproval = false,
  onApprove,
  onReject,
  className = '',
  style,
}: ToolCallCardProps) {
  const [expanded, setExpanded] = useState(true);
  const { messages } = useMosaicLocale();

  const isSucceeded = status === 'completed' || status === 'success';
  const isFailed = status === 'failed' || status === 'error';
  const statusTone = isSucceeded ? 'success' : isFailed ? 'error' : 'warning';

  return (
    <div className={`ui-tool-card ${className}`.trim()} style={style}>
      <div className="ui-tool-card__head">
        <span className="ui-tool-card__title">
          {status === 'running' ? (
            <Spinner size="sm" label={`${toolName} running`} />
          ) : isSucceeded ? (
            <Check size={14} style={{ color: 'var(--success)' }} aria-hidden="true" />
          ) : isFailed ? (
            <XCircle size={14} style={{ color: 'var(--danger)' }} aria-hidden="true" />
          ) : (
            <Clock size={14} style={{ color: 'var(--warning)' }} aria-hidden="true" />
          )}
          <Terminal size={13} aria-hidden="true" style={{ color: 'var(--text-muted)' }} />
          <span>{toolName}</span>
        </span>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          {durationMs !== undefined && (
            <span className="tabular-nums" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {durationMs} ms
            </span>
          )}
          <span className={`ui-status-cell ui-status-cell--${statusTone}`}>{status}</span>
          <button
            type="button"
            aria-label={expanded ? messages.collapseToolDetails : messages.expandToolDetails}
            aria-expanded={expanded}
            className="ui-field__clear"
            onClick={() => setExpanded((p) => !p)}
          >
            <ChevronDown
              size={14}
              style={{
                transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform var(--dur-fast) var(--ease-out)',
              }}
            />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="ui-tool-card__body">
          {argsJson && <pre className="ui-tool-card__pre">{argsJson}</pre>}
          {outputText && <pre className="ui-tool-card__pre">{outputText}</pre>}
          {requiresApproval && status === 'queued' && (
            <div className="ui-tool-card__actions">
              <Button size="sm" variant="ghost" onClick={onReject}>
                {messages.reject}
              </Button>
              <Button size="sm" variant="primary" onClick={onApprove}>
                {messages.approve}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
