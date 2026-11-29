import { DataTable, Progress, type TableColumn } from '../components/ui';
import type { Locale } from './i18n';

interface TaxonomyRow {
  id: string;
  groupEn: string;
  groupVi: string;
  targetCount: number;
  builtPatterns: { name: string; catalogId: string }[];
  plannedPatterns: string[];
}

const TAXONOMY_GROUPS: readonly TaxonomyRow[] = [
  {
    id: 'actions',
    groupEn: '1. Actions & Triggers',
    groupVi: '1. Hành động & Kích hoạt',
    targetCount: 10,
    builtPatterns: [
      { name: 'Button (7 variants)', catalogId: 'button' },
      { name: 'IconButton', catalogId: 'button' },
      { name: 'SplitButton', catalogId: 'button' },
      { name: 'ToggleButton & ToggleGroup', catalogId: 'button' },
      { name: 'CopyButton', catalogId: 'button' },
      { name: 'HoldToConfirmButton', catalogId: 'button' },
      { name: 'FileTriggerButton', catalogId: 'button' },
      { name: 'ButtonGroup', catalogId: 'button' },
      { name: 'SegmentedControl', catalogId: 'segmented-tabs' },
      { name: 'DropdownMenu', catalogId: 'dropdown-menu' },
    ],
    plannedPatterns: [],
  },
  {
    id: 'forms',
    groupEn: '2. Forms & Data Entry',
    groupVi: '2. Biểu mẫu & Nhập liệu',
    targetCount: 17,
    builtPatterns: [
      { name: 'TextField & SearchInput', catalogId: 'text-field' },
      { name: 'Textarea & EditableText', catalogId: 'extra-inputs' },
      { name: 'NumberField', catalogId: 'text-field' },
      { name: 'PinInput (OTP)', catalogId: 'pin-input' },
      { name: 'Select', catalogId: 'select' },
      { name: 'Combobox', catalogId: 'combobox' },
      { name: 'TagInput', catalogId: 'extra-inputs' },
      { name: 'ColorPicker', catalogId: 'extra-inputs' },
      { name: 'DatePicker & Calendar', catalogId: 'date-picker' },
      { name: 'TimePicker', catalogId: 'extra-inputs' },
      { name: 'Checkbox', catalogId: 'selection-controls' },
      { name: 'Switch', catalogId: 'selection-controls' },
      { name: 'RadioGroup', catalogId: 'selection-controls' },
      { name: 'Slider', catalogId: 'slider' },
      { name: 'FileDropzone', catalogId: 'file-dropzone' },
    ],
    plannedPatterns: ['MaskedInput', 'RichTextEditor'],
  },
  {
    id: 'navigation',
    groupEn: '3. Navigation & Wayfinding',
    groupVi: '3. Điều hướng',
    targetCount: 6,
    builtPatterns: [
      { name: 'Tabs', catalogId: 'segmented-tabs' },
      { name: 'Breadcrumbs', catalogId: 'pagination' },
      { name: 'Pagination', catalogId: 'pagination' },
      { name: 'Stepper', catalogId: 'stepper' },
      { name: 'CommandPalette', catalogId: 'command-palette' },
    ],
    plannedPatterns: ['TableOfContents'],
  },
  {
    id: 'overlays',
    groupEn: '4. Overlays & Floating Layers',
    groupVi: '4. Lớp nổi & Hộp thoại',
    targetCount: 6,
    builtPatterns: [
      { name: 'Dialog (Modal & Drawer)', catalogId: 'dialog' },
      { name: 'ConfirmDialog (useConfirm)', catalogId: 'context-confirm' },
      { name: 'Popover & HoverCard', catalogId: 'overlay' },
      { name: 'Tooltip', catalogId: 'overlay' },
      { name: 'ContextMenu', catalogId: 'context-confirm' },
    ],
    plannedPatterns: ['BottomSheet'],
  },
  {
    id: 'feedback',
    groupEn: '5. Feedback & System Status',
    groupVi: '5. Phản hồi & Trạng thái',
    targetCount: 6,
    builtPatterns: [
      { name: 'Alert & Banner', catalogId: 'feedback' },
      { name: 'Toast (promiseToast)', catalogId: 'feedback' },
      { name: 'Progress & ProgressRing', catalogId: 'disclosure' },
      { name: 'Spinner', catalogId: 'disclosure' },
      { name: 'Skeleton', catalogId: 'disclosure' },
      { name: 'EmptyState', catalogId: 'layout-typography' },
    ],
    plannedPatterns: [],
  },
  {
    id: 'data',
    groupEn: '6. Data Display & Visualization',
    groupVi: '6. Hiển thị dữ liệu',
    targetCount: 9,
    builtPatterns: [
      { name: 'DataTable', catalogId: 'data-table' },
      { name: 'TreeView', catalogId: 'tree-split' },
      { name: 'StatCard (Sparkline)', catalogId: 'data-viz' },
      { name: 'BarList & DescriptionList', catalogId: 'data-viz' },
      { name: 'Timeline', catalogId: 'data-viz' },
      { name: 'Accordion', catalogId: 'disclosure' },
      { name: 'Avatar & AvatarGroup', catalogId: 'avatar-tag' },
      { name: 'Tag', catalogId: 'avatar-tag' },
    ],
    plannedPatterns: ['VirtualizedList'],
  },
  {
    id: 'layout',
    groupEn: '7. Layout & Workspace',
    groupVi: '7. Bố cục & Không gian làm việc',
    targetCount: 5,
    builtPatterns: [
      { name: 'Stack & Grid', catalogId: 'layout-typography' },
      { name: 'Divider', catalogId: 'layout-typography' },
      { name: 'ScrollArea', catalogId: 'layout-typography' },
      { name: 'ResizableSplit', catalogId: 'tree-split' },
    ],
    plannedPatterns: ['AppShell'],
  },
  {
    id: 'utilities',
    groupEn: '8. Typography, Productivity & AI',
    groupVi: '8. Kiểu chữ, Năng suất & AI',
    targetCount: 8,
    builtPatterns: [
      { name: 'Heading, Text, Kbd, Blockquote', catalogId: 'layout-typography' },
      { name: 'CodeBlock', catalogId: 'data-viz' },
      { name: 'FilterBuilder', catalogId: 'productivity-ai' },
      { name: 'DiffViewer (Unified & Split)', catalogId: 'productivity-ai' },
      { name: 'PromptComposer', catalogId: 'productivity-ai' },
      { name: 'StreamingMessage & ToolCallCard', catalogId: 'productivity-ai' },
      { name: 'OverlayStack, Slot & Hooks', catalogId: 'context-confirm' },
    ],
    plannedPatterns: ['NotificationInbox'],
  },
];

