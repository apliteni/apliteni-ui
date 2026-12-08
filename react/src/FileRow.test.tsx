// What this does not check: the row's paint and its cut at a narrow width. The FileDrop
// and FileField tests and the row height gate read those.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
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
});
