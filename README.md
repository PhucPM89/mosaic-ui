<div align="center">

**English** · [Tiếng Việt](README.vi.md)

# Mosaic UI

---

**The React UI library built for both developers and AI agents.**

**Let LLMs stream real interactive UI from JSON — and let coding agents verify UI in real Chromium before shipping.**

<p>
  <a href="https://www.npmjs.com/package/mosaic-ui-react"><img src="https://img.shields.io/npm/v/mosaic-ui-react?style=flat-square&label=npm&color=E11D48" alt="npm version" /></a>
  <a href="https://github.com/PhucPM89/mosaic-ui/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/PhucPM89/mosaic-ui/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" /></a>
  <a href="#give-your-coding-agent-eyes-mcp-server"><img src="https://img.shields.io/badge/MCP-9_tools-6366F1?style=flat-square" alt="MCP 9 Tools" /></a>
  <a href="#verified-benchmarks--gates"><img src="https://img.shields.io/badge/React-18_%26_19-0EA5E9?style=flat-square" alt="React 18 and 19" /></a>
  <a href="#verified-benchmarks--gates"><img src="https://img.shields.io/badge/WCAG_AA-0_violations-059669?style=flat-square" alt="WCAG AA 0 violations" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-F59E0B?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <a href="https://phucpm89.github.io/mosaic-ui/"><strong>Live Playground</strong></a> ·
  <a href="docs/COMPONENTS.md"><strong>Components (135)</strong></a> ·
  <a href="docs/BENCHMARKS.md"><strong>Benchmarks</strong></a> ·
  <a href="https://github.com/PhucPM89/mosaic-ui/releases"><strong>Releases</strong></a>
</p>

<p>
  <a href="#what-problem-does-mosaic-ui-solve">The Problem</a> ·
  <a href="#try-it-in-30-seconds">30s Quick Start</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#give-your-coding-agent-eyes-mcp-server">MCP Verifier</a> ·
  <a href="#showcases">Showcases</a> ·
  <a href="#verified-benchmarks--gates">Benchmarks</a> ·
  <a href="#faq">FAQ</a>
</p>

<p>
  <code>npx mosaic-ui-react add button</code> &nbsp;·&nbsp; <code>npx -y -p mosaic-ui-react mosaic-ui-mcp</code>
</p>

<br />

<a href="https://phucpm89.github.io/mosaic-ui/">
  <img src="docs/assets/demo-protocol.gif" alt="Mosaic UI Protocol & Agent Sandbox live demo — streaming JSON repair, AG-UI STATE_DELTA reactive approval, and bounded Gemini schema compilation" width="100%" />
</a>

</div>

<br />

## What Problem Does Mosaic UI Solve?

Building modern AI web apps runs into **three painful walls**:

1. **AI chatbots shouldn't only reply in walls of Markdown** — users need real tables, KPI cards, approval buttons, and forms. Yet letting an LLM generate raw HTML/JS is a security risk (XSS) and breaks mid-stream when JSON is incomplete.
2. **Coding agents (Cursor, Claude Code, Antigravity) write UI "blind"** — they hallucinate props, break dark-mode contrast, and miss mobile/keyboard bugs, forcing you into 5 rounds of manual screenshot debugging.
3. **UI libraries force a bad trade-off** — install a rigid NPM package that's hard to customize, *or* copy-paste components (shadcn-style) and lose the ability to pull upstream fixes once you edit them.

**Mosaic UI solves all three in one zero-runtime React 18/19 system:**

| Pain Point | Typical Setup | With Mosaic UI |
|---|---|---|
| **LLM-Generated UI** | Walls of Markdown text, or unsafe HTML/`eval()` | Stream pure JSON -> **35 interactive React components** with live partial-JSON repair and zero `eval()` |
| **Coding Agent Blindness** | Agent guesses props & never checks the rendered screen | Built-in **MCP Server** compiles & audits generated UI in **real Headless Chromium** (`axe-core`, contrast, RTL, 375px mobile) before replying |
| **NPM vs. Copy-Own** | Rigid black-box package *or* un-upgradeable copy-paste | Use **16 tree-shaken NPM subpaths** *or* copy source via `npx mosaic-ui-react add` with **Git-style 3-way `update --merge`** |
| **Tailwind v4 Conflicts** | `!important` CSS specificity battles | Native CSS `@layer` — Tailwind v4 utilities always win cleanly |
| **AI App Components** | Build chat streams, tool approvals & IME inputs from scratch | Ships production `StreamingMessage`, `ToolCallCard`, `PromptComposer` (IME-safe), virtualized `DataTable` & `BarList` |

