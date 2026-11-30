---
name: mosaic-ui
description: Compose accessible React 18/19 interfaces and AI agent UIs using mosaic-ui-react primitives, tokens, CSS cascade layers, 3-tier Generative UI protocol (MCP Apps SEP-1865, AG-UI, A2UI), and dual-distribution CLI.
---

# Using `mosaic-ui-react`

`mosaic-ui-react` provides 80+ accessible React 18/19 UI primitives (`130+` exports), headless behavior hooks (`mosaic-ui-react/primitives`), and a 3-tier Generative UI Protocol runtime styled via `@layer mosaic.base, mosaic.tokens, mosaic.components` with `@media (forced-colors: active)` and zero runtime CSS-in-JS.

## 1. Choose the Right Primitive

Read `mosaic.registry.json` or `llms.txt` (or call MCP `list_components` / `get_component_spec`) before building custom UI from scratch:

- **Actions**: `Button` (supports `asChild` via `Slot`), `IconButton`, `ButtonGroup`, `ToggleButton`, `ToggleGroup`, `SplitButton`, `HoldToConfirmButton`, `CopyButton`, `FileTriggerButton`.
- **Forms & Inputs**: `Field`, `Fieldset`, `FormErrorSummary`, `TextField`, `Textarea`, `NumberField`, `PinInput`, `Select`, `Combobox` (auto-virtualized 5,000+ options), `DatePicker`, `Calendar`, `TimePicker`, `FileDropzone`, `TagInput`, `SearchInput`, `EditableText`, `ColorPicker`, `Checkbox`, `Switch`, `RadioGroup`, `Slider`.
- **Overlays**: `Dialog` (modal, drawer, mobile `sheet`, plus `Dialog.Root` compound API), `Popover`, `Tooltip` (wrap app with `TooltipProvider`), `HoverCard`, `DropdownMenu`, `ContextMenu`, `CommandPalette`, `ConfirmProvider` / `useConfirm`.
- **Feedback & Navigation**: `Alert`, `Banner`, `ToastProvider` / `useToast` / `promiseToast`, `Progress`, `ProgressRing`, `Spinner`, `Skeleton`, `Accordion`, `Tabs`, `SegmentedControl`, `Breadcrumbs`, `Pagination`, `Stepper`.
- **Data & Layout**: `DataTable` (sorting, filtering, CSV formula-safe export, resizable/sticky columns, `manualSorting`/`manualPagination`), `TreeView`, `StatCard` (Sparkline), `BarList`, `DescriptionList`, `Timeline`, `CodeBlock`, `ResizableSplit`, `Avatar`, `AvatarGroup`, `Tag`, `Stack`, `Grid`, `Divider`, `ScrollArea`, `EmptyState`, `Heading`, `Text`, `Kbd`, `Blockquote`.
- **Agentic & Productivity**: `StreamingMessage` (XSS-safe Markdown, reasoning trace, citations), `ToolCallCard`, `DiffViewer` (`unified` & `split` with hunk approve/reject), `PromptComposer`, `FilterBuilder`.
- **Headless Primitives (`mosaic-ui-react/primitives`)**: `useDialog`, `useSlider`, `useListbox`, `useFloatingPosition`, `useFocusTrap`, `useBackgroundInert`, `usePresence`, `Portal`, `Slot`.
- **Generative UI Protocol (3-Tier)**:
  - `mosaic-ui-react/protocol/engine` (0 KB React, pure TS): `validateUiProtocol`, `parseStreamingUiJson`, `applyProtocolPatch`, `applyStateJsonPatch`, `createProtocolStore`, `createProtocolSession`, `connectProtocolStream`, `parseProtocolStreamChunk`, `compileLlmProtocolSchema`, `adaptA2uiMessage`, `normalizeBridgeMessage`.
  - `mosaic-ui-react/protocol/core`: `MosaicCoreRenderer`, `createMosaicRenderer`.
  - `mosaic-ui-react/protocol/host`: `McpCoreAppHost`, `createMcpAppHost`, `useMcpHost`, `useProtocolSession` (full MCP Apps SEP-1865 `ui/initialize`, `tool-input`, `resource-teardown`, `styles.variables` CSS token bridge, `ResizeObserver` `size-changed`, bidirectional `tools/call`, plus AG-UI `STATE_SNAPSHOT`/`STATE_DELTA` and A2UI `updateComponents`/`updateDataModel`).
  - `mosaic-ui-react/protocol`: full 35-node `MosaicRenderer` (including `BarList`) + `McpAppHost`.

## 2. Installation & Distribution Options

- **Option A — NPM Package (16 tree-shaken subpaths)**:
  - `npm install mosaic-ui-react lucide-react`
  - Import `mosaic-ui-react/styles.css` (or modular slices `mosaic-ui-react/actions.css`, `mosaic-ui-react/agent.css`, `mosaic-ui-react/protocol.css`).
  - Use targeted subpaths: `mosaic-ui-react/button`, `mosaic-ui-react/actions`, `mosaic-ui-react/inputs`, `mosaic-ui-react/navigation`, `mosaic-ui-react/overlays`, `mosaic-ui-react/feedback`, `mosaic-ui-react/data`, `mosaic-ui-react/data-table`, `mosaic-ui-react/layout`, `mosaic-ui-react/agent`, `mosaic-ui-react/primitives`, `mosaic-ui-react/protocol/engine`, `mosaic-ui-react/protocol/core`, `mosaic-ui-react/protocol/host`, `mosaic-ui-react/protocol`.
  - All visual primitives accept `className` and `style` so Tailwind v4 utility classes override cleanly via CSS Cascade Layers without `!important`.
- **Option B — Copy-Own CLI (Zero Lock-In + Safe 3-Way Merge)**:
  - `npx mosaic-ui init` — creates `mosaic.json`, `mosaic.lock.json`, `tokens.css`, `styles/base.css`.
  - `npx mosaic-ui add Button DataTable AgentUI protocol` (accepts PascalCase or kebab-case like `data-table`, `agent-ui`).
  - `npx mosaic-ui diff --check` / `npx mosaic-ui update --merge` (zero-data-loss `.upstream` sidecar protection) / `npx mosaic-ui doctor`.
  - `npx mosaic-ui tokens check` / `npx mosaic-ui tokens build tokens.json --out-css ... --out-tailwind ...`.

## 3. MCP Server Tools (`npx mosaic-ui-mcp`)

- `list_components`, `get_component_spec`, `search_tokens`, `audit_ui_code`, `validate_theme_contrast`, `compose_screen`, `verify_ui_live` (live Chromium + `axe-core` + interactions/assertions), `validate_ui_protocol`, `get_llm_schema` (compact flat `anyOf` schema compiler for OpenAI/Gemini/Anthropic).

## 4. Non-Negotiable Constraints

1. Never use inline `confirm()`/`alert()` — use `useConfirm()`.
2. Never place a `<button>` inside another `<button>`.
3. Always provide `ariaLabel` on `IconButton`, `SegmentedControl`, `DataTable`, `DatePicker`, and `Calendar`.
4. Always wrap overlays with `Portal` + `useOverlayEscape` + `useFocusTrap` (already wired inside `Dialog`, `DropdownMenu`, `ContextMenu`, `Combobox`, `CommandPalette`, `Popover`).
5. Never hardcode hex/rgb colors or `transition: all` in `src/components/ui/` — consume semantic tokens and preserve `@media (prefers-reduced-motion: reduce)` and `@media (forced-colors: active)`.
6. Run `npm run typecheck`, `npm test`, and `npm run verify:iframe` after modifying primitives or protocol modules.
