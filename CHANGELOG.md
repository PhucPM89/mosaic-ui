# Changelog

## 8.0.0

### Zero-Eval Reactive Protocol, MCP Apps / AG-UI Adapters, Behavioural `verify_ui_live`, VS Code NPM Consumer Support & CLI 3-Way Merge
- **Zero-Eval Reactive Protocol State Store**: Added `expressions.ts` + `ProtocolTreeStateContext` supporting root `state`, two-way control `bind`, prop `{ $bind }` pointers, declarative `visibleWhen` / `disabledWhen` AST predicates (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `truthy`, `not`, `and`, `or`), and `action.setState` (`$toggle` / literal updates) at 60fps without server round-trips.
- **MCP Apps JSON-RPC 2.0 & AG-UI Delta Adapters**: Added `normalizeBridgeMessage` (`adapters.ts`) inside `McpAppHostBase` to speak MCP Apps (`ui/initialize`, `ui/notifications/tool-result`, `ui/notifications/host-context-changed`, outbound `ui/message`) and AG-UI (`STATE_SNAPSHOT`, `STATE_DELTA`, `CUSTOM`) alongside native `mosaic:*` messages.
- **Behavioural `verify_ui_live` & VS Code NPM Consumer Preview**:
  - Upgraded `bin/verify-ui-live.mjs` & `bin/mosaic-mcp.mjs` with `focus`/`waitMs` steps, runtime `console.error` capture, and DOM/focus-restoration `assertions` (`focusedSelector`, `hiddenSelector`, `selector`, `textContains`, `countEquals`).
  - Upgraded `tools/vscode-mosaic` compiler & webview `localRequire` to resolve `@mosaic/ui/*` NPM package subpaths (`dist-lib/`) and styles directly in NPM consumer projects.
- **Copy-Own CLI 3-Way Merge & Bug Fixes (P0/P1)**:
  - Fixed `ToolCallCard` schema-vs-runtime status split (`completed`/`failed` + `success`/`error`), `bin/mosaic-mcp.mjs` source-only `vm.runInNewContext` loader (`./constraints` & `./expressions`), protocol-relative `//` URL blocking, `agent.css` complete style bundle (`5.78 KB` gzip), `base.css` multi-class `[class*=' ui-']` selectors, `Portal` multi-ancestor CSS variable inheritance, `Checkbox`/`Switch` `id` focus-jump in `ProtocolForm`, atomic splits (`Alert.tsx` & `ActionControls.tsx`), `tokens.css` diff checking, and `.mosaic/base/` 3-way merge on `mosaic-ui update`.

## 7.1.0

### Atomic Splits, Strict Draft-2020-12 Protocol Schema, `mosaic:patch`, Sandbox Trust & Webview Runtime Fix
- **Zero-Overlay `@mosaic/ui/button` & Atomic Component Splits**: Split `SplitButton` out of `Button.tsx` (reducing `@mosaic/ui/button` transitive gzip size from `11 KB` down to **`4.86 KB`** across 5 modules), split `Progress`/`Spinner`/`Skeleton`/`ProgressRing` into `Progress.tsx`, and split `StatCard` into `StatCard.tsx` while preserving 100% existing barrel and subpath exports.
- **VS Code Webview Parse Fix & Live Runtime Verification**: Fixed unescaped newline literals inside `buildWebviewHtml(...)`'s `loadFactoriesViaBlob` generator in `tools/vscode-mosaic/src/extension.ts` (verified via real JSDOM script evaluation + `.mosaic.json` `live-update` tests) and wired `mosaic:error` error telemetry into the VS Code Protocol Event Inspector.
- **Opaque Sandbox Trust, Incremental Forms & Error Telemetry**: Fixed `McpAppHostBase` to trust `event.source === window.parent` under opaque `"null"` sandbox iframe origins while still blocking untrusted sources, added `mosaic:error` outbound bridge events via `MosaicRendererProps.onError`, and updated `ProtocolForm` to merge newly streamed field defaults incrementally without overwriting user-edited inputs.
- **Strict Protocol Prop Constraints & RFC-6902 `mosaic:patch`**: Added `PROTOCOL_PROP_CONSTRAINTS` (`invalid-prop` runtime validation + Draft-2020-12 `allOf` / `if-then` branches across all 34 components in `mosaic.protocol.schema.json`), implemented `applyProtocolPatch` + `{ type: 'mosaic:patch', ops }` supporting JSON Pointer (`/children/0/...`) and `@id/<id>/...` paths with prototype-pollution guards, allowed `@mosaic/ui/protocol/core` & modular CSS slices in `verify_ui_live`, upgraded `examples/vite-ai-workspace`, and bumped CI/Pages/Release workflows to Node 24.