---

## Try It in 30 Seconds

### 1. Stream Live Interactive UI from an AI Agent (15 Lines)

Run the zero-dependency live SSE server included in this repo:

```sh
node examples/ai-agent-live-stream/server.mjs
```

Render the live stream directly in React (updates KPI cards, charts, and approval controls in real time):

```tsx
import { useEffect, useMemo } from 'react';
import { createProtocolSession, connectProtocolStream } from 'mosaic-ui-react/protocol/engine';
import { useProtocolSession } from 'mosaic-ui-react/protocol/host';
import { MosaicRenderer } from 'mosaic-ui-react/protocol';

export function LiveAgentPanel() {
  const session = useMemo(() => createProtocolSession(), []);
  const { node, streaming } = useProtocolSession(session);

  useEffect(() => {
    const controller = new AbortController();
    fetch('http://127.0.0.1:8787/api/stream', { signal: controller.signal }).then((res) =>
      res.body ? connectProtocolStream(session, res.body, { signal: controller.signal }) : null,
    );
    return () => controller.abort();
  }, [session]);

  return <MosaicRenderer node={node} store={session.store} streaming={streaming} />;
}
```

> Full walkthrough: [examples/ai-agent-live-stream/README.md](examples/ai-agent-live-stream/README.md) · Starter app: [examples/vite-ai-workspace/README.md](examples/vite-ai-workspace/README.md)

### 2. Give Your Coding Agent Real Browser Verification (MCP)

Add one entry to `.vscode/mcp.json`, Cursor, Claude Code, or Antigravity:

```json
{
  "mcpServers": {
    "mosaic-ui": {
      "command": "npx",
      "args": ["-y", "-p", "mosaic-ui-react", "mosaic-ui-mcp"]
    }
  }
}
```

Now your agent can inspect real component specs (`get_component_spec`), compile OpenAI/Gemini JSON schemas (`get_llm_schema`), audit TSX statically (`audit_ui_code`), and verify rendered UI in **real Chromium** (`verify_ui_live`).

### 3. Use as a Normal React UI Library (Copy-Own CLI or NPM)

```sh
# Option A: Copy source directly into your repo (with safe 3-way merge upgrades)
npx mosaic-ui-react init
npx mosaic-ui-react add button field select dialog agent-ui
npx mosaic-ui-react update --merge
```

```tsx
// Option B: Import tree-shaken NPM subpaths (zero CSS-in-JS runtime)
import 'mosaic-ui-react/styles.css'; // or modular mosaic-ui-react/actions.css, mosaic-ui-react/agent.css
import { Button } from 'mosaic-ui-react/actions';
import { Field, Select, TextField } from 'mosaic-ui-react/inputs';
import { Dialog, TooltipProvider, ConfirmProvider } from 'mosaic-ui-react/overlays';
import { DataTable, StatCard } from 'mosaic-ui-react/data';
import { StreamingMessage, ToolCallCard, PromptComposer } from 'mosaic-ui-react/agent';
```

---

## How It Works

```text
  Any LLM or AI Agent (OpenAI · Gemini · Anthropic · MCP Tool)
        │  1. Uses a compact schema from compileLlmProtocolSchema() (16.37 KB for all 35 nodes)
        ▼
  Any Streaming Transport (HTTP SSE · NDJSON · postMessage · <iframe sandbox="allow-scripts">)
        │  2. Speaks native JSON, MCP Apps SEP-1865, AG-UI, or A2UI
        ▼
  mosaic-ui-react/protocol/engine   [15.65 KB gzip · 0 KB React · Node / Edge / Browser]
        │  3. Repairs incomplete JSON mid-stream, validates AST, applies atomic state patches
        ▼
  mosaic-ui-react/protocol   [35 validated React components · zero eval()]
        │  4. Renders interactive forms, tables, charts & conditional actions ($bind / visibleWhen)
        ▼
  MCP Verifier (`verify_ui_live`)   [Headless Chromium · axe-core · Contrast · RTL · 375px Mobile]
```

---

## Showcases

| Showcase | Live Preview | What's Inside |
|---|---|---|
| **AI Agent & Chat UI** | <img src="docs/previews/productivity-ai.png" alt="AI Agent UI components" width="320" /> | `StreamingMessage` (incremental Markdown), `ToolCallCard` (Approve/Reject HITL), IME-safe `PromptComposer`, `Timeline` |
| **Operations Console** | <img src="docs/previews/recipe-operations.png" alt="Operations Console Recipe" width="320" /> | Virtualized `DataTable` (resizable & RTL-sticky columns), `StatCard`, `BarList`, filter bars, and drawers |
| **Enterprise Workspace** | <img src="docs/previews/recipe-workspace.png" alt="Enterprise Workspace Recipe" width="320" /> | Compound `Dialog.*` / `Tabs.*`, `CommandPalette`, RTL `TreeView` with roving `tabIndex`, `ResizableSplit` |

