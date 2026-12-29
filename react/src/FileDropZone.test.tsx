// Why: JSDOM lays nothing out and opens no system picker, so stories/file-drop-zone.test.js measures the zone at real sizes.
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, createEvent, within } from '@testing-library/react';
import { composeStories } from '@storybook/react';
import { FileDrop, type FileDropFile } from './FileDrop';
import * as stories from './FileDrop.stories';

const MB = 1024 * 1024;
const LIMITS = { accept: '.pdf,.png,.jpg,.jpeg', maxSize: 10 * MB, limit: 10, note: 'PDF, PNG or JPEG, up to 10 files of 10 MB each.' };
const ZONE_WORDS = { idleLabel: 'Drag files here or paste an image, or', dropLabel: 'Drop to add files' };
const pdf = (name: string, size = 1000) => new File([new Uint8Array(size)], name, { type: 'application/pdf' });
const sized = (name: string, type: string, size: number) => {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};
const done = (name: string): FileDropFile => ({ name, size: '240 KB', status: 'done' });
const uploading = (name: string, progress: number): FileDropFile => ({ name, size: '1.2 MB', status: 'uploading', progress });
const held = (count: number) => Array.from({ length: count }, (_, i) => done(`receipt-${i + 1}.pdf`));

const zone = () => document.querySelector('.ui-drop--zone .ui-file') as HTMLElement;
const picker = () => screen.getByLabelText('Choose files') as HTMLInputElement;
const choose = (input: HTMLInputElement, files: File[]) => {
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  fireEvent.change(input);
};
const errors = () => [...document.querySelectorAll('[role="alert"] .ui-field__error')].map(line => line.textContent);
const dragOver = (on: Element, files: File[] = []) => {
  const event = createEvent.dragOver(on);
  Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], files } });
  fireEvent(on, event);
  return event;
};
const drop = (on: Element, files: File[]) => fireEvent.drop(on, { dataTransfer: { types: ['Files'], files } });
const paste = (on: Element, files: File[]) => fireEvent.paste(on, { clipboardData: { files } });
const names = (call: File[]) => call.map(file => file.name);

