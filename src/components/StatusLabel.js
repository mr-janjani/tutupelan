export function StatusLabel({ label, tone = 'quiet' }) {
  return `<span class="status-pill status-pill--${tone}">${label}</span>`;
}
