# @mosaic/ui

Open-source, clone-and-use React 18/19 UI library with a built-in bilingual (`VI | EN`) visual inspector, usage guide, and component taxonomy inside the repository.

Thư viện React UI mã nguồn mở kéo về dùng trực tiếp, tích hợp sẵn trình xem trực quan song ngữ (`VI | EN`), hướng dẫn sử dụng chi tiết và bản đồ phân loại component ngay trong VS Code / IDE.

## Quick Start (Clone & Use)

```sh
git clone <your-repo-url> mosaic-ui
cd mosaic-ui
npm install
npm run dev   # Open visual inspector, usage guides (VI/EN), and taxonomy map
```

Import components directly from `src/components/ui` inside your app, or build the standalone library package:

```tsx
import '@mosaic/ui/styles.css';
import { Button, Dialog, Select, ToastProvider, ConfirmProvider } from '@mosaic/ui';

export function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Button variant="primary">Publish release</Button>
      </ConfirmProvider>
    </ToastProvider>
  );
}
```

## Architecture & Documentation

- [Component Taxonomy & Button Archetypes (EN/VI)](docs/COMPONENT_TAXONOMY.md): Full 8-group breakdown (52 standard patterns) and 7 button archetypes.
- Interactive workbench tabs (`npm run dev`):
  - **Components / Thành phần**: Live visual playground, prop controls, `VI | EN` usage guide (`When to use`, `Avoid when`, `Keyboard & Accessibility`), props table, and evaluation rubric.
  - **Interfaces / Giao diện mẫu**: Full screens composed from library primitives (`Operations`, `IDE Split`, `Release Flow`, `Settings`).
  - **Taxonomy / Phân loại**: Visual coverage matrix of all 8 groups and button archetypes.
  - **Tokens**: Live WCAG 2.1 contrast calculator and `:root` CSS variable exporter.

## Scripts

```sh
npm run dev        # Start visual inspector & bilingual guide
npm test           # Run Vitest unit & accessibility tests
npm run build:lib  # Build ESM bundle + TypeScript declarations into dist-lib/
npm run build      # Build workbench static site into dist/
```
