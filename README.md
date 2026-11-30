<div align="center">

**English** · [Tiếng Việt](README.vi.md)

# Mosaic UI

---

**One zero-runtime React 18/19 UI system & 3-tier Generative UI protocol for AI agents and enterprise apps.**

**Stream structured JSON from any LLM. Verify WCAG AA in real Chromium before shipping.**

<p>
  <a href="https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0"><img src="https://img.shields.io/github/v/release/PhucPM89/mosaic-ui?style=flat-square&label=release&color=E11D48" alt="Release v9.0.0" /></a>
  <a href="https://github.com/PhucPM89/mosaic-ui/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/PhucPM89/mosaic-ui/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" /></a>
  <a href="#mcp-server--agent-contracts"><img src="https://img.shields.io/badge/MCP-9_tools_%C2%B7_6_resources-6366F1?style=flat-square" alt="MCP Server" /></a>
  <a href="#3-tier-generative-ui-protocol"><img src="https://img.shields.io/badge/Protocol-35_nodes_%C2%B7_SEP--1865_%7C_AG--UI_%7C_A2UI-10B981?style=flat-square" alt="Generative UI Protocol" /></a>
  <a href="#verified-benchmarks--gates"><img src="https://img.shields.io/badge/React-18_%26_19-0EA5E9?style=flat-square" alt="React 18 and 19" /></a>
  <a href="#verified-benchmarks--gates"><img src="https://img.shields.io/badge/WCAG_AA-0_violations-059669?style=flat-square" alt="WCAG AA 0 violations" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-F59E0B?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <a href="https://phucpm89.github.io/mosaic-ui/"><strong>Live Workbench</strong></a> ·
  <a href="docs/COMPONENTS.md"><strong>Component Catalog</strong></a> ·
  <a href="docs/BENCHMARKS.md"><strong>Benchmarks</strong></a> ·
  <a href="https://github.com/PhucPM89/mosaic-ui/releases"><strong>Releases</strong></a>
</p>

<p>
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-mosaic-ui-works">How it works</a> ·
  <a href="#3-tier-generative-ui-protocol">3-Tier Protocol</a> ·
  <a href="#mcp-server--agent-contracts">MCP Server</a> ·
  <a href="#verified-benchmarks--gates">Benchmarks</a> ·
  <a href="#showcases--starters">Showcases</a> ·
  <a href="#faq">FAQ</a>
</p>

<p>
  <code>npx mosaic-ui add button</code> &nbsp;·&nbsp; <code>npx mosaic-ui-mcp</code>
</p>

<br />

<a href="https://phucpm89.github.io/mosaic-ui/">
  <img src="docs/assets/hero-workbench.png" alt="Mosaic UI Protocol & Agent Sandbox in Dark Mode showing live editable JSON, AG-UI STATE_DELTA reactive rendering, and compact Draft-2020-12 LLM schema compilation" width="100%" />
</a>

</div>

<br />

## Why Mosaic UI?

Modern AI products need two things that rarely live well together: a **rock-solid, accessible React component system** for humans and a **safe, structured Generative UI protocol** for coding & runtime agents.

`@mosaic/ui` delivers both in one zero-CSS-in-JS architecture:

- **Zero Runtime Styling Overhead** — Pure semantic CSS tokens inside `@layer mosaic.base, mosaic.tokens, mosaic.components` so Tailwind v4 and app styles win cleanly with zero `!important` wars, plus `@media (forced-colors: active)` and `@container` support.
- **Dual Distribution (Zero Lock-In)** — Consume 16 `preserveModules` tree-shaken NPM subpaths **or** copy components directly into your repo with `npx mosaic-ui add`, tracked by `mosaic.lock.json` and 3-way `update --merge` (zero-data-loss `.upstream` sidecar).
- **3-Tier Generative UI Protocol** — Stream partial JSON, **MCP Apps SEP-1865**, **AG-UI** (`STATE_SNAPSHOT` / atomic 6-op RFC-6902 `STATE_DELTA`), and **A2UI** (`updateComponents` / `updateDataModel`) through a zero-React TypeScript engine (`15.65 KB` gzip) into 35 validated UI nodes.
- **Closed-Loop Chromium Verification (`verify_ui_live`)** — Coding agents don't guess whether generated UI is broken; the built-in MCP server compiles and audits components in sandboxed Headless Chromium (`axe-core`, contrast, RTL, mobile 375px) before replying.

