import '../../src/styles/tooltip.css';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { transitionMs } from '@apliteni/apliteni-ui';
import { useIsoLayoutEffect } from './dialog';
import { placeTip } from './tip';
import { hoverWait, noteClose } from './tooltipDelay';

type Shown = { row: HTMLElement; label: string; detail: string };
type Readout = ReturnType<typeof createReadout>;

const PRESS_SLOP = 8;
const SETTLE_SLACK_MS = 50;
const VIEW_EDGE = 8;
const LIST = '.ui-dropdown__list, .ui-popover__body, .ui-dropdown__panel';
const CONTROL = 'a[href], button, input, select, textarea, label, summary, [tabindex], [contenteditable]';
const SIDES = ['top', 'bottom'] as const;
const KEEP_CLEAR = '.ui-dropdown__trigger, .ui-dropdown__search, .ui-input-group';

// Why: jsdom refuses a signal from another window, and the story gates mount the kit in a second one.
const abortFor = (host: HTMLElement) => new (host.ownerDocument.defaultView ?? window).AbortController();

const isCut = (row: Element) => [...row.querySelectorAll('.ui-dropdown__label, .ui-dropdown__desc')]
  .some((line) => line.scrollWidth > line.clientWidth);

function textOf(row: Element, line: string) {
  const copy = row.querySelector(line)?.cloneNode(true) as Element | undefined;
  copy?.querySelectorAll('.ui-sr').forEach((el) => el.remove());
  return copy?.textContent?.trim() ?? '';
}

function rowAt(root: HTMLElement, target: EventTarget | null) {
  const row = target instanceof Element ? target.closest<HTMLElement>('.ui-dropdown__item') : null;
  return row?.closest('.ui-dropdown') === root ? row : null;
}

function heldRow(root: HTMLElement, target: Element) {
  const row = rowAt(root, target);
  const control = target.closest(CONTROL);
  const nested = control && control !== row && row?.contains(control) && !control.matches('.ui-dropdown__open');
  return nested ? null : row;
}

function createReadout(set: (next: (was: Shown | null) => Shown | null) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let current: HTMLElement | null = null;
  const hide = () => {
    clearTimeout(timer);
    if (current) noteClose();
    current = null;
    set(() => null);
  };
  const show = (row: HTMLElement) => {
    if (!isCut(row)) { hide(); return; }
    clearTimeout(timer);
    current = row;
    const next = { row, label: textOf(row, '.ui-dropdown__label'), detail: textOf(row, '.ui-dropdown__desc') };
    set((was) => (was?.row === row && was.label === next.label && was.detail === next.detail ? was : next));
  };
  const hover = (row: HTMLElement) => {
    const wait = hoverWait();
    if (wait) timer = setTimeout(() => show(row), wait);
    else show(row);
  };
  const refresh = ({ row }: Shown) => { if (row === current) show(row); };
  return { show, hide, hover, refresh };
}

const isArrow = (e: KeyboardEvent) => e.key === 'ArrowDown' || e.key === 'ArrowUp';

function onMouse(root: HTMLElement, readout: Readout, signal: AbortSignal) {
  let over: HTMLElement | null = null;
  let at = '';
  let keyed = false;
  root.addEventListener('pointermove', (e) => {
    const here = `${e.clientX},${e.clientY}`;
    if (e.pointerType !== 'mouse' || (keyed && here === at)) return;
    at = here;
    keyed = false;
    const row = rowAt(root, e.target);
    if (row === over) return;
    over = row;
    readout.hide();
    if (row) readout.hover(row);
  }, { signal });
  const leave = () => { over = null; keyed = false; readout.hide(); };
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave(); }, { signal });
  root.addEventListener('wheel', leave, { signal, passive: true });
  root.addEventListener('keydown', (e) => { keyed = true; if (isArrow(e)) over = null; }, { signal });
}

function onFocus(root: HTMLElement, readout: Readout, signal: AbortSignal) {
  const enter = (target: Element | null) => {
    const row = rowAt(root, target);
    if (row && target?.matches(':focus-visible')) readout.show(row);
  };
  enter(root.ownerDocument.activeElement);
  root.addEventListener('focusin', (e) => enter(e.target as Element), { signal });
  root.addEventListener('focusout', (e) => {
    const row = rowAt(root, e.target);
    if (row && !row.contains(e.relatedTarget as Node | null)) readout.hide();
  }, { signal });
  root.addEventListener('input', readout.hide, { signal });
}

function pressDelay(root: HTMLElement) {
  const slow = getComputedStyle(root).getPropertyValue('--dur-slow').trim();
  return (parseFloat(slow) || 400) * (slow.endsWith('ms') || !slow ? 1 : 1000);
}

