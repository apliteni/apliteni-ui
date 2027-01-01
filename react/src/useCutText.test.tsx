import { act, cleanup, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, vi } from 'vitest';
import { stubCut } from './test/cut';
import { useCutText } from './useCutText';

function Line({ text }: { text: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const { ref, cut } = useCutText<HTMLSpanElement>(text, panel);
  const line = <span data-testid="line" ref={ref} tabIndex={cut ? 0 : undefined}>{text}</span>;
  return <div data-testid="panel" tabIndex={-1} ref={panel}>{cut ? <p>{line}</p> : line}</div>;
}

let layout: ReturnType<typeof stubCut>;
beforeEach(() => { layout = stubCut('[data-testid="line"]'); });
afterEach(() => { cleanup(); layout.restore(); });
const line = () => screen.getByTestId('line');

it('reads the cut again on a resize and on a new text', () => {
  const { rerender } = render(<Line text="Short" />);
  expect(line()).not.toHaveAttribute('tabindex');
  layout.cut = true;
  act(() => layout.resize());
  expect(line()).toHaveAttribute('tabindex', '0');
  layout.cut = false;
  rerender(<Line text="Other" />);
  expect(line()).not.toHaveAttribute('tabindex');
});

it('gives the focus of a line that stops being cut to the panel, and takes no other focus', () => {
  layout.cut = true;
  render(<><Line text="Long" /><button type="button">Other</button></>);
  line().focus();
  layout.cut = false;
  act(() => layout.resize());
  expect(screen.getByTestId('panel')).toHaveFocus();
  layout.cut = true;
  act(() => layout.resize());
  screen.getByRole('button').focus();
  layout.cut = false;
  act(() => layout.resize());
  expect(screen.getByRole('button')).toHaveFocus();
});

it('reads no cut without a ResizeObserver', () => {
  vi.stubGlobal('ResizeObserver', undefined);
  layout.cut = true;
  render(<Line text="Long" />);
  expect(line()).not.toHaveAttribute('tabindex');
});
