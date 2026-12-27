import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, vi } from 'vitest';
import axe from 'axe-core';
import { Dropdown } from './Dropdown';
import { DatePicker } from './DatePicker';
import { Field, TextField, TextArea, SelectField, FileField, type FieldControlProps } from './Field';

// Vite rewrites a literal new URL(..., import.meta.url) into an asset URL, so the
// path goes through a variable, the way stories/lib/contrast.js reads the kit.
const readRepo = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

// IDs are read as their role, not their value; option selection is a DOM property in React.
function structure(root: Element) {
  const control = root.querySelector('input, textarea, select')!;
  const ids = new Map([[control.id, 'control'], [control.getAttribute('aria-describedby'), 'message']]);
  function node(el: Element): unknown {
    return {
      tag: el.tagName,
      attrs: Object.fromEntries(Array.from(el.attributes)
        .filter(attr => attr.name !== 'selected')
        .map(attr => [attr.name, ids.get(attr.value) ?? attr.value.trim()]).sort()),
      ...(el instanceof HTMLOptionElement ? { selected: el.selected } : {}),
      children: Array.from(el.childNodes).map(child => child instanceof Element ? node(child) : child.textContent),
    };
  }
  return node(root.firstElementChild!);
}

// Each field below was compared with the vanilla field() until #429 removed it. The
// structure both agreed on, down to every native attribute, is stored as a snapshot,
// written in the commit where the comparison last passed.
it.each([
  ['a text field', <TextField label="Name" hint="Help" required name="name" placeholder="Name" defaultValue="Demo" />],
  ['a text area', <TextArea label="Notes" hint="Help" required name="notes" placeholder="Notes" defaultValue="Draft" />],
  ['a select', <SelectField label="Currency" hint="Help" required name="currency" defaultValue="USD"><option value="EUR">EUR</option><option value="USD">USD</option></SelectField>],
  // A glyph name, not a node: the group is the kit's, down to the single span.
  ['a field with a glyph', <TextField label="Work email" type="email" hint="Help" required name="email" placeholder="you@example.com" defaultValue="name@example.com" icon="mail" />],
] as const)('keeps the complete field structure and native attributes the vanilla field agreed on: %s', (_name, field) => {
  const { container } = render(field);
  expect(structure(container)).toMatchSnapshot();
});

// An error joins the hint rather than replacing it: a hint often carries the
// consent or safety detail a reader needs precisely while deciding to retry.
// This checks markup and the computed description, not spoken output.
it('generates unique stable ids and adds a linked error beside the hint', () => {
  const { rerender } = render(<><TextField label="Name" hint="Help" required /><TextField label="Other" /></>);
  const control = screen.getByRole('textbox', { name: 'Name' });
  const id = control.id;
  expect(id).not.toBe(screen.getByLabelText('Other').id);
  expect(control).toBeRequired();
  expect(control).toHaveAccessibleDescription('Help');
  expect(document.querySelector('.ui-field__req')).toHaveAttribute('aria-hidden', 'true');
  rerender(<><TextField label="Name" hint="Help" error="Enter a name." required /><TextField label="Other" /></>);
  expect(control.id).toBe(id);
  expect(control).toHaveAttribute('aria-invalid', 'true');
  expect(control).toHaveAccessibleDescription('Enter a name. Help');
  expect(control.getAttribute('aria-describedby')).toBe(`${id}-error ${id}-hint`);
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a name.');
  expect(screen.getByText('Help')).toBeVisible();
  expect(document.querySelector('.ui-field__error svg')).not.toBeNull();
  // The error is the new thing, so it sits closest to the control.
  const field = control.closest('.ui-field');
  expect([...field!.children].map(node => node.className))
    .toEqual(['ui-field__label', 'ui-tap', 'ui-field__error', 'ui-field__hint']);
});

it('forwards native values, change events and number keyboard hints', async () => {
  const change = vi.fn();
  render(<><TextField label="Weight" type="number" unit="kg" onChange={change} /><TextArea label="Notes" defaultValue="Draft" /><SelectField label="Currency" defaultValue="USD"><option>EUR</option><option>USD</option></SelectField></>);
  const number = screen.getByLabelText('Weight');
  expect(number).toHaveAttribute('inputmode', 'decimal');
  expect(number).toHaveAccessibleDescription('kg');
  await userEvent.type(number, '12');
  expect(number).toHaveValue(12);
  expect(change).toHaveBeenCalled();
  expect(screen.getByLabelText('Notes')).toHaveValue('Draft');
  expect(screen.getByLabelText('Currency')).toHaveValue('USD');
});

