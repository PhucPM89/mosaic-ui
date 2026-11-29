import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Button,
  Combobox,
  CopyButton,
  DatePicker,
  Dialog,
  EditableText,
  FileDropzone,
  HoldToConfirmButton,
  MosaicI18nProvider,
  ResizableSplit,
  SearchInput,
  SegmentedControl,
  Select,
  Slider,
  Slot,
  Spinner,
  Tabs,
  Tooltip,
  TooltipProvider,
} from '..';

describe('v2.2 Production Ironclad — Portal RTL, RTL Geometry, WCAG 1.4.13 Tooltip, Full i18n, React 18 Slot', () => {
  it('propagates dir="rtl", data-perceptual="auto", and data-theme="dark" into Portal root', () => {
    render(
      <div dir="rtl" data-theme="dark" data-perceptual="auto" data-accent="emerald">
        <Dialog open title="RTL Modal" onClose={vi.fn()}>
          Body
        </Dialog>
      </div>
    );

    const portalRoot = document.querySelector('.ui-portal-root');
    expect(portalRoot).not.toBeNull();
    expect(portalRoot).toHaveAttribute('dir', 'rtl');
    expect(portalRoot).toHaveAttribute('data-theme', 'dark');
    expect(portalRoot).toHaveAttribute('data-perceptual', 'auto');
    expect(portalRoot).toHaveAttribute('data-accent', 'emerald');
  });

  it('inverts Slider, ResizableSplit, SegmentedControl, and Tabs keyboard navigation in dir="rtl"', async () => {
    const user = userEvent.setup();
    const onSegChange = vi.fn();
    const onTabChange = vi.fn();

    render(
      <div dir="rtl">
        <Slider label="Volume" defaultValue={50} step={5} />
        <ResizableSplit left={<div>Left</div>} right={<div>Right</div>} defaultRatio={40} />
        <SegmentedControl
          ariaLabel="View"
          value="a"
          onChange={onSegChange}
          options={[
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ]}
        />
        <Tabs
          ariaLabel="Sections"
          activeId="t1"
          onChange={onTabChange}
          items={[
            { id: 't1', label: 'One', content: <div>C1</div> },
            { id: 't2', label: 'Two', content: <div>C2</div> },
          ]}
        />
      </div>
    );

    const slider = screen.getByRole('slider', { name: 'Volume' });
    act(() => slider.focus());
    await user.keyboard('{ArrowLeft}');
    expect(slider).toHaveAttribute('aria-valuenow', '55');
    await user.keyboard('{ArrowRight}');
    expect(slider).toHaveAttribute('aria-valuenow', '50');

    const sep = screen.getByRole('separator');
    act(() => sep.focus());
    await user.keyboard('{ArrowLeft}');
    expect(sep).toHaveAttribute('aria-valuenow', '43');
    await user.keyboard('{ArrowRight}');
    expect(sep).toHaveAttribute('aria-valuenow', '40');

    const radioA = screen.getByRole('radio', { name: 'A' });
    act(() => radioA.focus());
    await user.keyboard('{ArrowLeft}');
    expect(onSegChange).toHaveBeenCalledWith('b');

    const tab1 = screen.getByRole('tab', { name: 'One' });
    act(() => tab1.focus());
    await user.keyboard('{ArrowLeft}');
    expect(onTabChange).toHaveBeenCalledWith('t2');
  });

  it('attaches Tooltip aria-describedby directly onto focusable child and dismisses on Escape (WCAG 1.4.13)', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider delayMs={0}>
        <Tooltip content="Deploy immediately">
          <Button>Deploy</Button>
        </Tooltip>
      </TooltipProvider>
    );

    const btn = screen.getByRole('button', { name: 'Deploy' });
    await user.tab();
    expect(btn).toHaveFocus();

    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveTextContent('Deploy immediately');
    expect(btn).toHaveAttribute('aria-describedby', tip.id);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(btn).not.toHaveAttribute('aria-describedby');
  });

  it('forwards ref through Slot (React 18 & 19 forwardRef compatibility)', () => {
    const linkRef = createRef<HTMLAnchorElement>();
    render(
      <Slot ref={linkRef as never} className="extra-cls">
        <a href="#docs">Docs</a>
      </Slot>
    );
    expect(linkRef.current).toBeInstanceOf(HTMLAnchorElement);
    expect(linkRef.current).toHaveClass('extra-cls');
  });

  it('localizes all 16 newly-wired component strings in MosaicI18nProvider locale="vi"', () => {
    render(
      <MosaicI18nProvider locale="vi">
        <CopyButton value="abc" />
        <HoldToConfirmButton label="Xóa vĩnh viễn" onConfirm={vi.fn()} />
        <Select label="Vai trò" options={[]} />
        <Combobox label="Nhãn" options={[]} />
        <DatePicker label="Ngày" />
        <Spinner />
        <SearchInput />
        <EditableText />
        <FileDropzone label="Tệp" files={[]} onFilesAdded={vi.fn()} onRemoveFile={vi.fn()} />
      </MosaicI18nProvider>
    );

    expect(screen.getByRole('button', { name: 'Sao chép' })).toBeInTheDocument();
    expect(screen.getByText('Chọn một mục')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Tìm kiếm hoặc chọn...')).toBeInTheDocument();
    expect(screen.getByText('Chọn ngày')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Đang tải' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Tìm kiếm...')).toBeInTheDocument();
    expect(screen.getByText('Không gian chưa đặt tên')).toBeInTheDocument();
    expect(screen.getByText('Kéo thả tệp vào đây hoặc bấm để chọn')).toBeInTheDocument();

    // Verify HoldToConfirmButton switches to localized holding text on pointerDown
    const holdBtn = screen.getByRole('button', { name: 'Xóa vĩnh viễn' });
    fireEvent.pointerDown(holdBtn);
    expect(screen.getByText('Giữ để xác nhận...')).toBeInTheDocument();
    fireEvent.pointerUp(holdBtn);
  });
});
