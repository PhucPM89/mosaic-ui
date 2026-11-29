'use client';
import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): Ref<T> {
  return (value: T) => {
    for (const ref of refs) {
      if (typeof ref === 'function') {
        ref(value);
      } else if (ref && typeof ref === 'object' && 'current' in ref) {
        (ref as { current: T | null }).current = value;
      }
    }
  };
}

function mergeProps(
  slotProps: Record<string, unknown>,
  childProps: Record<string, unknown>
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...slotProps, ...childProps };

  for (const key of Object.keys(childProps)) {
    const slotVal = slotProps[key];
    const childVal = childProps[key];

    if (
      key.startsWith('on') &&
      typeof slotVal === 'function' &&
      typeof childVal === 'function'
    ) {
      merged[key] = (...args: unknown[]) => {
        (childVal as (...a: unknown[]) => void)(...args);
        (slotVal as (...a: unknown[]) => void)(...args);
      };
    } else if (key === 'style' && slotVal && childVal) {
      merged[key] = { ...(slotVal as object), ...(childVal as object) };
    } else if (key === 'className') {
      merged[key] = [slotVal, childVal].filter(Boolean).join(' ');
    }
  }

  return merged;
}

export interface SlotProps extends HTMLAttributes<HTMLElement> {
  children?: ReactNode;
}

/**
 * Merges props, event handlers, classNames, styles, and refs onto a single child element.
 * EN: Enables `asChild` polymorphism so Button/Trigger components render as Router Links or anchors.
 * VI: Gộp props, sự kiện, class và ref vào phần tử con duy nhất để hỗ trợ `asChild` với Link/<a>.
 */
export const Slot = forwardRef<HTMLElement, SlotProps>(function Slot(
  { children, ...slotProps },
  ref
) {
  if (!isValidElement(children)) {
    return null;
  }

  const child = Children.only(children) as ReactElement<Record<string, unknown>> & {
    ref?: Ref<HTMLElement>;
  };
  const childProps = (child.props ?? {}) as Record<string, unknown>;
  const childRef = (childProps.ref as Ref<HTMLElement> | undefined) ?? child.ref;

  return cloneElement(child, {
    ...mergeProps(slotProps, childProps),
    ref: mergeRefs(ref, childRef),
  });
});
