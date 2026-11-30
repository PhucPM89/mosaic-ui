'use client';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
export { Progress, ProgressRing, Skeleton, Spinner, type ProgressProps } from './Progress';

export interface AccordionItem {
  id: string;
  title: string;
  content: ReactNode;
}

export interface AccordionProps {
  items: readonly AccordionItem[];
  multiple?: boolean;
  defaultOpenIds?: readonly string[];
  className?: string;
  style?: import('react').CSSProperties;
}

export function Accordion({
  items,
  multiple = false,
  defaultOpenIds = [],
  className = '',
  style,
}: AccordionProps) {
  const [openIds, setOpenIds] = useState<string[]>(() => [...defaultOpenIds]);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const exists = prev.includes(id);
      if (exists) return prev.filter((item) => item !== id);
      return multiple ? [...prev, id] : [id];
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      triggerRefs.current[(index + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      triggerRefs.current[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      triggerRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      triggerRefs.current[items.length - 1]?.focus();
    }
  };

  return (
    <div className={`ui-accordion ${className}`.trim()} style={style}>
      {items.map((item, idx) => {
        const isOpen = openIds.includes(item.id);
        const buttonId = `${baseId}-btn-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;
        return (
          <div key={item.id} className="ui-accordion__item">
            <button
              ref={(el) => {
                triggerRefs.current[idx] = el;
              }}
              id={buttonId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="ui-accordion__trigger"
              onClick={() => toggle(item.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              <span>{item.title}</span>
              <ChevronDown
                size={16}
                aria-hidden="true"
                className={`ui-accordion__chevron ${
                  isOpen ? 'ui-accordion__chevron--open' : ''
                }`.trim()}
              />
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              aria-hidden={!isOpen}
              className={`ui-accordion__panel ${isOpen ? 'ui-accordion__panel--open' : ''}`.trim()}
            >
              <div className="ui-accordion__panel-inner">
                <div className="ui-accordion__content">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
