// Shared site chrome — ONE topbar, footer, and theme/accent script across every
// page (landing + changelog). build.mjs injects these via {{TOPBAR}} / {{FOOTER}} /
// {{CHROME_CSS}} / {{CHROME_JS}} placeholders, so the marketing shell has a single
// source of truth. Edit here, both pages follow. The topbar itself is the kit's own
// .topbar component — the site eats its own dog food.

const BRAND = `<a class="brand" href="/" aria-label="apliteni ui" style="text-decoration:none">
      <svg viewBox="0 0 32 32" width="23" height="23" aria-hidden="true"><defs><clipPath id="pr"><rect x="1" y="1" width="30" height="30" rx="9"/></clipPath></defs><g clip-path="url(#pr)"><rect x="1" y="1" width="15" height="15" fill="#9b5dff"/><rect x="16" y="1" width="15" height="15" fill="#ff6a3d"/><rect x="1" y="16" width="15" height="15" fill="#3b9dff"/><rect x="16" y="16" width="15" height="15" fill="#16c98a"/></g></svg>
      <span class="brand__word">apliteni<span style="color:var(--accent)">-</span>ui</span>
    </a>`;

// active: '' on the landing, 'changelog' on the changelog page (marks the nav link).
//
// Guidelines points into Storybook, in the deeplink form site/changelog.mjs uses
// for every story it cites. It is a nav item rather than a hero button because the
// rules are a place you go back to, and the hero is read once.
//
// The version chip carries hide-sm: with two nav links beside it the row is 45px
// wider than a 375px phone, and the chip is the one item there nobody came for.
export function topbar(active = '') {
  const on = (k) => (active === k ? ' on' : '');
  return `<header class="topbar site-topbar">
  <div class="topbar__in">
    ${BRAND}
    <span class="ver hide-sm">{{VERSION}}</span>
    <span class="spacer"></span>
    <a class="lk" href="/storybook/?path=/story/guidelines-overview--overview">Guidelines</a>
    <a class="lk${on('changelog')}" href="/changelog/">Changelog</a>
    <a class="lk hide-sm" href="https://github.com/apliteni/apliteni-ui">GitHub</a>
    <button class="toggle" id="tgl" aria-label="Theme: Dark. Switch to light." title="Theme: Dark. Switch to light."><span class="ic" id="tglIc"></span></button>
  </div>
</header>`;
}

// Each dot carries its name and its state, the way the kit's own accentPicker()
// does (src/components/index.js): `aria-label` is the whole accessible name,
// because the control is a colour and nothing else, and `aria-pressed` says which
// one is on — the `.on` class said that to sighted readers only. #482
const ACCENTS = `<div class="accents" role="group" aria-label="Accent">
        <button data-acc="default" class="on" style="background:linear-gradient(135deg,#bd8cff,#b479ff)" title="Nebula" aria-label="Nebula accent" aria-pressed="true"></button>
        <button data-acc="phoenix" style="background:linear-gradient(135deg,#ff8a5c,#ff6a3d)" title="Phoenix" aria-label="Phoenix accent" aria-pressed="false"></button>
        <button data-acc="ocean" style="background:linear-gradient(135deg,#5ab0ff,#3b9dff)" title="Ocean" aria-label="Ocean accent" aria-pressed="false"></button>
        <button data-acc="emerald" style="background:linear-gradient(135deg,#3ad9a0,#16c98a)" title="Emerald" aria-label="Emerald accent" aria-pressed="false"></button>
      </div>`;

export function footer() {
  return `<footer class="site-footer">
  <div class="site-footer__in">
    <span>© <a href="https://apliteni.com">Apliteni</a></span>
    <div style="display:flex;align-items:center;gap:11px">
      ${ACCENTS}
    </div>
    <span style="display:flex;gap:22px">
      <a href="https://github.com/apliteni/apliteni-ui">GitHub</a>
    </span>
  </div>
</footer>`;
}

