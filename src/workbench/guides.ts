import type { ComponentGuideEntry } from './types';

export const COMPONENT_GUIDES: Record<string, ComponentGuideEntry> = {
  button: {
    sourcePath: 'src/components/ui/Button.tsx',
    en: {
      summary: 'Complete button family covering primary, secondary, outline, ghost, destructive, link, icon, toggle, and split triggers.',
      whenToUse: 'Use primary for the single main action of a view, secondary/outline for supporting actions, ToggleButton for stateful toggles, and SplitButton when one primary action has secondary variants.',
      whenNotToUse: 'Do not place multiple primary buttons in one section, and avoid button clusters for mode switching (use SegmentedControl instead).',
      a11y: 'IconButton enforces aria-label at the TypeScript level. ToggleButton exposes aria-pressed, and loading sets aria-busy while locking clicks.',
    },
    vi: {
      summary: 'Đầy đủ các kiểu nút chuẩn trong UI: Primary, Secondary, Outline, Ghost, Destructive, Link, IconButton, ToggleButton và SplitButton.',
      whenToUse: 'Chỉ dùng 1 nút Primary cho hành động chính của vùng màn hình; dùng ToggleButton cho trạng thái bật/tắt và SplitButton khi có 1 lệnh mặc định kèm menu phụ.',
      whenNotToUse: 'Không đặt nhiều nút Primary cạnh nhau hoặc dùng hàng nút rời để chọn chế độ (hãy dùng SegmentedControl).',
      a11y: 'IconButton bắt buộc khai báo aria-label ở mức TypeScript. ToggleButton gắn aria-pressed và trạng thái loading bật aria-busy.',
    },
  },
  'segmented-tabs': {
    sourcePath: 'src/components/ui/SegmentedControl.tsx, Tabs.tsx',
    en: {
      summary: 'Connected option switchers and tab panels driven by GPU-composited sliding indicators.',
      whenToUse: 'Use SegmentedControl for switching between 2-5 short view modes or filters; use Tabs when each selection swaps a distinct content panel.',
      whenNotToUse: 'Avoid using Tabs for sequential wizard steps (use Stepper) or more than 6 options (use Select).',
      a11y: 'Implements roving focus with ArrowLeft, ArrowRight, Home, and End keys plus aria-controls linking.',
    },
    vi: {
      summary: 'Thanh chọn phân đoạn và Tab điều hướng dùng chỉ báo trượt mượt trên GPU.',
      whenToUse: 'Dùng SegmentedControl cho 2-5 chế độ lọc/xem nhanh; dùng Tabs khi mỗi mục hiển thị một vùng nội dung riêng.',
      whenNotToUse: 'Không dùng Tabs cho luồng từng bước có thứ tự (dùng Stepper) hoặc danh sách trên 6 mục (dùng Select).',
      a11y: 'Hỗ trợ di chuyển focus bằng ArrowLeft, ArrowRight, Home, End và liên kết panel qua aria-controls.',
    },
  },
  'dropdown-menu': {
    sourcePath: 'src/components/ui/DropdownMenu.tsx',
    en: {
      summary: 'Portal-mounted action menu supporting icons, keyboard shortcut hints, separators, and destructive items.',
      whenToUse: 'Use when an action button or row needs 3+ contextual commands without cluttering the toolbar.',
      whenNotToUse: 'Do not use DropdownMenu as a form select input; use Select when the user picks a persistent field value.',
      a11y: 'Focuses the first enabled item on open, supports ArrowUp/Down/Home/End, and returns focus to the trigger on Escape.',
    },
    vi: {
      summary: 'Menu hành động render qua Portal, hỗ trợ icon, phím tắt gợi ý, đường phân cách và mục cảnh báo xóa.',
      whenToUse: 'Dùng khi cần gom từ 3 lệnh thao tác trở lên vào một nút mà không làm rối thanh công cụ.',
      whenNotToUse: 'Không dùng thay cho ô chọn giá trị form (hãy dùng Select để lưu giá trị được chọn).',
      a11y: 'Tự đưa focus vào mục đầu tiên khi mở, duyệt bằng ArrowUp/Down/Home/End và trả focus về nút mở khi nhấn Escape.',
    },
  },
  'text-field': {
    sourcePath: 'src/components/ui/TextField.tsx',
    en: {
      summary: 'Text, auto-resizing Textarea, and bounded NumberField inputs with validation and password reveal.',
      whenToUse: 'Use TextField for single-line text/passwords/search, Textarea for multi-line prose, and NumberField for constrained numeric settings.',
      whenNotToUse: 'Use PinInput for fixed-length verification codes and Select/Combobox when choices are predefined.',
      a11y: 'Connects label, helper text, and error messages via aria-describedby and aria-invalid; Escape clears clearable fields.',
    },
    vi: {
      summary: 'Bộ ô nhập văn bản, Textarea tự giãn chiều cao và NumberField giới hạn min/max kèm nút tăng giảm.',
      whenToUse: 'Dùng TextField cho nhập một dòng/mật khẩu/tìm kiếm, Textarea cho ghi chú nhiều dòng, NumberField cho số có biên.',
      whenNotToUse: 'Dùng PinInput cho mã OTP cố định ký tự và dùng Select/Combobox khi danh sách lựa chọn đã xác định trước.',
      a11y: 'Liên kết label, gợi ý và lỗi qua aria-describedby và aria-invalid; nhấn Escape để xóa nhanh khi bật clearable.',
    },
  },
  select: {
    sourcePath: 'src/components/ui/Select.tsx',
    en: {
      summary: 'Portal-mounted single-select listbox with grouped options, inline search, and typeahead.',
      whenToUse: 'Use for picking one option from 5+ choices or grouped lists without consuming vertical form space.',
      whenNotToUse: 'For 2-4 visible choices use RadioGroup or SegmentedControl; for multi-tag picking use Combobox.',
      a11y: 'Supports typeahead character matching, Arrow/Home/End navigation, disabled options, and viewport collision clamping.',
    },
    vi: {
      summary: 'Hộp chọn đơn render qua Portal, hỗ trợ gom nhóm option, lọc tìm kiếm và gõ nhảy nhanh (typeahead).',
      whenToUse: 'Dùng khi cần chọn 1 giá trị trong danh sách từ 5 mục trở lên hoặc danh sách có phân nhóm.',
      whenNotToUse: 'Nếu chỉ có 2-4 lựa chọn ngắn hãy dùng RadioGroup hoặc SegmentedControl; chọn nhiều tag hãy dùng Combobox.',
      a11y: 'Hỗ trợ gõ ký tự để nhảy nhanh tới option khớp, duyệt bằng phím mũi tên/Home/End và tự tránh tràn mép màn hình.',
    },
  },
  'selection-controls': {
    sourcePath: 'src/components/ui/SelectionControls.tsx',
    en: {
      summary: 'Switch toggles, tri-state indeterminate Checkboxes, and descriptive RadioGroups.',
      whenToUse: 'Use Switch for immediate system preferences, Checkbox for multi-select or parent/child trees, and RadioGroup for mutually exclusive options.',
      whenNotToUse: 'Do not use Switch when the user must click a Submit button for changes to apply (use Checkbox instead).',
      a11y: 'Switch exposes role="switch", Checkbox supports aria-checked="mixed", and labels wrap full click targets.',
    },
    vi: {
      summary: 'Công tắc Switch, Checkbox 3 trạng thái (gồm indeterminate) và nhóm chọn RadioGroup.',
      whenToUse: 'Dùng Switch cho cài đặt có hiệu lực ngay, Checkbox cho chọn nhiều/cây cha-con, RadioGroup cho lựa chọn loại trừ nhau.',
      whenNotToUse: 'Không dùng Switch nếu thay đổi chỉ có hiệu lực sau khi bấm nút Lưu form (lúc đó hãy dùng Checkbox).',
      a11y: 'Switch dùng role="switch", Checkbox hỗ trợ aria-checked="mixed", toàn bộ vùng chữ đều bấm được.',
    },
  },
  slider: {
    sourcePath: 'src/components/ui/Slider.tsx',
    en: {
      summary: 'Accessible range slider with pointer capture, floating value pill, and keyboard step acceleration.',
      whenToUse: 'Use for tuning relative percentages, quotas, or continuous numeric values where approximate scrubbing helps.',
      whenNotToUse: 'Use NumberField when users need to type exact numbers like ports, prices, or IDs.',
      a11y: 'Thumb implements role="slider" with aria-valuemin, aria-valuemax, aria-valuenow, Arrow/PageUp/Home/End support.',
    },
    vi: {
      summary: 'Thanh trượt Slider hỗ trợ kéo mượt bằng pointer capture, pill hiển thị giá trị nổi và phím tắt bàn phím.',
      whenToUse: 'Dùng khi điều chỉnh tỷ lệ phần trăm, hạn mức tài nguyên hoặc giá trị liên tục trực quan.',
      whenNotToUse: 'Dùng NumberField khi người dùng cần nhập con số chính xác tuyệt đối như số tiền, cổng mạng.',
      a11y: 'Thumb đạt chuẩn role="slider" với aria-valuemin/max/now và hỗ trợ Arrow, PageUp/PageDown, Home/End.',
    },
  },
  dialog: {
    sourcePath: 'src/components/ui/Dialog.tsx',
    en: {
      summary: 'Portal-mounted Modal and Drawer with focus trap, body scroll lock, and smooth enter/exit transitions.',
      whenToUse: 'Use Modal for focused confirmations/short forms; use Drawer for inspecting details or editing settings alongside page context.',
      whenNotToUse: 'Avoid opening nested dialogs; for quick yes/no confirmations prefer the Promise-based useConfirm() hook.',
      a11y: 'Traps Tab/Shift+Tab inside the panel, closes on Escape/backdrop click, and restores focus to the trigger element.',
    },
    vi: {
      summary: 'Hộp thoại Modal và ngăn kéo Drawer chạy qua Portal, tích hợp bẫy focus, khóa cuộn và hiệu ứng đóng/mở mượt.',
      whenToUse: 'Dùng Modal cho tác vụ cần tập trung cao; dùng Drawer khi cần xem chi tiết hoặc chỉnh cấu hình mà vẫn giữ ngữ cảnh trang.',
      whenNotToUse: 'Tránh mở lồng nhiều Dialog; với xác nhận có/không nhanh hãy dùng hook await confirm().',
      a11y: 'Giữ Tab/Shift+Tab luẩn quẩn bên trong hộp thoại, đóng bằng Escape và tự trả focus về nút mở ban đầu.',
    },
  },
  'command-palette': {
    sourcePath: 'src/components/ui/CommandPalette.tsx',
    en: {
      summary: 'Global Ctrl/Cmd+K command launcher with grouped actions, live filtering, and keyboard execution.',
      whenToUse: 'Use in productivity apps, dashboards, and docs so power users can jump anywhere without touching the mouse.',
      whenNotToUse: 'Do not replace primary navigation entirely; keep CommandPalette as a fast accelerator.',
      a11y: 'Uses role="dialog" + role="listbox" with immediate input focus and ArrowUp/Down/Enter selection.',
    },
    vi: {
      summary: 'Bảng lệnh nhanh Ctrl/Cmd+K gom nhóm hành động, lọc trực tiếp và thực thi bằng bàn phím.',
      whenToUse: 'Dùng cho dashboard, IDE web hoặc tài liệu để người dùng nhảy nhanh tới bất kỳ chức năng nào.',
      whenNotToUse: 'Không dùng để thay thế hoàn toàn thanh menu điều hướng chính.',
      a11y: 'Kết hợp role="dialog" và role="listbox", tự focus ô tìm kiếm khi mở và chọn bằng Arrow/Enter.',
    },
  },
  overlay: {
    sourcePath: 'src/components/ui/Overlay.tsx',
    en: {
      summary: 'Portal-positioned Tooltip and Popover with rAF-throttled tracking and automatic viewport edge flipping.',
      whenToUse: 'Use Tooltip for brief non-interactive hints (especially on IconButtons); use Popover for small interactive controls.',
      whenNotToUse: 'Never put clickable links or buttons inside a Tooltip; use Popover instead.',
      a11y: 'Tooltip binds via aria-describedby and appears on keyboard focus; Popover closes on Escape and outside click.',
    },
    vi: {
      summary: 'Tooltip và Popover định vị qua Portal, tự lật hướng khi sát mép màn hình và tối ưu qua requestAnimationFrame.',
      whenToUse: 'Dùng Tooltip cho chú thích ngắn (đặc biệt trên IconButton); dùng Popover khi bên trong có nút bấm hoặc công tắc.',
      whenNotToUse: 'Không đặt liên kết hay nút bấm bên trong Tooltip (hãy chuyển sang Popover).',
      a11y: 'Tooltip liên kết qua aria-describedby và hiện cả khi focus bàn phím; Popover đóng bằng Escape hoặc click ngoài.',
    },
  },
  feedback: {
    sourcePath: 'src/components/ui/Feedback.tsx',
    en: {
      summary: 'Semantic inline Alerts and Toast notifications with hover-pausing countdown bar and Undo action slots.',
      whenToUse: 'Use Alert for persistent contextual warnings/errors inside a page; use Toast for transient confirmation after an action.',
      whenNotToUse: 'Never rely solely on Toasts for critical validation errors that stay relevant while editing a form.',
      a11y: 'Error Alerts use role="alert"; Toast viewport uses aria-live="polite" and deduplicates identical bursts.',
    },
    vi: {
      summary: 'Alert nội tuyến theo ngữ nghĩa và Toast có thanh đếm ngược tự dừng khi hover kèm nút hành động Undo.',
      whenToUse: 'Dùng Alert cho thông báo cố định trong trang; dùng Toast để phản hồi ngắn sau thao tác lưu/xóa.',
      whenNotToUse: 'Không dùng Toast cho lỗi validate form cần người dùng đọc lại trong lúc sửa.',
      a11y: 'Alert lỗi dùng role="alert"; vùng Toast dùng aria-live="polite" và chống trùng thông báo lặp liên tiếp.',
    },
  },
  'data-table': {
    sourcePath: 'src/components/ui/DataTable.tsx',
    en: {
      summary: 'Production DataTable with deferred search, 3-state sort, column visibility, CSV export, Shift+Click selection, and pagination.',
      whenToUse: 'Use for structured datasets requiring sorting, filtering, bulk operations, or numeric alignment.',
      whenNotToUse: 'For simple key-value pairs or 2-line activity logs, prefer a clean list or Timeline.',
      a11y: 'Numeric columns right-align with tabular-nums; header checkbox accurately exposes mixed indeterminate state.',
    },
    vi: {
      summary: 'Bảng dữ liệu DataTable có tìm kiếm useDeferredValue, sort 3 trạng thái, ẩn/hiện cột, xuất CSV, chọn Shift+Click và phân trang.',
      whenToUse: 'Dùng cho dữ liệu có cấu trúc cần sắp xếp, lọc, thao tác hàng loạt hoặc đối chiếu số liệu.',
      whenNotToUse: 'Với danh sách đơn giản 1-2 dòng hoặc nhật ký sự kiện, hãy dùng List hoặc Timeline.',
      a11y: 'Cột số căn phải với tabular-nums; checkbox đầu bảng phản ánh đúng trạng thái chọn một phần (mixed).',
    },
  },
  pagination: {
    sourcePath: 'src/components/ui/Pagination.tsx',
    en: {
      summary: 'Smart ellipsis Pagination and semantic Breadcrumbs with current-page ARIA markers.',
      whenToUse: 'Use Pagination for multi-page collections and Breadcrumbs for nested workspace or documentation hierarchies.',
      whenNotToUse: 'Do not render Pagination when totalPages is 1.',
      a11y: 'Marks active page and trailing breadcrumb with aria-current="page" inside labeled nav landmarks.',
    },
    vi: {
      summary: 'Phân trang Pagination tự rút gọn dấu "..." và Breadcrumbs chỉ đường dẫn phân cấp.',
      whenToUse: 'Dùng Pagination cho tập dữ liệu nhiều trang và Breadcrumbs cho cấu trúc thư mục/tài liệu nhiều tầng.',
      whenNotToUse: 'Không cần hiển thị Pagination khi chỉ có 1 trang.',
      a11y: 'Đánh dấu trang hiện tại bằng aria-current="page" bên trong thẻ <nav> có nhãn rõ ràng.',
    },
  },
  'avatar-tag': {
    sourcePath: 'src/components/ui/Avatar.tsx',
    en: {
      summary: 'User Avatars with automatic initials fallback, overlapping AvatarGroup stacks, and removable interactive Tags.',
      whenToUse: 'Use Avatar for collaborator identity and Tag for removable filters or selected categories.',
      whenNotToUse: 'Do not attach decorative non-interactive Tag pills onto headings or cards.',
      a11y: 'Avatars expose name via aria-label; Tag remove buttons include descriptive "Remove <label>" labels.',
    },
    vi: {
      summary: 'Avatar tự chuyển sang chữ cái viết tắt khi lỗi ảnh, AvatarGroup xếp chồng và Tag có thể gỡ bỏ.',
      whenToUse: 'Dùng Avatar để nhận diện thành viên và Tag cho bộ lọc đang áp dụng hoặc nhãn có thể xóa.',
      whenNotToUse: 'Tránh gắn chip/tag trang trí không tương tác lên tiêu đề hay các card thông tin.',
      a11y: 'Avatar mang tên qua aria-label; nút xóa của Tag có nhãn "Remove <label>" cho trình đọc màn hình.',
    },
  },
  disclosure: {
    sourcePath: 'src/components/ui/Disclosure.tsx',
    en: {
      summary: 'Grid-row animated Accordion, Progress bar, Spinner, and reduced-motion-safe Skeleton loaders.',
      whenToUse: 'Use Accordion for FAQs or collapsible doc groups, Progress for determinate tasks, and Skeleton while initial layout loads.',
      whenNotToUse: 'Do not hide critical form errors inside a collapsed Accordion item.',
      a11y: 'Accordion headers support ArrowUp, ArrowDown, Home, and End keys with aria-expanded and aria-controls.',
    },
    vi: {
      summary: 'Accordion đóng mở mượt bằng CSS grid-row, thanh Progress, Spinner và Skeleton tôn trọng reduced-motion.',
      whenToUse: 'Dùng Accordion cho mục hỏi đáp/nhóm tùy chọn phụ, Progress cho tiến trình đo được, Skeleton khi đang tải khung.',
      whenNotToUse: 'Không giấu thông báo lỗi form quan trọng bên trong mục Accordion đang đóng.',
      a11y: 'Tiêu đề Accordion hỗ trợ ArrowUp, ArrowDown, Home, End và liên kết panel qua aria-expanded/aria-controls.',
    },
  },
  'date-picker': {
    sourcePath: 'src/components/ui/DatePicker.tsx',
    en: {
      summary: 'Zero-dependency Calendar and DatePicker supporting single dates, range hover previews, and quick presets.',
      whenToUse: 'Use for scheduling, booking windows, or date-range report filters.',
      whenNotToUse: 'For distant historical dates like birth year, consider allowing direct text/year select input.',
      a11y: 'Day buttons use tabular-nums, explicit aria-label dates, aria-pressed state, and Escape dismissal.',
    },
    vi: {
      summary: 'Lịch Calendar và DatePicker không phụ thuộc thư viện ngoài, hỗ trợ chọn 1 ngày, khoảng ngày có preview và nút chọn nhanh.',
      whenToUse: 'Dùng cho đặt lịch, chọn khoảng thời gian xuất báo cáo hoặc cửa sổ phát hành.',
      whenNotToUse: 'Với ngày sinh quá khứ cách xa hiện tại, nên kết hợp thêm ô nhập năm trực tiếp.',
      a11y: 'Mỗi ngày dùng tabular-nums, aria-label đầy đủ ngày tháng, trạng thái aria-pressed và đóng bằng Escape.',
    },
  },
  combobox: {
    sourcePath: 'src/components/ui/Combobox.tsx',
    en: {
      summary: 'Multi-select tag Combobox with inline creation, comma-separated paste splitting, and Clear all.',
      whenToUse: 'Use when users pick multiple tags/labels, search large sets, or create new tags on the fly.',
      whenNotToUse: 'For single-value selection without tags, use Select.',
      a11y: 'Implements role="combobox" + aria-multiselectable="true" with Backspace trailing-tag removal.',
    },
    vi: {
      summary: 'Combobox chọn nhiều tag, hỗ trợ tạo tag mới, dán chuỗi cách nhau bởi dấu phẩy và nút Clear all.',
      whenToUse: 'Dùng khi cần gắn nhiều nhãn, tìm nhanh trong danh sách dài hoặc tạo mục mới ngay khi nhập.',
      whenNotToUse: 'Nếu chỉ chọn 1 giá trị duy nhất, hãy dùng Select để gọn hơn.',
      a11y: 'Đạt chuẩn role="combobox" + aria-multiselectable="true" và xóa tag cuối bằng phím Backspace.',
    },
  },
  'file-dropzone': {
    sourcePath: 'src/components/ui/FileDropzone.tsx',
    en: {
      summary: 'Drag-and-drop file uploader with size validation, keyboard activation, and per-file progress bars.',
      whenToUse: 'Use for importing bundles, images, or CSV/JSON uploads with clear size limits.',
      whenNotToUse: 'For single tiny avatar uploads inside a dense row, a simple file button may suffice.',
      a11y: 'Dropzone is keyboard-focusable (Enter/Space opens file picker) and announces validation errors clearly.',
    },
    vi: {
      summary: 'Vùng kéo-thả FileDropzone kiểm tra giới hạn dung lượng, kích hoạt bằng bàn phím và hiện tiến trình từng file.',
      whenToUse: 'Dùng cho upload tài liệu, ảnh, gói release hoặc file CSV cần xem danh sách trước khi gửi.',
      whenNotToUse: 'Với nút tải ảnh đại diện siêu gọn trong hàng hẹp, chỉ cần một Button kích hoạt input file.',
      a11y: 'Hỗ trợ focus và nhấn Enter/Space để mở hộp chọn file, hiển thị lỗi vượt dung lượng rõ ràng.',
    },
  },
  'pin-input': {
    sourcePath: 'src/components/ui/PinInput.tsx',
    en: {
      summary: 'Multi-cell OTP/verification input supporting auto-advance, full-code paste, and Backspace step-back.',
      whenToUse: 'Use for 2FA codes, email/SMS OTPs, and fixed-length confirmation PINs.',
      whenNotToUse: 'Never use PinInput for normal passwords or variable-length secrets.',
      a11y: 'Supports autoComplete="one-time-code", ArrowLeft/Right cell navigation, and descriptive per-cell labels.',
    },
    vi: {
      summary: 'Ô nhập mã xác thực OTP nhiều ô tự nhảy nét, hỗ trợ paste cả chuỗi mã và lùi ô bằng Backspace.',
      whenToUse: 'Dùng cho mã 2FA, OTP SMS/email hoặc mã PIN xác nhận có độ dài cố định.',
      whenNotToUse: 'Không dùng PinInput cho mật khẩu thông thường có độ dài thay đổi.',
      a11y: 'Gắn autoComplete="one-time-code", điều hướng ArrowLeft/Right giữa các ô và nhãn riêng cho từng ô.',
    },
  },
  stepper: {
    sourcePath: 'src/components/ui/Stepper.tsx',
    en: {
      summary: 'Linear multi-step progress indicator with completed checkmarks and clickable prior steps.',
      whenToUse: 'Use to orient users across 3-5 sequential stages such as onboarding, checkout, or release flows.',
      whenNotToUse: 'Do not use Stepper for unrelated navigation tabs (use Tabs).',
      a11y: 'Active step sets aria-current="step" and upcoming disabled steps stay non-interactive until reached.',
    },
    vi: {
      summary: 'Thanh tiến trình nhiều bước Stepper hiển thị bước đã hoàn thành và cho phép quay lại các bước trước.',
      whenToUse: 'Dùng cho quy trình 3-5 bước tuần tự như tạo tài khoản, thanh toán hoặc phát hành phiên bản.',
      whenNotToUse: 'Không dùng Stepper cho các tab nội dung độc lập không có thứ tự (hãy dùng Tabs).',
      a11y: 'Bước hiện tại gắn aria-current="step", các bước chưa mở khóa giữ trạng thái disabled an toàn.',
    },
  },
  'tree-split': {
    sourcePath: 'src/components/ui/TreeView.tsx, ResizableSplit.tsx',
    en: {
      summary: 'Keyboard-navigable TreeView with search auto-expand paired with pointer/keyboard ResizableSplit panes.',
      whenToUse: 'Use for file explorers, category hierarchies, documentation trees, and side-by-side workspace tools.',
      whenNotToUse: 'For flat navigation lists under 12 items, a simple sidebar nav group is cleaner.',
      a11y: 'TreeView implements role="tree" + ArrowUp/Down/Left/Right; Split handle exposes role="separator" + Arrow resize.',
    },
    vi: {
      summary: 'Cây thư mục TreeView hỗ trợ lọc tự mở nhánh đi kèm khung chia kéo giãn ResizableSplit.',
      whenToUse: 'Dùng cho trình duyệt file, cây danh mục nhiều tầng hoặc giao diện workspace chia 2 cột.',
      whenNotToUse: 'Với danh sách phẳng ít hơn 12 mục, menu sidebar thông thường sẽ dễ quét hơn.',
      a11y: 'TreeView dùng role="tree" + phím mũi tên; thanh kéo dùng role="separator" chỉnh kích thước bằng ArrowLeft/Right.',
    },
  },
  'context-confirm': {
    sourcePath: 'src/components/ui/ContextMenu.tsx, ConfirmDialog.tsx',
    en: {
      summary: 'Right-click cursor Portal ContextMenu and Promise-based await confirm(...) dialog hook.',
      whenToUse: 'Use ContextMenu for power-user canvas/row shortcuts; use useConfirm() before destructive or irreversible actions.',
      whenNotToUse: 'Never hide the only way to perform a critical action exclusively inside a right-click ContextMenu.',
      a11y: 'ContextMenu clamps within viewport edges and supports Escape/Arrows; useConfirm() reuses focus-trapped Dialog.',
    },
    vi: {
      summary: 'Menu chuột phải ContextMenu theo tọa độ con trỏ và hook await confirm(...) dạng Promise.',
      whenToUse: 'Dùng ContextMenu cho thao tác nhanh trên vùng làm việc; dùng useConfirm() trước hành động xóa/nguy hiểm.',
      whenNotToUse: 'Không giấu chức năng duy nhất của hệ thống chỉ trong menu chuột phải.',
      a11y: 'ContextMenu tự giữ trong khung màn hình và hỗ trợ Escape/Arrows; useConfirm() kế thừa bẫy focus của Dialog.',
    },
  },
  'data-viz': {
    sourcePath: 'src/components/ui/DataVisualization.tsx',
    en: {
      summary: 'KPI StatCard with interactive hover SVG sparklines, vertical Timelines, and copyable CodeBlocks.',
      whenToUse: 'Use StatCard for executive metrics with trend context, Timeline for chronological events, and CodeBlock for snippets.',
      whenNotToUse: 'For full multi-series analytics charts with axes and legends, use a dedicated charting package.',
      a11y: 'StatCard aligns numbers with tabular-nums and CodeBlock exposes live Copied confirmation state.',
    },
    vi: {
      summary: 'Thẻ chỉ số StatCard kèm biểu đồ sparkline tương tác khi rê chuột, Timeline sự kiện và CodeBlock có nút copy.',
      whenToUse: 'Dùng StatCard để tóm tắt KPI kèm xu hướng, Timeline cho lịch sử hoạt động và CodeBlock cho đoạn mã.',
      whenNotToUse: 'Nếu cần biểu đồ đa trục phức tạp có chú giải chi tiết, hãy dùng thư viện chart chuyên dụng.',
      a11y: 'Số liệu căn đều bằng tabular-nums và nút Copy của CodeBlock phản hồi trạng thái rõ ràng.',
    },
  },
  'extra-inputs': {
    sourcePath: 'src/components/ui/ExtraInputs.tsx, TimePicker.tsx',
    en: {
      summary: 'TimePicker, ColorPicker, SearchInput, click-to-edit EditableText, and freeform TagInput.',
      whenToUse: 'Use EditableText for inline document titles, TimePicker for appointment slots, and ColorPicker for theme customization.',
      whenNotToUse: 'Use Combobox instead of TagInput when tags must come from a curated list.',
      a11y: 'EditableText saves on Enter, cancels on Escape, and preserves IME composition.',
    },
    vi: {
      summary: 'Bộ chọn giờ TimePicker, chọn màu ColorPicker, SearchInput, EditableText sửa trực tiếp và TagInput.',
      whenToUse: 'Dùng EditableText cho tiêu đề sửa nhanh, TimePicker cho khung giờ và ColorPicker cho bảng màu.',
      whenNotToUse: 'Nếu tag phải chọn từ danh sách có sẵn, hãy dùng Combobox thay vì TagInput.',
      a11y: 'EditableText lưu khi nhấn Enter, hủy khi nhấn Escape và bảo vệ bộ gõ IME.',
    },
  },
  'layout-typography': {
    sourcePath: 'src/components/ui/Layout.tsx, Typography.tsx',
    en: {
      summary: 'Composable Stack, Grid, Divider, EmptyState, ScrollArea, Heading, Text, Kbd, and Blockquote.',
      whenToUse: 'Use Stack and Grid instead of one-off inline flex/grid styles; use EmptyState when lists or filters return zero records.',
      whenNotToUse: 'Do not nest multiple bordered EmptyStates inside small table cells.',
      a11y: 'Divider exposes role="separator", Heading enforces h1-h3 semantics, and Kbd marks shortcut keys.',
    },
    vi: {
      summary: 'Các khối bố cục Stack, Grid, Divider, EmptyState, ScrollArea cùng Heading, Text, Kbd và Blockquote.',
      whenToUse: 'Dùng Stack và Grid để đồng bộ khoảng cách; dùng EmptyState khi dữ liệu trống.',
      whenNotToUse: 'Không đặt EmptyState viền nét đứt lồng bên trong từng ô nhỏ của bảng.',
      a11y: 'Divider dùng role="separator", Heading giữ đúng cấu trúc thẻ h1-h3 và Kbd cho phím tắt.',
    },
  },
  'productivity-ai': {
    sourcePath: 'src/components/ui/Productivity.tsx, AgentUI.tsx',
    en: {
      summary:
        'Agentic and workspace primitives: StreamingMessage (reasoning trace + citations), ToolCallCard (human-in-the-loop approval), split/unified DiffViewer with hunk accept/reject, FilterBuilder, and IME-safe PromptComposer.',
      whenToUse:
        'Use StreamingMessage and ToolCallCard for coding/agentic interfaces, DiffViewer for patch review, FilterBuilder for structured queries, and PromptComposer for AI chat.',
      whenNotToUse: 'For simple single-keyword filtering, use SearchInput.',
      a11y: 'StreamingMessage marks live updates with aria-live="polite", ToolCallCard buttons use explicit aria-labels, and PromptComposer ignores Enter during IME composition.',
    },
    vi: {
      summary:
        'Thành phần không gian làm việc và AI Agent: StreamingMessage (dòng suy nghĩ + trích dẫn), ToolCallCard (phê duyệt chạy tool), DiffViewer chế độ chia cột/gộp kèm chấp nhận hoặc từ chối hunk, FilterBuilder và PromptComposer.',
      whenToUse:
        'Dùng StreamingMessage và ToolCallCard cho giao diện AI Agent, DiffViewer cho duyệt mã, FilterBuilder cho truy vấn nhiều điều kiện và PromptComposer cho nhập lệnh AI.',
      whenNotToUse: 'Nếu chỉ lọc một từ khóa đơn giản, dùng SearchInput là đủ.',
      a11y: 'StreamingMessage dùng aria-live="polite" khi đang stream, ToolCallCard gắn nhãn rõ ràng và PromptComposer không gửi nhầm khi đang gõ dấu tiếng Việt.',
    },
  },
  form: {
    sourcePath: 'src/components/ui/Form.tsx',
    en: {
      summary: 'Accessible Field wrapper (FieldContext), semantic Fieldset grouping, and role="alert" FormErrorSummary with one-click field focus.',
      whenToUse: 'Wrap native controls and Mosaic inputs inside Field to avoid duplicate labels; use Fieldset for related checkboxes/radios and FormErrorSummary on submit failures.',
      whenNotToUse: 'Do not wrap Checkbox rows with redundant Field labels when Checkbox already renders its own accessible label.',
      a11y: 'FieldContext wires controlId, aria-describedby, aria-invalid, and aria-required cleanly to single children; FormErrorSummary focuses the offending field on click.',
    },
    vi: {
      summary: 'Bộ vỏ Field tự nối FieldContext, Fieldset gom nhóm ngữ nghĩa và FormErrorSummary cảnh báo lỗi kèm nhảy focus tới trường bị lỗi.',
      whenToUse: 'Bọc các ô nhập trong Field để không lặp nhãn label; dùng Fieldset cho nhóm radio/checkbox và FormErrorSummary khi submit có lỗi.',
      whenNotToUse: 'Không bọc thêm nhãn Field trùng lặp bên ngoài Checkbox khi Checkbox đã có label riêng.',
      a11y: 'FieldContext truyền controlId, aria-describedby, aria-invalid và aria-required tự động; FormErrorSummary dùng role="alert".',
    },
  },
  protocol: {
    sourcePath: 'src/components/ui/protocol/MosaicRenderer.tsx, McpAppHost.tsx, core.tsx',
    en: {
      summary: 'Sandboxed Generative UI JSON protocol (MosaicRenderer, MosaicCoreRenderer, createMosaicRenderer plugins, streaming repair, and McpAppHost postMessage bridge).',
      whenToUse: 'Use MosaicCoreRenderer (mosaic-ui-react/protocol/core) for ultra-light cards/alerts or MosaicRenderer (mosaic-ui-react/protocol) when agent responses emit forms, DataTable, Tabs, DiffViewer, or ToolCallCard trees.',
      whenNotToUse: 'Do not use JSON protocol for fixed static app chrome where standard typed React TSX gives stronger compile-time ergonomics.',
      a11y: 'Rejects dangerous URLs, event-handler injection, and ReDoS regex patterns while rendering live FormErrorSummary and Skeleton fallbacks.',
    },
    vi: {
      summary: 'Giao thức Generative UI JSON an toàn (MosaicRenderer, MosaicCoreRenderer nhẹ, plugin form/data/agent, vá JSON mid-stream và cầu nối McpAppHost).',
      whenToUse: 'Dùng mosaic-ui-react/protocol/core cho thẻ/cảnh báo siêu nhẹ hoặc mosaic-ui-react/protocol cho biểu mẫu, bảng DataTable, Tabs và thẻ AI Agent từ JSON.',
      whenNotToUse: 'Không dùng giao thức JSON cho khung giao diện tĩnh nơi React TSX thông thường cho kiểm tra kiểu tốt hơn.',
      a11y: 'Chặn URL độc hại, tiêm event handler và regex ReDoS; giữ nguyên điều hướng focus, Skeleton loading và FormErrorSummary chuẩn WCAG.',
    },
  },
};
