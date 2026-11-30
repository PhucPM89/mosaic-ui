/**
 * Zero-dependency Live AG-UI SSE + A2UI NDJSON Reference Server for `mosaic-ui-react/protocol`.
 * Streams real `STATE_SNAPSHOT`, `mosaic:render` (`StatCard` + `BarList` + `ToolCallCard`),
 * and atomic RFC-6902 `STATE_DELTA` frames over HTTP SSE, plus accepts Human-in-the-Loop
 * `POST /api/action` callbacks.
 */
import { createServer } from 'node:http';

const INITIAL_TREE = {
  type: 'Stack',
  props: { gap: 16 },
  children: [
    { type: 'Heading', text: 'Live Agent Release Telemetry', props: { level: 2 } },
    {
      type: 'Grid',
      props: { columns: 2, gap: 12 },
      children: [
        {
          type: 'StatCard',
          props: {
            label: 'Deployment Status',
            value: { $bind: '/status' },
            delta: { $bind: '/delta' },
            trend: 'up',
          },
        },
        {
          type: 'StatCard',
          props: {
            label: 'P99 Latency',
            value: { $bind: '/p99' },
            delta: 'SLA < 100ms',
            trend: 'up',
          },
        },
      ],
    },
    {
      type: 'BarList',
      props: {
        items: [
          { id: 'us', label: 'US-East', value: 94, formattedValue: '94% healthy' },
          { id: 'eu', label: 'EU-West', value: 89, formattedValue: '89% healthy' },
          { id: 'ap', label: 'AP-South', value: 98, formattedValue: '98% healthy' },
        ],
      },
    },
    {
      type: 'ToolCallCard',
      id: 'promote-canary',
      props: {
        toolName: 'promote_canary_rollout',
        status: { $bind: '/toolStatus' },
        requiresApproval: true,
        argsJson: '{"region":"global","trafficPercent":100}',
      },
      action: { name: 'approve_rollout', setState: { '/status': 'Approved', '/toolStatus': 'completed' } },
    },
  ],
};

export function createAgentStreamServer() {
  const actions = [];

  const server = createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.url === '/api/stream' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });

      const send = (payload) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      };

      send({
        type: 'STATE_SNAPSHOT',
        snapshot: {
          status: 'Canary 25%',
          delta: '+12% req/s',
          p99: '46ms',
          toolStatus: 'queued',
        },
      });
      send({ type: 'mosaic:render', node: INITIAL_TREE, streaming: true });

      const t1 = setTimeout(() => {
        send({
          type: 'STATE_DELTA',
          delta: [
            { op: 'replace', path: '/status', value: 'Canary 50%' },
            { op: 'replace', path: '/p99', value: '38ms' },
          ],
        });
      }, 60);

      const t2 = setTimeout(() => {
        send({
          type: 'STATE_DELTA',
          delta: [
            { op: 'replace', path: '/status', value: 'Ready to Promote' },
            { op: 'replace', path: '/delta', value: '0 errors' },
          ],
        });
        res.write('data: [DONE]\n\n');
        res.end();
      }, 120);

      req.on('close', () => {
        clearTimeout(t1);
        clearTimeout(t2);
      });
      return;
    }

    if (req.url === '/api/action' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          actions.push(parsed);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, received: parsed, totalActions: actions.length }));
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Invalid JSON action payload' }));
        }
      });
      return;
    }

    res.statusCode = 404;
    res.end('Not found');
  });

  return { server, actions };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`) {
  const port = Number(process.env.PORT ?? 8787);
  const { server } = createAgentStreamServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`mosaic-ui-react Live Agent SSE server listening on http://127.0.0.1:${port}/api/stream`);
  });
}
