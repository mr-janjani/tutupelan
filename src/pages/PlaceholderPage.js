import { EmptyState } from '../components/EmptyState.js';

export function PlaceholderPage({ introduction, emptyTitle, emptyDescription }) {
  return `
    <section class="placeholder-page" aria-labelledby="placeholder-heading">
      <div class="placeholder-card">
        <p class="eyebrow">COMING IN A LATER PHASE</p>
        <h2 id="placeholder-heading">This feature is not implemented yet.</h2>
        <p class="placeholder-introduction">${introduction}</p>
        ${EmptyState({
          title: emptyTitle,
          description: emptyDescription,
          className: 'placeholder-empty-state',
        })}
      </div>
    </section>
  `;
}

export function NotFoundPage() {
  return `
    <section class="placeholder-page" aria-labelledby="not-found-heading">
      <div class="placeholder-card">
        <p class="eyebrow">PAGE NOT FOUND</p>
        <h2 id="not-found-heading">We couldn't find that page.</h2>
        <p>Check the address or return to the dashboard.</p>
        <a class="not-found-link" href="#/dashboard">Return to Dashboard</a>
      </div>
    </section>
  `;
}
