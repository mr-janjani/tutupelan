import { Icon } from '../components/Icon.js';

const answerOptions = [
  { key: 'A', text: 'is included' },
  { key: 'B', text: 'are included' },
  { key: 'C', text: 'include' },
  { key: 'D', text: 'has include' },
];

function renderAnswerOption(option) {
  return `
    <label class="answer-option" for="answer-${option.key.toLowerCase()}">
      <input id="answer-${option.key.toLowerCase()}" type="radio" name="preview-answer" value="${option.key}" />
      <span class="answer-option__key">${option.key}</span>
      <span class="answer-option__text">${option.text}</span>
    </label>
  `;
}

function renderQuestionNumbers() {
  return Array.from({ length: 10 }, (_, index) => {
    const questionNumber = index + 1;
    const isCurrent = questionNumber === 1;
    return `<li><span class="question-number${isCurrent ? ' question-number--current' : ''}"${isCurrent ? ' aria-current="step"' : ''}>${String(questionNumber).padStart(2, '0')}</span></li>`;
  }).join('');
}

export function ExamPreviewPage() {
  return `
    <main class="exam-preview-page">
      <div class="exam-preview__topbar">
        <a class="exam-back-link" href="#/dashboard">${Icon({ name: 'arrow', className: 'exam-back-link__icon' })}<span>Back to dashboard</span></a>
        <p class="preview-notice">Developer preview · Visual only · Nothing is saved</p>
      </div>

      <section class="exam-frame" aria-labelledby="exam-section-heading">
        <header class="exam-header">
          <div class="exam-header__identity">
            <span class="exam-brand-mark" aria-hidden="true">T</span>
            <div>
              <p class="eyebrow">TOEFL ITP LEVEL 1</p>
              <h1>Examination preview</h1>
            </div>
          </div>
          <div class="exam-header__meta">
            <span class="exam-preview-badge">Interface preview</span>
            <div class="exam-timer" aria-label="Static timer preview, no countdown">
              <span class="exam-timer__label">TIME REMAINING</span>
              <span class="exam-timer__value">--:--</span>
            </div>
          </div>
        </header>

        <div class="exam-section-banner">
          <div>
            <p class="eyebrow">CURRENT SECTION</p>
            <h2 id="exam-section-heading">Structure and Written Expression</h2>
          </div>
          <span class="exam-question-count">Question 1 <span>of 40</span></span>
        </div>

        <div class="exam-content">
          <article class="exam-question-panel" aria-labelledby="question-heading">
            <div class="exam-question-panel__top">
              <span class="question-label">QUESTION 01</span>
              <button class="flag-button" type="button" data-preview-flag aria-pressed="false">
                ${Icon({ name: 'flag' })}
                <span class="flag-button__label">Flag question</span>
              </button>
            </div>
            <h3 id="question-heading">The set of instructions _____ included with the application.</h3>
            <p class="question-instruction">Choose the best answer. This example is original sample text for the interface preview.</p>

            <fieldset class="answer-options">
              <legend class="visually-hidden">Answer options (selection is not saved)</legend>
              ${answerOptions.map(renderAnswerOption).join('')}
            </fieldset>
            <p class="answer-disclaimer">Answer selection is for visual demonstration only and is not saved.</p>
          </article>

          <aside class="exam-navigation-panel" aria-labelledby="question-navigation-heading">
            <div class="exam-navigation-panel__heading">
              <div>
                <p class="eyebrow">SECTION MAP</p>
                <h3 id="question-navigation-heading">Question navigation</h3>
              </div>
              <span class="navigation-preview-label">Preview only</span>
            </div>
            <nav class="question-navigation-preview" aria-label="Question navigation preview" aria-disabled="true">
              <ol>${renderQuestionNumbers()}</ol>
            </nav>
            <div class="navigation-legend" aria-label="Question state legend">
              <span><i class="navigation-legend__dot navigation-legend__dot--current"></i>Current question</span>
              <span><i class="navigation-legend__dot"></i>Not answered</span>
            </div>
            <p class="navigation-preview-help">Question navigation is not active in this visual preview.</p>
          </aside>
        </div>

        <footer class="exam-footer">
          <span>Visual preview only — examination controls are not operational.</span>
          <span>TOEFL ITP Learning &amp; Simulation</span>
        </footer>
      </section>
    </main>
  `;
}