---

## Quick Start

### 1. Copy-Own CLI (Zero Lock-In)

```sh
npx mosaic-ui init                                       # Detect Vite/Next.js, write mosaic.json & tokens.css
npx mosaic-ui list                                       # List all 34 copy-ownable modules (incl. protocol)
npx mosaic-ui add button field select dialog agent-ui    # Copy TSX + core hooks + minimal CSS slices
npx mosaic-ui diff --check                               # Detect local edits vs upstream @mosaic/ui
npx mosaic-ui update --merge                             # 3-way merge upstream updates safely
npx mosaic-ui doctor                                     # Audit peer deps, tokens, providers & .upstream files
```

### 2. NPM Subpaths + Headless Primitives

```tsx
import '@mosaic/ui/styles.css'; // or modular @mosaic/ui/actions.css, @mosaic/ui/agent.css, @mosaic/ui/protocol.css
import { MosaicI18nProvider } from '@mosaic/ui';
import { Button } from '@mosaic/ui/actions';
import { Field, Select, TextField } from '@mosaic/ui/inputs';
import { Dialog, TooltipProvider, ConfirmProvider } from '@mosaic/ui/overlays';
import { ToastProvider } from '@mosaic/ui/feedback';
import { DataTable, StatCard } from '@mosaic/ui/data';
import { StreamingMessage, ToolCallCard, PromptComposer } from '@mosaic/ui/agent';

// Zero-styling headless hooks for Tailwind v4 or custom CSS:
// import { useDialog, useSlider, useListbox, Portal, Slot } from '@mosaic/ui/primitives';
```

### 3. Live Agent SSE Stream -> Reactive React UI (15 Lines)

```tsx
import { useEffect, useMemo } from 'react';
import { createProtocolSession, connectProtocolStream } from '@mosaic/ui/protocol/engine';
import { useProtocolSession } from '@mosaic/ui/protocol/host';
import { MosaicRenderer } from '@mosaic/ui/protocol';

export function LiveAgentPanel() {
  const session = useMemo(() => createProtocolSession(), []);
  const { node, streaming } = useProtocolSession(session);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/stream', { signal: controller.signal }).then((res) =>
      res.body ? connectProtocolStream(session, res.body, { signal: controller.signal }) : null,
    );
    return () => controller.abort();
  }, [session]);

  return <MosaicRenderer node={node} store={session.store} streaming={streaming} />;
}
```

> Run the full zero-dependency SSE reference server right now: `node examples/ai-agent-live-stream/server.mjs` ([guide](examples/ai-agent-live-stream/README.md)).

---

## How Mosaic UI Works

```text
  LLM / AI Agent (OpenAI · Gemini · Anthropic · MCP Tool)
        │  1. Requests compact structured schema via compileLlmProtocolSchema()
        ▼
  Transport Layer (HTTP SSE · NDJSON · postMessage · <iframe sandbox="allow-scripts">)
        │  2. Streams native mosaic:*, MCP Apps SEP-1865, AG-UI, or A2UI frames
        ▼
  @mosaic/ui/protocol/engine   [15.65 KB gzip · 0 KB React · Node / Edge / Worker]
        │  3. Repairs partial JSON, validates AST, applies atomic RFC-6902 STATE_DELTA
        ▼
  @mosaic/ui/protocol/core | /host | /protocol   [35 validated UI nodes · memoized]
        │  4. Renders reactive $bind / visibleWhen / disabledWhen with zero eval()
        ▼
  MCP Server (`verify_ui_live`)   [Headless Chromium · axe-core · RTL · 375px mobile]
```

