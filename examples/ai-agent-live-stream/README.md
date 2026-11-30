# `mosaic-ui-react` Live Agent SSE Showcase

Minimal, zero-dependency end-to-end reference showing how to stream live **AG-UI SSE** (`STATE_SNAPSHOT`, atomic RFC-6902 `STATE_DELTA`) + **`mosaic:render`** (`StatCard`, `BarList`, `ToolCallCard`) directly into React using `createProtocolSession`, `connectProtocolStream`, `useProtocolSession`, and `<MosaicRenderer>`.

## 1. Start the Zero-Dependency SSE Agent Server

```sh
node examples/ai-agent-live-stream/server.mjs
# Listens on http://127.0.0.1:8787/api/stream and POST /api/action
```

## 2. Connect in React (15 Lines, Zero Glue Code)

```tsx
'use client';
import 'mosaic-ui-react/styles.css';
import { useEffect, useMemo } from 'react';
import {
  connectProtocolStream,
  createProtocolSession,
} from 'mosaic-ui-react/protocol/engine';
import { useProtocolSession } from 'mosaic-ui-react/protocol/host';
import { MosaicRenderer } from 'mosaic-ui-react/protocol';

export function LiveAgentPanel() {
  const session = useMemo(() => createProtocolSession(), []);
  const snap = useProtocolSession(session);

  useEffect(() => {
    const ac = new AbortController();
    fetch('http://127.0.0.1:8787/api/stream', { signal: ac.signal })
      .then((res) => (res.body ? connectProtocolStream(session, res.body, { signal: ac.signal }) : null))
      .catch(() => {});
    return () => ac.abort();
  }, [session]);

  return (
    <MosaicRenderer
      node={snap.node}
      store={session.store}
      streaming={snap.streaming}
      onAction={(event) => {
        void fetch('http://127.0.0.1:8787/api/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
        });
      }}
    />
  );
}
```
