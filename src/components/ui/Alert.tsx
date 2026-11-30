'use client';
import { forwardRef, type CSSProperties, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useMosaicLocale } from './core/i18n';

export type FeedbackTone = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  tone?: FeedbackTone;
  title: string;
  description?: string;
  onDismiss?: () => void;
  action?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const TONE_ICONS: Record<FeedbackTone, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: AlertCircle,
};

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { tone = 'info', title, description, onDismiss, action, className = '', style },
  ref,
) {
  const { messages } = useMosaicLocale();
  const Icon = TONE_ICONS[tone];

  return (
    <div
      ref={ref}
      role={tone === 'error' ? 'alert' : 'status'}
      className={`ui-alert ui-alert--${tone} ${className}`.trim()}
      style={style}
    >
      <Icon size={18} className="ui-alert__icon" aria-hidden="true" />
      <div className="ui-alert__content">
        <div className="ui-alert__title">{title}</div>
        {description && <div className="ui-alert__desc">{description}</div>}
      </div>
      {action}
      {onDismiss && (
        <button
          type="button"
          className="ui-btn ui-btn--ghost ui-btn--sm"
          aria-label={messages.dismissAlert}
          onClick={onDismiss}
        >
          <X size={14} aria-hidden="true" />
          <span>{messages.dismiss}</span>
        </button>
      )}
    </div>
  );
});

export interface BannerProps {
  tone?: FeedbackTone;
  message: string;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
  style?: CSSProperties;
}

export const Banner = forwardRef<HTMLDivElement, BannerProps>(function Banner(
  { tone = 'info', message, action, onDismiss, className = '', style },
  ref,
) {
  const { messages } = useMosaicLocale();
  const Icon = TONE_ICONS[tone];
  return (
    <div ref={ref} role="status" className={`ui-banner ui-banner--${tone} ${className}`.trim()} style={style}>
      <div className="ui-banner__left">
        <Icon size={16} aria-hidden="true" />
        <span>{message}</span>
      </div>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        {action}
        {onDismiss && (
          <button
            type="button"
            aria-label={messages.dismissBanner}
            className="ui-field__clear"
            onClick={onDismiss}
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
});
