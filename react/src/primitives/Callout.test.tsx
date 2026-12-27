import type { ReactNode } from 'react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { act, fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import VANILLA from './callout.vanilla.json';
import { Callout, type CalloutVariant } from './Callout';
import { Button } from './Button';

// Vite rewrites a literal new URL(..., import.meta.url) into an asset URL, so the
// path goes through a variable, the way stories/lib/contrast.js reads the kit.
const readRepo = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

// The vanilla callout() and icon() markup for each case, frozen when #429 removed them.
function expectSameSubtree(root: Element, html: string, variant?: CalloutVariant) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const expected = template.content.firstElementChild!;
  expect(expected.hasAttribute('role')).toBe(false);
  // The only allowed difference is React's documented danger-root announcement.
  if (variant === 'danger') expected.setAttribute('role', 'alert');
  root = root.cloneNode(true) as Element;
  root.normalize();
  template.content.normalize();
  expect(root.isEqualNode(template.content.firstElementChild)).toBe(true);
}

it.each<CalloutVariant>(['neutral', 'info', 'success', 'warn', 'danger'])('matches the whole agreed vanilla subtree for %s and announces only danger', variant => {
  const { container } = render(<Callout variant={variant}><b>Incomplete.</b> Check the period.</Callout>);
  const root = container.firstElementChild!;
  expectSameSubtree(root, VANILLA.body[variant], variant);
  expect(root.getAttribute('role')).toBe(variant === 'danger' ? 'alert' : null);
  expect(root.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(root.querySelector('b')).toHaveTextContent('Incomplete.');
});

it('matches the unmodified vanilla default and permits an icon override', () => {
  const { container, rerender } = render(<Callout>Saved.</Callout>);
  expectSameSubtree(container.firstElementChild!, VANILLA.default);
  const defaultGlyph = container.querySelector('svg')!.innerHTML;
  rerender(<Callout icon="check">Saved.</Callout>);
  expect(container.querySelector('svg')!.innerHTML).not.toBe(defaultGlyph);
  expectSameSubtree(container.firstElementChild!, VANILLA.check);
});

it('keeps body links and action buttons in normal keyboard order', async () => {
  const user = userEvent.setup();
  const action = vi.fn();
  const { getByRole } = render(
    <Callout actions={<Button size="sm" onClick={action}>Review period</Button>}>
      <b>Incomplete.</b> Read the <a href="#period">period notes</a>.
    </Callout>,
  );
  await user.tab();
  expect(getByRole('link')).toHaveFocus();
  await user.tab();
  expect(getByRole('button', { name: 'Review period' })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(action).toHaveBeenCalledOnce();
});

it.each<[CalloutVariant, string]>([
  // The circled glyphs, since #453: a callout reports a state, and the bare check and
  // alert it used to ship named an action. Neutral and info keep the circled `info`.
  ['neutral', 'info'], ['info', 'info'], ['success', 'circleCheck'], ['warn', 'circleAlert'], ['danger', 'circleX'],
])('uses the %s tone glyph and shares vanilla actions markup', (variant, glyph) => {
  const { container } = render(
    <Callout variant={variant} actions={<button type="button">Review period</button>}>
      Read the <a href="#period">period notes</a>.
    </Callout>,
  );
  expectSameSubtree(container.firstElementChild!, VANILLA.actions[variant], variant);
  expectSameSubtree(container.querySelector('svg')!, VANILLA.glyph[glyph as keyof typeof VANILLA.glyph]);
});

it.each([
  ['unexpected root role', 'info', '.ui-callout', 'role', 'alert'],
  ['wrong danger role', 'danger', '.ui-callout', 'role', 'status'],
  ['missing danger role', 'danger', '.ui-callout', 'role', null],
  ['unexpected root attribute', 'danger', '.ui-callout', 'aria-live', 'polite'],
  ['unexpected descendant role', 'danger', '.ui-callout__body', 'role', 'alert'],
] as const)('rejects %s in the parity comparison', (_name, variant, selector, attribute, value) => {
  const { container } = render(<Callout variant={variant}>Saved.</Callout>);
  const element = container.querySelector(selector)!;
  if (value === null) element.removeAttribute(attribute);
  else element.setAttribute(attribute, value);
  expect(() => expectSameSubtree(container.firstElementChild!, VANILLA.saved[variant], variant)).toThrow();
});

function bannerPage(onDismiss = vi.fn(), title: ReactNode = 'Scheduled reports', focusAfterAction = false) {
  const view = render(
    <div>
      <Callout title={title} level={3} onDismiss={onDismiss} focusAfterAction={focusAfterAction} media={<svg data-testid="picture" />}
        actions={<Button size="sm">Schedule a report</Button>}>
        Send a report to your team each Monday.
      </Callout>
      <section tabIndex={-1} aria-label="Reports"><a href="#r1">Monthly revenue</a></section>
    </div>,
  );
  return { ...view, onDismiss, banner: view.container.querySelector('.ui-callout--banner') as HTMLElement };
}

function reduceMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), media: query }));
}

afterEach(() => vi.unstubAllGlobals());