// Chrome-only CSS (topbar + accents + footer). Page-specific styles stay in each page.
export const CHROME_CSS = `
  /* Crossfade the page snapshot without replacing any control's transitions. */
  ::view-transition-group(root),
  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation-duration: var(--dur-fast);
    animation-timing-function: var(--ease);
  }
  ::view-transition { pointer-events: none; }
  @media (prefers-reduced-motion: reduce) {
    ::view-transition-group(root),
    ::view-transition-old(root),
    ::view-transition-new(root) { animation: none; }
  }
  .site-topbar { position: sticky; top: 0; z-index: 20; height: 60px;
    background: color-mix(in srgb, var(--bg) 80%, transparent); backdrop-filter: blur(14px);
    border-bottom: 0; }
  /* No max-width here any more. This line used to override the kit's own
     .topbar__in from 1180px down to 1120px — the site paying a declaration to
     disagree with the component it borrows. The kit is --container now, and
     --container is this number, so the override has nothing left to do. The
     padding and gap are still the site's own. See issue #198. */
  .site-topbar .topbar__in { padding: 0 clamp(18px, 4vw, 34px); gap: 15px; }
  .site-topbar .brand__word { font-size: 15px; letter-spacing: -0.01em; }
  .site-topbar .lk { color: var(--dim); font-size: 14px; text-decoration: none; transition: color .15s ease; }
  .site-topbar .lk:hover { color: var(--strong); }
  .site-topbar .lk.on { color: var(--strong); }
  /* The kit's ring on the chrome's own controls. Without these three rules the
     nav links, the accent dots and the footer links fall back to the browser's
     outline, which ignores the accent and is black in both themes. #482 */
  .site-topbar .lk:focus-visible { outline: var(--ring); outline-offset: var(--ring-offset); border-radius: var(--radius-xs); }
  .ver { font-size: 11px; font-weight: 600; letter-spacing: .03em; color: var(--muted); background: var(--surface-2); border-radius: 999px; padding: 3px 9px; }

  .accents { display: inline-flex; gap: 9px; }
  .accents button { width: 22px; height: 22px; border-radius: 50%; border: 0; cursor: pointer; box-shadow: 0 0 0 2px var(--bg); transition: transform .15s; }
  .accents button:hover { transform: scale(1.12); }
  /* The selected dot's own accent ring stands aside under the band, the way this PR's
     kit hover rules do, leaving the circle the page-coloured band every dot carries.
     While \`--ring\` was a box-shadow the focus rule REPLACED this ring; an outline does
     not, and the two fuse — the shadow fills 0-2px outside the border box and the band
     1-3px, so a focused selected dot measured one flush 3px accent edge instead of the
     kit's 2px at a 1px offset. Written as \`:not(:focus-visible)\` rather than as a
     box-shadow under \`:focus-visible\`, which would be a second indicator beside the
     band and is what react/src/focus-ring.test.tsx reads for. #578 */
  .accents button.on:not(:focus-visible) { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--accent); }
  .accents button:focus-visible { outline: var(--ring); outline-offset: var(--ring-offset); }

  .site-footer { border-top: 1px solid var(--border); padding: 34px 0; margin-top: 20px; }
  .site-footer__in { max-width: var(--container); margin: 0 auto; padding: 0 clamp(18px, 4vw, 34px);
    display: flex; justify-content: space-between; align-items: center; gap: 20px; flex-wrap: wrap;
    color: var(--muted); font-size: 13px; }
  .site-footer a { color: var(--muted); text-decoration: none; transition: color .15s ease; }
  .site-footer a:hover { color: var(--strong); text-decoration: underline; text-underline-offset: 3px; }
  .site-footer a:focus-visible { outline: var(--ring); outline-offset: var(--ring-offset); border-radius: var(--radius-xs); }
  @media (max-width: 560px) {
    .site-topbar .hide-sm { display: none; }
    /* The bar keeps four items on a phone — brand, two nav links, theme — and
       none of them wraps, so the row's own gap is the last thing left to give.
       The kit's phone grid is for the Deck/Text and version rows that this bar does
       not have, so the four items stay on the one 60px row. */
    .site-topbar .topbar__in { display: flex; gap: 6px; padding: 0 18px; }
    .site-topbar .topbar__in > .spacer { display: block; }
    .site-topbar .lk { font-size: 13px; }
  }
`;

