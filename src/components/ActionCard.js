import { Icon } from './Icon.js';
import { StatusLabel } from './StatusLabel.js';

export function ActionCard({ title, description, icon, tone, href }) {
  return `
    <a class="quick-action-card quick-action-card--${tone}" href="${href}">
      <span class="quick-action-card__icon">${Icon({ name: icon })}</span>
      <span class="quick-action-card__body">
        <span class="quick-action-card__heading">
          <span class="quick-action-card__title">${title}</span>
          ${StatusLabel({ label: 'Planned', tone: 'planned' })}
        </span>
        <span class="quick-action-card__description">${description}</span>
        <span class="quick-action-card__availability">View what is planned</span>
      </span>
    </a>
  `;
}
