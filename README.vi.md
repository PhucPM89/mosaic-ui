<div align="center">

[English](README.md) · **Tiếng Việt**

# Mosaic UI

---

**Hệ thống UI React 18/19 zero-runtime & giao thức Generative UI 3 tầng dành cho AI Agent và ứng dụng Enterprise.**

**Stream JSON có cấu trúc từ mọi LLM. Kiểm chứng WCAG AA trên Chromium thật trước khi ship.**

<p>
  <a href="https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0"><img src="https://img.shields.io/github/v/release/PhucPM89/mosaic-ui?style=flat-square&label=release&color=E11D48" alt="Release v9.0.0" /></a>
  <a href="https://github.com/PhucPM89/mosaic-ui/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/PhucPM89/mosaic-ui/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" /></a>
  <a href="#mcp-server--chuẩn-giao-tiếp-ai-agent"><img src="https://img.shields.io/badge/MCP-9_tools_%C2%B7_6_resources-6366F1?style=flat-square" alt="MCP Server" /></a>
  <a href="#giao-thức-generative-ui-3-tầng"><img src="https://img.shields.io/badge/Protocol-35_nodes_%C2%B7_SEP--1865_%7C_AG--UI_%7C_A2UI-10B981?style=flat-square" alt="Generative UI Protocol" /></a>
  <a href="#benchmark--kiểm-định-thực-đo"><img src="https://img.shields.io/badge/React-18_%26_19-0EA5E9?style=flat-square" alt="React 18 and 19" /></a>
  <a href="#benchmark--kiểm-định-thực-đo"><img src="https://img.shields.io/badge/WCAG_AA-0_violations-059669?style=flat-square" alt="WCAG AA 0 violations" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-F59E0B?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <a href="https://phucpm89.github.io/mosaic-ui/"><strong>Workbench trực tuyến</strong></a> ·
  <a href="docs/COMPONENTS.md"><strong>Danh mục Component</strong></a> ·
  <a href="docs/BENCHMARKS.md"><strong>Benchmarks</strong></a> ·
  <a href="https://github.com/PhucPM89/mosaic-ui/releases"><strong>Releases</strong></a>
</p>

<p>
  <a href="#bắt-đầu-nhanh">Bắt đầu nhanh</a> ·
  <a href="#cách-mosaic-ui-hoạt-động">Kiến trúc</a> ·
  <a href="#giao-thức-generative-ui-3-tầng">Protocol 3 tầng</a> ·
  <a href="#mcp-server--chuẩn-giao-tiếp-ai-agent">MCP Server</a> ·
  <a href="#benchmark--kiểm-định-thực-đo">Benchmarks</a> ·
  <a href="#showcases--starter-kits">Showcases</a> ·
  <a href="#câu-hỏi-thường-gặp">FAQ</a>
</p>

<p>
  <code>npx mosaic-ui add button</code> &nbsp;·&nbsp; <code>npx mosaic-ui-mcp</code>
</p>

<br />

<a href="https://phucpm89.github.io/mosaic-ui/">
  <img src="docs/assets/hero-workbench.png" alt="Mosaic UI Protocol & Agent Sandbox Dark Mode — chỉnh JSON trực tiếp, đồng bộ AG-UI STATE_DELTA và biên dịch LLM Schema Draft-2020-12" width="100%" />
</a>

</div>

<br />

## Vì sao chọn Mosaic UI?

Các sản phẩm AI hiện đại cần đồng thời hai thứ: một **bộ React UI chuẩn accessibility cho người dùng** và một **giao thức Generative UI an toàn, có kiểm chứng cho AI Agent**.

`@mosaic/ui` hợp nhất cả hai trong một kiến trúc **0 CSS-in-JS runtime**:

