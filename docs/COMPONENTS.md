# `mosaic-ui-react` Visual Component Catalog (Zero-Server / Offline Preview)

> **Xem trực quan ngay trong VS Code / IDE hoặc GitHub — không cần chạy server.**
>
> **VS Code / Cursor / Antigravity**: Mở file này và nhấn `Ctrl+Shift+V` (`Cmd+Shift+V` trên macOS) để xem toàn bộ ảnh chụp thật của từng component kèm hướng dẫn song ngữ **English / Tiếng Việt**.
> **Live Editor Preview**: Cài [mosaic-ui-preview-2.1.0.vsix](../tools/vscode-mosaic/mosaic-ui-preview-2.1.0.vsix) hoặc mở trực tiếp [docs/workbench-offline.html](workbench-offline.html).

## Quick Index / Mục lục nhanh

1. [`button`](#button) — `src/components/ui/Button.tsx`
2. [`segmented-tabs`](#segmented-tabs) — `src/components/ui/SegmentedControl.tsx, Tabs.tsx`
3. [`dropdown-menu`](#dropdown-menu) — `src/components/ui/DropdownMenu.tsx`
4. [`text-field`](#text-field) — `src/components/ui/TextField.tsx`
5. [`select`](#select) — `src/components/ui/Select.tsx`
6. [`selection-controls`](#selection-controls) — `src/components/ui/SelectionControls.tsx`
7. [`slider`](#slider) — `src/components/ui/Slider.tsx`
8. [`dialog`](#dialog) — `src/components/ui/Dialog.tsx`
9. [`command-palette`](#command-palette) — `src/components/ui/CommandPalette.tsx`
10. [`overlay`](#overlay) — `src/components/ui/Overlay.tsx`
11. [`feedback`](#feedback) — `src/components/ui/Feedback.tsx`
12. [`data-table`](#data-table) — `src/components/ui/DataTable.tsx`
13. [`pagination`](#pagination) — `src/components/ui/Pagination.tsx`
14. [`avatar-tag`](#avatar-tag) — `src/components/ui/Avatar.tsx`
15. [`disclosure`](#disclosure) — `src/components/ui/Disclosure.tsx`
16. [`date-picker`](#date-picker) — `src/components/ui/DatePicker.tsx`
17. [`combobox`](#combobox) — `src/components/ui/Combobox.tsx`
18. [`file-dropzone`](#file-dropzone) — `src/components/ui/FileDropzone.tsx`
19. [`pin-input`](#pin-input) — `src/components/ui/PinInput.tsx`
20. [`stepper`](#stepper) — `src/components/ui/Stepper.tsx`
21. [`tree-split`](#tree-split) — `src/components/ui/TreeView.tsx, ResizableSplit.tsx`
22. [`context-confirm`](#context-confirm) — `src/components/ui/ContextMenu.tsx, ConfirmDialog.tsx`
23. [`data-viz`](#data-viz) — `src/components/ui/DataVisualization.tsx`
24. [`extra-inputs`](#extra-inputs) — `src/components/ui/ExtraInputs.tsx, TimePicker.tsx`
25. [`layout-typography`](#layout-typography) — `src/components/ui/Layout.tsx, Typography.tsx`
26. [`productivity-ai`](#productivity-ai) — `src/components/ui/Productivity.tsx, AgentUI.tsx`
27. [`form`](#form) — `src/components/ui/Form.tsx`
28. [`protocol`](#protocol) — `src/components/ui/protocol/MosaicRenderer.tsx, McpAppHost.tsx, core.tsx`

### Full-Screen Composed Interfaces / Giao diện hoàn chỉnh

- [Operations Console / Bảng điều khiển Vận hành](#recipe-operations)
- [IDE Split Workspace / Không gian IDE chia cột](#recipe-workspace)
- [Release Pipeline Flow / Luồng phát hành (Wizard)](#recipe-release)
- [Settings & Access Control / Cài đặt & Phân quyền](#recipe-settings)

---

## Components / Thành phần giao diện

<a id="button"></a>
### `button`

- **Source**: [`src/components/ui/Button.tsx`](../src/components/ui/Button.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Button`

![button visual preview](previews/button.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Complete button family covering primary, secondary, outline, ghost, destructive, link, icon, toggle, and split triggers. | **Tóm tắt:** Đầy đủ các kiểu nút chuẩn trong UI: Primary, Secondary, Outline, Ghost, Destructive, Link, IconButton, ToggleButton và SplitButton. |
| **When to use:** Use primary for the single main action of a view, secondary/outline for supporting actions, ToggleButton for stateful toggles, and SplitButton when one primary action has secondary variants. | **Khi nào dùng:** Chỉ dùng 1 nút Primary cho hành động chính của vùng màn hình; dùng ToggleButton cho trạng thái bật/tắt và SplitButton khi có 1 lệnh mặc định kèm menu phụ. |
| **Avoid when:** Do not place multiple primary buttons in one section, and avoid button clusters for mode switching (use SegmentedControl instead). | **Tránh dùng khi:** Không đặt nhiều nút Primary cạnh nhau hoặc dùng hàng nút rời để chọn chế độ (hãy dùng SegmentedControl). |
| **Accessibility:** IconButton enforces aria-label at the TypeScript level. ToggleButton exposes aria-pressed, and loading sets aria-busy while locking clicks. | **Trợ năng:** IconButton bắt buộc khai báo aria-label ở mức TypeScript. ToggleButton gắn aria-pressed và trạng thái loading bật aria-busy. |

---

<a id="segmented-tabs"></a>
### `segmented-tabs`

- **Source**: [`src/components/ui/SegmentedControl.tsx, Tabs.tsx`](../src/components/ui/SegmentedControl.tsx)
- **Copy-own CLI**: `npx mosaic-ui add SegmentedControl Tabs`

![segmented-tabs visual preview](previews/segmented-tabs.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Connected option switchers and tab panels driven by GPU-composited sliding indicators. | **Tóm tắt:** Thanh chọn phân đoạn và Tab điều hướng dùng chỉ báo trượt mượt trên GPU. |
| **When to use:** Use SegmentedControl for switching between 2-5 short view modes or filters; use Tabs when each selection swaps a distinct content panel. | **Khi nào dùng:** Dùng SegmentedControl cho 2-5 chế độ lọc/xem nhanh; dùng Tabs khi mỗi mục hiển thị một vùng nội dung riêng. |
| **Avoid when:** Avoid using Tabs for sequential wizard steps (use Stepper) or more than 6 options (use Select). | **Tránh dùng khi:** Không dùng Tabs cho luồng từng bước có thứ tự (dùng Stepper) hoặc danh sách trên 6 mục (dùng Select). |
| **Accessibility:** Implements roving focus with ArrowLeft, ArrowRight, Home, and End keys plus aria-controls linking. | **Trợ năng:** Hỗ trợ di chuyển focus bằng ArrowLeft, ArrowRight, Home, End và liên kết panel qua aria-controls. |

---

<a id="dropdown-menu"></a>
### `dropdown-menu`

- **Source**: [`src/components/ui/DropdownMenu.tsx`](../src/components/ui/DropdownMenu.tsx)
- **Copy-own CLI**: `npx mosaic-ui add DropdownMenu`

![dropdown-menu visual preview](previews/dropdown-menu.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Portal-mounted action menu supporting icons, keyboard shortcut hints, separators, and destructive items. | **Tóm tắt:** Menu hành động render qua Portal, hỗ trợ icon, phím tắt gợi ý, đường phân cách và mục cảnh báo xóa. |
| **When to use:** Use when an action button or row needs 3+ contextual commands without cluttering the toolbar. | **Khi nào dùng:** Dùng khi cần gom từ 3 lệnh thao tác trở lên vào một nút mà không làm rối thanh công cụ. |
| **Avoid when:** Do not use DropdownMenu as a form select input; use Select when the user picks a persistent field value. | **Tránh dùng khi:** Không dùng thay cho ô chọn giá trị form (hãy dùng Select để lưu giá trị được chọn). |
| **Accessibility:** Focuses the first enabled item on open, supports ArrowUp/Down/Home/End, and returns focus to the trigger on Escape. | **Trợ năng:** Tự đưa focus vào mục đầu tiên khi mở, duyệt bằng ArrowUp/Down/Home/End và trả focus về nút mở khi nhấn Escape. |

---

<a id="text-field"></a>
### `text-field`

- **Source**: [`src/components/ui/TextField.tsx`](../src/components/ui/TextField.tsx)
- **Copy-own CLI**: `npx mosaic-ui add TextField`

![text-field visual preview](previews/text-field.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Text, auto-resizing Textarea, and bounded NumberField inputs with validation and password reveal. | **Tóm tắt:** Bộ ô nhập văn bản, Textarea tự giãn chiều cao và NumberField giới hạn min/max kèm nút tăng giảm. |
| **When to use:** Use TextField for single-line text/passwords/search, Textarea for multi-line prose, and NumberField for constrained numeric settings. | **Khi nào dùng:** Dùng TextField cho nhập một dòng/mật khẩu/tìm kiếm, Textarea cho ghi chú nhiều dòng, NumberField cho số có biên. |
| **Avoid when:** Use PinInput for fixed-length verification codes and Select/Combobox when choices are predefined. | **Tránh dùng khi:** Dùng PinInput cho mã OTP cố định ký tự và dùng Select/Combobox khi danh sách lựa chọn đã xác định trước. |
| **Accessibility:** Connects label, helper text, and error messages via aria-describedby and aria-invalid; Escape clears clearable fields. | **Trợ năng:** Liên kết label, gợi ý và lỗi qua aria-describedby và aria-invalid; nhấn Escape để xóa nhanh khi bật clearable. |

---

<a id="select"></a>
### `select`

- **Source**: [`src/components/ui/Select.tsx`](../src/components/ui/Select.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Select`

![select visual preview](previews/select.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Portal-mounted single-select listbox with grouped options, inline search, and typeahead. | **Tóm tắt:** Hộp chọn đơn render qua Portal, hỗ trợ gom nhóm option, lọc tìm kiếm và gõ nhảy nhanh (typeahead). |
| **When to use:** Use for picking one option from 5+ choices or grouped lists without consuming vertical form space. | **Khi nào dùng:** Dùng khi cần chọn 1 giá trị trong danh sách từ 5 mục trở lên hoặc danh sách có phân nhóm. |
| **Avoid when:** For 2-4 visible choices use RadioGroup or SegmentedControl; for multi-tag picking use Combobox. | **Tránh dùng khi:** Nếu chỉ có 2-4 lựa chọn ngắn hãy dùng RadioGroup hoặc SegmentedControl; chọn nhiều tag hãy dùng Combobox. |
| **Accessibility:** Supports typeahead character matching, Arrow/Home/End navigation, disabled options, and viewport collision clamping. | **Trợ năng:** Hỗ trợ gõ ký tự để nhảy nhanh tới option khớp, duyệt bằng phím mũi tên/Home/End và tự tránh tràn mép màn hình. |

---

<a id="selection-controls"></a>
### `selection-controls`

- **Source**: [`src/components/ui/SelectionControls.tsx`](../src/components/ui/SelectionControls.tsx)
- **Copy-own CLI**: `npx mosaic-ui add SelectionControls`

![selection-controls visual preview](previews/selection-controls.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Switch toggles, tri-state indeterminate Checkboxes, and descriptive RadioGroups. | **Tóm tắt:** Công tắc Switch, Checkbox 3 trạng thái (gồm indeterminate) và nhóm chọn RadioGroup. |
| **When to use:** Use Switch for immediate system preferences, Checkbox for multi-select or parent/child trees, and RadioGroup for mutually exclusive options. | **Khi nào dùng:** Dùng Switch cho cài đặt có hiệu lực ngay, Checkbox cho chọn nhiều/cây cha-con, RadioGroup cho lựa chọn loại trừ nhau. |
| **Avoid when:** Do not use Switch when the user must click a Submit button for changes to apply (use Checkbox instead). | **Tránh dùng khi:** Không dùng Switch nếu thay đổi chỉ có hiệu lực sau khi bấm nút Lưu form (lúc đó hãy dùng Checkbox). |
| **Accessibility:** Switch exposes role="switch", Checkbox supports aria-checked="mixed", and labels wrap full click targets. | **Trợ năng:** Switch dùng role="switch", Checkbox hỗ trợ aria-checked="mixed", toàn bộ vùng chữ đều bấm được. |

---

<a id="slider"></a>
### `slider`

- **Source**: [`src/components/ui/Slider.tsx`](../src/components/ui/Slider.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Slider`

![slider visual preview](previews/slider.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Accessible range slider with pointer capture, floating value pill, and keyboard step acceleration. | **Tóm tắt:** Thanh trượt Slider hỗ trợ kéo mượt bằng pointer capture, pill hiển thị giá trị nổi và phím tắt bàn phím. |
| **When to use:** Use for tuning relative percentages, quotas, or continuous numeric values where approximate scrubbing helps. | **Khi nào dùng:** Dùng khi điều chỉnh tỷ lệ phần trăm, hạn mức tài nguyên hoặc giá trị liên tục trực quan. |
| **Avoid when:** Use NumberField when users need to type exact numbers like ports, prices, or IDs. | **Tránh dùng khi:** Dùng NumberField khi người dùng cần nhập con số chính xác tuyệt đối như số tiền, cổng mạng. |
| **Accessibility:** Thumb implements role="slider" with aria-valuemin, aria-valuemax, aria-valuenow, Arrow/PageUp/Home/End support. | **Trợ năng:** Thumb đạt chuẩn role="slider" với aria-valuemin/max/now và hỗ trợ Arrow, PageUp/PageDown, Home/End. |

---

<a id="dialog"></a>
### `dialog`

- **Source**: [`src/components/ui/Dialog.tsx`](../src/components/ui/Dialog.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Dialog`

![dialog visual preview](previews/dialog.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Portal-mounted Modal and Drawer with focus trap, body scroll lock, and smooth enter/exit transitions. | **Tóm tắt:** Hộp thoại Modal và ngăn kéo Drawer chạy qua Portal, tích hợp bẫy focus, khóa cuộn và hiệu ứng đóng/mở mượt. |
| **When to use:** Use Modal for focused confirmations/short forms; use Drawer for inspecting details or editing settings alongside page context. | **Khi nào dùng:** Dùng Modal cho tác vụ cần tập trung cao; dùng Drawer khi cần xem chi tiết hoặc chỉnh cấu hình mà vẫn giữ ngữ cảnh trang. |
| **Avoid when:** Avoid opening nested dialogs; for quick yes/no confirmations prefer the Promise-based useConfirm() hook. | **Tránh dùng khi:** Tránh mở lồng nhiều Dialog; với xác nhận có/không nhanh hãy dùng hook await confirm(). |
| **Accessibility:** Traps Tab/Shift+Tab inside the panel, closes on Escape/backdrop click, and restores focus to the trigger element. | **Trợ năng:** Giữ Tab/Shift+Tab luẩn quẩn bên trong hộp thoại, đóng bằng Escape và tự trả focus về nút mở ban đầu. |

---

<a id="command-palette"></a>
### `command-palette`

- **Source**: [`src/components/ui/CommandPalette.tsx`](../src/components/ui/CommandPalette.tsx)
- **Copy-own CLI**: `npx mosaic-ui add CommandPalette`

![command-palette visual preview](previews/command-palette.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Global Ctrl/Cmd+K command launcher with grouped actions, live filtering, and keyboard execution. | **Tóm tắt:** Bảng lệnh nhanh Ctrl/Cmd+K gom nhóm hành động, lọc trực tiếp và thực thi bằng bàn phím. |
| **When to use:** Use in productivity apps, dashboards, and docs so power users can jump anywhere without touching the mouse. | **Khi nào dùng:** Dùng cho dashboard, IDE web hoặc tài liệu để người dùng nhảy nhanh tới bất kỳ chức năng nào. |
| **Avoid when:** Do not replace primary navigation entirely; keep CommandPalette as a fast accelerator. | **Tránh dùng khi:** Không dùng để thay thế hoàn toàn thanh menu điều hướng chính. |
| **Accessibility:** Uses role="dialog" + role="listbox" with immediate input focus and ArrowUp/Down/Enter selection. | **Trợ năng:** Kết hợp role="dialog" và role="listbox", tự focus ô tìm kiếm khi mở và chọn bằng Arrow/Enter. |

---

<a id="overlay"></a>
### `overlay`

- **Source**: [`src/components/ui/Overlay.tsx`](../src/components/ui/Overlay.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Overlay`

![overlay visual preview](previews/overlay.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Portal-positioned Tooltip and Popover with rAF-throttled tracking and automatic viewport edge flipping. | **Tóm tắt:** Tooltip và Popover định vị qua Portal, tự lật hướng khi sát mép màn hình và tối ưu qua requestAnimationFrame. |
| **When to use:** Use Tooltip for brief non-interactive hints (especially on IconButtons); use Popover for small interactive controls. | **Khi nào dùng:** Dùng Tooltip cho chú thích ngắn (đặc biệt trên IconButton); dùng Popover khi bên trong có nút bấm hoặc công tắc. |
| **Avoid when:** Never put clickable links or buttons inside a Tooltip; use Popover instead. | **Tránh dùng khi:** Không đặt liên kết hay nút bấm bên trong Tooltip (hãy chuyển sang Popover). |
| **Accessibility:** Tooltip binds via aria-describedby and appears on keyboard focus; Popover closes on Escape and outside click. | **Trợ năng:** Tooltip liên kết qua aria-describedby và hiện cả khi focus bàn phím; Popover đóng bằng Escape hoặc click ngoài. |

---

<a id="feedback"></a>
### `feedback`

- **Source**: [`src/components/ui/Feedback.tsx`](../src/components/ui/Feedback.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Feedback`

![feedback visual preview](previews/feedback.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Semantic inline Alerts and Toast notifications with hover-pausing countdown bar and Undo action slots. | **Tóm tắt:** Alert nội tuyến theo ngữ nghĩa và Toast có thanh đếm ngược tự dừng khi hover kèm nút hành động Undo. |
| **When to use:** Use Alert for persistent contextual warnings/errors inside a page; use Toast for transient confirmation after an action. | **Khi nào dùng:** Dùng Alert cho thông báo cố định trong trang; dùng Toast để phản hồi ngắn sau thao tác lưu/xóa. |
| **Avoid when:** Never rely solely on Toasts for critical validation errors that stay relevant while editing a form. | **Tránh dùng khi:** Không dùng Toast cho lỗi validate form cần người dùng đọc lại trong lúc sửa. |
| **Accessibility:** Error Alerts use role="alert"; Toast viewport uses aria-live="polite" and deduplicates identical bursts. | **Trợ năng:** Alert lỗi dùng role="alert"; vùng Toast dùng aria-live="polite" và chống trùng thông báo lặp liên tiếp. |

---

<a id="data-table"></a>
### `data-table`

- **Source**: [`src/components/ui/DataTable.tsx`](../src/components/ui/DataTable.tsx)
- **Copy-own CLI**: `npx mosaic-ui add DataTable`

![data-table visual preview](previews/data-table.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Production DataTable with deferred search, 3-state sort, column visibility, CSV export, Shift+Click selection, and pagination. | **Tóm tắt:** Bảng dữ liệu DataTable có tìm kiếm useDeferredValue, sort 3 trạng thái, ẩn/hiện cột, xuất CSV, chọn Shift+Click và phân trang. |
| **When to use:** Use for structured datasets requiring sorting, filtering, bulk operations, or numeric alignment. | **Khi nào dùng:** Dùng cho dữ liệu có cấu trúc cần sắp xếp, lọc, thao tác hàng loạt hoặc đối chiếu số liệu. |
| **Avoid when:** For simple key-value pairs or 2-line activity logs, prefer a clean list or Timeline. | **Tránh dùng khi:** Với danh sách đơn giản 1-2 dòng hoặc nhật ký sự kiện, hãy dùng List hoặc Timeline. |
| **Accessibility:** Numeric columns right-align with tabular-nums; header checkbox accurately exposes mixed indeterminate state. | **Trợ năng:** Cột số căn phải với tabular-nums; checkbox đầu bảng phản ánh đúng trạng thái chọn một phần (mixed). |

---

<a id="pagination"></a>
### `pagination`

- **Source**: [`src/components/ui/Pagination.tsx`](../src/components/ui/Pagination.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Pagination`

![pagination visual preview](previews/pagination.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Smart ellipsis Pagination and semantic Breadcrumbs with current-page ARIA markers. | **Tóm tắt:** Phân trang Pagination tự rút gọn dấu "..." và Breadcrumbs chỉ đường dẫn phân cấp. |
| **When to use:** Use Pagination for multi-page collections and Breadcrumbs for nested workspace or documentation hierarchies. | **Khi nào dùng:** Dùng Pagination cho tập dữ liệu nhiều trang và Breadcrumbs cho cấu trúc thư mục/tài liệu nhiều tầng. |
| **Avoid when:** Do not render Pagination when totalPages is 1. | **Tránh dùng khi:** Không cần hiển thị Pagination khi chỉ có 1 trang. |
| **Accessibility:** Marks active page and trailing breadcrumb with aria-current="page" inside labeled nav landmarks. | **Trợ năng:** Đánh dấu trang hiện tại bằng aria-current="page" bên trong thẻ <nav> có nhãn rõ ràng. |

---

<a id="avatar-tag"></a>
### `avatar-tag`

- **Source**: [`src/components/ui/Avatar.tsx`](../src/components/ui/Avatar.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Avatar`

![avatar-tag visual preview](previews/avatar-tag.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** User Avatars with automatic initials fallback, overlapping AvatarGroup stacks, and removable interactive Tags. | **Tóm tắt:** Avatar tự chuyển sang chữ cái viết tắt khi lỗi ảnh, AvatarGroup xếp chồng và Tag có thể gỡ bỏ. |
| **When to use:** Use Avatar for collaborator identity and Tag for removable filters or selected categories. | **Khi nào dùng:** Dùng Avatar để nhận diện thành viên và Tag cho bộ lọc đang áp dụng hoặc nhãn có thể xóa. |
| **Avoid when:** Do not attach decorative non-interactive Tag pills onto headings or cards. | **Tránh dùng khi:** Tránh gắn chip/tag trang trí không tương tác lên tiêu đề hay các card thông tin. |
| **Accessibility:** Avatars expose name via aria-label; Tag remove buttons include descriptive "Remove <label>" labels. | **Trợ năng:** Avatar mang tên qua aria-label; nút xóa của Tag có nhãn "Remove <label>" cho trình đọc màn hình. |

---

<a id="disclosure"></a>
### `disclosure`

- **Source**: [`src/components/ui/Disclosure.tsx`](../src/components/ui/Disclosure.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Disclosure`

![disclosure visual preview](previews/disclosure.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Grid-row animated Accordion, Progress bar, Spinner, and reduced-motion-safe Skeleton loaders. | **Tóm tắt:** Accordion đóng mở mượt bằng CSS grid-row, thanh Progress, Spinner và Skeleton tôn trọng reduced-motion. |
| **When to use:** Use Accordion for FAQs or collapsible doc groups, Progress for determinate tasks, and Skeleton while initial layout loads. | **Khi nào dùng:** Dùng Accordion cho mục hỏi đáp/nhóm tùy chọn phụ, Progress cho tiến trình đo được, Skeleton khi đang tải khung. |
| **Avoid when:** Do not hide critical form errors inside a collapsed Accordion item. | **Tránh dùng khi:** Không giấu thông báo lỗi form quan trọng bên trong mục Accordion đang đóng. |
| **Accessibility:** Accordion headers support ArrowUp, ArrowDown, Home, and End keys with aria-expanded and aria-controls. | **Trợ năng:** Tiêu đề Accordion hỗ trợ ArrowUp, ArrowDown, Home, End và liên kết panel qua aria-expanded/aria-controls. |

---

<a id="date-picker"></a>
### `date-picker`

- **Source**: [`src/components/ui/DatePicker.tsx`](../src/components/ui/DatePicker.tsx)
- **Copy-own CLI**: `npx mosaic-ui add DatePicker`

![date-picker visual preview](previews/date-picker.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Zero-dependency Calendar and DatePicker supporting single dates, range hover previews, and quick presets. | **Tóm tắt:** Lịch Calendar và DatePicker không phụ thuộc thư viện ngoài, hỗ trợ chọn 1 ngày, khoảng ngày có preview và nút chọn nhanh. |
| **When to use:** Use for scheduling, booking windows, or date-range report filters. | **Khi nào dùng:** Dùng cho đặt lịch, chọn khoảng thời gian xuất báo cáo hoặc cửa sổ phát hành. |
| **Avoid when:** For distant historical dates like birth year, consider allowing direct text/year select input. | **Tránh dùng khi:** Với ngày sinh quá khứ cách xa hiện tại, nên kết hợp thêm ô nhập năm trực tiếp. |
| **Accessibility:** Day buttons use tabular-nums, explicit aria-label dates, aria-pressed state, and Escape dismissal. | **Trợ năng:** Mỗi ngày dùng tabular-nums, aria-label đầy đủ ngày tháng, trạng thái aria-pressed và đóng bằng Escape. |

---

<a id="combobox"></a>
### `combobox`

- **Source**: [`src/components/ui/Combobox.tsx`](../src/components/ui/Combobox.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Combobox`

![combobox visual preview](previews/combobox.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Multi-select tag Combobox with inline creation, comma-separated paste splitting, and Clear all. | **Tóm tắt:** Combobox chọn nhiều tag, hỗ trợ tạo tag mới, dán chuỗi cách nhau bởi dấu phẩy và nút Clear all. |
| **When to use:** Use when users pick multiple tags/labels, search large sets, or create new tags on the fly. | **Khi nào dùng:** Dùng khi cần gắn nhiều nhãn, tìm nhanh trong danh sách dài hoặc tạo mục mới ngay khi nhập. |
| **Avoid when:** For single-value selection without tags, use Select. | **Tránh dùng khi:** Nếu chỉ chọn 1 giá trị duy nhất, hãy dùng Select để gọn hơn. |
| **Accessibility:** Implements role="combobox" + aria-multiselectable="true" with Backspace trailing-tag removal. | **Trợ năng:** Đạt chuẩn role="combobox" + aria-multiselectable="true" và xóa tag cuối bằng phím Backspace. |

---

<a id="file-dropzone"></a>
### `file-dropzone`

- **Source**: [`src/components/ui/FileDropzone.tsx`](../src/components/ui/FileDropzone.tsx)
- **Copy-own CLI**: `npx mosaic-ui add FileDropzone`

![file-dropzone visual preview](previews/file-dropzone.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Drag-and-drop file uploader with size validation, keyboard activation, and per-file progress bars. | **Tóm tắt:** Vùng kéo-thả FileDropzone kiểm tra giới hạn dung lượng, kích hoạt bằng bàn phím và hiện tiến trình từng file. |
| **When to use:** Use for importing bundles, images, or CSV/JSON uploads with clear size limits. | **Khi nào dùng:** Dùng cho upload tài liệu, ảnh, gói release hoặc file CSV cần xem danh sách trước khi gửi. |
| **Avoid when:** For single tiny avatar uploads inside a dense row, a simple file button may suffice. | **Tránh dùng khi:** Với nút tải ảnh đại diện siêu gọn trong hàng hẹp, chỉ cần một Button kích hoạt input file. |
| **Accessibility:** Dropzone is keyboard-focusable (Enter/Space opens file picker) and announces validation errors clearly. | **Trợ năng:** Hỗ trợ focus và nhấn Enter/Space để mở hộp chọn file, hiển thị lỗi vượt dung lượng rõ ràng. |

---

<a id="pin-input"></a>
### `pin-input`

- **Source**: [`src/components/ui/PinInput.tsx`](../src/components/ui/PinInput.tsx)
- **Copy-own CLI**: `npx mosaic-ui add PinInput`

![pin-input visual preview](previews/pin-input.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Multi-cell OTP/verification input supporting auto-advance, full-code paste, and Backspace step-back. | **Tóm tắt:** Ô nhập mã xác thực OTP nhiều ô tự nhảy nét, hỗ trợ paste cả chuỗi mã và lùi ô bằng Backspace. |
| **When to use:** Use for 2FA codes, email/SMS OTPs, and fixed-length confirmation PINs. | **Khi nào dùng:** Dùng cho mã 2FA, OTP SMS/email hoặc mã PIN xác nhận có độ dài cố định. |
| **Avoid when:** Never use PinInput for normal passwords or variable-length secrets. | **Tránh dùng khi:** Không dùng PinInput cho mật khẩu thông thường có độ dài thay đổi. |
| **Accessibility:** Supports autoComplete="one-time-code", ArrowLeft/Right cell navigation, and descriptive per-cell labels. | **Trợ năng:** Gắn autoComplete="one-time-code", điều hướng ArrowLeft/Right giữa các ô và nhãn riêng cho từng ô. |

---

<a id="stepper"></a>
### `stepper`

- **Source**: [`src/components/ui/Stepper.tsx`](../src/components/ui/Stepper.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Stepper`

![stepper visual preview](previews/stepper.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Linear multi-step progress indicator with completed checkmarks and clickable prior steps. | **Tóm tắt:** Thanh tiến trình nhiều bước Stepper hiển thị bước đã hoàn thành và cho phép quay lại các bước trước. |
| **When to use:** Use to orient users across 3-5 sequential stages such as onboarding, checkout, or release flows. | **Khi nào dùng:** Dùng cho quy trình 3-5 bước tuần tự như tạo tài khoản, thanh toán hoặc phát hành phiên bản. |
| **Avoid when:** Do not use Stepper for unrelated navigation tabs (use Tabs). | **Tránh dùng khi:** Không dùng Stepper cho các tab nội dung độc lập không có thứ tự (hãy dùng Tabs). |
| **Accessibility:** Active step sets aria-current="step" and upcoming disabled steps stay non-interactive until reached. | **Trợ năng:** Bước hiện tại gắn aria-current="step", các bước chưa mở khóa giữ trạng thái disabled an toàn. |

---

<a id="tree-split"></a>
### `tree-split`

- **Source**: [`src/components/ui/TreeView.tsx, ResizableSplit.tsx`](../src/components/ui/TreeView.tsx)
- **Copy-own CLI**: `npx mosaic-ui add TreeView ResizableSplit`

![tree-split visual preview](previews/tree-split.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Keyboard-navigable TreeView with search auto-expand paired with pointer/keyboard ResizableSplit panes. | **Tóm tắt:** Cây thư mục TreeView hỗ trợ lọc tự mở nhánh đi kèm khung chia kéo giãn ResizableSplit. |
| **When to use:** Use for file explorers, category hierarchies, documentation trees, and side-by-side workspace tools. | **Khi nào dùng:** Dùng cho trình duyệt file, cây danh mục nhiều tầng hoặc giao diện workspace chia 2 cột. |
| **Avoid when:** For flat navigation lists under 12 items, a simple sidebar nav group is cleaner. | **Tránh dùng khi:** Với danh sách phẳng ít hơn 12 mục, menu sidebar thông thường sẽ dễ quét hơn. |
| **Accessibility:** TreeView implements role="tree" + ArrowUp/Down/Left/Right; Split handle exposes role="separator" + Arrow resize. | **Trợ năng:** TreeView dùng role="tree" + phím mũi tên; thanh kéo dùng role="separator" chỉnh kích thước bằng ArrowLeft/Right. |

---

<a id="context-confirm"></a>
### `context-confirm`

- **Source**: [`src/components/ui/ContextMenu.tsx, ConfirmDialog.tsx`](../src/components/ui/ContextMenu.tsx)
- **Copy-own CLI**: `npx mosaic-ui add ContextMenu ConfirmDialog`

![context-confirm visual preview](previews/context-confirm.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Right-click cursor Portal ContextMenu and Promise-based await confirm(...) dialog hook. | **Tóm tắt:** Menu chuột phải ContextMenu theo tọa độ con trỏ và hook await confirm(...) dạng Promise. |
| **When to use:** Use ContextMenu for power-user canvas/row shortcuts; use useConfirm() before destructive or irreversible actions. | **Khi nào dùng:** Dùng ContextMenu cho thao tác nhanh trên vùng làm việc; dùng useConfirm() trước hành động xóa/nguy hiểm. |
| **Avoid when:** Never hide the only way to perform a critical action exclusively inside a right-click ContextMenu. | **Tránh dùng khi:** Không giấu chức năng duy nhất của hệ thống chỉ trong menu chuột phải. |
| **Accessibility:** ContextMenu clamps within viewport edges and supports Escape/Arrows; useConfirm() reuses focus-trapped Dialog. | **Trợ năng:** ContextMenu tự giữ trong khung màn hình và hỗ trợ Escape/Arrows; useConfirm() kế thừa bẫy focus của Dialog. |

---

<a id="data-viz"></a>
### `data-viz`

- **Source**: [`src/components/ui/DataVisualization.tsx`](../src/components/ui/DataVisualization.tsx)
- **Copy-own CLI**: `npx mosaic-ui add DataVisualization`

![data-viz visual preview](previews/data-viz.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** KPI StatCard with interactive hover SVG sparklines, vertical Timelines, and copyable CodeBlocks. | **Tóm tắt:** Thẻ chỉ số StatCard kèm biểu đồ sparkline tương tác khi rê chuột, Timeline sự kiện và CodeBlock có nút copy. |
| **When to use:** Use StatCard for executive metrics with trend context, Timeline for chronological events, and CodeBlock for snippets. | **Khi nào dùng:** Dùng StatCard để tóm tắt KPI kèm xu hướng, Timeline cho lịch sử hoạt động và CodeBlock cho đoạn mã. |
| **Avoid when:** For full multi-series analytics charts with axes and legends, use a dedicated charting package. | **Tránh dùng khi:** Nếu cần biểu đồ đa trục phức tạp có chú giải chi tiết, hãy dùng thư viện chart chuyên dụng. |
| **Accessibility:** StatCard aligns numbers with tabular-nums and CodeBlock exposes live Copied confirmation state. | **Trợ năng:** Số liệu căn đều bằng tabular-nums và nút Copy của CodeBlock phản hồi trạng thái rõ ràng. |

---

<a id="extra-inputs"></a>
### `extra-inputs`

- **Source**: [`src/components/ui/ExtraInputs.tsx, TimePicker.tsx`](../src/components/ui/ExtraInputs.tsx)
- **Copy-own CLI**: `npx mosaic-ui add ExtraInputs TimePicker`

![extra-inputs visual preview](previews/extra-inputs.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** TimePicker, ColorPicker, SearchInput, click-to-edit EditableText, and freeform TagInput. | **Tóm tắt:** Bộ chọn giờ TimePicker, chọn màu ColorPicker, SearchInput, EditableText sửa trực tiếp và TagInput. |
| **When to use:** Use EditableText for inline document titles, TimePicker for appointment slots, and ColorPicker for theme customization. | **Khi nào dùng:** Dùng EditableText cho tiêu đề sửa nhanh, TimePicker cho khung giờ và ColorPicker cho bảng màu. |
| **Avoid when:** Use Combobox instead of TagInput when tags must come from a curated list. | **Tránh dùng khi:** Nếu tag phải chọn từ danh sách có sẵn, hãy dùng Combobox thay vì TagInput. |
| **Accessibility:** EditableText saves on Enter, cancels on Escape, and preserves IME composition. | **Trợ năng:** EditableText lưu khi nhấn Enter, hủy khi nhấn Escape và bảo vệ bộ gõ IME. |

---

<a id="layout-typography"></a>
### `layout-typography`

- **Source**: [`src/components/ui/Layout.tsx, Typography.tsx`](../src/components/ui/Layout.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Layout Typography`

![layout-typography visual preview](previews/layout-typography.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Composable Stack, Grid, Divider, EmptyState, ScrollArea, Heading, Text, Kbd, and Blockquote. | **Tóm tắt:** Các khối bố cục Stack, Grid, Divider, EmptyState, ScrollArea cùng Heading, Text, Kbd và Blockquote. |
| **When to use:** Use Stack and Grid instead of one-off inline flex/grid styles; use EmptyState when lists or filters return zero records. | **Khi nào dùng:** Dùng Stack và Grid để đồng bộ khoảng cách; dùng EmptyState khi dữ liệu trống. |
| **Avoid when:** Do not nest multiple bordered EmptyStates inside small table cells. | **Tránh dùng khi:** Không đặt EmptyState viền nét đứt lồng bên trong từng ô nhỏ của bảng. |
| **Accessibility:** Divider exposes role="separator", Heading enforces h1-h3 semantics, and Kbd marks shortcut keys. | **Trợ năng:** Divider dùng role="separator", Heading giữ đúng cấu trúc thẻ h1-h3 và Kbd cho phím tắt. |

---

<a id="productivity-ai"></a>
### `productivity-ai`

- **Source**: [`src/components/ui/Productivity.tsx, AgentUI.tsx`](../src/components/ui/Productivity.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Productivity AgentUI`

![productivity-ai visual preview](previews/productivity-ai.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Agentic and workspace primitives: StreamingMessage (reasoning trace + citations), ToolCallCard (human-in-the-loop approval), split/unified DiffViewer with hunk accept/reject, FilterBuilder, and IME-safe PromptComposer. | **Tóm tắt:** Thành phần không gian làm việc và AI Agent: StreamingMessage (dòng suy nghĩ + trích dẫn), ToolCallCard (phê duyệt chạy tool), DiffViewer chế độ chia cột/gộp kèm chấp nhận hoặc từ chối hunk, FilterBuilder và PromptComposer. |
| **When to use:** Use StreamingMessage and ToolCallCard for coding/agentic interfaces, DiffViewer for patch review, FilterBuilder for structured queries, and PromptComposer for AI chat. | **Khi nào dùng:** Dùng StreamingMessage và ToolCallCard cho giao diện AI Agent, DiffViewer cho duyệt mã, FilterBuilder cho truy vấn nhiều điều kiện và PromptComposer cho nhập lệnh AI. |
| **Avoid when:** For simple single-keyword filtering, use SearchInput. | **Tránh dùng khi:** Nếu chỉ lọc một từ khóa đơn giản, dùng SearchInput là đủ. |
| **Accessibility:** StreamingMessage marks live updates with aria-live="polite", ToolCallCard buttons use explicit aria-labels, and PromptComposer ignores Enter during IME composition. | **Trợ năng:** StreamingMessage dùng aria-live="polite" khi đang stream, ToolCallCard gắn nhãn rõ ràng và PromptComposer không gửi nhầm khi đang gõ dấu tiếng Việt. |

---

<a id="form"></a>
### `form`

- **Source**: [`src/components/ui/Form.tsx`](../src/components/ui/Form.tsx)
- **Copy-own CLI**: `npx mosaic-ui add Form`

![form visual preview](previews/form.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Accessible Field wrapper (FieldContext), semantic Fieldset grouping, and role="alert" FormErrorSummary with one-click field focus. | **Tóm tắt:** Bộ vỏ Field tự nối FieldContext, Fieldset gom nhóm ngữ nghĩa và FormErrorSummary cảnh báo lỗi kèm nhảy focus tới trường bị lỗi. |
| **When to use:** Wrap native controls and Mosaic inputs inside Field to avoid duplicate labels; use Fieldset for related checkboxes/radios and FormErrorSummary on submit failures. | **Khi nào dùng:** Bọc các ô nhập trong Field để không lặp nhãn label; dùng Fieldset cho nhóm radio/checkbox và FormErrorSummary khi submit có lỗi. |
| **Avoid when:** Do not wrap Checkbox rows with redundant Field labels when Checkbox already renders its own accessible label. | **Tránh dùng khi:** Không bọc thêm nhãn Field trùng lặp bên ngoài Checkbox khi Checkbox đã có label riêng. |
| **Accessibility:** FieldContext wires controlId, aria-describedby, aria-invalid, and aria-required cleanly to single children; FormErrorSummary focuses the offending field on click. | **Trợ năng:** FieldContext truyền controlId, aria-describedby, aria-invalid và aria-required tự động; FormErrorSummary dùng role="alert". |

---

<a id="protocol"></a>
### `protocol`

- **Source**: [`src/components/ui/protocol/MosaicRenderer.tsx, McpAppHost.tsx, core.tsx`](../src/components/ui/protocol/MosaicRenderer.tsx)
- **Copy-own CLI**: `npx mosaic-ui add MosaicRenderer McpAppHost core`

![protocol visual preview](previews/protocol.png)

| English | Tiếng Việt |
| --- | --- |
| **Summary:** Sandboxed Generative UI JSON protocol (MosaicRenderer, MosaicCoreRenderer, createMosaicRenderer plugins, streaming repair, and McpAppHost postMessage bridge). | **Tóm tắt:** Giao thức Generative UI JSON an toàn (MosaicRenderer, MosaicCoreRenderer nhẹ, plugin form/data/agent, vá JSON mid-stream và cầu nối McpAppHost). |
| **When to use:** Use MosaicCoreRenderer (mosaic-ui-react/protocol/core) for ultra-light cards/alerts or MosaicRenderer (mosaic-ui-react/protocol) when agent responses emit forms, DataTable, Tabs, DiffViewer, or ToolCallCard trees. | **Khi nào dùng:** Dùng mosaic-ui-react/protocol/core cho thẻ/cảnh báo siêu nhẹ hoặc mosaic-ui-react/protocol cho biểu mẫu, bảng DataTable, Tabs và thẻ AI Agent từ JSON. |
| **Avoid when:** Do not use JSON protocol for fixed static app chrome where standard typed React TSX gives stronger compile-time ergonomics. | **Tránh dùng khi:** Không dùng giao thức JSON cho khung giao diện tĩnh nơi React TSX thông thường cho kiểm tra kiểu tốt hơn. |
| **Accessibility:** Rejects dangerous URLs, event-handler injection, and ReDoS regex patterns while rendering live FormErrorSummary and Skeleton fallbacks. | **Trợ năng:** Chặn URL độc hại, tiêm event handler và regex ReDoS; giữ nguyên điều hướng focus, Skeleton loading và FormErrorSummary chuẩn WCAG. |

---

## Full-Screen Composed Interfaces / Giao diện mẫu hoàn chỉnh

<a id="recipe-operations"></a>
### Operations Console — Bảng điều khiển Vận hành

- **EN:** StatCard KPI sparklines, searchable/sortable DataTable, Pagination, and confirmable actions.
- **VI:** Thẻ chỉ số StatCard kèm biểu đồ nhỏ, bảng DataTable có lọc/sắp xếp, Pagination và hộp thoại xác nhận.

![Operations Console](previews/recipe-operations.png)

<a id="recipe-workspace"></a>
### IDE Split Workspace — Không gian IDE chia cột

- **EN:** ResizableSplit layout pairing TreeView explorer, ContextMenu, and tabbed CodeBlock preview.
- **VI:** Bố cục ResizableSplit kết hợp cây thư mục TreeView, ContextMenu và khung xem mã CodeBlock.

![IDE Split Workspace](previews/recipe-workspace.png)

<a id="recipe-release"></a>
### Release Pipeline Flow — Luồng phát hành (Wizard)

- **EN:** Stepper progress, DatePicker, Combobox, FileDropzone, PinInput approval, and Timeline.
- **VI:** Tiến trình Stepper, chọn ngày DatePicker, Combobox, FileDropzone, xác thực PinInput và Timeline.

![Release Pipeline Flow](previews/recipe-release.png)

<a id="recipe-settings"></a>
### Settings & Access Control — Cài đặt & Phân quyền

- **EN:** SegmentedControl, Switch toggles, RadioGroup policy, Slider concurrency, and TextField validation.
- **VI:** SegmentedControl, công tắc Switch, RadioGroup, Slider điều chỉnh ngưỡng và TextField có kiểm tra lỗi.

![Settings & Access Control](previews/recipe-settings.png)