// Theme + accent behaviour. One localStorage namespace (apliteni-ui-*) so a choice
// on the landing carries over to the changelog and vice-versa.
export const CHROME_JS = `
  var root = document.documentElement;
  // Only user actions crossfade; restoring saved colours stays synchronous.
  function changeColors(update){
    if (!document.startViewTransition || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { update(); return; }
    document.startViewTransition(update);
  }
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  // Same convention as the kit's own toggle (src/components/topbar.js): the
  // control reports the theme you are IN — moon while dark, sun while light —
  // and the announced name moves with it, so a screen-reader user can find out
  // which theme is on instead of hearing one static "Toggle theme".
  function themeName(t){ return t==='light' ? 'Theme: Light. Switch to dark.' : 'Theme: Dark. Switch to light.'; }
  function applyTheme(t){ root.setAttribute('data-theme', t); document.getElementById('tglIc').innerHTML = t==='dark'?MOON:SUN; var b = document.getElementById('tgl'), n = themeName(t); b.setAttribute('aria-label', n); b.setAttribute('title', n); try{localStorage.setItem('apliteni-ui-theme',t);}catch(e){} }
  var savedT = null; try{ savedT = localStorage.getItem('apliteni-ui-theme'); }catch(e){}
  applyTheme(savedT || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  document.getElementById('tgl').addEventListener('click', function(){ changeColors(function(){ applyTheme(root.getAttribute('data-theme')==='dark'?'light':'dark'); }); });

  function applyAccent(a){ if(a==='default') root.removeAttribute('data-accent'); else root.setAttribute('data-accent', a); document.querySelectorAll('.accents button').forEach(function(b){ var on = b.getAttribute('data-acc')===a; b.classList.toggle('on', on); if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); try{localStorage.setItem('apliteni-ui-accent',a);}catch(e){} }
  var savedA = null; try{ savedA = localStorage.getItem('apliteni-ui-accent'); }catch(e){}
  if (savedA) applyAccent(savedA);
  document.querySelectorAll('.accents button').forEach(function(b){ b.addEventListener('click', function(){
    var a = b.getAttribute('data-acc');
    changeColors(function(){ applyAccent(a); });
  }); });

  // Segmented controls (.ui-seg) — a radio group of tiles (#979). This is the
  // site's copy of what wireTopbar() does for the kit (see the .ui-seg block in
  // src/components/topbar.js): click selects, ArrowLeft/ArrowRight move and wrap,
  // Home/End jump to the ends, and the strip keeps ONE Tab stop — selecting an
  // option hands it the tabindex and takes it off the rest. Keep the two in step;
  // a reader who studies both must not be taught two answers. site/segmented.test.js
  // imports the kit's own segmented() + wireTopbar() and fails if they drift apart.
  document.querySelectorAll('.ui-seg').forEach(function(seg){
    var btns = function(){ return Array.prototype.slice.call(seg.querySelectorAll('button')); };
    var select = function(b, focus){
      btns().forEach(function(x){
        var on = x === b;
        x.classList.toggle('is-active', on);
        // Mirror whichever the button declares and never invent the other, the
        // same rule the kit follows for older hand-written .ui-seg markup.
        if (x.hasAttribute('aria-checked')) x.setAttribute('aria-checked', on ? 'true' : 'false');
        if (x.hasAttribute('aria-pressed')) x.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (x.hasAttribute('aria-selected')) x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
      });
      if (focus) b.focus();
    };
    seg.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b || !seg.contains(b)) return;
      select(b);
    });
    seg.addEventListener('keydown', function(e){
      var b = e.target.closest('button'); if(!b || !seg.contains(b)) return;
      var all = btns(), i = all.indexOf(b), n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % all.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + all.length) % all.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = all.length - 1;
      if (n === null) return;
      e.preventDefault();
      select(all[n], true);
    });
  });
`;
