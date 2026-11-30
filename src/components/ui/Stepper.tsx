'use client';
import { Check } from 'lucide-react';
import { useMosaicLocale } from './core/i18n';

export interface StepItem {
  id: string;
  title: string;
  description?: string;
}

export interface StepperProps {
  steps: readonly StepItem[];
  activeIndex: number;
  onStepClick?: (index: number) => void;
  className?: string;
  style?: import('react').CSSProperties;
}

export function Stepper({ steps = [], activeIndex, onStepClick, className = '', style }: StepperProps) {
  const { messages } = useMosaicLocale();
  return (
    <ol className={`ui-stepper ${className}`.trim()} style={style} aria-label={messages.progressSteps}>
      {steps.map((step, idx) => {
        const completed = idx < activeIndex;
        const active = idx === activeIndex;
        const clickable = Boolean(onStepClick && idx <= activeIndex);
        return (
          <li
            key={step.id}
            className={`ui-stepper__item ${completed ? 'ui-stepper__item--done' : ''} ${
              active ? 'ui-stepper__item--active' : ''
            }`.trim()}
          >
            <button
              type="button"
              disabled={!clickable}
              aria-current={active ? 'step' : undefined}
              className="ui-stepper__btn"
              onClick={() => clickable && onStepClick?.(idx)}
            >
              <span className="ui-stepper__circle tabular-nums" aria-hidden="true">
                {completed ? <Check size={14} strokeWidth={2.5} /> : idx + 1}
              </span>
              <span className="ui-stepper__text">
                <span className="ui-stepper__title">{step.title}</span>
                {step.description && (
                  <span className="ui-stepper__desc">{step.description}</span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
