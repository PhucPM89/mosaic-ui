# Changelog

## 2.0.0

### Pillar 4 — Enterprise I18n, Perceptual OKLCH, Safe Markdown, Virtualization & Real-Browser Contrast Gate
- Added `MosaicI18nProvider` and `useMosaicLocale` (`src/components/ui/core/i18n.tsx`) with built-in English (`en`) and Vietnamese (`vi`) component messages plus custom partial overrides, wired into `DatePicker`, `DataTable`, `AgentUI`, and the Workbench (`src/App.tsx`).
- Added progressive OKLCH perceptual accent derivation (`@supports (color: oklch(from red l c h))` for `[data-perceptual='auto']`) in `src/styles/tokens.css` and converted directional layout CSS to CSS Logical Properties (`border-inline-start`, `margin-inline-start`, `inset-inline-start`, `text-align: end`) for RTL (`dir="rtl"`) readiness.
- Upgraded `StreamingMessage` with a zero-dependency XSS-safe Markdown renderer (fenced code blocks via `<CodeBlock>`, headings, lists, inline code/bold/italic, and URL protocol sanitization blocking `javascript:` links).
- Added window virtualization (`virtualized`, `rowHeight`, `viewportHeight`) with sticky header to `DataTable`, rendering `< 35` DOM rows across 10,000-row datasets.
- Added real-browser Playwright WCAG AA + `color-contrast` + 375px mobile Dialog viewport gate (`scripts/verify-browser-a11y.mjs`, `npm run verify:browser`) and fixed dark-surface `--accent` contrast (`#3b82f6` -> `#2563eb`) uncovered by the gate.
- Expanded Vitest suite to `49` passing tests across 4 files (`src/components/ui/__tests__/v2.test.tsx`).

## 1.5.0

### Pillar 3 — Universal Consumer-Aware VS Code Preview & `*.preview.tsx` Stories
- Decoupled `tools/vscode-mosaic` from `src/workbench/catalog.tsx`, introducing 3 automatic zero-server preview modes:
  1. **Colocated Story (`*.preview.tsx`)**: Automatically discovers and renders sibling `*.preview.tsx` files (added `src/components/ui/AgentUI.preview.tsx` as reference story; excluded `*.preview.tsx` from library builds and CLI module listing).
  2. **Universal Standalone + Auto-Knobs**: Works in any consumer repo that ran `npx mosaic-ui add` (with zero `workbench/` directory) or on brand-new component files, auto-generating live interactive prop controls (`select` for unions, `checkbox` for booleans, `text`/`number` inputs + editable `children`).
  3. **Catalog Playground**: Retains multi-variant playgrounds and bilingual `VI | EN` guides inside `@mosaic/ui`, with a 1-click toggle to Auto-Knobs.
- Scoped Sucrase compilation strictly to the transitive relative import graph of the active file instead of compiling all workspace modules.
- Packaged and tested `tools/vscode-mosaic/mosaic-ui-preview-1.5.0.vsix` against simulated consumer repositories and strict CSP in headless Chromium.

## 1.2.0

### Pillar 2 — TypeScript AST Registry v2 & Zero-Dep Stdio MCP Server
- Upgraded `scripts/generate-agent-docs.mjs` to walk the full TypeScript `Program` & `TypeChecker`, emitting `mosaic.registry.json` v2 with `86` AST primitives (custom `props[]` with expanded union types, `required` flags, destructured default values, `supportsRef`, inherited HTML attribute interfaces, subpath imports, `cssSlice`, JSDoc, runnable JSX examples, and `57` semantic light/dark CSS tokens).
- Added zero-dependency stdio MCP Server (`bin/mosaic-mcp.mjs`, exported as `mosaic-ui-mcp` bin and preconfigured in `.vscode/mcp.json`) exposing tools `list_components`, `get_component_spec`, `search_tokens`, `audit_ui_code` and resources `mosaic://registry`, `mosaic://agents`, `mosaic://llms`.
- Added end-to-end Vitest integration suite `src/components/ui/__tests__/agent-mcp.test.tsx` spawning the stdio MCP server process cleanly.

## 1.1.0

