// Catalogo de iconos SVG inline (24x24, stroke=currentColor, fill=none, stroke-width=2)
// Todos los paths usan stroke-linecap="round" y stroke-linejoin="round" para un acabado consistente.

const SVG_ATTRS =
  'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" ' +
  'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

export const ICONS = {
  folder: `<svg ${SVG_ATTRS}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
  home: `<svg ${SVG_ATTRS}><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>`,
  briefcase: `<svg ${SVG_ATTRS}><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/></svg>`,
  book: `<svg ${SVG_ATTRS}><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v4H6.5A2.5 2.5 0 0 1 4 20.5z"/></svg>`,
  code: `<svg ${SVG_ATTRS}><polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>`,
  heart: `<svg ${SVG_ATTRS}><path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>`,
  star: `<svg ${SVG_ATTRS}><polygon points="12 2 15.1 8.6 22 9.3 16.8 14 18.2 21 12 17.5 5.8 21 7.2 14 2 9.3 8.9 8.6 12 2"/></svg>`,
  cart: `<svg ${SVG_ATTRS}><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.3a2 2 0 0 0 2 1.7h8a2 2 0 0 0 2-1.6L21 8H6"/></svg>`,
  phone: `<svg ${SVG_ATTRS}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2z"/></svg>`,
  calendar: `<svg ${SVG_ATTRS}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  bulb: `<svg ${SVG_ATTRS}><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>`,
  plane: `<svg ${SVG_ATTRS}><path d="M17.8 19.2 16 11l3.5-3.5a2.1 2.1 0 1 0-3-3L13 8 4.8 6.2a.5.5 0 0 0-.5.8L10 12l-2.5 2.5-2.5-.5-1 1 3.5 2 2 3.5 1-1-.5-2.5L12 14l5 5.7a.5.5 0 0 0 .8-.5z"/></svg>`,
  dumbbell: `<svg ${SVG_ATTRS}><path d="M6 4v16"/><path d="M18 4v16"/><path d="M3 7v10"/><path d="M21 7v10"/><path d="M6 12h12"/></svg>`,
  music: `<svg ${SVG_ATTRS}><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
  pet: `<svg ${SVG_ATTRS}><circle cx="5" cy="9" r="2"/><circle cx="19" cy="9" r="2"/><circle cx="9" cy="5" r="2"/><circle cx="15" cy="5" r="2"/><path d="M12 11c-3 0-6 2.5-6 5.5 0 1.9 1.4 3 3 3 1.2 0 1.8-.6 3-.6s1.8.6 3 .6c1.6 0 3-1.1 3-3 0-3-3-5.5-6-5.5z"/></svg>`,
  chat: `<svg ${SVG_ATTRS}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
};

export const DEFAULT_ICON_KEY = "folder";

export const ICON_KEYS = Object.keys(ICONS);

export function renderIcon(key, extraClass = "") {
  const svg = ICONS[key] || ICONS[DEFAULT_ICON_KEY];
  const cls = `proj-icon${extraClass ? " " + extraClass : ""}`;
  // Inyecta la clase dentro del <svg ...> inicial
  return svg.replace("<svg ", `<svg class="${cls}" `);
}
