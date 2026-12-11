import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { icon as kitIcon, prism, safeUrl } from '@apliteni/apliteni-ui';
import { useKitWords } from './KitWords';

export type FooterLink = { label: string; href?: string; target?: string };
export type FooterColumn = { title?: string; links: FooterLink[] };
export type FooterSocial = { label: string; href?: string; icon?: 'github' | 'x' | 'linkedin' | 'mail' };

export type FooterProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** `full` is the marketing footer, `slim` a single legal row, `app` the in-product row. */
  variant?: 'full' | 'slim' | 'app';
  /** Product word beside the mark. Default `Strategy`. */
  word?: string;
  brandHref?: string;
  /** Replaces the lockup. `false` hides the whole brand block: lockup, tagline and social links. Full variant only. */
  brand?: ReactNode | false;
  /** Short line under the brand. Full variant only. */
  tagline?: string;
  /** Link columns. Side by side above the phone step, stacked on a phone. Full variant only. */
  columns?: FooterColumn[];
  /** Contents of the link navigation. Takes the place of `columns`. Full variant only. */
  links?: ReactNode;
  social?: FooterSocial[];
  legal?: ReactNode;
  legalLinks?: FooterLink[];
  /** Slot for a control such as `<ThemeToggle>`. */
  switcher?: ReactNode;
};

// The kit glyph that draws each social link. `x` is the kit's X brand mark.
const SOCIAL_ICONS: Record<NonNullable<FooterSocial['icon']>, string> = {
  github: 'github', x: 'xBrand', linkedin: 'linkedin', mail: 'mail',
};

const escapeText = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function Legal({ legal, legalLinks, switcher }: Pick<FooterProps, 'legal' | 'legalLinks' | 'switcher'>) {
  const words = useKitWords();
  return <div className="ui-footer__bar">
    <span className="ui-footer__legal">{legal}</span>
    {legalLinks && legalLinks.length > 0 && <nav className="ui-footer__legal-links" aria-label={words.legal}>
      {legalLinks.map(({ label, href: to }) => <a key={label} href={safeUrl(to ?? '#')}>{label}</a>)}
    </nav>}
    {switcher ? <div className="ui-footer__switcher">{switcher}</div> : null}
  </div>;
}

export function Footer({
  variant = 'full', word = 'Strategy', brandHref = '/', brand, tagline, columns = [], links, social = [],
  legal = `© ${new Date().getFullYear()} Apliteni`, legalLinks = [], switcher, className, ...rest
}: FooterProps) {
  const uid = useId();
  const words = useKitWords();
  const cls = ['ui-footer', `ui-footer--${variant}`, className].filter(Boolean).join(' ');
  const bar = <Legal legal={legal} legalLinks={legalLinks} switcher={switcher} />;
  if (variant !== 'full') {
    return <footer {...rest} className={cls} role="contentinfo"><div className="ui-footer__in">{bar}</div></footer>;
  }
  const mark = prism(uid.replace(/:/g, ''), 22);
  const lockup = brand ?? <a className="brand" href={safeUrl(brandHref)} aria-label={`Apliteni ${word}`}
    dangerouslySetInnerHTML={{ __html: `${mark}<span>${escapeText(word)}</span>` }} />;
  return <footer {...rest} className={cls} role="contentinfo"><div className="ui-footer__in">
    <div className="ui-footer__top">
      {brand !== false && <div className="ui-footer__brand">
        {lockup}
        {tagline && <p className="ui-footer__tagline">{tagline}</p>}
        {social.length > 0 && <div className="ui-footer__socials">
          {social.map(({ label, href: to, icon = 'github' }) => {
            return <a key={label} className="ui-footer__social" href={safeUrl(to ?? '#')} aria-label={label}
              dangerouslySetInnerHTML={{ __html: kitIcon(SOCIAL_ICONS[icon]) }} />;
          })}
        </div>}
      </div>}
      {(links || columns.length > 0) && <nav className="ui-footer__nav" aria-label={words.footer}>
        {links ?? columns.map(({ title, links: columnLinks }, i) => <div key={title ?? i} className="ui-footer__col">
          {title && <h2 className="ui-footer__col-title">{title}</h2>}
          <ul className="ui-footer__links">
            {columnLinks.map(({ label, href: to, target }) => <li key={label}>
              <a href={safeUrl(to ?? '#')} target={target} rel={target ? 'noreferrer' : undefined}>{label}</a>
            </li>)}
          </ul>
        </div>)}
      </nav>}
    </div>
    {bar}
  </div></footer>;
}
