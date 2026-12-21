import { ActionCard } from '../components/ActionCard.js';
import { Card } from '../components/Card.js';
import { EmptyState } from '../components/EmptyState.js';
import { Icon } from '../components/Icon.js';
import { SectionCard } from '../components/SectionCard.js';
import { StatusLabel } from '../components/StatusLabel.js';

const learningCategories = [
  {
    title: 'Listening',
    description: 'Build confidence understanding spoken English.',
    icon: 'exam',
    color: 'blue',
  },
  {
    title: 'Structure',
    description: 'Strengthen grammar and sentence completion.',
    icon: 'book',
    color: 'teal',
  },
  {
    title: 'Written Expression',
    description: 'Practice noticing errors in written sentences.',
    icon: 'sparkles',
    color: 'yellow',
  },
  {
    title: 'Reading',
    description: 'Develop skills for understanding passages.',
    icon: 'book',
    color: 'navy',
  },
];

export function DashboardPage({ fullTestHref, practiceHref }) {
  return `
    <div class="dashboard-page">
      <section class="welcome-panel" aria-labelledby="welcome-heading">
        <div class="welcome-panel__content">
          <span class="welcome-panel__eyebrow"><span class="welcome-panel__dot"></span> YOUR LEARNING SPACE</span>
          <h2 id="welcome-heading">Your next step starts here.</h2>
          <p>A calm place to build English skills and prepare for TOEFL ITP Level 1, one step at a time.</p>
          <span class="welcome-panel__note">Practice Center is ready for flexible learning. Full Test Simulation is coming soon.</span>
        </div>
        <div class="welcome-panel__decoration" aria-hidden="true">
          <span class="welcome-orbit welcome-orbit--one"></span>
          <span class="welcome-orbit welcome-orbit--two"></span>
          <span class="welcome-orbit welcome-orbit--three"></span>
          <span class="welcome-panel__star">${Icon({ name: 'sparkles' })}</span>
        </div>
      </section>

      <section class="dashboard-section" aria-labelledby="quick-actions-heading">
        <div class="section-heading">
          <div>
            <p class="eyebrow">GET STARTED</p>
            <h2 id="quick-actions-heading">Choose your learning path</h2>
          </div>
        </div>
        <div class="quick-action-grid">
          ${ActionCard({
            title: 'Full Test Simulation',
            description: 'A focused, timed examination experience.',
            icon: 'exam',
            tone: 'blue',
            href: fullTestHref,
          })}
          ${ActionCard({
            title: 'Practice Center',
            description: 'Build skills with flexible practice sessions.',
            icon: 'practice',
            tone: 'teal',
            href: practiceHref,
            statusLabel: 'Available',
            availabilityLabel: 'Start a practice session',
          })}
        </div>
      </section>

      <div class="dashboard-columns">
        <section class="dashboard-section" aria-labelledby="section-performance-heading">
          <div class="section-heading">
            <div>
              <p class="eyebrow">YOUR SKILLS</p>
              <h2 id="section-performance-heading">Section performance</h2>
            </div>
            <span class="section-heading__meta">No learning activity recorded</span>
          </div>
          <div class="performance-grid">
            ${learningCategories.map((category) => SectionCard(category)).join('')}
          </div>
        </section>

        <div class="dashboard-side-column">
          ${Card({
            className: 'progress-card',
            labelledBy: 'progress-heading',
            children: `
            <div class="dashboard-card__heading">
              <span class="dashboard-card__icon dashboard-card__icon--blue">${Icon({ name: 'progress' })}</span>
              ${StatusLabel({ label: 'No learner data' })}
            </div>
            <p class="eyebrow">OVERALL LEARNING PROGRESS</p>
            <h2 id="progress-heading">Your progress will appear here</h2>
            ${EmptyState({
              compact: true,
              description:
                'No learning activity has been recorded. Progress summaries will appear after practice or test features are available.',
            })}
          `,
          })}

          ${Card({
            className: 'activity-card',
            labelledBy: 'activity-heading',
            children: `
            <div class="dashboard-card__heading">
              <span class="dashboard-card__icon dashboard-card__icon--yellow">${Icon({ name: 'history' })}</span>
              ${StatusLabel({ label: 'No activity yet' })}
            </div>
            <p class="eyebrow">RECENT ACTIVITY</p>
            <h2 id="activity-heading">Recent activity</h2>
            ${EmptyState({
              compact: true,
              description:
                'No sessions have been recorded. Completed practice and test sessions will appear here.',
            })}
          `,
          })}

          ${Card({
            className: 'recommendation-card',
            labelledBy: 'recommendation-heading',
            children: `
            <div class="dashboard-card__heading">
              <span class="dashboard-card__icon dashboard-card__icon--teal">${Icon({ name: 'sparkles' })}</span>
              ${StatusLabel({ label: 'Not available yet', tone: 'planned' })}
            </div>
            <p class="eyebrow">RECOMMENDED PRACTICE</p>
            <h2 id="recommendation-heading">Recommendations will be based on your learning</h2>
            ${EmptyState({
              compact: true,
              description:
                'Recommendations are not active yet. They will be based on learner activity when that feature is available.',
            })}
          `,
          })}
        </div>
      </div>
    </div>
  `;
}
