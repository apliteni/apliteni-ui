// What this does not check: the row's paint and its cut at a narrow width. The FileDrop
// and FileField tests and the row height gate read those.
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FileRow } from './FileRow';

const name = () => document.querySelector('.ui-drop__name') as HTMLElement;

describe('FileRow', () => {
  it('splits the name so the stem truncates and the extension never does', () => {
    render(<FileRow file={{ name: 'frankfurt-settlement-statement-2026-08.pdf' }} />);
    expect(name().querySelector('.ui-drop__stem')!.textContent)
      .toBe('frankfurt-settlement-statement-2026-08');
    expect(name().querySelector('.ui-drop__ext')!.textContent).toBe('.pdf');
    expect(name()).toHaveAttribute('title', 'frankfurt-settlement-statement-2026-08.pdf');
  });

  it('gives a name with no extension its whole self as the stem', () => {
    render(<FileRow file={{ name: 'statement' }} />);
    expect(name().querySelector('.ui-drop__stem')!.textContent).toBe('statement');
    expect(name().querySelector('.ui-drop__ext')!.textContent).toBe('');
  });

  it('offers Cancel on an upload, Replace on a done file and Remove as the quiet destructive button', () => {
    const on = { onRemove: vi.fn(), onCancel: vi.fn(), onReplace: vi.fn() };
    const { rerender } = render(<FileRow file={{ name: 'statement.pdf', status: 'uploading', progress: 40 }} {...on} />);
    const words = () => screen.getAllByRole('button').map(button => button.textContent);
    expect(words()).toEqual(['Cancel']);
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass('ui-btn--ghost', 'ui-btn--sm');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(on.onCancel).toHaveBeenCalled();
    rerender(<FileRow file={{ name: 'statement.pdf', status: 'done' }} {...on} />);
    expect(words()).toEqual(['Replace', 'Remove']);
    expect(screen.getByRole('button', { name: 'Remove' })).toHaveClass('ui-btn--ghost-danger', 'ui-btn--sm');
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }));
    expect(on.onReplace).toHaveBeenCalled();
    rerender(<FileRow file={{ name: 'statement.pdf', status: 'error', error: 'Larger than 10 MB' }} {...on} />);
    expect(words()).toEqual(['Remove']);
  });

  const LEAVES = [
    ['uploading', 'Cancel', 'done', 'Replace'],
    ['uploading', 'Cancel', 'error', 'Retry'],
    ['done', 'Replace', 'uploading', 'Cancel'],
    ['done', 'Remove', 'uploading', 'Cancel'],
    ['done', 'Replace', 'error', 'Retry'],
    ['error', 'Retry', 'uploading', 'Cancel'],
    ['error', 'Remove', 'uploading', 'Cancel'],
    ['error', 'Retry', 'done', 'Replace'],
  ] as const;

  it.each(LEAVES)('moves the focus from %s %s to the first action of the row when the status goes to %s and the app asks', (from, focused, to, first) => {
    const on = { onRemove: () => {}, onCancel: () => {}, onReplace: () => {}, onRetry: () => {}, focusAfterAction: true };
    const { rerender } = render(<FileRow file={{ name: 'statement.pdf', status: from, retryable: true }} {...on} />);
    screen.getByRole('button', { name: focused }).focus();
    rerender(<FileRow file={{ name: 'statement.pdf', status: to, retryable: true }} {...on} />);
    expect(screen.getByRole('button', { name: first })).toHaveFocus();
  });

  it.each(LEAVES)('moves the focus from %s %s to the first action of the row when the status goes to %s by default', (from, focused, to, first) => {
    const on = { onRemove: () => {}, onCancel: () => {}, onReplace: () => {}, onRetry: () => {} };
    const { rerender } = render(<FileRow file={{ name: 'statement.pdf', status: from, retryable: true }} {...on} />);
    screen.getByRole('button', { name: focused }).focus();
    rerender(<FileRow file={{ name: 'statement.pdf', status: to, retryable: true }} {...on} />);
    expect(screen.getByRole('button', { name: first })).toHaveFocus();
  });

  it.each(LEAVES)('leaves the focus out of the row when %s %s lost it before the status went to %s', (from, focused, to) => {
    const on = { onRemove: () => {}, onCancel: () => {}, onReplace: () => {}, onRetry: () => {} };
    const { rerender } = render(<FileRow file={{ name: 'statement.pdf', status: from, retryable: true }} {...on} />);
    screen.getByRole('button', { name: focused }).focus();
    screen.getByRole('button', { name: focused }).blur();
    rerender(<FileRow file={{ name: 'statement.pdf', status: to, retryable: true }} {...on} />);
    expect(document.body).toHaveFocus();
  });

  it('keeps Remove on an upload when the consumer offers no Cancel', () => {
    render(<FileRow file={{ name: 'statement.pdf', status: 'uploading' }} onRemove={() => {}} onReplace={() => {}} />);
    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Remove']);
  });

  it('names the file of its row in the description of each action', () => {
    render(<FileRow file={{ name: 'statement.pdf', status: 'done' }} onRemove={() => {}} onReplace={() => {}} />);
    for (const button of screen.getAllByRole('button')) expect(button).toHaveAccessibleDescription('statement.pdf');
  });
});
