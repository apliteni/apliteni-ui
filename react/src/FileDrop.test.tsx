// What this does not check: the system picker it opens, whether a screen reader
// speaks the progress bar or the alert, and the paint — the drop target's cover
// and the row's one accent are measured by the contrast and ring gates.
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, createEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FileDrop } from './FileDrop';

const readRepo = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

const file = (name = 'statement-2026-08.pdf') => new File(['demo'], name, { type: 'application/pdf' });

/** A drag that carries files, as the browser reports one. */
const withFiles = (files: File[] = []) => ({ dataTransfer: { types: ['Files'], files } });

/** A real dragover event, dispatched so its own defaultPrevented can be read. */
const dragOver = (on: HTMLElement, files: File[] = []) => {
  const event = createEvent.dragOver(on);
  Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], files } });
  fireEvent(on, event);
  return event;
};

const row = () => document.querySelector('.ui-drop') as HTMLElement;
const target = () => document.querySelector('.ui-drop__target');
/** The name is drawn in two spans so the stem can truncate and the tail cannot,
 *  so it is read back off the element rather than matched as one text node. */
const name = () => document.querySelector('.ui-drop__name') as HTMLElement;

describe('FileDrop at rest', () => {
  it('spends one row: the picker button and the accepted types, with no target', () => {
    render(<FileDrop note="PDF or CSV, up to 10 MB" />);
    expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument();
    expect(screen.getByText('PDF or CSV, up to 10 MB')).toBeInTheDocument();
    expect(target()).toBeNull();
    expect(document.querySelector('.ui-drop__bar')).toBeNull();
  });

  it('opens the picker from the button, so nothing needs dragging', () => {
    render(<FileDrop />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
    expect(click).toHaveBeenCalled();
  });

  it('reports a chosen file and clears the input, so the same file can be chosen again', () => {
    const onFile = vi.fn();
    render(<FileDrop onFile={onFile} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file()] } });
    expect(onFile).toHaveBeenCalledWith(expect.objectContaining({ name: 'statement-2026-08.pdf' }));
    expect(input.value).toBe('');
  });

  it('keeps the native input out of the tab order and the accessibility tree', () => {
    render(<FileDrop />);
    expect(document.querySelector('input[type="file"]')).toHaveAttribute('hidden');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});

describe('FileDrop while a file is over it', () => {
  it('paints the target on a drag carrying files and drops it again on leave', () => {
    render(<FileDrop />);
    fireEvent.dragOver(row(), withFiles());
    expect(target()).toHaveTextContent('Drop to upload');
    fireEvent.dragLeave(row(), { relatedTarget: document.body });
    expect(target()).toBeNull();
  });

  it('ignores a drag that carries no file, so selected text paints nothing', () => {
    render(<FileDrop />);
    fireEvent.dragOver(row(), { dataTransfer: { types: ['text/plain'], files: [] } });
    expect(target()).toBeNull();
  });

  it('reports the dropped file and clears the target', () => {
    const onFile = vi.fn();
    render(<FileDrop onFile={onFile} />);
    fireEvent.dragOver(row(), withFiles([file()]));
    fireEvent.drop(row(), withFiles([file()]));
    expect(onFile).toHaveBeenCalledWith(expect.objectContaining({ name: 'statement-2026-08.pdf' }));
    expect(target()).toBeNull();
  });

  it('lets a parent that owns the region drive the target', () => {
    const { rerender } = render(<FileDrop dragging={false} />);
    fireEvent.dragOver(row(), withFiles());
    expect(target()).toBeNull();
    rerender(<FileDrop dragging />);
    expect(target()).toHaveTextContent('Drop to upload');
  });

  it('covers the region it is given, and nothing wider', () => {
    render(<FileDrop dragging><p>Statements received</p></FileDrop>);
    expect(screen.getByText('Statements received')).toBeInTheDocument();
    expect(target()!.parentElement).toBe(row());
  });
});