- **Zero Runtime CSS & Tương thích Tailwind v4** — Toàn bộ token và component nằm trong `@layer mosaic.base, mosaic.tokens, mosaic.components` để Tailwind v4 và CSS dự án ghi đè sạch sẽ không cần `!important`, hỗ trợ đầy đủ `@media (forced-colors: active)` và `@container`.
- **Phân phối kép (Không khóa chặt vào thư viện)** — Cài qua 16 subpath NPM tree-shaking (`preserveModules`) **hoặc** copy mã nguồn thẳng vào dự án bằng `npx mosaic-ui add`, có `mosaic.lock.json` và `update --merge` 3 chiều không mất code đã sửa.
- **Giao thức Generative UI 3 tầng** — Stream JSON chưa hoàn chỉnh, **MCP Apps SEP-1865**, **AG-UI** (`STATE_SNAPSHOT` / RFC-6902 `STATE_DELTA` nguyên tử 6 phép toán) và **A2UI** (`updateComponents` / `updateDataModel`) qua engine thuần TypeScript (`15.65 KB` gzip, 0 KB React) vào 35 UI node đã kiểm định.
- **Vòng lặp kiểm chứng trên Chromium thật (`verify_ui_live`)** — Coding Agent không cần đoán UI mình viết có vỡ hay sai tương phản không; MCP Server tự bundle và chạy `axe-core` + tương phản màu + RTL + mobile 375px trên Headless Chromium trước khi trả lời.

---

## Bắt đầu nhanh

### 1. Copy-Own CLI (Toàn quyền sở hữu mã nguồn)

```sh
npx mosaic-ui init                                       # Nhận diện Vite/Next.js, tạo mosaic.json & tokens.css
npx mosaic-ui list                                       # Liệt kê 34 module có thể copy-own (gồm protocol)
npx mosaic-ui add button field select dialog agent-ui    # Copy TSX + core hooks + CSS tối thiểu
npx mosaic-ui diff --check                               # Phát hiện thay đổi cục bộ so với upstream
npx mosaic-ui update --merge                             # Merge 3 chiều an toàn (tạo .upstream khi xung đột)
npx mosaic-ui doctor                                     # Kiểm tra peer deps, tokens, providers & .upstream
```

### 2. Gói NPM — Subpath theo miền & Headless Primitives

```tsx
import '@mosaic/ui/styles.css'; // hoặc import lẻ @mosaic/ui/actions.css, @mosaic/ui/agent.css, @mosaic/ui/protocol.css
import { MosaicI18nProvider } from '@mosaic/ui';
import { Button } from '@mosaic/ui/actions';
import { Field, Select, TextField } from '@mosaic/ui/inputs';
import { Dialog, TooltipProvider, ConfirmProvider } from '@mosaic/ui/overlays';
import { ToastProvider } from '@mosaic/ui/feedback';
import { DataTable, StatCard } from '@mosaic/ui/data';
import { StreamingMessage, ToolCallCard, PromptComposer } from '@mosaic/ui/agent';

// Headless hooks không kèm CSS dành cho Tailwind v4 hoặc design system riêng:
// import { useDialog, useSlider, useListbox, Portal, Slot } from '@mosaic/ui/primitives';
```

### 3. Stream SSE trực tiếp từ AI Agent -> React UI (15 dòng)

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

> Chạy thử ngay SSE server tham chiếu 0 dependency: `node examples/ai-agent-live-stream/server.mjs` ([hướng dẫn](examples/ai-agent-live-stream/README.md)).

---

## Cách Mosaic UI hoạt động

```text
  LLM / AI Agent (OpenAI · Gemini · Anthropic · MCP Tool)
        │  1. Lấy JSON Schema gọn nhẹ qua compileLlmProtocolSchema()
        ▼
  Tầng truyền tải (HTTP SSE · NDJSON · postMessage · <iframe sandbox="allow-scripts">)
        │  2. Stream sự kiện mosaic:*, MCP Apps SEP-1865, AG-UI hoặc A2UI
        ▼
  @mosaic/ui/protocol/engine   [15.65 KB gzip · 0 KB React · Node / Edge / Worker]
        │  3. Sửa JSON đang stream, validate AST, áp dụng RFC-6902 STATE_DELTA nguyên tử
        ▼
  @mosaic/ui/protocol/core | /host | /protocol   [35 UI node đã kiểm định · memoized]
        │  4. Render $bind / visibleWhen / disabledWhen reactive không dùng eval()
        ▼
  MCP Server (`verify_ui_live`)   [Headless Chromium · axe-core · RTL · Mobile 375px]
```

---

## Giao thức Generative UI 3 tầng

