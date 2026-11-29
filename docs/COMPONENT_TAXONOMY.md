# Mosaic UI — Deep Research: Architecture, Taxonomy & Open-Source Design System Engineering

> Bilingual engineering reference (EN / VI) for designing, building, and maintaining an open-source React UI library that teams clone and use directly in production.
> Tài liệu nghiên cứu chuyên sâu (Song ngữ Anh / Việt) về kiến trúc kỹ thuật, phân loại toàn diện thành phần giao diện và chuẩn vận hành kho UI mã nguồn mở.

---

## 1. Strategic Positioning: Why Another React UI Library? (Định vị chiến lược)

Most open-source React UI libraries fall into one of two failure modes:
1. **Black-box monolithic packages** (hard to override CSS specificity, bloated runtime CSS-in-JS, locked into rigid theme objects).
2. **Copy-paste snippet collections** (inconsistent accessibility, missing keyboard/IME edge cases, no shared overlay stack, no automated test suite, breaks when customized).

**Mosaic UI's Clone-and-Use Model** combines:
- **Zero-Runtime Token CSS + `@layer` readiness**: Plain CSS variables (`--bg-surface`, `--accent`, `--radius-md`) with explicit transitions and zero CSS-in-JS hydration overhead.
- **Built-in Bilingual (`VI | EN`) Workbench**: Anyone who pulls the repo gets an interactive visual playground, behavioral usage rules (`When to use`, `Avoid when`, `A11y`), WCAG contrast tooling, and live composed screens right inside `npm run dev`.
- **Production Hardening by Default**: LIFO Overlay Escape Stack, IME composition safety (Vietnamese Telex/VNI & CJK), rAF-throttled floating geometry, `useControllableState`, and Vitest accessibility tests.

---

## 2. Core Engineering Foundations (5 Trụ cột kỹ thuật bắt buộc)

### 2.1 State & Composition Contracts
- **Controlled / Uncontrolled Symmetry (`useControllableState`)**: Every stateful component (`Select`, `Combobox`, `Slider`, `DatePicker`, `PinInput`, `TreeView`, `ResizableSplit`, `NumberField`) must accept both `value`+`onChange` and `defaultValue` without throwing React controlled/uncontrolled warnings.
- **Native Form Participation**: Inputs must expose `id`, `name`, `disabled`, `required`, `aria-invalid`, and `aria-describedby` cleanly so they compose with native `<form>`, React 19 Form Actions, React Hook Form, and Zod without wrappers.
- **Ref Forwarding & Event Chaining**: Consumers attaching `ref` or `onClick`/`onKeyDown` must compose cleanly rather than overwriting internal handlers.

### 2.2 Overlay Stacking & Top-Layer Mechanics (`OverlayStack`)
A naive Portal implementation breaks in real apps due to 3 classic bugs:
1. **Cascading Escape Bug**: A `<Select>` or `<Popover>` opened inside a `<Dialog>` both listen to `document` `keydown`. Pressing `Escape` closes **both** overlays simultaneously instead of popping only the topmost layer.
   - *Solution*: A **LIFO Overlay Stack (`overlayStack`)** where each mounted overlay registers a unique ID on mount and only reacts to `Escape` if `isTopOverlay(id)` is `true`.
2. **Stacking Context Traps**: CSS properties like `transform`, `filter`, `backdrop-filter`, `perspective`, or `contain: layout` create new stacking contexts that trap `position: fixed` elements.
   - *Solution*: Mount floating layers via `Portal` directly into `document.body` while observing *only* the direct ancestor chain (never global `subtree: true`) to inherit `data-surface`, `data-accent`, `data-radius`, and inline token overrides.
3. **Viewport Collision & Scroll Thrashing**: Listening synchronously to `scroll` events triggers layout thrashing at 60–120Hz.
   - *Solution*: Batch `getBoundingClientRect()` measurements inside `requestAnimationFrame` with `{ passive: true }` listeners, auto-flipping vertical placement near viewport edges and clamping horizontal coordinates inside an `8px` margin.

