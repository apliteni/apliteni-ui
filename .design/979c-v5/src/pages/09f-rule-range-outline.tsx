import { useState } from 'react';
import '../days.css';
import { RulePage } from '../rules';
import { mount, useVariant } from '../shared';
import { Strip, useDays, type Span } from '../strip';
import { EVENTS, TODAY } from '../days';

function Example({ current = false }: { current?: boolean }) {
  const days = useDays();
  const [span, setSpan] = useState<Span>({ from: TODAY - 5, to: TODAY - 2 });
  return <div className={current ? 'proto-outline-current' : undefined}><Strip days={days} counts={EVENTS.map(events => events.length)} span={span} onSpan={setSpan} /></div>;
}
function App() {
  useVariant();
  return <><RulePage title="Day-range edges"
    current={{ text: 'Round 4 draws each endpoint with --ring-width: 1px and --selected-ink: #0c0e13. The selected fill is #eef0f5.', result: <Example current /> }}
    proposed={{ text: 'Use --ring-width: 1px and --muted: #5c6270 for the endpoint edge. Keep --selected-fill: #eef0f5 and the current focus ring.', result: <Example /> }} />
    <section className="ui-app__main proto-page" aria-label="Kit conflict">
      <h2 className="ui-section-title">Kit conflict</h2>
      <p>The Colour and theming page says: “A chosen entry, tile or block takes the quiet fill without accent or edge, because an outline means focus (Artur r34 #475, #877, #979).”</p>
      <p>Follow the kit: use the quiet fill without an endpoint edge.</p>
      <p>Proposed exception: A day range may use a muted inset edge at its endpoints. Keyboard focus keeps the kit ring.</p>
      <p>This proposal changes no token. It applies only to the day strip. Buttons, fields, menus and other components keep their current outlines.</p>
    </section></>;
}
mount(App);