Chỉ import đúng tầng runtime cần thiết:

| Entrypoint | Gzip thực đo | Cần React? | Chức năng chính |
|---|---:|:---:|---|
| `@mosaic/ui/protocol/engine` | **`15.65 KB`** | Không (`0 KB`) | `validateUiProtocol`, `parseStreamingUiJson`, `applyProtocolPatch`, `applyStateJsonPatch` (6-op RFC-6902 nguyên tử), `createProtocolStore`, `createProtocolSession`, `connectProtocolStream`, `compileLlmProtocolSchema` (`compact` / `openai-strict` / `gemini`), `adaptA2uiMessage`, `normalizeBridgeMessage` |
| `@mosaic/ui/protocol/core` | **`25.45 KB`** | Có | `MosaicCoreRenderer` (layout, typography, actions, inputs, alerts, gắn `ProtocolStateStore` qua `useSyncExternalStore`) |
| `@mosaic/ui/protocol/host` | **`25.29 KB`** | Có | `McpCoreAppHost`, `createMcpAppHost`, `useMcpHost`, `useProtocolSession` — hỗ trợ đầy đủ SEP-1865 (`ui/initialize`, `tool-input`, `resource-teardown`, cầu nối CSS `styles.variables`, `tools/call` hai chiều, `ResizeObserver` `size-changed`) |
| `@mosaic/ui/protocol` | **`58.06 KB`** | Có | Bộ renderer đầy đủ **35 node** (`DataTable`, `BarList`, `ToolCallCard`, `StreamingMessage`, `ProtocolForm`, `Tabs`, `Stepper`...) + `McpAppHost` |

### Trình biên dịch Schema gọn cho LLM (`compileLlmProtocolSchema`)

Sinh JSON Schema (Draft-2020-12, đã kiểm định Ajv) tối ưu riêng cho từng hãng LLM mà không làm phình context window:

```ts
import { compileLlmProtocolSchema } from '@mosaic/ui/protocol/engine';

// OpenAI Strict Mode (vỏ object { root }, enum chuẩn, payloadEntries/setStateEntries)
const openaiSchema = compileLlmProtocolSchema({ mode: 'openai-strict', maxDepth: 4 });

// Google Gemini (schema phẳng giới hạn độ sâu — 16.37 KB cho toàn bộ 35 node, 10.96 KB cho 16 node)
const geminiSchema = compileLlmProtocolSchema({ mode: 'gemini' });
```

---

## MCP Server & Chuẩn giao tiếp AI Agent

Kết nối coding agent (Antigravity, Cursor, Claude Code, VS Code) tới **`npx mosaic-ui-mcp`** (đã cấu hình sẵn trong [.vscode/mcp.json](.vscode/mcp.json)):

| Nhóm | Công cụ / Tài nguyên | Vai trò |
|---|---|---|
| **Tra cứu** | `list_components`, `get_component_spec`, `search_tokens` | Đọc AST props chuẩn hóa của 135 primitive & W3C DTCG tokens |
| **Kiểm toán tĩnh** | `audit_ui_code`, `validate_theme_contrast`, `validate_ui_protocol` | Kiểm tra AST TypeScript, toán học tương phản WCAG 4.5:1, validate protocol |
| **Sinh UI** | `compose_screen`, `get_llm_schema` | Ghép màn hình chuẩn a11y & biên dịch compact schema cho OpenAI/Gemini |
| **Kiểm chứng sống** | `verify_ui_live` | Bundle & chạy TSX trên Headless Chromium sandbox + `axe-core` |
| **Resources (6)** | `mosaic://registry/index`, `mosaic://registry`, `mosaic://protocol-schema`, `mosaic://tokens`, `mosaic://agents`, `mosaic://llms` | Ngữ cảnh máy-đọc trực tiếp cho phiên làm việc của Agent |

Các tệp hợp đồng đi kèm trong gói: **[AGENTS.md](AGENTS.md)** · **[.agents/skills/mosaic-ui/SKILL.md](.agents/skills/mosaic-ui/SKILL.md)** · **[llms.txt](llms.txt)** · **[mosaic.registry.json](mosaic.registry.json)** · **[mosaic.protocol.schema.json](mosaic.protocol.schema.json)** · **[mosaic.tokens.json](mosaic.tokens.json)**.

