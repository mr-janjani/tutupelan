import { parseHashRoute, resolveRoute } from './routes.js';

export function createRouter({ onRouteChange, isDevelopment = false }) {
  if (typeof onRouteChange !== 'function') {
    throw new TypeError('The router requires an onRouteChange callback.');
  }

  function handleLocationChange() {
    const route = resolveRoute(parseHashRoute(window.location.hash), { isDevelopment });

    if (route.redirectTo) {
      const dashboardUrl = `${window.location.pathname}${window.location.search}#${route.redirectTo}`;
      window.history.replaceState(window.history.state, '', dashboardUrl);
      onRouteChange(resolveRoute(route.redirectTo, { isDevelopment }));
      return;
    }

    onRouteChange(route);
  }

  window.addEventListener('hashchange', handleLocationChange);
  handleLocationChange();

  return () => window.removeEventListener('hashchange', handleLocationChange);
}
