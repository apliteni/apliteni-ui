// The menu panel parts of #970 on <Dropdown>: the error, the head, unread rows and rows with
// parts. Split from Dropdown.test.tsx for the file limit.
import { render, screen, cleanup, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, vi } from 'vitest';
import { Dropdown, type DropdownProps, type DropdownEntry } from './Dropdown';

afterEach(cleanup);

const rowsOf = (dd: Element) => [...dd.querySelectorAll<HTMLElement>('[data-dd-item]')];

// Fabricated demo events for the menu panel parts. #970
const EVENTS = [{ label: 'Payout run PR-204 failed', value: 'payout' }, { label: 'Report March totals is ready', value: 'report' }];

describe('the menu panel error (#970)', () => {
  // The parent that owns the load: Retry loads the rows, so the Retry button goes.
  const Loading = ({ onRetry = () => {}, search = false, onSelect }: { onRetry?: () => void; search?: boolean; onSelect?: () => void }) => {
    const [failed, setFailed] = useState(true);
    return <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Bell" items={failed ? [] : EVENTS} search={search} onSelect={onSelect}
      error={failed ? { message: 'Notifications did not load.', onRetry: () => { onRetry(); setFailed(false); } } : undefined} />;
  };

  it('a failed load shows its message and Retry in place of the rows', async () => {
    const user = userEvent.setup();
    const { container } = render(<Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Bell" items={EVENTS} defaultOpen
      error={{ message: 'Notifications did not load.', onRetry: () => {} }} />);
    const panel = container.querySelector('.ui-dropdown__panel')!;
    expect(panel.querySelector('.ui-dropdown__item')).toBeNull();
    const line = panel.querySelector('.ui-dropdown__error')!;
    expect(line).toHaveTextContent('Error: Notifications did not load.');
    expect(line.querySelector('.ui-dropdown__ic')).toHaveAttribute('aria-hidden', 'true');
    // A menu owns only its items, so Retry is one, and the message describes it.
    const retry = within(panel as HTMLElement).getByRole('menuitem', { name: 'Retry' });
    expect(retry).toHaveAccessibleDescription('Error: Notifications did not load.');
    retry.focus();
    await user.keyboard('{Escape}');
    expect(container.querySelector('.ui-dropdown')!.classList.contains('open')).toBe(false);
  });

  it('the keyboard reaches Retry, and Retry keeps the panel open and gives the focus to the first row', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { container } = render(<Loading onRetry={onRetry} />);
    const dd = container.querySelector('.ui-dropdown')!;
    within(dd as HTMLElement).getByRole('button', { name: 'Notifications' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Retry' }));
    await user.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(dd.classList.contains('open')).toBe(true);
    expect(document.activeElement).toBe(rowsOf(dd)[0]);
  });

  // The error takes the search field's place, so the panel keys as the error panel does.
  it('a search panel that failed to load gives the arrows to Retry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { container } = render(<Loading onRetry={onRetry} search />);
    const dd = container.querySelector('.ui-dropdown')!;
    within(dd as HTMLElement).getByRole('button', { name: 'Notifications' }).focus();
    await user.keyboard('{ArrowDown}');
    const retry = screen.getByRole('menuitem', { name: 'Retry' });
    expect(document.activeElement).toBe(retry);
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(retry);
    await user.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(dd.classList.contains('open')).toBe(true);
    expect(dd.contains(document.activeElement)).toBe(true);
  });

  it('a search panel that loads after Retry gives the keys back to its field', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    // Open with the keys and press Retry: the rows load and the field takes the keys.
    const retried = async () => {
      screen.getByRole('button', { name: 'Notifications' }).focus();
      await user.keyboard('{ArrowDown}{Enter}');
      expect(document.activeElement).toBe(screen.getByRole('combobox'));
    };
    const first = render(<Loading search onSelect={onSelect} />);
    await retried();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenLastCalledWith('report', expect.anything());
    first.unmount();
    render(<Loading search />);
    await retried();
    await user.keyboard('march');
    expect(screen.getAllByRole('option').map((el) => el.textContent)).toEqual(['Report March totals is ready']);
  });

  it('a Retry that leaves no row gives the focus to the trigger', async () => {
    const user = userEvent.setup();
    const Empty = () => {
      const [failed, setFailed] = useState(true);
      return <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Bell" items={[]} defaultOpen
        error={failed ? { message: 'Notifications did not load.', onRetry: () => setFailed(false) } : undefined} />;
    };
    const { container } = render(<Empty />);
    await user.click(screen.getByRole('menuitem', { name: 'Retry' }));
    expect(document.activeElement).toBe(within(container as HTMLElement).getByRole('button', { name: 'Notifications' }));
  });
});

