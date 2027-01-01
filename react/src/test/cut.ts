import { vi } from 'vitest';

export function stubCut(selector: string) {
  const reads = new Set<() => void>();
  const layout = { cut: false, resize: () => reads.forEach((read) => read()) };
  vi.stubGlobal('ResizeObserver', class {
    constructor(private read: () => void) {}
    observe() { reads.add(this.read); }
    disconnect() { reads.delete(this.read); }
  });
  const proto = HTMLElement.prototype;
  Object.defineProperty(proto, 'scrollWidth', { configurable: true, get() { return layout.cut && this.matches(selector) ? 600 : 0; } });
  Object.defineProperty(proto, 'clientWidth', { configurable: true, get() { return 0; } });
  return Object.assign(layout, {
    restore() {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(proto, 'scrollWidth');
      Reflect.deleteProperty(proto, 'clientWidth');
    },
  });
}
