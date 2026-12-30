import {
  forwardRef, useCallback, useEffect, useId, useImperativeHandle, useRef, useState,
  type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode, type RefObject,
} from 'react';
import { dropdownHeightFit, dropdownRest, dropdownSide, dropdownViewportFit } from '@apliteni/apliteni-ui';
import { tabbablesIn, useIsoLayoutEffect } from './dialog';
import { CutReadout } from './cut-readout';
import { composing } from './Dropdown';
import { Button } from './primitives/Button';
import './Popover.css';

export type PopoverProps = {
  label: string;
  trigger: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  align?: 'start' | 'end';
  side?: 'below' | 'above';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
};

export type PopoverHandle = {
  focusRow: (id: string) => void;
  focusTrigger: () => void;
};

export type PopoverHeadAction = { label: string; icon?: string; disabled?: boolean; onClick: () => void };

export type PopoverHeadProps = {
  title: ReactNode;
  actions?: [PopoverHeadAction] | [PopoverHeadAction, PopoverHeadAction];
};

export type PopoverRowProps = {
  id?: string;
  lead?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  aside?: ReactNode;
  actions?: ReactNode;
  end?: ReactNode;
  quiet?: boolean;
  href?: string;
  onSelect?: (e: ReactMouseEvent<HTMLElement>) => void;
};

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

const stopsIn = (body: HTMLElement | null | undefined) => (body ? tabbablesIn(body) : []);

const rowStop = (row: Element | null | undefined) =>
  row?.querySelector<HTMLElement>('.ui-dropdown__open') ?? (row ? tabbablesIn(row as HTMLElement)[0] : undefined);

function usePlacement(open: boolean, side: 'below' | 'above', root: RefObject<HTMLDivElement | null>,
  panel: RefObject<HTMLDivElement | null>, setUp: (up: boolean) => void) {
  useIsoLayoutEffect(() => {
    const dd = root.current;
    const el = panel.current;
    if (!dd || !el) return undefined;
    return dropdownRest(dd, el, open);
  }, [open]);
  useIsoLayoutEffect(() => {
    const dd = root.current;
    const el = panel.current;
    if (!open || !dd || !el) return undefined;
    const place = () => {
      const up = dropdownSide(dd, el, side === 'above');
      el.classList.toggle('is-up', up);
      setUp(up);
      const avail = dropdownHeightFit(dd, el);
      if (avail != null && Number.isFinite(avail)) el.style.setProperty('--ui-dropdown-avail', `${avail}px`);
      else el.style.removeProperty('--ui-dropdown-avail');
      el.style.marginLeft = '';
      el.style.marginRight = '';
      const got = dropdownViewportFit(el);
      if (!got) return;
      el.style.setProperty('--ui-dropdown-ceiling', got.max > 0 ? `${got.max}px` : '');
      const fit = got.width > got.max ? dropdownViewportFit(el) ?? got : got;
      el.style.marginLeft = fit.shift ? `${fit.shift}px` : '';
      el.style.marginRight = fit.shift ? `${-fit.shift}px` : '';
    };
    place();
    const view = el.ownerDocument?.defaultView ?? window;
    view.addEventListener('resize', place);
    view.addEventListener('scroll', place, true);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    watch?.observe(dd);
    return () => {
      watch?.disconnect();
      view.removeEventListener('resize', place);
      view.removeEventListener('scroll', place, true);
    };
  }, [open, side, setUp]);
}

const OWN_KEYS = 'input:not([type="checkbox"]), textarea, select, [contenteditable]:not([contenteditable="false"]), '
  + '[role="combobox"], [role="listbox"], [role="slider"], [role="spinbutton"], [role="radiogroup"], [role="tablist"], [role="menu"], [role="grid"], [role="tree"]';

const inToast = (node: EventTarget | null) => node instanceof Element && Boolean(node.closest('.ui-toast-stack'));

function useDismiss(open: boolean, setOpen: (next: boolean) => void, root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!open) return undefined;
    const doc = root.current?.ownerDocument ?? document;
    const onDown = (e: PointerEvent) => {
      if (root.current?.contains(e.target as Node)) return;
      // Why: a toast is a portal outside the root, and its Undo must keep the panel open.
      if (inToast(e.target)) return;
      setOpen(false);
    };
    doc.addEventListener('pointerdown', onDown);
    return () => doc.removeEventListener('pointerdown', onDown);
  }, [open, setOpen, root]);
}

function walk(e: ReactKeyboardEvent, body: HTMLElement | null | undefined) {
  const stops = stopsIn(body);
  if (!stops.length) return;
  const at = stops.indexOf(e.target as HTMLElement);
  const last = stops.length - 1;
  const next = {
    ArrowDown: at < 0 || at === last ? 0 : at + 1,
    ArrowUp: at <= 0 ? last : at - 1,
    Home: 0,
    End: last,
  }[e.key as 'ArrowDown' | 'ArrowUp' | 'Home' | 'End'];
  if (next === undefined) return;
  e.preventDefault();
  stops[next].focus();
}

