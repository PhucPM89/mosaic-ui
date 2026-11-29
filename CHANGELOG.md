# Changelog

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
