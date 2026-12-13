import { useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { safeUrl } from '@apliteni/apliteni-ui';
import { Icon } from '../../../react/src/primitives/Icon';
import { GROUP, HelpButton, NONE_LINE, useMarks } from './marks';

export type SidebarNavStatus = { text: string; tone?: 'danger' | 'warn' };
type Row = { id: string; label: string; href?: string; icon?: string };
type Section = { label?: string; items: Row[] };
export type SidebarNavSections = Section[];
type Shared = {
  active?: string;
  activeIs?: 'page' | 'section';
  renderLink?: (item: Row, props: ComponentPropsWithoutRef<'a'>) => ReactNode;
};

function NavRow({ item, mark, active, activeIs, renderLink }: Shared & { item: Row; mark: boolean }) {
  const { values, pathname } = useMarks();
  const value = mark ? values[item.id] : undefined;
  const current = item.id === active;
  const props: ComponentPropsWithoutRef<'a'> = {
    className: `ui-nav__item${current ? ' is-active' : ''}${value ? ' mark-row--value' : ''}`,
    'aria-label': value ? `${item.label}, ${value}` : item.label,
    href: safeUrl(item.href ?? `#${item.id}`),
    'aria-current': current ? item.id === pathname || activeIs !== 'section' ? 'page' : 'true' : undefined,
    children: <>
      <span className="ui-nav__ic"><Icon name={item.icon!} /></span>
      <span className="ui-nav__label">{item.label}</span>
      {value && <>{' '}<span className="mark-row__value">{value}</span></>}
    </>,
  };
  return <li>{renderLink ? renderLink(item, props) : <a {...props} />}</li>;
}

function NavSection({ section, ...shared }: Shared & { section: Section }) {
  const uid = useId();
  const mark = section.label === GROUP;
  const caption = section.label && <div className={`ui-nav__cap${mark ? ' mark-group__cap' : ''}`} id={uid}>{section.label}</div>;
  return <div className={`ui-nav__section${mark ? ' mark-group' : ''}`}>
    {mark ? <div className="mark-group__head">{caption}<HelpButton /></div> : caption}
    {mark && !section.items.length
      ? <p className="mark-group__none">{NONE_LINE}</p>
      : <ul className="ui-nav__list" aria-labelledby={section.label ? uid : undefined}>
        {section.items.map(item => <NavRow key={item.id} item={item} mark={mark} {...shared} />)}
      </ul>}
  </div>;
}

export function SidebarNav({ sections, 'aria-label': label = 'Sidebar', ...shared }: Shared & { sections: Section[]; 'aria-label'?: string }) {
  return <nav aria-label={label} className="ui-nav ui-nav--side">
    {sections.map((section, index) => <NavSection key={index} section={section} {...shared} />)}
  </nav>;
}
