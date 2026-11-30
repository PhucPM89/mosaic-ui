import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildLivePreviewPayload } from '../../../../tools/vscode-mosaic/src/compiler';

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
    expect(button.imports).toEqual(['mosaic-ui-react', 'mosaic-ui-react/button', 'mosaic-ui-react/actions']);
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
      'validate_theme_contrast',
      'compose_screen',
      'verify_ui_live',
      'validate_ui_protocol',
      'get_llm_schema',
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

  it('supports universal consumer standalone mode, *.preview.tsx stories, and catalog mode in VS Code compiler', () => {
    const root = process.cwd();

    // 1. Colocated *.preview.tsx story detection
    const storyPayload = buildLivePreviewPayload(root, resolve(root, 'src/components/ui/AgentUI.tsx'));
    expect(storyPayload.mode).toBe('story');
    expect(storyPayload.entryModule).toBe('src/components/ui/AgentUI.preview.tsx');
    expect(storyPayload.compileError).toBeNull();
    expect(Object.keys(storyPayload.modules).length).toBeLessThan(25);

    // 2. Catalog mode inside mosaic-ui repo
    const catalogPayload = buildLivePreviewPayload(root, resolve(root, 'src/components/ui/Button.tsx'));
    expect(catalogPayload.mode).toBe('catalog');
    expect(catalogPayload.hasCatalog).toBe(true);
    expect(catalogPayload.activeCatalogId).toBe('button');
    expect(catalogPayload.compileError).toBeNull();

    // 3. Consumer repo simulation (ZERO src/workbench/ folder!)
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-consumer-'));
    try {
      const cli = resolve(root, 'bin/mosaic-ui.mjs');
      execFileSync(process.execPath, [cli, 'add', 'Button', '--dest', join(tmp, 'src/components/ui')]);

      const consumerBtn = join(tmp, 'src/components/ui/Button.tsx');
      const consumerPayload = buildLivePreviewPayload(tmp, consumerBtn);

      expect(consumerPayload.mode).toBe('standalone');
      expect(consumerPayload.hasCatalog).toBe(false);
      expect(consumerPayload.compileError).toBeNull();
      expect(consumerPayload.tokensCss).toContain('--accent');
      expect(consumerPayload.uiCss).toContain('.ui-btn--primary');
      expect(Object.keys(consumerPayload.modules).length).toBeLessThan(12);

      const buttonMeta = consumerPayload.exportedComponents.find((c) => c.name === 'Button');
      expect(buttonMeta).toBeDefined();
      expect(buttonMeta?.knobs.find((k) => k.name === 'variant')?.control).toBe('select');
      expect(buttonMeta?.knobs.find((k) => k.name === 'loading')?.control).toBe('boolean');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
