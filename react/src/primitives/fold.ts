import { useLayoutEffect, useRef, useState } from 'react';
import { prefersReducedMotion, transitionMs } from '@apliteni/apliteni-ui';

const EXIT_SLACK_MS = 50;

export function useFold<T extends HTMLElement>(onFolded: (box: T | null) => void) {
  const box = useRef<T>(null);
  const [phase, setPhase] = useState<'open' | 'folding' | 'closed'>('open');
  const finish = () => {
    onFolded(box.current);
    setPhase('closed');
  };
  const close = () => {
    const el = box.current;
    if (phase !== 'open') return;
    if (!el || prefersReducedMotion()) { finish(); return; }
    el.style.height = `${el.offsetHeight}px`;
    setPhase('folding');
  };
  useLayoutEffect(() => {
    const el = box.current;
    if (phase !== 'folding' || !el) return;
    let done = false;
    const end = () => { if (!done) { done = true; finish(); } };
    const onEnd = (e: TransitionEvent) => { if (e.target === el && e.propertyName === 'height') end(); };
    el.addEventListener('transitionend', onEnd);
    // Why: a transition starts only from a height that the browser has computed.
    void el.offsetHeight;
    el.style.height = '0px';
    const timer = setTimeout(end, transitionMs(el) + EXIT_SLACK_MS);
    return () => { done = true; el.removeEventListener('transitionend', onEnd); clearTimeout(timer); };
  }, [phase]);
  return { box, phase, close };
}
