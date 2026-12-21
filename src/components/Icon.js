const iconPaths = {
  dashboard:
    '<rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" />',
  exam: '<path d="M8 3h8l4 4v14H4V3h4Z" /><path d="M8 3v5h8V3M8 13h8M8 17h5" />',
  practice:
    '<path d="M12 3 4.5 7v5c0 4.7 3.2 7.8 7.5 9 4.3-1.2 7.5-4.3 7.5-9V7L12 3Z" /><path d="m9 12 2 2 4-4" />',
  progress: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />',
  history: '<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />',
  settings:
    '<circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L7.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" />',
  sparkles:
    '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Z" /><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h7" />',
  flag: '<path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0" />',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6" />',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" />',
};

export function Icon({ name, className = '' }) {
  const paths = iconPaths[name];

  if (!paths) {
    throw new Error(`Unknown icon: ${name}`);
  }

  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
}
