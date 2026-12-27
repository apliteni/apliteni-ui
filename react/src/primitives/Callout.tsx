import { useId, type ReactNode } from 'react';
import { calloutIcons, icon as kitIcon } from '@apliteni/apliteni-ui';
import { useKitWords } from '../KitWords';
import { Button } from './Button';
import { useFold } from './fold';

export type CalloutVariant = 'neutral' | 'info' | 'success' | 'warn' | 'danger';

export interface CalloutProps {
  variant?: CalloutVariant;
  icon?: string;
  children: ReactNode;
  actions?: ReactNode;
  title?: ReactNode;
  level?: 2 | 3 | 4 | 5 | 6;
  media?: ReactNode;
  onDismiss?: () => void;
  focusAfterAction?: boolean;
  flush?: boolean;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]';

function focusAfter(banner: HTMLElement) {
  for (let node: Element | null = banner; node && node !== document.body; node = node.parentElement) {
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
      const target = next.matches(FOCUSABLE) ? next : next.querySelector(`${FOCUSABLE}:not([tabindex="-1"])`);
      if (target instanceof HTMLElement) { target.focus({ preventScroll: true }); return; }
    }
  }
}

function Actions({ actions }: Pick<CalloutProps, 'actions'>) {
  return actions != null && <div className="ui-toolbar ui-callout__actions">{actions}</div>;
}

function Banner({ title, level = 2, media, onDismiss, children, actions, focusAfterAction = false }: CalloutProps) {
  const words = useKitWords();
  const id = useId();
  const { box, phase, close } = useFold<HTMLElement>((banner) => {
    // The banner still holds the focus, or its removal lost it, unless the reader moved away
    // during the closing animation. Then the next control keeps the focus.
    if (banner && (focusAfterAction || banner.contains(document.activeElement) || document.activeElement === document.body)) focusAfter(banner);
    onDismiss?.();
  });
  if (phase === 'closed') return null;
  const Heading = `h${level}` as 'h2';
  return (
    <section ref={box} className={`ui-callout ui-callout--banner${phase === 'folding' ? ' is-folding' : ''}`} aria-labelledby={id}>
      <div className="ui-callout__body">
        <Heading className="ui-card__title" id={id}>{title}</Heading>
        <div className="ui-callout__text">{children}</div>
        <Actions actions={actions} />
      </div>
      {media != null && <div className="ui-callout__media">{media}</div>}
      {onDismiss && <Button className="ui-callout__close" variant="ghost" size="sm" iconOnly icon="x"
        aria-label={words.close} title={words.close} onClick={close} />}
    </section>
  );
}

export function Callout(props: CalloutProps) {
  const { variant, icon = calloutIcons[variant ?? 'neutral'], children, actions, title, flush } = props;
  if (title != null && title !== false && title !== '') return <Banner {...props} />;
  return (
    <div className={`ui-callout${flush ? ' ui-callout--flush' : ''}${variant && variant !== 'neutral' ? ` ui-callout--${variant}` : ''}`} role={variant === 'danger' ? 'alert' : undefined}>
      <span className="ui-callout__icon" dangerouslySetInnerHTML={{ __html: kitIcon(icon) }} />
      <div className="ui-callout__body">
        {children}
        <Actions actions={actions} />
      </div>
    </div>
  );
}
