import { Icon } from './Icon.js';

export function Header({ title, description }) {
  return `
    <header class="app-header">
      <button class="mobile-menu-toggle" type="button" data-sidebar-toggle aria-expanded="false" aria-controls="primary-navigation" aria-label="Open navigation menu">
        ${Icon({ name: 'menu' })}
      </button>
      <div class="app-header__title">
        <p class="eyebrow">${description}</p>
        <h1>${title}</h1>
      </div>
      <div class="learner-placeholder" aria-label="Learner profile is not set up yet">
        <span class="learner-avatar" aria-hidden="true">L</span>
        <span class="learner-placeholder__copy">
          <span class="learner-placeholder__name">Learner</span>
          <span class="learner-placeholder__status">Profile not set up</span>
        </span>
      </div>
    </header>
  `;
}
