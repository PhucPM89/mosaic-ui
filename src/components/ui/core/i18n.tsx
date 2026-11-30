'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

export type MosaicLocale = 'en' | 'vi';

export interface MosaicMessages {
  assistant: string;
  user: string;
  reasoningTrace: string;
  approve: string;
  reject: string;
  accept: string;
  expandToolDetails: string;
  collapseToolDetails: string;
  calendar: string;
  prevMonth: string;
  nextMonth: string;
  month: string;
  year: string;
  clearLabel: (label: string) => string;
  searchTable: string;
  exportCsv: string;
  columns: string;
  emptyTable: string;
  selectedRows: (count: number) => string;
  dismiss: string;
  dismissAlert: string;
  dismissNotification: string;
  dismissBanner: string;
  closeDialog: string;
  commandPalette: string;
  filterCommands: string;
  matchingCommands: string;
  clearSearch: string;
  confirmEdit: string;
  pagination: string;
  previousPage: string;
  nextPage: string;
  breadcrumb: string;
  filterField: string;
  filterOperator: string;
  filterValue: string;
  valuePlaceholder: string;
  addFilter: string;
  promptInput: string;
  sendPrompt: string;
  resizePanels: string;
  filterOptions: string;
  progressSteps: string;
  hour: string;
  minute: string;
  hierarchy: string;
  popover: string;
  copy: string;
  copied: string;
  keepHolding: string;
  chooseOption: string;
  searchOrSelect: string;
  noMatchingOptions: string;
  noMatchingCommands: string;
  selectAllRows: string;
  selectDate: string;
  loading: string;
  search: string;
  searchPlaceholder: string;
  untitled: string;
  editText: string;
  dropFilesPrompt: string;
  validationRequired: (label: string) => string;
  validationMustEnable: (label: string) => string;
  validationMinLength: (label: string, min: number) => string;
  validationMaxLength: (label: string, max: number) => string;
  validationInvalidFormat: (label: string) => string;
  validationMin: (label: string, min: number) => string;
  validationMax: (label: string, max: number) => string;
  actionsMenu: string;
  contextMenu: string;
  showLabel: (label: string) => string;
  hideLabel: (label: string) => string;
}

export const MOSAIC_MESSAGES_EN: MosaicMessages = {
  assistant: 'Assistant',
  user: 'Developer',
  reasoningTrace: 'Reasoning trace',
  approve: 'Approve',
  reject: 'Reject',
  accept: 'Accept',
  expandToolDetails: 'Expand tool details',
  collapseToolDetails: 'Collapse tool details',
  calendar: 'Calendar',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  month: 'Month',
  year: 'Year',
  clearLabel: (label) => `Clear ${label}`,
  searchTable: 'Search table...',
  exportCsv: 'Export CSV',
  columns: 'Columns',
  emptyTable: 'No matching rows',
  selectedRows: (count) => `${count} selected`,
  dismiss: 'Dismiss',
  dismissAlert: 'Dismiss alert',
  dismissNotification: 'Dismiss notification',
  dismissBanner: 'Dismiss banner',
  closeDialog: 'Close dialog',
  commandPalette: 'Command palette',
  filterCommands: 'Filter commands',
  matchingCommands: 'Matching commands',
  clearSearch: 'Clear search',
  confirmEdit: 'Confirm edit',
  pagination: 'Pagination',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  breadcrumb: 'Breadcrumb',
  filterField: 'Filter field',
  filterOperator: 'Filter operator',
  filterValue: 'Filter value',
  valuePlaceholder: 'Value...',
  addFilter: 'Add filter',
  promptInput: 'Prompt input',
  sendPrompt: 'Send prompt',
  resizePanels: 'Resize panels',
  filterOptions: 'Filter options',
  progressSteps: 'Progress steps',
  hour: 'Hour',
  minute: 'Minute',
  hierarchy: 'Hierarchy',
  popover: 'Popover',
  copy: 'Copy',
  copied: 'Copied',
  keepHolding: 'Keep holding...',
  chooseOption: 'Choose an option',
  searchOrSelect: 'Search or select...',
  noMatchingOptions: 'No matching options',
  noMatchingCommands: 'No matching commands',
  selectAllRows: 'Select all rows',
  selectDate: 'Select date',
  loading: 'Loading',
  search: 'Search',
  searchPlaceholder: 'Search...',
  untitled: 'Untitled workspace',
  editText: 'Edit text',
  dropFilesPrompt: 'Drop files here or click to browse',
  validationRequired: (label) => `${label} is required.`,
  validationMustEnable: (label) => `${label} must be enabled.`,
  validationMinLength: (label, min) => `${label} must be at least ${min} characters.`,
  validationMaxLength: (label, max) => `${label} must be at most ${max} characters.`,
  validationInvalidFormat: (label) => `${label} format is invalid.`,
  validationMin: (label, min) => `${label} must be at least ${min}.`,
  validationMax: (label, max) => `${label} must be at most ${max}.`,
  actionsMenu: 'Actions menu',
  contextMenu: 'Context menu',
  showLabel: (label) => `Show ${label}`,
  hideLabel: (label) => `Hide ${label}`,
};

