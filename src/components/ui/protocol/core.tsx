'use client';
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Button, CopyButton, type ButtonProps } from '../Button';
import { Alert, Banner, type FeedbackTone } from '../Alert';
import { Progress, Skeleton } from '../Progress';
import { Tag } from '../Avatar';
import { StatCard } from '../StatCard';
import { Divider, EmptyState, Grid, Stack } from '../Layout';
import { Blockquote, Heading, Kbd, Text } from '../Typography';
import {
  applyProtocolSetState,
  evaluateProtocolCondition,
  resolveBoundProps,
} from './expressions';
import { ProtocolTreeStateContext } from './stateContext';
import {
  parseStreamingUiJson,
  validateUiProtocol,
  type MosaicActionEvent,
  type MosaicUiNode,
} from './schema';

export interface MosaicRendererProps {
  node?: MosaicUiNode | null;
  partialJson?: string;
  streaming?: boolean;
  onAction?: (event: MosaicActionEvent) => void;
  onError?: (detail: { code: string; message: string }) => void;
  maxDepth?: number;
  maxNodes?: number;
}

export interface ProtocolRenderCtx {
  onAction?: (event: MosaicActionEvent) => void;
  renderNode: (node: MosaicUiNode, key: string) => ReactNode;
  emit: (node: MosaicUiNode, actionName: string, extraPayload?: Record<string, unknown>) => void;
  renderChildOrText: (node: MosaicUiNode, key: string) => ReactNode;
}

export type ProtocolComponentAdapter = (
  node: MosaicUiNode,
  key: string,
  ctx: ProtocolRenderCtx,
) => ReactNode;

export type ProtocolPlugin = Record<string, ProtocolComponentAdapter>;

class ProtocolErrorBoundary extends Component<
  {
    children: ReactNode;
    fallback?: ReactNode;
    onError?: (detail: { code: string; message: string }) => void;
  },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(err: Error, _info: ErrorInfo) {
    this.props.onError?.({ code: 'render_error', message: err.message });
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <Alert
            tone="error"
            title="Protocol render recovered"
            description={this.state.message}
          />
        )
      );
    }
    return this.props.children;
  }
}