---

## Benchmark & Kiểm định thực đo

Mỗi bản phát hành đều đi qua toàn bộ cổng kiểm định tự động ([docs/BENCHMARKS.md](docs/BENCHMARKS.md)):

| Cổng kiểm định | Kết quả thực đo `v9.0.0` |
|---|---|
| **Unit, DOM, Ajv, SSE & MCP** (`npm test`) | **23/23 file · 150/150 tests PASS** |
| **WCAG AA & Tương phản trình duyệt thật** (`verify:browser`) | **56 bề mặt tĩnh + 14 Open-Overlay Portals + Protocol Sandbox (Sáng/Tối) — `0` lỗi** |
| **Iframe Sandbox E2E thật** (`verify:iframe`) | `<iframe sandbox="allow-scripts">` opaque origin · SEP-1865 + `ResizeObserver` + AG-UI delta **PASS** |
| **Chống hồi quy điểm ảnh** (`verify:visual`) | **18/18 bề mặt chuẩn (`win32`) · `0%` sai lệch pixel** |
| **Cổng kiến trúc** (`verify:arch`) | `0` màu cứng · `0` `transition: all` · `0` CSS RTL vật lý · `0` z-index cứng · RSC `"use client"` OK |
| **Consumer Smoke** (`verify:smoke`) | **10/10 PASS** — tarball (`354.4 KB`, `0` file test lọt gói), 16 ESM subpaths SSR, Tailwind v4 `@tailwindcss/vite`, starter kit |
| **Tương thích React 18 & 19** | Kiểm chứng thực tế SSR `renderToString` + Chromium E2E trên **React `18.3.1` & `19.1.0`** |
| **Kích thước bundle tree-shaken** (`verify:size`) | `Form` **3.54 KB** · `Button` **5.33 KB** · `primitives` **7.58 KB** · `agent` **9.95 KB** · `data-table` **13.81 KB** · `styles.css` **9.53 KB** (`layout.css` **2.68 KB**) |

---

## Showcases & Starter Kits

| Showcase | Xem trước | Mô tả |
|---|---|---|
| **AI Agent & Productivity** | <img src="docs/previews/productivity-ai.png" alt="AI Agent UI components" width="320" /> | `StreamingMessage` (Markdown memo hóa theo khối), `ToolCallCard` (phê duyệt HITL), `PromptComposer` (an toàn bộ gõ Telex/VNI), `Timeline` |
| **Operations Console** | <img src="docs/previews/recipe-operations.png" alt="Operations Console Recipe" width="320" /> | `DataTable` ảo hóa (kéo thả độ rộng cột & cột cố định RTL), `StatCard`, `BarList`, bộ lọc và drawer |
| **Enterprise Workspace** | <img src="docs/previews/recipe-workspace.png" alt="Enterprise Workspace Recipe" width="320" /> | Compound API `Dialog.*` / `Tabs.*`, `CommandPalette`, `TreeView` (RTL + roving `tabIndex`), `ResizableSplit` |

### Xem trước không cần server & Dự án mẫu

- **Extension VS Code / Antigravity / Cursor (`.vsix`)**: Cài `mosaic-ui-preview-9.0.0.vsix` từ [GitHub Releases](https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0) (`code --install-extension mosaic-ui-preview-9.0.0.vsix`) — bảo mật CSP `blob:` + CSPRNG nonce, hỗ trợ `*.preview.tsx`, chuyển nhanh `Light | Dark`, `LTR | RTL`, `VI | EN` (`Ctrl+Shift+M`).
- **Workbench Offline 1 tệp duy nhất**: Mở thẳng `workbench-offline.html` qua `file://` không cần server (`npm run build:offline` hoặc tải từ [Releases](https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0)).
- **Live Agent SSE Showcase**: [examples/ai-agent-live-stream/](examples/ai-agent-live-stream/README.md) — server SSE Node 0 dependency stream `STATE_SNAPSHOT`, `mosaic:render` và `STATE_DELTA` vào `useProtocolSession`.
- **Vite AI Workspace Starter**: [examples/vite-ai-workspace/](examples/vite-ai-workspace/README.md) — dự án React + Vite mẫu sử dụng `@mosaic/ui`.
- **Biên dịch W3C DTCG Token -> Tailwind v4**: `npx mosaic-ui tokens build brand.tokens.json --out-css src/styles/tokens.css --out-tailwind src/styles/mosaic-tailwind-theme.css`.