### 2.3 Focus Management & Input Modalities
- **Focus Trapping vs Focus Containment**: Modals (`Dialog`, `CommandPalette`, `AlertDialog`) trap `Tab`/`Shift+Tab` inside visible focusable nodes, lock body scroll, and restore focus to the exact trigger element on close. Non-modal popovers (`Select`, `DropdownMenu`, `Popover`) close on outside click without blocking page scroll.
- **Roving `tabindex` vs `aria-activedescendant`**:
  - Toolbars, `Tabs`, `SegmentedControl`, `DropdownMenu`, and `TreeView` move DOM focus directly using roving `tabindex={0 | -1}`.
  - `Combobox` keeps DOM focus inside the text `<input>` while tracking highlighted options visually so typing and screen-reader announcements never conflict.
- **Exit Presence Lifecycle (`usePresence`)**: Overlays stay mounted during exit animations (`entering -> open -> exiting`) and bypass exit timers automatically when `prefers-reduced-motion: reduce` is enabled.

### 2.4 Internationalization & IME Composition Safety (Bảo vệ bộ gõ tiếng Việt / CJK)
In Vietnamese (Telex/VNI) and East Asian IMEs, pressing `Enter`, `Backspace`, or letter keys during active composition (`event.nativeEvent.isComposing === true` or `keyCode === 229`) commits accented characters—it does **not** mean "submit form" or "select highlighted option".
- Every keyboard handler in `Combobox`, `CommandPalette`, `Select`, and `PinInput` must guard against active IME composition (`if (isComposingEvent(event)) return;`).

### 2.5 Performance & Motion Hygiene
- **Zero `transition: all`**: Transitions name exact GPU-composited or color properties (`transform`, `opacity`, `background-color`, `border-color`).
- **GPU Sliding Indicators**: `SegmentedControl` and `Tabs` measure `offsetLeft`/`offsetWidth` via `ResizeObserver` and animate via `translate3d(x, 0, 0)`, skipping `setState` whenever geometry is unchanged.
- **Deferred Filtering & Row Memoization**: `DataTable` filters via `useDeferredValue` and memoizes row components (`React.memo`) so typing in a filter input stays responsive even with thousands of rows.

---

## 3. The 4-Dimensional Button Matrix (Ma trận nút bấm 4 chiều)

Buttons are the highest-frequency interactive primitive in any interface. Treating buttons as just `primary | secondary` causes teams to invent inconsistent hacks. A complete system models **4 orthogonal dimensions**:

### Dimension A — Visual Emphasis Hierarchy (8 levels)
| Variant | Vietnamese | Contrast / Fill | Usage Rule |
| :--- | :--- | :--- | :--- |
| `primary` | Chính (Đặc) | Solid `--accent` + `--text-on-accent` | **Max 1 per screen region.** Main conversion or commit action. |
| `secondary` | Phụ (Bề mặt) | `--bg-surface` + `--border-strong` | Equal-weight alternatives alongside primary (`Cancel`, `Export`). |
| `soft` | Nhấn nhẹ | `--accent-soft` + `--accent-text` | Medium emphasis inside dense cards/toolbars without competing with `primary`. |
| `outline` | Viền nổi | Transparent + `1px solid --accent` | Brand-aligned secondary trigger on clean backgrounds. |
| `ghost` | Mờ / Không viền | Transparent, hover `--bg-subtle` | Dense toolbars, table row actions, modal close buttons. |
| `destructive` | Hủy / Nguy hiểm | Solid `--danger` (plus soft danger in menus) | Irreversible actions (`Delete`, `Revoke`). Pair with `useConfirm()`. |
| `link` | Liên kết | Inline underlined `--accent-text` | Low-emphasis inline navigation or secondary escape hatches. |

