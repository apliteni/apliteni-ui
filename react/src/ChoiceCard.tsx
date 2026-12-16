import { useId, type ReactNode } from 'react';
import { illo } from '@apliteni/apliteni-ui';
import { Button } from './primitives/Button';

type Level = 2 | 3 | 4 | 5 | 6;

export type ChoiceCardAction = {
  label: string;
  onSelect?: () => void;
  href?: string;
  disabled?: boolean;
};

export type ChoiceCardBlocked = {
  reason: ReactNode;
  link: ChoiceCardAction;
};

export type ChoiceCardProps = {
  title: ReactNode;
  badge?: ReactNode;
  art?: ReactNode;
  facts?: readonly ReactNode[];
  action?: ChoiceCardAction;
  primary?: boolean;
  link?: ChoiceCardAction;
  blocked?: ChoiceCardBlocked;
  level?: Level;
};

export type ChoiceCardsProps = {
  children: ReactNode;
};

const MAX_FACTS = 3;

function ActionButton({ action, variant }: { action: ChoiceCardAction; variant: 'primary' | 'secondary' | 'link' }) {
  return action.href != null
    ? <Button variant={variant} href={action.href} disabled={action.disabled} onClick={action.onSelect}>{action.label}</Button>
    : <Button variant={variant} disabled={action.disabled} onClick={action.onSelect}>{action.label}</Button>;
}

function Art({ art }: { art: ReactNode }) {
  return typeof art === 'string'
    ? <div className="ui-choice__art" dangerouslySetInnerHTML={{ __html: illo(art) }} />
    : <div className="ui-choice__art" aria-hidden="true">{art}</div>;
}

export function ChoiceCard({ title, badge, art, facts = [], action, primary = false, link, blocked, level = 2 }: ChoiceCardProps) {
  const titleId = useId();
  const n = Number(level);
  const Heading = `h${[2, 3, 4, 5, 6].includes(n) ? n : 2}` as 'h2';
  const shown = facts.slice(0, MAX_FACTS);
  const end = blocked
    ? <div className="ui-choice__end">
      <p className="ui-choice__reason">{blocked.reason}</p>
      <ActionButton action={blocked.link} variant="link" />
    </div>
    : (action || link) && <div className="ui-choice__end">
      {action && <ActionButton action={action} variant={primary ? 'primary' : 'secondary'} />}
      {link && <ActionButton action={link} variant="link" />}
    </div>;
  return (
    <article className="ui-card ui-card--soft ui-choice" aria-labelledby={titleId}>
      {art != null && <Art art={art} />}
      <div className="ui-choice__head">
        <Heading className="ui-card__title" id={titleId}>{title}</Heading>
        {badge}
      </div>
      {shown.length > 0 && <ul className="ui-choice__facts">
        {shown.map((fact, i) => <li key={i}>{fact}</li>)}
      </ul>}
      {end}
    </article>
  );
}

export function ChoiceCards({ children }: ChoiceCardsProps) {
  return <div className="ui-choices">{children}</div>;
}