## 7.0.0

### Modular Protocol Core, ReDoS/Origin Hardening, Canonical Schema & Real Tailwind v4 Gate
- **Modular Plugin Architecture & `@mosaic/ui/protocol/core`**: Split `MosaicRenderer` into `createMosaicRenderer(plugins)` with `coreProtocolPlugin`, `formProtocolPlugin`, `dataProtocolPlugin`, and `agentProtocolPlugin`, plus standalone `@mosaic/ui/protocol/core` (`MosaicCoreRenderer`, `McpCoreAppHost`, `17.91 KB` transitive-gzip — 57% lighter than full `@mosaic/ui/protocol`).
- **Canonical Machine-Readable Protocol Schema (`mosaic.protocol.schema.json`)**: Auto-generated JSON Schema Draft-2020-12 (`@mosaic/ui/protocol.schema.json` + MCP resource `mosaic://protocol-schema`) documenting all 34 allowlisted components, text/children conventions, `DataTable` column formatters, `Form` validation constraints, and `validate_ui_protocol` `streaming` support.
- **Zero-SSR Overlays, A11y & Security Hardening**:
  - Unified all floating overlays (`Select`, `Combobox`, `TimePicker`, `DropdownMenu`, `Tooltip`, `Popover`, `HoverCard`, `DatePicker`) onto lazy `FloatingPortal` so closed/SSR renders execute zero `useLayoutEffect` hooks across React 18/19.
  - Added `id` forwarding to `Select` (fixing `FormErrorSummary` click focus), wired `useFieldContext()` into `Switch`, added static nested-quantifier ReDoS regex validation (`isSafeRegexPattern`), and enforced same-origin/webview default origin filtering on `McpAppHost`.
- **Clean CSS Separation, Guide Coverage & Zero-Illusion Verification**:
  - Extracted true standalone `styles/layout.css` (`2.28 KB` gzip) from `productivity.css`, added `@mosaic/ui/protocol.css` (`8.41 KB` gzip), expanded `COMPONENT_GUIDES` (`28` entries including `form` and `protocol`), wired real `@tailwindcss/vite` compiler verification and `--omit=dev` isolated MCP degraded-audit checks into `verify:smoke`, and expanded `verify:visual` to `18` OS-partitioned surfaces (`win32` + `linux`).

## 6.3.0

### Interactive Protocol Forms, Two-Way VS Code Protocol Host & React 18 SSR Parity
- **Controlled Interactive Form Primitives in `@mosaic/ui/protocol`**: Expanded `PROTOCOL_COMPONENTS` to 34 components (`+Form`, `+Field`, `+Fieldset`, `+FormErrorSummary`, `+TextField`, `+Textarea`, `+NumberField`, `+Select`, `+Checkbox`, `+Switch`) with declarative field validation (`required`, `minLength`, `maxLength`, `min`, `max`, `pattern`), accessible `FormErrorSummary` links, form reset handling, and verified structured `values` payloads emitted through `mosaic:action`.
- **Interactive Two-Way Protocol Mode in `mosaic-ui-preview` (VS Code Extension)**: Added `.mosaic.json` / `.protocol.json` live preview support wrapping `McpAppHost`, handling bidirectional `mosaic:ready` ack, live streaming `mosaic:render` pushes on edit, streaming partial repair toggle, and an in-panel `mosaic:action` Event Inspector logged to VS Code's `Mosaic UI Protocol` output channel (with shared `__MOSAIC_VSCODE_API__` guard preventing double `acquireVsCodeApi()` errors).
- **React 18 SSR & CI Linux Baseline Fix**: Introduced SSR-safe `useIsomorphicLayoutEffect` across all layout-measuring primitives (`Portal`, `useFloatingPosition`, `ContextMenu`, `Dialog`, `SegmentedControl`, `Tabs`, `TextField`) resolving React 18 `renderToString` warnings, and added `--seed-missing` to `verify-visual.mjs` so GitHub Actions generates and uploads real `linux-visual-baselines` artifacts.

## 6.2.0