export const coreProtocolPlugin: ProtocolPlugin = {
  Stack: (node, key, ctx) => {
    const p = node.props ?? {};
    return (
      <Stack
        key={key}
        direction={p.direction === 'horizontal' ? 'horizontal' : 'vertical'}
        gap={typeof p.gap === 'number' ? p.gap : 12}
        wrap={Boolean(p.wrap)}
      >
        {ctx.renderChildOrText(node, key)}
      </Stack>
    );
  },
  Grid: (node, key, ctx) => {
    const p = node.props ?? {};
    return (
      <Grid
        key={key}
        columns={
          typeof p.columns === 'number' || typeof p.columns === 'string'
            ? p.columns
            : undefined
        }
        minItemWidth={typeof p.minItemWidth === 'number' ? p.minItemWidth : 220}
        gap={typeof p.gap === 'number' ? p.gap : 16}
      >
        {ctx.renderChildOrText(node, key)}
      </Grid>
    );
  },
  Divider: (node, key) => {
    const p = node.props ?? {};
    return (
      <Divider
        key={key}
        orientation={p.orientation === 'vertical' ? 'vertical' : 'horizontal'}
        label={typeof p.label === 'string' ? p.label : undefined}
      />
    );
  },
  EmptyState: (node, key) => {
    const p = node.props ?? {};
    return (
      <EmptyState
        key={key}
        title={String(p.title ?? node.text ?? 'Empty')}
        description={typeof p.description === 'string' ? p.description : undefined}
      />
    );
  },
  Heading: (node, key, ctx) => {
    const p = node.props ?? {};
    const lvl = p.level === 1 || p.level === 2 || p.level === 3 ? p.level : 2;
    return (
      <Heading key={key} level={lvl}>
        {ctx.renderChildOrText(node, key)}
      </Heading>
    );
  },
  Text: (node, key, ctx) => {
    const p = node.props ?? {};
    return (
      <Text
        key={key}
        tone={
          p.tone === 'muted' || p.tone === 'accent' || p.tone === 'danger'
            ? p.tone
            : 'primary'
        }
        size={p.size === 'sm' || p.size === 'heading' ? p.size : 'body'}
        tabular={Boolean(p.tabular)}
      >
        {ctx.renderChildOrText(node, key)}
      </Text>
    );
  },
  Kbd: (node, key, ctx) => <Kbd key={key}>{ctx.renderChildOrText(node, key)}</Kbd>,
  Blockquote: (node, key, ctx) => {
    const p = node.props ?? {};
    return (
      <Blockquote key={key} cite={typeof p.cite === 'string' ? p.cite : undefined}>
        {ctx.renderChildOrText(node, key)}
      </Blockquote>
    );
  },
  Button: (node, key, ctx) => {
    const p = node.props ?? {};
    const btnType = p.type === 'submit' || p.type === 'reset' ? p.type : 'button';
    return (
      <Button
        key={key}
        type={btnType}
        variant={(p.variant as ButtonProps['variant']) ?? 'primary'}
        size={(p.size as ButtonProps['size']) ?? 'md'}
        disabled={Boolean(p.disabled)}
        loading={Boolean(p.loading)}
        onClick={
          btnType === 'button' ? () => ctx.emit(node, node.action?.name ?? 'click') : undefined
        }
      >
        {node.text ?? String(p.label ?? 'Action')}
      </Button>
    );
  },
  CopyButton: (node, key) => {
    const p = node.props ?? {};
    return (
      <CopyButton
        key={key}
        value={String(p.value ?? node.text ?? '')}
        label={typeof p.label === 'string' ? p.label : undefined}
        size={(p.size as ButtonProps['size']) ?? 'sm'}
      />
    );
  },
  Alert: (node, key) => {
    const p = node.props ?? {};
    return (
      <Alert
        key={key}
        tone={(p.tone as FeedbackTone) ?? 'info'}
        title={String(p.title ?? node.text ?? 'Notice')}
        description={typeof p.description === 'string' ? p.description : undefined}
      />
    );
  },
  Banner: (node, key) => {
    const p = node.props ?? {};
    return (
      <Banner
        key={key}
        tone={(p.tone as FeedbackTone) ?? 'info'}
        message={String(p.message ?? node.text ?? '')}
      />
    );
  },
  Progress: (node, key) => {
    const p = node.props ?? {};
    return (
      <Progress
        key={key}
        label={String(p.label ?? 'Progress')}
        value={typeof p.value === 'number' ? p.value : 0}
      />
    );
  },
  Skeleton: (node, key) => {
    const p = node.props ?? {};
    return <Skeleton key={key} height={typeof p.height === 'number' ? p.height : 24} />;
  },
  Tag: (node, key, ctx) => {
    const p = node.props ?? {};
    return (
      <Tag
        key={key}
        label={String(p.label ?? node.text ?? '')}
        onRemove={node.action ? () => ctx.emit(node, node.action!.name) : undefined}
      />
    );
  },
  StatCard: (node, key) => {
    const p = node.props ?? {};
    return (
      <StatCard
        key={key}
        label={String(p.label ?? '')}
        value={String(p.value ?? '0')}
        delta={typeof p.delta === 'string' ? p.delta : undefined}
        trend={
          p.trend === 'up' || p.trend === 'down' || p.trend === 'neutral'
            ? p.trend
            : 'neutral'
        }
        sparkline={
          Array.isArray(p.sparkline)
            ? (p.sparkline.filter((n) => typeof n === 'number') as number[])
            : undefined
        }
      />
    );
  },
};

/**
 * Creates a sandboxed `@mosaic/ui/protocol` renderer from composable component plugins
 * so apps can either load `@mosaic/ui/protocol/core` (< 16 KB gzip) or assemble optional plugins.
 */
