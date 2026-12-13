import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../react/src/primitives/Button';
import { Icon } from '../../../react/src/primitives/Icon';
import { Tooltip } from '../../../react/src/Tooltip';

export const GROUP = 'Bookmarks';
const VARIANT = document.documentElement.dataset.variant;
const WORDLESS = VARIANT === 'a';
const AFTER_TITLE = VARIANT !== 'c';
const CONTROL_WORDS = WORDLESS ? 'bookmark button' : 'Add bookmark button';
const CONTROL_PLACE = AFTER_TITLE ? 'after its title' : 'at the end of its title row';
export const NONE_LINE = `No bookmarks yet. Add a page with the ${CONTROL_WORDS} ${CONTROL_PLACE}.`;

type Marks = { values: Record<string, string>; pathname: string; help: boolean; setHelp: (open: boolean) => void };
export const MarksContext = createContext<Marks>({ values: {}, pathname: '/', help: false, setHelp() {} });
export const useMarks = () => useContext(MarksContext);

export function MarkControl({ saved, onToggle }: { saved: boolean; onToggle: () => void }) {
  const className = `mark-control${AFTER_TITLE ? ' mark-control--after' : ''}${saved ? ' is-saved' : ''}`;
  if (!WORDLESS) return <Button variant="soft" size="sm" icon="bookmark" className={className} onClick={onToggle}>
    {saved ? 'Bookmarked' : 'Add bookmark'}
  </Button>;
  return <Tooltip control text={saved ? 'Remove bookmark' : 'Add bookmark'}>
    <Button variant="soft" size="sm" icon="bookmark" iconOnly title="" className={className}
      aria-label={saved ? 'Bookmarked. Remove bookmark' : 'Add bookmark'} onClick={onToggle} />
  </Tooltip>;
}

function HelpPicture() {
  return <div className="mark-help__picture" role="img" aria-label={`A page title with the ${CONTROL_WORDS} ${AFTER_TITLE ? 'after it' : 'at the end of its row'}`}>
    <div className={`mark-help__sample${AFTER_TITLE ? '' : ' mark-help__sample--end'}`} aria-hidden="true">
      <span className="mark-help__title">Page title</span>
      <span className="mark-help__spot">
        {WORDLESS && <span className="ui-tip is-open">Add bookmark</span>}
        <span className={`ui-btn ui-btn--soft ui-btn--sm${WORDLESS ? ' ui-btn--icon' : ''}`}>
          <Icon name="bookmark" />
          {!WORDLESS && <span className="ui-btn__label-slot"><span className="ui-btn__label">Add bookmark</span></span>}
        </span>
      </span>
    </div>
  </div>;
}

export function HelpButton() {
  const { help, setHelp } = useMarks();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const layer = panel.current!;
    const open = layer.matches(':popover-open');
    if (help && !open && button.current!.getClientRects().length) layer.showPopover();
    if (!help && open) layer.hidePopover();
  }, [help]);

  useEffect(() => {
    if (!shown) return;
    const layer = panel.current!, opener = button.current!;
    const styles = getComputedStyle(layer);
    const edge = parseFloat(styles.getPropertyValue('--mark-help-edge')), gap = parseFloat(styles.getPropertyValue('--mark-help-gap'));
    let frame = 0;
    const place = () => {
      const at = opener.getBoundingClientRect();
      const below = at.bottom + gap, above = at.top - gap - layer.offsetHeight;
      const top = below + layer.offsetHeight <= window.innerHeight - edge || above < edge ? below : above;
      layer.style.setProperty('--mark-help-x', `${at.left}px`);
      // Why: html keeps a scrollbar gutter, and a top-layer box under the gutter is cut.
      layer.style.setProperty('--mark-help-room', `${document.body.clientWidth}px`);
      layer.style.top = `${top}px`;
      frame = requestAnimationFrame(place);
    };
    place();
    layer.focus({ preventScroll: true });
    // Why: the phone menu also closes on Escape, and the first Escape must close only the help.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setHelp(false);
      opener.focus();
    };
    window.addEventListener('keydown', escape, true);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('keydown', escape, true); };
  }, [shown, setHelp]);

  return <>
    <Button ref={button} variant="link" size="sm" className="mark-group__help" popoverTarget={id} aria-expanded={shown} aria-controls={id}>
      How to add
    </Button>
    <div ref={panel} id={id} popover="auto" role="dialog" aria-labelledby={`${id}-title`} tabIndex={-1} className="mark-help"
      onToggle={event => { const open = event.newState === 'open'; setShown(open); setHelp(open); }}>
      <HelpPicture />
      <h2 id={`${id}-title`} className="mark-help__heading">Add bookmarks from each page</h2>
      <p className="mark-help__text">
        Look for the <span className="mark-help__glyph"><Icon name="bookmark" /></span>
        {WORDLESS ? ' button ' : <> <b>Add bookmark</b> button </>}
        {AFTER_TITLE ? 'after the title of a page.' : 'at the end of the title row of a page.'}
      </p>
    </div>
  </>;
}
