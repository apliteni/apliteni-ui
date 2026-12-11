import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { FieldError } from './FieldError';

afterEach(() => cleanup());

it('shows an error with the alert glyph and escapes the message', () => {
  const { container } = render(<FieldError id="amount-error" error={'<b>Enter an amount.</b>'} />);
  const error = container.querySelector('#amount-error')!;
  expect(error.className).toBe('ui-field__error');
  expect(error.getAttribute('role')).toBe('alert');
  const svg = error.querySelector('svg');
  expect(svg).not.toBeNull();
  expect(svg!.getAttribute('aria-hidden')).toBe('true');
  expect(container.querySelector('b')).toBeNull();
  expect(error.textContent).toBe('<b>Enter an amount.</b>');
});
