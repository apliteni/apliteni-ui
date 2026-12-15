import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, Card, DataTable, DeltaValue, NumericValue, Tooltip } from '@apliteni/apliteni-ui/react';
import { CHART_FLOOR, chartScale } from '@apliteni/apliteni-ui';
import '@apliteni/apliteni-ui/css';
import '@apliteni/apliteni-ui/react/css';
import './layout.css';

const root = document.documentElement;
const variant = root.dataset.variant || 'a';
const theme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
root.dataset.theme = theme;
root.dataset.themeChoice = theme;

const WEEKS = ['16 to 22 Nov', '23 to 29 Nov', '30 Nov to 6 Dec', '7 to 13 Dec'];
const COL = 24;
const HEIGHT = 24;
const INSET = 5;
const POINT = 4;
const WIDTH = COL * WEEKS.length;

const products = [
  { name: 'Harbor CRM', mrr: [4120, 4310, 4590, 4870], cost: [1980, 1900, 1790, 1640] },
  { name: 'Quill Forms', mrr: [2940, 2810, 2650, 2480], cost: [860, 910, 1010, 1120] },
  { name: 'Tide Notes', mrr: [1210, 1210, 1210, 1210], cost: [430, 430, 430, 430] },
  { name: 'Parcel Tracker', mrr: [780, 845, 820, 905], cost: [310, 300, 325, 318] },
  { name: 'Lumen Docs', mrr: [null, null, 96, 140], cost: [null, null, 240, 260] },
  { name: 'Fathom API', mrr: [null, null, null, null], cost: [null, null, null, null] },
];

const sections = [
  { href: '/overview', label: 'Overview', icon: 'chart' },
  { href: '/products', label: 'Products', icon: 'table' },
  { href: '/expenses', label: 'Expenses', icon: 'card' },
  { href: '/settings', label: 'Settings', icon: 'gear' },
];

const amount = (value) => value.toLocaleString('en-US');
const money = (value) => `${amount(value)} €`;
const known = (values) => values.flatMap((value, index) => (value == null ? [] : [index]));

function change(values) {
  if (values[0] == null || values[values.length - 1] == null) return null;
  return (values[values.length - 1] / values[0] - 1) * 100;
}

function changeText(percent) {
  const sign = percent > 0 ? '+' : percent < 0 ? '−' : '';
  return `${sign}${Math.abs(percent).toFixed(1)}%`;
}

function verdict(percent, riseIsGood) {
  if (percent == null || Math.abs(percent) < 0.05) return 'neutral';
  return percent > 0 === riseIsGood ? 'good' : 'bad';
}

function Trend({ title, values, tone, endPoint }) {
  const uid = useId().replace(/:/g, '');
  const [open, setOpen] = useState(null);
  const svg = useRef(null);
  const tip = useRef(null);
  const weeks = known(values);
  const first = weeks[0];
  const last = weeks[weeks.length - 1];
  const scale = chartScale(weeks.map((index) => values[index]), { zero: false, nice: false, floor: CHART_FLOOR });
  const x = (index) => INSET + (index * (WIDTH - INSET * 2)) / (WEEKS.length - 1);
  const y = (value) => INSET + ((scale.max - value) / (scale.max - scale.min)) * (HEIGHT - INSET * 2);
  const top = y(Math.max(...weeks.map((index) => values[index])));
  const line = weeks.map((index, step) => `${step ? 'L' : 'M'}${x(index)} ${y(values[index])}`).join('');
  const marked = open ?? (endPoint ? last : null);

  useLayoutEffect(() => {
    const readout = tip.current;
    if (open === null) {
      if (readout.matches(':popover-open')) readout.hidePopover();
      return;
    }
    if (!readout.matches(':popover-open')) readout.showPopover();
    const zoom = readout.currentCSSZoom || 1;
    const box = svg.current.getBoundingClientRect();
    const view = document.documentElement.clientWidth / zoom;
    const pointX = (box.left + x(open) * (box.width / WIDTH)) / zoom;
    const pointY = (box.top + y(values[open]) * (box.height / HEIGHT)) / zoom;
    const gap = parseFloat(getComputedStyle(readout).getPropertyValue('--ui-tip-gap')) || 8;
    const ideal = pointX - readout.offsetWidth / 2;
    const left = Math.max(gap, Math.min(ideal, view - readout.offsetWidth - gap));
    readout.classList.toggle('is-below', pointY - readout.offsetHeight - gap < 0);
    readout.style.setProperty('--ui-tip-x', `${pointX}px`);
    readout.style.setProperty('--ui-tip-y', `${pointY}px`);
    readout.style.setProperty('--ui-tip-shift', `${left - ideal}px`);
  }, [open]);

  useEffect(() => {
    if (open === null) return undefined;
    const close = () => setOpen(null);
    const outside = (event) => { if (!svg.current.contains(event.target)) close(); };
    const escape = (event) => { if (event.key === 'Escape') close(); };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape, true);
    document.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape, true);
      document.removeEventListener('scroll', close, true);
    };
  }, [open]);

  return <div className="trend ui-chart ui-chart--spark">
    <div className="ui-chart__frame ui-tip-host">
      <div className="ui-chart__plot" style={{ '--ui-chart-cols': WEEKS.length }}>
        <svg ref={svg} className="ui-chart__svg" style={{ '--ui-chart-box': `${HEIGHT}px` }} role="img"
          aria-label={`${title}. ${values.map((value, index) => `${WEEKS[index]}: ${value == null ? "not available" : money(value)}`).join(". ")}.`}
          width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <defs>
            <linearGradient id={`${uid}-ramp`} className={`ui-chart__tone--${tone}`} gradientUnits="userSpaceOnUse"
              x1="0" x2="0" y1={HEIGHT} y2={top}>
              <stop className="ui-chart__fill-floor" offset="0" />
              <stop className="ui-chart__fill-top" offset="1" />
            </linearGradient>
          </defs>
          <path className={`ui-chart__line-fill ui-chart__tone--${tone}`} style={{ '--ui-chart-paint': `url(#${uid}-ramp)` }}
            d={`M${x(first)} ${HEIGHT}${line.replace('M', 'L')}L${x(last)} ${HEIGHT}Z`} />
          <path className={`ui-chart__line ui-chart__tone--${tone}`} d={line} />
          {marked !== null && <>
            <circle className="ui-chart__dot-casing" cx={x(marked)} cy={y(values[marked])} r={POINT} />
            <circle className={`ui-chart__dot ui-chart__tone--${tone}${open === null ? '' : ' is-active'}`}
              cx={x(marked)} cy={y(values[marked])} r={POINT - 1} />
          </>}
          {weeks.map((index) => <rect key={index} data-mark="" className="ui-chart__hit"
            x={index * COL} y="0" width={COL} height={HEIGHT}
            onPointerEnter={(event) => { if (event.pointerType === 'mouse') setOpen(index); }}
            onPointerLeave={(event) => { if (event.pointerType === 'mouse') setOpen(null); }}
            onPointerDown={(event) => { if (event.pointerType !== 'mouse') setOpen(open === index ? null : index); }} />)}
        </svg>
      </div>
      <span ref={tip} className={`ui-tip${open === null ? '' : ' is-open'}`} popover="manual" aria-hidden="true">
        <span className="ui-tip__label">{open === null ? '' : WEEKS[open]}</span>
        <span className="ui-tip__value">{open === null ? '' : money(values[open])}</span>
      </span>
    </div>
  </div>;
}