---

## 3-Tier Generative UI Protocol

Import only the tier your runtime needs:

| Entrypoint | Transitive Gzip | React Required | Capabilities |
|---|---:|:---:|---|
| `@mosaic/ui/protocol/engine` | **`15.65 KB`** | No (`0 KB`) | `validateUiProtocol`, `parseStreamingUiJson`, `applyProtocolPatch`, atomic 6-op `applyStateJsonPatch`, `createProtocolStore`, `createProtocolSession`, `connectProtocolStream`, `compileLlmProtocolSchema` (`compact` / `openai-strict` / `gemini`), `adaptA2uiMessage`, `normalizeBridgeMessage` |
| `@mosaic/ui/protocol/core` | **`25.45 KB`** | Yes | `MosaicCoreRenderer` (core layout, typography, actions, inputs, alerts, reactive `ProtocolStateStore` via `useSyncExternalStore`) |
| `@mosaic/ui/protocol/host` | **`25.29 KB`** | Yes | `McpCoreAppHost`, `createMcpAppHost`, `useMcpHost`, `useProtocolSession` — full SEP-1865 (`ui/initialize`, `tool-input`, `resource-teardown`, `styles.variables` CSS bridge, bidirectional `tools/call`, `ResizeObserver` `size-changed`) |
| `@mosaic/ui/protocol` | **`58.06 KB`** | Yes | Full **35-node** renderer (`DataTable`, `BarList`, `ToolCallCard`, `StreamingMessage`, `ProtocolForm`, `Tabs`, `Stepper`, etc.) + `McpAppHost` |

### Compact LLM Schema Compiler

Generate provider-safe structured-output JSON Schemas (Draft-2020-12, Ajv verified) without blowing your context window:

```ts
import { compileLlmProtocolSchema } from '@mosaic/ui/protocol/engine';

// OpenAI Strict Mode ({ root } envelope, strict enum, structured payloadEntries)
const openaiSchema = compileLlmProtocolSchema({ mode: 'openai-strict', maxDepth: 4 });

// Google Gemini (bounded flat schema — 16.37 KB for all 35 nodes, 10.96 KB for 16 nodes)
const geminiSchema = compileLlmProtocolSchema({ mode: 'gemini' });
```

---

## MCP Server & Agent Contracts

Connect your coding agent (Antigravity, Cursor, Claude Code, VS Code) to **`npx mosaic-ui-mcp`** (pre-configured in [.vscode/mcp.json](.vscode/mcp.json)):

| Category | Interface | Purpose |
|---|---|---|
| **Discovery** | `list_components`, `get_component_spec`, `search_tokens` | Inspect typed AST specs across 135 primitives & W3C DTCG tokens |
| **Static Audit** | `audit_ui_code`, `validate_theme_contrast`, `validate_ui_protocol` | TypeScript AST checks, WCAG 4.5:1 contrast math, protocol validation |
| **Generation** | `compose_screen`, `get_llm_schema` | Compose accessible screens & compile compact OpenAI/Gemini schemas |
| **Live Gate** | `verify_ui_live` | Bundle & render generated TSX inside sandboxed Headless Chromium + `axe-core` |
| **Resources (6)** | `mosaic://registry/index`, `mosaic://registry`, `mosaic://protocol-schema`, `mosaic://tokens`, `mosaic://agents`, `mosaic://llms` | Direct machine-readable context for agent sessions |

Additional agent context files shipped inside the package: **[AGENTS.md](AGENTS.md)** · **[.agents/skills/mosaic-ui/SKILL.md](.agents/skills/mosaic-ui/SKILL.md)** · **[llms.txt](llms.txt)** · **[mosaic.registry.json](mosaic.registry.json)** · **[mosaic.protocol.schema.json](mosaic.protocol.schema.json)** · **[mosaic.tokens.json](mosaic.tokens.json)**.