it('reports every chosen file through the focusable native input and clears it', async () => {
  const onFiles = vi.fn();
  render(<FileField label="Attachment" hint="PDF, up to 5 MB." accept=".pdf" onFiles={onFiles} required />);
  const control = screen.getByLabelText(/Attachment/) as HTMLInputElement;
  const user = userEvent.setup();
  await user.tab(); expect(control).toHaveFocus();
  expect(control).toBeRequired();
  expect(control).toHaveAccessibleDescription('PDF, up to 5 MB.');
  const first = new File(['first'], 'first.pdf', { type: 'application/pdf' });
  const next = new File(['next'], 'next.pdf', { type: 'application/pdf' });
  await user.upload(control, first);
  expect(onFiles).toHaveBeenLastCalledWith([first]);
  expect(control.value).toBe('');
  await user.upload(control, next);
  expect(onFiles).toHaveBeenLastCalledWith([next]);
});

it('still hands the deprecated onFileChange the first chosen file', () => {
  const onFiles = vi.fn();
  const onFileChange = vi.fn();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const { container } = render(<FileField label="Attachment" onFiles={onFiles} onFileChange={onFileChange} />);
    const field = container.querySelector('.ui-file')!;
    const first = new File(['first'], 'first.pdf');
    const next = new File(['next'], 'next.pdf');
    fireEvent.drop(field, { dataTransfer: { files: [first, next] } });
    expect(onFiles).toHaveBeenCalledWith([first, next]);
    expect(onFileChange).toHaveBeenCalledWith(first);
  } finally { warn.mockRestore(); }
});

it('warns once per mounted field that still uses onFileChange, and never for one without it', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    render(<FileField label="One" onFileChange={() => {}} />);
    render(<FileField label="Two" onFileChange={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0][0]).toMatch(/onFileChange is deprecated/);
    render(<FileField label="Three" />);
    expect(warn).toHaveBeenCalledTimes(2);
  } finally { warn.mockRestore(); }
});

// JSDOM cannot open a system picker or supply a native DataTransfer.
it('handles drag feedback, drops every file, and ignores disabled drops', () => {
  const onFiles = vi.fn();
  const file = new File(['demo'], 'demo.pdf');
  const { container, rerender } = render(<FileField label="Attachment" onFiles={onFiles} />);
  const control = screen.getByLabelText('Attachment');
  const field = container.querySelector('.ui-file')!;
  fireEvent.dragOver(field); expect(field).toHaveClass('is-dragging');
  fireEvent.dragLeave(field); expect(field).not.toHaveClass('is-dragging');
  fireEvent.drop(field, { dataTransfer: { files: [file, new File([], 'second.pdf')] } });
  expect(onFiles).toHaveBeenCalledExactlyOnceWith([file, expect.objectContaining({ name: 'second.pdf' })]);
  rerender(<FileField label="Attachment" disabled onFiles={onFiles} />);
  fireEvent.dragOver(field); expect(field).not.toHaveClass('is-dragging');
  fireEvent.drop(field, { dataTransfer: { files: [file] } });
  expect(onFiles).toHaveBeenCalledTimes(1);
  expect(control).toBeDisabled();
});

it('has no axe violations across the field variants', async () => {
  const { container } = render(<><TextField label="Name" required error="Enter a name." /><TextArea label="Notes" hint="Optional" /><SelectField label="Currency"><option>EUR</option></SelectField><FileField label="Attachment" hint="PDF, up to 5 MB." /></>);
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});

it('names a text area by ariaLabel in place of a visible label, and keeps its hint and error', async () => {
  const { container } = render(<TextArea ariaLabel="Message" placeholder="Message" hint="Attach up to 5 files." error="Write a message." required />);
  const box = screen.getByRole('textbox', { name: 'Message' });
  expect(container.querySelector('label')).toBeNull();
  expect(box).toBeRequired();
  expect(box).toHaveAttribute('aria-invalid', 'true');
  expect(box).toHaveAccessibleDescription('Write a message. Attach up to 5 files.');
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
  cleanup();
  render(<><TextArea ariaLabel="Message" aria-label="Notes" /><TextArea ariaLabel="Reply" aria-label={undefined} /><TextArea label="Notes" aria-label="Comment" /></>);
  expect(screen.getAllByRole('textbox').map(box => box.getAttribute('aria-label'))).toEqual(['Message', 'Reply', 'Comment']);
});

