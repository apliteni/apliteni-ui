import { mount, StateSheet, useHashState } from '../shared';
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Badge, Button, Card } from '../../../../react/src';
import { NewDot } from '../../../../react/src/primitives/StatusDot';

const STATES = ['tip-open', 'tip-with-link', 'dismissed', 'states'] as const;
const LOOKS = { a: 'floating panel with an arrow', b: 'inverse note with a line', c: 'accent card with the new-item dot' };
const FLOATS = VARIANT !== 'c';
const TIP = { title: 'Export is new', text: 'Download this list as a CSV file or an Excel file.', link: 'See the file format' };
const LONG = { title: 'Export is new for each list in the workspace', text: 'Download this list as a CSV file or an Excel file. The file holds the rows that the filters show, in the order of the list.', link: 'See the file format' };
const INVOICES = [
  { key: 'INV-2041', client: 'Northwind Trading', amount: '€1,240.00', status: 'Paid', tone: 'success' },
  { key: 'INV-2042', client: 'Fabrikam Retail', amount: '€860.00', status: 'Due in 3 days', tone: 'neutral' },
  { key: 'INV-2043', client: 'Contoso Studio', amount: '€2,150.00', status: 'Overdue', tone: 'danger' },
];

type TipProps = { id?: string; tip?: typeof TIP; link?: boolean; leaving?: boolean; fixed?: boolean; style?: CSSProperties; onClose?: () => void; tipRef?: (node: HTMLDivElement | null) => void };

function Coachmark({ id, tip = TIP, link, leaving, fixed, style, onClose, tipRef }: TipProps) {
  const title = useId();
  return <div ref={tipRef} id={id} role="note" aria-labelledby={title} style={style}
    className={`px-coach px-coach--${VARIANT}${fixed ? ' is-fixed' : ''}${leaving ? ' is-leaving' : ''}${VARIANT === 'c' ? ' ui-card ui-card--accent' : ''}`}>
    <div className="px-coach__head">
      <p className="px-coach__title" id={title}>{tip.title}</p>
      <Button variant="ghost" size="xs" iconOnly icon="x" aria-label="Close the tip" onClick={onClose} />
    </div>
    <p className="px-coach__text">{tip.text}</p>
    {link && <Button variant="link" href="#tip-with-link">{tip.link}</Button>}
  </div>;
}

function Screen({ start, link }: { start: boolean; link: boolean }) {
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(start);
  const [leaving, setLeaving] = useState(false);
  const [place, setPlace] = useState({ left: 0, top: 0, arrow: 0 });
  useLayoutEffect(() => {
    if (!open || !FLOATS || !tip) return;
    const measure = () => {
      const box = host.current!.getBoundingClientRect();
      const part = target.current!.getBoundingClientRect();
      const left = Math.max(0, Math.min(part.right - box.left - tip.offsetWidth, box.width - tip.offsetWidth));
      setPlace({ left, top: part.bottom - box.top, arrow: part.left + part.width / 2 - box.left - left });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host.current!);
    return () => observer.disconnect();
  }, [open, tip]);
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => { setOpen(false); setLeaving(false); }, 150);
    return () => clearTimeout(timer);
  }, [leaving]);
  const close = () => {
    if (tip?.contains(document.activeElement)) target.current?.querySelector('button')?.focus();
    setLeaving(true);
  };
  const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && open) close(); };
  const shownTip = open && <Coachmark id={id} link={link} leaving={leaving} onClose={close} tipRef={setTip}
    style={{ '--px-coach-left': `${place.left}px`, '--px-coach-top': `${place.top}px`, '--px-coach-arrow': `${place.arrow}px` } as CSSProperties} />;
  return <main className="ui-app__main px-page">
    <div className="px-coach-host" ref={host} onKeyDown={onKeyDown}>
      <div className="ui-app__title-row">
        <h1>Invoices</h1>
        <div className="ui-app__tools">
          <Button variant="secondary" icon="listFilter">Filters</Button>
          <span ref={target} className="px-coach-target">
            <Button variant="secondary" icon="download" aria-describedby={open ? id : undefined}>Export{VARIANT === 'c' && <NewDot isNew={open && !leaving} />}</Button>
          </span>
          {FLOATS && shownTip}
        </div>
      </div>
      {!FLOATS && shownTip}
    </div>
    <div className="ui-app__body">
      <Card elevation="flat" rows="lines">
        {INVOICES.map(invoice => <div className="ui-card__row" key={invoice.key}>
          <div><div className="lab">{invoice.client}</div><div className="hint">{invoice.key}</div></div>
          <div className="ui-card__end"><span className="px-amount">{invoice.amount}</span><Badge variant={invoice.tone}>{invoice.status}</Badge></div>
        </div>)}
      </Card>
    </div>
    <p className="px-sample">All data is fabricated.</p>
  </main>;
}

const frame = (node: ReactNode) => <div className="px-coach-frame">{node}</div>;

function App() {
  const { key, turn } = useHashState(STATES);
  if (key === 'states') return <StateSheet title={`Coachmark ${VARIANT.toUpperCase()}: ${LOOKS[VARIANT]}`} items={[
    { name: 'Tip', node: frame(<Coachmark fixed />) },
    { name: 'Tip with a link', node: frame(<Coachmark fixed link />) },
    { name: 'Long text', node: frame(<Coachmark fixed link tip={LONG} />) },
  ]} />;
  return <Screen key={turn} start={key !== 'dismissed'} link={key === 'tip-with-link'} />;
}

mount(App);
