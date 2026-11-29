'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

export type MosaicLocale = 'en' | 'vi';

export interface MosaicMessages {
  assistant: string;
  user: string;
  reasoningTrace: string;
  approve: string;
  reject: string;
  expandToolDetails: string;
  collapseToolDetails: string;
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
}

export const MOSAIC_MESSAGES_EN: MosaicMessages = {
  assistant: 'Assistant',
  user: 'Developer',
  reasoningTrace: 'Reasoning trace',
  approve: 'Approve',
  reject: 'Reject',
  expandToolDetails: 'Expand tool details',
  collapseToolDetails: 'Collapse tool details',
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
};

export const MOSAIC_MESSAGES_VI: MosaicMessages = {
  assistant: 'Trợ lý AI',
  user: 'Lập trình viên',
  reasoningTrace: 'Quá trình suy luận',
  approve: 'Phê duyệt',
  reject: 'Từ chối',
  expandToolDetails: 'Mở rộng chi tiết tool',
  collapseToolDetails: 'Thu gọn chi tiết tool',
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
 * Provides localized built-in UI and ARIA strings for all @mosaic/ui primitives.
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
