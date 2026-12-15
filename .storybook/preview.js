// The one Storybook's preview (#429, PR 4): every story is React now, so the
// decorator renders the story and sets the theme and accent on the document root,
// and the vanilla kit's behaviour wiring is gone with the vanilla stories.
import { createElement, useEffect } from 'react';
import '@apliteni/apliteni-ui/css';
import { wireStoryLinks } from '../stories/lib/story-link.js';
import { redirectedSearch } from './redirects.js';
import { drawnTheme } from './theme-choice.js';

// A bare preview opened on an old component id (iframe.html?id=…) renders its React story.
const moved = redirectedSearch(window.location.search);
if (moved) window.history.replaceState(null, '', `${window.location.pathname}${moved}${window.location.hash}`);

// Load both faces once (Storybook manager/preview iframe). The kit names two
// families — Poppins for --font-display, IBM Plex Sans for --font-sans — and a
// token whose family never loads is a token that silently resolves to the system
// fallback, which is the failure scripts/font-loading.test.js exists to catch.
// Weights 300-700 in both, the span --weight-light .. --weight-bold covers.
if (!document.getElementById('ui-fonts')) {
  const pre1 = document.createElement('link');
  pre1.rel = 'preconnect'; pre1.href = 'https://fonts.gstatic.com'; pre1.crossOrigin = 'anonymous';
  const link = document.createElement('link');
  link.id = 'ui-fonts'; link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700'
    + '&family=IBM+Plex+Sans:wght@300;400;500;600;700&display=swap';
  document.head.append(pre1, link);
}

// ---- Component inspector (dev-only) -------------------------------------
// Toolbar toggle that boxes every kit component on the rendered story and
// labels it with the factory name. Non-mutating: draws a fixed overlay from
// getBoundingClientRect so it never shifts component layout. Answers
// "what components is this prototype page composed from?" visually.
const UI_MAP = [
  ['.topbar', 'topbar'], ['.ui-footer', 'footer'], ['.ui-hero', 'hero'],
  ['.ui-stats', 'statBand'], ['.ui-card', 'card'], ['.ui-callout', 'callout'],
  ['.ui-btn', 'button'], ['.ui-badge', 'badge'], ['.ui-pill', 'pill'], ['.ui-dot', 'statusDot'],
  ['.ui-seg', 'segmented'], ['.ui-tabs', 'tabs'], ['.ui-nav', 'nav'], ['.ui-drawer', 'drawer'],
  ['.ui-confirm', 'confirm'],
  ['.ui-dropdown', 'dropdown'], ['.ui-toast', 'toast'], ['.ui-empty', 'emptyState'],
  ['.ui-table', 'table'], ['.ui-field', 'field'], ['.ui-input', 'input'], ['.ui-textarea', 'textarea'],
  ['.ui-select', 'select'], ['.ui-switch', 'switchToggle'], ['.ui-check', 'checkbox'], ['.ui-snippet', 'snippet'],
];
let _inspectCleanup = null;
function paintInspector(on) {
  if (_inspectCleanup) { _inspectCleanup(); _inspectCleanup = null; }
  document.getElementById('ui-inspect-layer')?.remove();
  if (on !== 'on') return;
  const cs = getComputedStyle(document.documentElement);
  const accent = cs.getPropertyValue('--accent').trim() || '#b479ff';
  const layer = document.createElement('div');
  layer.id = 'ui-inspect-layer';
  Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '2147483000' });
  document.body.appendChild(layer);
  const root = document.getElementById('storybook-root') || document.body;
  const paint = () => {
    layer.innerHTML = '';
    const seen = new Set();
    for (const [sel, name] of UI_MAP) {
      root.querySelectorAll(sel).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        const box = document.createElement('div');
        Object.assign(box.style, {
          position: 'fixed', left: `${r.left}px`, top: `${r.top}px`,
          width: `${r.width}px`, height: `${r.height}px`,
          outline: `1px solid ${accent}`, outlineOffset: '-1px', borderRadius: '4px',
        });
        const tag = document.createElement('span');
        tag.textContent = name;
        Object.assign(tag.style, {
          position: 'absolute', left: '0', top: '0',
          transform: r.top < 16 ? 'none' : 'translateY(-100%)',
          background: accent, color: '#fff', font: '600 10px/1.5 ui-monospace,monospace',
          padding: '1px 5px', borderRadius: '4px 4px 4px 0', whiteSpace: 'nowrap',
        });
        box.appendChild(tag);
        layer.appendChild(box);
      });
    }
  };
  paint();
  const repaint = () => paint();
  window.addEventListener('scroll', repaint, true);
  window.addEventListener('resize', repaint);
  _inspectCleanup = () => {
    window.removeEventListener('scroll', repaint, true);
    window.removeEventListener('resize', repaint);
  };
}

// Paints the inspector over the story once it has laid out, and clears it when off.
function Inspector({ mode, children }) {
  useEffect(() => {
    const frame = requestAnimationFrame(() => paintInspector(mode));
    return () => cancelAnimationFrame(frame);
  });
  return children;
}

