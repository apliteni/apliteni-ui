import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { prefersReducedMotion } from '@apliteni/apliteni-ui';
import { Button } from './primitives/Button';
import { Callout } from './primitives/Callout';
import { Card } from './primitives/Card';
import { Icon } from './primitives/Icon';
import { Dropdown, composing } from './Dropdown';
import { useIsoLayoutEffect, usePresence } from './dialog';
import { TextArea } from './Field';
import { useKitWords } from './KitWords';

export type AssistantStep = { label: string; state: 'done' | 'now' | 'next' };

export type AssistantTurn = {
  id: string;
  question: string;
  status: 'thinking' | 'answering' | 'answered' | 'error';
  steps?: AssistantStep[];
  answer?: ReactNode;
  error?: { title: string; detail?: string };
};

export type AssistantConversation = { id: string; title: string; date: string };

export type AssistantDockProps = {
  turns: AssistantTurn[];
  placeholder: string;
  starters?: string[];
  onSend: (text: string) => void;
  onStop: () => void;
  onRetry: (turn: AssistantTurn) => void;
  form?: 'page' | 'window';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  pageHref?: string;
};

export type AssistantToolsProps = {
  conversations: AssistantConversation[];
  current?: string;
  onOpen: (id: string) => void;
  onNewChat: () => void;
  defaultOpen?: boolean;
};

const busy = (turns: AssistantTurn[]) => {
  const status = turns[turns.length - 1]?.status;
  return status === 'thinking' || status === 'answering';
};

function Steps({ steps }: { steps: AssistantStep[] }) {
  const words = useKitWords();
  return <div role="status">
    <ol className="ui-assistant__steps">
      {steps.map((step) => <li key={step.label} className={`ui-assistant__step is-${step.state}`} aria-current={step.state === 'now' ? 'step' : undefined}>
        {step.state === 'done' ? <Icon name="circleCheck" /> : <span className="ui-assistant__ring" aria-hidden="true" />}
        <span>{step.label}<span className="ui-sr">{words.stepState(step.state)}</span></span>
      </li>)}
    </ol>
  </div>;
}

function Result({ turn, onRetry }: { turn: AssistantTurn; onRetry: () => void }) {
  const words = useKitWords();
  if (turn.status === 'error') {
    return <Callout variant="danger" actions={<Button size="sm" onClick={onRetry}>{words.retry}</Button>}>
      <b>{turn.error?.title}</b>{turn.error?.detail && <> {turn.error.detail}</>}
    </Callout>;
  }
  if (turn.status === 'thinking') return <Steps steps={turn.steps ?? []} />;
  const coming = turn.status === 'answering';
  return <div className="ui-assistant__answer" aria-busy={coming}>
    {!(coming && prefersReducedMotion()) && turn.answer}
    {coming && <span className="ui-assistant__caret" aria-hidden="true" />}
  </div>;
}

function useFollow(count: number) {
  const thread = useRef<HTMLDivElement>(null);
  const seen = useRef(0);
  const held = useRef(false);
  const scroller = useCallback(() => thread.current?.closest<HTMLElement>('.ui-assistant-window__body') ?? document.scrollingElement as HTMLElement | null, []);
  const toEnd = useCallback(() => {
    if (held.current) return;
    const el = scroller();
    el?.scrollTo?.({ top: el.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [scroller]);
  useEffect(() => {
    const el = scroller();
    if (!el) return undefined;
    const source = el === document.scrollingElement ? window : el;
    let last = el.scrollTop;
    const onScroll = () => {
      const top = el.scrollTop;
      if (el.scrollHeight - top - el.clientHeight < 2) held.current = false;
      else if (top < last) held.current = true;
      last = top;
    };
    source.addEventListener('scroll', onScroll, { passive: true });
    return () => source.removeEventListener('scroll', onScroll);
  }, [scroller]);
  // A streamed answer grows with the same turn count; follow it while the reader stays at the end.
  useEffect(() => {
    const el = thread.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => toEnd());
    watch.observe(el);
    return () => watch.disconnect();
  }, [toEnd]);
  // Scroll to the newest turn when one is added, after the fonts settle. The mark advances only
  // when the scroll is delivered, so a StrictMode replay re-schedules the first scroll instead of losing it.
  useEffect(() => {
    if (count <= seen.current) return;
    const el = scroller();
    if (!el) return;
    const deliver = () => {
      seen.current = count;
      toEnd();
    };
    const { fonts, defaultView: win } = el.ownerDocument;
    if (!fonts || !win) {
      deliver();
      return;
    }
    // Fonts reflow the thread after mount; scroll after they settle so the newest turn is fully visible.
    let open = true;
    let frame = 0;
    void fonts.ready.then(() => {
      if (!open) return;
      frame = win.requestAnimationFrame(() => {
        frame = 0;
        if (open) deliver();
      });
    });
    return () => {
      open = false;
      if (frame) win.cancelAnimationFrame(frame);
    };
  }, [count, scroller, toEnd]);
  return thread;
}

function Thread({ turns, starters, onSend, onRetry }: Pick<AssistantDockProps, 'turns' | 'starters' | 'onRetry'> & { onSend: (text: string) => void }) {
  const words = useKitWords();
  const thread = useFollow(turns.length);
  if (turns.length === 0) {
    return <div ref={thread} className="ui-assistant__thread">
      {starters && starters.length > 0 && <div className="ui-assistant__starters">
        <p className="ui-assistant__starters-title">{words.startWithQuestion}</p>
        <div className="ui-assistant__starter-list">
          {starters.map((text) => <Button key={text} size="sm" onClick={() => onSend(text)}>{text}</Button>)}
        </div>
      </div>}
    </div>;
  }
  return <div ref={thread} className="ui-assistant__thread">
    {turns.map((turn) => <div key={turn.id} className="ui-assistant__turn">
      <p className="ui-assistant__asked"><span className="ui-sr">{words.youAsked}</span>{turn.question}</p>
      <div className="ui-assistant__result" aria-live="polite"><Result turn={turn} onRetry={() => onRetry(turn)} /></div>
    </div>)}
  </div>;
}

function useConversation({ turns, onSend, onStop, onRetry }: Pick<AssistantDockProps, 'turns' | 'onSend' | 'onStop' | 'onRetry'>) {
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState('');
  const working = busy(turns);
  const focus = () => form.current?.querySelector('textarea')?.focus();
  const send = (text: string) => {
    if (working || !text.trim()) return;
    onSend(text.trim());
    setDraft('');
    focus();
  };
  return {
    form, focus, draft, setDraft, working, send,
    stop: () => { onStop(); focus(); },
    retry: (turn: AssistantTurn) => { onRetry(turn); focus(); },
  };
}

type Conversation = ReturnType<typeof useConversation>;

function Ask({ chat, placeholder }: { chat: Conversation; placeholder: string }) {
  const words = useKitWords();
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || composing(event.nativeEvent)) return;
    event.preventDefault();
    chat.send(chat.draft);
  };
  return <Card elevation="flat" className="ui-assistant__ask"><form ref={chat.form} className="ui-assistant__form" onSubmit={(event) => { event.preventDefault(); chat.send(chat.draft); }}>
    <TextArea ariaLabel={words.message} rows={3} placeholder={placeholder} value={chat.draft}
      onChange={(event) => chat.setDraft(event.target.value)} onKeyDown={onKeyDown} />
    {chat.working
      ? <Button size="sm" onClick={chat.stop}>{words.stop}</Button>
      : <Button type="submit" variant="primary" size="sm" disabled={!chat.draft.trim()}>{words.send}</Button>}
  </form></Card>;
}

