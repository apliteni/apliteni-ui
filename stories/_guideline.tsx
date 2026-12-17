// The shape of a rule: AGENTS.md#the-guidelines-collection
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Badge } from '../react/src/primitives/Badge';
import { Button } from '../react/src/primitives/Button';
import { Icon } from '../react/src/primitives/Icon';
import '../react/src/Modal.css';
import { icon } from '@apliteni/apliteni-ui';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { GROUND_CSS, PAGE_CSS, SPEC_CSS, mono } from './guidelines/_layout.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { withSpecimens } from './guidelines/_markdown.js';

/* The React guidelinePage(): the same sheets, the same ground and the same rule
 * block, with React kit parts as the specimens. The prose still comes from
 * guidelines/*.md through loadGuideline(), and mono() still marks it up, so the
 * text and its code marks cannot drift from the vanilla page while both exist. */

export type GuidelineRule = {
  id: string; imperative: string; instruction?: string; why?: string; except?: string;
  doCaption?: string; dontCaption?: string; unmet?: { issue: number; note: string };
};
/** `above` is a control that sets the state of both pictures, drawn above the pair.
 *  `exception` is the picture of the rule's Except, drawn under its text. */
export type Specimen = { id: string; do?: () => ReactNode; dont?: () => ReactNode; above?: () => ReactNode; exception?: () => ReactNode };

/** Specimens are pictures of a state: a control that would change it does nothing. */
export const noop = () => {};

/** Trusted markup from this repository, such as a drawn sparkline, with no box of its own.
 *  `block` holds block markup, which a span must not. */
export const Raw = ({ html, block = false }: { html: string; block?: boolean }) => block
  ? <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />
  : <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;

/* A notice drawn in place, as a picture. The React Toast only raises live notices
 * in its corner, and a specimen sits in the page flow and must not announce
 * itself, so a page draws one with the kit's classes. `glyph` is free so a
 * don't can show a notice the kit would not draw. */
// The glyph each tone draws, as Toast.tsx draws it; react/src/guidelines.test.tsx holds the two in step.
export const TONE_GLYPH = { success: 'circleCheck', danger: 'circleX', warn: 'circleAlert', info: 'info', neutral: 'bolt' };
// `left` draws the timed action's ring, still, with that part of the time left, as Toast.tsx draws it.
export const NoticePicture = ({ tone = 'neutral', glyph, title, text, action, left, close = true }: {
  tone?: keyof typeof TONE_GLYPH; glyph?: string; title: string; text?: string; action?: string; left?: number; close?: boolean;
}) => <div className={`ui-toast ui-toast--${tone} ui-toast--soft`} role="status" aria-live="polite">
  <span className="ui-toast__icon"><Raw html={icon(glyph ?? TONE_GLYPH[tone])} /></span>
  <div className="ui-toast__body">
    <div className="ui-toast__title">{title}</div>
    {text && <div className="ui-toast__text">{text}</div>}
  </div>
  {action && <button type="button" className={`ui-toast__action${left === undefined ? '' : ' ui-toast__action--timed'}`}>
    {left !== undefined && <svg className="ui-toast__ring" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <circle className="ui-toast__ring-track" cx="8" cy="8" r="7" />
      <circle className="ui-toast__ring-arc" cx="8" cy="8" r="7" pathLength="100" style={{ strokeDashoffset: (left - 1) * 100 }} />
    </svg>}
    {action}
  </button>}
  {close && <button type="button" className="ui-toast__close" aria-label="Dismiss"><Raw html={icon('x')} /></button>}
</div>;

/* A confirm drawn in place, as a picture of the React Confirm: the Modal's head,
 * body and foot with the same parts. The live one is a portal over a scrim that
 * owns the page, so a page with three of them draws them instead. */
export const ConfirmPicture = ({ title, body, children, cancelLabel, confirmLabel, confirmVariant = 'danger', size = 'lg' }: {
  title: string; body?: string; children?: ReactNode; cancelLabel?: string; confirmLabel?: string;
  confirmVariant?: 'danger' | 'primary'; size?: 'sm' | 'lg';
}) => <div className={size === 'sm' ? 'rx-modal rx-modal--sm' : 'rx-modal'} role="group" aria-label={title}>
  <div className="rx-modal__head">
    <h2 className="rx-modal__title">{title}</h2>
    <Button variant="ghost" size="sm" iconOnly icon="x" aria-label="Close" />
  </div>
  {(body || children) && <div className="rx-modal__body">{body && <p>{body}</p>}{children}</div>}
  {(cancelLabel || confirmLabel) && <div className="rx-modal__foot">
    {cancelLabel && <Button variant="ghost">{cancelLabel}</Button>}
    {confirmLabel && <Button variant={confirmVariant}>{confirmLabel}</Button>}
  </div>}
