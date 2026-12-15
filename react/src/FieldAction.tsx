import { useEffect, useRef, useState, type ButtonHTMLAttributes, type FormEvent, type RefObject } from 'react';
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

/** Empties a field as typing would, so a controlled field's onChange runs. With `focusAfterAction` it then focuses the field; by default the focus stays where the browser puts it. */
export function clearInput(input: HTMLInputElement, focusAfterAction = false) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  if (focusAfterAction) input.focus();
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