it('drops the drag state when its native form resets', () => {
  const { container } = render(<form><FileField label="Attachment" /><button type="reset">Reset</button></form>);
  const field = container.querySelector('.ui-file')!;
  fireEvent.dragOver(field); expect(field).toHaveClass('is-dragging');
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(field).not.toHaveClass('is-dragging');
});

it('lists the files the consumer holds, with a count and a remove-all', () => {
  const onRemoveAll = vi.fn();
  const files = [
    { name: 'brand-guide.pdf', kind: 'document' as const, status: 'done' as const, size: '1.2 MB' },
    { name: 'poster-final.png', kind: 'image' as const, status: 'uploading' as const, progress: 30, size: '3.4 MB' },
  ];
  render(<FileField label="Work samples" files={files} limit={10} onRemoveAll={onRemoveAll} />);
  expect(screen.getByText('2 of 10 files, 1 uploading')).toBeInTheDocument();
  expect(document.querySelector('.ui-drop__name')!.textContent).toBe('brand-guide.pdf');
  expect(document.querySelector('.ui-drop__name')!).toHaveAttribute('title', 'brand-guide.pdf');
  expect(screen.getByText('1.2 MB')).toBeInTheDocument();
  expect(screen.getByText('Uploading 30% of 3.4 MB')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Remove all' }));
  expect(onRemoveAll).toHaveBeenCalled();
  // No picker while the list is shown: the consumer decides when it is empty again.
  expect(document.querySelector('input[type="file"]')).toBeNull();
});

it('gives a refused row its retry and remove when the consumer marks the failure retryable', () => {
  const onRetry = vi.fn();
  const onRemove = vi.fn();
  const failed = { name: 'poster-final.png', kind: 'image' as const, status: 'error' as const, size: '3.4 MB', error: 'Lost connection', retryable: true };
  render(<FileField label="Work samples" files={[failed]} onRetry={onRetry} onRemove={onRemove} />);
  expect(screen.getByText('1 files')).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Lost connection');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(onRetry).toHaveBeenCalledWith(failed);
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(onRemove).toHaveBeenCalledWith(failed);
});

it('names the file list and Remove all after the field label, and binds the label only to a live input', () => {
  const files = [{ name: 'brand-guide.pdf', kind: 'document' as const, status: 'done' as const, size: '1.2 MB' }];
  const { rerender } = render(<FileField label="Work samples" files={files} onRemoveAll={() => {}} />);
  expect(screen.getByRole('list', { name: 'Work samples' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Remove all' })).toHaveAccessibleDescription('Work samples');
  expect(screen.getByText('Work samples')).not.toHaveAttribute('for');
  rerender(<FileField label="Work samples" files={[]} />);
  expect(screen.getByLabelText('Work samples', { selector: 'input' })).toHaveAttribute('type', 'file');
});

it('offers only Remove for a refused file the consumer did not mark retryable', () => {
  const onRetry = vi.fn();
  const onRemove = vi.fn();
  const tooLarge = { name: 'poster-final.png', kind: 'image' as const, status: 'error' as const, size: '14.2 MB', error: 'Larger than 10 MB' };
  render(<FileField label="Work samples" files={[tooLarge]} onRetry={onRetry} onRemove={onRemove} />);
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(onRemove).toHaveBeenCalledWith(tooLarge);
  expect(onRetry).not.toHaveBeenCalled();
});

it('keeps the compact field short, worded as one file, and single-select', () => {
  const { container } = render(<FileField label="CV" compact />);
  expect(screen.getByText('Drag a file here')).toBeInTheDocument();
  expect(screen.getByText('Choose a file')).toBeInTheDocument();
  expect(screen.getByText('Drop to replace')).toBeInTheDocument();
  expect(container.querySelector('input[type="file"]')).not.toHaveAttribute('multiple');
});

it('keeps error text escaped and preserves disabled field attributes', () => {
  render(<TextField label="Name" hint="Hidden" error={'Use <plain> text & "quotes".'} placeholder="Name" defaultValue="Demo" disabled />);
  expect(screen.getByRole('textbox')).toBeDisabled();
  expect(screen.getByRole('textbox')).toHaveValue('Demo');
  expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Use <plain> text & "quotes". Hidden');
  expect(screen.getByRole('alert')).toHaveTextContent('Use <plain> text & "quotes".');
  expect(screen.getByRole('alert').querySelector('plain')).toBeNull();
  expect(screen.getByText('Hidden')).toBeVisible();
});

// Native events and associations in JSDOM; browser paint and password managers are not covered.
it('supports password and search with decorative artwork, refs and native submission', async () => {
  const ref = { current: null as HTMLInputElement | null };
  const change = vi.fn();
  const { container } = render(<form><TextField ref={ref} label="Password" type="password" name="password" autoComplete="current-password" icon="lock" required hint="Use your password." />
    <TextField label="Search" type="search" name="q" onChange={change} icon="search" />
  </form>);
  const password = screen.getByLabelText(/^Password/);
  expect(ref.current).toBe(password);
  expect(password).toHaveAttribute('type', 'password');
  expect(password).toHaveAttribute('autocomplete', 'current-password');
  expect(password).toHaveAccessibleDescription('Use your password.');
  const slot = container.querySelector('.ui-input-group__icon')!;
  expect(slot.children).toHaveLength(1);
  expect(slot.firstElementChild!.tagName).toBe('svg');
  expect(slot.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  await userEvent.type(password, 'demo-password');
  await userEvent.type(screen.getByRole('searchbox'), 'invoice');
  expect(change).toHaveBeenCalled();
  expect(new FormData(container.querySelector('form')!).get('q')).toBe('invoice');
  expect(new FormData(container.querySelector('form')!).get('password')).toBe('demo-password');
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});

// A field action is one named glyph at the end of the field. #979
it('shows and hides a password with the eye, and names it by the verb and the field', async () => {
  const { container } = render(<TextField label="Password" type="password" action="reveal" defaultValue="harbor-lamp" />);
  const field = screen.getByLabelText('Password');
  const show = screen.getByRole('button', { name: 'Show password' });
  expect(show).toHaveAttribute('title', 'Show password');
  expect(show).toHaveAttribute('aria-controls', field.id);
  expect(container.querySelector('.ui-input-action')!.lastElementChild).toBe(show);
  await userEvent.click(show);
  expect(field).toHaveAttribute('type', 'text');
  await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(field).toHaveAttribute('type', 'password');
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});

it('clears a field with the cross, which shows only while the field holds text', async () => {
  const change = vi.fn();
  render(<TextField label="Recipient" action="clear" focusAfterAction onChange={change} />);
  const field = screen.getByLabelText('Recipient');
  expect(screen.queryByRole('button')).toBeNull();
  await userEvent.type(field, 'Northwind');
  await userEvent.click(screen.getByRole('button', { name: 'Clear recipient' }));
  expect(field).toHaveValue('');
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ target: field }));
  expect(document.activeElement).toBe(field);
  expect(screen.queryByRole('button')).toBeNull();
});

// A clear takes its mark away, so the field that replaces it takes the focus back.
it('moves the focus to the field after a clear by default', async () => {
  render(<TextField label="Recipient" action="clear" defaultValue="Northwind" />);
  const field = screen.getByLabelText('Recipient');
  await userEvent.click(screen.getByRole('button', { name: 'Clear recipient' }));
  expect(field).toHaveValue('');
  expect(field).toHaveFocus();
});

// A controlled field that keeps its value keeps the cross, and the cross keeps the focus.
it('keeps the focus on the clear mark when a controlled field keeps its value by default', async () => {
  render(<TextField label="Recipient" action="clear" value="Northwind" onChange={() => {}} />);
  const clear = screen.getByRole('button', { name: 'Clear recipient' });
  await userEvent.click(clear);
  expect(screen.getByLabelText('Recipient')).toHaveValue('Northwind');
  expect(clear).toHaveFocus();
});

// A blur to the page with the cross still there is a deliberate move: the field leaves it alone.
it('does not steal the focus after a blur to the page when the cross stays by default', () => {
  const { rerender } = render(<TextField label="Recipient" action="clear" value="Northwind" onChange={() => {}} />);
  const field = screen.getByLabelText('Recipient');
  const clear = screen.getByRole('button', { name: 'Clear recipient' });
  clear.focus();
  clear.blur();
  rerender(<TextField label="Recipient" action="clear" value="Northwind" onChange={() => {}} />);
  expect(field).not.toHaveFocus();
  expect(screen.getByRole('button', { name: 'Clear recipient' })).toBeInTheDocument();
});

// Reveal and copy stay on their mark by default, and move to the field with focusAfterAction.
it('keeps the focus on the reveal mark by default, and moves it to the field with focusAfterAction', async () => {
  const { unmount } = render(<TextField label="Password" type="password" action="reveal" defaultValue="harbor-lamp" />);
  await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password')).not.toHaveFocus();
  unmount();
  render(<TextField label="Password" type="password" action="reveal" focusAfterAction defaultValue="harbor-lamp" />);
  await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password')).toHaveFocus();
});

it('keeps the focus on the copy mark by default, and moves it to the field with focusAfterAction', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
  const { unmount } = render(<TextField label="Payment link" action="copy" defaultValue="pay.example.test/demo-1042" readOnly />);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy payment link' })); });
  expect(screen.getByLabelText('Payment link')).not.toHaveFocus();
  unmount();
  render(<TextField label="Payment link" action="copy" focusAfterAction defaultValue="pay.example.test/demo-1042" readOnly />);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy payment link' })); });
  expect(screen.getByLabelText('Payment link')).toHaveFocus();
});

it('brings the cross back when the form resets to a default value', async () => {
  const { container } = render(<form><TextField label="Recipient" action="clear" defaultValue="Northwind" /></form>);
  await userEvent.click(screen.getByRole('button', { name: 'Clear recipient' }));
  expect(screen.queryByRole('button')).toBeNull();
  fireEvent.reset(container.querySelector('form')!);
  expect(await screen.findByRole('button', { name: 'Clear recipient' })).toBeInTheDocument();
});

it('copies the value, shows a check for 2 seconds and says Copied, or says Copy failed', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
  vi.useFakeTimers();
  try {
    const { container } = render(<TextField label="Payment link" action="copy" defaultValue="pay.example.test/demo-1042" readOnly />);
    const copy = screen.getByRole('button', { name: 'Copy payment link' });
    await act(async () => { fireEvent.click(copy); });
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    expect(writeText).toHaveBeenCalledWith('pay.example.test/demo-1042');
    expect(copy).toHaveAccessibleName('Copy payment link');
    expect(container.querySelector('.ui-glyph-action svg path')!.getAttribute('d')).toBe('M20 6L9 17l-5-5');
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByRole('status').textContent).toBe('');
    writeText.mockRejectedValueOnce(new Error('denied'));
    await act(async () => { fireEvent.click(copy); });
    expect(screen.getByRole('status')).toHaveTextContent('Copy failed');
  } finally {
    vi.useRealTimers();
  }
});

