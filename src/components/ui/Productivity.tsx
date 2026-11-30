'use client';
import { useState, type KeyboardEvent } from 'react';
import { ArrowUp, Check, Plus, Square, X } from 'lucide-react';
import { Button, IconButton } from './Button';
import { isComposingEvent } from './core/overlayStack';
import { useMosaicLocale } from './core/i18n';

export interface FilterRule {
  id: string;
  field: string;
  operator: 'is' | 'contains' | 'gt';
  value: string;
}

export interface FilterBuilderProps {
  fields: readonly string[];
  rules: readonly FilterRule[];
  onChange: (rules: FilterRule[]) => void;
  className?: string;
  style?: import('react').CSSProperties;
}

const OP_LABELS: Record<FilterRule['operator'], string> = {
  is: 'is',
  contains: 'contains',
  gt: '>',
};

export function FilterBuilder({ fields = [], rules = [], onChange, className = '', style }: FilterBuilderProps) {
  const { messages } = useMosaicLocale();
  const [field, setField] = useState(fields[0] ?? 'status');
  const [operator, setOperator] = useState<FilterRule['operator']>('is');
  const [value, setValue] = useState('');

  const addRule = () => {
    const clean = value.trim();
    if (!clean) return;
    onChange([
      ...rules,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, field, operator, value: clean },
    ]);
    setValue('');
  };

  return (
    <div className={`ui-filter-builder ${className}`.trim()} style={style}>
      <div className="ui-filter-builder__row">
        <select
          aria-label={messages.filterField}
          className="ui-filter-select"
          value={field}
          onChange={(e) => setField(e.target.value)}
        >
          {fields.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <select
          aria-label={messages.filterOperator}
          className="ui-filter-select"
          value={operator}
          onChange={(e) => setOperator(e.target.value as FilterRule['operator'])}
        >
          <option value="is">is</option>
          <option value="contains">contains</option>
          <option value="gt">greater than</option>
        </select>
        <input
          type="text"
          aria-label={messages.filterValue}
          placeholder={messages.valuePlaceholder}
          value={value}
          className="ui-filter-input"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (!isComposingEvent(e) && e.key === 'Enter') addRule();
          }}
        />
        <Button size="sm" variant="secondary" leftIcon={<Plus size={14} />} onClick={addRule}>
          {messages.addFilter}
        </Button>
      </div>

      {rules.length > 0 && (
        <div className="ui-filter-builder__pills">
          {rules.map((r) => (
            <span key={r.id} className="ui-tag">
              <span>
                <strong>{r.field}</strong> {OP_LABELS[r.operator]} {r.value}
              </span>
              <button
                type="button"
                aria-label={`Remove filter ${r.field}`}
                className="ui-tag__remove"
                onClick={() => onChange(rules.filter((item) => item.id !== r.id))}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export interface DiffLine {
  type: 'context' | 'add' | 'remove';
  lineNumber: number;
  content: string;
}

export function DiffViewer({
  filename,
  lines = [],
  viewMode = 'unified',
  onAcceptHunk,
  onRejectHunk,
  className = '',
  style,
}: {
  filename: string;
  lines: readonly DiffLine[];
  viewMode?: 'unified' | 'split';
  onAcceptHunk?: () => void;
  onRejectHunk?: () => void;
  className?: string;
  style?: import('react').CSSProperties;
}) {
  const { messages } = useMosaicLocale();
  const leftLines = lines.filter((l) => l.type !== 'add');
  const rightLines = lines.filter((l) => l.type !== 'remove');

  return (
    <div className={`ui-diff ${className}`.trim()} style={style}>
      <div className="ui-diff__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{filename}</span>
        {(onAcceptHunk || onRejectHunk) && (
          <div style={{ display: 'inline-flex', gap: 6 }}>
            {onRejectHunk && (
              <Button size="sm" variant="ghost" onClick={onRejectHunk}>
                {messages.reject}
              </Button>
            )}
            {onAcceptHunk && (
              <Button size="sm" variant="soft" leftIcon={<Check size={13} />} onClick={onAcceptHunk}>
                {messages.accept}
              </Button>
            )}
          </div>
        )}
      </div>
      {viewMode === 'split' ? (
        <div className="ui-diff__split">
          <div className="ui-diff__split-col">
            {leftLines.map((line, idx) => (
              <div key={idx} className={`ui-diff__line ui-diff__line--${line.type}`}>
                <span className="ui-diff__num tabular-nums">{line.lineNumber}</span>
                <span className="ui-diff__sign" aria-hidden="true">
                  {line.type === 'remove' ? '-' : ' '}
                </span>
                <code className="ui-diff__code">{line.content}</code>
              </div>
            ))}
          </div>
          <div className="ui-diff__split-col">
            {rightLines.map((line, idx) => (
              <div key={idx} className={`ui-diff__line ui-diff__line--${line.type}`}>
                <span className="ui-diff__num tabular-nums">{line.lineNumber}</span>
                <span className="ui-diff__sign" aria-hidden="true">
                  {line.type === 'add' ? '+' : ' '}
                </span>
                <code className="ui-diff__code">{line.content}</code>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="ui-diff__body">
          {lines.map((line, idx) => (
            <div key={idx} className={`ui-diff__line ui-diff__line--${line.type}`}>
              <span className="ui-diff__num tabular-nums">{line.lineNumber}</span>
              <span className="ui-diff__sign" aria-hidden="true">
                {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
              </span>
              <code className="ui-diff__code">{line.content}</code>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface PromptComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onStop?: () => void;
  streaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  style?: import('react').CSSProperties;
}

export function PromptComposer({
  value = '',
  onChange,
  onSubmit,
  onStop,
  streaming = false,
  disabled = false,
  placeholder = 'Ask or instruct (Enter to send, Shift+Enter for newline)...',
  className = '',
  style,
}: PromptComposerProps) {
  const { messages } = useMosaicLocale();
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposingEvent(e)) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!streaming && !disabled && value.trim()) {
        onSubmit(value.trim());
      }
    }
  };

  return (
    <div className={`ui-composer ${className}`.trim()} style={style}>
      <textarea
        rows={2}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={messages.promptInput}
        className="ui-composer__textarea"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="ui-composer__footer">
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
          Enter to send · Shift+Enter for newline
        </span>
        {streaming && onStop ? (
          <Button size="sm" variant="secondary" leftIcon={<Square size={12} />} onClick={onStop}>
            Stop
          </Button>
        ) : (
          <IconButton
            aria-label={messages.sendPrompt}
            variant="primary"
            size="sm"
            disabled={disabled || !value.trim()}
            icon={<ArrowUp size={15} />}
            onClick={() => value.trim() && onSubmit(value.trim())}
          />
        )}
      </div>
    </div>
  );
}
