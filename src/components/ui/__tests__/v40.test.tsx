// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error ESM bin script verified directly in Vitest
import { handleRpcRequestAsync } from '../../../../bin/mosaic-mcp.mjs';
// @ts-expect-error ESM bin script verified directly in Vitest
import { closeVerifyBrowser } from '../../../../bin/verify-ui-live.mjs';

describe('v4.0 Agent-Verified UI Compiler — MCP verify_ui_live & W3C DTCG Token Compiler', () => {
  afterAll(async () => {
    await closeVerifyBrowser();
  });
  const root = process.cwd();
  const cli = resolve(root, 'bin/mosaic-ui.mjs');

  it('compiles W3C DTCG tokens to @layer CSS + Tailwind v4 @theme and rejects low-contrast brand overrides', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-tokens-v40-'));
    try {
      // 1. Validate official mosaic.tokens.json
      const checkOut = execFileSync(process.execPath, [cli, 'tokens', 'check'], {
        cwd: tmp,
        encoding: 'utf8',
      });
      expect(checkOut).toContain('PASS light: text-on-accent on accent');
      expect(checkOut).toContain('PASS dark: text-on-accent on accent');

      // 2. Build both @layer tokens.css and Tailwind v4 @theme bridge
      const outCss = join(tmp, 'styles/tokens.css');
      const outTw = join(tmp, 'styles/tailwind-theme.css');
      execFileSync(
        process.execPath,
        [cli, 'tokens', 'build', resolve(root, 'mosaic.tokens.json'), '--out-css', outCss, '--out-tailwind', outTw],
        { cwd: tmp, encoding: 'utf8' },
      );

      expect(existsSync(outCss)).toBe(true);
      expect(existsSync(outTw)).toBe(true);
      const cssText = readFileSync(outCss, 'utf8');
      const twText = readFileSync(outTw, 'utf8');
      expect(cssText).toContain('@layer mosaic.tokens');
      expect(cssText).toContain("[data-theme='dark']");
      expect(twText).toContain('@theme {');
      expect(twText).toContain('--color-mosaic-accent: var(--accent);');

      // 3. Reject a low-contrast brand token file (< 4.5:1)
      const badFile = join(tmp, 'bad.tokens.json');
      writeFileSync(
        badFile,
        JSON.stringify({
          color: {
            $type: 'color',
            accent: { $value: '#93c5fd', $extensions: { 'com.mosaic.cssVar': '--accent' } },
            'text-on-accent': { $value: '#ffffff', $extensions: { 'com.mosaic.cssVar': '--text-on-accent' } },
          },
        }),
      );
      expect(() =>
        execFileSync(process.execPath, [cli, 'tokens', 'check', badFile], { cwd: tmp, stdio: 'pipe' }),
      ).toThrow();
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('runs closed-loop MCP verify_ui_live in real Headless Chromium (passes valid UI and catches real WCAG violations)', async () => {
    // 1. Valid accessible Mosaic UI snippet in dark + rtl + 375px mobile
    const passResp = await handleRpcRequestAsync({
      jsonrpc: '2.0',
      id: 401,
      method: 'tools/call',
      params: {
        name: 'verify_ui_live',
        arguments: {
          surface: 'dark',
          dir: 'rtl',
          viewportWidth: 375,
          code: `import { Button, Field, TextField, Alert } from 'mosaic-ui-react';
export default function ValidScreen() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Alert tone="info" title="Ready to ship" />
      <Field label="Project Name"><TextField defaultValue="Mosaic" /></Field>
      <Button variant="primary">Publish</Button>
    </div>
  );
}`,
        },
      },
    });

    const passReport = JSON.parse(passResp.result.content[0].text);
    expect(passReport.ok).toBe(true);
    expect(passReport.violationCount).toBe(0);
    expect(passReport.overflowPx).toBe(0);
    expect(passReport.runtimeErrors).toEqual([]);

    // 2. Deliberately inaccessible snippet (unnamed button + low contrast)
    const failResp = await handleRpcRequestAsync({
      jsonrpc: '2.0',
      id: 402,
      method: 'tools/call',
      params: {
        name: 'verify_ui_live',
        arguments: {
          surface: 'light',
          code: `export default function BrokenScreen() {
  return (
    <div>
      <button type="button" />
      <p style={{ color: '#cccccc', backgroundColor: '#ffffff' }}>Unreadable contrast</p>
    </div>
  );
}`,
        },
      },
    });

    const failReport = JSON.parse(failResp.result.content[0].text);
    expect(failReport.ok).toBe(false);
    expect(failReport.warmBrowser).toBe(true);
    const ruleIds = failReport.violations.map((v: { id: string }) => v.id);
    expect(ruleIds).toEqual(expect.arrayContaining(['button-name', 'color-contrast']));

    // 3. Outbound network exfiltration attempt is blocked inside sandbox
    const netResp = await handleRpcRequestAsync({
      jsonrpc: '2.0',
      id: 403,
      method: 'tools/call',
      params: {
        name: 'verify_ui_live',
        arguments: {
          code: `export default function Probe() {
  return <img src="https://attacker.invalid/exfil.png" alt="blocked probe" />;
}`,
        },
      },
    });
    const netReport = JSON.parse(netResp.result.content[0].text);
    expect(netReport.blockedNetworkRequests).toContain('https://attacker.invalid/exfil.png');

    // 4. mosaic-ui-react/protocol/core + modular CSS slices resolve cleanly inside verify_ui_live
    const coreResp = await handleRpcRequestAsync({
      jsonrpc: '2.0',
      id: 404,
      method: 'tools/call',
      params: {
        name: 'verify_ui_live',
        arguments: {
          surface: 'dark',
          code: `import 'mosaic-ui-react/tokens.css';
import 'mosaic-ui-react/protocol.css';
import { McpCoreAppHost } from 'mosaic-ui-react/protocol/core';
export default function CoreWidget() {
  return (
    <McpCoreAppHost
      surface="dark"
      initialNode={{
        type: 'Stack',
        props: { gap: 10 },
        children: [
          { type: 'Heading', text: 'Core Protocol Live', props: { level: 2 } },
          { type: 'StatCard', props: { label: 'Gzip Core', value: '12 KB', trend: 'up' } },
          { type: 'Button', text: 'Acknowledge', action: { name: 'ack' } },
        ],
      }}
    />
  );
}`,
        },
      },
    });
    const coreReport = JSON.parse(coreResp.result.content[0].text);
    expect(coreReport.ok).toBe(true);
    expect(coreReport.violationCount).toBe(0);
    expect(coreReport.runtimeErrors).toEqual([]);

    // 5. Behavioural verify_ui_live assertions (focus restoration + console error detection)
    const behResp = await handleRpcRequestAsync({
      jsonrpc: '2.0',
      id: 405,
      method: 'tools/call',
      params: {
        name: 'verify_ui_live',
        arguments: {
          interactions: [
            { focus: '#open-btn' },
            { click: '#open-btn' },
            { press: 'Escape' },
            { waitMs: 240 },
          ],
          assertions: [
            { focusedSelector: '#open-btn' },
            { hiddenSelector: '[role="dialog"]' },
          ],
          code: `import { useState } from 'react';
import { Button, Dialog } from 'mosaic-ui-react';
export default function FocusRestoreCheck() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button id="open-btn" onClick={() => setOpen(true)}>Open Dialog</Button>
      <Dialog open={open} title="Confirm" onClose={() => setOpen(false)}>Body</Dialog>
    </div>
  );
}`,
        },
      },
    });
    const behReport = JSON.parse(behResp.result.content[0].text);
    expect(behReport.ok).toBe(true);
    expect(behReport.assertionFailures).toEqual([]);
  }, 30000);
});
