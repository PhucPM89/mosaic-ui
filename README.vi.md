<div align="center">

[English](README.md) · **Tiếng Việt**

# Mosaic UI

---

**Bộ React UI được xây dựng cho cả lập trình viên lẫn AI Agent.**

**Cho phép LLM stream giao diện tương tác thật từ JSON — và giúp Coding Agent tự kiểm tra UI trên Chromium thật trước khi bàn giao.**

<p>
  <a href="https://www.npmjs.com/package/mosaic-ui-react"><img src="https://img.shields.io/npm/v/mosaic-ui-react?style=flat-square&label=npm&color=E11D48" alt="npm version" /></a>
  <a href="https://github.com/PhucPM89/mosaic-ui/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/PhucPM89/mosaic-ui/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" /></a>
  <a href="#gắn-mắt-cho-coding-agent-mcp-server"><img src="https://img.shields.io/badge/MCP-9_tools-6366F1?style=flat-square" alt="MCP 9 Tools" /></a>
  <a href="#benchmark--kiểm-định-thực-đo"><img src="https://img.shields.io/badge/React-18_%26_19-0EA5E9?style=flat-square" alt="React 18 and 19" /></a>
  <a href="#benchmark--kiểm-định-thực-đo"><img src="https://img.shields.io/badge/WCAG_AA-0_violations-059669?style=flat-square" alt="WCAG AA 0 violations" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-F59E0B?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <a href="https://phucpm89.github.io/mosaic-ui/"><strong>Chạy thử trực tuyến</strong></a> ·
  <a href="docs/COMPONENTS.md"><strong>135 Components</strong></a> ·
  <a href="docs/BENCHMARKS.md"><strong>Benchmarks</strong></a> ·
  <a href="https://github.com/PhucPM89/mosaic-ui/releases"><strong>Releases</strong></a>
</p>

<p>
  <a href="#mosaic-ui-giải-quyết-vấn-đề-gì">Vấn đề giải quyết</a> ·
  <a href="#thử-ngay-trong-30-giây">Thử trong 30 giây</a> ·
  <a href="#cách-hoạt-động">Cách hoạt động</a> ·
  <a href="#gắn-mắt-cho-coding-agent-mcp-server">MCP Verifier</a> ·
  <a href="#showcases">Showcases</a> ·
  <a href="#benchmark--kiểm-định-thực-đo">Benchmarks</a> ·
  <a href="#câu-hỏi-thường-gặp">FAQ</a>
</p>

<p>
  <code>npx mosaic-ui-react add button</code> &nbsp;·&nbsp; <code>npx -y -p mosaic-ui-react mosaic-ui-mcp</code>
</p>

<br />

<a href="https://phucpm89.github.io/mosaic-ui/">
  <img src="docs/assets/demo-protocol.gif" alt="Demo trực tiếp Mosaic UI Protocol & Agent Sandbox — sửa JSON đang stream, AG-UI STATE_DELTA reactive và biên dịch schema Gemini" width="100%" />
</a>

</div>

<br />

## Mosaic UI giải quyết vấn đề gì?

Khi xây ứng dụng web thời AI, hầu hết đội ngũ đều đụng đúng **3 bức tường**:

1. **AI Chatbot không thể chỉ trả lời bằng chữ mãi** — người dùng cần bảng dữ liệu, thẻ KPI, form điền thông tin và nút Duyệt/Từ chối tool. Nhưng nếu để LLM tự sinh HTML/JS chạy trực tiếp thì vừa dễ dính lỗi bảo mật (XSS), vừa vỡ màn hình khi JSON mới stream được một nửa.
2. **Coding Agent (Cursor, Claude Code, Antigravity) viết UI trong trạng thái "mù"** — AI hay bịa tên prop, chọn màu Dark Mode đọc không ra chữ, vỡ layout trên điện thoại, buộc bạn phải tự mở trình duyệt chụp ảnh bắt AI sửa 4–5 vòng.
3. **Thư viện UI buộc bạn chọn 1 trong 2 cực đoan** — cài gói NPM cứng nhắc khó độ sâu, *hoặc* copy-paste kiểu shadcn/ui rồi sửa xong là không cập nhật nổi bản vá từ thư viện gốc.

