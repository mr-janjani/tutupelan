import { describe, expect, it } from 'vitest';
import { parseHashRoute, resolveRoute, ROUTES } from '../../src/router/routes.js';

describe('parseHashRoute', () => {
  it('resolves an empty hash to the root route', () => {
    expect(parseHashRoute('')).toBe('/');
  });

  it('parses a hash route and removes trailing slashes and query strings', () => {
    expect(parseHashRoute('#/practice/?mode=topic')).toBe('/practice');
  });
});

describe('resolveRoute', () => {
  it('maps the root route to the dashboard', () => {
    expect(resolveRoute('/').path).toBe(ROUTES.dashboard);
  });

  it.each([
    [ROUTES.dashboard, 'Dashboard'],
    [ROUTES.fullTest, 'Full Test Simulation'],
    [ROUTES.practice, 'Practice Center'],
    [ROUTES.progress, 'My Progress'],
    [ROUTES.history, 'Test History'],
    [ROUTES.settings, 'Settings'],
  ])('resolves %s to %s', (path, title) => {
    expect(resolveRoute(path).title).toBe(title);
  });

  it('returns a not-found page for unknown routes', () => {
    expect(resolveRoute('/missing-page')).toMatchObject({
      title: 'Page Not Found',
      path: null,
    });
  });

  it('resolves practice session URLs with their attempt IDs', () => {
    expect(resolveRoute('/practice/session/ATT-PRACTICE-001')).toMatchObject({
      path: ROUTES.practice,
      title: 'Practice Session',
      mount: expect.any(Function),
    });
  });

  it('allows the examination preview only in development', () => {
    expect(resolveRoute(ROUTES.examPreview, { isDevelopment: true }).path).toBe(ROUTES.examPreview);
    expect(resolveRoute(ROUTES.examPreview)).toMatchObject({
      path: ROUTES.dashboard,
      redirectTo: ROUTES.dashboard,
    });
  });
});
