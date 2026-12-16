import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { KitWordsProvider, Tile, TileGrid } from './index';
import { composeStories } from '@storybook/react';
import * as stories from './Tile.stories';

afterEach(cleanup);

const { Group, On } = composeStories(stories);

it('is one button named by all its visible words, so a spoken name reaches it, and it opens a dialog', () => {
  render(<Tile glyph="bell" name="Payment reminders" line="Email a client before an invoice is due." onOpen={() => undefined} />);
  const tile = screen.getByRole('button', { name: 'Payment reminders Email a client before an invoice is due.' });
  expect(tile).not.toHaveAttribute('aria-label');
  expect(tile).not.toHaveAttribute('aria-labelledby');
  expect(tile).toHaveAttribute('aria-haspopup', 'dialog');
  expect(tile.querySelector('.ui-tile__glyph [aria-hidden="true"] svg')).not.toBeNull();
});

it('names an On tile with the kit word after its name, in the language of the kit words', () => {
  const { rerender } = render(<Tile glyph="bell" name="Payment reminders" line="Line." on onOpen={() => undefined} />);
  expect(screen.getByRole('button', { name: 'Payment reminders On Line.' }).querySelector('.ui-badge--success')).toHaveTextContent('On');
  rerender(<KitWordsProvider words={{ on: 'Вкл.' }}><Tile glyph="bell" name="Payment reminders" line="Line." on onOpen={() => undefined} /></KitWordsProvider>);
  expect(screen.getByRole('button', { name: 'Payment reminders Вкл. Line.' })).toBeInTheDocument();
});

it('calls onOpen once for a click, Enter and Space', async () => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  render(<Tile glyph="bell" name="Payment reminders" line="Line." onOpen={onOpen} />);
  const tile = screen.getByRole('button', { name: 'Payment reminders Line.' });
  await user.click(tile);
  expect(onOpen).toHaveBeenCalledTimes(1);
  await user.keyboard('{Enter}');
  expect(onOpen).toHaveBeenCalledTimes(2);
  await user.keyboard(' ');
  expect(onOpen).toHaveBeenCalledTimes(3);
});

it('disables a tile with a reason, shows the reason as its line and skips it on Tab', async () => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  render(<TileGrid>
    <Tile glyph="bell" name="Payment reminders" line="Line one." onOpen={() => undefined} />
    <Tile glyph="receipt" name="Receipt matching" line="Match each bank line." disabledReason="Connect a bank account first." onOpen={onOpen} />
    <Tile glyph="archive" name="Auto-archive" line="Line three." onOpen={() => undefined} />
  </TileGrid>);
  const blocked = screen.getByRole('button', { name: 'Receipt matching Connect a bank account first.' });
  expect(blocked).toBeDisabled();
    expect(blocked).not.toHaveTextContent('Match each bank line.');
  await user.click(blocked);
  expect(onOpen).not.toHaveBeenCalled();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Payment reminders Line one.' })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Auto-archive Line three.' })).toHaveFocus();
});

it('shows a tile with an empty reason as enabled, with its own line', () => {
  render(<Tile glyph="bell" name="Payment reminders" line="Line." disabledReason="" onOpen={() => undefined} />);
  expect(screen.getByRole('button', { name: 'Payment reminders Line.' })).toBeEnabled();
});

it('opens the setup from a tile, turns the rule on and gives the focus back to the tile', async () => {
  const user = userEvent.setup();
  render(<Group />);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Payment reminders Email a client before an invoice is due.' })).toHaveFocus();
  await user.keyboard('{Enter}');
  const dialog = await screen.findByRole('dialog', { name: 'Payment reminders' });
  await user.click(within(dialog).getByRole('button', { name: 'Turn on' }));
  expect(await screen.findByRole('button', { name: 'Payment reminders On Email a client before an invoice is due.' })).toHaveFocus();
});

it('closes the setup on Escape with the rule unchanged and the focus on its tile', async () => {
  const user = userEvent.setup();
  render(<On />);
  await user.click(screen.getByRole('button', { name: 'Payment reminders On Email a client before an invoice is due.' }));
  const dialog = await screen.findByRole('dialog', { name: 'Payment reminders' });
  expect(within(dialog).getByRole('button', { name: 'Turn off' })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.getByRole('button', { name: 'Payment reminders On Email a client before an invoice is due.' })).toHaveFocus();
});