### Dimension B — Behavioral & Structural Archetypes (11 patterns)
1. **Standard `Button`**: Single click or form submit (`type="button | submit | reset"`).
2. **`IconButton`**: Square hit target (`32/38/44px`), **mandatory `aria-label` in TypeScript**, paired with `Tooltip`.
3. **`ToggleButton`**: Stateful binary press (`aria-pressed="true | false"`).
4. **`ToggleGroup`**: Connected single-select or multi-select toggle buttons (e.g., `B / I / U` formatting).
5. **`SegmentedControl`**: Connected 2–5 mutually exclusive mode tabs (`role="radiogroup"` + sliding pill).
6. **`SplitButton`**: Primary action button merged with an attached `DropdownMenu` arrow trigger (`role="group"`).
7. **`ButtonGroup`**: Border-collapsed cluster for related actions (`Copy` + `Export` + `Share`).
8. **`CopyButton`**: Self-contained clipboard action (`Copy` -> `Copied ✓` feedback + `useClipboard`).
9. **`Async / ActionButton`**: Prevents double-submit during `Promise` execution with spinner & `aria-busy`.
10. **`HoldToConfirmButton`**: Press-and-hold radial/bar fill (1.2s) for high-risk actions without modal fatigue.
11. **`FileTriggerButton`**: Accessible trigger forwarding click to hidden `<input type="file">`.

### Dimension C — Ergonomic Sizing & Touch Targets
- `xs` (`26px`): Ultra-dense data grid cells (desktop pointer only).
- `sm` (`32px`): Compact headers, filter bars, inline table toolbars.
- `md` (`38px`): Default form and dialog action height.
- `lg` (`44px`): Touch-compliant primary actions (`>= 44×44px` WCAG 2.2 Target Size).

### Dimension D — `<button>` vs `<a href>` Semantics
- Actions that mutate state or open overlays **must** be `<button>`.
- Navigation that changes URL **must** render `<a>` (supporting `Cmd/Ctrl+Click`, middle-click, copy link).

---

## 4. Exhaustive 12-Domain UI Component Taxonomy (~95 Patterns)

To serve SaaS dashboards, admin consoles, design/code workspaces, data platforms, e-commerce, and AI productivity apps, the full interface universe spans **12 domains**:

### Domain 1: Tokens & Foundations (5 primitives)
`ColorTokens` (light/dark + semantic status), `TypographyScale` (strict 3-size body + `tabular-nums`), `SpacingDensity` (`compact / default / comfortable`), `RadiusScale`, `Elevation & FocusRing`.

### Domain 2: Layout & Spatial Architecture (10 patterns)
`Box`, `Stack (VStack / HStack)`, `Grid` (CSS Grid + responsive auto-fit), `Container`, `Divider`, `AspectRatio`, `ScrollArea`, `ResizableSplit` *(Built)*, `AppShell` (Header + Sidebar + Mobile Drawer), `Masonry / BentoGrid`.

### Domain 3: Typography & Content Primitives (8 patterns)
`Heading`, `Text` (clamp / truncate), `Link`, `InlineCode`, `CodeBlock` *(Built)*, `Kbd`, `Blockquote`, `Prose` (65ch reading measure).

### Domain 4: Actions & Triggers (11 patterns — full Button Matrix above)
`Button` *(Built - 6 variants)*, `IconButton` *(Built)*, `ToggleButton` *(Built)*, `SplitButton` *(Built)*, `ButtonGroup` *(Built)*, `CopyButton` *(Built)*, `SegmentedControl` *(Built)*, `DropdownMenu` *(Built)*, `ToggleGroup`, `HoldToConfirmButton`, `FileTriggerButton`.

### Domain 5: Text, Numeric & Code Inputs (10 patterns)
`TextField` *(Built + password reveal + Escape clear)*, `Textarea` *(Built + autoResize)*, `NumberField` *(Built + min/max/step)*, `PinInput` *(Built + OTP paste)*, `SearchInput` (shortcut hint + debounced), `MaskedInput` (phone/card/tax ID), `TagInput` (freeform tags), `ColorInput / SwatchPicker`, `EditableText` (inline click-to-edit), `RichTextEditor` (optional extension).