function onTouch(root: HTMLElement, readout: Readout, signal: AbortSignal) {
  let press: { x: number; y: number; held: boolean; timer: ReturnType<typeof setTimeout> } | null = null;
  const end = () => { clearTimeout(press?.timer); press = null; };
  root.addEventListener('touchstart', (e) => {
    end();
    const row = e.touches.length === 1 ? heldRow(root, e.target as Element) : null;
    if (!row || !isCut(row)) return;
    const { clientX: x, clientY: y } = e.touches[0];
    const mine = { x, y, held: false, timer: setTimeout(() => { mine.held = true; readout.show(row); }, pressDelay(root)) };
    press = mine;
  }, { signal, passive: true });
  root.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    if (press && !press.held && Math.hypot(touch.clientX - press.x, touch.clientY - press.y) > PRESS_SLOP) end();
  }, { signal, passive: true });
  root.addEventListener('touchend', (e) => { if (press?.held) e.preventDefault(); end(); }, { signal, passive: false });
  root.addEventListener('touchcancel', end, { signal });
  root.addEventListener('contextmenu', (e) => { if (press) e.preventDefault(); }, { signal });
  signal.addEventListener('abort', end);
}

function covers(root: HTMLElement, tip: HTMLElement) {
  const box = tip.getBoundingClientRect();
  return [...root.querySelectorAll(KEEP_CLEAR)].some((el) => {
    const kept = el.getBoundingClientRect();
    return box.top < kept.bottom && box.bottom > kept.top && box.left < kept.right && box.right > kept.left;
  });
}

function outOfView(tip: HTMLElement) {
  const box = tip.getBoundingClientRect();
  const end = tip.ownerDocument.documentElement.clientHeight - VIEW_EDGE;
  return Math.max(0, box.bottom - end) || Math.min(0, box.top - VIEW_EDGE);
}

function place(root: HTMLElement, tip: HTMLElement, { row }: Shown) {
  const host = typeof tip.showPopover === 'function' ? root.ownerDocument.body : root;
  for (const clamp of [false, true]) for (const side of SIDES) {
    placeTip(host, row, tip, side, false);
    const out = outOfView(tip);
    if (out && !clamp) continue;
    if (out) tip.style.setProperty('--ui-tip-y', `${parseFloat(tip.style.getPropertyValue('--ui-tip-y')) - out}px`);
    if (!covers(root, tip)) return;
  }
}

function useOpenReadout(root: RefObject<HTMLElement | null>, tip: RefObject<HTMLElement | null>, shown: Shown | null, readout: Readout) {
  useIsoLayoutEffect(() => { if (shown) readout.refresh(shown); });
  useIsoLayoutEffect(() => {
    if (!shown || !tip.current || !root.current) return undefined;
    const box = tip.current;
    const host = root.current;
    const off = abortFor(host);
    const { signal } = off;
    const doc = host.ownerDocument;
    const settle = () => {
      const list = shown.row.closest(LIST)?.getBoundingClientRect();
      const row = shown.row.getBoundingClientRect();
      if (list && (row.bottom < list.top || row.top > list.bottom)) readout.hide();
      else place(host, box, shown);
    };
    if (typeof box.showPopover === 'function' && !box.matches(':popover-open')) box.showPopover();
    place(host, box, shown);
    doc.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      readout.hide();
    }, { signal, capture: true });
    doc.addEventListener('touchstart', readout.hide, { signal, capture: true, passive: true });
    host.addEventListener('transitionend', settle, { signal });
    const landed = setTimeout(settle, transitionMs(shown.row.closest('.ui-dropdown__panel')) + SETTLE_SLACK_MS);
    doc.defaultView?.addEventListener('scroll', settle, { signal, capture: true, passive: true });
    doc.defaultView?.addEventListener('resize', settle, { signal });
    return () => { clearTimeout(landed); off.abort(); };
  }, [shown]);
}

export function CutReadout({ root, open }: { root: RefObject<HTMLElement | null>; open: boolean }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const [readout] = useState(() => createReadout(setShown));
  const tip = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = root.current;
    if (!host) return undefined;
    let frame = 0;
    const onKey = (e: KeyboardEvent) => {
      cancelAnimationFrame(frame);
      if (isArrow(e)) frame = requestAnimationFrame(() => {
        const row = host.querySelector<HTMLElement>('.ui-dropdown__item.is-active');
        if (row && rowAt(host, row)) readout.show(row);
      });
    };
    host.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(frame); host.removeEventListener('keydown', onKey); };
  }, [root, readout]);

  useEffect(() => {
    if (!open || !root.current) return undefined;
    const host = root.current;
    const off = abortFor(host);
    for (const wire of [onMouse, onFocus, onTouch]) wire(host, readout, off.signal);
    return () => { off.abort(); readout.hide(); };
  }, [open, root, readout]);

  useOpenReadout(root, tip, shown, readout);

  return shown && (
    <span ref={tip} className="ui-tip is-open" role="tooltip" aria-hidden="true" popover="manual">
      <span className="ui-tip__label">{shown.label}</span>
      {shown.detail && <span className="ui-tip__detail">{shown.detail}</span>}
    </span>
  );
}
