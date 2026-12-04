import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Notifications, NotificationsBell, bellCount, bellName } from './Notifications';

// Interaction tests cover in-memory state. The panel's place and the phone width are a browser's to measure.
const bell = () => screen.getAllByRole('button', { name: /^Notifications/ })[0];
const panel = () => screen.getByRole('menu', { name: /^Notifications/ });

describe('notifications showcase', () => {
  it('names the count in the bell sentence and drops the badge at zero', () => {
    expect(bellName(3)).toBe('Notifications, 3 unread');
    expect(bellName(0)).toBe('Notifications');
    // The name holds the count the badge shows, so a 99+ badge is not named 120.
    expect(bellName(120)).toBe('Notifications, 99+ unread');
    expect([bellCount(120), bellCount(99)]).toEqual(['99+', '99']);
    const { unmount } = render(<Notifications />);
    expect(bell()).toHaveAccessibleName('Notifications, 3 unread');
    expect(bell().querySelector('.ui-dropdown__count[aria-hidden="true"] > .ui-badge')).toHaveTextContent('3');
    expect(bell()).toHaveClass('ui-btn--ghost');
    unmount();
    render(<Notifications initialLoad="read" />);
    expect(bell()).toHaveAccessibleName('Notifications');
    expect(bell().querySelector('.ui-badge')).toBeNull();
  });
  it('opens the panel of links, and a row opens its record, marks it read and links back to its section', async () => {
    const user = userEvent.setup();
    render(<Notifications />);
    await user.click(bell());
    expect(bell()).toHaveAttribute('aria-expanded', 'true');
    const rows = within(panel()).getAllByRole('menuitem').filter(row => row.tagName === 'A');
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveAccessibleName(/Payout run PR-204 failed, unread/);
    await user.click(rows[0]);
    expect(screen.getByRole('heading', { level: 1, name: 'Payout run PR-204' })).toBeInTheDocument();
    expect(bell()).toHaveAccessibleName('Notifications, 2 unread');
    await user.click(screen.getByRole('link', { name: 'Back to Payouts' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Payouts' })).toBeInTheDocument();
  });
  it('opens a record from a row of the page', async () => {
    const user = userEvent.setup();
    render(<Notifications layout="top" initialPage="notifications" defaultOpen />);
    // The owner removed the panel's All notifications foot in round 3 of #970.
    expect(within(panel()).queryByRole('menuitem', { name: 'All notifications' })).toBeNull();
    await user.click(screen.getByRole('link', { name: /^Jon Avery on Spring offer/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Spring offer' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Campaigns' })).toBeInTheDocument();
  });
  it('says Mark all read in a toast, and its Undo restores the unread set', async () => {
    const user = userEvent.setup();
    render(<Notifications initialPage="record" />);
    await user.click(screen.getByRole('link', { name: 'Back to Payouts' }));
    await user.click(screen.getByRole('link', { name: 'Campaigns' }));
    await user.click(bell());
    await user.click(within(panel()).getByRole('menuitem', { name: 'Mark all read' }));
    expect(bell()).toHaveAccessibleName('Notifications');
    expect(screen.getByText('2 notifications marked read')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(bell()).toHaveAccessibleName('Notifications, 2 unread');
  });
  it('starts just after Mark all read with one toast, and its Undo restores the unread set', async () => {
    const user = userEvent.setup();
    render(<Notifications initialPage="notifications" markedAllRead />);
    expect(bell()).toHaveAccessibleName('Notifications');
    expect(screen.queryByRole('button', { name: 'Mark all read' })).toBeNull();
    expect(screen.getAllByText('3 notifications marked read')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(bell()).toHaveAccessibleName('Notifications, 3 unread');
    expect(screen.getByRole('button', { name: 'Mark all read' })).toBeInTheDocument();
  });
  // jsdom has no layout, so this checks which element has focus, not the ring. The built Storybook probe checks the ring.
  it.each([['the mouse', 'click'], ['Enter', 'enter']])('keeps focus in the panel after Mark all read and Retry with %s', async (_how, how) => {
    const user = userEvent.setup();
    const act = async (name: string) => {
      const item = within(panel()).getByRole('menuitem', { name });
      if (how === 'click') await user.click(item);
      else { item.focus(); await user.keyboard('{Enter}'); }
    };
    const firstRow = () => within(panel()).getAllByRole('menuitem').find(row => row.tagName === 'A');
    const { unmount } = render(<Notifications defaultOpen />);
    await act('Mark all read');
    expect(bell()).toHaveAttribute('aria-expanded', 'true');
    expect(firstRow()).toHaveFocus();
    expect(firstRow()).toHaveAccessibleName(/^Payout run PR-204 failed/);
    // The arrows walk a row's parts in order: its title, its action, Archive, then the next title.
    for (const name of [/^Retry$/, /^Archive$/, /Mira Kade/]) { await user.keyboard('{ArrowDown}'); expect(document.activeElement).toHaveAccessibleName(name); }
    unmount();
    render(<Notifications defaultOpen initialLoad="error" />);
    await act('Retry');
    expect(bell()).toHaveAttribute('aria-expanded', 'true');
    expect(firstRow()).toHaveFocus();
  });
  it.each([['the mouse', 'click'], ['Enter', 'enter']])('keeps focus on the page after Mark all read and Retry with %s', async (_how, how) => {
    const user = userEvent.setup();
    const act = async (name: string) => {
      const button = within(screen.getByRole('main')).getByRole('button', { name });
      if (how === 'click') await user.click(button);
      else { button.focus(); await user.keyboard('{Enter}'); }
    };
    const firstRow = () => within(screen.getByRole('main')).getByRole('link', { name: /^Payout run PR-204 failed/ });
    const { unmount } = render(<Notifications initialPage="notifications" />);
    // The action sits in the page's title row, beside the h1 and above the list.
    const row = screen.getByRole('heading', { level: 1, name: 'Notifications' }).closest('.ui-app__title-row') as HTMLElement;
    expect(within(row).getByRole('button', { name: 'Mark all read' })).toBeInTheDocument();
    await act('Mark all read');
    expect(bell()).toHaveAccessibleName('Notifications');
    expect(firstRow()).toHaveFocus();
    unmount();
    render(<Notifications initialPage="notifications" initialLoad="error" />);
    await act('Retry');
    expect(firstRow()).toHaveFocus();
  });
  it('shows the error with Retry in the panel and on the page, the empty state and the loading state', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Notifications defaultOpen initialLoad="error" />);
    await user.click(within(panel()).getByRole('menuitem', { name: 'Retry', description: 'Error: Notifications did not load.' }));
    expect(bell()).toHaveAccessibleName('Notifications, 3 unread');
    expect(document.activeElement).toBe(within(panel()).getByRole('menuitem', { name: /^Payout run PR-204 failed, unread/ }));
    unmount();
    const page = render(<Notifications initialPage="notifications" initialLoad="error" />);
    expect(within(screen.getByRole('main')).getByRole('alert')).toHaveTextContent('Check the connection, then try again.');
    page.unmount();
    const empty = render(<Notifications initialPage="notifications" initialLoad="empty" />);
    expect(within(screen.getByRole('main')).getByText('No notifications')).toBeInTheDocument();
    empty.unmount();
    render(<Notifications initialPage="notifications" initialLoad="loading" />);
    expect(within(screen.getByRole('main')).getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(bell()).toHaveAccessibleName('Notifications');
  });
});

// A row's own buttons: Archive with Undo, and an answer such as Accept (#970 round 4).
describe('notifications rows with parts', () => {
  it('archives a row with Undo in a toast, and the empty panel after the last row has no button', async () => {
    const user = userEvent.setup();
    render(<Notifications defaultOpen />);
    await user.click(within(panel()).getAllByRole('menuitem', { name: 'Archive' })[0]);
    expect(within(panel()).queryByRole('menuitem', { name: /^Payout run PR-204 failed/ })).toBeNull();
    expect(bell()).toHaveAccessibleName('Notifications, 2 unread');
    expect(screen.getByText('Notification archived')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(within(panel()).getByRole('menuitem', { name: /^Payout run PR-204 failed/ })).toBeInTheDocument();
    for (let left = 5; left > 0; left--) await user.click(within(panel()).getAllByRole('menuitem', { name: 'Archive' })[0]);
    expect(within(panel()).getByText('No notifications')).toBeInTheDocument();
    expect(within(panel()).getAllByRole('menuitem').map(item => item.getAttribute('aria-label') ?? item.textContent)).toEqual(['Preferences']);
  });
  it('runs a row action in a toast, marks the row read and takes its buttons away', async () => {
    const user = userEvent.setup();
    render(<Notifications defaultOpen />);
    await user.click(within(panel()).getByRole('menuitem', { name: 'Accept' }));
    expect(screen.getByText('Invite accepted')).toBeInTheDocument();
    expect(bell()).toHaveAccessibleName('Notifications, 2 unread');
    expect(within(panel()).queryByRole('menuitem', { name: 'Decline' })).toBeNull();
  });
});

// The Notifications guideline draws these bells. Their pictures are a browser's to measure.
describe('notifications guideline bell', () => {
  it('opens with the showcase panel, says Mark all read with Undo, and a row opens its record', async () => {
    const user = userEvent.setup();
    render(<NotificationsBell />);
    expect(bell()).toHaveAttribute('aria-expanded', 'true');
    await user.click(within(panel()).getByRole('menuitem', { name: 'Mark all read' }));
    expect(bell()).toHaveAccessibleName('Notifications');
    expect(screen.getByText('3 notifications marked read')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(bell()).toHaveAccessibleName('Notifications, 3 unread');
    await user.click(within(panel()).getByRole('menuitem', { name: /Payout run PR-204 failed/ }));
    expect(screen.getByRole('region', { name: 'Payout run PR-204' })).toBeInTheDocument();
    expect(bell()).toHaveAccessibleName('Notifications, 2 unread');
    expect(bell()).toHaveAttribute('aria-expanded', 'false');
  });
  it('keeps a pinned bell open beside a free one, and its Retry loads the rows', async () => {
    const user = userEvent.setup();
    render(<><NotificationsBell /><NotificationsBell initialLoad="error" pinned /><NotificationsBell initialLoad="empty" pinned /></>);
    const bells = screen.getAllByRole('button', { name: /^Notifications/ });
    for (const one of bells) expect(one).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('No notifications')).toBeInTheDocument();
    // The empty panel's one item is the head's Preferences (#970 round 4).
    expect(within(screen.getAllByRole('menu')[2]).getAllByRole('menuitem').map(item => item.getAttribute('aria-label') ?? item.textContent)).toEqual(['Preferences']);
    await user.click(within(screen.getAllByRole('menu')[1]).getByRole('menuitem', { name: 'Retry' }));
    expect(bells[1]).toHaveAccessibleName('Notifications, 3 unread');
    await user.keyboard('{Escape}');
    expect(bells[2]).toHaveAttribute('aria-expanded', 'true');
  });
});