it('turns a field action off with the field, and gives a field with a unit none', () => {
  render(<><TextField label="Password" type="password" action="reveal" disabled />
    <TextField label="Recipient" action="clear" defaultValue="Northwind" disabled />
    <TextField label="Weight" type="number" unit="kg" action="copy" /></>);
  expect(screen.getByRole('button', { name: 'Show password' })).toBeDisabled();
  expect(screen.getAllByRole('button')).toHaveLength(1);
});

it('keeps adorned controls disabled and preserves errors, hints and numeric units', () => {
  const { container } = render(<TextField label="Weight" type="number" unit="kg" icon="cube" hint="Packed weight." error="Enter a positive weight." disabled />);
  expect(screen.getByLabelText('Weight')).toBeDisabled();
  expect(screen.getByLabelText('Weight')).toHaveAccessibleDescription('Enter a positive weight. Packed weight. kg');
  expect(screen.getByLabelText('Weight')).toHaveAttribute('aria-invalid', 'true');
  expect(container.querySelector('.ui-input-group__icon svg')).not.toBeNull();
  expect(container.querySelector('.ui-input-group__icon')!.children).toHaveLength(1);
});

// JSDOM draws no text, so this holds the markup, the description and the measured room.
// The browser gates measure where the text lands.
it('draws a short text before or after the value, and the control describes it', async () => {
  const { container } = render(<><TextField label="Amount" before="EUR" defaultValue="1,240.00" hint="Before tax." />
    <TextField label="Rent" after="per month" action="clear" defaultValue="900" />
    <TextField label="Weight" type="number" unit="kg" defaultValue={12} /></>);
  const amount = screen.getByLabelText('Amount');
  expect(amount).toHaveAccessibleDescription('Before tax. EUR');
  expect(amount.previousElementSibling).toHaveClass('ui-input-addon__before');
  expect(amount.parentElement!.style.getPropertyValue('--ui-addon-before')).toBe('3ch');
  const rent = screen.getByLabelText('Rent');
  expect(rent).toHaveAccessibleDescription('per month');
  expect(rent.nextElementSibling).toHaveClass('ui-input-addon__after');
  // The text after the value takes the end of the field, so the clear cross does not show.
  expect(screen.queryByRole('button')).toBeNull();
  // A number field's unit is the same text after the value.
  const weight = screen.getByLabelText('Weight');
  expect(weight.parentElement!.className).toBe(rent.parentElement!.className);
  expect(weight.nextElementSibling).toHaveClass('ui-input-addon__after');
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});

