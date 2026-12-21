export function EmptyState({ title, description, compact = false, className = '' }) {
  const classes = ['empty-state', compact ? 'empty-state--compact' : '', className]
    .filter(Boolean)
    .join(' ');

  return `
    <div class="${classes}">
      ${title ? `<h3 class="empty-state__title">${title}</h3>` : ''}
      <p>${description}</p>
    </div>
  `;
}
