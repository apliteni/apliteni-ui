import { render, screen } from '@testing-library/react';
import { composeStories } from '@storybook/react';
import * as access from '../../stories/apps/Access.stories';
import * as landing from './Landing.stories';

const { Default: Access } = composeStories(access);
const { Default: Landing } = composeStories(landing);

it('the access page names its agents with general examples', () => {
  const { container } = render(<Access />);
  expect(screen.getByText('Report reader')).toBeInTheDocument();
  expect(container.textContent).not.toMatch(/\binvoice/i);
});

it('the landing page keeps no language card', () => {
  const { container } = render(<Landing />);
  expect(container.textContent).not.toMatch(/English & Russian/);
});

it('the landing page keeps no Apliteni product case', () => {
  const { container } = render(<Landing />);
  expect(container.textContent).not.toMatch(/\bApliteni\b/i);
  expect(container.textContent).not.toMatch(/phoenix/i);
  expect(container.textContent).not.toMatch(/superconnector/i);
  expect(container.textContent).not.toMatch(/strategy/i);
  expect(container.textContent).not.toMatch(/\bMCP\b/);
  expect(container.textContent).not.toMatch(/\bdeck\b/i);
  expect(container.textContent).toMatch(/Northwind/);
});