### Pillar 1 — Foundation Hardening & Modularity
- Split monolithic `ui.css` into 8 `@layer mosaic.components` domain files under `src/components/ui/styles/` (`base.css`, `actions.css`, `navigation.css`, `inputs.css`, `overlays.css`, `feedback.css`, `data.css`, `productivity.css`) and exposed `@mosaic/ui/styles/*.css` subpath exports.
- Upgraded `bin/mosaic-ui.mjs add` to copy only transitive `.tsx` dependencies and required CSS domain slices, merging incrementally into target `ui.css`.
- Eliminated all remaining hardcoded `#hex` and `rgba(...)` literals in UI stylesheets by adding semantic tokens (`--text-on-danger`, `--text-on-success`, `--text-code-muted`, `--codeblock-border`, `--codeblock-bar`, `--codeblock-hover`, `--backdrop-scrim`, `--split-divider-on-accent`, `--hold-progress-fill`, `--focus-ring-danger`) in `src/styles/tokens.css`.
- Added `'use client';` directives across all UI primitives, hooks, and subpaths plus Rollup output banner for Next.js App Router / React Server Components compatibility.
- Added automated `npm run verify:arch` gate (`scripts/verify-architecture.mjs`) and wired it into GitHub Actions CI.
- Fixed `TagInput` duplicate submission leaving stale draft text in input (`src/components/ui/ExtraInputs.tsx`).
- Expanded test suite (`src/components/ui/__tests__/extended.test.tsx`, 43 total tests) covering `Tabs`, `Checkbox` indeterminate, `Switch`, `RadioGroup`, `SearchInput`, `TagInput`, `ColorPicker`, `ContextMenu`, `Popover`, `Tooltip`, `HoverCard`, `DataTable` manual mode, `TimePicker` 12h, and `mosaic-ui` CLI modular slicing.
- Updated VS Code live preview compiler to expand `@import './styles/*.css'` recursively and show preview button on any `.css` / `.tsx` file.

## 1.0.0

### Agent-Native & Dual-Distribution Release
- Added `AGENTS.md`, `.agents/skills/mosaic-ui/SKILL.md`, `mosaic.registry.json`, `llms.txt`, and `scripts/generate-agent-docs.mjs`.
- Added AI & Workspace primitives: `StreamingMessage` (collapsible reasoning trace, citations, live region), `ToolCallCard` (running/success/error states, JSON params, human-in-the-loop Approve/Reject), split/unified `DiffViewer` with hunk accept/reject callbacks, and disabled-aware `PromptComposer`.
- Added `npx mosaic-ui` CLI (`bin/mosaic-ui.mjs`) supporting `list` and `add <module>` copy-own extraction.
- Added tree-shakeable subpath exports (`@mosaic/ui/button`, `@mosaic/ui/data-table`, `@mosaic/ui/agent`), `verify:size` gzip budget checks, Apache-2.0 `LICENSE`, `CONTRIBUTING.md`, and GitHub Actions CI.

### Core Accessibility & Engineering Fixes
- Wrapped design tokens and primitive styles in CSS cascade layers (`@layer mosaic.tokens, mosaic.components`) with semantic tokens (`--bg-inverse`, `--text-inverse`, `--bg-code`, `--text-code`, `--switch-thumb`).
- Added `Slot` (`asChild`) and `forwardRef` on `Button`, `IconButton`, `ToggleButton`, `TextField`, and `Textarea`.
- Fixed `useScrollLock` reference counting + scrollbar compensation and `useFocusTrap` computed-style visibility detection.
- Fixed `DatePicker` nested interactive HTML (sibling Clear button, Month/Year selects, 2D keyboard navigation, `locale`), `TimePicker` 12h/24h + scroll-into-view, `Combobox` `aria-activedescendant`, `FileDropzone` `accept` MIME/extension validation, `DataTable` UTF-8 BOM + CSV formula injection escaping + `allSelected` over filtered/sorted rows + manual server-side sorting/pagination, and `TreeView` filtering.
- Moved `react` and `react-dom` to `peerDependencies` + `devDependencies` supporting React 18 and React 19.

## 0.2.0
- Initial open-source clone-and-use release with bilingual (`VI | EN`) workbench, taxonomy viewer, app recipes, and theme token studio.
