// What Modal and Drawer share: a panel over a scrim that owns the keyboard while it is
// up, and that arrives and leaves with motion. One copy, so the two cannot disagree
// about where focus goes or when the page behind them comes back.
import {
  createContext, useContext, useEffect, useLayoutEffect, useRef, useState,
  type MouseEvent as ReactMouseEvent, type RefObject,
} from 'react';
// The exit wait is sized from the stylesheet's own duration, and the kit already reads
// it for the vanilla dropdown's close. One calculation, asked rather than copied.
import { prefersReducedMotion, transitionMs } from '@apliteni/apliteni-ui';

// The candidates, in DOM order — `tabbable` below decides which of them Tab reaches. A
// disclosure's summary is focusable to the browser without matching any of the others.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), '
  + 'textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), details > summary:first-of-type';

// In the *browser's* sequential tab order, not merely matching the selector. A field
// folded inside a closed disclosure, a hidden subtree or an inert one is skipped by that
// order, and focus() on one is a silent no-op — a dialog that opens onto one leaves the
// reader on <body>, outside it. Tab is the stricter of the two questions and it is the one
// asked here, because the same list decides where the dialog opens and where the trap
// wraps: opening on a control Tab cannot reach strands the reader at the first keystroke.
// The vanilla overlay asked a narrower version of the same question, and the
// React layer could not reuse it in any case: it was internal to the kit and no
// export reached it.
function reachable(el: HTMLElement) {
  // A negative tabindex is focusable to a script and skipped by Tab, whatever the element,
  // and `disabled` on an ancestor fieldset disables a control without the attribute ever
  // reaching it — except inside that fieldset's first legend, which stays enabled and
  // which `:disabled` already knows about.
  const tabindex = el.getAttribute('tabindex');
  if (tabindex !== null && Number(tabindex) < 0) return false;
  if (el.matches(':disabled')) return false;
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    if (node.inert || node.hasAttribute('inert') || node.hasAttribute('hidden')) return false;
    const holder: HTMLElement | null = node.parentElement;
    const folded = holder?.tagName === 'DETAILS' && !(holder as HTMLDetailsElement).open;
    if (folded && node !== holder.querySelector(':scope > summary')) return false;
  }
  // Browsers can answer the rest properly; jsdom has no layout and no such method.
  // `visibilityProperty` and not the vanilla's second option: a skipped
  // `content-visibility: auto` subtree reads as invisible there and Tab still reaches
  // it, because the browser un-skips it to put focus inside.
  return typeof el.checkVisibility !== 'function'
    || el.checkVisibility({ visibilityProperty: true });
}

// A radio group is one stop: its checked radio, or its first reachable one while none is
// checked. The group drops the radios Tab cannot reach before it picks, so a hidden, locked
// or script-only first radio does not take the whole group out of the order (#1039).
// The tag and not `instanceof`: some gates load this file with no DOM globals.
function radioStop(el: HTMLElement) {
  const input = el as HTMLInputElement;
  if (el.tagName !== 'INPUT' || input.type !== 'radio' || !input.name || input.checked) return true;
  const group = [...(input.form ?? el.ownerDocument).querySelectorAll<HTMLInputElement>('input[type="radio"]')]
    .filter((radio) => radio.name === input.name && radio.form === input.form && reachable(radio));
  return !group.some((radio) => radio.checked) && group[0] === el;
}

function tabbable(el: HTMLElement) {
  return reachable(el) && radioStop(el);
}

// Exported for <CommandPalette>, the third React dialog: one answer to "what can Tab
// reach" for every dialog in the layer, never a copy per component.
export const tabbablesIn = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(tabbable);

// A click on the scrim and nowhere else dismisses. preventDefault is what makes the
// opener keep the focus the dialog hands back: mousedown's own default action moves
// focus to the nearest focusable ancestor of what was hit — nothing, here — and it runs
// after this handler has already closed the dialog and restored the opener, so without
// it a complete click ends on <body> and only a synthetic mousedown looks correct.
export const dismissOnScrim = (onClose: () => void) => (e: ReactMouseEvent) => {
  if (e.target !== e.currentTarget) return;
  e.preventDefault();
  onClose();
};

type Ref = RefObject<HTMLElement | null>;

// Layout effects, so the enter class and the exit wait are in place before the browser
// paints. A plain effect on the server, where React 18 warns about the other. Exported
// for <Dropdown>, which needs the same answer and must not carry a second copy of it.
export const useIsoLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

// ---- the page's stack --------------------------------------------------------
// Every open React dialog, bottom → top. Which one Escape talks to, where Tab may go and
// what is inert are properties of the page, so they are answered here, once, and never
// from one dialog's snapshot of the page as it was when that dialog opened. The rule is
// the vanilla overlay's (src/components/overlay.js), which the React layer cannot import.
// The two stacks are separate: react/README.md says what that costs.

/** Where a dialog sits in the React tree. One rendered inside another's content is above it. */
export type Scope = { parent: Scope | null };
export const DialogScope = createContext<Scope | null>(null);

