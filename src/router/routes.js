import { DashboardPage } from '../pages/Dashboard.js';
import { ExamPreviewPage } from '../pages/ExamPreview.js';
import { mountPracticeCenter, PracticeCenterPage } from '../pages/PracticeCenter.js';
import { mountPracticeSession, PracticeSessionPage } from '../pages/PracticeSession.js';
import { NotFoundPage, PlaceholderPage } from '../pages/PlaceholderPage.js';

const APPLICATION_NAME = 'TOEFL ITP Learning & Simulation';

export const ROUTES = Object.freeze({
  dashboard: '/dashboard',
  fullTest: '/full-test',
  practice: '/practice',
  progress: '/progress',
  history: '/history',
  settings: '/settings',
  examPreview: '/exam-preview',
  practiceSession: '/practice/session',
});

function createRoute({
  path,
  title,
  description,
  renderPage,
  mount,
  standalone = false,
  developmentOnly = false,
}) {
  return Object.freeze({
    path,
    title,
    description,
    documentTitle: `${title} | ${APPLICATION_NAME}`,
    renderPage,
    mount,
    standalone,
    developmentOnly,
  });
}

export const routeDefinitions = Object.freeze({
  [ROUTES.dashboard]: createRoute({
    path: ROUTES.dashboard,
    title: 'Dashboard',
    description: 'A little progress, one step at a time',
    renderPage: () =>
      DashboardPage({
        fullTestHref: `#${ROUTES.fullTest}`,
        practiceHref: `#${ROUTES.practice}`,
      }),
  }),
  [ROUTES.fullTest]: createRoute({
    path: ROUTES.fullTest,
    title: 'Full Test Simulation',
    description: 'A structured TOEFL ITP Level 1 examination',
    renderPage: () =>
      PlaceholderPage({
        introduction:
          'Prepare for a complete TOEFL ITP Level 1 test or focus on one examination section.',
        emptyTitle: 'Full Test Simulation is coming soon',
        emptyDescription:
          'Timed tests, section tests, saved attempts, and result review are not implemented yet.',
      }),
  }),
  [ROUTES.practice]: createRoute({
    path: ROUTES.practice,
    title: 'Practice Center',
    description: 'Build skills through focused learning sessions',
    renderPage: PracticeCenterPage,
    mount: mountPracticeCenter,
  }),
  [ROUTES.progress]: createRoute({
    path: ROUTES.progress,
    title: 'My Progress',
    description: 'Review learning development over time',
    renderPage: () =>
      PlaceholderPage({
        introduction:
          'Review learning patterns based on completed practice sessions and examination attempts.',
        emptyTitle: 'Progress summaries are coming soon',
        emptyDescription:
          'Progress tracking is not implemented yet, so no performance data is available.',
      }),
  }),
  [ROUTES.history]: createRoute({
    path: ROUTES.history,
    title: 'Test History',
    description: 'Review previous learning and examination sessions',
    renderPage: () =>
      PlaceholderPage({
        introduction:
          'Find completed attempts and review their responses and results when session history is available.',
        emptyTitle: 'Session history is coming soon',
        emptyDescription: 'History and saved session records are not implemented yet.',
      }),
  }),
  [ROUTES.settings]: createRoute({
    path: ROUTES.settings,
    title: 'Settings',
    description: 'Manage application preferences',
    renderPage: () =>
      PlaceholderPage({
        introduction: 'Manage learner preferences and application options from one place.',
        emptyTitle: 'Settings are coming soon',
        emptyDescription: 'Settings controls and preference storage are not implemented yet.',
      }),
  }),
  [ROUTES.examPreview]: createRoute({
    path: ROUTES.examPreview,
    title: 'Examination Preview',
    description: 'Development-only visual preview',
    renderPage: ExamPreviewPage,
    standalone: true,
    developmentOnly: true,
  }),
});

const notFoundRoute = createRoute({
  path: null,
  title: 'Page Not Found',
  description: 'The requested page is unavailable',
  renderPage: NotFoundPage,
});

function normalizePath(path) {
  const cleanPath = path
    .replace(/^#/, '')
    .split('?')[0]
    .replace(/^\/+|\/+$/g, '');
  return cleanPath ? `/${cleanPath}` : '/';
}

export function parseHashRoute(hash) {
  return normalizePath(hash.startsWith('#') ? hash.slice(1) : hash);
}

export function resolveRoute(path, { isDevelopment = false } = {}) {
  const normalizedPath = normalizePath(path);
  const practiceSessionMatch = normalizedPath.match(/^\/practice\/session\/([^/]+)$/);
  if (practiceSessionMatch) {
    let attemptId;
    try {
      attemptId = decodeURIComponent(practiceSessionMatch[1]);
    } catch {
      return notFoundRoute;
    }
    if (!attemptId) {
      return notFoundRoute;
    }
    return createRoute({
      path: ROUTES.practice,
      title: 'Practice Session',
      description: 'A flexible learning session',
      renderPage: PracticeSessionPage,
      mount: (element) => mountPracticeSession(element, attemptId),
    });
  }
  const route =
    normalizedPath === '/' ? routeDefinitions[ROUTES.dashboard] : routeDefinitions[normalizedPath];

  if (!route) {
    return notFoundRoute;
  }

  if (route.developmentOnly && !isDevelopment) {
    return Object.freeze({
      ...routeDefinitions[ROUTES.dashboard],
      redirectTo: ROUTES.dashboard,
    });
  }

  return route;
}
