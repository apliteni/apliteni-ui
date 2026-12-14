// LoadMore (#969): the part under a list that adds the next page under the rows.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoadMore, type LoadMoreProps } from './LoadMore';
import { DataTable } from './DataTable';
import { Default, Loading } from './LoadMore.stories';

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
    // The whole part is busy too, not only its button.
    expect(more.closest('.ui-pager--more')!.getAttribute('aria-busy')).toBe('true');
    rerender(<LoadMore shown={25} hasMore loading auto onLoad={() => {}} />);
    expect([document.activeElement, more.classList.contains('ui-btn--ghost')]).toEqual([more, true]);
    rerender(<LoadMore shown={50} hasMore auto onLoad={() => {}} />);
    expect([more.isConnected, more.classList.contains('ui-btn--secondary'), more.getAttribute('aria-busy')]).toEqual([true, true, null]);
    expect(more.closest('.ui-pager--more')!.hasAttribute('aria-busy')).toBe(false);
  });

  it('shows the error with Retry, and moves the focus from Load more to Retry and back when the app asks', async () => {
    const onLoad = vi.fn();
    const { rerender } = render(<LoadMore shown={25} hasMore focusAfterAction onLoad={onLoad} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));
    rerender(<LoadMore shown={25} hasMore focusAfterAction error="The next 25 requests did not load." onLoad={onLoad} />);
    expect(screen.getByRole('alert')).toHaveTextContent('The next 25 requests did not load.');
    const retry = screen.getByRole('button', { name: 'Retry' });
    expect([document.activeElement, screen.queryByRole('button', { name: 'Load more' })]).toEqual([retry, null]);
    await userEvent.click(retry);
    expect(onLoad).toHaveBeenCalledTimes(2);
    rerender(<LoadMore shown={25} hasMore focusAfterAction loading onLoad={onLoad} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Load more' }));
  });

  it('ends with a line, says "No more" and the plural noun to a screen reader only, and the line takes the focus when the app asks', async () => {
    const { rerender } = render(<LoadMore shown={75} noun={noun} hasMore focusAfterAction onLoad={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));
    rerender(<LoadMore shown={87} noun={noun} hasMore={false} focusAfterAction onLoad={() => {}} />);
    const words = screen.getByText('No more requests');
    const end = words.parentElement!;
    expect([document.activeElement, end.className, end.tabIndex, words.className, screen.queryByRole('button')])
      .toEqual([end, 'ui-pager__end', -1, 'ui-sr', null]);
  });

  it('leaves the focus on the pressed control after an error by default', async () => {
    const onLoad = vi.fn();
    const { rerender } = render(<LoadMore shown={25} hasMore onLoad={onLoad} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));
    rerender(<LoadMore shown={25} hasMore error="The next 25 requests did not load." onLoad={onLoad} />);
    expect(screen.getByRole('button', { name: 'Retry' })).not.toHaveFocus();
  });

  it('does not take the focus when the reader was not on it', () => {
    const { rerender } = render(<LoadMore shown={25} hasMore onLoad={() => {}} />);
    rerender(<LoadMore shown={25} hasMore error="Failed." onLoad={() => {}} />);
    expect(document.activeElement).toBe(document.body);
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

// A table of n rows with the part under it, as a consumer wires it.
const List = ({ n, ...part }: { n: number } & Partial<LoadMoreProps>) => (
  <DataTable columns={[{ key: 'name', label: 'Request' }]} rows={Array.from({ length: n }, (_, i) => ({ name: `REQ-${i + 1}` }))}
    selectable={false} pager={<LoadMore shown={n} hasMore onLoad={() => {}} {...part} />} />
);
const row = (n: number) => screen.getByRole('row', { name: `REQ-${n}` });
const arrived = () => [...document.querySelectorAll('[data-arrived]')].map((el) => el.textContent);

describe('LoadMore after a load', () => {
  it('moves the focus to the first new row after a click, Enter or Retry, with no scroll, when the app asks', async () => {
    // jsdom has no scrollIntoView, so the test gives it one to see that nothing calls it.
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const more = () => screen.getByRole('button', { name: 'Load more' });
    const { rerender } = render(<List n={2} focusAfterAction />);
    await userEvent.click(more());
    rerender(<List n={2} loading focusAfterAction />);
    rerender(<List n={4} focusAfterAction />);
    expect([document.activeElement, row(3).tabIndex, focus.mock.lastCall]).toEqual([row(3), -1, [{ preventScroll: true }]]);
    expect(arrived()).toEqual(['REQ-3', 'REQ-4']);
    more().focus();
    await userEvent.keyboard('{Enter}');
    rerender(<List n={4} loading focusAfterAction />);
    rerender(<List n={6} focusAfterAction />);
    expect(document.activeElement).toBe(row(5));
    more().focus();
    rerender(<List n={6} loading focusAfterAction />);
    rerender(<List n={6} error="Failed." focusAfterAction />);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    rerender(<List n={6} loading focusAfterAction />);
    rerender(<List n={8} focusAfterAction />);
    expect([document.activeElement, scroll.mock.calls]).toEqual([row(7), []]);
    focus.mockRestore();
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('leaves the focus on the pressed control after a load by default', async () => {
    const more = () => screen.getByRole('button', { name: 'Load more' });
    const { rerender } = render(<List n={2} />);
    await userEvent.click(more());
    rerender(<List n={2} loading />);
    rerender(<List n={4} />);
    expect(document.activeElement).toBe(more());
    expect(arrived()).toEqual(['REQ-3', 'REQ-4']);
  });

  it('fades in the error and the end line that a load brings, and nothing on first render', () => {
    const { rerender } = render(<List n={2} hasMore={false} />);
    expect(arrived()).toEqual([]);
    rerender(<List n={2} loading />);
    rerender(<List n={2} error="Failed." />);
    expect(screen.getByRole('alert').hasAttribute('data-arrived')).toBe(true);
    rerender(<List n={2} loading />);
    rerender(<List n={3} hasMore={false} />);
    expect(arrived()).toEqual(['REQ-3', 'No more rows']);
    // The reader was not in the part, so the focus stays where it was.
    expect(document.activeElement).toBe(document.body);
  });

  it('says "Load more: in progress" at the start of a load and nothing at its end, as the docs say', async () => {
    const { rerender } = render(<LoadMore shown={25} hasMore onLoad={() => {}} />);
    rerender(<LoadMore shown={25} hasMore loading onLoad={() => {}} />);
    const status = screen.getByRole('status');
    await waitFor(() => expect(status).toHaveTextContent('Load more: in progress'));
    rerender(<LoadMore shown={50} hasMore onLoad={() => {}} />);
    await waitFor(() => expect(status).toHaveTextContent(/^$/));
    const docs = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../docs/components/tables-and-figures.md'), 'utf8');
    const section = docs.slice(docs.indexOf('## Load more'), docs.indexOf('## Stat bands'));
    expect(section.replace(/\s+/g, ' ')).toContain('the busy button says "Load more: in progress" once. At the end it says nothing');
  });

  it('in the stories, gives the filter bar the small size and marks the table busy while a page loads', () => {
    const { unmount } = render(Default.render!({}, {} as never));
    expect([screen.getByRole('searchbox').classList.contains('ui-input--sm'), document.querySelector('.ui-filter-bar--sm')]).toEqual([true, expect.any(HTMLElement)]);
    unmount();
    render(Loading.render!({}, {} as never));
    expect(screen.getByRole('table').getAttribute('aria-busy')).toBe('true');
  });
});
