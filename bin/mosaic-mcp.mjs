#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function loadRegistry() {
  return JSON.parse(readFileSync(resolve(rootDir, 'mosaic.registry.json'), 'utf8'));
}

function readDocText(relPath) {
  const full = resolve(rootDir, relPath);
  return existsSync(full) ? readFileSync(full, 'utf8') : '';
}

export function listComponents({ query = '', kind, locale = 'en' } = {}) {
  const registry = loadRegistry();
  const q = query.trim().toLowerCase();
  const guideById = new Map(registry.components.map((c) => [c.id, c]));

  return registry.primitives
    .filter((p) => {
      if (kind && p.kind !== kind) return false;
      if (!q) return true;
      const g = p.guideId ? guideById.get(p.guideId) : undefined;
      const hay = `${p.name} ${p.sourcePath} ${p.description ?? ''} ${g?.[locale]?.summary ?? ''}`.toLowerCase();
      return hay.includes(q);
    })
    .map((p) => ({
      name: p.name,
      kind: p.kind,
      imports: p.imports,
      cssSlice: p.cssSlice,
      cliCommand: p.cliCommand,
      summary: (p.guideId ? guideById.get(p.guideId)?.[locale]?.summary : undefined) ?? p.description,
    }));
}

export function getComponentSpec({ name, locale = 'en' }) {
  if (!name || typeof name !== 'string') {
    throw new Error('Parameter "name" (string) is required.');
  }
  const registry = loadRegistry();
  const q = name.trim().toLowerCase();
  const guideById = new Map(registry.components.map((c) => [c.id, c]));

  const match =
    registry.primitives.find((p) => p.name.toLowerCase() === q) ??
    registry.primitives.find((p) => (p.guideId ?? '').toLowerCase() === q);

  if (!match) {
    const suggestions = registry.primitives
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 5)
      .map((p) => p.name);
    return {
      found: false,
      error: `Component "${name}" not found in mosaic.registry.json.`,
      suggestions,
    };
  }

  const guide = match.guideId ? guideById.get(match.guideId) : undefined;
  return {
    found: true,
    ...match,
    guide: guide ? guide[locale] ?? guide.en : undefined,
    previewImage: guide?.previewImage,
  };
}

export function searchTokens({ query = '' } = {}) {
  const registry = loadRegistry();
  const q = query.trim().toLowerCase();
  return (registry.tokens ?? []).filter(
    (t) =>
      !q ||
      t.name.toLowerCase().includes(q) ||
      String(t.light ?? '').toLowerCase().includes(q) ||
      String(t.dark ?? '').toLowerCase().includes(q),
  );
}

