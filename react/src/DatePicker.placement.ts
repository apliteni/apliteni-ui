// Where an open <DatePicker> popover stands: in the page flow it hangs from its trigger,
// and in a body that scrolls it is lifted over the body. A lifted calendar that fits on
// neither side asks for the sheet. Split from DatePicker.tsx for the file limit.
// why: docs/components/forms.md#date-picker
import { useCallback, useState, type RefObject } from 'react';
import { dropdownHeightFit, dropdownLift, dropdownRest, dropdownViewportFit, prefersReducedMotion } from '@apliteni/apliteni-ui';
import { useIsoLayoutEffect } from './dialog';

type Boxes = {
  root: RefObject<HTMLDivElement | null>;
  panel: RefObject<HTMLDivElement | null>;
  trigger: RefObject<HTMLButtonElement | null>;
};
type State = { open: boolean; asSheet: boolean; align: string; sheet: boolean | undefined };

/** The sheet or the popover: `sheet` when the caller sets it, else the sheet on a phone or
 *  when a lifted calendar has no room. `noRoom` asks for the sheet. Each change of `open`
 *  to true asks again, also when a controlled caller opens it, and the reset happens in
 *  the render, so the first open frame is the popover. #1006 */
export function useSheetChoice(sheet: boolean | undefined, phone: boolean, open: boolean) {
  const [cramped, setCramped] = useState(false);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (open) setCramped(false);
  }
  const noRoom = useCallback(() => setCramped(true), []);
  return { asSheet: sheet ?? (phone || cramped), noRoom };
}

export function useCalendarPlacement({ root, panel, trigger }: Boxes, { open, asSheet, align, sheet }: State, onNoRoom: () => void) {
  // An open popover has its box; a shut one gives it back once its fade is over,
  // marked `data-dd-shut` exactly as a shut Dropdown is. It runs before the placement
  // below, so an open measures the panel with its box. why: docs/components/actions.md#dropdown
  useIsoLayoutEffect(() => {
    const el = panel.current;
    if (!el || !root.current) return undefined;
    return dropdownRest(root.current, el, open);
  }, [open, asSheet]);

  // The popover hangs from its trigger, so on a phone it ran off the screen's
  // edge. The kit's own fit moves it back inside the view, as <Dropdown> does.
  // Asked on open, on resize and when either box resizes. On a page, a trigger that
  // moves while the panel is up and resizes nothing is not followed.
  useIsoLayoutEffect(() => {
    const el = panel.current;
    const dd = root.current;
    const view = el?.ownerDocument?.defaultView;
    if (!el || !dd || !view || !open) return;
    // A Modal or Drawer body, or any other box that scrolls, clips at its edge, so there
    // the panel is lifted over it, opens on the side with room and takes the room it has,
    // as a <Dropdown> panel does. A calendar is read whole, so it opens above when only
    // part of it fits below and above has more room. #832, #1006 why: docs/components/forms.md#date-picker
    const whole = { whole: true };
    // The room that the lifted panel has on its side, or null for a panel in the page flow.
    const lift = () => {
      if (!dropdownLift(dd, el, whole)) { el.style.removeProperty('--ui-dropdown-avail'); return null; }
      // A moving dialog is the frame of a fixed child and clips it, so the panel waits unseen.
      const frame = dd.closest('[aria-modal="true"]');
      el.style.visibility = frame && view.getComputedStyle(frame).transform !== 'none' ? 'hidden' : '';
      const avail = dropdownHeightFit(dd, el);
      if (avail != null && Number.isFinite(avail)) el.style.setProperty('--ui-dropdown-avail', `${avail}px`);
      else el.style.removeProperty('--ui-dropdown-avail');
      return avail ?? Infinity;
    };
    // A panel in the page flow hangs from its trigger and moves back inside the view.
    const inView = () => {
      let got = dropdownViewportFit(el);
      if (!got) return;
      el.style.setProperty('--ui-dropdown-ceiling', got.max > 0 ? `${got.max}px` : '');
      if (got.width > got.max) got = dropdownViewportFit(el) ?? got;
      el.style.marginLeft = got.shift ? `${got.shift}px` : '';
      el.style.marginRight = got.shift ? `${-got.shift}px` : '';
    };
    // A lifted calendar taller than the room on its side fits on neither side, because the
    // side is the one with more room, so it opens as the sheet. Asked once an open, when the
    // dialog around it is still. #1006
    let asked = sheet !== undefined;
    const fit = () => {
      const room = lift();
      if (room == null) { inView(); return; }
      if (asked || el.style.visibility === 'hidden') return;
      asked = true;
      if (el.scrollHeight + el.offsetHeight - el.clientHeight > room + 1) onNoRoom();
    };
    fit();
    // A lifted panel follows its trigger while the body scrolls, and when a late font moves it.
    const follow = () => { if (el.hasAttribute('data-dd-lifted')) dropdownLift(dd, el, whole); };
    const ro = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(fit) : null;
    if (trigger.current) ro?.observe(trigger.current);
    ro?.observe(el);
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', follow, true);
    const fonts = el.ownerDocument.fonts;
    fonts?.addEventListener?.('loadingdone', follow);
    // A dialog slides in, so a panel that opens with it is placed again when it comes to
    // rest; the timer is the way out when no transition runs. Under reduced motion no
    // transition runs, so the first placement is already the final one.
    const dialog = el.hasAttribute('data-dd-lifted') ? dd.closest('[aria-modal="true"]') : null;
    let rest: ReturnType<typeof setTimeout> | undefined;
    if (!prefersReducedMotion()) {
      dialog?.addEventListener('transitionend', fit);
      rest = dialog ? setTimeout(fit, 400) : undefined;
    }
    return () => {
      ro?.disconnect();
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', follow, true);
      fonts?.removeEventListener?.('loadingdone', follow);
      dialog?.removeEventListener('transitionend', fit);
      clearTimeout(rest);
      el.style.removeProperty('visibility');
    };
  }, [open, asSheet, align, sheet]);
}
