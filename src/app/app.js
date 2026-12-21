import { Header } from '../components/Header.js';
import { Sidebar } from '../components/Sidebar.js';
import { createRouter } from '../router/Router.js';

const isDevelopment = import.meta.env.DEV;

export function createApp(rootElement) {
  const menuQuery = window.matchMedia('(max-width: 48rem)');
  let routeCleanup;

  function syncSidebarState() {
    const layout = rootElement.querySelector('.app-layout');
    const sidebar = rootElement.querySelector('.app-sidebar');
    const menuButton = rootElement.querySelector('[data-sidebar-toggle]');

    if (!layout || !sidebar || !menuButton) {
      return;
    }

    const isOpen = layout.classList.contains('sidebar-open');
    sidebar.inert = menuQuery.matches && !isOpen;
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute(
      'aria-label',
      isOpen ? 'Close navigation menu' : 'Open navigation menu',
    );
  }

  function render(route) {
    routeCleanup?.();
    routeCleanup = undefined;
    document.title = route.documentTitle;

    if (route.standalone) {
      rootElement.innerHTML = route.renderPage();
      routeCleanup = route.mount?.(rootElement);
      return;
    }

    rootElement.innerHTML = `
      <div class="app-layout">
        ${Sidebar({ currentRoute: route.path, showExamPreview: isDevelopment })}
        <div class="app-main">
          ${Header({
            title: route.title,
            description: route.description,
          })}
          <main class="app-content" id="main-content">
            ${route.renderPage()}
          </main>
        </div>
        <button class="sidebar-backdrop" type="button" data-sidebar-close tabindex="-1" aria-label="Close navigation"></button>
      </div>
    `;
    syncSidebarState();
    routeCleanup = route.mount?.(rootElement.querySelector('#main-content'));
  }

  function closeSidebar({ restoreFocus = false } = {}) {
    const layout = rootElement.querySelector('.app-layout');
    const menuButton = rootElement.querySelector('[data-sidebar-toggle]');

    if (!layout?.classList.contains('sidebar-open')) {
      return;
    }

    layout.classList.remove('sidebar-open');
    syncSidebarState();

    if (restoreFocus) {
      menuButton?.focus();
    }
  }

  function handleClick(event) {
    const menuButton = event.target.closest('[data-sidebar-toggle]');
    if (menuButton) {
      const layout = rootElement.querySelector('.app-layout');
      layout?.classList.toggle('sidebar-open');
      syncSidebarState();

      if (layout?.classList.contains('sidebar-open')) {
        rootElement.querySelector('.app-sidebar a')?.focus();
      }
      return;
    }

    if (event.target.closest('[data-sidebar-close]')) {
      closeSidebar({ restoreFocus: true });
      return;
    }

    if (event.target.closest('.app-sidebar a')) {
      closeSidebar();
      return;
    }

    const flagButton = event.target.closest('[data-preview-flag]');
    if (flagButton) {
      const isPressed = flagButton.getAttribute('aria-pressed') === 'true';
      flagButton.setAttribute('aria-pressed', String(!isPressed));
      flagButton.classList.toggle('flag-button--active', !isPressed);
      flagButton.querySelector('.flag-button__label').textContent = isPressed
        ? 'Flag question'
        : 'Question flagged (preview)';
    }
  }

  function handleKeydown(event) {
    if (event.key === 'Escape') {
      closeSidebar({ restoreFocus: true });
    }
  }

  function handleBreakpointChange() {
    if (!menuQuery.matches) {
      rootElement.querySelector('.app-layout')?.classList.remove('sidebar-open');
    }
    syncSidebarState();
  }

  if (!rootElement) {
    throw new Error('The application root element was not found.');
  }

  rootElement.addEventListener('click', handleClick);
  window.addEventListener('keydown', handleKeydown);
  menuQuery.addEventListener('change', handleBreakpointChange);
  createRouter({ onRouteChange: render, isDevelopment });
}