---

## Verified Benchmarks & Gates

Every release passes all empirical CI gates with zero skipped checks ([docs/BENCHMARKS.md](docs/BENCHMARKS.md)):

| Verification Gate | Verified `v9.0.0` Result |
|---|---|
| **Unit, DOM, Ajv, SSE & MCP Suite** (`npm test`) | **23/23 files · 150/150 tests PASS** |
| **Real-Browser WCAG AA & Contrast** (`verify:browser`) | **56 static + 14 open-overlay Portals + Protocol Sandbox (Light & Dark) — `0` violations** |
| **Sandboxed Iframe E2E** (`verify:iframe`) | `<iframe sandbox="allow-scripts">` opaque origin · SEP-1865 + `ResizeObserver` + AG-UI delta **PASS** |
| **Visual Pixel Regression** (`verify:visual`) | **18/18 golden surfaces (`win32`) · `0%` pixel diff** |
| **Architecture Guard** (`verify:arch`) | `0` hardcoded colors · `0` `transition: all` · `0` physical RTL CSS · `0` z-index literals · RSC `"use client"` OK |
| **Consumer Smoke** (`verify:smoke`) | **10/10 PASS** — packed tarball (`354.4 KB`, `0` test leaks), 16 ESM subpaths SSR, Tailwind v4 `@tailwindcss/vite`, starter kit |
| **React 18 & 19 Parity** | Empirical SSR `renderToString` + Chromium E2E verified on **React `18.3.1` & `19.1.0`** |
| **Tree-Shaken Bundle Sizes** (`verify:size`) | `Form` **3.54 KB** · `Button` **5.33 KB** · `primitives` **7.58 KB** · `agent` **9.95 KB** · `data-table` **13.81 KB** · `styles.css` **9.53 KB** (`layout.css` **2.68 KB**) |

---

## Showcases & Starters

| Showcase | Preview | Description |
|---|---|---|
| **AI Agent & Productivity** | <img src="docs/previews/productivity-ai.png" alt="AI Agent UI components" width="320" /> | `StreamingMessage` (incremental block-memoized Markdown), `ToolCallCard` (HITL approval), `PromptComposer` (IME-safe), `Timeline` |
| **Operations Console** | <img src="docs/previews/recipe-operations.png" alt="Operations Console Recipe" width="320" /> | Virtualized `DataTable` (resizable & RTL-sticky columns), `StatCard`, `BarList`, filters, and drawers |
| **Enterprise Workspace** | <img src="docs/previews/recipe-workspace.png" alt="Enterprise Workspace Recipe" width="320" /> | Compound `Dialog.*` / `Tabs.*`, `CommandPalette`, `TreeView` (RTL + roving `tabIndex`), `ResizableSplit` |

### Zero-Server Preview & Runnable Starters

- **VS Code / Antigravity / Cursor Live Preview (`.vsix`)**: Install `mosaic-ui-preview-9.0.0.vsix` from [GitHub Releases](https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0) (`code --install-extension mosaic-ui-preview-9.0.0.vsix`) — strict `blob:` + CSPRNG nonce CSP, colocated `*.preview.tsx` stories, `Light | Dark`, `LTR | RTL`, `VI | EN`, JSON knobs (`Ctrl+Shift+M`).
- **Offline Interactive Workbench**: Open `workbench-offline.html` directly via `file://` with zero dev server (`npm run build:offline` or download from [Releases](https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0)).
- **Live Agent SSE Showcase**: [examples/ai-agent-live-stream/](examples/ai-agent-live-stream/README.md) — zero-dependency Node SSE server streaming `STATE_SNAPSHOT`, `mosaic:render`, and `STATE_DELTA` into `useProtocolSession`.
- **Vite AI Workspace Starter**: [examples/vite-ai-workspace/](examples/vite-ai-workspace/README.md) — full React + Vite starter consuming `@mosaic/ui`.
- **W3C DTCG Token Compiler -> Tailwind v4**: `npx mosaic-ui tokens build brand.tokens.json --out-css src/styles/tokens.css --out-tailwind src/styles/mosaic-tailwind-theme.css`.

