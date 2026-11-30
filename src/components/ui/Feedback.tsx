'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { Alert, Banner, type AlertProps, type BannerProps, type FeedbackTone } from './Alert';
import { Button } from './Button';
import { useMosaicLocale } from './core/i18n';

export { Alert, Banner, type AlertProps, type BannerProps, type FeedbackTone };

const TONE_ICONS: Record<FeedbackTone, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: AlertCircle,
};

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  tone: FeedbackTone;
  title: string;
  description?: string;
  action?: ToastAction;
  /** Custom auto-dismiss duration in ms (default 4500). */
  durationMs?: number;
  /** Disable auto-dismiss until user dismisses or programmatic `dismissToast()` is called. */
  persist?: boolean;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, 'id'>) => string;
  dismissToast: (id: string) => void;
  promiseToast: <T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((val: T) => string);
      error: string | ((err: unknown) => string);
    }
  ) => Promise<T>;
}

export type ToastPosition = 'bottom-end' | 'top-end' | 'bottom-center' | 'top-center';

const ToastContext = createContext<ToastContextValue | null>(null);
const TOAST_DURATION_MS = 4500;
const TOAST_SWIPE_THRESHOLD_PX = 80;

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const { messages } = useMosaicLocale();
  const Icon = TONE_ICONS[toast.tone];
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState(0);
  const dragStartRef = useRef<number | null>(null);
  const remainingRef = useRef(toast.durationMs ?? TOAST_DURATION_MS);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (paused || toast.persist) return;
    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, remainingRef.current);
    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(
        200,
        remainingRef.current - (Date.now() - startedAtRef.current)
      );
    };
  }, [onDismiss, paused, toast.id, toast.persist]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (!Number.isFinite(e.clientX)) return;
    dragStartRef.current = e.clientX;
    setPaused(true);
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // jsdom does not implement pointer capture
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current === null || !Number.isFinite(e.clientX)) return;
    setDragX(e.clientX - dragStartRef.current);
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current === null) return;
    const dx = Number.isFinite(e.clientX) ? e.clientX - dragStartRef.current : dragX;
    dragStartRef.current = null;
    if (Math.abs(dx) >= TOAST_SWIPE_THRESHOLD_PX) {
      onDismiss(toast.id);
    } else {
      setDragX(0);
      setPaused(false);
    }
  };

  const swipeOpacity = dragX === 0 ? undefined : Math.max(0.25, 1 - Math.abs(dragX) / 200);

  return (
    <div
      className="ui-toast"
      role={toast.tone === 'error' ? 'alert' : 'status'}
      aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
      style={
        dragX !== 0
          ? {
              transform: `translateX(${dragX}px)`,
              opacity: swipeOpacity,
            }
          : undefined
      }
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        if (dragStartRef.current === null) setPaused(false);
      }}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (dragStartRef.current === null && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flex: 1 }}>
        <Icon
          size={18}
          aria-hidden="true"
          style={{
            marginTop: 2,
            color: `var(--${toast.tone === 'error' ? 'danger' : toast.tone})`,
            flexShrink: 0,
          }}
        />
        <div style={{ flex: 1 }}>
          <div className="ui-alert__title">{toast.title}</div>
          {toast.description && <div className="ui-alert__desc">{toast.description}</div>}
          {toast.action && (
            <div style={{ marginTop: 8 }}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  toast.action?.onClick();
                  onDismiss(toast.id);
                }}
              >
                {toast.action.label}
              </Button>
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label={messages.dismissNotification}
        className="ui-field__clear"
        onClick={() => onDismiss(toast.id)}
      >
        <X size={14} />
      </button>
      {!toast.persist && (
        <div
          aria-hidden="true"
          className="ui-toast__progress"
          style={{
            backgroundColor: `var(--${toast.tone === 'error' ? 'danger' : toast.tone})`,
            animationPlayState: paused ? 'paused' : 'running',
          }}
        />
      )}
    </div>
  );
}

export interface ToastProviderProps {
  children: ReactNode;
  position?: ToastPosition;
}

export function ToastProvider({ children, position = 'bottom-end' }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => {
      const deduped = prev.filter(
        (t) => !(t.title === toast.title && t.tone === toast.tone)
      );
      return [...deduped.slice(-3), { ...toast, id }];
    });
    return id;
  }, []);

  const promiseToast = useCallback(
    async <T,>(
      promise: Promise<T>,
      messages: {
        loading: string;
        success: string | ((val: T) => string);
        error: string | ((err: unknown) => string);
      }
    ) => {
      const loadingId = pushToast({ tone: 'info', title: messages.loading, persist: true });
      try {
        const result = await promise;
        dismissToast(loadingId);
        pushToast({
          tone: 'success',
          title:
            typeof messages.success === 'function'
              ? messages.success(result)
              : messages.success,
        });
        return result;
      } catch (err) {
        dismissToast(loadingId);
        pushToast({
          tone: 'error',
          title:
            typeof messages.error === 'function'
              ? messages.error(err)
              : messages.error,
        });
        throw err;
      }
    },
    [dismissToast, pushToast]
  );

  return (
    <ToastContext.Provider value={{ pushToast, dismissToast, promiseToast }}>
      {children}
      <div
        className={`ui-toast-viewport ui-toast-viewport--${position}`}
        data-position={position}
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