### Zero-Server Preview Tools

- **VS Code / Cursor / Antigravity Live Preview (`.vsix`)**: Preview any component or `*.preview.tsx` story right inside your IDE with `Light | Dark`, `LTR | RTL`, `VI | EN`, and live JSON knobs (`Ctrl+Shift+M`) — download `mosaic-ui-preview-9.0.0.vsix` from [Releases](https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0).
- **Single-File Offline Workbench**: Open `workbench-offline.html` via `file://` in any browser with zero dev server (`npm run build:offline` or download from [Releases](https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0)).

---

## Architecture Deep Dive (Under the Hood)

### 3-Tier Generative UI Protocol

Pay only for the layer you actually run:

| Entrypoint | Gzip Size | React Required | Built For |
|---|---:|:---:|---|
| `mosaic-ui-react/protocol/engine` | **`15.65 KB`** | No (`0 KB`) | Backends, Edge workers & CLIs — partial JSON repair, AST validation, atomic RFC-6902 state deltas, `createProtocolSession`, `connectProtocolStream`, `compileLlmProtocolSchema`, A2UI/AG-UI/SEP-1865 adapters |
| `mosaic-ui-react/protocol/core` | **`25.45 KB`** | Yes | Lightweight React renderer (`MosaicCoreRenderer`) synced to `createProtocolStore` via `useSyncExternalStore` |
| `mosaic-ui-react/protocol/host` | **`25.29 KB`** | Yes | Sandboxed iframe host (`McpCoreAppHost`, `useProtocolSession`) — full MCP Apps SEP-1865 (`ui/initialize`, `tool-input`, `resource-teardown`, CSS variable bridge, bidirectional `tools/call`, `ResizeObserver`) |
| `mosaic-ui-react/protocol` | **`58.06 KB`** | Yes | Complete **35-node** renderer (`DataTable`, `BarList`, `ToolCallCard`, `StreamingMessage`, `ProtocolForm`, etc.) + `McpAppHost` |

### Compact LLM Schema Compiler (`compileLlmProtocolSchema`)

Stop hitting provider schema-depth and token limits:

```ts
import { compileLlmProtocolSchema } from 'mosaic-ui-react/protocol/engine';

// OpenAI Structured Outputs Strict Mode ({ root } envelope, strict enum, structured entries)
const openaiSchema = compileLlmProtocolSchema({ mode: 'openai-strict', maxDepth: 4 });

// Google Gemini (bounded flat schema — 16.37 KB for all 35 nodes, 10.96 KB for 16 nodes)
const geminiSchema = compileLlmProtocolSchema({ mode: 'gemini' });
```

### Give Your Coding Agent Eyes (MCP Server)

`npx -y -p mosaic-ui-react mosaic-ui-mcp` exposes **9 tools** and **6 resources** ([.vscode/mcp.json](.vscode/mcp.json)):

- **Discovery**: `list_components`, `get_component_spec`, `search_tokens`
- **Audit & Schema**: `audit_ui_code` (TypeScript AST), `validate_theme_contrast`, `validate_ui_protocol`, `get_llm_schema`, `compose_screen`
- **Live Browser Gate**: `verify_ui_live` (bundles TSX and runs `axe-core` + contrast + RTL + mobile checks in real Headless Chromium)
- **Resources**: `mosaic://registry/index`, `mosaic://registry`, `mosaic://protocol-schema`, `mosaic://tokens`, `mosaic://agents`, `mosaic://llms`

Machine-readable context files included in the package: [AGENTS.md](AGENTS.md) · [.agents/skills/mosaic-ui/SKILL.md](.agents/skills/mosaic-ui/SKILL.md) · [llms.txt](llms.txt) · [mosaic.registry.json](mosaic.registry.json) · [mosaic.protocol.schema.json](mosaic.protocol.schema.json) · [mosaic.tokens.json](mosaic.tokens.json).

---

## Verified Benchmarks & Gates

Every release is empirically verified before tagging ([docs/BENCHMARKS.md](docs/BENCHMARKS.md)):

