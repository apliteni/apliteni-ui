import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Repositories } from './Repositories';

const dialog = () => screen.getByRole('dialog', { name: 'Edit repositories' });
const fields = () => within(dialog()).queryAllByRole('textbox').map(field => (field as HTMLInputElement).value);
const page = () => screen.getAllByRole('main')[0];

it('ties every field to the list label and names each wordless Remove by its row', () => {
  render(<Repositories />);
  const group = within(dialog()).getByRole('group', { name: 'Repositories' });
  expect(within(group).getAllByRole('textbox')).toHaveLength(3);
  expect(within(group).getByRole('textbox', { name: 'Repository 2' })).toHaveValue('acme/api');
  const remove = within(group).getByRole('button', { name: 'Remove acme/web' });
  expect(remove).toHaveClass('ui-btn--icon');
  expect(remove).toHaveTextContent('');
  expect(page().querySelector('.ui-card')).toHaveClass('ui-card--rows-space');
});

it('adds an empty row, removes a row and saves only the filled rows', async () => {
  render(<Repositories />);
  await userEvent.click(within(dialog()).getByRole('button', { name: 'Add row' }));
  expect(fields()).toEqual(['acme/web', 'acme/api', 'acme/docs', '']);
  expect(within(dialog()).getByRole('button', { name: 'Remove repository 4' })).toBeInTheDocument();
  await userEvent.click(within(dialog()).getByRole('button', { name: 'Remove acme/api' }));
  expect(fields()).toEqual(['acme/web', 'acme/docs', '']);
  await userEvent.type(within(dialog()).getByRole('textbox', { name: 'Repository 3' }), ' acme/cli ');
  await userEvent.click(within(dialog()).getByRole('button', { name: 'Save' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(page()).toHaveTextContent(/acme\/webacme\/docsacme\/cli/);
});

it('drops the changes on Cancel and starts from the saved list again', async () => {
  render(<Repositories />);
  await userEvent.click(within(dialog()).getByRole('button', { name: 'Remove acme/web' }));
  await userEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
  expect(fields()).toEqual(['acme/web', 'acme/api', 'acme/docs']);
});

it('shows the empty state when the last row goes, and Save drops a blank row', async () => {
  render(<Repositories initial={['acme/web']} />);
  await userEvent.click(within(dialog()).getByRole('button', { name: 'Remove acme/web' }));
  expect(within(dialog()).getByText('No repositories')).toBeInTheDocument();
  expect(fields()).toEqual([]);
  await userEvent.click(within(dialog()).getByRole('button', { name: 'Add row' }));
  expect(fields()).toEqual(['']);
  await userEvent.click(within(dialog()).getByRole('button', { name: 'Save' }));
  const empty = within(page()).getByText('No repositories').closest('.ui-empty') as HTMLElement;
  expect(within(page()).getAllByRole('button', { name: 'Edit' })).toEqual([within(empty).getByRole('button', { name: 'Edit' })]);
  await userEvent.click(within(empty).getByRole('button', { name: 'Edit' }));
  expect(within(dialog()).getByText('No repositories')).toBeInTheDocument();
});