### Streaming Data Protocol, VS Code Host Bridge & Tailwind v4 Interop Gate
- **Streaming `DataTable`, `Tabs`, and `Accordion` in `@mosaic/ui/protocol`**: Expanded `PROTOCOL_COMPONENTS` to 24 components with declarative JSON cell formatters (`'text' | 'number' | 'code' | 'status'`, zero JS functions) and incremental trailing `<Skeleton>` fallback during `streaming` validation.
- **`McpAppHost` `mosaic:ready` & `acquireVsCodeApi` Bridge**: Added `{ type: 'mosaic:ready', protocolVersion: '6.2' }` mount handshake, cached `acquireVsCodeApi()` posting for VS Code webviews, and optional `allowedOrigins` enforcement on incoming `MessageEvent`s.
- **Tailwind v4 Interop Verification & CI Linux Baseline Artifacts**: Verified `mosaic-ui tokens build --out-tailwind` alongside `@mosaic/ui/actions.css` in Vite builds, asserted `@layer utilities` precedence over `.ui-btn` without `!important` in real Chromium, and uploaded `linux-visual-baselines` artifacts in GitHub Actions.

## 6.0.1

### Live Contract Fixes & Verification Parity
- **Starter Kit TypeScript Integrity (`examples/vite-ai-workspace/src/App.tsx`, `tsconfig.json`, `package.json`)**: Fixed `ToolCallCard` props (`argsJson` + `'completed' | 'failed'` status), wired required controlled `value` & `onChange` on `PromptComposer`, aligned `AST Primitives` counter (`103`), and enforced `tsc --noEmit` directly inside `scripts/verify-consumer-smoke.mjs` so future starter-kit type regressions fail immediately.
- **Zero-Coupling `validate_ui_protocol` & CI `react-compat` Fix (`bin/mosaic-mcp.mjs`, `.github/workflows/ci.yml`)**: Added on-the-fly TypeScript transpilation fallback for `src/components/ui/protocol/schema.ts` in Node when `dist-lib/` has not been built yet, and added `npm run build:lib` before `npm test` in the CI `react-compat` matrix job.
- **CLI `protocol` Barrel Support (`bin/mosaic-ui.mjs`)**: Added directory-barrel module resolution (`resolveModuleEntryFile`) and `CSS_DOMAIN_MAP` entries so `mosaic-ui list`, `add protocol`, `diff protocol`, and `update` copy and diff `src/components/ui/protocol/*` cleanly (restoring the `compose_screen` -> CLI contract).
- **Expanded Smoke & Benchmarks (`scripts/verify-consumer-smoke.mjs`, `scripts/generate-benchmarks.mjs`)**: Exercised `@mosaic/ui/protocol`, `@mosaic/ui/actions.css`, `Dialog.Root`, and `Tabs.Root` across packed-tarball consumer checks, and included `protocol.js`, `actions.css`, and `agent.css` in `docs/BENCHMARKS.md`.

## 6.0.0

### Agentic Generative UI Protocol (`@mosaic/ui/protocol`), MCP App Host & Ecosystem Launch Readiness
- **Safe Generative & Streaming Schema UI Runtime (`@mosaic/ui/protocol`)**: Added `src/components/ui/protocol/` (`schema.ts`, `MosaicRenderer.tsx`, `McpAppHost.tsx`) exported cleanly via `@mosaic/ui/protocol` (`dist-lib/protocol.js`).
  - `parseStreamingUiJson()`: deterministically balances incomplete quotes/braces/brackets emitted mid-stream by LLMs so `<MosaicRenderer partialJson={...} streaming />` streams smoothly with `<Skeleton>` fallbacks and zero `SyntaxError` crashes.
  - `validateUiProtocol()`: allowlist validation across 21 Mosaic components, prototype-pollution (`__proto__`/`constructor`) stripping, `on*`/inline-HTML/dangerous-URL blocking (`javascript:`/`vbscript:`/`data:text/html`), and `maxDepth` (`12`) / `maxNodes` (`250`) DoS caps, backed by a React `ErrorBoundary` fallback.
  - Declarative action events (`onAction`) on `Button`, `ToolCallCard` (`approve`/`reject`), and `DiffViewer` (`accept_hunk`/`reject_hunk`), plus `<McpAppHost>` `postMessage` bridge (`mosaic:render` / `mosaic:theme` / `mosaic:action`) for MCP Apps & IDE Webviews.
- **MCP `validate_ui_protocol` Tool (`bin/mosaic-mcp.mjs`)**: Added real-time protocol validation (`validate_ui_protocol`) and `@mosaic/ui/protocol` screen blueprints in `compose_screen`, plus `@mosaic/ui/protocol` aliasing inside `bin/verify-ui-live.mjs` sandbox.
- **NPM Provenance & GitHub Pages Path Safety**: Added configurable `VITE_BASE_PATH` in `vite.config.ts` and `npm publish --provenance --access public` + CI `build:lib`-before-`test` alignment in `.github/workflows/ci.yml` and `.github/workflows/release.yml`.

