import type { RefObject } from 'react';
import { filterPanelFit, filterPanelRow } from '@apliteni/apliteni-ui';
import { useIsoLayoutEffect } from './dialog';

export function inPanel(node: Node | null) {
  const element = node?.nodeType === 1 ? node as Element : node?.parentElement;
  return !!element?.closest('[data-dropdown-panel]');
}

function setLength(panel: HTMLElement, name: string, value: number) {
  const length = `${value}px`;
  if (panel.style.getPropertyValue(name) !== length) panel.style.setProperty(name, length);
}

export function useFilterPlacement(open: boolean, root: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>) {
  useIsoLayoutEffect(() => {
    const element = panel.current;
    const dropdown = root.current;
    const row = filterPanelRow(dropdown);
    const view = element?.ownerDocument.defaultView;
    if (!open || !element || !row || !view) return;
    const fit = () => {
      const rowWidth = row.getBoundingClientRect().width;
      setLength(element, '--ui-filter-panel-span', rowWidth);
      const got = filterPanelFit(dropdown, element.offsetWidth || undefined);
      if (!got) return;
      for (const prop of ['room', 'shift', 'floor'] as const) {
        setLength(element, `--ui-filter-panel-${prop}`, got[prop]);
      }
    };
    fit();
    const resize = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(fit) : undefined;
    const watchChildren = () => {
      for (const child of row.children) resize?.observe(child);
    };
    resize?.observe(row);
    watchChildren();
    resize?.observe(element);
    if (!resize) view.addEventListener('resize', fit);
    const mutations = new view.MutationObserver(records => {
      if (records.every(record => inPanel(record.target))) return;
      watchChildren();
      fit();
    });
    mutations.observe(row, { subtree: true, childList: true, attributes: true, characterData: true });
    return () => {
      resize?.disconnect();
      view.removeEventListener('resize', fit);
      mutations.disconnect();
    };
  }, [open, root, panel]);
}