| Verification Gate | Verified `v9.0.0` Result |
|---|---|
| **Vitest Suite** (`npm test`) | **23/23 files · 150/150 tests PASS** (DOM, Ajv Draft-2020-12, live HTTP SSE, CLI, MCP Chromium) |
| **Real-Browser WCAG AA** (`verify:browser`) | **56 static + 14 open-overlay Portals + Protocol Sandbox (Light & Dark) — `0` violations** |
| **Sandboxed Iframe E2E** (`verify:iframe`) | `<iframe sandbox="allow-scripts">` opaque origin · SEP-1865 + `ResizeObserver` + AG-UI delta **PASS** |
| **Visual Pixel Regression** (`verify:visual`) | **18/18 golden surfaces (`win32`) · `0%` pixel diff** |
| **Architecture Guard** (`verify:arch`) | `0` hardcoded colors · `0` `transition: all` · `0` physical RTL CSS · `0` z-index literals · RSC `"use client"` OK |
| **Consumer Smoke** (`verify:smoke`) | **10/10 PASS** — packed tarball (`354.4 KB`, `0` test leaks), 16 ESM subpaths SSR, Tailwind v4 `@tailwindcss/vite`, starter kit |
| **React 18 & 19 Parity** | Real SSR `renderToString` + Chromium E2E verified on **React `18.3.1` & `19.1.0`** |
| **Tree-Shaken Gzip Sizes** (`verify:size`) | `Form` **3.54 KB** · `Button` **5.33 KB** · `primitives` **7.58 KB** · `agent` **9.95 KB** · `data-table` **13.81 KB** · `styles.css` **9.53 KB** |

---

## FAQ

<details>
<summary><strong>How is Mosaic UI different from shadcn/ui?</strong></summary>

Two big ways:
1. **Upgrades don't break your edits:** Copy-owned components are tracked in `mosaic.lock.json`, so `npx mosaic-ui-react update --merge` runs a Git-style 3-way merge (or you can install via 16 tree-shaken NPM subpaths instead).
2. **Built for AI Agents end-to-end:** Ships a zero-`eval()` Generative UI JSON protocol (35 nodes + OpenAI/Gemini schema compiler + SSE/AG-UI/SEP-1865/A2UI) and a real Chromium MCP verifier (`verify_ui_live`).

</details>

<details>
<summary><strong>Does it conflict with Tailwind CSS v4?</strong></summary>

No. All CSS lives inside `@layer mosaic.base, mosaic.tokens, mosaic.components`, so Tailwind v4 `@layer utilities` always wins with zero `!important` hacks. You can also compile W3C tokens directly to Tailwind v4 `@theme` with `npx mosaic-ui-react tokens build`.

</details>

<details>
<summary><strong>Can I run the Generative UI protocol on a Node/Edge backend without React?</strong></summary>

Yes. Import from `mosaic-ui-react/protocol/engine` (`15.65 KB` gzip, `0 KB` React) for schema compilation, partial JSON repair, AST validation, RFC-6902 state deltas, and stream sessions.

</details>

<details>
<summary><strong>Does it support both React 18 and React 19 (Next.js App Router / RSC)?</strong></summary>

Yes. All interactive primitives use React 18/19 `forwardRef`, carry top-level `'use client';` directives, pass pure-Node SSR across all 16 ESM subpaths, and are tested end-to-end on both **React `18.3.1`** and **React `19.1.0`**.

</details>

---

## Development Scripts

```sh
npm run dev                   # Launch interactive bilingual Workbench (http://localhost:5173)
npm run typecheck             # Strict TypeScript check (app + library)
npm test                      # Run all 150 Vitest, Ajv, SSE, CLI & MCP Chromium tests
npm run build:lib             # Build preserveModules ESM subpaths, modular CSS & .d.ts
npm run verify:arch           # Enforce tokens, RTL, z-index, RSC 'use client' & zero leaks
npm run verify:size           # Transitive import-graph gzip budget gate (15 budgets)
npm run verify:smoke          # Packed tarball + 16 subpaths SSR + Tailwind v4 + CLI + starter kit
npm run verify:browser        # 70-surface + Protocol Sandbox Chromium WCAG AA, RTL & 375px Mobile
npm run verify:iframe         # Real <iframe sandbox="allow-scripts"> SEP-1865 + AG-UI E2E
npm run verify:visual         # 18-surface Chromium pixel regression gate (<= 0.5% diff)
npm run generate:agent-docs   # Regenerate mosaic.registry.json, protocol schema, llms.txt & gallery
npm run build:offline         # Build zero-server file:// docs/workbench-offline.html
npm run build:vscode-ext      # Build CSP-hardened VS Code Live Preview extension
```

---

## License

Apache-2.0 — see [LICENSE](LICENSE).
