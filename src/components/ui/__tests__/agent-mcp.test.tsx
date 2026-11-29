import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Agent-Native AST Registry v2 & Stdio MCP Server', () => {
  it('emits typed AST props, defaults, examples, and semantic tokens in mosaic.registry.json', () => {
    const registry = JSON.parse(readFileSync(resolve(process.cwd(), 'mosaic.registry.json'), 'utf8'));
    expect(registry.$schema).toContain('registry.v2.json');
    expect(registry.totalAstPrimitives).toBeGreaterThanOrEqual(80);
    expect(Array.isArray(registry.tokens)).toBe(true);
    expect(registry.tokens.some((t: { name: string }) => t.name === '--accent')).toBe(true);

    const button = registry.primitives.find((p: { name: string }) => p.name === 'Button');
    expect(button).toBeDefined();
    expect(button.supportsRef).toBe(true);
    expect(button.cssSlice).toBe('styles/actions.css');
    expect(button.imports).toEqual(['@mosaic/ui', '@mosaic/ui/button']);
    expect(button.example).toContain('Publish release');
    const variantProp = button.props.find((p: { name: string }) => p.name === 'variant');
    expect(variantProp.type).toContain('"primary"');
    expect(variantProp.defaultValue).toBe("'primary'");

    const streaming = registry.primitives.find((p: { name: string }) => p.name === 'StreamingMessage');
    expect(streaming.props.find((p: { name: string }) => p.name === 'role').required).toBe(true);
  });

  it('serves MCP JSON-RPC tools and resources cleanly over stdio', () => {
    const mcpPath = resolve(process.cwd(), 'bin/mosaic-mcp.mjs');
    const requests = [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'get_component_spec', arguments: { name: 'DataTable', locale: 'vi' } },
      },
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'audit_ui_code',
          arguments: {
            filename: 'Broken.tsx',
            code: `export function Broken() { return <IconButton onClick={() => confirm('go?')} />; }`,
          },
        },
      },
      {
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'audit_ui_code',
          arguments: {
            filename: 'Bad.css',
            code: `.x { color: #ff0000; transition: all 0.2s; }`,
          },
        },
      },
    ];

    const stdout = execFileSync(process.execPath, [mcpPath], {
      input: `${requests.map((r) => JSON.stringify(r)).join('\n')}\n`,
      encoding: 'utf8',
    });

    const responses = stdout
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line));

    expect(responses).toHaveLength(5);
    expect(responses[0].result.serverInfo.name).toBe('mosaic-ui-mcp');
    expect(responses[1].result.tools.map((t: { name: string }) => t.name)).toEqual([
      'list_components',
      'get_component_spec',
      'search_tokens',
      'audit_ui_code',
    ]);

    const dtSpec = JSON.parse(responses[2].result.content[0].text);
    expect(dtSpec.found).toBe(true);
    expect(dtSpec.cssSlice).toBe('styles/data.css');
    expect(dtSpec.guide.whenToUse).toBeTruthy();

    const tsxAudit = JSON.parse(responses[3].result.content[0].text);
    expect(tsxAudit.ok).toBe(false);
    expect(tsxAudit.issues.map((i: { rule: string }) => i.rule)).toEqual(
      expect.arrayContaining(['use-mosaic-confirm', 'icon-button-aria-label']),
    );

    const cssAudit = JSON.parse(responses[4].result.content[0].text);
    expect(cssAudit.ok).toBe(false);
    expect(cssAudit.issues.map((i: { rule: string }) => i.rule)).toEqual(
      expect.arrayContaining(['no-transition-all', 'semantic-tokens-only']),
    );
  });
});
