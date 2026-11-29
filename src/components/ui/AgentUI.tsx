'use client';
import { useState } from 'react';
import { Check, ChevronDown, Clock, Terminal, XCircle } from 'lucide-react';
import { Button, CopyButton } from './Button';
import { Spinner } from './Disclosure';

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
}

/**
 * AI/Agent conversation message with collapsible reasoning trace, citations, and streaming caret.
 * EN: Renders assistant responses with optional thought trace and grounded citation links.
 * VI: Khối hội thoại AI hỗ trợ con trỏ streaming, phần suy luận thu gọn và trích dẫn nguồn.
 */
export function StreamingMessage({
  role,
  content,
  streaming = false,
  reasoning,
  citations,
}: StreamingMessageProps) {
  const [traceOpen, setTraceOpen] = useState(false);

  return (
    <article
      className={`ui-agent-msg ${role === 'user' ? 'ui-agent-msg--user' : ''}`.trim()}
      aria-label={`${role} message`}
    >
      <div className="ui-agent-msg__head">
        <span className="ui-agent-msg__role">
          {role === 'assistant' ? 'Assistant' : 'Developer'}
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
            <span>Reasoning trace</span>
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

      <div className="ui-agent-msg__body">
        {content}
        {streaming && <span className="ui-agent-cursor" aria-hidden="true" />}
      </div>

      {citations && citations.length > 0 && (
        <div className="ui-agent-citations" aria-label="Sources">
          {citations.map((c) =>
            c.href ? (
              <a key={c.label} href={c.href} className="ui-agent-citation">
                {c.label}
              </a>
            ) : (
              <span key={c.label} className="ui-agent-citation">
                {c.label}
              </span>
            )
          )}
        </div>
      )}
    </article>
  );
}

export type ToolCallStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface ToolCallCardProps {
  toolName: string;
  status: ToolCallStatus;
  durationMs?: number;
  argsJson?: string;
  outputText?: string;
  requiresApproval?: boolean;
  onApprove?: () => void;
  onReject?: () => void;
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
}: ToolCallCardProps) {
  const [expanded, setExpanded] = useState(true);

  const statusTone =
    status === 'completed'
      ? 'success'
      : status === 'failed'
      ? 'error'
      : 'warning';

  return (
    <div className="ui-tool-card">
      <div className="ui-tool-card__head">
        <span className="ui-tool-card__title">
          {status === 'running' ? (
            <Spinner size="sm" label={`${toolName} running`} />
          ) : status === 'completed' ? (
            <Check size={14} style={{ color: 'var(--success)' }} aria-hidden="true" />
          ) : status === 'failed' ? (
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
            aria-label={expanded ? 'Collapse tool details' : 'Expand tool details'}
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
                Reject
              </Button>
              <Button size="sm" variant="primary" onClick={onApprove}>
                Approve
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