it('draws a banner with a heading, text, one action, a picture and a close button, and no tone glyph', () => {
  const { banner, getByRole, getByTestId } = bannerPage();
  expect(getByRole('region', { name: 'Scheduled reports' })).toBe(banner);
  expect(getByRole('heading', { level: 3, name: 'Scheduled reports' })).toHaveClass('ui-card__title');
  expect(banner.querySelector('.ui-callout__text')).toHaveTextContent('Send a report to your team each Monday.');
  expect(banner.querySelector('.ui-callout__actions')).toContainElement(getByRole('button', { name: 'Schedule a report' }));
  expect(banner.querySelector('.ui-callout__media')).toContainElement(getByTestId('picture'));
  expect(getByRole('button', { name: 'Close' })).toHaveClass('ui-callout__close');
  expect(banner.querySelector('.ui-callout__icon')).toBeNull();
  expect(banner).not.toHaveAttribute('role');
});

it.each([undefined, '', false] as const)('keeps the plain callout when the title is %s', title => {
  const { container } = render(<Callout title={title}>Saved.</Callout>);
  expectSameSubtree(container.firstElementChild!, VANILLA.default);
});

it('draws no close button on a banner without onDismiss', () => {
  const { getByRole, queryByRole } = render(<Callout title="Scheduled reports">Send a report each Monday.</Callout>);
  expect(getByRole('region', { name: 'Scheduled reports' })).toHaveClass('ui-callout--banner');
  expect(queryByRole('button')).toBeNull();
});

it('removes the banner at once under reduced motion and moves the focus to the content after it', async () => {
  reduceMotion(true);
  const user = userEvent.setup();
  const { banner, onDismiss, getByRole } = bannerPage(undefined, undefined, true);
  await user.click(getByRole('button', { name: 'Close' }));
  expect(banner).not.toBeInTheDocument();
  expect(onDismiss).toHaveBeenCalledOnce();
  expect(getByRole('region', { name: 'Reports' })).toHaveFocus();
});

it('folds the banner, then removes it when its height transition ends', () => {
  reduceMotion(false);
  const { banner, onDismiss, getByRole } = bannerPage(undefined, undefined, true);
  fireEvent.click(getByRole('button', { name: 'Close' }));
  fireEvent.click(getByRole('button', { name: 'Close' }));
  expect(banner).toHaveClass('is-folding');
  expect(banner.style.height).toBe('0px');
  expect(onDismiss).not.toHaveBeenCalled();
  const opacityEnd = new Event('transitionend');
  Object.defineProperty(opacityEnd, 'propertyName', { value: 'opacity' });
  act(() => { banner.dispatchEvent(opacityEnd); });
  expect(banner).toBeInTheDocument();
  const heightEnd = new Event('transitionend');
  Object.defineProperty(heightEnd, 'propertyName', { value: 'height' });
  act(() => { banner.dispatchEvent(heightEnd); });
  expect(banner).not.toBeInTheDocument();
  expect(onDismiss).toHaveBeenCalledOnce();
  expect(getByRole('region', { name: 'Reports' })).toHaveFocus();
});

it('moves the focus to the first control after the banner when the next block takes no focus itself', async () => {
  reduceMotion(true);
  const user = userEvent.setup();
  const { getByRole } = render(
    <main>
      <div><Callout title="Scheduled reports" focusAfterAction onDismiss={() => {}}>Send a report each Monday.</Callout></div>
      <p>No reports yet.</p>
      <div><a href="#new">New report</a></div>
    </main>,
  );
  await user.click(getByRole('button', { name: 'Close' }));
  expect(getByRole('link', { name: 'New report' })).toHaveFocus();
});

it('moves the focus to the next block after closing the banner by default', async () => {
  reduceMotion(true);
  const user = userEvent.setup();
  const { banner, getByRole } = bannerPage();
  await user.click(getByRole('button', { name: 'Close' }));
  expect(banner).not.toBeInTheDocument();
  expect(getByRole('region', { name: 'Reports' })).toHaveFocus();
});

it('keeps the focus on a control the reader moved to while the banner folds by default', () => {
  reduceMotion(false);
  const { banner, getByRole } = bannerPage();
  const close = getByRole('button', { name: 'Close' });
  close.focus();
  fireEvent.click(close);
  expect(banner).toHaveClass('is-folding');
  // The reader moves to the next visible control while the banner folds.
  const link = getByRole('link', { name: 'Monthly revenue' });
  link.focus();
  const heightEnd = new Event('transitionend');
  Object.defineProperty(heightEnd, 'propertyName', { value: 'height' });
  act(() => { banner.dispatchEvent(heightEnd); });
  expect(banner).not.toBeInTheDocument();
  expect(link).toHaveFocus();
});

it('closes a banner with nothing to focus after it and leaves the focus on the page', async () => {
  reduceMotion(true);
  const user = userEvent.setup();
  const onDismiss = vi.fn();
  const { getByRole, queryByRole } = render(<Callout title="Scheduled reports" onDismiss={onDismiss}>Send a report each Monday.</Callout>);
  await user.click(getByRole('button', { name: 'Close' }));
  expect(queryByRole('region')).toBeNull();
  expect(onDismiss).toHaveBeenCalledOnce();
  expect(document.body).toHaveFocus();
});

it('drops its padding when it stands flush in a form pane', () => {
  const { container } = render(<Callout flush>Each row becomes one payout.</Callout>);
  expect(container.firstElementChild).toHaveClass('ui-callout--flush');
  const css = readRepo('../../../src/styles/callout.css');
  expect(css).toMatch(/\.ui-callout--flush \{ padding: 0; \}/);
});