it('puts a leading glyph first, then the text before the value, and keeps the copy glyph', () => {
  const { container } = render(<TextField label="Website" icon="link" before="https://" action="copy" defaultValue="example.test" readOnly />);
  const group = container.querySelector('.ui-input-group')!;
  expect(group).toHaveClass('ui-input-addon', 'ui-input-action');
  expect([...group.children].map(node => node.className))
    .toEqual(['ui-input-group__icon', 'ui-input-addon__before', 'ui-input ', 'ui-glyph-action', 'ui-sr']);
  expect(screen.getByRole('button', { name: 'Copy website' })).toBeInTheDocument();
});

it('replaces the first room with the drawn width of the text', () => {
  const observed: Element[] = [];
  let measure = () => {};
  vi.stubGlobal('ResizeObserver', class { constructor(callback: () => void) { measure = callback; } observe(node: Element) { observed.push(node); } disconnect() {} });
  const { container } = render(<TextField label="Amount" before="$" after="per hour" />);
  const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return { width: this.textContent === '$' ? 8.5 : 54 } as DOMRect;
  });
  try {
    const group = container.querySelector<HTMLElement>('.ui-input-addon')!;
    expect(observed.map(node => node.textContent)).toEqual(['$', 'per hour']);
    act(() => measure());
    expect(group.style.getPropertyValue('--ui-addon-before')).toBe('8.5px');
    expect(group.style.getPropertyValue('--ui-addon-after')).toBe('54px');
  } finally {
    rect.mockRestore();
  }
});

