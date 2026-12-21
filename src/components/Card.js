export function Card({ className = '', labelledBy, children }) {
  return `
    <section class="dashboard-card${className ? ` ${className}` : ''}" aria-labelledby="${labelledBy}">
      ${children}
    </section>
  `;
}
