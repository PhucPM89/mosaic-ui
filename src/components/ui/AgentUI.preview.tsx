'use client';
import { useState } from 'react';
import { StreamingMessage, ToolCallCard, type ToolCallStatus } from './AgentUI';

/**
 * Colocated zero-server IDE preview story (`*.preview.tsx` convention).
 * Open this file or `AgentUI.tsx` and press Ctrl+Shift+M to interact live with zero dev server.
 */
export default function AgentUIPreview() {
  const [status, setStatus] = useState<ToolCallStatus>('queued');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', maxWidth: 680 }}>
      <ToolCallCard
        toolName="audit_ui_code"
        status={status}
        requiresApproval={status === 'queued'}
        durationMs={status === 'completed' ? 42 : undefined}
        argsJson={JSON.stringify({ filename: 'Button.tsx', rules: ['semantic-tokens', 'rsc'] }, null, 2)}
        outputText={status === 'completed' ? 'OK: 0 violations found' : status === 'failed' ? 'Rejected by reviewer' : undefined}
        onApprove={() => setStatus('completed')}
        onReject={() => setStatus('failed')}
      />
      <StreamingMessage
        role="assistant"
        streaming={status === 'running'}
        reasoning="Validated @layer mosaic.components isolation and semantic token references across styles/actions.css."
        content={
          status === 'completed'
            ? 'Audit approved. All Mosaic UI accessibility and token checks passed.'
            : status === 'failed'
            ? 'Tool execution was rejected. Awaiting revised instructions.'
            : 'Waiting for human-in-the-loop approval before running audit_ui_code.'
        }
        citations={[
          { label: 'AgentUI.tsx' },
          { label: 'tokens.css' },
        ]}
      />
    </div>
  );
}