**Mosaic UI giải quyết trọn cả 3 bài toán trong một hệ thống React 18/19 zero-runtime:**

| Nỗi đau thực tế | Cách làm thông thường | Với Mosaic UI |
|---|---|---|
| **UI do AI tạo lúc chạy** | Chỉ trả text Markdown, hoặc sinh HTML/`eval()` rủi ro | Stream JSON thuần -> **35 React component tương tác thật**, tự nối JSON đang stream dở, **0 dùng `eval()`** |
| **Coding Agent viết UI bị "mù"** | AI đoán props, không nhìn thấy giao diện sau khi render | Tích hợp sẵn **MCP Server** tự mở **Chromium thật** kiểm tra WCAG AA, tương phản, RTL, mobile 375px trước khi trả bài |
| **NPM hay Copy-Own?** | Hoặc gói NPM khó tùy biến, hoặc copy code xong "đứt liên lạc" | Dùng **16 subpath NPM siêu gọn** *hoặc* copy về repo bằng `npx mosaic-ui-react add` kèm **merge 3 chiều `update --merge`** giống Git |
| **Xung đột Tailwind v4** | Đánh nhau CSS specificity, phải nhét `!important` | Bọc chuẩn CSS `@layer` — utility của Tailwind v4 luôn thắng sạch sẽ |
| **Component cho app AI** | Tự code lại khung chat stream, thẻ duyệt tool, ô nhập prompt | Có sẵn `StreamingMessage`, `ToolCallCard`, `PromptComposer` (không lỗi bộ gõ Telex/VNI), `DataTable` ảo hóa & `BarList` |

---

## Thử ngay trong 30 giây

### 1. Stream giao diện tương tác trực tiếp từ AI Agent (15 dòng code)

Chạy ngay server SSE 0 dependency đi kèm trong repo:

```sh
node examples/ai-agent-live-stream/server.mjs
```

Render luồng dữ liệu trực tiếp trong React (tự cập nhật KPI, biểu đồ, nút duyệt theo thời gian thực):

```tsx
import { useEffect, useMemo } from 'react';
import { createProtocolSession, connectProtocolStream } from 'mosaic-ui-react/protocol/engine';
import { useProtocolSession } from 'mosaic-ui-react/protocol/host';
import { MosaicRenderer } from 'mosaic-ui-react/protocol';

export function LiveAgentPanel() {
  const session = useMemo(() => createProtocolSession(), []);
  const { node, streaming } = useProtocolSession(session);

  useEffect(() => {
    const controller = new AbortController();
    fetch('http://127.0.0.1:8787/api/stream', { signal: controller.signal }).then((res) =>
      res.body ? connectProtocolStream(session, res.body, { signal: controller.signal }) : null,
    );
    return () => controller.abort();
  }, [session]);

  return <MosaicRenderer node={node} store={session.store} streaming={streaming} />;
}
```

> Hướng dẫn chi tiết: [examples/ai-agent-live-stream/README.md](examples/ai-agent-live-stream/README.md) · Dự án mẫu đầy đủ: [examples/vite-ai-workspace/README.md](examples/vite-ai-workspace/README.md)

### 2. Gắn "mắt" Chromium thật cho Coding Agent (MCP)

Thêm đúng một khối vào `.vscode/mcp.json`, Cursor, Claude Code hoặc Antigravity:

```json
{
  "mcpServers": {
    "mosaic-ui": {
      "command": "npx",
      "args": ["-y", "-p", "mosaic-ui-react", "mosaic-ui-mcp"]
    }
  }
}
```

Từ đây Agent có thể tra chính xác props thật (`get_component_spec`), lấy schema gọn cho OpenAI/Gemini (`get_llm_schema`), kiểm toán TSX tĩnh (`audit_ui_code`) và tự chạy thử giao diện trên **Chromium thật** (`verify_ui_live`).

### 3. Dùng như một bộ React UI bình thường (Copy-Own CLI hoặc NPM)

```sh
# Cách A: Copy mã nguồn thẳng vào repo (nâng cấp an toàn bằng merge 3 chiều)
npx mosaic-ui-react init
npx mosaic-ui-react add button field select dialog agent-ui
npx mosaic-ui-react update --merge
```