/** @type { import('@storybook/react').Preview } */
const preview = {
  parameters: {
    layout: 'centered',
    backgrounds: { disable: true }, // theme decorator owns the canvas colour
    options: {
      storySort: {
        order: [
          'Foundations', ['Colors', 'Typography', 'Spacing & Radius', 'Elevation', 'Backgrounds', 'Motion', 'Iconography', 'Brand', 'Brand primitives'],
          'Guidelines', ['Overview', 'The page', 'Dashboards and reports', 'Charts', 'Destructive actions', 'Colour and theming', 'The full state set', 'Empty states', 'Component choice', 'Microcopy and tone', 'Text length', 'Labels and titles', 'Button labels', 'Iconography', 'Layout', 'Spacing', 'Content emphasis', 'Dense tables', 'Accessibility minimums', 'Pagination', 'Drawers', 'File drop', 'Motion', 'The command palette', 'Going back', 'Account and settings', 'Notifications', 'Session expired', 'Three-column page', 'Wizard', 'Dropdown', 'Task list', 'Notification email', 'Selection bar', 'Toast', 'Cards'],
          'Components', ['Button', 'Badge & Status', 'Avatar', 'Card', 'Card layouts', 'Segmented', 'Tabs', 'NavTabs', 'Fields', 'SearchField', 'FilterBar', 'Date picker', 'Dropdown', 'Dropdown placement', 'Switch & Checkbox', 'Tooltip', 'Snippet', 'SidebarNav', 'BackLink', 'AppShell', 'AppShell bookmarks', 'TopBar', 'Footer', 'Drawer', 'Modal', 'Confirm', 'Command palette', 'EmptyState', 'Loading', 'Success', 'Toast', 'Callout', 'Callout banner', 'DataTable', 'DataTable ledgers', 'DataTable members', 'Pagination', 'SelectionBar', 'Stat band', 'File drop', 'KeyValueList', 'Proposed value', 'Chart', 'Timeline', 'Split layout', 'Three-column page', 'Wizard', 'ThemeChoice', 'ThemeToggle', 'AccountWindow', 'Finance composition'],
          'Showcases', ['Landing Page', 'Sign In (OAuth2)', 'Consent', 'Profile', 'Preferences', 'Access & Agents', 'Split layout', 'Tasks', 'Task mail', 'Selected rows', 'Denied'],
        ],
      },
    },
    controls: { expanded: true, matchers: { color: /(background|color)$/i } },
    // Low-noise a11y: gate on real WCAG 2.0/2.1 A+AA failures only, not
    // best-practice heuristics (e.g. `region`, which just flags story content
    // living outside a landmark inside the Storybook iframe). Colour contrast is
    // owned by the design tokens, verified visually — not by axe in an iframe.
    // Same rule set the CI gate runs (stories/a11y.test.js), so the panel and CI
    // never disagree.
    a11y: {
      context: '#storybook-root',
      options: {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      },
    },
  },

  // Why: Storybook 11 seeds globals only from initialGlobals and ignores defaultValue.
  initialGlobals: {
    theme: 'dark',
    inspect: 'off',
    accent: 'default',
  },

  globalTypes: {
    // No `toolbar` block, so Storybook draws no dropdown for this one: with two
    // values a menu is pure overhead, and the toolbar tool registered in
    // manager.js flips the same global in one click. The global and its default
    // are unchanged — everything that reads `theme` still reads `theme`.
    theme: {
      description: 'Deck theme',
    },
    inspect: {
      description: 'Component inspector',
    },
    accent: {
      description: 'Accent sub-theme',
      toolbar: {
        title: 'Accent',
        icon: 'paintbrush',
        items: [
          { value: 'default', title: 'Nebula (purple)' },
          { value: 'phoenix', title: 'Phoenix (ember)' },
          { value: 'ocean', title: 'Ocean (azure)' },
          { value: 'emerald', title: 'Emerald (jade)' },
        ],
        dynamicTitle: true,
      },
    },
  },

  decorators: [
    (Story, ctx) => {
      // Before the first story renders, because what it answers is the arrival this
      // frame was already asked for. stories/lib/story-link.js wires it once.
      wireStoryLinks();
      // `auto` is a choice a page can make, so it stays `auto` and follows the browser.
      const choice = ctx.globals.theme === 'light' || ctx.globals.theme === 'auto' ? ctx.globals.theme : 'dark';
      const accent = ctx.globals.accent || 'default';
      const root = document.documentElement;
      // The choice first, so the React ThemeToggle reads it rather than a stored one.
      root.setAttribute('data-theme-choice', choice);
      root.setAttribute('data-theme', drawnTheme(choice));
      window.dispatchEvent(new Event('apliteni-theme-choice'));
      if (accent === 'default') root.removeAttribute('data-accent');
      else root.setAttribute('data-accent', accent);
      // Paint the whole canvas with the theme bg so centered/padded stories read true.
      const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      (document.getElementById('storybook-root') || document.body).style.background = bg;
      document.body.style.background = bg;
      return createElement(Inspector, { mode: ctx.globals.inspect }, createElement(Story));
    },
  ],
};

export default preview;
