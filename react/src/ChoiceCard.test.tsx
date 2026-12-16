import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChoiceCard, ChoiceCards } from './ChoiceCard';
import { Badge } from './primitives/Badge';

afterEach(cleanup);

const facts = ['PDF, JPG and PNG files', 'Up to 50 files at one time', 'Read in about 1 minute'];

it('names each choice by its title and shows its picture, badge, facts and actions', () => {
  render(<ChoiceCards>
    <ChoiceCard title="Upload files" badge={<Badge variant="success">Ready now</Badge>} art="invoices" facts={facts}
      primary action={{ label: 'Upload' }} />
    <ChoiceCard title="Forward by email" facts={['No file limit']} action={{ label: 'Get the address' }}
      link={{ label: 'How it works', href: '/help/email' }} />
  </ChoiceCards>);
  const [upload, email] = screen.getAllByRole('article');
  expect(upload).toHaveAccessibleName('Upload files');
  expect(within(upload).getByRole('heading', { level: 2, name: 'Upload files' })).toBeInTheDocument();
  expect(within(upload).getByText('Ready now')).toHaveClass('ui-badge--success');
  expect(upload.querySelector('.ui-choice__art svg')).toHaveAttribute('aria-hidden', 'true');
  expect(within(upload).getAllByRole('listitem').map((item) => item.textContent)).toEqual(facts);
  expect(within(upload).getByRole('button', { name: 'Upload' })).toHaveClass('ui-btn--primary');
  expect(within(email).getByRole('button', { name: 'Get the address' })).toHaveClass('ui-btn--secondary');
  expect(within(email).getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '/help/email');
});

it('takes no Tab stop itself, and Tab reaches the actions in reading order', async () => {
  const user = userEvent.setup();
  render(<ChoiceCards>
    <ChoiceCard title="Upload files" primary action={{ label: 'Upload' }} />
    <ChoiceCard title="Forward by email" action={{ label: 'Get the address' }} link={{ label: 'How it works', href: '#how' }} />
  </ChoiceCards>);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Upload' })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Get the address' })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('link', { name: 'How it works' })).toHaveFocus();
  await user.tab({ shift: true });
  expect(screen.getByRole('button', { name: 'Get the address' })).toHaveFocus();
});

it('calls the callback of each action by click, Enter and Space', async () => {
  const user = userEvent.setup();
  const onUpload = vi.fn();
  const onLink = vi.fn();
  const onPlans = vi.fn();
  render(<ChoiceCards>
    <ChoiceCard title="Upload files" primary action={{ label: 'Upload', onSelect: onUpload }}
      link={{ label: 'How it works', href: '#how', onSelect: onLink }} />
    <ChoiceCard title="Forward by email" action={{ label: 'Get the address' }}
      blocked={{ reason: 'Email import is not in the Starter plan.', link: { label: 'See plans', href: '#plans', onSelect: onPlans } }} />
  </ChoiceCards>);
  await user.click(screen.getByRole('button', { name: 'Upload' }));
  screen.getByRole('button', { name: 'Upload' }).focus();
  await user.keyboard('{Enter}');
  await user.keyboard(' ');
  expect(onUpload).toHaveBeenCalledTimes(3);
  screen.getByRole('link', { name: 'How it works' }).focus();
  await user.keyboard('{Enter}');
  expect(onLink).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('link', { name: 'See plans' }));
  expect(onPlans).toHaveBeenCalledTimes(1);
});

it('keeps a disabled action from its callback', async () => {
  const user = userEvent.setup();
  const onInvite = vi.fn();
  render(<ChoiceCard title="Invite your accountant" action={{ label: 'Invite', onSelect: onInvite, disabled: true }} />);
  await user.click(screen.getByRole('button', { name: 'Invite' }));
  expect(onInvite).not.toHaveBeenCalled();
});

it('keeps a busy action named, in the Tab order and away from its callback until the work ends', async () => {
  const user = userEvent.setup();
  const onUpload = vi.fn();
  const { rerender } = render(<ChoiceCard title="Upload files" primary action={{ label: 'Upload', onSelect: onUpload, busy: true }} />);
  const upload = screen.getByRole('button', { name: 'Upload' });
  expect(upload).toHaveAttribute('aria-busy', 'true');
  expect(upload).toHaveAttribute('aria-disabled', 'true');
  await user.tab();
  expect(upload).toHaveFocus();
  await user.keyboard('{Enter} ');
  await user.click(upload);
  expect(onUpload).not.toHaveBeenCalled();
  rerender(<ChoiceCard title="Upload files" primary action={{ label: 'Upload', onSelect: onUpload }} />);
  expect(upload).not.toHaveAttribute('aria-busy');
  await user.click(upload);
  expect(onUpload).toHaveBeenCalledTimes(1);
});

it('shows the reason and its link in place of the actions when the reader has no access', () => {
  render(<ChoiceCard title="Forward by email" action={{ label: 'Get the address' }} link={{ label: 'How it works', href: '#how' }}
    blocked={{ reason: 'Email import is not in the Starter plan.', link: { label: 'See plans', href: '#plans' } }} />);
  expect(screen.getByText('Email import is not in the Starter plan.')).toHaveClass('ui-choice__reason');
  expect(screen.getByRole('link', { name: 'See plans' })).toHaveAttribute('href', '#plans');
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByRole('link', { name: 'How it works' })).toBeNull();
});

it('shows at most 3 facts, and no list, picture or action row when it has none', () => {
  const { container, rerender } = render(<ChoiceCard title="Upload files" facts={[...facts, 'A fourth fact']} />);
  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(facts);
  rerender(<ChoiceCard title="Northwind Trading" level={3} />);
  expect(screen.getByRole('heading', { level: 3, name: 'Northwind Trading' })).toBeInTheDocument();
  expect(screen.queryByRole('list')).toBeNull();
  expect(container.querySelector('.ui-choice__art, .ui-choice__end')).toBeNull();
});

it('hides a picture that the caller draws from assistive technology', () => {
  render(<ChoiceCard title="Northwind Trading" art={<span>NT</span>} />);
  expect(screen.getByText('NT').parentElement).toHaveAttribute('aria-hidden', 'true');
});