</div>;

/* A drawer drawn in place, as a picture of the React Drawer: the same markup,
 * open, with no portal, no trap and no inert page, inside a frame the page sizes.
 * A body that scrolls is a keyboard stop with a name, so End and the arrows scroll
 * it. A body that fits is no stop: a stop that scrolls nothing leads nowhere. Which
 * bodies scroll changes with the width, so the body is read again on each resize. */
export const DrawerPicture = ({ title, status, actions, footer, side = 'right', size = 'md', children }: {
  title: string; status?: ReactNode; actions?: ReactNode; footer?: ReactNode; side?: 'left' | 'right'; size?: 'sm' | 'md'; children?: ReactNode;
}) => {
  const body = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useLayoutEffect(() => {
    const box = body.current!;
    const read = () => setScrolls(box.scrollHeight > box.clientHeight || box.scrollWidth > box.clientWidth);
    const observer = new ResizeObserver(read);
    observer.observe(box);
    for (const child of box.children) observer.observe(child);
    read();
    return () => observer.disconnect();
  }, []);
  return <div className={`ui-drawer ui-drawer--${side} ui-drawer--${size} is-open`}>
    <div className="ui-drawer__scrim" />
    <div className="ui-drawer__panel" role="group" aria-label={title}>
      <header className="ui-drawer__header">
        <div className="ui-drawer__lead">
          <h2 className="ui-drawer__title">{title}</h2>
          {status && <span className="ui-drawer__status">{status}</span>}
        </div>
        {actions && <div className="ui-drawer__actions">{actions}</div>}
        <button type="button" className="ui-drawer__close" aria-label="Close"><Icon name="x" /></button>
      </header>
      <div className="ui-drawer__body" ref={body}
        {...(scrolls ? { tabIndex: 0, role: 'group', 'aria-label': `${title}, body` } : {})}>{children}</div>
      {footer && <footer className="ui-drawer__footer">{footer}</footer>}
    </div>
  </div>;
};

/* A search field with words already in it, as a reader leaves it. An open
 * Dropdown starts every open from the whole list and takes the focus, so the words
 * are typed after the first paint and the focus is let go again: a page of rules
 * must not open on a field half-way down it. */
export const Typed = ({ query, children }: { query: string; children: ReactNode }) => {
  const box = useRef<HTMLDivElement>(null);
  // Read while rendering, before the Dropdown's own effect moves the focus and the page with it.
  const before = useRef(typeof window === 'undefined' ? [0, 0] : [window.scrollX, window.scrollY]);
  useLayoutEffect(() => {
    const field = box.current?.querySelector<HTMLInputElement>('input[type="search"], input');
    if (!field) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, query);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.blur();
    const [x, y] = before.current;
    if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
  }, [query]);
  return <div ref={box} style={{ display: 'contents' }}>{children}</div>;
};

/* An open readout, as a picture: the React Tooltip's own parts, held open at the
 * anchor its wiring would have measured, so a page can show one without a pointer. */
export const TipPicture = ({ label = '', value = '', detail = '', placement = 'top', figure = false, x, y }: {
  label?: string; value?: string; detail?: string; placement?: 'top' | 'bottom'; figure?: boolean; x: number; y: number;
}) => <div className={`ui-tip${figure ? ' ui-tip--figure' : ''}${placement === 'bottom' ? ' is-below' : ''} is-open`} role="tooltip"
  style={{ ['--ui-tip-x' as string]: `${x}px`, ['--ui-tip-y' as string]: `${y}px` }}>
  <span className={`ui-tip__label${figure ? ' ui-tip__label--figure' : ''}`} hidden={!label}>{label}</span>
  <span className={`ui-tip__value${figure ? ' ui-tip__value--figure' : ''}`} hidden={!value}>{value}</span>
  <span className="ui-tip__detail" hidden={!detail}>{detail}</span>
</div>;

/* The pictures join the page flow at the specimen width. */
const PICTURE_CSS = `<style>
  .gl-stage--confirm .rx-modal { width: auto; transform: none; max-height: none; }
</style>`;