### Domain 6: Selection & Choice Controls (11 patterns)
`Checkbox` *(Built + indeterminate)*, `CheckboxGroup`, `CheckboxCard`, `Switch` *(Built)*, `RadioGroup` *(Built)*, `RadioCard`, `Select` *(Built + Portal + search + typeahead + groups)*, `NativeSelect`, `Combobox` *(Built + multi-tag + creatable + paste CSV + IME safe)*, `Listbox`, `Slider` *(Built + floating bubble + keyboard)*.

### Domain 7: Date, Time & File Inputs (6 patterns)
`Calendar` *(Built)*, `DatePicker` *(Built + presets)*, `DateRangePicker` *(Built + hover preview)*, `TimePicker`, `DateTimePicker`, `FileDropzone` *(Built + size validation + progress)*.

### Domain 8: Navigation & Wayfinding (9 patterns)
`Tabs` *(Built + sliding indicator)*, `Breadcrumbs` *(Built)*, `Pagination` *(Built + smart ellipsis)*, `Stepper` *(Built)*, `CommandPalette` *(Built + Cmd/Ctrl+K + IME safe)*, `Navbar`, `SidebarNav` (nested collapsible), `TableOfContents` (scroll-spy), `SkipToContent`.

### Domain 9: Overlays & Floating Layers (9 patterns)
`Portal` *(Built + targeted ancestor observer)*, `OverlayStack` *(Built - LIFO Escape isolation)*, `Dialog` *(Built - Modal & Drawer + focus trap + exit transition)*, `ConfirmDialog / useConfirm` *(Built - Promise API)*, `Popover` *(Built)*, `Tooltip` *(Built)*, `HoverCard`, `ContextMenu` *(Built)*, `BottomSheet` (mobile touch swipe-down).

### Domain 10: Feedback & System Status (8 patterns)
`Alert` *(Built)*, `Toast` *(Built + countdown bar + hover pause + action + `toast.promise()`)*, `Banner`, `Progress` *(Built)*, `ProgressRing`, `Spinner` *(Built)*, `Skeleton` *(Built)*, `EmptyState` & `ErrorFallback`.

### Domain 11: Data Display & Visualization (11 patterns)
`DataTable` *(Built - deferred search, 3-state sort, column toggle, CSV export, Shift+Click range select, pagination, loading, empty)*, `TreeView` *(Built - keyboard nav + search auto-expand)*, `StatCard` *(Built - interactive hover SVG sparkline)*, `Timeline` *(Built)*, `Accordion` *(Built - CSS grid-row + arrow keys)*, `Avatar` & `AvatarGroup` *(Built)*, `Tag` & `StatusBadge` *(Built)*, `DescriptionList` (key-value inspector), `VirtualizedList` (10k+ row windowing), `BarList`.

### Domain 12: Productivity, Workflow & AI Patterns (6 patterns)
`FormField / ValidationController`, `FilterBuilder` (query rule chips), `DiffViewer`, `PromptComposer` (auto-grow + attachments + Enter/Shift+Enter), `StreamingMessage`, `NotificationInbox`.

---

## 5. Quality Benchmark Rubric for Every Component (Tiêu chuẩn nghiệm thu mỗi component)

Before marking any component `Approved` in Mosaic UI's workbench, verify all **6 gates**:
1. **Keyboard Completeness**: Operable 100% via `Tab`, `Shift+Tab`, `Arrow` keys, `Home`/`End`, `Enter`/`Space`, and `Escape`.
2. **IME Safety**: Vietnamese/CJK composition (`isComposing`) never triggers premature selection or submission.
3. **Overlay Isolation**: Nested overlays pop strictly one layer per `Escape` via `OverlayStack`.
4. **Token & Surface Parity**: Passes WCAG AA (`>= 4.5:1`) across Light, Dark, and custom `--accent` / `--radius` overrides (including inside Portals).
5. **Motion Discipline**: Uses explicit CSS transitions (`transform`, `opacity`, `background-color`), never `transition: all`, and respects `prefers-reduced-motion: reduce`.
6. **Automated Test Coverage**: Every state transition, ARIA role/attribute, and keyboard shortcut is verified in `primitives.test.tsx` via Vitest + Testing Library.