describe('the menu panel head (#970)', () => {
  // The parent that owns the read state: Mark all read leaves the head once nothing is unread.
  const Reading = ({ onPreferences = () => {} }: { onPreferences?: () => void }) => {
    const [unread, setUnread] = useState(true);
    const preferences = { label: 'Preferences', onClick: onPreferences };
    return <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Bell" items={EVENTS}
      head={{ title: 'Notifications', actions: unread ? [{ label: 'Mark all read', onClick: () => setUnread(false) }, preferences] : [preferences] }} />;
  };

  it('a panel head shows its title and its actions as menu items before the rows', async () => {
    const user = userEvent.setup();
    const onPreferences = vi.fn();
    const { container } = render(<Reading onPreferences={onPreferences} />);
    const dd = container.querySelector('.ui-dropdown')!;
    within(dd as HTMLElement).getByRole('button', { name: 'Notifications' }).focus();
    await user.keyboard('{ArrowDown}');
    const head = dd.querySelector('.ui-dropdown__head')!;
    expect(head.querySelector('b')).toHaveTextContent('Notifications');
    expect(within(head as HTMLElement).getAllByRole('menuitem').map((b) => b.textContent)).toEqual(['Mark all read', 'Preferences']);
    expect(rowsOf(dd).slice(0, 3).map((b) => b.textContent)).toEqual(['Mark all read', 'Preferences', EVENTS[0].label]);
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Mark all read' }));
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onPreferences).toHaveBeenCalledTimes(1);
    expect(dd.classList.contains('open')).toBe(true);
    await user.keyboard('{Escape}');
    expect(dd.classList.contains('open')).toBe(false);
  });

  it('an action that removes itself keeps the panel open and gives the focus to the first row', async () => {
    const user = userEvent.setup();
    const { container } = render(<Reading />);
    const dd = container.querySelector('.ui-dropdown')!;
    within(dd as HTMLElement).getByRole('button', { name: 'Notifications' }).focus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(dd.classList.contains('open')).toBe(true);
    expect(within(dd as HTMLElement).queryByRole('menuitem', { name: 'Mark all read' })).toBeNull();
    expect(document.activeElement).toBe(dd.querySelector('.ui-dropdown__item'));
  });
  // The owner asked for borderless head actions, so they are ghost buttons (#970).
  it('a head action with a glyph is wordless and borderless, and its label is its name and its hover title', () => {
    const { container } = render(<Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Bell" items={EVENTS} defaultOpen
      head={{ title: 'Notifications', actions: [{ label: 'Mark all read', icon: 'checkCheck', onClick: () => {} }, { label: 'Preferences', icon: 'gear', onClick: () => {} }] }} />);
    const actions = within(container.querySelector('.ui-dropdown__head') as HTMLElement).getAllByRole('menuitem');
    expect(actions.map((b) => [b.getAttribute('aria-label'), b.getAttribute('title')])).toEqual([['Mark all read', 'Mark all read'], ['Preferences', 'Preferences']]);
    for (const b of actions) {
      expect(b).toHaveClass('ui-btn--icon', 'ui-btn--sm', 'ui-btn--ghost');
      expect(b.querySelector('svg')).not.toBeNull();
    }
  });
});

