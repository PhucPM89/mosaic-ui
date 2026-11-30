# @mosaic/ui (v8.0)

**Agent-Verified, Enterprise-Scale Zero-Runtime React 18/19 UI System & Reactive Generative UI Engine** — combining CSS Cascade Layers (`@layer mosaic.base, mosaic.tokens, mosaic.components`), dual distribution (tree-shaken NPM subpaths + modular per-domain `.css` + Copy-Own CLI v3 with 3-way merge), unified headless primitives (`@mosaic/ui/primitives`), Compound APIs (`Dialog.*`, `Tabs.*`), zero-eval reactive JSON runtime (`@mosaic/ui/protocol/core`, `@mosaic/ui/protocol`, `McpAppHost` speaking native `mosaic:*`, MCP Apps JSON-RPC 2.0 & AG-UI), W3C DTCG -> Tailwind v4 Token Compiler, virtualized enterprise lists/tables, OS-partitioned visual pixel regression testing, a CSP-hardened zero-server VS Code Live Preview for both NPM & copy-own repos, and a behavioural **Headless Chromium MCP Verifier (`verify_ui_live`)**.

Thư viện React 18/19 UI mã nguồn mở dành cho kỷ nguyên AI Agent & Enterprise: **0 CSS-in-JS runtime**, cài qua NPM (14 subpath tree-shaken `preserveModules`) hoặc copy mã nguồn (`mosaic-ui init/add/diff/update/doctor`), biên dịch W3C DTCG tokens sang CSS + Tailwind v4 `@theme` (đã kiểm chứng với trình biên dịch `@tailwindcss/vite` thật), tự động ảo hóa danh sách 5.000+ mục (`Select`/`Combobox`/`DataTable`), kiểm thử hồi quy pixel trên cả Windows & Linux (`verify:visual`), xem trước trực tiếp trong VS Code cho cả React `.tsx` và JSON `.mosaic.json`, và tích hợp **MCP Server v4 kiểm chứng WCAG AA + tương phản + RTL + mobile 375px trực tiếp trên Chromium thật**.

---

## Key Capabilities & Empirical Guarantees

- **True Module-Level Tree-Shaking (`preserveModules: true`)**: Verified via transitive import-graph size budgets ([docs/BENCHMARKS.md](docs/BENCHMARKS.md)):
  - `Form` (`Field`, `Fieldset`, `FormErrorSummary`): **`3.19 KB` gzip**
  - `@mosaic/ui/primitives` (zero-styling headless hooks): **`7.32 KB` gzip**
  - `@mosaic/ui/button`: **`4.96 KB` gzip** · `@mosaic/ui/agent`: **`9.08 KB` gzip** · `@mosaic/ui/data-table`: **`13.09 KB` gzip**
  - `@mosaic/ui/protocol/core`: **`17.81 KB` gzip** · Full `@mosaic/ui/protocol`: **`44.86 KB` gzip**
  - Full `@mosaic/ui/styles.css` (all modular CSS slices + tokens): **`9.21 KB` gzip** (or standalone slices: `@mosaic/ui/layout.css` **`2.30 KB`** · `@mosaic/ui/actions.css` **`2.60 KB`** · `@mosaic/ui/agent.css` **`5.78 KB`** · `@mosaic/ui/protocol.css` **`8.43 KB` gzip**)