type Entry = {
  scope: Scope;
  root: HTMLElement;
  panel: HTMLElement;
  body: HTMLElement | null;
  initialFocus: HTMLElement | null;
  close: () => void;
  opener: Element | null; // had focus when this one opened, and gets it back when it closes
  resume: Element | null; // had focus in this one when another opened over it
};

const stack: Entry[] = [];
const leaving = new Set<HTMLElement>();
let marked: [HTMLElement, boolean][] = []; // what the top made inert, and whether it already was
let listening = false;

const firstIn = (entry: Entry) =>
  (entry.initialFocus && entry.panel.contains(entry.initialFocus) ? entry.initialFocus : null)
  || (entry.body ? tabbablesIn(entry.body) : [])[0] || entry.panel;

function trapTab(panel: HTMLElement, e: KeyboardEvent) {
  // Why: a dialog leaves the notification stack usable, so its controls stay in the Tab cycle.
  const cycle = tabbablesIn(panel).concat(
    Array.from(document.querySelectorAll<HTMLElement>('.ui-toast-stack')).flatMap((stack) => tabbablesIn(stack)),
  );
  if (cycle.length === 0) { e.preventDefault(); panel.focus(); return; }
  const at = cycle.indexOf(document.activeElement as HTMLElement);
  if (at === -1) { e.preventDefault(); (e.shiftKey ? cycle[cycle.length - 1] : cycle[0]).focus(); return; }
  const next = e.shiftKey ? at - 1 : at + 1;
  if (next < 0 || next === cycle.length) { e.preventDefault(); (e.shiftKey ? cycle[cycle.length - 1] : cycle[0]).focus(); }
  else { e.preventDefault(); cycle[next].focus(); }
}

// One listener for the page. Only the top dialog answers the keyboard, so one Escape
// closes one dialog and Tab never meets a lower dialog's trap. An Escape another overlay
// already handled — a tooltip, a picker — has `defaultPrevented` set, so the stack lets
// it pass and the next Escape is the dialog's. why: docs/components/overlays.md#drawer
function onKey(e: KeyboardEvent) {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (e.key === 'Escape') {
    if (e.defaultPrevented) return;
    top.close();
  } else if (e.key === 'Tab') trapTab(top.panel, e);
}

// Recompute the page from the stack: everything outside the top dialog is inert, lower
// dialogs included, and a leaving root is inert and aria-hidden until it unmounts.
function sync() {
  stack.forEach((entry, index) => {
    entry.root.style.zIndex = `calc(var(--z-overlay) + ${index + 1})`;
  });
  for (const [el, was] of marked) if (!was) el.removeAttribute('inert');
  marked = [];
  const top = stack[stack.length - 1];
  for (let node = top?.root; node?.parentElement && node !== document.body; node = node.parentElement) {
    for (const sib of Array.from(node.parentElement.children) as HTMLElement[]) {
      // Why: button progress stays audible and the notification stack stays usable outside the inert page.
      if (sib === node || leaving.has(sib) || sib.matches('.ui-btn__status[role="status"], .ui-toast-stack')) continue;
      marked.push([sib, sib.hasAttribute('inert')]);
      sib.setAttribute('inert', '');
    }
  }
  leaving.forEach((el) => {
    el.toggleAttribute('inert', true);
    if (el.getAttribute('aria-hidden') !== 'true') el.setAttribute('aria-hidden', 'true');
  });
  if (Boolean(top) !== listening) {
    listening = Boolean(top);
    if (listening) document.addEventListener('keydown', onKey);
    else document.removeEventListener('keydown', onKey);
  }
}

// The opener can be replaced by an element with the same id. A dialog with no opener
// blurs to the page.
function returnFocus(opener: Element | null) {
  const live = opener && !opener.isConnected && opener.id ? document.getElementById(opener.id) : opener;
  const target = live?.isConnected ? live : null;
  if (target) (target as HTMLElement).focus?.();
  if (document.activeElement !== target) (document.activeElement as HTMLElement | null)?.blur?.();
}

function enter(entry: Entry) {
  // Opening is history: the dialog just opened goes on top. Inside one commit there is no
  // history, and React runs a nested dialog's effects before its parent's — so a dialog
  // goes beneath any already open inside its own content, and takes over their opener.
  const at = stack.findIndex((e) => {
    for (let s = e.scope.parent; s; s = s.parent) if (s === entry.scope) return true;
    return false;
  });
  if (at !== -1) {
    entry.opener = stack[at].opener;
    stack[at].opener = null;
    stack.splice(at, 0, entry);
    sync();
    return;
  }
  const covered = stack[stack.length - 1];
  if (covered?.panel.contains(document.activeElement)) covered.resume = document.activeElement;
  stack.push(entry);
  sync();
  firstIn(entry).focus();
}