---

## FAQ

<details>
<summary><strong>Does Mosaic UI conflict with Tailwind CSS v4?</strong></summary>

No. All library styles are wrapped inside `@layer mosaic.base, mosaic.tokens, mosaic.components`. Unlayered styles and `@layer utilities` in Tailwind v4 override component styles naturally with zero `!important` hacks (verified in real Chromium via `verify:browser` and `@tailwindcss/vite` via `verify:smoke`). You can also map W3C tokens straight into `@theme` using `npx mosaic-ui tokens build`.

</details>

<details>
<summary><strong>Can I use the Generative UI protocol on a Node/Edge backend without pulling in React?</strong></summary>

Yes. Import from `@mosaic/ui/protocol/engine` (`15.65 KB` gzip, zero React dependency). It includes schema compilation (`compileLlmProtocolSchema`), partial JSON repair, AST validation, RFC-6902 patching, `createProtocolStore`, `createProtocolSession`, `connectProtocolStream`, and A2UI/AG-UI/SEP-1865 adapters.

</details>

<details>
<summary><strong>Does it support both React 18 and React 19 (including Next.js App Router / RSC)?</strong></summary>

Yes. Every interactive component uses React 18/19 compatible `forwardRef`, ships with top-level `'use client';` directives enforced by `verify:arch`, passes pure-Node SSR evaluation across all 16 ESM subpaths, and is empirically tested on both **React `18.3.1`** and **React `19.1.0`**.

</details>

<details>
<summary><strong>Should I install via NPM or use the Copy-Own CLI?</strong></summary>

Use **NPM subpaths** when you want seamless version upgrades and minimal maintenance across multiple apps. Use **`npx mosaic-ui add`** when you want full local source ownership inside your repo — `mosaic.lock.json` tracks exact upstream hashes so `npx mosaic-ui update --merge` performs a 3-way merge without ever clobbering your edits.

</details>

---

## Development Scripts

```sh
npm run dev                   # Launch interactive bilingual Workbench (http://localhost:5173)
npm run typecheck             # Strict TypeScript check (app + library)
npm test                      # Vitest unit, DOM, Ajv, SSR, CLI, SSE & MCP Chromium suite (150 tests)
npm run build:lib             # Build preserveModules ESM subpaths, modular CSS & .d.ts into dist-lib/
npm run verify:arch           # Architecture gate (tokens, RTL, z-index, RSC 'use client', zero leaks)
npm run verify:size           # Transitive import-graph gzip budget gate (15 budgets)
npm run verify:smoke          # Packed tarball + 16 subpaths SSR + Tailwind v4 + CLI + starter kit gate
npm run verify:browser        # 70-surface + Protocol Sandbox Chromium WCAG AA, RTL, Focus-Trap & 375px Mobile
npm run verify:iframe         # Real <iframe sandbox="allow-scripts"> SEP-1865 + ResizeObserver + AG-UI E2E
npm run verify:visual         # 18-surface Chromium pixel regression gate (<= 0.5% diff)
npm run generate:agent-docs   # Regenerate mosaic.registry.json, mosaic.protocol.schema.json, llms.txt & gallery
npm run generate:benchmarks   # Regenerate docs/BENCHMARKS.md from live dist-lib & Chromium probe
npm run build:offline         # Build zero-server file:// docs/workbench-offline.html
npm run build:vscode-ext      # Build CSP-hardened VS Code Live Preview extension
```

---

## License

Apache-2.0 — see [LICENSE](LICENSE).
