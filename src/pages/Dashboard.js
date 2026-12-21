import { Icon } from '../components/Icon.js';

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

function renderLearningCategory(category) {
  return `
    <article class="performance-card performance-card--${category.color}">
      <div class="performance-card__top">
        <span class="performance-card__icon">${Icon({ name: category.icon })}</span>
        <span class="status-pill status-pill--quiet">No results yet</span>
      </div>
      <h3>${category.title}</h3>
      <p>${category.description}</p>
    </article>
  `;
}

function renderQuickAction({ title, description, icon, tone }) {
  return `
    <article class="quick-action-card quick-action-card--${tone}">
      <span class="quick-action-card__icon">${Icon({ name: icon })}</span>
      <div class="quick-action-card__body">
        <div class="quick-action-card__heading">
          <h3>${title}</h3>
          <span class="status-pill status-pill--planned">Planned</span>
        </div>
        <p>${description}</p>
        <span class="quick-action-card__availability">Available in a later phase</span>
      </div>
    </article>
  `;
}

export function DashboardPage() {
  return `
    <div class="dashboard-page">
      <section class="welcome-panel" aria-labelledby="welcome-heading">
        <div class="welcome-panel__content">
          <span class="welcome-panel__eyebrow"><span class="welcome-panel__dot"></span> YOUR LEARNING SPACE</span>
          <h2 id="welcome-heading">Your next step starts here.</h2>
          <p>A calm place to build English skills and prepare for TOEFL ITP Level 1, one step at a time.</p>
          <span class="welcome-panel__note">This is an initial UI shell. Learning features are not active yet.</span>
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
          ${renderQuickAction({
            title: 'Full Test Simulation',
            description: 'A focused, timed examination experience.',
            icon: 'exam',
            tone: 'blue',
          })}
          ${renderQuickAction({
            title: 'Practice Center',
            description: 'Build skills with flexible practice sessions.',
            icon: 'practice',
            tone: 'teal',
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
            <span class="section-heading__meta">No learner data yet</span>
          </div>
          <div class="performance-grid">
            ${learningCategories.map(renderLearningCategory).join('')}
          </div>
        </section>

        <div class="dashboard-side-column">
          <section class="dashboard-card progress-card" aria-labelledby="progress-heading">
            <div class="dashboard-card__heading">
              <span class="dashboard-card__icon dashboard-card__icon--blue">${Icon({ name: 'progress' })}</span>
              <span class="status-pill status-pill--quiet">Waiting for activity</span>
            </div>
            <p class="eyebrow">LEARNING PROGRESS</p>
            <h2 id="progress-heading">Your progress will grow here</h2>
            <div class="empty-state empty-state--compact">
              <p>Complete a learning activity in a future release to see your progress.</p>
            </div>
          </section>

          <section class="dashboard-card activity-card" aria-labelledby="activity-heading">
            <div class="dashboard-card__heading">
              <span class="dashboard-card__icon dashboard-card__icon--yellow">${Icon({ name: 'history' })}</span>
              <span class="status-pill status-pill--quiet">Nothing to show</span>
            </div>
            <p class="eyebrow">RECENT ACTIVITY</p>
            <h2 id="activity-heading">Your learning history starts with you</h2>
            <div class="empty-state empty-state--compact">
              <p>No activities have been recorded.</p>
            </div>
          </section>

          <section class="dashboard-card recommendation-card" aria-labelledby="recommendation-heading">
            <div class="dashboard-card__heading">
              <span class="dashboard-card__icon dashboard-card__icon--teal">${Icon({ name: 'sparkles' })}</span>
              <span class="status-pill status-pill--quiet">Not available yet</span>
            </div>
            <p class="eyebrow">RECOMMENDED PRACTICE</p>
            <h2 id="recommendation-heading">Recommendations will be based on your learning</h2>
            <div class="empty-state empty-state--compact">
              <p>There is not enough learner activity to suggest a next step.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  `;
}