it('keeps the value 8px from the text on both sides, across the field border', () => {
  const css = readRepo('./Field.css');
  expect(css).toContain('.ui-input-addon__before { inset-inline-start: calc(var(--ui-addon-start, 15px) + 1px); }');
  expect(css).toContain('.ui-input-addon__after { inset-inline-end: 15px; }');
  expect(css).toContain('.ui-input-addon > .ui-input:has(~ .ui-input-addon__after) { padding-inline-end: calc(14px + var(--ui-addon-after, 0px) + var(--space-2)); }');
});

it('wires composed controls with stable unique ids and clears resolved errors', async () => {
  const compose = (error?: string) => <><Field label="Due date" required hint="Use the delivery date." error={error}>{props => <input {...props} type="date" className="ui-input" />}</Field>
    <Field label="Other date" id="other-date">{props => <input {...props} type="date" />}</Field></>;
  const { rerender, container } = render(compose('Choose a date.'));
  const control = screen.getByLabelText(/^Due date/);
  const id = control.id;
  expect(id).not.toBe('other-date');
  expect(control).toBeRequired();
  expect(control).toHaveAccessibleDescription('Choose a date. Use the delivery date.');
  expect(control).toHaveAttribute('aria-invalid', 'true');
  rerender(compose());
  expect(control.id).toBe(id);
  expect(control).not.toHaveAttribute('aria-invalid');
  expect(control).toHaveAccessibleDescription('Use the delivery date.');
  expect(screen.queryByRole('alert')).toBeNull();
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});

// JSDOM applies no stylesheet and knows no UA pseudo-element, so this checks the
// two things that make the suppression reach: the sheet React ships carries one
// such rule, and its selector matches the element TextField actually renders.
// Whether Chromium then honours it is a browser fact, measured in a screenshot.
it('suppresses the browser clear button on the search fields it renders', () => {
  const inputCss = readRepo('../../src/styles/input.css');
  const rules = [...inputCss.matchAll(/([^{}]*::-webkit-search-cancel-button)\s*\{([^}]*)\}/g)];
  expect(rules).toHaveLength(1);
  const [, selector, body] = rules[0];
  expect(body).toMatch(/appearance:\s*none/);

  // The selector has to reach the real element, not a hand-written one.
  const { container } = render(<TextField label="Search components" type="search" icon="search" />);
  const control = container.querySelector('input')!;
  expect(control.matches(selector.trim().replace('::-webkit-search-cancel-button', ''))).toBe(true);

  // Without the rule nothing else in the sheet refuses that button, so this gate
  // is holding the fix up rather than restating a second copy of it.
  expect(inputCss.replace(rules[0][0], '')).not.toMatch(/search-cancel-button/);
});

