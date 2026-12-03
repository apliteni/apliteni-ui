// #988: the hover highlight on every chart kind, series tone and bar variant. While
// a pointer or the keyboard makes a mark active, its parts keep full strength and
// every other painted mark dims. At rest every mark is at full strength.
//
// Limits. JSDOM reads the cascade of src/styles/chart.css but paints nothing, so
// this reads each painted mark's opacity and not the colour a reader sees. The
// browser half, stories/chart-highlight.test.js, walks each kind in Chromium, and
// the captures on the pull request carry the paint. A painted mark is an SVG
// shape with a tone class, so a new kind of mark joins the walk by its tone.
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Chart, type ChartTone } from './Chart';
import { TONE_CYCLE } from './chart-looks';
import { LOOKS, costs, eur, frame, hover, periods, plot, series, slices } from './test/chart-fixtures';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const sheet = read('../../src/styles/chart.css');

afterEach(() => { cleanup(); vi.restoreAllMocks(); document.head.replaceChildren(); });

const signed = (tone: ChartTone) => [{ id: 'net', name: 'Net', values: [480, -64, 390, -71], tone }];
const KINDS: [string, React.ReactElement][] = [
  ['months: two bar series, a line and a not-final period', <Chart title="K" periods={periods} series={series} format={eur} />],
  ...TONE_CYCLE.flatMap((tone) => (['columns', 'rows'] as const).map((look): [string, React.ReactElement] => [
    `months ${look}: one signed ${tone} series`, <Chart title="K" look={look} periods={periods} series={signed(tone)} format={eur} />])),
  ['bridge', <Chart variant="bridge" title="K" steps={[{ label: 'Open', value: 900 }, { label: 'Refunds', value: -150 },
    { label: 'Close', kind: 'total' }]} format={eur} />],
  ...(['bars', 'line'] as const).map((shape): [string, React.ReactElement] => [`spark: ${shape}`,
    <Chart variant="spark" title="K" periods={periods} series={[{ ...series[0], shape }]} format={eur} />]),
  ...LOOKS.map(([variant, look]): [string, React.ReactElement] => [`${variant} ${look}`, variant === 'donut'
    ? <Chart variant="donut" look={look as 'thin'} title="K" slices={slices} format={eur} />
    : <Chart variant={variant} look={look as 'thin'} title="K" periods={periods} series={costs} format={eur} />]),
];

it.each(KINDS)('highlights the active mark and dims the rest, by hover and by key: %s', (_, chart) => {
  const style = document.createElement('style');
  style.textContent = sheet;
  document.head.append(style);
  // The rows looks lay out against the plot's width, which JSDOM leaves at zero.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
  render(chart);
  const painted = () => [...plot().querySelectorAll('[class*="ui-chart__tone--"]:not(linearGradient)')]
    .map((el) => ({ el, strength: Number(getComputedStyle(el).opacity || 1) }));
  const dimmed = () => painted().filter((m) => m.strength !== 1);
  /** The parts at full strength, once the check that some are lit and some dim passes. */
  const lit = () => {
    const full = painted().filter((m) => m.strength === 1).map((m) => m.el);
    expect(full.length, 'a part of the active mark keeps full strength').toBeGreaterThan(0);
    expect(dimmed().length, 'and every other mark dims').toBeGreaterThan(0);
    return full.map((el) => el.outerHTML).join();
  };
  expect(dimmed(), 'every mark is at full strength at rest').toEqual([]);
  const ids = [...plot().querySelectorAll('[data-mark]')].map((g) => g.getAttribute('data-mark')!);
  const seen = ids.map((id) => { hover(id); return lit(); });
  expect(new Set(seen).size, 'each mark lights its own parts').toBe(ids.length);
  fireEvent.mouseLeave(plot());
  expect(dimmed(), 'none once the pointer leaves').toEqual([]);
  act(() => frame().focus());
  lit();
  fireEvent.keyDown(frame(), { key: 'End' });
  lit();
});

it('dims in one sheet rule, at once, with no transition', () => {
  const rules = [...sheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*)\{([^}]*)\}/g)];
  expect(rules.filter(([, , body]) => /(^|[\s;])opacity:/.test(body)).map(([, head]) => head.trim().replace(/\s+/g, ' ')),
    'one rule sets a mark\'s strength, and only while a mark is active').toEqual([
    expect.stringMatching(/^\.ui-chart__svg:has\(\.is-active\) :is\([^)]*\):not\(\.is-active\)$/)]);
  expect(rules.filter(([, head, body]) => /ui-chart__(bar|segment|area|line|dot)/.test(head)
    && /transition|animation/.test(body)), 'a hover changes the marks at once').toEqual([]);
});
