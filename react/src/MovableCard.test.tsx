import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import axe from 'axe-core';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CardSlot, MovableCard } from './MovableCard';
import { Avatar } from './primitives/Avatar';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

afterEach(() => { cleanup(); document.head.replaceChildren(); });

it('is one named Tab stop that the browser can drag, with its heading, body and action', () => {
  render(<MovableCard title={<a href="#t1">Send the report</a>} label="Send the report" action={<button type="button">Actions</button>}>
    <p>Ada Lovelace</p>
  </MovableCard>);
  const card = screen.getByRole('group', { name: 'Send the report' });
  expect(card).toHaveAttribute('draggable', 'true');
  expect(card).toHaveAttribute('tabindex', '0');
  expect(card.className).toBe('ui-card ui-card--movable');
  expect(screen.getByRole('heading', { level: 3, name: 'Send the report' })).toHaveClass('ui-card__title');
  expect(card.querySelector('.ui-card__action > button')).not.toBeNull();
  expect(card.outerHTML).toBe('<div draggable="true" tabindex="0" role="group" aria-label="Send the report" class="ui-card ui-card--movable">'
    + '<div class="ui-card__body"><h3 class="ui-card__title"><a href="#t1">Send the report</a></h3><p>Ada Lovelace</p></div>'
    + '<span class="ui-card__action"><button type="button">Actions</button></span></div>');
});

it('takes the title, facts rows and an end as parts in the order that the app gives', () => {
  render(<MovableCard label="Update the vendor list" level={4}>
    <MovableCard.Facts><span>To do</span></MovableCard.Facts>
    <MovableCard.Title><a href="#t2">Update the vendor list</a></MovableCard.Title>
    <MovableCard.Facts><span>Lea Brandt</span><MovableCard.End><span>3 days late</span></MovableCard.End></MovableCard.Facts>
  </MovableCard>);
  const body = screen.getByRole('group').querySelector('.ui-card__body') as HTMLElement;
  expect([...body.children].map((part) => part.className)).toEqual(['ui-card__facts', 'ui-card__title', 'ui-card__facts']);
  expect(screen.getByRole('heading', { level: 4, name: 'Update the vendor list' })).toHaveClass('ui-card__title');
  expect(screen.getByText('3 days late').parentElement).toHaveClass('ui-card__end');
});

it('lays a facts row out on one wrapping line, 12px apart, and the end pushed to the end edge by a logical margin', () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: `:root { --space-3: 12px; }\n${read('../../src/styles/card.css')}` }));
  render(<MovableCard label="Plan the team offsite" title="Plan the team offsite">
    <MovableCard.Facts><span>18 Nov</span><MovableCard.End><span>AL</span></MovableCard.End></MovableCard.Facts>
  </MovableCard>);
  const facts = getComputedStyle(document.querySelector('.ui-card__facts') as HTMLElement);
  expect([facts.display, facts.flexWrap, facts.alignItems, facts.gap, facts.minWidth]).toEqual(['flex', 'wrap', 'center', '12px', '0px']);
  const item = getComputedStyle(screen.getByText('18 Nov'));
  expect([item.display, item.alignItems, item.minWidth]).toEqual(['flex', 'center', '0px']);
  const end = getComputedStyle(document.querySelector('.ui-card__end') as HTMLElement);
  expect([end.display, end.marginInlineStart, end.flexShrink]).toEqual(['flex', 'auto', '1']);
});

it('names an avatar that stands alone and hides an avatar beside its name', () => {
  const { container } = render(<><Avatar name="Avery Lane" alone /><span><Avatar name="Lea Brandt" />Lea Brandt</span></>);
  const alone = screen.getByRole('img', { name: 'Avery Lane' });
  expect(alone).toHaveAttribute('title', 'Avery Lane');
  expect(alone).not.toHaveAttribute('aria-hidden');
  expect(container.querySelector('[data-letters="LB"]')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.queryByRole('img', { name: 'Lea Brandt' })).toBeNull();
});

it('marks a held card and takes a heading level under its column', () => {
  render(<MovableCard title="Send the report" label="Send the report" level={4} held />);
  expect(screen.getByRole('group')).toHaveClass('is-held');
  expect(screen.getByRole('heading', { level: 4 })).toBeInTheDocument();
});

it('draws a target slot that a screen reader skips, as tall as the card', () => {
  const { container } = render(<CardSlot height={96} />);
  const slot = container.firstElementChild as HTMLElement;
  expect(slot.className).toBe('ui-card-slot');
  expect(slot).toHaveAttribute('aria-hidden', 'true');
  expect(slot.style.blockSize).toBe('96px');
});

it('has no axe violation', async () => {
  const { container } = render(<MovableCard label="Send the report" action={<button type="button">Actions</button>}>
    <MovableCard.Title>Send the report</MovableCard.Title>
    <MovableCard.Facts><Avatar name="Avery Lane" alone /><MovableCard.End><span>2 Dec</span></MovableCard.End></MovableCard.Facts>
  </MovableCard>);
  expect((await axe.run(container)).violations).toEqual([]);
});
