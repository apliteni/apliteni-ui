import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { HeaderLine } from './CardLayouts.stories';

afterEach(cleanup);

// #987: the source half of stories/card-tools-matrix.test.js. The + button names itself aloud
// and on hover, and Hide folds the body of the header-line card away and brings it back.
const Story = (HeaderLine as { render: () => ReactElement }).render;

it('names the round + button aloud and on hover', () => {
  render(<Story />);
  const add = screen.getByRole('button', { name: 'Add account' });
  expect(add).toHaveAttribute('title', 'Add account');
  expect(add).toHaveClass('ui-btn--icon');
  expect(add.closest('.ui-card__head')).toHaveClass('ui-card__head--line');
});

it('folds the body away with Hide, and brings it back with Show', () => {
  render(<Story />);
  const body = screen.getByText('Connect a bank account to see your balance.');
  const hide = screen.getByRole('button', { name: 'Hide' });
  expect(hide).toHaveAttribute('aria-controls', body.id);
  expect(hide).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(hide);
  expect(body).not.toBeVisible();
  expect(body.previousElementSibling).toHaveClass('ui-card__head--line');
  const show = screen.getByRole('button', { name: 'Show' });
  expect(show).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(show);
  expect(body).toBeVisible();
  expect(screen.getByRole('button', { name: 'Hide' })).toHaveAttribute('aria-expanded', 'true');
});
