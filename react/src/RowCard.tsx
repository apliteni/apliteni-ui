import type { MouseEvent, ReactNode } from 'react';
import { safeUrl } from '@apliteni/apliteni-ui';
import { Icon } from './primitives/Icon';

type RowCardBase = {
  icon: string;
  title: ReactNode;
  badge?: ReactNode;
  className?: string;
};

export type RowCardProps = RowCardBase & (
  | { href: string; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void; line?: ReactNode; unavailable?: never }
  | { href?: never; onClick: (event: MouseEvent<HTMLButtonElement>) => void; line?: ReactNode; unavailable?: never }
  | { href?: never; onClick?: never; line?: never; unavailable: ReactNode }
);

export type RowCardListProps = {
  label: string;
  children: ReactNode;
};

const classes = (state: string, className?: string) =>
  ['ui-card', 'ui-card--soft', state, 'ui-row-card', className].filter(Boolean).join(' ');

export function RowCard(props: RowCardProps) {
  const { icon, title, badge, className } = props;
  const line = props.unavailable ?? props.line;
  const lined = line != null && line !== false && line !== '';
  const badged = badge != null && badge !== false && badge !== '';
  const body = <>
    <span className="ui-row-card__disc"><Icon name={icon} /></span>
    <span className="ui-row-card__text">
      <span className="ui-row-card__head">
        <span className="ui-row-card__title">{title}</span>
        {badged && <> {badge}</>}
      </span>
      {lined && <> <span className="ui-row-card__line">{line}</span></>}
    </span>
    {props.unavailable == null && <span className="ui-card__glyph"><Icon name="chevronRight" /></span>}
  </>;
  if (props.unavailable != null) return <div className={classes('ui-row-card--unavailable', className)}>{body}</div>;
  if (props.href != null) {
    return <a className={classes('ui-card--interactive', className)} href={safeUrl(props.href)} onClick={props.onClick}>{body}</a>;
  }
  return <button type="button" className={classes('ui-card--interactive', className)} onClick={props.onClick}>{body}</button>;
}

export function RowCardList({ label, children }: RowCardListProps) {
  return <nav className="ui-row-cards" aria-label={label}>{children}</nav>;
}
