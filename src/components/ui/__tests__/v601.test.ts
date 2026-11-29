// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('v6.0.1 — Starter Kit integrity, CLI protocol distribution & zero-build MCP', () => {
  const root = process.cwd();
  const cli = resolve(root, 'bin/mosaic-ui.mjs');

  it('lists and copy-owns the protocol barrel directory (`mosaic-ui add protocol`)', () => {
    const listOut = execFileSync(process.execPath, [cli, 'list'], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(listOut).toContain('  - protocol');

    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-cli-protocol-'));
    try {
      execFileSync(process.execPath, [cli, 'add', 'protocol', '--dest', 'components/ui'], {
        cwd: tmp,
        stdio: 'pipe',
      });
      expect(existsSync(join(tmp, 'components/ui/protocol/index.ts'))).toBe(true);
      expect(existsSync(join(tmp, 'components/ui/protocol/schema.ts'))).toBe(true);
      expect(existsSync(join(tmp, 'components/ui/protocol/MosaicRenderer.tsx'))).toBe(true);
      expect(existsSync(join(tmp, 'components/ui/protocol/McpAppHost.tsx'))).toBe(true);
      expect(existsSync(join(tmp, 'components/ui/styles/productivity.css'))).toBe(true);

      // Diff against upstream must report 0 drift immediately after copy
      const diffOut = execFileSync(process.execPath, [cli, 'diff', 'protocol', '--dest', 'components/ui', '--check'], {
        cwd: tmp,
        encoding: 'utf8',
      });
      expect(diffOut).toContain('0 modified, 0 missing');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