function exit(entry: Entry) {
  const at = stack.indexOf(entry);
  if (at === -1) return;
  stack.splice(at, 1);
  // Closed from beneath: the one above was opened from inside it, and inherits its way back.
  const above = stack[at];
  if (above && (!above.opener || entry.root.contains(above.opener))) above.opener = entry.opener;
  sync();
  if (above) return;
  const next = stack[stack.length - 1];
  if (!next) { returnFocus(entry.opener); return; }
  // The next one down is live again: focus goes back where it was in it.
  const back = [entry.opener, next.resume].find((el) => el?.isConnected && next.panel.contains(el));
  ((back as HTMLElement | undefined) ?? firstIn(next)).focus();
}

// A few frames past the stylesheet's own end, so the backstop timer never cuts the last
// frame the transition paints.
const EXIT_SLACK_MS = 50;

/**
 * What a dialog showed while it was open. While it leaves, it keeps that content, so a
 * caller that clears its state on close cannot empty a title or a label during the exit
 * motion and change the panel's height under the reader. It saves the content after React
 * commits it, because React can drop a render, such as a transition that suspends. #987
 */
export function useHeldWhileLeaving<T>(open: boolean, content: T): T {
  const held = useRef(content);
  useIsoLayoutEffect(() => { if (open) held.current = content; });
  return open ? content : held.current;
}

/**
 * Mount on `open`, then add the open class once the start state has been styled, so the
 * stylesheet's transition runs from it. On close, drop the class and stay mounted until
 * the panel's transition ends, then unmount.
 *
 * `transitionend` is not a promise: jsdom never fires it, and a transition that did not
 * run (nothing changed, or the panel is `display: none`) fires nothing either. So a timer
 * backs it, sized from the panel's own computed transition plus a little slack — the
 * stylesheet owns the number. Under the reduced-motion net that computes to 0.01ms.
 *
 * While it is leaving the root is inert and aria-hidden: focus has already gone back, and
 * a dialog that fades out must not take a click, a Tab or a screen reader on the way.
 *
 * With `appear: false`, a part that is open on its first render shows at once: a part
 * that came with the page did not appear after load.
 */
export function usePresence(open: boolean, root: Ref, panel: Ref, { appear = true } = {}) {
  const [present, setPresent] = useState(open);
  const [entered, setEntered] = useState(open && !appear);
  if (open && !present) setPresent(true);
  const shown = open && entered;

  useIsoLayoutEffect(() => {
    if (!open || entered || !panel.current) return;
    // Reading layout makes the browser style the panel as it is now, without the open
    // class. Without a style for that start state there is nothing to transition from,
    // and the panel appears at its end state in one frame.
    panel.current.getBoundingClientRect();
    setEntered(true);
  }, [open, entered]);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (open || !present || !el) return;
    leaving.add(el);
    sync();
    return () => {
      leaving.delete(el);
      el.removeAttribute('inert');
      el.removeAttribute('aria-hidden');
      sync();
    };
  }, [open, present]);

  useIsoLayoutEffect(() => {
    if (open || !present) return;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setPresent(false);
      setEntered(false);
    };
    const el = panel.current;
    if (!el || prefersReducedMotion()) { finish(); return; }
    // Only the panel's own transition: a hover fade on the close button bubbles here too.
    const onEnd = (e: TransitionEvent) => { if (e.target === el) finish(); };
    el.addEventListener('transitionend', onEnd);
    const timer = setTimeout(finish, transitionMs(el) + EXIT_SLACK_MS);
    // Re-opened mid-exit, or unmounted: the wait is abandoned, and nothing fires late.
    return () => {
      done = true;
      el.removeEventListener('transitionend', onEnd);
      clearTimeout(timer);
    };
  }, [open, present]);

  return { mounted: present, shown };
}

/**
 * While `active` the dialog is on the page's stack. On top, it takes Escape and Tab, the
 * rest of the page is inert, and focus starts on the first control in the body Tab can
 * reach unless the caller supplies initialFocus. On close, `exit` returns focus.
 * Returns the dialog's scope, which Modal and Drawer provide to what they render.
 */
export function useDialog(active: boolean, { root, panel, body, initialFocus }: { root: Ref; panel: Ref; body: Ref; initialFocus?: Ref },
  onClose: () => void): Scope {
  const parent = useContext(DialogScope);
  const [scope] = useState<Scope>(() => ({ parent }));
  const close = useRef(onClose);
  useIsoLayoutEffect(() => { close.current = onClose; });

  // `enter` focuses the first control in the body that Tab can reach, not the header Close
  // button — and never a field a closed disclosure folds over or a fieldset locks, which
  // focus() would leave on <body> in silence. That is where #262 landed.
  useEffect(() => {
    if (!active || !root.current || !panel.current) return;
    const entry: Entry = {
      scope, root: root.current, panel: panel.current, body: body.current,
      initialFocus: initialFocus?.current ?? null,
      close: () => close.current(), opener: document.activeElement, resume: null,
    };
    enter(entry);
    return () => exit(entry);
  }, [active]);
  return scope;
}
