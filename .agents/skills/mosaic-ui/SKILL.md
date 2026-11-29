---
name: mosaic-ui
description: Compose accessible React 18/19 interfaces and AI agent UIs using @mosaic/ui primitives, tokens, CSS cascade layers, and dual-distribution CLI.
---

# Using `@mosaic/ui`

`@mosaic/ui` provides 55+ accessible React primitives and 4 agentic UI blocks styled via `@layer mosaic.tokens` and `@layer mosaic.components` with zero runtime CSS-in-JS.

## 1. Choose the Right Primitive

Read `mosaic.registry.json` or `llms.txt` before building custom UI from scratch:

- **Actions**: `Button` (supports `asChild` via `Slot`), `IconButton`, `ToggleButton`, `SplitButton`, `HoldToConfirmButton`, `CopyButton`.
- **Forms**: `TextField`, `Textarea`, `NumberField`, `PinInput`, `Select`, `Combobox`, `DatePicker`, `TimePicker`, `FileDropzone`, `TagInput`, `SearchInput`, `EditableText`, `Checkbox`, `Switch`, `RadioGroup`, `Slider`.
- **Overlays**: `Dialog` (modal & drawer), `Popover`, `Tooltip` (wrap app with `TooltipProvider`), `HoverCard`, `DropdownMenu`, `ContextMenu`, `CommandPalette`, `ConfirmProvider` / `useConfirm`.
- **Feedback & Navigation**: `Alert`, `Banner`, `ToastProvider` / `useToast` / `promiseToast`, `Progress`, `ProgressRing`, `Spinner`, `Skeleton`, `Tabs`, `SegmentedControl`, `Breadcrumb`, `Pagination`, `Stepper`.
- **Data & Layout**: `DataTable` (sorting, filtering, CSV formula-safe export, server-side `manualSorting`/`manualPagination`), `TreeView`, `StatCard` (Sparkline), `BarList`, `DescriptionList`, `Timeline`, `ResizableSplit`, `Stack`, `Grid`, `ScrollArea`, `EmptyState`.
- **Agentic & Productivity**: `StreamingMessage`, `ToolCallCard`, `DiffViewer` (`unified` & `split` with hunk approve/reject), `PromptComposer`, `FilterBuilder`, `CodeBlock`.

## 2. Installation Options

- **Option A — Package**: `npm install @mosaic/ui lucide-react` and import `@mosaic/ui/styles.css` once. Use subpath imports `@mosaic/ui/button`, `@mosaic/ui/data-table`, or `@mosaic/ui/agent` for targeted bundles.
- **Option B — Copy-Own CLI**: `npx mosaic-ui add button` (or `data-table`, `agent-ui`, `dialog`, etc.) copies source files and `core/` utilities into `src/components/ui/` with zero external UI dependency lock-in.

## 3. Non-Negotiable Constraints

1. Never use inline `confirm()`/`alert()` — use `useConfirm()`.
2. Never place a `<button>` inside another `<button>`.
3. Always provide `ariaLabel` on `IconButton`, `SegmentedControl`, `DataTable`, `DatePicker`, and `Calendar`.
4. Always wrap overlays with `useOverlayEscape` + `useFocusTrap` (already wired inside `Dialog`, `DropdownMenu`, `ContextMenu`, `Combobox`, `CommandPalette`, `Popover`).
5. Run `npm run typecheck` and `npm test` (includes `axe-core` accessibility audits) after adding or modifying components.