## 5.5.0

### Unified Headless Core (`useListbox`), Compound APIs & Modular Per-Domain CSS Subpaths
- **Unified `useListbox` Engine (`src/components/ui/primitives/useListbox.ts`)**: Upgraded `useListbox` with IME composition safety (`isComposingEvent`), optional buffered `typeahead`, `extraItemCount` (trailing dynamic actions), and cumulative-offset window virtualization supporting grouped headers — then migrated `Select`, `Combobox`, and `CommandPalette` to consume `useListbox` directly (zero duplicated listbox/virtualization logic).
- **Compound Component APIs (`Dialog.*` & `Tabs.*`)**: Added ergonomic, backward-compatible compound sub-components (`Dialog.Root`, `Dialog.Trigger`, `Dialog.Content`, `Dialog.Header`, `Dialog.Title`, `Dialog.Description`, `Dialog.Body`, `Dialog.Footer`, `Dialog.Close`, and `Tabs.Root`, `Tabs.List`, `Tabs.Trigger`, `Tabs.Content`) while keeping the concise `<Dialog title=... />` and `<Tabs items=... />` shorthands 100% intact.
- **Standalone Modular CSS Subpaths (`scripts/build-domain-css.mjs`, `dist-lib/*.css`)**: Emitted minified standalone domain stylesheets (`@mosaic/ui/actions.css`, `@mosaic/ui/inputs.css`, `@mosaic/ui/navigation.css`, `@mosaic/ui/overlays.css`, `@mosaic/ui/feedback.css`, `@mosaic/ui/data.css`, `@mosaic/ui/agent.css`, `@mosaic/ui/layout.css`, `@mosaic/ui/tokens.css`) pre-bundled with tokens, box-sizing, and `prefers-reduced-motion`, enforced via `verify:size` budgets.

## 5.1.0

### Zero-Illusion Hardening (CSS Reduced Motion, RTL Parity, Bundle Sandbox, AST Audit & Real Contrast)
- **Universal `@media (prefers-reduced-motion: reduce)` (`src/components/ui/styles/base.css`)**: Moved reduced-motion rules into the library CSS cascade layer (`dist-lib/styles.css`) so NPM consumers automatically inherit OS reduced-motion preferences rather than only the local Workbench app stylesheet.
- **Logical RTL Fixes (`feedback.css`, `overlays.css`, `inputs.css`, `data.css`, `actions.css`, `navigation.css`)**: Fixed `ToastProvider` center viewports (`inset-inline: 0; margin-inline: auto;` fixing RTL `translateX(-50%)` off-center shift), `.ui-toast__progress`, `.ui-drawer` slide direction, `.ui-switch__thumb`, `.ui-slider__bubble`, `.ui-timeline__item` connector, and `.ui-hold-btn__fill` — backed by stricter physical-direction checks in `scripts/verify-architecture.mjs`.
- **Virtualization & Portal ARIA Hardening (`Select.tsx`, `Combobox.tsx`, `CommandPalette.tsx`, `DropdownMenu.tsx`, `ContextMenu.tsx`, `Overlay.tsx`, `useFloatingPosition.ts`)**: Pinned `.ui-select__search` outside `.ui-select__listbox--scroll` so search stays sticky when scrolling 5,000 items, added variable-height cumulative metrics for grouped virtualized options, clamped `maxWidth` in `useFloatingPosition` across floating overlays, and ensured `role="none"` / `role="presentation"` wrappers in menus and `CommandPalette`.
- **Hardened `verify_ui_live`, AST `audit_ui_code` & DTCG Token Compiler**: Sandboxed `esbuild` import resolution in `bin/verify-ui-live.mjs` against host filesystem escapes + added `interactions` playback for live Portal verification; upgraded `auditUiCode` in `bin/mosaic-mcp.mjs` to real TypeScript Compiler AST traversal; expanded `bin/token-compiler.mjs` to 16 semantic pairs with `{alias}` resolution, `oklch()`, RGBA compositing, and strict failure on unparseable colors.
- **Platform Visual Baselines & Pure Node RSC Smoke Gate**: Partitioned visual baselines by OS (`tests/visual-baselines/<platform>/`, 15 surfaces including open Portals + `--require-baseline` strict mode), and added pure-Node evaluation of all 12 packed ESM subpaths in `scripts/verify-consumer-smoke.mjs`.

## 5.0.0