interface ButtonTypeRow {
  id: string;
  typeEn: string;
  typeVi: string;
  variants: string;
  roleEn: string;
  roleVi: string;
}

const BUTTON_ARCHETYPES: readonly ButtonTypeRow[] = [
  {
    id: 'action',
    typeEn: 'Standard Action Button',
    typeVi: 'Nút hành động chuẩn',
    variants: 'primary, secondary, outline, ghost, destructive, link',
    roleEn: 'Main CTA, secondary actions, subtle inline links, or destructive triggers',
    roleVi: 'Nút chính, nút phụ, nút viền/mờ, nút xóa cảnh báo hoặc liên kết',
  },
  {
    id: 'icon',
    typeEn: 'IconButton',
    typeVi: 'Nút chỉ có biểu tượng',
    variants: 'sm, md, lg + required aria-label',
    roleEn: 'Compact toolbars and table row actions paired with Tooltip',
    roleVi: 'Thanh công cụ gọn hoặc thao tác nhanh trên từng dòng bảng',
  },
  {
    id: 'split',
    typeEn: 'SplitButton',
    typeVi: 'Nút tách đôi',
    variants: 'primary / secondary + dropdown arrow',
    roleEn: 'One frequent default action paired with secondary alternatives',
    roleVi: 'Một hành động mặc định bấm ngay kèm menu các biến thể phụ',
  },
  {
    id: 'toggle',
    typeEn: 'ToggleButton',
    typeVi: 'Nút bật/tắt trạng thái',
    variants: 'aria-pressed active / inactive',
    roleEn: 'Stateful switches like Pin, Bold, Bookmark, or Filter lock',
    roleVi: 'Trạng thái bật/tắt như Ghim, In đậm, Lưu hoặc Khóa bộ lọc',
  },
  {
    id: 'group',
    typeEn: 'ButtonGroup',
    typeVi: 'Nhóm nút liền mạch',
    variants: 'Connected horizontal group',
    roleEn: 'Cluster related toolbar commands such as Copy and Export',
    roleVi: 'Gom cụm các lệnh liên quan sát nhau như Sao chép và Xuất file',
  },
  {
    id: 'segmented',
    typeEn: 'SegmentedControl',
    typeVi: 'Thanh chọn phân đoạn',
    variants: '2-5 mutually exclusive radio tabs',
    roleEn: 'Switching views, density, or reporting time ranges',
    roleVi: 'Chuyển nhanh giữa 2-5 chế độ xem hoặc khoảng thời gian',
  },
];

