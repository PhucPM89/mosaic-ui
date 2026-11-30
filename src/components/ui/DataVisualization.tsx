'use client';
import { type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { useClipboard } from './core/hooks';
import { Button } from './Button';
export { StatCard, type StatCardProps } from './StatCard';

export interface TimelineEntry {
  id: string;
  title: string;
  timestamp: string;
  description?: string;
  tone?: 'default' | 'accent' | 'success';
  icon?: ReactNode;
}

export function Timeline({
  entries,
  className = '',
  style,
}: {
  entries: readonly TimelineEntry[];
  className?: string;
  style?: import('react').CSSProperties;
}) {
  return (
    <ol className={`ui-timeline ${className}`.trim()} style={style}>
      {entries.map((entry) => (
        <li key={entry.id} className="ui-timeline__item">
          <span
            className={`ui-timeline__dot ${
              entry.tone && entry.tone !== 'default' ? `ui-timeline__dot--${entry.tone}` : ''
            }`.trim()}
            aria-hidden="true"
          >
            {entry.icon}
          </span>
          <div className="ui-timeline__body">
            <div className="ui-timeline__header">
              <span className="ui-timeline__title">{entry.title}</span>
              <span className="ui-timeline__time tabular-nums">{entry.timestamp}</span>
            </div>
            {entry.description && <div className="ui-timeline__desc">{entry.description}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function CodeBlock({
  code,
  filename,
  className = '',
  style,
}: {
  code: string;
  filename?: string;
  className?: string;
  style?: import('react').CSSProperties;
}) {
  const { copy, copied } = useClipboard();

  return (
    <div className={`ui-codeblock ${className}`.trim()} style={style}>
      <div className="ui-codeblock__bar">
        <span className="ui-codeblock__title">{filename ?? 'TSX'}</span>
        <Button
          size="sm"
          variant="ghost"
          leftIcon={copied ? <Check size={14} /> : <Copy size={14} />}
          onClick={() => copy(code)}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="ui-codeblock__pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export interface DescriptionItem {
  label: string;
  value: ReactNode;
}

export function DescriptionList({
  items,
  className = '',
  style,
}: {
  items: readonly DescriptionItem[];
  className?: string;
  style?: import('react').CSSProperties;
}) {
  return (
    <dl className={`ui-desc-list ${className}`.trim()} style={style}>
      {items.map((item) => (
        <div key={item.label} className="ui-desc-list__row">
          <dt className="ui-desc-list__term">{item.label}</dt>
          <dd className="ui-desc-list__val">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface BarListItem {
  id: string;
  label: string;
  value: number;
  formattedValue?: string;
}

export function BarList({
  items,
  className = '',
  style,
}: {
  items: readonly BarListItem[];
  className?: string;
  style?: import('react').CSSProperties;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className={`ui-barlist ${className}`.trim()} style={style}>
      {items.map((item) => (
        <div key={item.id} className="ui-barlist__row">
          <div className="ui-barlist__track">
            <div
              className="ui-barlist__fill"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
            <span className="ui-barlist__label">{item.label}</span>
          </div>
          <span className="ui-barlist__value tabular-nums">
            {item.formattedValue ?? item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
