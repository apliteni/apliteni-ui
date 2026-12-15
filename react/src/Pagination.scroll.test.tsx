// The optional scroll back to the table after a page change (#953), for <Pagination> and for
// the <DataTable> that passes it on. JSDOM has no layout, so each case stubs the start's
// getBoundingClientRect and reads the scroll call.
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { DataTable, type Column } from './DataTable';
import { Pagination, type PaginationProps } from './Pagination';

afterEach(cleanup);

// #953: an optional scroll back to the table after a page change. Off by default. The start
// scrolls only when a reader is past it, clears the AppShell's bars, and jumps under reduced motion.
it('scrolls the start of the table into view after a step press, only when asked', async () => {
  const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  const press = async (scroll: PaginationProps['scrollOnPageChange'], top: number, target?: HTMLElement) => {
    scrollBy.mockClear();
    const { container, unmount } = render(<div>
      <table style={{ ['--ui-app-top' as string]: '52px', ['--ui-app-band' as string]: '40px' }} />
      <Pagination page={4} pageSize={10} total={400} onPageChange={() => {}}
        scrollOnPageChange={scroll} />
    </div>);
    vi.spyOn(target ?? container.querySelector('table')!, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    unmount();
    return scrollBy.mock.calls;
  };
  try {
    expect(await press(undefined, -300)).toEqual([]);
    expect(await press(false, -300)).toEqual([]);
    // The table sits under a 52px bar and a 40px band, so its start is 392px above the view.
    expect(await press(true, -300)).toEqual([[{ top: -392, behavior: 'smooth' }]]);
    // The start is already in view below the bars: nothing moves.
    expect(await press(true, 92)).toEqual([]);
    // A table clipped above its scroll container still reads a positive viewport top:
    // the container at 200px, the table at 100px. The start compares with the container,
    // so the container still scrolls it back to its top.
    const clipped = document.body.appendChild(document.createElement('div'));
    clipped.style.overflowY = 'auto';
    Object.defineProperty(clipped, 'scrollHeight', { value: 900 });
    Object.defineProperty(clipped, 'clientHeight', { value: 300 });
    vi.spyOn(clipped, 'getBoundingClientRect').mockReturnValue({ top: 200 } as DOMRect);
    const clippedStart = clipped.appendChild(document.createElement('h2'));
    clippedStart.scrollIntoView = vi.fn();
    expect(await press({ current: clippedStart }, 100, clippedStart)).toEqual([]);
    expect(clippedStart.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' });
    clipped.remove();
    // A ref scrolls to its own element. Outside the AppShell there is no bar to clear.
    const heading = document.body.appendChild(document.createElement('h2'));
    expect(await press({ current: heading }, -50, heading)).toEqual([[{ top: -50, behavior: 'smooth' }]]);
    // A box that scrolls on its own: the start scrolls into view inside it, with no smooth motion when the reader asks for less.
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(prefers-reduced-motion: reduce)' }));
    const box = document.body.appendChild(document.createElement('div'));
    box.style.overflowY = 'auto';
    Object.defineProperty(box, 'scrollHeight', { value: 900 });
    Object.defineProperty(box, 'clientHeight', { value: 300 });
    const inBox = box.appendChild(document.createElement('h2'));
    inBox.scrollIntoView = vi.fn();
    expect(await press({ current: inBox }, -50, inBox)).toEqual([]);
    expect(inBox.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' });
    heading.remove();
    box.remove();
  } finally {
    vi.unstubAllGlobals();
    scrollBy.mockRestore();
  }
});

const columns: Column<{ name: string; clicks: number }>[] = [
  { key: 'name', label: 'Name' },
  { key: 'clicks', label: 'Clicks', num: true },
];

it('scrolls back to the start of its table after a step press, only when asked (#953)', async () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ name: `R${i}`, clicks: i }));
  const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  try {
    for (const asked of [false, true]) {
      const { container, unmount } = render(<DataTable columns={columns} rows={many} pageSize={2}
        selectable={false} scrollOnPageChange={asked} />);
      vi.spyOn(container.querySelector('table')!, 'getBoundingClientRect').mockReturnValue({ top: -240 } as DOMRect);
      await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
      expect(screen.getByText(', page 2 of 4')).toBeInTheDocument();
      expect(scrollBy.mock.calls).toEqual(asked ? [[{ top: -240, behavior: 'smooth' }]] : []);
      unmount();
    }
  } finally {
    scrollBy.mockRestore();
  }
});

it('returns focus to the pressed step without scrolling after a load, only when asked', async () => {
  const focus = vi.spyOn(HTMLElement.prototype, 'focus');
  const press = async (scroll: PaginationProps['scrollOnPageChange']) => {
    focus.mockClear();
    function Harness() {
      const [page, setPage] = useState(4);
      const [loading, setLoading] = useState(false);
      return <>
        <Pagination page={page} pageSize={10} total={400} loading={loading} scrollOnPageChange={scroll} focusAfterAction
          onPageChange={(p) => { setPage(p); setLoading(true); }} />
        <button onClick={() => setLoading(false)}>Arrived</button>
      </>;
    }
    const { unmount } = render(<Harness />);
    const next = screen.getByRole('button', { name: 'Next page' });
    next.focus();
    await userEvent.keyboard('{Enter}');
    // Focus and blur a spare input, so the focus falls to the body, as a lost press does.
    const sink = document.createElement('input');
    document.body.appendChild(sink);
    sink.focus();
    sink.blur();
    sink.remove();
    focus.mockClear();
    await act(async () => { screen.getByRole('button', { name: 'Arrived' }).click(); });
    expect(document.activeElement).toBe(next);
    unmount();
    return focus.mock.calls
      .map((args, i) => (focus.mock.instances[i] === next ? args[0] : null))
      .filter((option) => option !== null);
  };
  try {
    expect(await press(true)).toEqual([{ preventScroll: true }]);
    expect(await press(false)).toEqual([undefined]);
  } finally {
    focus.mockRestore();
  }
});