export function createMosaicRenderer(registry: ProtocolPlugin) {
  return function CreatedMosaicRenderer({
    node,
    partialJson,
    streaming = false,
    onAction,
    onError,
    maxDepth = 12,
    maxNodes = 250,
  }: MosaicRendererProps) {
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    const evaluation = useMemo(() => {
      if (partialJson !== undefined) {
        const parsed = parseStreamingUiJson(partialJson);
        if (!parsed.node) return { parsed, validation: null };
        return {
          parsed,
          validation: validateUiProtocol(parsed.node, { maxDepth, maxNodes, streaming }),
        };
      }
      if (!node) {
        return { parsed: { node: null, complete: false, repaired: false }, validation: null };
      }
      return {
        parsed: { node, complete: true, repaired: false },
        validation: validateUiProtocol(node, { maxDepth, maxNodes, streaming }),
      };
    }, [maxDepth, maxNodes, node, partialJson, streaming]);

    const initialRootState = evaluation.validation?.sanitizedNode?.state;
    const [treeState, setTreeStateMap] = useState<Record<string, unknown>>(
      () => initialRootState ?? {},
    );
    const prevRootStateRef = useRef<Record<string, unknown> | undefined>(initialRootState);

    useEffect(() => {
      if (!Object.is(prevRootStateRef.current, initialRootState)) {
        prevRootStateRef.current = initialRootState;
        if (initialRootState) {
          setTreeStateMap((prev) => ({ ...prev, ...initialRootState }));
        }
      }
    }, [initialRootState]);

    const setStateValue = useCallback((path: string, nextVal: unknown) => {
      setTreeStateMap((prev) => applyProtocolSetState(prev, { [path]: nextVal }));
    }, []);

    const firstError = evaluation.validation?.issues.find((i) => i.severity === 'error');
    const parseFailure =
      !evaluation.validation && (partialJson !== undefined || node != null)
        ? (evaluation.parsed.error ?? 'Empty or invalid schema payload.')
        : null;

    useEffect(() => {
      if (streaming) return;
      if (firstError) {
        onErrorRef.current?.({ code: firstError.rule, message: firstError.message });
      } else if (parseFailure) {
        onErrorRef.current?.({ code: 'invalid_json', message: parseFailure });
      }
    }, [firstError, parseFailure, streaming]);

    const ctx = useMemo<ProtocolRenderCtx>(() => {
      const renderNode = (target: MosaicUiNode, key: string): ReactNode => {
        if (target.visibleWhen && !evaluateProtocolCondition(target.visibleWhen, treeState)) {
          return null;
        }
        const adapter = registry[target.type];
        if (!adapter) {
          return (
            <Alert
              key={key}
              tone="warning"
              title={`Plugin adapter not registered for "${target.type}"`}
              description="Register formProtocolPlugin, dataProtocolPlugin, or agentProtocolPlugin (or use @mosaic/ui/protocol)."
            />
          );
        }
        const forceDisabled = target.disabledWhen
          ? evaluateProtocolCondition(target.disabledWhen, treeState)
          : false;
        const resolvedProps = resolveBoundProps(target.props, treeState, forceDisabled);
        const effectiveNode =
          resolvedProps !== target.props ? { ...target, props: resolvedProps } : target;
        return adapter(effectiveNode, key, ctxObj);
      };
      const ctxObj: ProtocolRenderCtx = {
        onAction,
        renderNode,
        emit: (target, actionName, extraPayload) => {
          if (target.action?.setState) {
            const setSpec = target.action.setState;
            setTreeStateMap((prev) => applyProtocolSetState(prev, setSpec));
          }
          onAction?.({
            action: actionName,
            component: target.type,
            nodeId: target.id,
            payload: { ...(target.action?.payload ?? {}), ...(extraPayload ?? {}) },
          });
        },
        renderChildOrText: (target, key) => {
          const children = target.children?.map((c, idx) =>
            renderNode(c, c.id ?? `${key}-${idx}`),
          );
          return children && children.length > 0 ? children : target.text;
        },
      };
      return ctxObj;
    }, [onAction, treeState]);

    if (!evaluation.validation || !evaluation.validation.sanitizedNode) {
      if (streaming) return <Skeleton height={72} />;
      return (
        <Alert
          tone="warning"
          title="Unable to render UI protocol"
          description={
            evaluation.validation?.issues[0]?.message ??
            evaluation.parsed.error ??
            'Empty or invalid schema payload.'
          }
        />
      );
    }

    return (
      <ProtocolErrorBoundary onError={onError}>
        <ProtocolTreeStateContext.Provider value={{ state: treeState, setStateValue }}>
          {ctx.renderNode(
            evaluation.validation.sanitizedNode,
            evaluation.validation.sanitizedNode.id ?? 'mosaic-root',
          )}
        </ProtocolTreeStateContext.Provider>
      </ProtocolErrorBoundary>
    );
  };
}

/**
 * Lightweight Core Protocol Renderer (16 foundational primitives: Layout, Typography, Actions,
 * Feedback, StatCard) without heavy DataTable/Form/Agent chunks.
 */
export const MosaicCoreRenderer = createMosaicRenderer(coreProtocolPlugin);
