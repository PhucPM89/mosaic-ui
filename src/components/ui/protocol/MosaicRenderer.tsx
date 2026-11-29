'use client';
import { Component, useMemo, type ErrorInfo, type ReactNode } from 'react';
import { Button, CopyButton, type ButtonProps } from '../Button';
import { Alert, Banner, type FeedbackTone } from '../Feedback';
import { Progress, Skeleton } from '../Disclosure';
import { Tag } from '../Avatar';
import {
  CodeBlock,
  StatCard,
  Timeline,
  type TimelineEntry,
} from '../DataVisualization';
import { Divider, EmptyState, Grid, Stack } from '../Layout';
import { Blockquote, Heading, Kbd, Text } from '../Typography';
import { DiffViewer, type DiffLine } from '../Productivity';
import {
  StreamingMessage,
  ToolCallCard,
  type CitationItem,
  type ToolCallStatus,
} from '../AgentUI';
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
  maxDepth?: number;
  maxNodes?: number;
}

class ProtocolErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Error captured into accessible Alert fallback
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

function renderValidatedNode(
  node: MosaicUiNode,
  key: string,
  onAction?: (event: MosaicActionEvent) => void,
): ReactNode {
  const p = node.props ?? {};
  const emit = (actionName: string, extraPayload?: Record<string, unknown>) => {
    onAction?.({
      action: actionName,
      component: node.type,
      nodeId: node.id,
      payload: { ...(node.action?.payload ?? {}), ...(extraPayload ?? {}) },
    });
  };
  const renderedChildren = node.children?.map((c, idx) =>
    renderValidatedNode(c, c.id ?? `${key}-${idx}`, onAction),
  );
  const childOrText =
    renderedChildren && renderedChildren.length > 0 ? renderedChildren : node.text;

  switch (node.type) {
    case 'Stack':
      return (
        <Stack
          key={key}
          direction={p.direction === 'horizontal' ? 'horizontal' : 'vertical'}
          gap={typeof p.gap === 'number' ? p.gap : 12}
          wrap={Boolean(p.wrap)}
        >
          {childOrText}
        </Stack>
      );
    case 'Grid':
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
          {childOrText}
        </Grid>
      );
    case 'Divider':
      return (
        <Divider
          key={key}
          orientation={p.orientation === 'vertical' ? 'vertical' : 'horizontal'}
          label={typeof p.label === 'string' ? p.label : undefined}
        />
      );
    case 'EmptyState':
      return (
        <EmptyState
          key={key}
          title={String(p.title ?? node.text ?? 'Empty')}
          description={typeof p.description === 'string' ? p.description : undefined}
        />
      );
    case 'Heading': {
      const lvl = p.level === 1 || p.level === 2 || p.level === 3 ? p.level : 2;
      return (
        <Heading key={key} level={lvl}>
          {childOrText}
        </Heading>
      );
    }
    case 'Text':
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
          {childOrText}
        </Text>
      );
    case 'Kbd':
      return <Kbd key={key}>{childOrText}</Kbd>;
    case 'Blockquote':
      return (
        <Blockquote
          key={key}
          cite={typeof p.cite === 'string' ? p.cite : undefined}
        >
          {childOrText}
        </Blockquote>
      );
    case 'Button':
      return (
        <Button
          key={key}
          variant={(p.variant as ButtonProps['variant']) ?? 'primary'}
          size={(p.size as ButtonProps['size']) ?? 'md'}
          disabled={Boolean(p.disabled)}
          loading={Boolean(p.loading)}
          onClick={() => emit(node.action?.name ?? 'click')}
        >
          {node.text ?? String(p.label ?? 'Action')}
        </Button>
      );
    case 'CopyButton':
      return (
        <CopyButton
          key={key}
          value={String(p.value ?? node.text ?? '')}
          label={typeof p.label === 'string' ? p.label : undefined}
          size={(p.size as ButtonProps['size']) ?? 'sm'}
        />
      );
    case 'Alert':
      return (
        <Alert
          key={key}
          tone={(p.tone as FeedbackTone) ?? 'info'}
          title={String(p.title ?? node.text ?? 'Notice')}
          description={typeof p.description === 'string' ? p.description : undefined}
        />
      );
    case 'Banner':
      return (
        <Banner
          key={key}
          tone={(p.tone as FeedbackTone) ?? 'info'}
          message={String(p.message ?? node.text ?? '')}
        />
      );
    case 'Progress':
      return (
        <Progress
          key={key}
          label={String(p.label ?? 'Progress')}
          value={typeof p.value === 'number' ? p.value : 0}
        />
      );
    case 'Skeleton':
      return (
        <Skeleton
          key={key}
          height={typeof p.height === 'number' ? p.height : 24}
        />
      );
    case 'Tag':
      return (
        <Tag
          key={key}
          label={String(p.label ?? node.text ?? '')}
          onRemove={node.action ? () => emit(node.action!.name) : undefined}
        />
      );
    case 'StatCard':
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
    case 'CodeBlock':
      return (
        <CodeBlock
          key={key}
          code={String(p.code ?? node.text ?? '')}
          filename={typeof p.filename === 'string' ? p.filename : undefined}
        />
      );
    case 'Timeline':
      return (
        <Timeline
          key={key}
          entries={
            Array.isArray(p.entries) ? (p.entries as TimelineEntry[]) : []
          }
        />
      );
    case 'StreamingMessage':
      return (
        <StreamingMessage
          key={key}
          role={p.role === 'user' ? 'user' : 'assistant'}
          content={String(p.content ?? node.text ?? '')}
          streaming={Boolean(p.streaming)}
          reasoning={typeof p.reasoning === 'string' ? p.reasoning : undefined}
          citations={
            Array.isArray(p.citations) ? (p.citations as CitationItem[]) : undefined
          }
          markdown={p.markdown !== false}
        />
      );
    case 'ToolCallCard':
      return (
        <ToolCallCard
          key={key}
          toolName={String(p.toolName ?? 'tool')}
          status={(p.status as ToolCallStatus) ?? 'queued'}
          durationMs={typeof p.durationMs === 'number' ? p.durationMs : undefined}
          argsJson={typeof p.argsJson === 'string' ? p.argsJson : undefined}
          outputText={typeof p.outputText === 'string' ? p.outputText : undefined}
          requiresApproval={Boolean(p.requiresApproval)}
          onApprove={
            onAction ? () => emit(node.action?.name ?? 'approve', { decision: 'approve' }) : undefined
          }
          onReject={
            onAction ? () => emit(node.action?.name ?? 'reject', { decision: 'reject' }) : undefined
          }
        />
      );
    case 'DiffViewer':
      return (
        <DiffViewer
          key={key}
          filename={String(p.filename ?? 'patch.ts')}
          viewMode={p.viewMode === 'split' ? 'split' : 'unified'}
          lines={Array.isArray(p.lines) ? (p.lines as DiffLine[]) : []}
          onAcceptHunk={
            onAction ? () => emit(node.action?.name ?? 'accept_hunk', { decision: 'accept' }) : undefined
          }
          onRejectHunk={
            onAction ? () => emit(node.action?.name ?? 'reject_hunk', { decision: 'reject' }) : undefined
          }
        />
      );
    default:
      return null;
  }
}

