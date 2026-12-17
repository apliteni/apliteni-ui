import { useEffect, useId, useLayoutEffect, useState, type KeyboardEvent, type RefObject } from 'react';
import { useKitWords } from './KitWords';
import { Button } from './primitives/Button';
import { useFold } from './primitives/fold';

export type CoachmarkLink = { label: string; href: string };

export type CoachmarkProps = {
  id: string;
  target: RefObject<HTMLElement | null>;
  title: string;
  text: string;
  link?: CoachmarkLink;
  onClose: () => void;
};

type Reach = { x: number; y: number };

function measure(tip: HTMLElement, part: HTMLElement | null): Reach | null {
  if (!part) return null;
  const box = tip.getBoundingClientRect();
  const at = part.getBoundingClientRect();
  const x = Math.round(at.left + at.width / 2) - box.left - tip.clientLeft;
  const y = box.top + tip.clientTop - at.bottom;
  return y > 0 && x >= 0 && x <= box.width - 2 * tip.clientLeft ? { x, y } : null;
}

function place(tip: HTMLElement, reach: Reach | null) {
  if (reach) {
    tip.style.setProperty('--ui-coachmark-x', `${reach.x}px`);
    tip.style.setProperty('--ui-coachmark-reach', `${reach.y}px`);
  } else {
    tip.style.removeProperty('--ui-coachmark-x');
    tip.style.removeProperty('--ui-coachmark-reach');
  }
}

function useReach(tip: RefObject<HTMLDivElement | null>, target: RefObject<HTMLElement | null>) {
  const [shown, setShown] = useState(false);
  useLayoutEffect(() => {
    const box = tip.current;
    if (!box) return undefined;
    const update = () => {
      const reach = measure(box, target.current);
      place(box, reach);
      setShown(Boolean(reach));
    };
    update();
    const watch = new ResizeObserver(update);
    watch.observe(box);
    if (target.current) watch.observe(target.current);
    window.addEventListener('resize', update);
    document.fonts?.addEventListener('loadingdone', update);
    return () => {
      watch.disconnect();
      window.removeEventListener('resize', update);
      document.fonts?.removeEventListener('loadingdone', update);
    };
  }, [tip, target]);
  return shown;
}

export function Coachmark({ id, target, title, text, link, onClose }: CoachmarkProps) {
  const words = useKitWords();
  const titleId = useId();
  const { box, phase, close } = useFold<HTMLDivElement>(() => onClose());
  const line = useReach(box, target);
  const leave = () => {
    if (box.current?.contains(document.activeElement)) target.current?.focus();
    close();
  };
  const onEscape = (event: KeyboardEvent<HTMLElement> | globalThis.KeyboardEvent) => {
    if (event.key === 'Escape') leave();
  };
  useEffect(() => {
    const part = target.current;
    if (!part || phase !== 'open') return undefined;
    part.addEventListener('keydown', onEscape);
    return () => part.removeEventListener('keydown', onEscape);
  });
  if (phase === 'closed') return null;
  return (
    <div ref={box} role="note" aria-labelledby={titleId} onKeyDown={onEscape} inert={phase === 'folding'}
      className={`ui-card ui-card--accent ui-coachmark${phase === 'folding' ? ' is-folding' : ''}`}>
      <div className="ui-coachmark__words" id={id}>
        <p className="ui-coachmark__title" id={titleId}>{title}</p>
        <p className="ui-coachmark__text">{text}</p>
      </div>
      <Button className="ui-coachmark__close" variant="ghost" size="xs" iconOnly icon="x"
        aria-label={words.close} title={words.close} onClick={leave} />
      {link && <Button className="ui-coachmark__link" variant="link" href={link.href}>{link.label}</Button>}
      {line && <span className="ui-coachmark__line" aria-hidden="true" />}
    </div>
  );
}