// The shape a consumer spreads. That the published .d.ts names these attributes
// rather than an internal helper is held by the source check below.
it('publishes the control attributes a consumer spreads, by name', () => {
  const control: FieldControlProps = { id: 'due', 'aria-describedby': 'due-hint', 'aria-invalid': true, required: true };
  expect(Object.keys(control).sort()).toEqual(['aria-describedby', 'aria-invalid', 'id', 'required']);
  // id is the only attribute the frame always supplies.
  const minimal: FieldControlProps = { id: 'due' };
  expect(minimal.id).toBe('due');

  // And the frame really hands over exactly these, nothing wider.
  let handed: FieldControlProps | undefined;
  render(<Field label="Due date" hint="Use the delivery date." error="Choose a date." required>
    {props => { handed = props; return <input {...props} type="date" className="ui-input" />; }}
  </Field>);
  expect(Object.keys(handed!).sort()).toEqual(['aria-describedby', 'aria-invalid', 'id', 'required']);
});

it('declares the published control type without naming the internal helper', () => {
  const source = readRepo('./Field.tsx');
  const declaration = source.match(/export type FieldControlProps = \{[^}]*\}/);
  expect(declaration).not.toBeNull();
  // A derived alias is what leaked `wiring` into react/dist/index.d.ts.
  expect(declaration![0]).not.toMatch(/ReturnType</);
  for (const attribute of ["id: string", "'aria-describedby'?: string", "'aria-invalid'?: true", 'required?: boolean']) {
    expect(declaration![0]).toContain(attribute);
  }
  // wiring stays private, so its signature has to name the published type rather
  // than have one inferred and re-exported through FieldControlProps.
  expect(source).toMatch(/function wiring\([^)]*\): Omit<FieldControlProps, 'required'>/);
});

// A Dropdown is not a form element: its id sits on an outer div, and Field's label
// points there. These read the trigger, which is the control a reader lands on.
const OWNERS = [{ label: 'Avery Example', value: 'avery' }, { label: 'Jordan Example', value: 'jordan' }];
const owner = (props: { hint?: string; error?: string }) => render(
  <Field label="Owner" {...props}>{control => <Dropdown {...control} variant="select" items={OWNERS} value="Avery Example" />}</Field>);

// A DatePicker takes the same wiring from Field as a Dropdown. #835
const due = (props: { hint?: string; error?: string }) => render(
  <Field label="Owner" {...props}>{control => <DatePicker {...control} mode="day" today="2026-11-20" defaultValue="2026-11-20" />}</Field>);

it.each([['Dropdown', owner], ['DatePicker', due]] as const)('links a %s trigger to the field error and marks it invalid', (_, mount) => {
  const { container } = mount({ error: 'That option is no longer available.' });
  const trigger = screen.getByRole('button', { name: /Owner/ });
  const error = container.querySelector('.ui-field__error')!;
  expect(trigger.getAttribute('aria-describedby')).toBe(error.id);
  expect(trigger).toHaveAttribute('aria-invalid', 'true');
  expect(trigger).toHaveAccessibleDescription('That option is no longer available.');
});

it('describes a Dropdown trigger by the error and then the hint, as Field orders them', () => {
  const { container } = owner({ error: 'Choose another.', hint: 'Who answers for this.' });
  const trigger = screen.getByRole('button', { name: /Owner/ });
  expect(trigger.getAttribute('aria-describedby')).toBe(
    `${container.querySelector('.ui-field__error')!.id} ${container.querySelector('.ui-field__hint')!.id}`);
  expect(trigger).toHaveAccessibleDescription('Choose another. Who answers for this.');
});

it.each([['Dropdown', owner], ['DatePicker', due]] as const)('describes a %s trigger by the hint alone and leaves aria-invalid off without an error', (_, mount) => {
  mount({ hint: 'Who answers for this.' });
  const trigger = screen.getByRole('button', { name: /Owner/ });
  expect(trigger).toHaveAccessibleDescription('Who answers for this.');
  expect(trigger).not.toHaveAttribute('aria-invalid');
  cleanup();
  mount({});
  expect(screen.getByRole('button', { name: /Owner/ })).not.toHaveAttribute('aria-describedby');
  expect(screen.getByRole('button', { name: /Owner/ })).not.toHaveAttribute('aria-invalid');
});

it('names a Dropdown trigger by the field label and then its value, and keeps the trigger\'s own aria', () => {
  const { container } = owner({});
  const trigger = screen.getByRole('button');
  expect(trigger).toHaveAccessibleName('Owner Avery Example');
  expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  // The id the consumer passed sits on the trigger, so the label's `for` points at it.
  expect(trigger.id).toBe(container.querySelector('label')!.htmlFor);
  expect(container.querySelector('.ui-dropdown')).not.toHaveAttribute('id');
});