describe('the unread rows (#970)', () => {
  const open = (items: DropdownEntry[], props: Partial<DropdownProps> = {}) => {
    render(<Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Bell" items={items} {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    return [...document.querySelectorAll('.ui-dropdown__item')];
  };

  it('an unread row is marked by its class, its hidden words and a hidden dot after its time', () => {
    const rows = open([{ ...EVENTS[0], aside: '4 min', unread: true }, { ...EVENTS[1], aside: '1 h', unread: false }]);
    const [first, second] = screen.getAllByRole('menuitem');
    expect(first).toHaveClass('is-unread');
    expect(first).toHaveAccessibleName('Payout run PR-204 failed, unread 4 min');
    expect(first.querySelector('.ui-dropdown__aside > .ui-dropdown__unread')).toHaveAttribute('aria-hidden', 'true');
    expect(second).not.toHaveClass('is-unread');
    expect(second).toHaveAccessibleName('Report March totals is ready 1 h');
    expect(second.querySelector('.ui-dropdown__unread')).toBeNull();
  });

  it('every row is a full-width band now, so no row needs an is-flush class (#1061)', () => {
    const rows = open([{ ...EVENTS[0], aside: '4 min' }, EVENTS[1]]);
    for (const row of rows) expect(row).not.toHaveClass('is-flush');
    expect(rows[0].querySelector('.ui-dropdown__aside')).toHaveTextContent(/^4 min$/);
    cleanup();
    for (const row of open([EVENTS[0], { ...EVENTS[1], unread: false }])) expect(row).not.toHaveClass('is-flush');
    cleanup();
    for (const row of open([EVENTS[0], { ...EVENTS[1], unread: true }], { search: true })) expect(row).not.toHaveClass('is-flush');
  });
});

describe('a row with parts (#970)', () => {
  const NOTES = [
    { label: 'Payout run PR-204 failed', value: 'payout', href: '/payouts/pr-204', description: 'The bank refused 2 transfers.', aside: '4 min', unread: true },
    { label: 'Mira Kade invited you to CMP-88', value: 'invite', href: '/campaigns/cmp-88', aside: '1 h', unread: false },
    { label: 'Report March totals is ready', value: 'report', href: '/reports/march-totals', aside: '2 d', unread: false },
  ];
  // The parent that owns the rows: Archive and Decline remove their row, Accept removes its buttons.
  const Inbox = ({ onPick = () => {}, onAccept = () => {} }: { onPick?: () => void; onAccept?: () => void }) => {
    const [gone, setGone] = useState<string[]>([]);
    const [accepted, setAccepted] = useState(false);
    const drop = (value: string) => () => setGone((g) => [...g, value]);
    const items = NOTES.filter((n) => !gone.includes(n.value)).map((n) => ({ ...n, onArchive: drop(n.value),
      actions: n.value === 'invite' && !accepted ? [{ label: 'Accept', onClick: () => { onAccept(); setAccepted(true); } },
        { label: 'Decline', variant: 'ghost' as const, onClick: drop(n.value) }] as [never, never] : undefined }));
    return <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Bell" items={items} onSelect={onPick} />;
  };
  const open = async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    return user;
  };

  it('is a band, not a link: its title is the link, and each part is a menu item in order', async () => {
    const onPick = vi.fn();
    const onAccept = vi.fn();
    render(<Inbox onPick={onPick} onAccept={onAccept} />);
    const user = await open();
    const band = document.querySelector('.ui-dropdown__item.has-parts')!;
    expect(band.tagName).toBe('DIV');
    expect(band).toHaveAttribute('role', 'presentation');
    expect(band).toHaveClass('is-unread');
    expect(screen.getAllByRole('menuitem').map((el) => el.getAttribute('aria-label') ?? el.textContent)).toEqual([
      'Payout run PR-204 failed, unread', 'Archive', 'Mira Kade invited you to CMP-88', 'Accept', 'Decline', 'Archive',
      'Report March totals is ready', 'Archive']);
    const title = screen.getByRole('menuitem', { name: /^Payout run PR-204 failed/ });
    expect(title.tagName).toBe('A');
    expect(title).toHaveAttribute('href', '/payouts/pr-204');
    expect(title).toHaveAccessibleDescription('The bank refused 2 transfers. 4 min');
    expect(screen.getAllByRole('menuitem', { name: 'Archive' })[0]).toHaveAccessibleDescription('Payout run PR-204 failed, unread');
    await user.click(screen.getByRole('menuitem', { name: 'Accept' }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.click(title);
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it('gives an archived row\'s place to the next row, then the one before it, then the trigger', async () => {
    render(<Inbox />);
    const user = await open();
    const archive = (i: number) => { screen.getAllByRole('menuitem', { name: 'Archive' })[i].focus(); return user.keyboard('{Enter}'); };
    await archive(0);
    expect(document.activeElement).toHaveAccessibleName('Mira Kade invited you to CMP-88');
    await archive(1);
    expect(document.activeElement).toHaveAccessibleName('Mira Kade invited you to CMP-88');
    await archive(0);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Notifications' }));
  });

  it('keeps the keyboard in the panel when a row action takes its button or its row away', async () => {
    render(<Inbox />);
    const user = await open();
    screen.getByRole('menuitem', { name: 'Accept' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('menuitem', { name: 'Accept' })).toBeNull();
    expect(document.activeElement).toHaveAccessibleName('Mira Kade invited you to CMP-88');
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getAllByRole('menuitem', { name: 'Archive' })[1]);
  });

  it('gives a declined row\'s place to the next row', async () => {
    render(<Inbox />);
    const user = await open();
    screen.getByRole('menuitem', { name: 'Decline' }).focus();
    await user.keyboard('{Enter}');
    expect(document.activeElement).toHaveAccessibleName('Report March totals is ready');
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getAllByRole('menuitem', { name: 'Archive' })[1]);
  });
});

describe('an external row with parts (#970)', () => {
  it('keeps the external sign on its title link', async () => {
    const items = [{ label: 'Status page', value: 'status', href: 'https://status.example.com', external: true, onArchive: () => {} }];
    render(<Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Bell" items={items} onSelect={() => {}} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Notifications' }));
    const title = screen.getByRole('menuitem', { name: 'Status page, opens in a new tab' });
    expect(title).toHaveAttribute('target', '_blank');
    expect(title.closest('.has-parts')!.querySelector(':scope > .ui-dropdown__more svg')).not.toBeNull();
  });
});

it('opens a create action from the small menu head by its accessible name', async () => {
  const create = vi.fn();
  render(<Dropdown variant="menu" size="sm" ariaLabel="Saved views" triggerContent="Saved views"
    head={{ title: 'Saved views', actions: [{ label: 'Create view', icon: 'plus', closeOnClick: true, onClick: create }] }}
    items={[{ label: 'Recent', value: 'recent' }]} />);
  screen.getByRole('button', { name: 'Saved views' }).focus();
  await userEvent.keyboard('{ArrowDown}');
  const action = screen.getByRole('menuitem', { name: 'Create view' });
  expect(action).toHaveAttribute('title', 'Create view');
  expect(action).toHaveTextContent(/^$/);
  expect(action.querySelector('svg')).toBeInTheDocument();
  await userEvent.keyboard('{Enter}');
  expect(create).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: 'Saved views' })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Saved views' })).toHaveAttribute('aria-expanded', 'false');
});
