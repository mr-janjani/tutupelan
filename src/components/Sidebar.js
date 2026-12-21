import { Icon } from './Icon.js';
import { ROUTES } from '../router/routes.js';

const navigationItems = [
  { label: 'Dashboard', icon: 'dashboard', route: ROUTES.dashboard },
  { label: 'Full Test Simulation', icon: 'exam', route: ROUTES.fullTest },
  { label: 'Practice Center', icon: 'practice', route: ROUTES.practice },
  { label: 'My Progress', icon: 'progress', route: ROUTES.progress },
  { label: 'Test History', icon: 'history', route: ROUTES.history },
  { label: 'Settings', icon: 'settings', route: ROUTES.settings },
];

function renderNavigationItem(item, currentRoute) {
  const active = currentRoute === item.route;
  return `
    <li>
      <a class="nav-link${active ? ' nav-link--active' : ''}" href="#${item.route}"${active ? ' aria-current="page"' : ''} aria-label="${item.label}">
        ${Icon({ name: item.icon })}
        <span class="nav-link__label">${item.label}</span>
        ${[ROUTES.dashboard, ROUTES.practice].includes(item.route) ? '' : '<span class="nav-link__status">Later</span>'}
      </a>
    </li>
  `;
}

export function Sidebar({ currentRoute, showExamPreview }) {
  return `
    <aside class="app-sidebar" id="primary-navigation" aria-label="Application sidebar">
      <a class="brand" href="#/dashboard" aria-label="TOEFL ITP Learning and Simulation home">
        <span class="brand__mark" aria-hidden="true">T</span>
        <span class="brand__copy">
          <span class="brand__name">TOEFL ITP</span>
          <span class="brand__descriptor">Learning &amp; Simulation</span>
        </span>
      </a>

      <nav class="sidebar-navigation" aria-label="Main navigation">
        <p class="sidebar-label">LEARNING</p>
        <ul class="nav-list">
          ${navigationItems.map((item) => renderNavigationItem(item, currentRoute)).join('')}
        </ul>
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-note">
          <span class="sidebar-note__icon">${Icon({ name: 'sparkles' })}</span>
          <p>Small steps build lasting confidence.</p>
        </div>
        ${
          showExamPreview
            ? `<div class="developer-tools"><p class="sidebar-label">DEVELOPER TOOLS</p><a class="developer-link" href="#/exam-preview">${Icon({ name: 'exam' })}<span>Examination preview</span>${Icon({ name: 'arrow', className: 'developer-link__arrow' })}</a></div>`
            : ''
        }
      </div>
    </aside>
  `;
}