function TrendCell({ row, metric, label, riseIsGood, basis }) {
  const values = row[metric];
  if (known(values).length < 2) return <NumericValue missing="No trend yet" />;
  const percent = change(values);
  const mood = verdict(percent, riseIsGood);
  const tone = variant === 'c' ? mood : 'accent';
  const chart = <Trend title={`${row.name} ${label}`} values={values} tone={tone} endPoint={variant === 'b'} />;
  if (variant !== 'c') return chart;
  return <div className="trend-pair">
    {chart}
    <span className="trend-change">
      {percent == null
        ? <NumericValue missing="No figure 4 weeks ago" />
        : <DeltaValue value={changeText(percent)} basisId={basis}
          tone={mood === 'good' ? 'success' : mood === 'bad' ? 'danger' : 'neutral'} />}
    </span>
  </div>;
}

const figure = (values) => {
  const value = values[values.length - 1];
  return <NumericValue value={value == null ? null : amount(value)} unit="€" />;
};

const columns = [
  { key: 'name', label: 'Product', rowHeader: true, cell: 'title' },
  { key: 'mrr', label: <Tooltip text="Monthly recurring revenue">MRR</Tooltip>, num: true, render: (row) => figure(row.mrr) },
  { key: 'mrrTrend', label: <Tooltip text="Change from 16 to 22 Nov to 7 to 13 Dec"><span id="basis-mrr">4 weeks</span></Tooltip>,
    render: (row) => <TrendCell row={row} metric="mrr" label="MRR" riseIsGood basis="basis-mrr" /> },
  { key: 'cost', label: 'Expenses', num: true, render: (row) => figure(row.cost) },
  { key: 'costTrend', label: <Tooltip text="Change from 16 to 22 Nov to 7 to 13 Dec"><span id="basis-cost">4 weeks</span></Tooltip>,
    render: (row) => <TrendCell row={row} metric="cost" label="expenses" riseIsGood={false} basis="basis-cost" /> },
];

function App() {
  return <AppShell sections={sections} pathname="/products" title="Products" word="Ledger" width="wide"
    account={{ name: 'Mara Lindqvist', email: 'mara@example.com' }} onSignOut={() => {}}
    renderLink={(section, props) => <a {...props} onClick={(event) => { props.onClick?.(event); event.preventDefault(); }} />}>
    <p className="ui-wizard__state">All data is fabricated.</p>
    <Card>
      <DataTable columns={columns} rows={products} selectable={false} pager={false} scrollLabel="Products"
        caption="Products with the MRR, the expenses and a 4-week trend of each" />
    </Card>
  </AppShell>;
}

createRoot(document.getElementById('root')).render(<App />);