describe('FileDrop once a file is in hand', () => {
  it('replaces the button with a two-line row: the name, the size and the track', () => {
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', size: '248 KB', status: 'uploading', progress: 40 }} />);
    expect(screen.queryByRole('button', { name: 'Upload' })).toBeNull();
    expect(name().textContent).toBe('statement-2026-08.pdf');
    expect(screen.getByText('Uploading 40% of 248 KB')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar.firstElementChild).toHaveStyle({ width: '40%' });
  });

  it('splits the name so the stem truncates and the extension never does', () => {
    render(<FileDrop file={{ name: 'frankfurt-settlement-statement-2026-08.pdf' }} />);
    expect(name().querySelector('.ui-drop__stem')!.textContent)
      .toBe('frankfurt-settlement-statement-2026-08');
    expect(name().querySelector('.ui-drop__ext')!.textContent).toBe('.pdf');
    expect(name()).toHaveAttribute('title', 'frankfurt-settlement-statement-2026-08.pdf');
  });

  it('gives a name with no extension its whole self as the stem', () => {
    render(<FileDrop file={{ name: 'statement' }} />);
    expect(name().querySelector('.ui-drop__stem')!.textContent).toBe('statement');
    expect(name().querySelector('.ui-drop__ext')!.textContent).toBe('');
  });

  // The one deviation option A takes from "name every status in words": while
  // the upload is measurable the word and the percent stand beside the track in
  // the second line, and the track names the file to a screen reader.
  it('writes the word and the percent beside the track, and names the track by the file', () => {
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', size: '248 KB', status: 'uploading', progress: 40 }} />);
    expect(screen.getByText('Uploading 40% of 248 KB')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAccessibleName('statement-2026-08.pdf');
  });

  it('takes the word from `state` when the consumer renames it', () => {
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', status: 'uploading', progress: 40, state: 'Scanning' }} />);
    expect(screen.getByText('Scanning 40%')).toBeInTheDocument();
  });

  it('treats a file given with no status as uploading, never as uploaded', () => {
    render(<FileDrop file={{ name: 'statement-2026-08.pdf' }} />);
    expect(screen.getByText('Uploading')).toBeInTheDocument();
    expect(screen.queryByText('Uploaded')).toBeNull();
  });

  it('gives an upload with no progress value a word and no bar', () => {
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', status: 'uploading', size: '248 KB' }} />);
    expect(screen.getByText('Uploading 248 KB')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  // JSDOM applies no stylesheet, so the half it can check is the markup: the
  // name stands over its second line, and the truncatable text carries its full
  // self in a title. The declarations that keep the two lines together and the
  // track and reason full-width are read from the sheet here, and the heights
  // are measured in a browser by stories/row-height.test.js.
  it('puts the name over its second line, with the full text in a title', () => {
    const { rerender } = render(<FileDrop file={{ name: 'statement-2026-08.pdf', size: '248 KB', status: 'uploading', progress: 40 }}
      onRemove={() => {}} />);
    const text = () => document.querySelector('.ui-drop__text') as HTMLElement;
    expect([...text().children].map((c) => c.className))
      .toEqual(['ui-drop__name', 'ui-drop__meta']);
    expect(name()).toHaveAttribute('title', 'statement-2026-08.pdf');
    rerender(<FileDrop file={{ name: 'statement-2026-08.pdf', size: '248 KB', status: 'done' }} onRemove={() => {}} />);
    expect(screen.getByText('248 KB')).toBeInTheDocument();
    // A refused file keeps its size on the second line and puts its reason on a
    // line of its own.
    rerender(<FileDrop file={{ name: 'a-very-long-statement-name-2026-08.pdf', size: '248 KB', status: 'error', error: 'Larger than 10 MB' }} />);
    expect(name()).toHaveAttribute('title', 'a-very-long-statement-name-2026-08.pdf');
    expect(screen.getByText('Larger than 10 MB')).toBeInTheDocument();
    expect(screen.getByText('248 KB')).toBeInTheDocument();
    expect(document.querySelector('.ui-drop__file')).toHaveClass('ui-drop__file--failed');

    const css = readRepo('../../src/styles/file-drop.css');
    const rule = (selector: string) => new RegExp(`(?:^|\\n)${selector.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';
    expect(rule('.ui-drop__file')).toMatch(/grid-template-columns:\s*40px minmax\(0, 1fr\) auto/);
    expect(rule('.ui-drop__bar')).toMatch(/grid-column:\s*2 \/ 4/);
    expect(rule('.ui-drop__error')).toMatch(/grid-column:\s*2 \/ 4/);
    expect(rule('.ui-drop__name')).toMatch(/font-weight:\s*var\(--weight-medium\)/);
    expect(rule('.ui-drop__stem')).toMatch(/text-overflow:\s*ellipsis/);
    expect(rule('.ui-drop__ext')).toMatch(/flex:\s*none/);
  });

  it('ends the name with its actions, at the size the resting row already uses', () => {
    const { rerender } = render(<FileDrop note="PDF or CSV, up to 10 MB" />);
    const resting = screen.getByRole('button', { name: 'Upload' }).className;
    rerender(<FileDrop file={{ name: 'statement-2026-08.pdf', status: 'error', error: 'Lost connection', retryable: true }}
      onRetry={() => {}} onRemove={() => {}} />);
    const actions = document.querySelector('.ui-drop__actions') as HTMLElement;
    // The actions sit in the row's third column, ending the name's line; a reason
    // that wraps goes on a line of its own under both.
    expect(actions.parentElement).toHaveClass('ui-drop__file');
    expect(actions.previousElementSibling).toHaveClass('ui-drop__text');
    // Both actions carry their word. `x` is on the kit's icon-only list for
    // close and dismiss, and taking a file off a row is neither, so remove is
    // the kit's small text button and nothing in the row is wordless.
    expect([...actions.children].map(c => c.textContent)).toEqual(['Retry', 'Remove']);
    expect(screen.getByRole('button', { name: 'Remove' })).not.toHaveClass('ui-btn--icon');
    expect(actions.querySelector('.ui-btn--icon')).toBeNull();
    // One control size across every state, so the row keeps its height when a
    // file arrives. The resting Upload button sets it.
    expect(resting).toContain('ui-btn--sm');
    for (const button of actions.querySelectorAll('.ui-btn')) {
      expect(button.className).toContain('ui-btn--sm');
    }
  });

  it('keeps the size of a failed file, and drops only the type tile on a narrow row', () => {
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', size: '248 KB', status: 'error', error: 'Larger than 10 MB' }} />);
    expect(document.querySelector('.ui-drop__file')).toHaveClass('ui-drop__file--failed');
    expect(name()).toBeVisible();
    // A refused file keeps its size: the second line still says what it held.
    expect(screen.getByText('248 KB')).toBeInTheDocument();

    // One query, on the row's own width: at 352px or less the type tile leaves
    // the row and the track and the reason take the whole row. A screen reader
    // still reads the size from the second line. The browser measures it in
    // stories/row-height.test.js.
    const css = readRepo('../../src/styles/file-drop.css');
    expect(/(?:^|\n)\.ui-drop__row\s*\{([^}]*)\}/.exec(css)?.[1]).toMatch(/container-type:\s*inline-size/);
    expect(css).toMatch(/@container\s*\(width <= 352px\)\s*\{\s*\.ui-drop__file/);
    expect(css).toMatch(/\.ui-drop__icon \{[^}]*display:\s*none/);
    expect(css).not.toMatch(/\.ui-drop__meta[^{]*\{[^}]*display:\s*none/);
  });

  it('shows a done file by its size only, and removes it on request', () => {
    const onRemove = vi.fn();
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', size: '248 KB', status: 'done' }} onRemove={onRemove} />);
    expect(screen.getByText('248 KB')).toBeInTheDocument();
    expect(screen.queryByText('Uploaded')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onRemove).toHaveBeenCalled();
  });

  it('keeps a failed file in the row, says what failed, and offers retry beside remove when a retry can fix it', () => {
    const onRetry = vi.fn();
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', status: 'error', error: 'Lost connection', retryable: true }}
      onRetry={onRetry} onRemove={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Lost connection');
    expect(name().textContent).toBe('statement-2026-08.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('offers only Remove for a failure a retry cannot fix, such as a too-large file', () => {
    const onRetry = vi.fn();
    const onRemove = vi.fn();
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', size: '14.2 MB', status: 'error', error: 'Larger than 10 MB' }}
      onRetry={onRetry} onRemove={onRemove} />);
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onRemove).toHaveBeenCalled();
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('marks a refused file with a glyph as well as the reason, so neither is colour alone', () => {
    const { rerender } = render(<FileDrop file={{ name: 'statement-2026-08.pdf', status: 'done' }} />);
    expect(document.querySelector('.ui-drop__state')).toBeNull();
    rerender(<FileDrop file={{ name: 'statement-2026-08.pdf', status: 'error', error: 'Larger than 10 MB' }} />);
    expect(document.querySelector('.ui-drop__error svg')).toBeInTheDocument();
  });

  it('offers only the actions the consumer handles', () => {
    render(<FileDrop file={{ name: 'statement-2026-08.pdf', status: 'error', error: 'Larger than 10 MB' }} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});

describe('a disabled FileDrop', () => {
  it('accepts nothing by drag or by picker and paints no target', () => {
    const onFile = vi.fn();
    render(<FileDrop disabled onFile={onFile} />);
    dragOver(row(), [file()]);
    expect(target()).toBeNull();
    fireEvent.drop(row(), withFiles([file()]));
    expect(onFile).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
    expect(row()).toHaveClass('is-disabled');
  });

  it('never tells the browser it is a drop target, so the cursor promises nothing', () => {
    const { rerender } = render(<FileDrop disabled />);
    expect(dragOver(row(), [file()]).defaultPrevented).toBe(false);
    rerender(<FileDrop />);
    expect(dragOver(row(), [file()]).defaultPrevented).toBe(true);
  });

  it('refuses the target even when a parent asks for it', () => {
    render(<FileDrop disabled dragging />);
    expect(target()).toBeNull();
  });
});

it('merges a caller class with the kit class instead of replacing it', () => {
  render(<FileDrop className="demo" />);
  expect(row()).toHaveClass('ui-drop', 'demo');
});

const area = () => document.querySelector('.ui-drop--area') as HTMLElement;

describe('FileDrop as the empty page\'s area', () => {
  it('draws the first-run block with one Upload button as the keyboard path', () => {
    render(<FileDrop title="Add your first invoices" note="PDF, PNG or JPEG." />);
    expect(area()).toHaveClass('ui-drop', 'ui-drop--area');
    expect(screen.getByText('Add your first invoices')).toBeInTheDocument();
    expect(screen.getByText('PDF, PNG or JPEG.')).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(area()).not.toHaveClass('is-dragging');
  });

  it('opens the picker once from the button and once from a click on the box', () => {
    render(<FileDrop title="Add" />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
    expect(click).toHaveBeenCalledTimes(1);
    fireEvent.click(area());
    expect(click).toHaveBeenCalledTimes(2);
  });

  it('takes every chosen file and clears the input', () => {
    const onFiles = vi.fn();
    render(<FileDrop title="Add" multiple onFiles={onFiles} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute('multiple');
    fireEvent.change(input, { target: { files: [file('a.pdf'), file('b.pdf')] } });
    expect(onFiles).toHaveBeenCalledWith([expect.objectContaining({ name: 'a.pdf' }), expect.objectContaining({ name: 'b.pdf' })]);
    expect(input.value).toBe('');
  });

  it('turns the edge to the accent while a file is over it and back on leave', () => {
    render(<FileDrop title="Add" />);
    fireEvent.dragOver(area(), withFiles());
    expect(area()).toHaveClass('is-dragging');
    fireEvent.dragLeave(area(), { relatedTarget: document.body });
    expect(area()).not.toHaveClass('is-dragging');
  });

  it('ignores a drag that carries no file', () => {
    render(<FileDrop title="Add" />);
    fireEvent.dragOver(area(), { dataTransfer: { types: ['text/plain'], files: [] } });
    expect(area()).not.toHaveClass('is-dragging');
  });

  it('takes the dropped files and tells the browser the drop is handled', () => {
    const onFiles = vi.fn();
    render(<FileDrop title="Add" multiple onFiles={onFiles} />);
    const event = createEvent.drop(area());
    Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], files: [file('a.pdf')] } });
    fireEvent(area(), event);
    expect(onFiles).toHaveBeenCalledWith([expect.objectContaining({ name: 'a.pdf' })]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('lets a parent drive the edge', () => {
    const { rerender } = render(<FileDrop title="Add" dragging={false} />);
    fireEvent.dragOver(area(), withFiles());
    expect(area()).not.toHaveClass('is-dragging');
    rerender(<FileDrop title="Add" dragging />);
    expect(area()).toHaveClass('is-dragging');
  });

  it('accepts nothing while disabled and never claims to be a drop target', () => {
    const onFiles = vi.fn();
    render(<FileDrop title="Add" multiple disabled onFiles={onFiles} />);
    expect(dragOver(area(), [file()]).defaultPrevented).toBe(false);
    fireEvent.drop(area(), withFiles([file()]));
    expect(onFiles).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
    expect(area()).not.toHaveClass('is-dragging');
  });

  it('calls each of onFile and onFiles when given, whether or not the drop is multiple', () => {
    for (const multiple of [false, true]) {
      const onFile = vi.fn();
      const onFiles = vi.fn();
      const { unmount } = render(<FileDrop title="Add" multiple={multiple} onFile={onFile} onFiles={onFiles} />);
      fireEvent.drop(area(), withFiles([file('a.pdf'), file('b.pdf')]));
      expect(onFile).toHaveBeenCalledTimes(1);
      expect(onFile).toHaveBeenCalledWith(expect.objectContaining({ name: 'a.pdf' }));
      expect(onFiles).toHaveBeenCalledTimes(1);
      expect(onFiles).toHaveBeenCalledWith([expect.objectContaining({ name: 'a.pdf' }), expect.objectContaining({ name: 'b.pdf' })]);
      unmount();
    }
  });

  it('takes a file through onFiles alone and through onFile alone', () => {
    const onFiles = vi.fn();
    const first = render(<FileDrop title="Add" onFiles={onFiles} />);
    fireEvent.drop(area(), withFiles([file('a.pdf')]));
    expect(onFiles).toHaveBeenCalledWith([expect.objectContaining({ name: 'a.pdf' })]);
    first.unmount();
    const onFile = vi.fn();
    render(<FileDrop title="Add" multiple onFile={onFile} />);
    fireEvent.drop(area(), withFiles([file('b.pdf')]));
    expect(onFile).toHaveBeenCalledWith(expect.objectContaining({ name: 'b.pdf' }));
  });

  it('stands in for the row and the children, so no second button or target shows', () => {
    render(<FileDrop title="Add" note="PDF." file={{ name: 'held.pdf' }}><p>Behind</p></FileDrop>);
    expect(document.querySelector('.ui-drop__row')).toBeNull();
    expect(screen.queryByText('Behind')).not.toBeInTheDocument();
    expect(screen.queryByText('held.pdf')).not.toBeInTheDocument();
    fireEvent.dragOver(area(), withFiles());
    expect(target()).toBeNull();
  });
});

describe('the page drop layer in the sheet', () => {
  // JSDOM lays nothing out, so the sheet is read for what must hold. The layer's drag logic
  // belongs to the page that uses it, and the page's own test drives that. That the layer
  // covers the content and that no row reads across the words is measured in a browser.
  const css = readRepo('../../src/styles/file-drop.css');
  const rule = /\.ui-drop--page\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';

  it('covers the page below the topbar and takes no pointer, so the drop lands on what is under it', () => {
    expect(rule).toMatch(/position:\s*fixed/);
    expect(rule).toMatch(/inset:\s*calc\(var\(--ui-app-band, 0px\) \+ var\(--ui-app-top, 0px\) \+ var\(--space-4\)\) var\(--space-4\) var\(--space-4\)/);
    expect(rule).toMatch(/pointer-events:\s*none/);
  });

  describe('its ground', () => {
    /* #458 records a slightly transparent, blurred ground for the table page. The sheet is read for the
     * three grounds: solid by default, translucent and blurred where the engine can blur, solid again for a
     * reader who asks for less transparency. JSDOM paints nothing, so the blur itself is measured in a browser,
     * and the words' contrast over the worst colour behind is stories/file-drop-ground.test.js. */
    const supports = /@supports\s*\(backdrop-filter:\s*blur\(1px\)\)\s*or\s*\(-webkit-backdrop-filter:\s*blur\(1px\)\)\s*\{\s*\.ui-drop--page\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    const reduced = /@media\s*\(prefers-reduced-transparency:\s*reduce\)\s*\{\s*\.ui-drop--page\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';

    it('is solid where nothing else is said, so an engine that cannot blur shows no page text across the words', () => {
      expect(rule).toMatch(/background:\s*var\(--bg\)\s*;/);
      expect(rule).not.toMatch(/color-mix|rgba|transparent|opacity|backdrop-filter/);
    });

    it('is slightly transparent and blurred from kit tokens where the engine can blur, with the prefixed property too', () => {
      expect(supports, 'the @supports branch is missing').not.toBe('');
      expect(supports).toMatch(/background:\s*color-mix\(in srgb, var\(--bg\) 80%, transparent\)\s*;/);
      expect(supports).toMatch(/(?<!-webkit-)backdrop-filter:\s*blur\(var\(--space-2\)\)\s*;/);
      expect(supports).toMatch(/-webkit-backdrop-filter:\s*blur\(var\(--space-2\)\)\s*;/);
    });

    it('goes back to the solid ground and no blur when the reader asks for less transparency, after the branch that blurs', () => {
      expect(reduced, 'the reduced-transparency rule is missing').not.toBe('');
      expect(reduced).toMatch(/background:\s*var\(--bg\)\s*;/);
      expect(reduced).toMatch(/(?<!-webkit-)backdrop-filter:\s*none\s*;/);
      expect(reduced).toMatch(/-webkit-backdrop-filter:\s*none\s*;/);
      expect(css.indexOf('prefers-reduced-transparency')).toBeGreaterThan(css.indexOf('@supports (backdrop-filter'));
    });

    it('leaves the blank page\'s area alone: no ground change on the area without the layer modifier', () => {
      const area = css.split('\n').filter((line) => /^\.ui-drop--area/.test(line)).join('\n');
      expect(area).not.toMatch(/backdrop-filter|color-mix|background/);
    });
  });

  it('takes its edge and radius from the area it enlarges', () => {
    expect(rule).not.toMatch(/border|radius/);
    expect(css).toMatch(/\.ui-drop--area\.is-dragging\s*\{\s*border-color:\s*var\(--accent\)/);
  });

  it('moves nothing in: no rise, no fade, no hidden state to leave behind', () => {
    const layer = css.slice(css.indexOf('.ui-drop--page'));
    expect(layer).not.toMatch(/transform|transition|visibility|opacity/);
  });

  describe('where the layer starts', () => {
    /* The real sheets go into the JSDOM document and the cascade hands the layer its band and topbar
     * offsets; the top inset is then summed from the values it got. JSDOM lays nothing out, so that the
     * browser paints the layer there is measured in a browser. */
    const sheets = ['../../src/tokens/tokens.css', '../../src/styles/layout.css', '../../src/styles/file-drop.css'].map(readRepo).join('\n');
    const top = (shell: string, sheet = sheets) => {
      const style = document.createElement('style');
      style.textContent = sheet;
      document.head.append(style);
      const host = document.createElement('div');
      host.className = shell;
      host.innerHTML = '<div class="ui-drop ui-drop--area ui-drop--page is-dragging"></div>';
      document.body.append(host);
      const cs = getComputedStyle(host.firstElementChild!);
      const block = /\.ui-drop--page\s*\{([^}]*)\}/.exec(sheet)?.[1] ?? '';
      const inset = /inset:\s*calc\((.*?)\)\s+var\(--space-4\)/.exec(block)?.[1] ?? '';
      expect(inset, 'the layer\'s top inset is no longer a sum of tokens').not.toBe('');
      const sum = inset.split('+').map((term) => {
        const [, name, fallback] = /var\((--[\w-]+)(?:,\s*([^)]+))?\)/.exec(term) ?? [];
        return Number.parseFloat(cs.getPropertyValue(name) || fallback || '0');
      }).reduce((a, b) => a + b, 0);
      host.remove();
      style.remove();
      return sum;
    };

    it('starts below the band in the topbar shell', () => {
      expect(top('ui-app ui-app--topbar')).toBe(52 + 16);
    });

    it('starts at the top, 16px in, in the rail-only shell, where no band is drawn', () => {
      expect(top('ui-app')).toBe(16);
    });

    it('gives the rail shell a 52px band when its phone bar is visible', () => {
      const layout = readRepo('../../src/styles/layout.css');
      const phone = /@media\s*\(max-width:\s*720px\)\s*\{([\s\S]*?)\n\}/.exec(layout)?.[1] ?? '';
      expect(phone).toMatch(/\.ui-app\s*\{[^}]*--ui-app-band:\s*52px\s*;/);
    });

    it('starts below the topbar of a page that carries one', () => {
      expect(top('ui-app-page')).toBe(52 + 16);
    });
  });
});
