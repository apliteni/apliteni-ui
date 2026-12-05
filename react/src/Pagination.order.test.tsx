// Where the parts of <Pagination> stand in its row, per kind (#877). The shape gate in
// Pagination.test.tsx holds the markup of each part.
import { render, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterEach } from 'vitest';
import { Pagination, type PaginationProps } from './Pagination';

afterEach(cleanup);

// #877: the steps strip reads as one group, the count and then its steps, and the rows select keeps
// the far end. The numbered and jump strips keep the rows select before their steps. This reads the
// markup order and the sheet's declarations; stories/pagination-steps.test.js measures the gap.
it('puts the glyph steps right after the count, and the rows select at the far end', () => {
  const order = (opts: PaginationProps) => {
    const { container, unmount } = render(<Pagination pageSize={50} pageSizes={[25, 50, 100]} total={4812} {...opts} />);
    const parts = [...container.querySelector('nav')!.children].map((el) => el.className.split(' ')[0]);
    unmount();
    return parts;
  };
  for (const page of [1, 24]) expect(order({ page })).toEqual(['ui-pager__status', 'ui-pager__steps', 'ui-pager__size']);
  expect(order({ page: 24, variant: 'numbered' })).toEqual(['ui-pager__status', 'ui-pager__size', 'ui-pager__steps']);
  const css = readFileSync(join(dirname(expect.getState().testPath!), '../../src/styles/pagination.css'), 'utf8');
  expect(css).toMatch(/\.ui-pager--steps \{ justify-content: flex-start; \}/);
  expect(css).toMatch(/\.ui-pager--steps \.ui-pager__status \{ margin-inline-end: 0; \}/);
  expect(css).toMatch(/\.ui-pager--steps \.ui-pager__size \{ margin-inline-start: auto; \}/);
  // On page 1 First holds its place hidden, so Previous and Next do not move when it shows.
  expect(css).toMatch(/\.ui-pager__step\[aria-hidden="true"\] \{ visibility: hidden;/);
  // #904: the count gives way on the one row. A long word breaks, with a hyphen where the engine
  // can hyphenate. This reads the declaration; stories/pagination-steps.test.js measures 320px, and
  // no gate reads a hyphen, because the test engine has no hyphenation dictionary.
  expect(css).toMatch(/\.ui-pager--steps \.ui-pager__status \{ min-width: 0; overflow-wrap: anywhere; hyphens: auto; \}/);
});