### Enterprise Scale, Visual Pixel Regression Gate & Zero-Bloat Release Architecture
- **Auto-Virtualized `Select` & `Combobox` (`src/components/ui/Select.tsx`, `Combobox.tsx`)**: Automatically enables windowed rendering when `options.length > 100` (or `virtualized={true}`, configurable `itemHeight = 38`), mounting `< 25` bounded `[role="option"]` DOM nodes for 5,000+ item lists with ARIA-neutral `role="presentation" aria-hidden="true"` spacers and keyboard-synced scroll offsets.
- **Enterprise `DataTable` (`resizableColumns`, `stickyFirstColumn`)**: Added RTL-aware pointer-drag column width resizing (`minWidth = 80px`, `role="separator"` handles) and logical CSS sticky first column (`inset-inline-start: 0`, `z-index: var(--z-sticky)`).
- **Mobile `Dialog` BottomSheet (`variant="sheet"`) & `Toast` Position + Touch Swipe**: Added bottom-anchored `variant="sheet"` on `Dialog` with grab handle (`.ui-sheet`), configurable `ToastProvider` `position` (`bottom-end | top-end | bottom-center | top-center`), and horizontal pointer swipe-to-dismiss (`>= 80px`) on `ToastCard`.
- **Visual Pixel Regression Gate (`scripts/verify-visual.mjs`, `npm run verify:visual`)**: Added zero-extra-dependency Playwright + `<canvas>` RGBA pixel diffing across 11 Light/Dark/RTL surfaces against committed golden PNG baselines (`tests/visual-baselines/`), wired into GitHub Actions CI.
- **Zero-Bloat Git Hygiene**: Untracked ~1.7 MB of generated release binaries (`*.vsix`, `tools/vscode-mosaic/media/vendor.js`, `tools/vscode-mosaic/dist/`, `docs/workbench-offline.html`) from `main` via `.gitignore` while building and attaching them cleanly via `.github/workflows/ci.yml` and `.github/workflows/release.yml`.

## 4.1.0

### External-World Bulletproofing, Sandbox Security & SSR Hydration Parity
- **Sandboxed, Tarball-Safe & Pooled `verify_ui_live` (`bin/verify-ui-live.mjs`)**: Resolved all 12 `@mosaic/ui` subpaths from `dist-lib/*.js` first (so `verify_ui_live` works out-of-the-box inside published NPM tarballs without `src/subpaths`), blocked 100% of outbound Chromium network requests (`offline: true` + `page.route` abort recording `blockedNetworkRequests`), enforced hard execution timeout (`8s`), added warm shared browser pooling with unref'd idle TTL (`closeVerifyBrowser`), and surfaced actionable install hints when optional verifier deps are absent.
- **Serial JSON-RPC Queue (`bin/mosaic-mcp.mjs`)**: Chained pipelined stdio JSON-RPC requests through a sequential promise queue to eliminate async `stdout` race conditions.
- **SSR Hydration Safety (`src/components/ui/DatePicker.tsx`)**: Removed non-deterministic `new Date()` calls from render paths by introducing deterministic SSR anchoring + `referenceDate` prop + post-hydration `useEffect` sync, verified with real `renderToString` + `hydrateRoot` tests (`0` hydration errors).
- **100% `FieldContext` Coverage (`9/9` Form Modules)**: Wired `useFieldContext()` across `Textarea`, `NumberField`, `Combobox`, `DatePicker`, `TimePicker`, `PinInput`, `Slider`, `ExtraInputs` (`SearchInput`, `ColorPicker`, `TagInput`), and `SelectionControls` (joining `TextField` and `Select`) so `<Field>` never produces duplicate `<label>` elements.
- **Flagship `README.md` & Expanded Smoke/CI Gates**: Rewrote `README.md` for `v4.1` (eliminating stale `2.1.0.vsix` dead link), added `mosaic-ui tokens check`, `examples/vite-ai-workspace` real Vite bundle build, and packed-tarball `verify_ui_live` alias checks into `scripts/verify-consumer-smoke.mjs` and `.github/workflows/ci.yml`.

## 4.0.0