it('moves the focus to a Dropdown trigger when the label is clicked', async () => {
  const user = userEvent.setup();
  const { container } = owner({});
  const trigger = screen.getByRole('button', { name: 'Owner Avery Example' });
  const label = container.querySelector('label')!;
  expect(label.htmlFor).toBe(trigger.id);
  await user.click(label);
  expect(trigger).toHaveFocus();
});

it('names the panel of a Dropdown in a Field by the label unless it has its own ariaLabel', () => {
  const { container } = owner({});
  const panel = container.querySelector('[data-dropdown-panel]')!;
  expect(panel.getAttribute('aria-labelledby')).toBe(container.querySelector('label')!.id);
  expect(panel).not.toHaveAttribute('aria-label');
  cleanup();
  const own = render(<Field label="Owner">{control => <Dropdown {...control} variant="select" items={OWNERS} ariaLabel="Owners" />}</Field>);
  const named = own.container.querySelector('[data-dropdown-panel]')!;
  expect(named).toHaveAttribute('aria-label', 'Owners');
  expect(named).not.toHaveAttribute('aria-labelledby');
});

it('leaves a Dropdown outside a Field, or with another id, named by its own value', () => {
  const { container } = render(<>
    <Dropdown variant="select" items={OWNERS} value="Avery Example" id="solo" />
    <Field label="Owner">{() => <Dropdown variant="select" items={OWNERS} value="Jordan Example" />}</Field>
  </>);
  for (const name of ['Avery Example', 'Jordan Example']) {
    const trigger = screen.getByRole('button', { name });
    expect(trigger).not.toHaveAttribute('aria-labelledby');
    expect(trigger).not.toHaveAttribute('aria-describedby');
    expect(trigger).not.toHaveAttribute('aria-invalid');
  }
  // The explicit id of a Dropdown outside a Field stays on its outer div, not the trigger.
  expect(container.querySelector('.ui-dropdown')!.id).toBe('solo');
  expect(screen.getByRole('button', { name: 'Avery Example' }).id).toBe('');
});

it('forwards aria-describedby and aria-invalid on a Dropdown that sits in no Field', () => {
  render(<><p id="why">Because.</p><Dropdown variant="select" items={OWNERS} value="Avery Example" aria-describedby="why" aria-invalid="true" /></>);
  const trigger = screen.getByRole('button');
  expect(trigger).toHaveAccessibleDescription('Because.');
  expect(trigger).toHaveAttribute('aria-invalid', 'true');
});

it('keeps an explicit ariaLabel on an icon-only Dropdown inside a Field', () => {
  render(<Field label="Owner">{control => <Dropdown {...control} triggerContent={<span aria-hidden="true">+</span>} ariaLabel="Pick an owner" items={OWNERS} />}</Field>);
  expect(screen.getByRole('button')).toHaveAccessibleName('Pick an owner');
});

it('marks a field that fills its column, and the sheet grows its select and its dropdown', () => {
  const { container } = render(<>
    <SelectField label="Role" fill><option>Editor</option></SelectField>
    <Field label="Start date" fill>{control => <DatePicker {...control} mode="day" />}</Field>
  </>);
  for (const field of container.querySelectorAll('.ui-field')) {
    expect(field).toHaveClass('ui-field--fill');
  }
  expect(readRepo('../../src/styles/input.css')).toMatch(/\.ui-field--fill > \.ui-tap:has\(> \.ui-select\),\n\.ui-field--fill > \.ui-tap > \.ui-select \{ width: 100%; \}/);
  expect(readRepo('../../src/styles/dropdown.css')).toMatch(/\.ui-field--fill > \.ui-dropdown \{ display: grid; grid-template-columns: minmax\(0, 1fr\); \}/);
  // The chevron reaches the trigger's end only when the fill rule stands after the base
  // trigger rule of equal weight, so the value takes the free room instead.
  const sheet = readRepo('../../src/styles/dropdown.css');
  const base = sheet.indexOf('.ui-field > .ui-dropdown > .ui-dropdown__trigger {\n  grid-area: 1 / 1;');
  const fill = sheet.indexOf('.ui-field--fill > .ui-dropdown > .ui-dropdown__trigger { grid-template-columns: minmax(0, 1fr) max-content; }');
  expect(base).toBeGreaterThan(-1);
  expect(fill).toBeGreaterThan(base);
});