/** A trusted style sheet from this repository, written once as the vanilla page wrote it. */
export const Sheet = ({ css }: { css: string }) =>
  <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: css }} />;

const Mono = ({ as: Tag, className, text, id }: { as: 'h1' | 'h2' | 'p' | 'div' | 'span'; className?: string; text: string; id?: string }) =>
  <Tag id={id} className={className} dangerouslySetInnerHTML={{ __html: mono(text) }} />;

/** The reading surface every guideline page stands on, and its main landmark.
 *  `css` comes after the ground's own sheet, where the vanilla page put the page sheets. */
export const Ground = ({ css = '', children }: { css?: string; children: ReactNode }) => <>
  <Sheet css={GROUND_CSS + css} />
  <main className="gl-page">{children}</main>
</>;

// data-specimen names which half a cell is, so a gate that measures specimens
// can leave the don'ts out: react/src/drawer-rules.test.tsx reads it.
const Cell = ({ kind, caption, children }: { kind: 'do' | 'dont'; caption: string; children: ReactNode }) =>
  <div className="gc-cell" data-specimen={kind}>
    <div>{kind === 'do' ? <Badge variant="live">Do</Badge> : <Badge variant="danger">Don’t</Badge>}</div>
    {children}
    <Mono as="div" className="gc-cell__cap" text={caption} />
  </div>;

/** The rule's full address: this page's address with the rule's id as the fragment. */
const ruleAddress = (id: string) => {
  const url = new URL(window.location.href);
  url.hash = id;
  return url.href;
};

/* A rule heading and the link glyph that copies the rule's address. With a mouse the
 * glyph shows while the heading is hovered or holds the focus; on a touch screen it
 * always shows. The status ships empty, because a live region inserted together with
 * its text is silent on several screen readers. */
export const RuleHead = ({ id, text }: { id: string; text: string }) => {
  const [status, setStatus] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(ruleAddress(id));
      setStatus('Link copied');
    } catch {
      setStatus('Copy unavailable');
    }
    timer.current = setTimeout(() => setStatus(''), 2000);
  };
  return <div className="gc-head">
    <Mono as="h2" id={id} className="gc-imperative" text={text} />
    <Button variant="ghost" iconOnly icon="link" className="gc-link" aria-label={`Copy link to ${text.replace(/`/g, '')}`} onClick={copy} />
    <span className="gc-link-status" role="status">{status}</span>
  </div>;
};

// data-rule names the rule a section draws, so a gate can find one by its id.
const Rule = ({ rule }: { rule: GuidelineRule & Specimen }) =>
  <section className="gc-rule" data-rule={rule.id}>
    <RuleHead id={rule.id} text={rule.imperative} />
    {rule.instruction && <Mono as="p" className="gc-why" text={rule.instruction} />}
    {rule.why && <Mono as="p" className="gc-why" text={rule.why} />}
    {rule.above && <div className="gc-above">{rule.above()}</div>}
    {rule.doCaption && <div className="gc-pair">
      <Cell kind="do" caption={rule.doCaption}>{rule.do?.()}</Cell>
      <Cell kind="dont" caption={rule.dontCaption ?? ''}>{rule.dont?.()}</Cell>
    </div>}
    {rule.unmet && <p className="gc-unmet">
      <span className="gc-except__label">{`Gap #${rule.unmet.issue}`}</span>
      <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: mono(rule.unmet.note) }} />
    </p>}
    {rule.except && <p className="gc-except">
      <span className="gc-except__label">Except</span>
      <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: mono(rule.except) }} />
    </p>}
    {rule.exception && <div className="gc-exception">{rule.exception()}</div>}
  </section>;

/** A guideline page: its Markdown content, one specimen pair per rule in the same order, and its sheet. */
export function GuidelinePage({ content, specimens, css = '', pageClass }: {
  content: { title: string; rules: GuidelineRule[] }; specimens: Specimen[]; css?: string;
  /** One more class on the page column, for a page sheet that changes the page itself. */
  pageClass?: string;
}) {
  const rules: (GuidelineRule & Specimen)[] = withSpecimens(content.rules, specimens);
  return <>
    <Sheet css={SPEC_CSS + PICTURE_CSS} />
    <Ground css={PAGE_CSS + css}>
      <div className={['gl gc', pageClass].filter(Boolean).join(' ')}>
        <Mono as="h1" text={content.title} />
        {rules.map(rule => <Rule key={rule.id} rule={rule} />)}
      </div>
    </Ground>
  </>;
}