export function auditUiCode({ code, filename = 'Component.tsx' } = {}) {
  if (typeof code !== 'string') {
    throw new Error('Parameter "code" (string) is required.');
  }
  const issues = [];
  const isCss = filename.toLowerCase().endsWith('.css');

  if (/transition\s*:\s*all\b/i.test(code)) {
    issues.push({
      rule: 'no-transition-all',
      severity: 'error',
      message: 'Avoid "transition: all"; list explicit CSS properties instead.',
    });
  }

  if (isCss && (/#[0-9a-fA-F]{3,8}\b/.test(code) || /\brgba?\s*\(/i.test(code))) {
    issues.push({
      rule: 'semantic-tokens-only',
      severity: 'error',
      message: 'Hardcoded hex/rgb color literal detected in CSS. Consume variables from tokens.css.',
    });
  }

  if (!isCss) {
    if (/\b(?:window\.)?(?:confirm|alert)\s*\(/.test(code)) {
      issues.push({
        rule: 'use-mosaic-confirm',
        severity: 'error',
        message: 'Use useConfirm() or useToast() from @mosaic/ui instead of blocking browser confirm()/alert().',
      });
    }
    if (/<IconButton\b(?![^>]*aria-label)/s.test(code)) {
      issues.push({
        rule: 'icon-button-aria-label',
        severity: 'error',
        message: '<IconButton> requires an explicit aria-label prop.',
      });
    }
    if (/<button\b[\s\S]*?<button\b/i.test(code) && /<\/button>[\s\S]*?<\/button>/i.test(code)) {
      issues.push({
        rule: 'no-nested-buttons',
        severity: 'warning',
        message: 'Possible nested <button> detected; keep interactive controls as siblings or use Button asChild.',
      });
    }
    if (/\buse(State|Effect|Ref|Context)\b/.test(code) && !/^\s*['"]use client['"]/.test(code)) {
      issues.push({
        rule: 'rsc-use-client',
        severity: 'warning',
        message: "Interactive React hooks require a top-level 'use client'; directive for Next.js App Router/RSC.",
      });
    }
    if (/<Tooltip\b/.test(code) && /\bexport\s+(default\s+)?function\s+App\b/.test(code) && !/<TooltipProvider\b/.test(code)) {
      issues.push({
        rule: 'tooltip-provider-root',
        severity: 'warning',
        message: 'Wrap root App with <TooltipProvider> when rendering <Tooltip>.',
      });
    }
  }

  return {
    ok: issues.length === 0,
    filename,
    issueCount: issues.length,
    issues,
  };
}

const TOOLS = [
  {
    name: 'list_components',
    description: 'List @mosaic/ui components, hooks, imports, CSS slices, and summaries.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional filter substring.' },
        kind: { type: 'string', enum: ['component', 'hook', 'utility'] },
        locale: { type: 'string', enum: ['en', 'vi'], default: 'en' },
      },
    },
  },
  {
    name: 'get_component_spec',
    description: 'Get full TypeScript AST prop schema, defaults, inherits, usage rules, and JSX example for a @mosaic/ui component.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', description: 'Component or guide name (e.g. Button, DataTable, StreamingMessage).' },
        locale: { type: 'string', enum: ['en', 'vi'], default: 'en' },
      },
    },
  },
  {
    name: 'search_tokens',
    description: 'Search semantic CSS custom properties from src/styles/tokens.css (light & dark values).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Token substring (e.g. accent, danger, radius, surface).' },
      },
    },
  },
  {
    name: 'audit_ui_code',
    description: 'Audit TSX/CSS code against @mosaic/ui rules (tokens, transition:all, RSC use client, IconButton aria-label, confirm).',
    inputSchema: {
      type: 'object',
      required: ['code'],
      properties: {
        code: { type: 'string' },
        filename: { type: 'string', default: 'Component.tsx' },
      },
    },
  },
];

const RESOURCES = [
  { uri: 'mosaic://registry', name: 'Mosaic UI AST Registry v2', mimeType: 'application/json' },
  { uri: 'mosaic://agents', name: 'AGENTS.md Rules & Constraints', mimeType: 'text/markdown' },
  { uri: 'mosaic://llms', name: 'llms.txt Concise Component Index', mimeType: 'text/plain' },
];

export function handleRpcRequest(req) {
  if (!req || typeof req !== 'object' || !req.method) return null;
  const { id, method, params = {} } = req;

  if (method === 'notifications/initialized' || id === undefined) {
    return null;
  }

  try {
    if (method === 'initialize') {
      const registry = loadRegistry();
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          serverInfo: { name: 'mosaic-ui-mcp', version: registry.version },
          capabilities: { tools: {}, resources: {} },
        },
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
    }

    if (method === 'tools/call') {
      const toolName = params.name;
      const args = params.arguments ?? {};
      let payload;
      if (toolName === 'list_components') payload = listComponents(args);
      else if (toolName === 'get_component_spec') payload = getComponentSpec(args);
      else if (toolName === 'search_tokens') payload = searchTokens(args);
      else if (toolName === 'audit_ui_code') payload = auditUiCode(args);
      else {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        },
      };
    }

    if (method === 'resources/list') {
      return { jsonrpc: '2.0', id, result: { resources: RESOURCES } };
    }

    if (method === 'resources/read') {
      const uri = params.uri;
      let text;
      let mimeType = 'text/plain';
      if (uri === 'mosaic://registry') {
        text = readDocText('mosaic.registry.json');
        mimeType = 'application/json';
      } else if (uri === 'mosaic://agents') {
        text = readDocText('AGENTS.md');
        mimeType = 'text/markdown';
      } else if (uri === 'mosaic://llms') {
        text = readDocText('llms.txt');
      } else {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: `Unknown resource URI: ${uri}` },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: { contents: [{ uri, mimeType, text }] },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32000,
        message: err instanceof Error ? err.message : String(err),
      },
    };
  }
}

const isEntrypoint =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const parsed = JSON.parse(trimmed);
      const response = handleRpcRequest(parsed);
      if (response) {
        process.stdout.write(`${JSON.stringify(response)}\n`);
      }
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: err instanceof Error ? err.message : 'Parse error' },
        })}\n`,
      );
    }
  });
}