### Agent-Verified UI Compiler (Live Chromium MCP Verifier, DTCG Token Compiler & Starter Kit)
- **Closed-Loop Live Browser Verification via MCP (`verify_ui_live`)**: Added `bin/verify-ui-live.mjs` and wired async `verify_ui_live` into `bin/mosaic-mcp.mjs`. Coding Agents can now compile any generated React TSX/JSX snippet in-memory with `esbuild`, mount it in real Headless Chromium with `@mosaic/ui` CSS layers (supporting `light`/`dark`, `ltr`/`rtl`, `en`/`vi`, and mobile `375px` viewports), and receive real `axe-core` WCAG 2.1 AA, `color-contrast`, runtime error, and viewport overflow diagnostics before replying to users.
- **W3C DTCG Token Compiler & Tailwind v4 `@theme` Bridge (`mosaic-ui tokens build|check`)**: Added `bin/token-compiler.mjs` and the `tokens` CLI subcommand to validate Light/Dark WCAG AA contrast ratios on any W3C DTCG `.tokens.json` file (including Figma Tokens Studio exports) and compile both `@layer mosaic.tokens` CSS and Tailwind v4 `@theme` bridges.
- **Production Starter Kit & Empirical Benchmarks**: Added `examples/vite-ai-workspace/` showcasing an AI Agent Workspace built with tree-shaken `@mosaic/ui` domain subpaths, and added `scripts/generate-benchmarks.mjs` -> `docs/BENCHMARKS.md` with live measured transitive gzip sizes and `verify_ui_live` latency.

## 3.5.0

### Zero-Friction Developer Lifecycle & CSP-Hardened IDE Preview
- **Eliminated `'unsafe-eval'` in VS Code Preview (`tools/vscode-mosaic/src/extension.ts`)**: Replaced `new Function(...)` dynamic evaluation with a strict CSP Blob URL factory loader (`script-src ... blob:`, zero `'unsafe-eval'`) with generation-based race protection and immediate `URL.revokeObjectURL` cleanup.
- **CLI v2 Full Copy-Own Lifecycle (`bin/mosaic-ui.mjs`)**: Added 4 lifecycle commands alongside `list` and `add`:
  - `mosaic-ui init`: detects Vite/Next.js/React, writes `mosaic.json`, installs `tokens.css` & `base.css`, and checks required peer dependencies (`react`, `react-dom`, `lucide-react`).
  - `mosaic-ui diff [--check]`: compares SHA-256 hashes and line counts of copy-owned components against upstream `@mosaic/ui` (supports CI drift checking via `--check`).
  - `mosaic-ui update [modules...]`: safely refreshes already-copied components, hooks, and CSS slices to the latest upstream version.
  - `mosaic-ui doctor`: audits consumer `package.json`, token setup, missing root providers (`TooltipProvider`, `ToastProvider`, `ConfirmProvider`), and blocking `confirm()`/`alert()` calls.

## 3.1.0

### Zero-Drift Architecture (Unified Headless -> Styled, True preserveModules Tree-Shaking, Modal `inert` & FieldContext)
- **Single-Source-of-Truth Headless Layer**: Refactored styled `Dialog` and `Slider` to consume `useDialog` and `useSlider` directly (zero duplicated presence, focus-trap, RTL pointer/keyboard, or reset logic).
- **Modal Background `inert` Isolation**: Added ref-counted `useBackgroundInert` (`src/components/ui/core/useFocusTrap.ts`) inside `useDialog` so open modals (including nested stacked dialogs) isolate background DOM subtrees with `inert` + `aria-hidden="true"`, plus `description` -> `aria-describedby` support on `Dialog`.
- **True Module-Level Tree-Shaking & Transitive Bundle Gate**: Enabled `preserveModules: true` in `vite.lib.config.ts` (eliminating the `58.7 KB` coalesced `Form` chunk so importing individual components pulls only their own module) and upgraded `scripts/verify-size.mjs` to measure **total transitive gzip size** across the full local ESM dependency graph of each entrypoint.
- **`FieldContext` & Uncontrolled `SelectionControls`**: Added `FieldContext` (`src/components/ui/core/fieldContext.ts`) so `<Field>` composes natively with `TextField` and `Select` with zero duplicate `<label>` elements, and upgraded `Checkbox`, `Switch`, and `RadioGroup` with `defaultChecked`/`defaultValue` + `useFormReset` for full uncontrolled native `<form>` support.
- **Compact MCP Registry Index & Real Vite Consumer Smoke Build**: Added `mosaic://registry/index` (~10x smaller LLM index) to `bin/mosaic-mcp.mjs`, upgraded `scripts/verify-consumer-smoke.mjs` to run a **real `vite build`** against the packed NPM tarball, and added direct unit tests covering all 11 previously untested components (`src/components/ui/__tests__/v31.test.tsx`).

## 3.0.0

