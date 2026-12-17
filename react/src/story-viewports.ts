const size = (name: string, width: number, height: number, type: 'mobile' | 'tablet' | 'desktop') =>
  ({ name, styles: { width: `${width}px`, height: `${height}px` }, type });

export const VIEWPORTS = {
  phone: size('Phone', 390, 844, 'mobile'),
  tablet: size('Tablet', 820, 1180, 'tablet'),
  laptop: size('Laptop', 1280, 800, 'desktop'),
  large: size('Large screen', 1920, 1080, 'desktop'),
};

export const at = (value: keyof typeof VIEWPORTS) => ({ viewport: { value, isRotated: false } });
