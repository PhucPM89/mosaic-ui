import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import {
  Calendar,
  ColorPicker,
  Combobox,
  DatePicker,
  Field,
  MosaicI18nProvider,
  NumberField,
  PinInput,
  Slider,
  TagInput,
  Textarea,
  TimePicker,
} from '..';

describe('v4.1 External-World Bulletproofing — SSR Hydration Parity & Full 9/9 FieldContext', () => {
  it('hydrates Calendar and DatePicker cleanly via renderToString + hydrateRoot with zero hydration errors', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const refDate = new Date(2026, 4, 15);
      const tree = (
        <MosaicI18nProvider locale="en">
          <div>
            <Calendar mode="single" referenceDate={refDate} />
            <DatePicker label="Release date" referenceDate={refDate} />
          </div>
        </MosaicI18nProvider>
      );

      const ssrHtml = renderToString(tree);
      expect(ssrHtml).toContain('Release date');
      expect(ssrHtml).toContain('May');

      const host = document.createElement('div');
      host.innerHTML = ssrHtml;
      document.body.appendChild(host);

      let root: ReturnType<typeof hydrateRoot> | null = null;
      await act(async () => {
        root = hydrateRoot(host, tree);
      });

      const hydrationErrors = errSpy.mock.calls
        .map((c) => c.join(' '))
        .filter((msg) => /hydrat|did not match/i.test(msg));
      expect(hydrationErrors).toEqual([]);

      await act(async () => {
        root?.unmount();
      });
      host.remove();
    } finally {
      errSpy.mockRestore();
    }
  });

  it('composes Field cleanly with Textarea, NumberField, Combobox, DatePicker, TimePicker, PinInput, Slider, ColorPicker, and TagInput without duplicate labels', () => {
    const { container } = render(
      <form>
        <Field label="Bio" htmlFor="f-bio" error="Too short">
          <Textarea />
        </Field>
        <Field label="Seats" htmlFor="f-seats" error="Min 1">
          <NumberField />
        </Field>
        <Field label="Tags" htmlFor="f-combo">
          <Combobox options={[{ value: 'ui', label: 'UI' }]} />
        </Field>
        <Field label="Launch" htmlFor="f-date">
          <DatePicker />
        </Field>
        <Field label="Window" htmlFor="f-time">
          <TimePicker />
        </Field>
        <Field label="OTP" htmlFor="f-pin">
          <PinInput length={4} />
        </Field>
        <Field label="Budget" htmlFor="f-slider">
          <Slider />
        </Field>
        <Field label="Brand" htmlFor="f-color">
          <ColorPicker />
        </Field>
        <Field label="Keywords" htmlFor="f-tags">
          <TagInput />
        </Field>
      </form>
    );

    // Exactly 9 <label> elements total — zero duplicate inner labels!
    expect(container.querySelectorAll('label')).toHaveLength(9);

    expect(container.querySelector('#f-bio')).toHaveAttribute('aria-invalid', 'true');
    expect(container.querySelector('#f-seats')).toHaveAttribute('aria-invalid', 'true');
    expect(container.querySelector('#f-combo')).not.toBeNull();
    expect(container.querySelector('#f-date')).not.toBeNull();
    expect(container.querySelector('#f-time')).not.toBeNull();
    expect(container.querySelector('#f-pin')).not.toBeNull();
    expect(container.querySelector('#f-slider')).not.toBeNull();
    expect(container.querySelector('#f-color')).not.toBeNull();
    expect(container.querySelector('#f-tags')).not.toBeNull();
  });
});
