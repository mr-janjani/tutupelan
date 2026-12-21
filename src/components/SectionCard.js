import { EmptyState } from './EmptyState.js';
import { Icon } from './Icon.js';
import { StatusLabel } from './StatusLabel.js';

export function SectionCard({ title, description, icon, color }) {
  return `
    <article class="performance-card performance-card--${color}">
      <div class="performance-card__top">
        <span class="performance-card__icon">${Icon({ name: icon })}</span>
        ${StatusLabel({ label: 'No data yet' })}
      </div>
      <h3>${title}</h3>
      <p>${description}</p>
      ${EmptyState({
        compact: true,
        description: `${title} results will appear after relevant practice activities are available.`,
      })}
    </article>
  `;
}
