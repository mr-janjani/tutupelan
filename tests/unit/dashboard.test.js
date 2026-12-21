import { describe, expect, it } from 'vitest';
import { DashboardPage } from '../../src/pages/Dashboard.js';

describe('DashboardPage', () => {
  const dashboard = DashboardPage({
    fullTestHref: '#/full-test',
    practiceHref: '#/practice',
  });

  it('distinguishes available practice from planned test simulation', () => {
    expect(dashboard).toContain('href="#/full-test"');
    expect(dashboard).toContain('href="#/practice"');
    expect(dashboard).toContain('View what is planned');
    expect(dashboard).toContain('Start a practice session');
    expect(dashboard).toContain('status-pill--success');
  });

  it('shows all learning categories without inventing performance values', () => {
    expect(dashboard).toContain('Listening');
    expect(dashboard).toContain('Structure');
    expect(dashboard).toContain('Written Expression');
    expect(dashboard).toContain('Reading');
    expect(dashboard).toContain('No data yet');
    expect(dashboard).not.toContain('0%');
  });

  it('distinguishes missing learner activity from unavailable recommendations', () => {
    expect(dashboard).toContain('No learning activity has been recorded');
    expect(dashboard).toContain('Recommendations are not active yet');
  });
});