describe('FileDrop with a list of files', () => {
  it('keeps the dashed zone above the list, with the limits once under it', () => {
    const { rerender } = render(<FileDrop {...LIMITS} {...ZONE_WORDS} files={[]} />);
    expect(zone()).toHaveTextContent('Drag files here or paste an image, or');
    expect(picker()).toHaveAttribute('multiple');
    expect(picker()).toHaveAccessibleDescription(LIMITS.note);
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getAllByText(LIMITS.note)).toHaveLength(1);
    rerender(<FileDrop {...LIMITS} {...ZONE_WORDS} files={held(3)} />);
    expect(zone()).toHaveTextContent('Drag files here');
    expect(zone().compareDocumentPosition(screen.getByRole('list')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('invents no zone invitation or drop words when the caller gives none', () => {
    render(<FileDrop files={[]} />);
    expect(zone().querySelector('.ui-file__idle')).toBeNull();
    expect(zone().querySelector('.ui-file__drop')).toBeNull();
    expect(picker()).toBeInTheDocument();
  });

  it('counts the files above the rows and names the uploads', () => {
    render(<FileDrop {...LIMITS} files={[...held(3), uploading('train-lisbon-porto.pdf', 70), uploading('parking.jpg', 10)]} />);
    const head = document.querySelector('.ui-file__head')!;
    expect(head.querySelector('.ui-file__count')).toHaveTextContent('5 of 10 files, 2 uploading');
    expect(head.compareDocumentPosition(screen.getByRole('list')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('takes several files from the picker and refuses each wrong type, size and duplicate with an error under the zone', () => {
    const onFiles = vi.fn();
    render(<FileDrop {...LIMITS} files={[done('hotel-invoice-lisbon.pdf')]} onFiles={onFiles} />);
    choose(picker(), [
      pdf('taxi-airport.pdf'),
      sized('receipts-november.zip', 'application/zip', MB),
      sized('conference-poster-scan.png', 'image/png', 14.2 * MB),
      pdf('hotel-invoice-lisbon.pdf'),
      sized('team-dinner.jpg', 'image/jpeg', 3 * MB),
    ]);
    expect(names(onFiles.mock.calls[0][0])).toEqual(['taxi-airport.pdf', 'team-dinner.jpg']);
    expect(errors()).toEqual([
      'receipts-november.zip is not an accepted type.',
      'conference-poster-scan.png is larger than the size limit.',
      'hotel-invoice-lisbon.pdf is already in the list.',
    ]);
    expect(picker()).toHaveAccessibleDescription(`${errors().join(' ')} ${LIMITS.note}`);
    expect(picker().value).toBe('');
  });

  it('refuses a second copy inside one choice and clears the errors at the next add', () => {
    const onFiles = vi.fn();
    render(<FileDrop {...LIMITS} files={[]} onFiles={onFiles} />);
    choose(picker(), [pdf('taxi-airport.pdf'), pdf('taxi-airport.pdf')]);
    expect(errors()).toEqual(['taxi-airport.pdf is already in the list.']);
    choose(picker(), [pdf('metro-pass.pdf')]);
    expect(errors()).toEqual([]);
    expect(screen.queryByRole('alert')).toBeNull();
  });

});

describe('the limit, the drag and the paste', () => {
  it('adds up to the limit and names each file over it in one line', () => {
    const onFiles = vi.fn();
    render(<FileDrop {...LIMITS} files={held(8)} onFiles={onFiles} />);
    drop(zone(), ['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf', 'e.pdf'].map(name => pdf(name)));
    expect(names(onFiles.mock.calls[0][0])).toEqual(['a.pdf', 'b.pdf']);
    expect(errors()).toEqual(['c.pdf, d.pdf and e.pdf were not added, because the limit is 10 files.']);
    drop(zone(), [pdf('e.pdf'), pdf('f.pdf'), pdf('g.pdf')]);
    expect(errors()).toEqual(['g.pdf was not added, because the limit is 10 files.']);
  });

  it('turns the zone off at the limit: it says why, offers no picker and takes no drop or paste', () => {
    const onFiles = vi.fn();
    render(<FileDrop {...LIMITS} files={held(10)} onFiles={onFiles} />);
    expect(zone()).toHaveTextContent('Limit reached Remove a file to add another.');
    expect(zone().querySelector('.ui-file__words')).toHaveAttribute('aria-hidden', 'true');
    expect(zone()).toHaveClass('is-disabled');
    expect(screen.queryByLabelText('Choose files')).toBeNull();
    expect(dragOver(screen.getAllByRole('listitem')[0]).defaultPrevented).toBe(false);
    expect(zone()).not.toHaveClass('is-dragging');
    drop(zone(), [pdf('late.pdf')]);
    paste(zone(), [sized('image.png', 'image/png', 1000)]);
    expect(onFiles).not.toHaveBeenCalled();
    expect(screen.getByText('10 of 10 files')).toBeInTheDocument();
  });

  it('changes only the edge and the words of the zone while a file is over the list, and keeps the rows', () => {
    render(<FileDrop {...LIMITS} {...ZONE_WORDS} files={held(3)} />);
    const row = screen.getAllByRole('listitem')[1];
    expect(dragOver(row).defaultPrevented).toBe(true);
    expect(zone()).toHaveClass('is-dragging');
    expect(zone().querySelector('.ui-file__drop')).toHaveTextContent('Drop to add files');
    expect(document.querySelector('.ui-drop__target')).toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    fireEvent.dragLeave(document.querySelector('.ui-drop--zone')!, { relatedTarget: document.body });
    expect(zone()).not.toHaveClass('is-dragging');
  });

  it('names a pasted image after the last pasted image in the list', () => {
    const onFiles = vi.fn();
    const { rerender } = render(<FileDrop {...LIMITS} files={[]} onFiles={onFiles} />);
    const event = paste(zone(), [sized('image.png', 'image/png', 1000)]);
    expect(event).toBe(false);
    expect(names(onFiles.mock.calls[0][0])).toEqual(['pasted-image-1.png']);
    rerender(<FileDrop {...LIMITS} files={[done('pasted-image-1.png')]} onFiles={onFiles} />);
    paste(zone(), [sized('image.png', 'image/png', 1000), sized('', 'image/png', 1000), pdf('scan.pdf')]);
    expect(names(onFiles.mock.calls[1][0])).toEqual(['pasted-image-2.png', 'pasted-image-3.png', 'scan.pdf']);
  });

  it('accepts nothing while disabled', () => {
    const onFiles = vi.fn();
    render(<FileDrop {...LIMITS} files={held(1)} onFiles={onFiles} onReplace={() => {}} disabled />);
    expect(dragOver(zone()).defaultPrevented).toBe(false);
    choose(picker(), [pdf('late.pdf')]);
    paste(zone(), [sized('image.png', 'image/png', 1000)]);
    expect(onFiles).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Replace' })).toBeDisabled();
  });
});

describe('the row actions in the list', () => {
  const rows = [done('taxi-airport.pdf'), uploading('hotel-invoice-lisbon.pdf', 70),
    { name: 'team-dinner.jpg', size: '3.4 MB', status: 'error' as const, error: 'Lost connection', retryable: true }];

  it('gives each row the actions of its state and reports the file', () => {
    const on = { onRemove: vi.fn(), onRetry: vi.fn(), onCancel: vi.fn(), onReplace: vi.fn() };
    render(<FileDrop {...LIMITS} files={rows} {...on} />);
    const [first, second, third] = screen.getAllByRole('listitem').map(item => within(item).getAllByRole('button').map(b => b.textContent));
    expect([first, second, third]).toEqual([['Replace', 'Remove'], ['Cancel'], ['Retry', 'Remove']]);
    fireEvent.click(within(screen.getAllByRole('listitem')[1]).getByRole('button', { name: 'Cancel' }));
    expect(on.onCancel).toHaveBeenCalledWith(rows[1]);
    expect(screen.getByRole('status')).toHaveTextContent('Upload of hotel-invoice-lisbon.pdf cancelled.');
    fireEvent.click(within(screen.getAllByRole('listitem')[2]).getByRole('button', { name: 'Retry' }));
    expect(on.onRetry).toHaveBeenCalledWith(rows[2]);
    fireEvent.click(within(screen.getAllByRole('listitem')[0]).getByRole('button', { name: 'Remove' }));
    expect(on.onRemove).toHaveBeenCalledWith(rows[0]);
  });

  it('opens the picker for one file on Replace and hands the new file for the old row', () => {
    const onReplace = vi.fn();
    render(<FileDrop {...LIMITS} files={rows} onReplace={onReplace} />);
    const replacer = document.querySelector('input[type="file"][hidden]') as HTMLInputElement;
    const click = vi.spyOn(replacer, 'click');
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }));
    expect(click).toHaveBeenCalled();
    expect(replacer).not.toHaveAttribute('multiple');
    expect(replacer.tabIndex).toBe(-1);
    const next = pdf('taxi-airport-corrected.pdf');
    choose(replacer, [next]);
    expect(onReplace).toHaveBeenCalledWith(rows[0], next);
    expect(screen.getByRole('status')).toHaveTextContent('taxi-airport-corrected.pdf replaces taxi-airport.pdf.');
  });

  it('refuses a replacement with a fault and keeps the old row', () => {
    const onReplace = vi.fn();
    render(<FileDrop {...LIMITS} files={rows} onReplace={onReplace} />);
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }));
    choose(document.querySelector('input[type="file"][hidden]') as HTMLInputElement, [pdf('hotel-invoice-lisbon.pdf')]);
    expect(onReplace).not.toHaveBeenCalled();
    expect(errors()).toEqual(['hotel-invoice-lisbon.pdf is already in the list.']);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('lets a replacement keep its own name and replaces at the limit', () => {
    const onReplace = vi.fn();
    render(<FileDrop {...LIMITS} files={held(10)} onReplace={onReplace} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Replace' })[0]);
    const same = pdf('receipt-1.pdf');
    choose(document.querySelector('input[type="file"][hidden]') as HTMLInputElement, [same]);
    expect(onReplace).toHaveBeenCalledWith(held(10)[0], same);
  });

  it('moves the focus to the next row after a remove, and to the picker after the last, when the app asks', () => {
    const files = held(3);
    const { rerender } = render(<FileDrop {...LIMITS} files={files} onRemove={() => {}} focusAfterAction />);
    fireEvent.click(within(screen.getAllByRole('listitem')[1]).getByRole('button', { name: 'Remove' }));
    rerender(<FileDrop {...LIMITS} files={[files[0], files[2]]} onRemove={() => {}} focusAfterAction />);
    expect(within(screen.getAllByRole('listitem')[1]).getAllByRole('button')[0]).toHaveFocus();
    fireEvent.click(within(screen.getAllByRole('listitem')[1]).getByRole('button', { name: 'Remove' }));
    rerender(<FileDrop {...LIMITS} files={[files[0]]} onRemove={() => {}} focusAfterAction />);
    expect(within(screen.getAllByRole('listitem')[0]).getAllByRole('button')[0]).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    rerender(<FileDrop {...LIMITS} files={[]} onRemove={() => {}} focusAfterAction />);
    expect(picker()).toHaveFocus();
  });

  it('moves the focus to the next row after a remove by default', () => {
    const files = held(3);
    const { rerender } = render(<FileDrop {...LIMITS} files={files} onRemove={() => {}} />);
    fireEvent.click(within(screen.getAllByRole('listitem')[1]).getByRole('button', { name: 'Remove' }));
    rerender(<FileDrop {...LIMITS} files={[files[0], files[2]]} onRemove={() => {}} />);
    expect(within(screen.getAllByRole('listitem')[1]).getAllByRole('button')[0]).toHaveFocus();
  });

  it('keeps the focus on the control the reader moved to when a removal lands late by default', () => {
    const files = held(3);
    const { rerender } = render(<FileDrop {...LIMITS} files={files} onRemove={() => {}} />);
    const remove = within(screen.getAllByRole('listitem')[1]).getByRole('button', { name: 'Remove' });
    remove.focus();
    fireEvent.click(remove);
    // The reader moves to another visible control before the removal lands.
    picker().focus();
    rerender(<FileDrop {...LIMITS} files={[files[0], files[2]]} onRemove={() => {}} />);
    expect(picker()).toHaveFocus();
  });

  it('leaves the focus alone when a new file array keeps the same rows by default', () => {
    const files = held(2);
    const { rerender } = render(<FileDrop {...LIMITS} files={files} onRemove={() => {}} />);
    const remove = within(screen.getAllByRole('listitem')[0]).getByRole('button', { name: 'Remove' });
    remove.focus();
    fireEvent.click(remove);
    rerender(<FileDrop {...LIMITS} files={held(2)} onRemove={() => {}} />);
    expect(within(screen.getAllByRole('listitem')[0]).getByRole('button', { name: 'Remove' })).toHaveFocus();
  });

  it('keeps the pending removal through an intermediate array update and refocuses when the row leaves by default', () => {
    const files = held(3);
    const { rerender } = render(<FileDrop {...LIMITS} files={files} onRemove={() => {}} />);
    const remove = within(screen.getAllByRole('listitem')[1]).getByRole('button', { name: 'Remove' });
    remove.focus();
    fireEvent.click(remove);
    // An intermediate upload re-renders the same rows with a new array before the removal lands.
    rerender(<FileDrop {...LIMITS} files={held(3)} onRemove={() => {}} />);
    expect(within(screen.getAllByRole('listitem')[1]).getByRole('button', { name: 'Remove' })).toHaveFocus();
    rerender(<FileDrop {...LIMITS} files={[files[0], files[2]]} onRemove={() => {}} />);
    expect(within(screen.getAllByRole('listitem')[1]).getAllByRole('button')[0]).toHaveFocus();
  });
});

describe('Remove all', () => {
  it('shows from 3 rows as the quiet destructive button', () => {
    const { rerender } = render(<FileDrop {...LIMITS} files={held(2)} onRemoveAll={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Remove all' })).toBeNull();
    rerender(<FileDrop {...LIMITS} files={held(3)} onRemoveAll={() => {}} />);
    expect(screen.getByRole('button', { name: 'Remove all' })).toHaveClass('ui-btn--ghost-danger');
  });

  it('asks first, names both actions, and removes only on the committing one', () => {
    const onRemoveAll = vi.fn();
    render(<FileDrop {...LIMITS} files={[...held(3), uploading('parking.jpg', 10)]} onRemoveAll={onRemoveAll} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove all' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Remove all 4 files?' });
    expect(dialog).toHaveAccessibleDescription('1 upload stops. You cannot undo this.');
    expect(within(dialog).getByRole('button', { name: 'Keep files' })).toHaveFocus();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep files' }));
    expect(onRemoveAll).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Remove all' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Remove all' }));
    expect(onRemoveAll).toHaveBeenCalledTimes(1);
  });
});

describe('the Undo of a remove in the live story', () => {
  const { ZoneLive } = composeStories(stories);
  const rowNames = () => [...document.querySelectorAll('.ui-file__rows .ui-drop__name')].map(name => name.getAttribute('title'));
  const toast = (title: string) => screen.getByText(title).closest('.ui-toast');
  const remove = (name: string) => fireEvent.click(within(screen.getByTitle(name).closest('li')!).getByRole('button', { name: 'Remove' }));

  it('puts the file back in its place, but not over the limit', () => {
    render(<ZoneLive />);
    remove('hotel-invoice-lisbon.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(rowNames()).toEqual(['taxi-airport-2026-11-03.pdf', 'hotel-invoice-lisbon.pdf', 'team-dinner.jpg']);
    remove('hotel-invoice-lisbon.pdf');
    choose(picker(), Array.from({ length: 8 }, (_, i) => pdf(`receipt-${i + 1}.pdf`)));
    const undos = screen.getAllByRole('button', { name: 'Undo' });
    fireEvent.click(undos[undos.length - 1]);
    expect(rowNames()).toHaveLength(10);
    expect(rowNames()).not.toContain('hotel-invoice-lisbon.pdf');
    expect(toast('hotel-invoice-lisbon.pdf was not added, because the limit is 10 files.')).toHaveAttribute('role', 'alert');
  });

  it('does not put back a file when a file with its name came in', () => {
    render(<ZoneLive />);
    remove('team-dinner.jpg');
    choose(picker(), [sized('team-dinner.jpg', 'image/jpeg', 3 * MB)]);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(rowNames().filter(name => name === 'team-dinner.jpg')).toHaveLength(1);
    expect(toast('team-dinner.jpg is already in the list.')).toHaveAttribute('role', 'alert');
  });
});
