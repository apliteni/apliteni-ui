import { mount, Page } from '../shared';
import './index.css';

declare const PARTS: { number: number; key: string; name: string; looks: Record<string, string>; states: string[] }[];

function App() {
  return <Page title="New parts: three looks for each" wide>
    {PARTS.map(part => <section key={part.key} className="px-index" aria-labelledby={part.key}>
      <h2 className="ui-card__section-title" id={part.key}>{part.name}</h2>
      <ul className="px-index__grid">
        {Object.entries(part.looks).map(([variant, look]) => {
          const file = `${part.number}-${part.key}-${variant}`;
          return <li key={variant} className="px-index__item">
            <a className="px-index__shot" href={`${file}.html`}><img src={`evidence/${file}-light-1280.png`} alt={`${part.name} ${variant.toUpperCase()} at 1280 px`} loading="lazy" /></a>
            <h3 className="px-index__name">{variant.toUpperCase()}: {look}</h3>
            <ul className="px-index__states">
              {part.states.map(state => <li key={state}><a href={`${file}.html#${state}`}>{state}</a></li>)}
            </ul>
          </li>;
        })}
      </ul>
    </section>)}
  </Page>;
}

mount(App);
