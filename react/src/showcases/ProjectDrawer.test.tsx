import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectDrawer } from './ProjectDrawer';

const row = (no: string) => within(document.querySelector('main')!).getByText(no).closest('tr')!;
const link = (no: string) => within(row(no)).getByRole('link');
const drawer = (name: string) => screen.getByRole('dialog', { name });
const current = () => [...document.querySelectorAll('tbody tr[aria-current="true"]')].map((tr) => tr.querySelector('td')!.textContent);

afterEach(() => { vi.unstubAllGlobals(); });

describe('project drawer showcase', () => {
  it('marks the row of the open record while the drawer is open, and gives the focus back to its name after Escape', async () => {
    const user = userEvent.setup();
    render(<ProjectDrawer />);
    expect(current()).toEqual([]);
    await user.click(link('#117'));
    expect(drawer('Customer survey')).toBeInTheDocument();
    expect(current()).toEqual(['#117']);
    expect(row('#117')).toHaveClass('is-current');
    expect(within(drawer('Customer survey')).getByRole('button', { name: 'Copy link' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(current()).toEqual([]);
    expect(row('#117')).not.toHaveAttribute('class');
    expect(link('#117')).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens the record of defaultOpen with its row marked, and gives the focus to that row after the close', async () => {
    const user = userEvent.setup();
    render(<ProjectDrawer defaultOpen="p-118" />);
    const panel = drawer('Office move to the second floor');
    expect(current()).toEqual(['#118']);
    expect(within(panel).getByRole('button', { name: 'Copy link' })).toHaveFocus();
    await user.click(within(panel).getByRole('button', { name: 'Close' }));
    expect(current()).toEqual([]);
    expect(link('#118')).toHaveFocus();
  });

  it('keeps Send disabled until the comment has text, and sends it with a toast', async () => {
    const user = userEvent.setup();
    render(<ProjectDrawer />);
    await user.click(link('#120'));
    const panel = drawer('Website refresh');
    const send = within(panel).getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();
    await user.type(within(panel).getByRole('textbox', { name: 'New comment' }), '   ');
    expect(send).toBeDisabled();
    await user.type(within(panel).getByRole('textbox', { name: 'New comment' }), 'Looks good');
    await user.click(send);
    expect(await screen.findByText('Comment sent')).toBeInTheDocument();
    expect(current()).toEqual([]);
    expect(link('#120')).toHaveFocus();
  });

  it('narrows the list by the search field and the status filter', async () => {
    const user = userEvent.setup();
    render(<ProjectDrawer />);
    const rows = () => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.querySelector('td')!.textContent);
    expect(rows()).toHaveLength(28);
    await user.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'survey');
    expect(rows()).toEqual(['#117', '#103']);
    await user.clear(screen.getByRole('searchbox', { name: 'Search projects' }));
    await user.click(screen.getByRole('button', { name: /^Status/ }));
    await user.click(await screen.findByRole('option', { name: 'Late' }));
    expect(rows()).toEqual(['#119', '#115', '#111', '#107', '#103', '#99', '#95']);
  });

  it('copies the link of the open record, and says so when the copy fails', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(<ProjectDrawer defaultOpen="p-119" />);
    const copy = within(drawer('Yearly report')).getByRole('button', { name: 'Copy link' });
    await user.click(copy);
    expect(writeText).toHaveBeenCalledWith('https://example.com/projects/119');
    expect(await screen.findByText('Link copied')).toBeInTheDocument();
    await user.click(copy);
    expect(await screen.findByText('The link could not be copied')).toBeInTheDocument();
  });
});