export function TaxonomyView({
  locale,
  onSelectComponent,
}: {
  locale: Locale;
  onSelectComponent: (id: string) => void;
}) {
  const totalTarget = TAXONOMY_GROUPS.reduce((sum, g) => sum + g.targetCount, 0);
  const totalBuilt = TAXONOMY_GROUPS.reduce((sum, g) => sum + g.builtPatterns.length, 0);

  const groupColumns: TableColumn<TaxonomyRow>[] = [
    {
      key: 'group',
      header: locale === 'vi' ? 'Nhóm thành phần' : 'Component group',
      render: (r) => (
        <span style={{ fontWeight: 600 }}>{locale === 'vi' ? r.groupVi : r.groupEn}</span>
      ),
    },
    {
      key: 'built',
      header: locale === 'vi' ? 'Đã dựng trong repo (bấm để xem)' : 'Built in repo (click to inspect)',
      render: (r) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {r.builtPatterns.map((item) => (
            <button
              key={item.name}
              type="button"
              className="wb-taxonomy-link"
              onClick={() => onSelectComponent(item.catalogId)}
            >
              {item.name}
            </button>
          ))}
        </div>
      ),
    },
    {
      key: 'planned',
      header: locale === 'vi' ? 'Cần bổ sung thêm' : 'Planned next',
      render: (r) =>
        r.plannedPatterns.length === 0 ? (
          <span className="ui-status-cell ui-status-cell--success">
            {locale === 'vi' ? 'Đủ nhóm' : 'Complete'}
          </span>
        ) : (
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            {r.plannedPatterns.join(', ')}
          </span>
        ),
    },
    {
      key: 'count',
      header: locale === 'vi' ? 'Tiến độ' : 'Coverage',
      numeric: true,
      render: (r) => `${r.builtPatterns.length}/${r.targetCount}`,
    },
  ];

  const buttonColumns: TableColumn<ButtonTypeRow>[] = [
    {
      key: 'type',
      header: locale === 'vi' ? 'Loại nút' : 'Button archetype',
      render: (r) => (
        <span style={{ fontWeight: 600 }}>{locale === 'vi' ? r.typeVi : r.typeEn}</span>
      ),
    },
    {
      key: 'variants',
      header: locale === 'vi' ? 'Biến thể cần thiết' : 'Required variants',
      render: (r) => <code style={{ fontSize: 'var(--text-sm)' }}>{r.variants}</code>,
    },
    {
      key: 'role',
      header: locale === 'vi' ? 'Vai trò giao diện' : 'UI role',
      render: (r) => (
        <span style={{ color: 'var(--text-muted)' }}>
          {locale === 'vi' ? r.roleVi : r.roleEn}
        </span>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div className="wb-title-block">
        <div>
          <h1 className="wb-h1">
            {locale === 'vi'
              ? 'Kiến trúc & Phân loại hệ thống Component'
              : 'Component System Taxonomy'}
          </h1>
          <p className="wb-summary">
            {locale === 'vi'
              ? 'Bản đồ 8 nhóm thành phần giao diện chuẩn và 6 nhóm nút bấm để xây dựng kho open-source kéo về dùng trực tiếp.'
              : 'Complete 8-group UI taxonomy and button archetype map for cloning and using components directly in production.'}
          </p>
        </div>
        <div style={{ width: 220 }}>
          <Progress
            label={locale === 'vi' ? 'Độ phủ hiện tại' : 'Current coverage'}
            value={totalBuilt}
            max={totalTarget}
          />
        </div>
      </div>

      <section className="wb-section">
        <h2 className="wb-section__title">
          {locale === 'vi'
            ? '8 nhóm thành phần giao diện (52 mẫu chuẩn)'
            : '8 Component Groups (52 Standard Patterns)'}
        </h2>
        <DataTable rows={TAXONOMY_GROUPS} columns={groupColumns} getRowKey={(r) => r.id} />
      </section>

      <section className="wb-section">
        <h2 className="wb-section__title">
          {locale === 'vi'
            ? 'Phân loại các loại nút (Button Archetypes)'
            : 'Button Archetypes & Variants'}
        </h2>
        <DataTable rows={BUTTON_ARCHETYPES} columns={buttonColumns} getRowKey={(r) => r.id} />
      </section>
    </div>
  );
}
