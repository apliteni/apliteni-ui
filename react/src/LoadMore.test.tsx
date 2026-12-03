// LoadMore (#969): the part under a list that adds the next page under the rows.
import { act, render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoadMore } from './LoadMore';
import { DataTable } from './DataTable';

const noun = ['request', 'requests'] as const;

// jsdom has no IntersectionObserver. This one records each observer, so a test can bring the
// part into view and count the observers that are still live.
class Seen {
  static live: Seen[] = [];
  constructor(public cb: IntersectionObserverCallback, public opts?: IntersectionObserverInit) { Seen.live.push(this); }
  observe() {}
  disconnect() { Seen.live = Seen.live.filter((s) => s !== this); }
  show() { act(() => this.cb([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver)); }
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); Seen.live = []; });

describe('LoadMore', () => {
  it('shows Load more and gives the count to a screen reader only', async () => {
    const onLoad = vi.fn();
    const { container } = render(<LoadMore shown={75} noun={noun} hasMore onLoad={onLoad} />);
    const live = container.querySelector('[aria-live="polite"]')!;
    expect([live.className, live.textContent, live.getAttribute('aria-atomic')]).toEqual(['ui-sr', '75 requests', 'true']);
    expect(container.firstElementChild!.className).toBe('ui-pager ui-pager--steps ui-pager--more');
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(onLoad).toHaveBeenCalledOnce();
    expect(screen.queryByText(/requests/, { ignore: '.ui-sr' })).toBeNull();
  });

  it('says 1 in the singular, and 1,250 with a group mark', () => {
    const { container, rerender } = render(<LoadMore shown={1} noun={noun} hasMore onLoad={() => {}} />);
    const live = () => container.querySelector('.ui-sr')!.textContent;
    expect(live()).toBe('1 request');
    rerender(<LoadMore shown={1250} hasMore onLoad={() => {}} />);
    expect(live()).toBe('1,250 rows');
  });

  it('keeps the button and its focus while a page loads, and shows only the dots when it loads by itself', async () => {
    vi.stubGlobal('IntersectionObserver', Seen);
    const { rerender } = render(<LoadMore shown={25} hasMore onLoad={() => {}} />);
    const more = screen.getByRole('button', { name: 'Load more' });
    await userEvent.click(more);
    rerender(<LoadMore shown={25} hasMore loading onLoad={() => {}} />);
    expect([document.activeElement, more.getAttribute('aria-busy'), more.classList.contains('ui-btn--secondary')]).toEqual([more, 'true', true]);
    rerender(<LoadMore shown={25} hasMore loading auto onLoad={() => {}} />);
    expect([document.activeElement, more.classList.contains('ui-btn--ghost')]).toEqual([more, true]);
    rerender(<LoadMore shown={50} hasMore auto onLoad={() => {}} />);
    expect([more.isConnected, more.classList.contains('ui-btn--secondary'), more.getAttribute('aria-busy')]).toEqual([true, true, null]);
  });

  it('shows the error with Retry, and moves the focus from Load more to Retry and back', async () => {
    const onLoad = vi.fn();
    const { rerender } = render(<LoadMore shown={25} hasMore onLoad={onLoad} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));
    rerender(<LoadMore shown={25} hasMore error="The next 25 requests did not load." onLoad={onLoad} />);
    expect(screen.getByRole('alert')).toHaveTextContent('The next 25 requests did not load.');
    const retry = screen.getByRole('button', { name: 'Retry' });
    expect([document.activeElement, screen.queryByRole('button', { name: 'Load more' })]).toEqual([retry, null]);
    await userEvent.click(retry);
    expect(onLoad).toHaveBeenCalledTimes(2);
    rerender(<LoadMore shown={25} hasMore loading onLoad={onLoad} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Load more' }));
  });

  it('ends with "No more" and the plural noun, and the end line takes the focus', async () => {
    const { rerender } = render(<LoadMore shown={75} noun={noun} hasMore onLoad={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));
    rerender(<LoadMore shown={87} noun={noun} hasMore={false} onLoad={() => {}} />);
    const end = screen.getByText('No more requests');
    expect([document.activeElement, end.className, screen.queryByRole('button')]).toEqual([end, 'ui-pager__status', null]);
  });

  it('does not take the focus when the reader was not on it', () => {
    const { rerender } = render(<LoadMore shown={25} hasMore onLoad={() => {}} />);
    rerender(<LoadMore shown={25} hasMore error="Failed." onLoad={() => {}} />);
    expect(document.activeElement).toBe(document.body);
  });

  it('brings the part that has the focus back into view when a page lands, and only then', async () => {
    // jsdom has no scrollIntoView, so the test gives it one for this test only.
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { rerender } = render(<LoadMore shown={25} hasMore onLoad={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));
    scroll.mockClear();
    rerender(<LoadMore shown={50} hasMore onLoad={() => {}} />);
    rerender(<LoadMore shown={50} hasMore onLoad={() => {}} />);
    expect([scroll.mock.calls, scroll.mock.contexts]).toEqual([[[{ block: 'nearest' }]], [screen.getByRole('button', { name: 'Load more' })]]);
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('renders nothing for an empty list with no more pages', () => {
    const { container } = render(<LoadMore shown={0} hasMore={false} onLoad={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('LoadMore with auto, and in a DataTable', () => {
  it('with auto, loads when the part comes near the view, and stops while loading, after an error and at the end', () => {
    vi.stubGlobal('IntersectionObserver', Seen);
    const onLoad = vi.fn();
    const { rerender } = render(<LoadMore shown={25} hasMore auto onLoad={onLoad} />);
    expect(Seen.live.map((s) => s.opts?.rootMargin)).toEqual(['0px 0px 200px 0px']);
    Seen.live[0].show();
    expect(onLoad).toHaveBeenCalledOnce();
    for (const state of [{ loading: true }, { error: 'Failed.' }, { hasMore: false }]) {
      rerender(<LoadMore shown={25} hasMore auto onLoad={onLoad} {...state} />);
      expect(Seen.live).toHaveLength(0);
    }
    rerender(<LoadMore shown={50} hasMore auto onLoad={onLoad} />);
    expect(Seen.live).toHaveLength(1);
  });

  it('without auto, sets no observer', () => {
    vi.stubGlobal('IntersectionObserver', Seen);
    render(<LoadMore shown={25} hasMore onLoad={() => {}} />);
    expect(Seen.live).toHaveLength(0);
  });

  it('stands in the pager place of a DataTable, and the table shows every row', () => {
    const rows = Array.from({ length: 3 }, (_, i) => ({ name: `Request ${i + 1}` }));
    const { container } = render(<DataTable columns={[{ key: 'name', label: 'Request' }]} rows={rows} pageSize={2} selectable={false}
      pager={<LoadMore shown={rows.length} noun={noun} hasMore onLoad={() => {}} />} />);
    expect(screen.getAllByRole('row')).toHaveLength(4);
    expect(container.querySelector('table + .rx-table-pager--part > .ui-pager--more')).not.toBeNull();
  });
});