```tsx
// Cách B: Import trực tiếp qua NPM subpath (0 CSS-in-JS runtime)
import 'mosaic-ui-react/styles.css'; // hoặc import lẻ mosaic-ui-react/actions.css, mosaic-ui-react/agent.css
import { Button } from 'mosaic-ui-react/actions';
import { Field, Select, TextField } from 'mosaic-ui-react/inputs';
import { Dialog, TooltipProvider, ConfirmProvider } from 'mosaic-ui-react/overlays';
import { DataTable, StatCard } from 'mosaic-ui-react/data';
import { StreamingMessage, ToolCallCard, PromptComposer } from 'mosaic-ui-react/agent';
```

---

## Cách hoạt động

```text
  Mọi LLM hoặc AI Agent (OpenAI · Gemini · Anthropic · MCP Tool)
        │  1. Nhận JSON Schema gọn nhẹ từ compileLlmProtocolSchema() (16.37 KB cho toàn bộ 35 node)
        ▼
  Mọi kênh Stream (HTTP SSE · NDJSON · postMessage · <iframe sandbox="allow-scripts">)
        │  2. Truyền sự kiện JSON thuần, MCP Apps SEP-1865, AG-UI hoặc A2UI
        ▼
  mosaic-ui-react/protocol/engine   [15.65 KB gzip · 0 KB React · Node / Edge / Trình duyệt]
        │  3. Tự sửa JSON đang stream dở, kiểm định AST, cập nhật state nguyên tử RFC-6902
        ▼
  mosaic-ui-react/protocol   [35 React component đã kiểm định · 0 dùng eval()]
        │  4. Render form, bảng, biểu đồ & hành động theo điều kiện ($bind / visibleWhen)
        ▼
  MCP Verifier (`verify_ui_live`)   [Headless Chromium · axe-core · Tương phản · RTL · Mobile 375px]
```

---

## Showcases

| Showcase | Xem trước | Thành phần nổi bật |
|---|---|---|
| **AI Agent & Chat UI** | <img src="docs/previews/productivity-ai.png" alt="AI Agent UI components" width="320" /> | `StreamingMessage` (Markdown memo hóa theo khối), `ToolCallCard` (Duyệt/Từ chối HITL), `PromptComposer` an toàn bộ gõ Việt, `Timeline` |
| **Operations Console** | <img src="docs/previews/recipe-operations.png" alt="Operations Console Recipe" width="320" /> | `DataTable` ảo hóa (kéo độ rộng cột & cột dính RTL), `StatCard`, `BarList`, bộ lọc và drawer |
| **Enterprise Workspace** | <img src="docs/previews/recipe-workspace.png" alt="Enterprise Workspace Recipe" width="320" /> | Compound API `Dialog.*` / `Tabs.*`, `CommandPalette`, `TreeView` RTL hỗ trợ roving `tabIndex`, `ResizableSplit` |

### Công cụ xem trước không cần dev server