const PopoverRoot = forwardRef<PopoverHandle, PopoverProps>(function Popover({
  label, trigger, size = 'md', align = 'start', side = 'below',
  open: openProp, defaultOpen = false, onOpenChange, children,
}, ref) {
  const [selfOpen, setSelfOpen] = useState(defaultOpen);
  const open = openProp ?? selfOpen;
  const [up, setUp] = useState(side === 'above');
  const setOpen = useCallback((next: boolean) => {
    if (openProp === undefined) setSelfOpen(next);
    onOpenChange?.(next);
  }, [openProp, onOpenChange]);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = `${useId().replace(/:/g, '')}-popover`;
  const body = () => panel.current?.querySelector<HTMLElement>('.ui-popover__body');

  usePlacement(open, side, root, panel, setUp);
  useDismiss(open, setOpen, root);
  useIsoLayoutEffect(() => {
    if (open) panel.current?.focus({ preventScroll: true });
  }, [open]);

  useImperativeHandle(ref, () => ({
    focusRow: (id: string) => {
      const row = [...(body()?.querySelectorAll('[data-popover-row]') ?? [])].find((el) => el.getAttribute('data-popover-row') === id);
      rowStop(row)?.focus();
    },
    focusTrigger: () => button.current?.focus(),
  }), []);

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (!open || e.defaultPrevented || composing(e)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
      return;
    }
    const target = e.target as HTMLElement;
    if (panel.current?.contains(target) && !target.closest(OWN_KEYS)) walk(e, body());
  };

  const onBlur = (e: { target: EventTarget | null; relatedTarget: EventTarget | null }) => {
    const to = e.relatedTarget;
    if (!open) return;
    if (to == null && panel.current?.contains(e.target as Node)) {
      const doc = panel.current.ownerDocument;
      // Why: a control that goes or turns off drops the focus on the body only after this event.
      doc.defaultView?.requestAnimationFrame(() => {
        if (doc.activeElement === doc.body && panel.current?.isConnected) panel.current.focus({ preventScroll: true });
      });
      return;
    }
    if (!(to instanceof Node) || root.current?.contains(to) || inToast(to)) return;
    setOpen(false);
  };

  return (
    <div className={cx('ui-dropdown ui-popover', open && 'open')} ref={root} onKeyDown={onKeyDown} onBlur={onBlur}>
      <button
        type="button"
        className="ui-dropdown__trigger ui-btn--ghost"
        data-dropdown-trigger=""
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        ref={button}
        onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      <div
        className={cx('ui-dropdown__panel ui-popover__panel', `ui-popover__panel--${size}`, align === 'end' && 'is-end', up && 'is-up')}
        data-dropdown-panel=""
        role="dialog"
        aria-label={label}
        id={panelId}
        tabIndex={-1}
        inert={!open || undefined}
        ref={panel}
      >
        {children}
      </div>
      <CutReadout root={root} open={open} />
    </div>
  );
});

function Head({ title, actions }: PopoverHeadProps) {
  return (
    <div className="ui-dropdown__head">
      <b>{title}</b>
      {actions && (
        <div className="ui-dropdown__head-actions">
          {actions.map((a) => (
            <Button key={a.label} variant="ghost" size="sm" icon={a.icon} iconOnly={Boolean(a.icon)}
              disabled={a.disabled} onClick={a.onClick}>{a.label}</Button>
          ))}
        </div>
      )}
    </div>
  );
}

function Body({ children }: { children?: ReactNode }) {
  return <ul className="ui-popover__body">{children}</ul>;
}

function RowTitle({ title, href, onSelect, describedBy }: Pick<PopoverRowProps, 'title' | 'href' | 'onSelect'> & { describedBy?: string }) {
  const open = 'ui-dropdown__label ui-dropdown__open';
  if (href) return <a className={open} href={href} aria-describedby={describedBy} onClick={onSelect}>{title}</a>;
  if (onSelect) return <button type="button" className={open} aria-describedby={describedBy} onClick={onSelect}>{title}</button>;
  return <span className="ui-dropdown__label">{title}</span>;
}

function Row({ id, lead, title, text, aside, actions, end, quiet = false, href, onSelect }: PopoverRowProps) {
  const uid = useId().replace(/:/g, '');
  const describedBy = [text != null && `${uid}d`, aside != null && `${uid}a`].filter(Boolean).join(' ') || undefined;
  return (
    <li className={cx('ui-dropdown__item has-parts', quiet && 'is-quiet')} data-popover-row={id}>
      {lead != null && <span className="ui-dropdown__ic" aria-hidden="true">{lead}</span>}
      <span className="ui-dropdown__main">
        <RowTitle title={title} href={href} onSelect={onSelect} describedBy={describedBy} />
        {text != null && <span className="ui-dropdown__desc" id={`${uid}d`}>{text}</span>}
        {actions != null && <span className="ui-dropdown__actions">{actions}</span>}
      </span>
      {aside != null && <> <span className="ui-dropdown__aside" id={`${uid}a`}>{aside}</span></>}
      {end != null && <span className="ui-popover__end">{end}</span>}
    </li>
  );
}

function Foot({ children }: { children?: ReactNode }) {
  return <div className="ui-dropdown__foot">{children}</div>;
}

function Empty({ children }: { children?: ReactNode }) {
  return <div className="ui-popover__empty">{children}</div>;
}

export const Popover = Object.assign(PopoverRoot, { Head, Body, Row, Foot, Empty });
