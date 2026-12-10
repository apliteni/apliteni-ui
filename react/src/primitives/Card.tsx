import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { icon as kitIcon, safeUrl } from '@apliteni/apliteni-ui';

type Level = 2 | 3 | 4 | 5 | 6;

export type CardProps = {
  title?: ReactNode;
  sub?: ReactNode;
  level?: Level;
  /** `accent` tints the card with the accent and `live` with green. */
  variant?: 'accent' | 'live';
  /** The card's level. `soft` draws an edge and no shadow, for a box of an overview.
   *  `raised` adds the stronger edge and the shadow, for the head of a detail page.
   *  `flat` draws no box and keeps no inset, so its text starts on the column edge.
   *  With none, the card keeps the plain box. */
  elevation?: 'soft' | 'raised' | 'flat';
  /** How rows stand apart: `lines` with a hairline, `space` with a step of space.
   *  With none, dark draws lines and light draws none. */
  rows?: 'lines' | 'space';
  /** Puts the title row on its own band, with a line under it. Needs a `title`. */
  headLine?: boolean;
  /** `sm` trims the vertical padding. `lg` is the centred landing card. */
  pad?: 'sm' | 'lg';
  /** Glyph name for the chip before the title. Needs a `title`. */
  icon?: string;
  /** Makes the whole card a link. Its title is then a plain block, because a link holds no heading. */
  href?: string;
  /** Controls at the end of the title row, such as an icon-only button. Needs a `title`. */
  tools?: ReactNode;
  className?: string;
  children?: ReactNode;
};

/** The title row's tools slot, offered to one child that claims it. A Chart
 *  claims it for its Chart and Table switch. Null outside a titled card. */
export type CardToolsSlot = { slot: HTMLElement | null; owner: string | null; claim: (id: string) => () => void };
export const CardTools = createContext<CardToolsSlot | null>(null);

// The title is a heading one level under the page's h1 unless `level` says
// otherwise. why: docs/foundations.md#labels-and-titles
// A caller's `className` is merged with the kit class rather than replacing it, the way
// Button merges one, so a page can mark one card without losing `.ui-card`.
const cardClasses = ({ variant, elevation, rows, pad, href, className }: Pick<CardProps, 'variant' | 'elevation' | 'rows' | 'pad' | 'href' | 'className'>) =>
  ['ui-card', variant && `ui-card--${variant}`, elevation && `ui-card--${elevation}`, rows && `ui-card--rows-${rows}`,
    pad && `ui-card--pad-${pad}`, href != null && 'ui-card--interactive', className]
    .filter(Boolean).join(' ');

export function Card({ title, sub, level = 2, variant, elevation, rows, headLine, pad, icon, href, tools, className, children }: CardProps) {
  const [claims, setClaims] = useState<string[]>([]);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // The first child to claim the slot keeps it, so two charts draw one switch there between them.
  // When it leaves, the next child in the queue takes the slot.
  const claim = useCallback((id: string) => {
    setClaims((held) => (held.includes(id) ? held : [...held, id]));
    return () => setClaims((held) => held.filter((h) => h !== id));
  }, []);
  const owner = claims[0] ?? null;
  const offer = useMemo(() => ({ slot, owner, claim }), [slot, owner, claim]);
  const n = Number(level);
  const Heading = (href != null ? 'div' : `h${[2, 3, 4, 5, 6].includes(n) ? n : 2}`) as 'h2';
  const titled = title != null && title !== false && title !== '';
  const classes = cardClasses({ variant, elevation, rows, pad, href, className });
  // A link holds no button, so a link card offers no tools.
  const withTools = titled && href == null;
  const heading = titled && <Heading className="ui-card__title">
    {icon && <span className="ui-card__icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: kitIcon(icon) }} />}
    {title}
  </Heading>;
  const inner = <>
    {withTools && (tools != null || owner != null || headLine)
      ? <div className={headLine ? 'ui-card__head ui-card__head--line' : 'ui-card__head'}>
        {heading}<div className="ui-card__tools" ref={setSlot}>{tools}</div>
      </div>
      : heading}
    {sub != null && <div className="ui-card__sub">{sub}</div>}
    {children}
  </>;
  return href != null
    ? <a className={classes} href={safeUrl(href)}>{inner}</a>
    : <div className={classes}>{withTools ? <CardTools.Provider value={offer}>{inner}</CardTools.Provider> : inner}</div>;
}

export type CardSectionProps = {
  /** The section's quiet title. */
  title?: ReactNode;
  /** The heading level of the title. The card's own title is an h2, so a section is an h3. */
  level?: Level;
  /** How the section's rows stand apart, when it differs from the card's. */
  rows?: 'lines' | 'space';
  children?: ReactNode;
};

/** One part of a card, such as a figure or the closing figures under it. Two sections
 *  stand apart with a line across the card, and the last one stands at the card's end.
 *  why: docs/components/content-and-status.md#card */
export function CardSection({ title, level = 3, rows, children }: CardSectionProps) {
  const n = Number(level);
  const Heading = `h${[2, 3, 4, 5, 6].includes(n) ? n : 3}` as 'h3';
  const titled = title != null && title !== false && title !== '';
  return <div className={rows ? `ui-card__section ui-card__section--rows-${rows}` : 'ui-card__section'}>
    {titled && <Heading className="ui-card__section-title">{title}</Heading>}
    {children}
  </div>;
}