### Phase 3 — AI-Native UI Ecosystem, Headless Primitives, MCP Server v2 & Release Pipeline
- **Headless Primitives Layer (`@mosaic/ui/primitives`)**: Extracted zero-styling behavior, WAI-ARIA, RTL, and keyboard state hooks (`useDialog`, `useSlider`, `useListbox`) plus core headless utilities (`Portal`, `Slot`, `useFloatingPosition`, `useFocusTrap`, `useScrollLock`, `useFormReset`, `isRtlElement`) into `src/components/ui/primitives/` and exported as `@mosaic/ui/primitives` for Tailwind v4 and custom design systems.
- **MCP Server v2 (`bin/mosaic-mcp.mjs`)**: Added `validate_theme_contrast` (real WCAG 2.1 relative-luminance math + automatic nearest AA-compliant hex override synthesis), `compose_screen` (deterministic domain subpath imports, provider stack, and CLI copy-own blueprint from natural-language intent), `audit_ui_code` v2 rules (`no-hardcoded-z-index`, `logical-rtl-css`), and the `mosaic://tokens` W3C DTCG resource.
- **Generic AST Prop-Type Fixture Synthesis (`tools/vscode-mosaic`)**: Upgraded `tools/vscode-mosaic/src/compiler.ts` to recursively synthesize valid editable JSON knobs for arbitrary unknown consumer components with custom `interface`/`type` object and array props — eliminating manual preset requirements in external repos.
- **Automated Release & Pages Pipeline (`.github/workflows/release.yml`)**: Added tag-driven (`v*`) CI/CD release automation running all verification gates (`typecheck`, `vitest`, `verify:arch`, `verify:size`, `verify:smoke`, Chromium `verify:browser`), packaging and attaching `.vsix`, NPM tarball, offline Workbench, and W3C tokens to GitHub Releases, optional NPM/Open VSX publish, and automatic GitHub Pages deployment.

## 2.5.0

### Phase 2 — Industrial Core, Form Architecture, W3C DTCG Tokens & Domain Subpaths
- **Full `forwardRef` Coverage on Interactive Form Controls**: Upgraded `Select`, `Combobox`, `DatePicker`, `TimePicker`, `Slider`, `PinInput`, `Checkbox`, `Switch`, `RadioGroup`, `NumberField`, `SearchInput`, `ColorPicker`, `TagInput`, `Fieldset`, and `FormErrorSummary` to forward DOM refs cleanly for React Hook Form, Zod, and focus-management ergonomics.
- **Native `<form>` Participation & `form.reset()`**: Added `useFormReset` (`src/components/ui/core/useFormReset.ts`), wired native `<input type="hidden">` submission into `Slider`, `PinInput`, `TagInput`, and `ColorPicker` (joining `Select`, `Combobox`, `DatePicker`, `TimePicker`), and bound all custom controls to ancestor `<form>` `reset` events.
- **Form Composition Primitives**: Added `<Field>`, `<Fieldset>`, and `<FormErrorSummary>` (`src/components/ui/Form.tsx`) to automatically wire `htmlFor`, `aria-describedby`, `aria-invalid`, `aria-required`, and click-to-focus error summary navigation.
- **W3C DTCG Token Export + `--z-*` & `--space-*` Scales**: Added architectural spacing (`--space-1`..`--space-8`) and elevation (`--z-base`..`--z-tooltip: 100`) scales to `src/styles/tokens.css`, eliminated all 10 hardcoded `z-index` literals across UI stylesheets (enforced permanently in `scripts/verify-architecture.mjs`), and generated W3C Design Tokens (`mosaic.tokens.json`, exported as `@mosaic/ui/tokens.json`).
- **8 Domain Subpath Exports**: Expanded `package.json` and `vite.lib.config.ts` with targeted tree-shakeable entrypoints (`@mosaic/ui/actions`, `/inputs`, `/navigation`, `/overlays`, `/feedback`, `/data`, `/layout`, `/agent` alongside `/button`, `/data-table`, `/tokens.json`) verified end-to-end by `npm run verify:smoke`.

## 2.2.0

