import { createRef } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Checkbox,
  ColorPicker,
  Combobox,
  DatePicker,
  Field,
  Fieldset,
  FormErrorSummary,
  NumberField,
  PinInput,
  RadioGroup,
  SearchInput,
  Select,
  Slider,
  Switch,
  TagInput,
  TimePicker,
} from '..';

describe('v2.5 Industrial Core — forwardRef, Native Form Reset/FormData, Field/FormErrorSummary & W3C DTCG Tokens', () => {
  it('forwards DOM refs on all interactive form controls', () => {
    const selectRef = createRef<HTMLButtonElement>();
    const comboRef = createRef<HTMLInputElement>();
    const dateRef = createRef<HTMLButtonElement>();
    const timeRef = createRef<HTMLButtonElement>();
    const sliderRef = createRef<HTMLDivElement>();
    const pinRef = createRef<HTMLInputElement>();
    const checkRef = createRef<HTMLInputElement>();
    const switchRef = createRef<HTMLInputElement>();
    const radioRef = createRef<HTMLDivElement>();
    const numRef = createRef<HTMLInputElement>();
    const searchRef = createRef<HTMLInputElement>();
    const colorRef = createRef<HTMLInputElement>();
    const tagRef = createRef<HTMLInputElement>();
    const fieldsetRef = createRef<HTMLFieldSetElement>();
    const summaryRef = createRef<HTMLDivElement>();

    render(
      <Fieldset ref={fieldsetRef} legend="Controls">
        <Select ref={selectRef} label="Plan" options={[{ value: 'pro', label: 'Pro' }]} />
        <Combobox ref={comboRef} label="Tags" options={[{ value: 'ui', label: 'UI' }]} />
        <DatePicker ref={dateRef} label="Launch" />
        <TimePicker ref={timeRef} label="Deploy" />
        <Slider ref={sliderRef} label="Budget" />
        <PinInput ref={pinRef} label="OTP" length={4} />
        <Checkbox ref={checkRef} label="Agree" checked={false} onChange={vi.fn()} />
        <Switch ref={switchRef} label="Alerts" checked={false} onChange={vi.fn()} />
        <RadioGroup
          ref={radioRef}
          name="tier"
          ariaLabel="Tier"
          value="a"
          onChange={vi.fn()}
          options={[{ value: 'a', label: 'Alpha' }]}
        />
        <NumberField ref={numRef} label="Seats" defaultValue={4} />
        <SearchInput ref={searchRef} label="Query" />
        <ColorPicker ref={colorRef} label="Brand" />
        <TagInput ref={tagRef} label="Keywords" />
        <FormErrorSummary ref={summaryRef} errors={[{ message: 'Fix me' }]} />
      </Fieldset>
    );

    expect(selectRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(comboRef.current).toBeInstanceOf(HTMLInputElement);
    expect(dateRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(timeRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(sliderRef.current).toBeInstanceOf(HTMLDivElement);
    expect(pinRef.current).toBeInstanceOf(HTMLInputElement);
    expect(checkRef.current).toBeInstanceOf(HTMLInputElement);
    expect(switchRef.current).toBeInstanceOf(HTMLInputElement);
    expect(radioRef.current).toBeInstanceOf(HTMLDivElement);
    expect(numRef.current).toBeInstanceOf(HTMLInputElement);
    expect(searchRef.current).toBeInstanceOf(HTMLInputElement);
    expect(colorRef.current).toBeInstanceOf(HTMLInputElement);
    expect(tagRef.current).toBeInstanceOf(HTMLInputElement);
    expect(fieldsetRef.current).toBeInstanceOf(HTMLFieldSetElement);
    expect(summaryRef.current).toBeInstanceOf(HTMLDivElement);
  });

  it('participates in native HTML FormData and restores defaults on form.reset()', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <Select
          label="Role"
          name="role"
          defaultValue="eng"
          options={[
            { value: 'eng', label: 'Engineer' },
            { value: 'pm', label: 'Product' },
          ]}
        />
        <Slider label="Opacity" name="opacity" defaultValue={30} step={10} />
        <PinInput label="Code" name="otp" length={4} defaultValue="12" />
        <NumberField label="Replicas" name="replicas" defaultValue={2} />
        <TagInput label="Labels" name="labels" defaultValue={['core']} />
        <ColorPicker label="Accent" name="accent" defaultValue="#1d4ed8" />
        <button type="reset">Reset</button>
      </form>
    );

    const form = container.querySelector('form') as HTMLFormElement;

    // Mutate Slider, NumberField, TagInput, and Select
    const slider = screen.getByRole('slider', { name: 'Opacity' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider).toHaveAttribute('aria-valuenow', '40');

    await user.click(screen.getByRole('button', { name: 'Increase Replicas' }));
    expect(screen.getByRole('spinbutton', { name: 'Replicas' })).toHaveAttribute('aria-valuenow', '3');

    const tagInput = screen.getByLabelText('Labels');
    await user.type(tagInput, 'a11y{Enter}');

    const dataBefore = new FormData(form);
    expect(dataBefore.get('role')).toBe('eng');
    expect(dataBefore.get('opacity')).toBe('40');
    expect(dataBefore.get('otp')).toBe('12');
    expect(dataBefore.get('replicas')).toBe('3');
    expect(dataBefore.get('labels')).toBe('core,a11y');
    expect(dataBefore.get('accent')).toBe('#1d4ed8');

    // Trigger native form reset
    await user.click(screen.getByRole('button', { name: 'Reset' }));

    expect(slider).toHaveAttribute('aria-valuenow', '30');
    expect(screen.getByRole('spinbutton', { name: 'Replicas' })).toHaveAttribute('aria-valuenow', '2');
    const dataAfter = new FormData(form);
    expect(dataAfter.get('opacity')).toBe('30');
    expect(dataAfter.get('labels')).toBe('core');
  });

  it('wires Field aria-describedby/aria-invalid and jumps focus from FormErrorSummary', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <FormErrorSummary
          errors={[{ fieldId: 'work-email', label: 'Work email', message: 'Invalid email domain' }]}
        />
        <Field
          label="Work email"
          htmlFor="work-email"
          description="Use your company domain"
          error="Invalid email domain"
          required
        >
          <input type="email" />
        </Field>
      </div>
    );

    const emailInput = screen.getByLabelText(/Work email/);
    expect(emailInput).toHaveAttribute('id', 'work-email');
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput).toHaveAttribute('aria-required', 'true');
    expect(emailInput.getAttribute('aria-describedby')).toContain('work-email-desc');
    expect(emailInput.getAttribute('aria-describedby')).toContain('work-email-err');

    const errorBtn = screen.getByRole('button', { name: 'Work email: Invalid email domain' });
    await user.click(errorBtn);
    expect(emailInput).toHaveFocus();
  });

  it('emits valid W3C DTCG mosaic.tokens.json with dark modes and z-index hierarchy', () => {
    const dtcg = JSON.parse(readFileSync(resolve(process.cwd(), 'mosaic.tokens.json'), 'utf8'));
    expect(dtcg.color.$type).toBe('color');
    expect(dtcg.color.accent.$value).toBe('#1d4ed8');
    expect(dtcg.color.accent.$extensions.modes.dark).toBe('#2563eb');
    expect(dtcg.dimension['space-4'].$value).toBe('16px');
    expect(dtcg.zIndex.$type).toBe('number');
    expect(dtcg.zIndex.tooltip.$value).toBeGreaterThan(dtcg.zIndex.modal.$value);
  });
});
