import { useEffect, useRef, useState, type ButtonHTMLAttributes, type FocusEvent, type FormEvent, type RefObject } from 'react';
import { Icon } from './primitives/Icon';
import { useKitWords } from './KitWords';

type GlyphActionProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'aria-label' | 'title' | 'children'> & {
  glyph: string;
  /** The verb and the field, such as "Copy payment link". It is the name and the hover title. */
  name: string;
};

/**
 * A field action: one glyph with no outline that shows, hides, clears or copies one value.
 * It stands at the end of a field or right after a value the reader cannot edit.
 * why: docs/components/forms.md#fields
 */
export function GlyphAction({ glyph, name, className, ...props }: GlyphActionProps) {
  return <button type="button" {...props} className={['ui-glyph-action', className].filter(Boolean).join(' ')}
    aria-label={name} title={name}><Icon name={glyph} /></button>;
}

export type CopyButtonProps = {
  /** The text to copy, or a function that reads it at the press. */
  value: string | (() => string);
  /** What it copies, such as "Account number". The name is then "Copy account number". */
  label: string;
  disabled?: boolean;
  /** Called after a successful copy. */
  onCopy?: () => void;
};

/**
 * Copies one value. The glyph turns to a check for 2 seconds and the status region says
 * Copied, or Copy failed. The name stays the action, as on Snippet. After a value it keeps
 * the glyph on the line of the value's last word.
 */
export function CopyButton(props: CopyButtonProps) {
  // Chromium breaks before a button even after a word joiner, unless both sit in a nowrap box.
  return <span className="ui-glyph-after">{'\u2060'}<CopyGlyph {...props} /></span>;
}

/** The copy glyph and its status region, bare, for the end of a field. */
export function CopyGlyph({ value, label, disabled, onCopy }: CopyButtonProps) {
  const words = useKitWords();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const request = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { request.current++; clearTimeout(timer.current); }, []);

  async function copy() {
    const current = ++request.current;
    clearTimeout(timer.current);
    setStatus('idle');
    try {
      await navigator.clipboard.writeText(typeof value === 'function' ? value() : value);
      if (current !== request.current) return;
      setStatus('copied');
      onCopy?.();
      timer.current = setTimeout(() => setStatus('idle'), 2000);
    } catch {
      if (current === request.current) setStatus('failed');
    }
  }

  // The region ships empty: a role="status" inserted with its text is silent on several screen readers.
  return <>
    <GlyphAction glyph={status !== 'copied' ? 'copy' : 'check'} name={words.fieldAction('copy', label)} disabled={disabled} onClick={copy} />
    <span className="ui-sr" role="status" aria-live="polite">
      {status === 'copied' ? words.copied : status === 'failed' ? words.copyFailed : ''}
    </span>
  </>;
}

/** Empties a field as typing would, so a controlled field's onChange runs. */
export function clearInput(input: HTMLInputElement) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '');
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * Clears the field and gives it the focus back only when the cross that was cleared really
 * leaves. A controlled field that keeps its value keeps the cross, and the cross keeps the
 * focus. `focusAfterAction` on the field still moves the focus for every clear.
 */
export function useClearField(input: RefObject<HTMLInputElement | null>) {
  const held = useRef(false);
  const cross = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!held.current) return;
    const gone = cross.current === null || !cross.current.isConnected;
    if (!gone || document.activeElement !== document.body) return;
    held.current = false;
    input.current?.focus();
  });
  const keep = {
    onFocus: (event: FocusEvent<HTMLButtonElement>) => { held.current = true; cross.current = event.currentTarget; },
    onBlur: (event: FocusEvent<HTMLButtonElement>) => { if (event.relatedTarget) held.current = false; },
  };
  return {
    keep,
    clear: () => { if (input.current) clearInput(input.current); },
  };
}

/**
 * Does the field hold text? A controlled field answers from `value`. An uncontrolled one
 * follows each input and goes back to `defaultValue` when its form resets.
 */
export function useHasText(input: RefObject<HTMLInputElement | null>, value: unknown, defaultValue: unknown) {
  const [typed, setTyped] = useState(() => String(defaultValue ?? '') !== '');
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setTyped(String(defaultValue ?? '') !== '');
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [input, defaultValue]);
  return {
    hasText: value !== undefined ? String(value) !== '' : typed,
    track: (event: FormEvent<HTMLInputElement>) => setTyped(event.currentTarget.value !== ''),
  };
}
