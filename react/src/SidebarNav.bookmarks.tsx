import { useEffect, useId, useRef, useState, type FocusEvent } from 'react';
import { Button } from './primitives/Button';
import { Icon } from './primitives/Icon';
import { useKitWords } from './KitWords';
import { useIsoLayoutEffect, usePresence } from './dialog';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';
const layered = typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';
const px = (style: CSSStyleDeclaration, name: string) => parseFloat(style.getPropertyValue(name)) || 0;

function place(panel: HTMLElement, opener: HTMLElement) {
  const view = panel.ownerDocument.defaultView!;
  const style = view.getComputedStyle(panel);
  const edge = px(style, '--space-2');
  // Why: html keeps a scrollbar gutter, and a fixed box under the gutter is cut.
  const room = panel.ownerDocument.body.clientWidth;
  panel.style.maxInlineSize = `${room - 2 * edge}px`;
  const at = opener.getBoundingClientRect();
  const width = panel.offsetWidth;
  const height = panel.scrollHeight + panel.offsetHeight - panel.clientHeight;
  const below = at.bottom + edge;
  const roomBelow = view.innerHeight - edge - below;
  const roomAbove = at.top - 2 * edge;
  const down = height <= roomBelow || (height > roomAbove && roomBelow >= roomAbove);
  const fit = Math.min(height, down ? roomBelow : roomAbove);
  panel.style.maxBlockSize = fit < height ? `${fit}px` : '';
  panel.style.overflowY = fit < height ? 'auto' : '';
  panel.style.left = `${Math.max(edge, Math.min(at.left, room - edge - width))}px`;
  panel.style.top = `${down ? below : at.top - edge - fit}px`;
}

function HelpPicture() {
  const words = useKitWords();
  return <div className="ui-nav__help-picture" role="img" aria-label={words.bookmarkPicture}>
    <div className="ui-nav__help-sample" aria-hidden="true">
      <span className="ui-nav__help-title">{words.pageTitle}</span>
      <span className="ui-nav__help-spot">
        <span className="ui-tip is-open">{words.addBookmark}</span>
        <span className="ui-btn ui-btn--soft ui-btn--sm ui-btn--icon"><Icon name="bookmark" /></span>
      </span>
    </div>
  </div>;
}

export function BookmarkHelp() {
  const words = useKitWords();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const { mounted, shown } = usePresence(open, panel, panel);
  const [before, after = ''] = words.bookmarkHelp.split('{glyph}');

  useIsoLayoutEffect(() => {
    const layer = panel.current, opener = button.current;
    if (!open || !layer || !opener) return;
    const view = layer.ownerDocument.defaultView!;
    if (layered && !layer.matches(':popover-open')) layer.showPopover();
    const follow = () => place(layer, opener);
    follow();
    view.addEventListener('resize', follow);
    view.addEventListener('scroll', follow, true);
    return () => {
      view.removeEventListener('resize', follow);
      view.removeEventListener('scroll', follow, true);
    };
  }, [open]);

  useIsoLayoutEffect(() => {
    if (shown) panel.current?.focus({ preventScroll: true });
  }, [shown]);

  useIsoLayoutEffect(() => {
    const layer = panel.current;
    if (!mounted && layered && layer?.matches(':popover-open')) layer.hidePopover();
  }, [mounted]);

  useEffect(() => {
    const layer = panel.current, opener = button.current;
    if (!open || !layer || !opener) return;
    const doc = layer.ownerDocument;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setOpen(false);
      opener.focus();
    };
    const outside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (layer.contains(target) || opener.contains(target)) return;
      setOpen(false);
      if (target.closest?.(FOCUSABLE)) return;
      event.preventDefault();
      opener.focus();
    };
    doc.addEventListener('keydown', escape, true);
    doc.addEventListener('mousedown', outside, true);
    return () => {
      doc.removeEventListener('keydown', escape, true);
      doc.removeEventListener('mousedown', outside, true);
    };
  }, [open]);

  const leave = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && !panel.current?.contains(next) && next !== button.current) setOpen(false);
  };

  return <>
    <Button ref={button} variant="link" size="sm" className="ui-nav__help" aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(!open)}>{words.howToAdd}</Button>
    <div ref={panel} id={id} role="dialog" aria-labelledby={`${id}-title`} tabIndex={-1} className={`ui-nav__help-window${shown ? ' is-open' : ''}`}
      {...layered && { popover: 'manual' }} hidden={!mounted} onBlur={leave}>
      <HelpPicture />
      <h2 id={`${id}-title`} className="ui-nav__help-heading">{words.bookmarkHelpTitle}</h2>
      <p className="ui-nav__help-text">
        {before}<span className="ui-nav__help-glyph ui-nav__ic"><Icon name="bookmark" /></span>{after}
      </p>
    </div>
  </>;
}