/**
 * Sandboxed Generative UI Renderer consuming validated or mid-stream JSON protocol trees.
 */
export function MosaicRenderer({
  node,
  partialJson,
  streaming = false,
  onAction,
  maxDepth = 12,
  maxNodes = 250,
}: MosaicRendererProps) {
  const evaluation = useMemo(() => {
    if (partialJson !== undefined) {
      const parsed = parseStreamingUiJson(partialJson);
      if (!parsed.node) {
        return { parsed, validation: null };
      }
      return {
        parsed,
        validation: validateUiProtocol(parsed.node, { maxDepth, maxNodes }),
      };
    }
    if (!node) {
      return { parsed: { node: null, complete: false, repaired: false }, validation: null };
    }
    return {
      parsed: { node, complete: true, repaired: false },
      validation: validateUiProtocol(node, { maxDepth, maxNodes }),
    };
  }, [maxDepth, maxNodes, node, partialJson]);

  if (!evaluation.validation || !evaluation.validation.sanitizedNode) {
    if (streaming) {
      return <Skeleton height={72} />;
    }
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
    <ProtocolErrorBoundary>
      {renderValidatedNode(
        evaluation.validation.sanitizedNode,
        evaluation.validation.sanitizedNode.id ?? 'mosaic-root',
        onAction,
      )}
    </ProtocolErrorBoundary>
  );
}