function useOpen({ open, defaultOpen = false, onOpenChange }: Pick<AssistantDockProps, 'open' | 'defaultOpen' | 'onOpenChange'>) {
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const set = (next: boolean) => { setOwn(next); onOpenChange?.(next); };
  return [shown, set] as const;
}

function Window({ chat, placeholder, starters, turns, pageHref, open, defaultOpen, onOpenChange }: AssistantDockProps & { chat: Conversation }) {
  const words = useKitWords();
  const [shown, setShown] = useOpen({ open, defaultOpen, onOpenChange });
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const presence = usePresence(shown, panel, panel, { appear: false });
  const was = useRef(false);
  useEffect(() => {
    if (was.current === shown) return;
    was.current = shown;
    if (shown) chat.focus(); else launcher.current?.focus();
  });
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (shown && event.key === 'Escape' && !event.defaultPrevented && !composing(event.nativeEvent)) setShown(false);
  };
  return <>
    {!shown && <div className="ui-assistant-launcher">
      <Button ref={launcher} icon="sparkle" aria-expanded={false} onClick={() => setShown(true)}>{words.askAssistant}</Button>
    </div>}
    {presence.mounted && <section ref={panel} className={`ui-assistant-window${presence.shown ? ' is-open' : ''}`} aria-label={words.assistant} onKeyDown={onKeyDown}>
      <div className="ui-assistant-window__head">
        <h2 className="ui-assistant-window__title">{words.assistant}</h2>
        {pageHref && <Button variant="link" href={pageHref}>{words.openPage}</Button>}
        <Button variant="ghost" size="sm" iconOnly icon="chevronDown" aria-label={words.collapse} title={words.collapse} onClick={() => setShown(false)} />
      </div>
      <div className="ui-assistant-window__body" tabIndex={0}>
        <Thread turns={turns} starters={starters} onSend={chat.send} onRetry={chat.retry} />
      </div>
      <Ask chat={chat} placeholder={placeholder} />
    </section>}
  </>;
}

function useFill() {
  const dock = useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => {
    const el = dock.current;
    if (!el) return undefined;
    const place = () => el.style.setProperty('--ui-assistant-top', `${el.getBoundingClientRect().top + window.scrollY}px`);
    place();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    if (el.parentElement) observer?.observe(el.parentElement);
    window.addEventListener('resize', place);
    return () => { observer?.disconnect(); window.removeEventListener('resize', place); };
  }, []);
  return dock;
}

function Page(props: AssistantDockProps & { chat: Conversation }) {
  const dock = useFill();
  return <div ref={dock} className="ui-assistant">
    <Thread turns={props.turns} starters={props.starters} onSend={props.chat.send} onRetry={props.chat.retry} />
    <Ask chat={props.chat} placeholder={props.placeholder} />
  </div>;
}

export function AssistantDock(props: AssistantDockProps) {
  const chat = useConversation(props);
  return props.form === 'window' ? <Window {...props} chat={chat} /> : <Page {...props} chat={chat} />;
}

export function AssistantTools({ conversations, current, onOpen, onNewChat, defaultOpen }: AssistantToolsProps) {
  const words = useKitWords();
  return <>
    <Dropdown variant="menu" align="end" chevron={false} ariaLabel={words.history} triggerClass="ui-btn ui-btn--secondary ui-assistant__history" defaultOpen={defaultOpen}
      triggerContent={<><Icon name="clock" />{words.history}</>}
      search={{ label: words.searchConversations }}
      items={conversations.map(({ id, title, date }) => ({ label: title, value: id, aside: date, selected: id === current }))}
      onSelect={(value) => { if (value != null) onOpen(String(value)); }} />
    <Button icon="plus" disabled={current == null} onClick={onNewChat}>{words.newChat}</Button>
  </>;
}