- **Real-Browser Accessibility & RTL Parity**: `56/56` static Light/Dark surfaces (`28` groups) + `14/14` Open-Overlay Portals (`70` total surfaces) verified with `0` WCAG 2.1 AA / `color-contrast` violations, ref-counted modal `inert` isolation, full behavioral RTL geometry & keyboard inversion, and SSR hydration safety across React 18/19.
- **First-Class Native Forms**: `forwardRef` on interactive form controls, `FieldContext` (zero duplicate `<label>`), uncontrolled `defaultChecked`/`defaultValue`, `FormData`, and native `<form>` `reset()` across custom inputs.
- **Enterprise Scale & Mobile UX (`v5.0`)**: Auto-virtualized `Select` & `Combobox` (5,000+ options mounted with `< 25` bounded DOM nodes), `DataTable` pointer-drag `resizableColumns` + RTL-safe `stickyFirstColumn`, bottom-anchored mobile `Dialog` (`variant="sheet"`), and configurable `ToastProvider` `position` + touch swipe-to-dismiss.
- **Visual Pixel Regression Gate (`npm run verify:visual`)**: Zero-extra-dependency Playwright + `<canvas>` RGBA pixel diff against deterministic golden baselines (`tests/visual-baselines/`) across Light, Dark, and RTL surfaces (`<= 0.5%` threshold).
- **Closed-Loop Agent Verification (MCP v4)**: Coding Agents inspect typed AST specs, validate WCAG contrast math, compose screens, and execute **`verify_ui_live`** (sandboxed offline Headless Chromium + `axe-core`) before replying to the user.

---

## Live Visual Preview Without Starting a Server

