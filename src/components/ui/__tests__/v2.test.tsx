import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as MosaicUI from '..';
import {
  ConfirmProvider,
  DataTable,
  DatePicker,
  Dialog,
  MosaicI18nProvider,
  Pagination,
  StreamingMessage,
  ToastProvider,
  ToggleGroup,
  ToolCallCard,
  TooltipProvider,
} from '..';
import { buildSafeRuntimeProps } from '../../../../tools/vscode-mosaic/src/fixtures';

describe('v2.0 Enterprise I18n, Safe Markdown & Virtualization', () => {
  it('localizes DatePicker, DataTable, and AgentUI labels via MosaicI18nProvider', async () => {
    const user = userEvent.setup();
    render(
      <MosaicI18nProvider locale="vi">
        <DatePicker label="Ngày phát hành" defaultValue={new Date(2026, 4, 10)} />
        <DataTable
          rows={[{ id: '1', name: 'Button' }]}
          columns={[{ key: 'name', header: 'Tên', render: (r) => r.name }]}
          getRowKey={(r) => r.id}
          searchable
          columnToggle
          exportCsvFilename="components.csv"
        />
        <StreamingMessage role="assistant" reasoning="Đang kiểm tra token" content="Hoàn tất." />
        <ToolCallCard
          toolName="verify_arch"
          status="queued"
          requiresApproval
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      </MosaicI18nProvider>
    );

    expect(screen.getByRole('button', { name: 'Xóa Ngày phát hành' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Ngày phát hành$/i }));
    expect(screen.getByLabelText('Tháng')).toBeInTheDocument();
    expect(screen.getByLabelText('Năm')).toBeInTheDocument();

    expect(screen.getByPlaceholderText('Tìm trong bảng...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xuất CSV' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cột hiển thị' })).toBeInTheDocument();

    expect(screen.getByText('Trợ lý AI')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Quá trình suy luận/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Phê duyệt' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Từ chối' })).toBeInTheDocument();
  });

  it('renders structured Markdown with CodeBlock and blocks javascript: XSS links in StreamingMessage', () => {
    const md = [
      '## Release summary',
      '- Updated **tokens** and `Button.tsx`',
      '- Safe [Docs](https://example.com/docs) vs [Evil](javascript:alert(1))',
      '```tsx',
      'export const ok = true;',
      '```',
    ].join('\n');

    render(<StreamingMessage role="assistant" content={md} />);

    expect(screen.getByRole('heading', { name: 'Release summary' })).toBeInTheDocument();
    expect(screen.getByText('tokens').tagName).toBe('STRONG');
    expect(screen.getByText('Button.tsx').tagName).toBe('CODE');
    expect(screen.getByText('export const ok = true;')).toBeInTheDocument();

    const safeLink = screen.getByRole('link', { name: 'Docs' });
    expect(safeLink).toHaveAttribute('href', 'https://example.com/docs');
    expect(screen.queryByRole('link', { name: 'Evil' })).not.toBeInTheDocument();
    expect(screen.getByText(/Evil/)).toBeInTheDocument();
  });

  it('virtualizes 10,000 DataTable rows into a bounded DOM window and updates on scroll', () => {
    const bigRows = Array.from({ length: 10000 }, (_, i) => ({
      id: `row-${i}`,
      name: `Service ${i}`,
    }));

    const { container } = render(
      <DataTable
        rows={bigRows}
        columns={[{ key: 'name', header: 'Service', render: (r) => r.name }]}
        getRowKey={(r) => r.id}
        virtualized
        rowHeight={40}
        viewportHeight={400}
      />
    );

    const initialTrs = container.querySelectorAll('tbody tr').length;
    expect(initialTrs).toBeLessThan(35);
    expect(screen.getByText('Service 0')).toBeInTheDocument();
    expect(screen.queryByText('Service 5000')).not.toBeInTheDocument();

    const scroller = container.querySelector('.ui-table-wrap--virtual') as HTMLDivElement;
    scroller.scrollTop = 5000 * 40;
    fireEvent.scroll(scroller);

    expect(screen.getByText('Service 5000')).toBeInTheDocument();
    expect(container.querySelectorAll('tbody tr').length).toBeLessThan(35);
  });

  it('renders unclosed streaming code fences and GFM tables cleanly in StreamingMessage', () => {
    const partial = [
      '| Metric | Value |',
      '| --- | --- |',
      '| Tests | **49+** |',
      '',
      '```tsx',
      'export function Live() {',
      '  return <button>Streaming',
    ].join('\n');

    render(<StreamingMessage role="assistant" streaming content={partial} />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('49+').tagName).toBe('STRONG');
    expect(screen.getByText(/return <button>Streaming/)).toBeInTheDocument();
  });

  it('resets DataTable virtualized scrollTop when filter query changes and guards undefined options in ToggleGroup', async () => {
    const user = userEvent.setup();
    const bigRows = Array.from({ length: 1000 }, (_, i) => ({
      id: `r-${i}`,
      name: i === 2 ? 'SpecialTarget' : `Row ${i}`,
    }));

    const { container } = render(
      <>
        <DataTable
          rows={bigRows}
          columns={[{ key: 'name', header: 'Name', render: (r) => r.name }]}
          getRowKey={(r) => r.id}
          searchable
          virtualized
          rowHeight={40}
          viewportHeight={200}
        />
        <ToggleGroup
          ariaLabel="Empty safe group"
          options={undefined as never}
          value={undefined as never}
          onChange={vi.fn()}
        />
      </>
    );

    const scroller = container.querySelector('.ui-table-wrap--virtual') as HTMLDivElement;
    scroller.scrollTop = 500 * 40;
    fireEvent.scroll(scroller);

    await user.type(screen.getByPlaceholderText('Search table...'), 'SpecialTarget');
    expect(scroller.scrollTop).toBe(0);
    expect(screen.getByText('SpecialTarget')).toBeInTheDocument();
  });

  it('localizes Dialog and Pagination labels under MosaicI18nProvider locale="vi"', () => {
    render(
      <MosaicI18nProvider locale="vi">
        <Dialog open title="Xác nhận" onClose={vi.fn()}>
          Nội dung
        </Dialog>
        <Pagination page={2} totalPages={5} onPageChange={vi.fn()} />
      </MosaicI18nProvider>
    );

    expect(screen.getByRole('button', { name: 'Đóng hộp thoại' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Phân trang' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trang trước' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trang sau' })).toBeInTheDocument();
  });

  it('mounts ALL exported React components via Auto-Knobs fixture synthesizer with ZERO crashes', () => {
    const registry = JSON.parse(readFileSync(resolve(process.cwd(), 'mosaic.registry.json'), 'utf8')) as {
      primitives: Array<{ name: string; kind: string }>;
    };
    const components = registry.primitives.filter((p) => p.kind === 'component');
    expect(components.length).toBeGreaterThanOrEqual(75);

    const crashed: string[] = [];
    for (const meta of components) {
      const Comp = (MosaicUI as Record<string, unknown>)[meta.name];
      if (!Comp) continue;
      try {
        const built = buildSafeRuntimeProps(meta.name, [], {}, {
          createElement: createElement as never,
          iconElement: createElement('span', { 'aria-hidden': true }, '*'),
          onUpdateValue: () => {},
        });
        const el =
          built.children !== undefined
            ? createElement(Comp as never, built.props, built.children as never)
            : createElement(Comp as never, built.props);
        render(
          <TooltipProvider>
            <ToastProvider>
              <ConfirmProvider>{el}</ConfirmProvider>
            </ToastProvider>
          </TooltipProvider>
        );
      } catch (err) {
        crashed.push(`${meta.name}: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        cleanup();
      }
    }

    expect(crashed).toEqual([]);
  });
});
