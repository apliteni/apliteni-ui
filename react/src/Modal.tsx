import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { illo } from '@apliteni/apliteni-ui';
import { Button } from './primitives/Button';
import { useKitWords } from './KitWords';
import { DialogScope, dismissOnScrim, useDialog, useHeldWhileLeaving, usePresence } from './dialog';
import './Modal.css';

export type ModalProps = {
  open: boolean; title: string; onClose: () => void; footer?: ReactNode; children?: ReactNode;
  size?: 'sm';
  role?: 'dialog' | 'alertdialog';
  initialFocusRef?: RefObject<HTMLElement | null>;
  art?: ReactNode;
};

const picture = (art: ReactNode) => (typeof art === 'string'
  ? <div className="rx-modal__art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: /<svg/.test(art) ? art : illo(art) }} />
  : <div className="rx-modal__art" aria-hidden="true">{art}</div>);

// Focus, Escape, the Tab trap, the inert page, the stack of open dialogs and the
// enter/exit motion live in ./dialog, shared with Drawer. The scope tells a dialog
// rendered inside this one that it sits above it. `is-open` on the scrim is what
// Modal.css transitions on.
export function Modal({ open, onClose, initialFocusRef, role = 'dialog', size, ...content }: ModalProps) {
  const { title, footer, children, art } = useHeldWhileLeaving(open, content);
  const words = useKitWords();
  const id = useId();
  const titleId = `${id}-title`;
  const bodyId = `${id}-body`;
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const { mounted, shown } = usePresence(open, root, panel);
  const split = art != null;
  const foot = footer && <div className="rx-modal__foot">{footer}</div>;
  const scope = useDialog(shown, { root, panel, body, initialFocus: initialFocusRef }, onClose);

  if (!mounted) return null;
  return createPortal(
    <DialogScope.Provider value={scope}>
      <div className={shown ? 'rx-scrim is-open' : 'rx-scrim'} ref={root} onMouseDown={dismissOnScrim(onClose)}>
        <div className={['rx-modal', size === 'sm' && 'rx-modal--sm', split && 'rx-modal--split'].filter(Boolean).join(' ')} role={role} aria-modal="true" aria-labelledby={titleId}
          aria-describedby={role === 'alertdialog' ? bodyId : undefined} tabIndex={-1} ref={panel}>
          <div className="rx-modal__head">
            <h2 className="rx-modal__title" id={titleId}>{title}</h2>
            <Button variant="ghost" size="sm" iconOnly icon="x" aria-label={words.close} title={words.close} onClick={onClose} />
          </div>
          <div className="rx-modal__body" id={split ? undefined : bodyId} ref={body} tabIndex={0}>
            {split ? <><div className="rx-modal__text" id={bodyId}>{children}</div>{foot}{picture(art)}</> : children}
          </div>
          {!split && foot}
        </div>
      </div>
    </DialogScope.Provider>,
    document.body,
  );
}