1. **Zero-Server IDE Live Preview (VS Code / Antigravity / Cursor — strict `blob:` CSP, zero `'unsafe-eval'`)**:
   - Download the latest `.vsix` from [GitHub Releases](https://github.com/PhucPM89/mosaic-ui/releases) or build it locally (`npm run build:vscode-ext` -> `npx @vscode/vsce package` in `tools/vscode-mosaic`):
     ```sh
     code --install-extension tools/vscode-mosaic/mosaic-ui-preview-8.0.0.vsix
     ```
   - Supports **Colocated Stories (`*.preview.tsx` e.g. [AgentUI.preview.tsx](src/components/ui/AgentUI.preview.tsx))**, **Universal Standalone Auto-Knobs** (recursive AST fixture synthesis for arbitrary consumer components), and **Catalog Playground** with `Light | Dark`, `LTR | RTL`, `VI | EN`, JSON knob editor, and **Pin** mode (`Ctrl+Shift+M` / `Cmd+Shift+M`).
2. **Offline Interactive Workbench (`file://`)**: Download `workbench-offline.html` from [GitHub Releases](https://github.com/PhucPM89/mosaic-ui/releases) or run `npm run build:offline` locally to open `docs/workbench-offline.html` in any browser with zero dev server.
3. **Static Visual Reference & Benchmarks**:
   - [docs/COMPONENTS.md](docs/COMPONENTS.md) & [docs/visual-gallery.html](docs/visual-gallery.html) — 2x PNG catalog ([docs/previews/](docs/previews/)).
   - [docs/BENCHMARKS.md](docs/BENCHMARKS.md) — Auto-generated transitive gzip & live Chromium verifier report.

---

## Three Ways to Adopt

### 1. Copy-Own CLI v2 (Zero Lock-In + Full Lifecycle)

```sh
npx mosaic-ui init                                        # Detect Vite/Next.js, write mosaic.json & tokens.css, check peer deps
npx mosaic-ui list                                        # List all 34 copy-ownable modules (incl. protocol)
npx mosaic-ui add Button Field Select Dialog AgentUI      # Copy TSX + core/primitives + minimal CSS slices
npx mosaic-ui diff --check                                # Detect local drift vs upstream @mosaic/ui
npx mosaic-ui update                                      # Refresh copied modules cleanly
npx mosaic-ui doctor                                      # Audit peer deps, tokens, root providers & confirm/alert calls
```

### 2. W3C DTCG Token Compiler & Tailwind v4 `@theme` Bridge

```sh
npx mosaic-ui tokens check                                # Validate Light/Dark WCAG AA (4.5:1) contrast ratios
npx mosaic-ui tokens build brand.tokens.json \
  --out-css src/styles/tokens.css \
  --out-tailwind src/styles/mosaic-tailwind-theme.css
```

### 3. NPM Package — Domain Subpaths & Headless Primitives

```tsx
import '@mosaic/ui/styles.css'; // or modular @mosaic/ui/agent.css, @mosaic/ui/actions.css
import { MosaicI18nProvider } from '@mosaic/ui';
import { Button } from '@mosaic/ui/actions';
import { Field, Select, TextField } from '@mosaic/ui/inputs';
import { Dialog, TooltipProvider, ConfirmProvider } from '@mosaic/ui/overlays';
import { ToastProvider } from '@mosaic/ui/feedback';
import { DataTable, StatCard } from '@mosaic/ui/data';
import { StreamingMessage, ToolCallCard, PromptComposer } from '@mosaic/ui/agent';
// Safe streaming LLM schema -> UI renderer & MCP App postMessage bridge:
// import { MosaicRenderer, McpAppHost, validateUiProtocol } from '@mosaic/ui/protocol';
// Zero-styling headless hooks for Tailwind v4 / custom CSS:
// import { useDialog, useSlider, useListbox, Portal, Slot } from '@mosaic/ui/primitives';
```

See the complete runnable starter in **[examples/vite-ai-workspace/](examples/vite-ai-workspace/README.md)**.

---

## AI Agent Contracts & MCP Server v4

- **[AGENTS.md](AGENTS.md)** — Non-negotiable coding constraints, CSS layer rules, theme attributes (`data-surface="dark"` / `data-theme="dark"`), and MCP reference.
- **[.agents/skills/mosaic-ui/SKILL.md](.agents/skills/mosaic-ui/SKILL.md)** — Agent composition skill manual.
- **[mosaic.registry.json](mosaic.registry.json)** & **[mosaic.tokens.json](mosaic.tokens.json)** & **[llms.txt](llms.txt)** — Machine-readable AST registry (`103` primitives) + W3C DTCG tokens.
- **[bin/mosaic-mcp.mjs](bin/mosaic-mcp.mjs)** (`npx mosaic-ui-mcp`, configured in [.vscode/mcp.json](.vscode/mcp.json)):
  - **Tools (8)**: `list_components`, `get_component_spec`, `search_tokens`, `audit_ui_code` (TypeScript AST), `validate_theme_contrast`, `compose_screen`, `validate_ui_protocol`, `verify_ui_live` (sandboxed offline Chromium + `axe-core`).
  - **Resources (5)**: `mosaic://registry/index` (compact LLM index), `mosaic://registry`, `mosaic://tokens`, `mosaic://agents`, `mosaic://llms`.

---

## Scripts

```sh
npm run dev                   # Launch interactive bilingual Workbench
npm run typecheck             # TypeScript strict check (app + library)
npm test                      # Vitest unit, DOM, SSR hydration, CLI, MCP & live Chromium suite
npm run build:lib             # Build preserveModules ESM subpaths, styles.css & .d.ts into dist-lib/
npm run verify:arch           # Enforce 0 hardcoded colors, 0 z-index literals, 0 physical RTL CSS, RSC 'use client'
npm run verify:size           # Transitive dependency-graph gzip budget gate
npm run verify:smoke          # CLI custom --dest + npm pack tarball + real Vite consumer & starter build
npm run verify:browser        # 66-surface Chromium WCAG AA + Open-Overlay Portal + RTL + Focus-Trap + 375px Mobile gate
npm run verify:visual         # 15-surface Chromium pixel regression gate (incl. open Portals, <= 0.5% diff)
npm run generate:agent-docs   # Regenerate mosaic.registry.json, mosaic.tokens.json, llms.txt & visual gallery
npm run generate:benchmarks   # Regenerate docs/BENCHMARKS.md from live dist-lib & Chromium probe
npm run build:offline         # Build zero-server file:// docs/workbench-offline.html
npm run build:vscode-ext      # Build CSP-hardened VS Code live-preview extension
```