### Phase 1 — Production Ironclad (Portal RTL, Behavioral RTL Parity, WCAG 1.4.13, Open-Overlay Browser Gate & CI Matrix)
- **Portal & Theme Parity**: Updated `Portal` (`src/components/ui/core/Portal.tsx`) to inherit `dir`, `data-perceptual`, `data-theme`, and surface inline token overrides; added first-class `[data-theme='dark']` alias alongside `[data-surface='dark']` in `src/styles/tokens.css` and aligned `AGENTS.md`.
- **React 18 + 19 `Slot` Ref Forwarding**: Converted `Slot` (`src/components/ui/core/Slot.tsx`) to `forwardRef` for full React 18 and React 19 parity.
- **Full Behavioral RTL Parity**: Added `isRtlElement` (`src/components/ui/core/rtl.ts`) and fixed RTL pointer geometry, visual fill/thumb anchoring, and `ArrowLeft`/`ArrowRight` direction across `Slider`, `ResizableSplit`, `SegmentedControl`, `Tabs`, `useFloatingPosition`, `ContextMenu`, and `StatCard` Sparkline.
- **WCAG 1.4.13 Tooltip & Live-Measured Floating Engine**: Wired `Tooltip` to attach `aria-describedby` directly onto focusable child elements and dismiss on `Escape`; added `useMemo` to `TooltipProvider`, accessible `aria-label` to `Popover`, `ResizeObserver` tracking to `useFloatingPosition`, and real DOM bounding measurement to `ContextMenu`.
- **Open-Overlay WCAG AA Fixes**: Fixed `aria-required-children` in `Select` (separated search bar outside `role="listbox"`) and `DatePicker` (proper `role="grid"` -> `role="row"` -> `role="gridcell"` calendar grid), plus removed low-contrast `opacity: 0.55` on `.ui-calendar__day--outside`.
- **100% UI String Localization**: Moved all 16 remaining hardcoded English UI/ARIA defaults (`CopyButton`, `HoldToConfirmButton`, `Select`, `Combobox`, `CommandPalette`, `DataTable`, `DatePicker`, `Spinner`, `SearchInput`, `EditableText`, `FileDropzone`, `Popover`) into `MosaicI18nProvider`.
- **CLI Path Safety & Real Consumer Verification**: Fixed `bin/mosaic-ui.mjs` custom `--dest` token placement (added `--tokens-dir`, preventing writes outside project root) and added `scripts/verify-consumer-smoke.mjs` (`npm run verify:smoke`) testing both CLI copy-own and `npm pack` tarball subpath imports under strict TypeScript.
- **Expanded Browser Gate & CI Matrix**: Extended `scripts/verify-browser-a11y.mjs` to audit **14 open-overlay portals** (`Dialog`, `Select`, `Combobox`, `DatePicker`, `DropdownMenu`, `Popover`, `CommandPalette` x Light & Dark), real-browser RTL Portal inheritance, real `Tab` focus-trap cycling, and RTL `Slider` keyboard inversion; upgraded `.github/workflows/ci.yml` with `verify:smoke`, `build:vscode-ext`, `browser-a11y`, and a **React 18.3 / React 19.1** compatibility matrix.

## 2.1.0

### Hardening & Convergence Sprint (Zero-Crash Auto-Knobs, 100% RTL, Full I18n, 26/26 Browser WCAG)
- Replaced regex-only Auto-Knobs metadata in `tools/vscode-mosaic` with single-source-of-truth AST registry resolution (`mosaic.registry.json` + consumer fallback) and shared Smart Fixture & Controlled-Prop Synthesizer (`tools/vscode-mosaic/src/fixtures.ts`), reducing Auto-Knobs mount crashes from `48/79` to **`0/79`** (verified automatically by Vitest).
- Added **Pin** mode, **`LTR | RTL`** direction toggle, **JSON knob editor**, and live two-way controlled state binding to `tools/vscode-mosaic` (`mosaic-ui-preview-2.1.0.vsix`).
- Hardened `StreamingMessage` Markdown to render **unclosed streaming code fences** without layout flash plus GFM tables (`src/components/ui/AgentUI.tsx`).
- Fixed `DataTable` virtualized scroll reset on search/sort/page changes and added defensive array defaults across list-driven primitives (`ToggleGroup`, `SegmentedControl`, `Tabs`, `Select`, `RadioGroup`, `DataTable`, `CommandPalette`, `Stepper`, `Breadcrumbs`, `FilterBuilder`, `DiffViewer`).
- Eliminated all remaining `18` physical directional CSS properties across `src/components/ui/styles/*.css` and added permanent RTL enforcement to `scripts/verify-architecture.mjs`.
- Localized all `26` remaining English ARIA/UI strings across `Dialog`, `DatePicker`, `CommandPalette`, `Pagination`, `Breadcrumbs`, `ResizableSplit`, `Stepper`, `TimePicker`, `TreeView`, `ExtraInputs`, `Feedback`, `Productivity`, and `Select` via `MosaicI18nProvider`.
- Expanded `scripts/verify-browser-a11y.mjs` from `4` to **all `26/26` component groups x Light & Dark (`52` surfaces)** with transitions disabled during measurement for zero timing flake.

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