---

## Câu hỏi thường gặp

<details>
<summary><strong>Mosaic UI có xung đột với Tailwind CSS v4 không?</strong></summary>

Không. Toàn bộ CSS thư viện nằm trong `@layer mosaic.base, mosaic.tokens, mosaic.components`. Các utility class của Tailwind v4 (`@layer utilities`) luôn ghi đè sạch sẽ mà không cần `!important` (đã kiểm chứng trên Chromium thật trong `verify:browser` và trình biên dịch `@tailwindcss/vite` trong `verify:smoke`).

</details>

<details>
<summary><strong>Có thể dùng Generative UI Protocol trên Node/Edge backend mà không kéo theo React không?</strong></summary>

Có. Import từ `@mosaic/ui/protocol/engine` (`15.65 KB` gzip, hoàn toàn 0 KB React) để dùng `compileLlmProtocolSchema`, sửa JSON đang stream, kiểm định AST, RFC-6902 patch, `createProtocolStore`, `createProtocolSession`, `connectProtocolStream` và adapter A2UI/AG-UI/SEP-1865.

</details>

<details>
<summary><strong>Thư viện có tương thích cả React 18 lẫn React 19 và Next.js App Router (RSC) không?</strong></summary>

Có. Toàn bộ component tương tác hỗ trợ `forwardRef` chuẩn React 18/19, có sẵn `'use client';` đầu tệp (được khóa bởi `verify:arch`), vượt qua đánh giá SSR thuần Node trên toàn bộ 16 ESM subpath và đã kiểm thử E2E thực tế trên cả **React `18.3.1`** và **React `19.1.0`**.

</details>

<details>
<summary><strong>Nên cài qua NPM hay dùng Copy-Own CLI?</strong></summary>

Dùng **NPM subpaths** khi muốn nâng cấp phiên bản đồng bộ cho nhiều dự án. Dùng **`npx mosaic-ui add`** khi muốn sở hữu toàn bộ mã nguồn ngay trong repo — `mosaic.lock.json` lưu hash bản gốc để `npx mosaic-ui update --merge` thực hiện merge 3 chiều không làm mất chỉnh sửa của bạn.

</details>

---

## Lệnh phát triển

```sh
npm run dev                   # Chạy Workbench song ngữ (http://localhost:5173)
npm run typecheck             # Kiểm tra kiểu TypeScript nghiêm ngặt (app + library)
npm test                      # Chạy 150 test Vitest (DOM, Ajv, SSR, CLI, SSE & MCP Chromium)
npm run build:lib             # Build ESM preserveModules, CSS theo miền & .d.ts vào dist-lib/
npm run verify:arch           # Kiểm định kiến trúc (token, RTL, z-index, RSC 'use client', zero leaks)
npm run verify:size           # Kiểm định ngân sách kích thước gzip (15 mục tiêu)
npm run verify:smoke          # Kiểm định tarball + 16 subpath SSR + Tailwind v4 + CLI + starter kit
npm run verify:browser        # Kiểm định WCAG AA trên 70 bề mặt + Protocol Sandbox + RTL + Mobile 375px
npm run verify:iframe         # Kiểm định E2E trên <iframe sandbox="allow-scripts"> SEP-1865 + AG-UI
npm run verify:visual         # Kiểm định sai lệch pixel trên 18 bề mặt chuẩn (<= 0.5%)
npm run generate:agent-docs   # Tái sinh mosaic.registry.json, mosaic.protocol.schema.json, llms.txt & gallery
npm run generate:benchmarks   # Tái sinh docs/BENCHMARKS.md từ dist-lib & Chromium thật
npm run build:offline         # Đóng gói docs/workbench-offline.html chạy file://
npm run build:vscode-ext      # Build VS Code Live Preview extension chuẩn CSP
```

---

## Giấy phép

Apache-2.0 — xem chi tiết tại [LICENSE](LICENSE).