- **VS Code / Cursor / Antigravity Live Preview (`.vsix`)**: Xem trực tiếp component hoặc tệp `*.preview.tsx` ngay trong IDE với nút đổi `Light | Dark`, `LTR | RTL`, `VI | EN` và JSON knobs (`Ctrl+Shift+M`) — tải `mosaic-ui-preview-9.0.0.vsix` tại [Releases](https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0).
- **Workbench Offline 1 tệp duy nhất**: Mở thẳng `workbench-offline.html` bằng `file://` không cần server (`npm run build:offline` hoặc tải từ [Releases](https://github.com/PhucPM89/mosaic-ui/releases/tag/v9.0.0)).

---

## Kiến trúc chuyên sâu

### Giao thức Generative UI 3 tầng

Chỉ tải đúng tầng runtime dự án cần:

| Entrypoint | Gzip thực đo | Cần React? | Dành cho |
|---|---:|:---:|---|
| `mosaic-ui-react/protocol/engine` | **`15.65 KB`** | Không (`0 KB`) | Backend Node, Edge Worker, CLI — sửa JSON đang stream, kiểm định AST, RFC-6902 state delta, `createProtocolSession`, `connectProtocolStream`, `compileLlmProtocolSchema`, adapter A2UI/AG-UI/SEP-1865 |
| `mosaic-ui-react/protocol/core` | **`25.45 KB`** | Có | Renderer React gọn nhẹ (`MosaicCoreRenderer`) gắn vào `createProtocolStore` qua `useSyncExternalStore` |
| `mosaic-ui-react/protocol/host` | **`25.29 KB`** | Có | Host chạy trong iframe sandbox (`McpCoreAppHost`, `useProtocolSession`) — chuẩn đầy đủ MCP Apps SEP-1865 (`ui/initialize`, `tool-input`, `resource-teardown`, cầu nối CSS variables, `tools/call` hai chiều, `ResizeObserver`) |
| `mosaic-ui-react/protocol` | **`58.06 KB`** | Có | Bộ renderer đầy đủ **35 node** (`DataTable`, `BarList`, `ToolCallCard`, `StreamingMessage`, `ProtocolForm`...) + `McpAppHost` |

### Trình biên dịch Schema gọn cho LLM (`compileLlmProtocolSchema`)

Không còn bị vướng giới hạn độ sâu hay phình token của OpenAI / Gemini:

```ts
import { compileLlmProtocolSchema } from 'mosaic-ui-react/protocol/engine';

// OpenAI Structured Outputs Strict Mode (vỏ object { root }, enum chặt, payloadEntries)
const openaiSchema = compileLlmProtocolSchema({ mode: 'openai-strict', maxDepth: 4 });

// Google Gemini (schema phẳng giới hạn độ sâu — 16.37 KB cho cả 35 node, 10.96 KB cho 16 node)
const geminiSchema = compileLlmProtocolSchema({ mode: 'gemini' });
```

### Gắn "mắt" cho Coding Agent (MCP Server)

`npx -y -p mosaic-ui-react mosaic-ui-mcp` cung cấp **9 công cụ** và **6 tài nguyên** ([.vscode/mcp.json](.vscode/mcp.json)):

- **Tra cứu**: `list_components`, `get_component_spec`, `search_tokens`
- **Kiểm toán & Schema**: `audit_ui_code` (AST TypeScript), `validate_theme_contrast`, `validate_ui_protocol`, `get_llm_schema`, `compose_screen`
- **Cổng trình duyệt thật**: `verify_ui_live` (bundle TSX và chạy `axe-core` + tương phản + RTL + mobile trên Headless Chromium thật)
- **Resources**: `mosaic://registry/index`, `mosaic://registry`, `mosaic://protocol-schema`, `mosaic://tokens`, `mosaic://agents`, `mosaic://llms`

Các tệp ngữ cảnh máy-đọc đi kèm: [AGENTS.md](AGENTS.md) · [.agents/skills/mosaic-ui/SKILL.md](.agents/skills/mosaic-ui/SKILL.md) · [llms.txt](llms.txt) · [mosaic.registry.json](mosaic.registry.json) · [mosaic.protocol.schema.json](mosaic.protocol.schema.json) · [mosaic.tokens.json](mosaic.tokens.json).

---

## Benchmark & Kiểm định thực đo

Mọi bản phát hành đều vượt qua toàn bộ cổng kiểm định tự động ([docs/BENCHMARKS.md](docs/BENCHMARKS.md)):

| Cổng kiểm định | Kết quả thực đo `v9.0.0` |
|---|---|
| **Bộ test Vitest** (`npm test`) | **23/23 file · 150/150 tests PASS** (DOM, Ajv Draft-2020-12, HTTP SSE thật, CLI, MCP Chromium) |
| **WCAG AA trên trình duyệt thật** (`verify:browser`) | **56 bề mặt tĩnh + 14 Open-Overlay Portals + Protocol Sandbox (Sáng/Tối) — `0` lỗi** |
| **Iframe Sandbox E2E** (`verify:iframe`) | `<iframe sandbox="allow-scripts">` opaque origin · SEP-1865 + `ResizeObserver` + AG-UI delta **PASS** |
| **Chống hồi quy pixel** (`verify:visual`) | **18/18 bề mặt chuẩn (`win32`) · `0%` sai lệch pixel** |
| **Cổng kiến trúc** (`verify:arch`) | `0` màu cứng · `0` `transition: all` · `0` CSS RTL vật lý · `0` z-index cứng · RSC `"use client"` OK |
| **Consumer Smoke** (`verify:smoke`) | **10/10 PASS** — tarball (`354.4 KB`, `0` file test lọt gói), 16 ESM subpaths SSR, Tailwind v4 `@tailwindcss/vite`, starter kit |
| **Tương thích React 18 & 19** | Kiểm chứng thực tế SSR `renderToString` + Chromium E2E trên **React `18.3.1` & `19.1.0`** |
| **Kích thước Gzip Tree-Shaken** (`verify:size`) | `Form` **3.54 KB** · `Button` **5.33 KB** · `primitives` **7.58 KB** · `agent` **9.95 KB** · `data-table` **13.81 KB** · `styles.css` **9.53 KB** |

---

## Câu hỏi thường gặp

<details>
<summary><strong>Mosaic UI khác gì với shadcn/ui?</strong></summary>

Khác ở 2 điểm lớn:
1. **Nâng cấp không mất code đã sửa:** Các component copy về được theo dõi bằng `mosaic.lock.json`, nên `npx mosaic-ui-react update --merge` thực hiện merge 3 chiều như Git (hoặc bạn có thể cài thẳng qua 16 NPM subpath).
2. **Thiết kế sẵn cho AI Agent từ đầu đến cuối:** Có giao thức Generative UI bằng JSON (35 node, trình biên dịch schema cho OpenAI/Gemini, SSE/AG-UI/SEP-1865/A2UI, không `eval()`) và MCP Server kiểm chứng UI trên Chromium thật (`verify_ui_live`).

</details>

<details>
<summary><strong>Có bị xung đột với Tailwind CSS v4 không?</strong></summary>

Không. Toàn bộ CSS thư viện nằm trong `@layer mosaic.base, mosaic.tokens, mosaic.components`, nên `@layer utilities` của Tailwind v4 luôn ghi đè sạch sẽ không cần `!important`. Bạn cũng có thể xuất thẳng W3C tokens ra `@theme` bằng `npx mosaic-ui-react tokens build`.

</details>

<details>
<summary><strong>Có chạy được Generative UI Protocol trên backend Node/Edge mà không cài React không?</strong></summary>

Có. Import `mosaic-ui-react/protocol/engine` (`15.65 KB` gzip, `0 KB` React) để biên dịch schema, sửa JSON đang stream, kiểm định AST, áp dụng RFC-6902 state delta và chạy session stream.

</details>

<details>
<summary><strong>Có hỗ trợ cả React 18 và React 19 (Next.js App Router / RSC) không?</strong></summary>

Có. Toàn bộ component tương tác hỗ trợ `forwardRef` chuẩn React 18/19, có sẵn `'use client';` đầu tệp, vượt qua đánh giá SSR thuần Node trên toàn bộ 16 ESM subpath và đã kiểm thử thực tế trên cả **React `18.3.1`** và **React `19.1.0`**.

</details>

---

## Lệnh phát triển

```sh
npm run dev                   # Chạy Workbench song ngữ (http://localhost:5173)
npm run typecheck             # Kiểm tra kiểu TypeScript nghiêm ngặt (app + library)
npm test                      # Chạy toàn bộ 150 test Vitest, Ajv, SSE, CLI & MCP Chromium
npm run build:lib             # Build ESM preserveModules, CSS theo miền & .d.ts
npm run verify:arch           # Kiểm định token, RTL, z-index, RSC 'use client' & zero leaks
npm run verify:size           # Kiểm định ngân sách gzip (15 mục tiêu)
npm run verify:smoke          # Kiểm định tarball + 16 subpath SSR + Tailwind v4 + CLI + starter kit
npm run verify:browser        # Kiểm định WCAG AA trên 70 bề mặt + Protocol Sandbox + RTL + Mobile 375px
npm run verify:iframe         # Kiểm định E2E trên <iframe sandbox="allow-scripts"> SEP-1865 + AG-UI
npm run verify:visual         # Kiểm định sai lệch pixel trên 18 bề mặt chuẩn (<= 0.5%)
npm run generate:agent-docs   # Tái sinh mosaic.registry.json, protocol schema, llms.txt & gallery
npm run build:offline         # Đóng gói docs/workbench-offline.html chạy file://
npm run build:vscode-ext      # Build VS Code Live Preview extension chuẩn CSP
```

---

## Giấy phép

Apache-2.0 — xem chi tiết tại [LICENSE](LICENSE).