export const MOSAIC_MESSAGES_VI: MosaicMessages = {
  assistant: 'Trợ lý AI',
  user: 'Lập trình viên',
  reasoningTrace: 'Quá trình suy luận',
  approve: 'Phê duyệt',
  reject: 'Từ chối',
  accept: 'Chấp nhận',
  expandToolDetails: 'Mở rộng chi tiết tool',
  collapseToolDetails: 'Thu gọn chi tiết tool',
  calendar: 'Lịch',
  prevMonth: 'Tháng trước',
  nextMonth: 'Tháng sau',
  month: 'Tháng',
  year: 'Năm',
  clearLabel: (label) => `Xóa ${label}`,
  searchTable: 'Tìm trong bảng...',
  exportCsv: 'Xuất CSV',
  columns: 'Cột hiển thị',
  emptyTable: 'Không có dữ liệu phù hợp',
  selectedRows: (count) => `Đã chọn ${count}`,
  dismiss: 'Đóng',
  dismissAlert: 'Đóng cảnh báo',
  dismissNotification: 'Đóng thông báo',
  dismissBanner: 'Đóng biểu ngữ',
  closeDialog: 'Đóng hộp thoại',
  commandPalette: 'Bảng lệnh',
  filterCommands: 'Lọc lệnh',
  matchingCommands: 'Lệnh phù hợp',
  clearSearch: 'Xóa tìm kiếm',
  confirmEdit: 'Lưu chỉnh sửa',
  pagination: 'Phân trang',
  previousPage: 'Trang trước',
  nextPage: 'Trang sau',
  breadcrumb: 'Đường dẫn',
  filterField: 'Trường lọc',
  filterOperator: 'Toán tử lọc',
  filterValue: 'Giá trị lọc',
  valuePlaceholder: 'Giá trị...',
  addFilter: 'Thêm bộ lọc',
  promptInput: 'Ô nhập lệnh',
  sendPrompt: 'Gửi lệnh',
  resizePanels: 'Thay đổi kích thước khung',
  filterOptions: 'Lọc tùy chọn',
  progressSteps: 'Các bước tiến trình',
  hour: 'Giờ',
  minute: 'Phút',
  hierarchy: 'Cây phân cấp',
  popover: 'Cửa sổ nổi',
  copy: 'Sao chép',
  copied: 'Đã sao chép',
  keepHolding: 'Giữ để xác nhận...',
  chooseOption: 'Chọn một mục',
  searchOrSelect: 'Tìm kiếm hoặc chọn...',
  noMatchingOptions: 'Không có tùy chọn phù hợp',
  noMatchingCommands: 'Không tìm thấy lệnh phù hợp',
  selectAllRows: 'Chọn tất cả các dòng',
  selectDate: 'Chọn ngày',
  loading: 'Đang tải',
  search: 'Tìm kiếm',
  searchPlaceholder: 'Tìm kiếm...',
  untitled: 'Không gian chưa đặt tên',
  editText: 'Chỉnh sửa văn bản',
  dropFilesPrompt: 'Kéo thả tệp vào đây hoặc bấm để chọn',
  validationRequired: (label) => `${label} là bắt buộc.`,
  validationMustEnable: (label) => `Cần bật ${label}.`,
  validationMinLength: (label, min) => `${label} phải có ít nhất ${min} ký tự.`,
  validationMaxLength: (label, max) => `${label} không được vượt quá ${max} ký tự.`,
  validationInvalidFormat: (label) => `Định dạng ${label} không hợp lệ.`,
  validationMin: (label, min) => `${label} phải lớn hơn hoặc bằng ${min}.`,
  validationMax: (label, max) => `${label} phải nhỏ hơn hoặc bằng ${max}.`,
  actionsMenu: 'Menu thao tác',
  contextMenu: 'Menu ngữ cảnh',
  showLabel: (label) => `Hiện ${label}`,
  hideLabel: (label) => `Ẩn ${label}`,
};

interface MosaicI18nContextValue {
  locale: MosaicLocale;
  messages: MosaicMessages;
}

const MosaicI18nContext = createContext<MosaicI18nContextValue>({
  locale: 'en',
  messages: MOSAIC_MESSAGES_EN,
});

export interface MosaicI18nProviderProps {
  locale?: MosaicLocale;
  messages?: Partial<MosaicMessages>;
  children: ReactNode;
}

/**
 * Provides localized built-in UI and ARIA strings for all mosaic-ui-react primitives.
 * EN: Defaults to English (`en`) when omitted; supports built-in Vietnamese (`vi`) and custom partial overrides.
 * VI: Cung cấp nhãn giao diện và nhãn trợ năng ARIA đa ngôn ngữ cho toàn bộ component (`en`, `vi` hoặc ghi đè tùy chỉnh).
 */
export function MosaicI18nProvider({
  locale = 'en',
  messages,
  children,
}: MosaicI18nProviderProps) {
  const value = useMemo<MosaicI18nContextValue>(() => {
    const base = locale === 'vi' ? MOSAIC_MESSAGES_VI : MOSAIC_MESSAGES_EN;
    return {
      locale,
      messages: messages ? { ...base, ...messages } : base,
    };
  }, [locale, messages]);

  return <MosaicI18nContext.Provider value={value}>{children}</MosaicI18nContext.Provider>;
}

export function useMosaicLocale(): MosaicI18nContextValue {
  return useContext(MosaicI18nContext);
}
