import { Icon } from './Icon.js';
import { StatusLabel } from './StatusLabel.js';

export function ActionCard({
  title,
  description,
  icon,
  tone,
  href,
  statusLabel = 'Planned',
  availabilityLabel = 'View what is planned',
}) {
  return `
    <a class="quick-action-card quick-action-card--${tone}" href="${href}">
      <span class="quick-action-card__icon">${Icon({ name: icon })}</span>
      <span class="quick-action-card__body">
        <span class="quick-action-card__heading">
          <span class="quick-action-card__title">${title}</span>
          ${StatusLabel({
            label: statusLabel,
            tone: statusLabel === 'Available' ? 'success' : 'planned',
          })}
        </span>
        <span class="quick-action-card__description">${description}</span>
        <span class="quick-action-card__availability">${availabilityLabel}</span>
      </span>
    </a>
  `;
}
