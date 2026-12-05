// Check hover round, owner round only. Not for merge.
// The option lives in the URL hash (#edge, #disc, #row), so a link opens one option.
// The theme lives in `data-theme` on <html>, which a host page can also set.
(() => {
  const root = document.documentElement;
  const OPTIONS = ['row', 'edge', 'disc'];
  const DEFAULT_OPTION = 'row';
  const switches = Object.fromEntries(
    [...document.querySelectorAll('[data-switch]')].map((el) => [el.dataset.switch, el]),
  );

  const mark = (group, value) => {
    for (const button of group.querySelectorAll('button')) {
      const on = button.dataset.value === value;
      button.setAttribute('aria-checked', String(on));
      button.classList.toggle('is-active', on);
      button.tabIndex = on ? 0 : -1;
    }
  };

  const optionFromHash = () => {
    const id = location.hash.slice(1);
    return OPTIONS.includes(id) ? id : DEFAULT_OPTION;
  };
  const showOption = () => {
    const option = optionFromHash();
    root.dataset.hover = option;
    mark(switches.hover, option);
    renderMeasured(option);
  };
  const showTheme = () => mark(switches.theme, root.dataset.theme === 'dark' ? 'dark' : 'light');

  const choose = {
    hover: (value) => {
      // A sandboxed frame can refuse a history write, so the page also applies the value itself.
      try { history.replaceState(null, '', `#${value}`); } catch { location.hash = value; }
      showOption();
    },
    theme: (value) => { root.dataset.theme = value; },
  };

  for (const [name, group] of Object.entries(switches)) {
    group.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (button) choose[name](button.dataset.value);
    });
    // A radio group moves and chooses with the arrow keys.
    group.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const buttons = [...group.querySelectorAll('button')];
      const next = buttons[(buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length];
      next.focus();
      choose[name](next.dataset.value);
    });
  }

  // -- The table of measured values, for the option on screen --
  const fixed = (value) => `${value.toFixed(2)}:1`;
  // The kit has no floor for a hover fill, so each floor names the kit rule that it comes from.
  const floors = globalThis.HOVER_CONTRAST?.floors ?? {};
  const floorOf = (value) => (value === floors.edge ? 'for a control edge' : 'for a selected fill');
  function renderMeasured(option) {
    const body = document.querySelector('#measured tbody');
    const rows = (globalThis.HOVER_CONTRAST?.options?.[option] ?? []);
    body.replaceChildren(...rows.map((row) => {
      const tr = document.createElement('tr');
      // The label is the column name, which a narrow screen shows beside the value.
      const cell = (text, label) => {
        const td = document.createElement('td');
        if (label) {
          td.className = 'ui-table__num';
          td.dataset.label = label;
        }
        td.textContent = text;
        tr.append(td);
        return td;
      };
      cell(`${row.cue}, against ${row.against}`);
      for (const [theme, label] of [['light', 'Light'], ['dark', 'Dark']]) {
        const td = cell(fixed(row[theme]), label);
        if (row.floor && row[theme] < row.floor) {
          const badge = document.createElement('span');
          badge.className = 'ui-badge ui-badge--warn proto-under';
          badge.textContent = 'Under the floor';
          td.append(badge);
        }
      }
      cell(row.floor ? `${fixed(row.floor)} ${floorOf(row.floor)}` : 'None', 'Kit floor');
      return tr;
    }));
  }

  // The header box of a table with some rows selected shows the dash.
  const syncHeaderBox = () => {
    const boxes = [...document.querySelectorAll('#invoices tbody input:enabled')];
    const header = document.querySelector('#invoices thead input');
    const on = boxes.filter((box) => box.checked).length;
    header.checked = on === boxes.length;
    header.indeterminate = on > 0 && on < boxes.length;
  };
  document.querySelector('#invoices').addEventListener('change', (event) => {
    if (event.target.closest('thead')) {
      for (const box of document.querySelectorAll('#invoices tbody input:enabled')) box.checked = event.target.checked;
    }
    syncHeaderBox();
  });

  // A scroll region takes a Tab stop only while its table is wider than it.
  const regions = [...document.querySelectorAll('.ui-table-scroll')];
  const syncRegions = () => {
    for (const region of regions) {
      if (region.scrollWidth > region.clientWidth) region.tabIndex = 0;
      else region.removeAttribute('tabindex');
    }
  };

  new MutationObserver(showTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('hashchange', showOption);
  addEventListener('resize', syncRegions);
  showOption();
  showTheme();
  syncHeaderBox();
  syncRegions();
})();
