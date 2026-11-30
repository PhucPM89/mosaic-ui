# AGENTS.md — `mosaic-ui-react` Coding & Composition Rules

`mosaic-ui-react` is an accessible, token-driven React 18/19 UI library + bilingual (`vi` / `en`) local workbench with zero runtime CSS-in-JS.

## Quick Commands

- `npm run dev` — Launch the interactive component workbench at `http://localhost:5173/`.
- `npm test` — Run Vitest unit + DOM + `axe-core` accessibility tests.
- `npm run typecheck` — Type-check app (`tsconfig.app.json`) and library (`tsconfig.lib.json`).
- `npm run build:lib` — Build ES modules (`mosaic-ui`, `./button`, `./data-table`, `./agent`, `./primitives`, `./protocol`, `./protocol/core`, `./protocol/engine`, `./protocol/host`, plus domain slices) + modular CSS + `.d.ts` files into `dist-lib/`.
- `npm run generate:agent-docs` — Regenerate `mosaic.registry.json`, `mosaic.protocol.schema.json`, and `llms.txt` from `src/workbench/guides.ts` and `src/components/ui/index.ts`.
- `npm run verify:iframe` — Run real Chromium `<iframe sandbox="allow-scripts">` E2E verification for MCP Apps SEP-1865, `ResizeObserver`, and AG-UI state sync.
- `npx mosaic-ui add <component>` — Copy-own a component and its `core/` dependencies + `tokens.css` + `mosaic.lock.json` directly into another codebase (`update --merge` uses 3-way merge with zero-data-loss `.upstream` sidecar protection).

## Required Consumer Setup

1. Import `mosaic-ui-react/styles.css` once at your app entrypoint (`main.tsx`). It wraps tokens in `@layer mosaic.tokens` and components in `@layer mosaic.components`, so Tailwind v4 or custom app layers win cleanly without `!important` battles.
2. Wrap your app root with `<TooltipProvider>`, `<ToastProvider>`, and `<ConfirmProvider>` when using tooltips, `useToast()`, or `useConfirm()`.
3. Customize themes by overriding CSS custom properties (`--accent`, `--accent-hover`, `--accent-text`, `--text-on-accent`, `--radius-md`, `--bg-surface`, `--text-primary`) or setting `data-surface="dark"` (alias `data-theme="dark"` is also supported) on any ancestor container. Portals automatically inherit `data-surface`, `data-theme`, `data-accent`, `data-radius`, `data-perceptual`, `dir` (`ltr`/`rtl`), and inline custom token overrides from the anchor ancestor.

## Strict Coding Rules & Negative Constraints

1. **No hardcoded hex/rgb colors or `transition: all` in `src/components/ui/`**: Always consume semantic variables from `src/styles/tokens.css` and list explicit transitioned CSS properties.
2. **Forward refs & polymorphic composition**: Core interactive, layout, and feedback primitives (`Button`, `IconButton`, `ToggleButton`, `SplitButton`, `TextField`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Alert`, `Banner`, `StatCard`, `Stack`, `Grid`, `Heading`, `Text`, `StreamingMessage`) accept `ref` (React 18 & 19 `forwardRef`). Use `<Button asChild><a href="...">Link</a></Button>` instead of styling raw anchors with `.ui-btn` classes.
3. **Overlay stacking & focus management**: Always render popovers, dropdowns, modals, and drawers via `Portal` + `useOverlayEscape` + `useFocusTrap` + `useScrollLock`. Never add raw `window` Escape listeners without LIFO top-layer checks.
4. **No nested interactive elements**: Never nest a `<button>` or `[role="button"]` inside another `<button>`. Clear buttons (`DatePicker`, `Combobox`, `SearchInput`) must be siblings inside a wrapper container.
5. **IME safety**: Text inputs, `EditableText`, and `PromptComposer` must ignore `Enter` while `e.nativeEvent.isComposing` is true (required for Vietnamese Telex/VNI, Japanese, Chinese, Korean input).
6. **Tabular numerals, Reduced Motion & Forced Colors**: KPI stats, counters, timers, table numbers, and pagination must apply `tabular-nums` (`font-variant-numeric: tabular-nums`). Keep `@media (prefers-reduced-motion: reduce)` and `@media (forced-colors: active)` fallbacks intact.
7. **Dual-distribution hygiene**: Primitives in `src/components/ui/` may only import from `react`, `react-dom`, `lucide-react`, or relative paths inside `src/components/ui/`. Do not import workbench files (`src/workbench/*`) from primitives.

## Machine-Readable Context & MCP Server

- Component AST specs (`props[]`, defaults, tokens, examples): `mosaic.registry.json` (`registry.v2.json`)
- W3C Design Tokens (DTCG format): `mosaic.tokens.json` (`mosaic-ui-react/tokens.json`)
- Headless behavior hooks (zero styling): `mosaic-ui-react/primitives` (`useDialog`, `useSlider`, `useListbox`, `useFloatingPosition`, `useFocusTrap`, `Portal`, `Slot`)
- Generative UI Protocol (3-tier): `mosaic-ui-react/protocol/engine` (zero-React pure TS: `validateUiProtocol`, `parseStreamingUiJson`, `applyProtocolPatch`, `applyStateJsonPatch`, `createProtocolStore`, `createProtocolSession`, `connectProtocolStream`, `parseProtocolStreamChunk`, `compileLlmProtocolSchema`, `adaptA2uiMessage`, `normalizeBridgeMessage`), `mosaic-ui-react/protocol/core` (`MosaicCoreRenderer`), `mosaic-ui-react/protocol/host` (`McpCoreAppHost`, `createMcpAppHost`, `useMcpHost`, `useProtocolSession` with SEP-1865 `ui/initialize`, `tool-input`, `resource-teardown`, `styles.variables` bridge, and bidirectional `tools/call`), and `mosaic-ui-react/protocol` (full 35-node renderer including `BarList` + `McpAppHost`).
- Protocol JSON Schema: `mosaic.protocol.schema.json` (`mosaic-ui-react/protocol.schema.json`, Ajv Draft-2020-12 validated) + compact LLM schema compiler (`compileLlmProtocolSchema`).
- Concise LLM index: `llms.txt`
- Stdio MCP Server: `node bin/mosaic-mcp.mjs` (`npx mosaic-ui-mcp`) — tools: `list_components`, `get_component_spec`, `search_tokens`, `audit_ui_code`, `validate_theme_contrast`, `compose_screen`, `verify_ui_live`, `validate_ui_protocol`, `get_llm_schema` + resources `mosaic://registry/index`, `mosaic://registry`, `mosaic://protocol-schema`, `mosaic://tokens`, `mosaic://agents`, `mosaic://llms` (configured in `.vscode/mcp.json`)
- Agent skill manual: `.agents/skills/mosaic-ui/SKILL.md`
