import { EmptyState } from '../components/EmptyState.js';
import { practiceSessionService } from '../services/PracticeSessionService.js';
import { audioService } from '../services/contentData.js';
import { escapeHtml } from '../utils/html.js';

const MODE_LABELS = Object.freeze({
  'topic-based': 'Topic-based practice',
  random: 'Random practice',
  'weakness-based': 'Weakness-based practice',
  custom: 'Custom practice',
});

const CATEGORY_LABELS = Object.freeze({
  listening: 'Listening',
  structure: 'Structure',
  'written-expression': 'Written Expression',
  reading: 'Reading',
});

function renderAnswerChoices(question, selectedAnswer) {
  if (question.questionType === 'error-identification') {
    return question.sentenceParts
      .map(
        (part) => `
          <label class="practice-segment ${selectedAnswer === part.id ? 'practice-segment--selected' : ''}">
            <input type="radio" name="practice-answer" value="${escapeHtml(part.id)}" data-answer-id="${escapeHtml(part.id)}" ${selectedAnswer === part.id ? 'checked' : ''}>
            <span class="practice-segment__letter">${escapeHtml(part.id)}</span>
            <span>${escapeHtml(part.text)}</span>
          </label>
        `,
      )
      .join('');
  }

  return Object.entries(question.options)
    .map(
      ([key, text]) => `
        <label class="practice-answer ${selectedAnswer === key ? 'practice-answer--selected' : ''}">
          <input type="radio" name="practice-answer" value="${escapeHtml(key)}" data-answer-id="${escapeHtml(key)}" ${selectedAnswer === key ? 'checked' : ''}>
          <span class="practice-answer__key">${escapeHtml(key)}</span>
          <span>${escapeHtml(text)}</span>
        </label>
      `,
    )
    .join('');
}

function renderQuestionContent(question, audio, passage, selectedAnswer) {
  let audioMarkup = '';
  if (audio) {
    const audioUrl = audioService.getAudioAssetUrlForFile(audio.audioFile);
    audioMarkup = `
      <figure class="practice-audio">
        <figcaption>Listening audio</figcaption>
        <audio controls preload="none" aria-label="Listening question audio" data-practice-audio>
          <source src="${escapeHtml(audioUrl)}">
          Audio playback is unavailable in this browser.
        </audio>
        <p class="practice-field__hint" data-audio-error role="status" hidden>
          This audio asset could not be loaded. Your question and answers are still available.
        </p>
      </figure>
    `;
  }

  const passageMarkup = passage
    ? `
        <article class="practice-passage" aria-labelledby="practice-passage-heading">
          <h3 id="practice-passage-heading">Reading passage</h3>
          <div>${escapeHtml(passage.content)}</div>
        </article>
      `
    : '';

  const questionMarkup =
    question.questionType === 'error-identification'
      ? `<div class="practice-sentence-parts" role="group" aria-label="Select the sentence segment that contains an error">${renderAnswerChoices(question, selectedAnswer)}</div>`
      : `<fieldset class="practice-answer-list"><legend class="visually-hidden">Choose one answer</legend>${renderAnswerChoices(question, selectedAnswer)}</fieldset>`;

  return `
    ${passageMarkup}
    ${audioMarkup}
    <article class="practice-question-card">
      <p class="eyebrow">${escapeHtml(question.category)} · ${escapeHtml(question.topic)}</p>
      <h2>${escapeHtml(question.question)}</h2>
      ${questionMarkup}
    </article>
  `;
}

function renderActiveSession(session) {
  const { attempt, questions } = session;
  const index = attempt.currentQuestionIndex;
  const current = questions[index];
  const total = questions.length;
  const categories = (attempt.configuration.categories ?? [])
    .map((category) => CATEGORY_LABELS[category] ?? category)
    .join(', ');
  const sessionDetails = [
    categories ? `Categories: ${categories}` : null,
    attempt.configuration.difficulty
      ? `Difficulty: ${attempt.configuration.difficulty}`
      : 'Any difficulty',
    `${total} questions`,
  ]
    .filter(Boolean)
    .join(' · ');
  const question = current.snapshot.questionContent;
  const sharedContent = question.sharedContent ?? {};
  const audio = sharedContent.audioGroup ?? null;
  const passage = sharedContent.passage ?? null;
  const selectedAnswer = current.response?.selectedAnswer ?? null;
  const isFlagged = current.response?.isFlagged ?? false;
  const answeredCount = questions.filter(
    ({ response }) => response?.selectedAnswer !== null && response?.selectedAnswer !== undefined,
  ).length;

  return `
    <section class="practice-session" data-practice-session aria-labelledby="practice-session-heading">
      <header class="practice-session__header">
        <div>
          <p class="eyebrow">${escapeHtml(MODE_LABELS[attempt.configuration.practiceMode] ?? 'Practice session')}</p>
          <h2 id="practice-session-heading">${escapeHtml(attempt.configuration.topic ?? 'Practice session')}</h2>
          <p class="practice-session__details">${escapeHtml(sessionDetails)}</p>
        </div>
        <a class="practice-text-link" href="#/practice">Exit to Practice Center</a>
      </header>
      <section class="practice-progress-card" aria-label="Session progress">
        <div class="practice-progress-card__top">
          <strong>Question ${index + 1} of ${total}</strong>
          <span>${answeredCount} answered</span>
        </div>
        <progress value="${index + 1}" max="${total}" aria-label="Question ${index + 1} of ${total}"></progress>
      </section>
      <div class="practice-session__content">
        <div class="practice-question-column">
          ${renderQuestionContent(question, audio, passage, selectedAnswer)}
          <p class="practice-session__status" data-session-status aria-live="polite"></p>
          <nav class="practice-session__controls" aria-label="Question controls">
            <button type="button" class="practice-secondary-button" data-session-action="previous" ${index === 0 ? 'disabled' : ''}>Previous</button>
            <div class="practice-session__step-controls">
              <button type="button" class="practice-secondary-button" data-session-action="next" ${index === total - 1 ? 'disabled' : ''}>Next</button>
              <button type="button" class="practice-primary-button" data-session-action="finish">Finish practice</button>
            </div>
          </nav>
        </div>
        <aside class="practice-question-overview" aria-labelledby="question-overview-heading">
          <div class="practice-question-overview__heading">
            <h3 id="question-overview-heading">Question overview</h3>
            <button type="button" class="practice-flag-button ${isFlagged ? 'practice-flag-button--active' : ''}" data-session-action="flag" aria-pressed="${isFlagged}">
              ${isFlagged ? 'Unflag question' : 'Flag question'}
            </button>
          </div>
          <div class="practice-question-grid">
            ${questions
              .map(({ response }, questionIndex) => {
                const isAnswered =
                  response?.selectedAnswer !== null && response?.selectedAnswer !== undefined;
                const flagged = response?.isFlagged ?? false;
                return `
                  <button
                    type="button"
                    class="practice-question-jump ${questionIndex === index ? 'practice-question-jump--current' : ''}"
                    data-question-index="${questionIndex}"
                    aria-label="Question ${questionIndex + 1}${isAnswered ? ', answered' : ', unanswered'}${flagged ? ', flagged' : ''}"
                    ${questionIndex === index ? 'aria-current="step"' : ''}
                  >
                    <span>${questionIndex + 1}</span>
                    <small>${isAnswered ? 'Answered' : 'Unanswered'}${flagged ? ' · Flagged' : ''}</small>
                  </button>
                `;
              })
              .join('')}
          </div>
          <p class="practice-field__hint">Answers and flags are saved as you work. No correctness feedback is shown during this task.</p>
        </aside>
      </div>
    </section>
  `;
}

function renderCompletion(result) {
  return `
    <section class="practice-completion" aria-labelledby="practice-completion-heading">
      <p class="eyebrow">SESSION SAVED</p>
      <h2 id="practice-completion-heading">Practice session complete</h2>
      ${EmptyState({
        title: 'Your answers have been saved',
        description: `${result.answeredCount} answered and ${result.unansweredCount} unanswered out of ${result.totalQuestions}. Scoring is pending; these counts do not represent a score.`,
      })}
      <a class="practice-primary-link" href="#/practice">Return to Practice Center</a>
    </section>
  `;
}

export function PracticeSessionPage() {
  return `
    <section class="practice-page practice-session-loading" data-practice-session-loading aria-live="polite">
      <p>Loading saved practice session…</p>
    </section>
  `;
}

export function mountPracticeSession(
  element,
  attemptId,
  { service = practiceSessionService } = {},
) {
  let session;
  let busy = false;
  let mounted = true;

  function renderError(message) {
    if (!mounted) {
      return;
    }
    element.innerHTML = `
      <section class="practice-page">
        ${EmptyState({
          title: 'Practice session unavailable',
          description: escapeHtml(message),
        })}
        <a class="practice-primary-link" href="#/practice">Return to Practice Center</a>
      </section>
    `;
  }

  function render() {
    if (mounted && session) {
      element.innerHTML = renderActiveSession(session);
    }
  }

  async function refresh() {
    if (!mounted) {
      return;
    }
    session = await service.getSession(attemptId);
    render();
  }

  async function perform(action) {
    if (busy || !mounted) {
      return;
    }
    busy = true;
    const status = element.querySelector('[data-session-status]');
    if (status) {
      status.textContent = 'Saving…';
    }
    element.querySelectorAll('button, input').forEach((control) => {
      control.disabled = true;
    });
    try {
      const currentQuestionId = session.attempt.questionIds[session.attempt.currentQuestionIndex];
      if (action === 'previous') {
        await service.goToQuestion(attemptId, session.attempt.currentQuestionIndex - 1);
        await refresh();
      } else if (action === 'next') {
        await service.goToQuestion(attemptId, session.attempt.currentQuestionIndex + 1);
        await refresh();
      } else if (action === 'flag') {
        await service.toggleFlag(attemptId, currentQuestionId);
        await refresh();
      } else if (action === 'finish') {
        const result = await service.completeAttempt(attemptId);
        if (mounted) {
          element.innerHTML = renderCompletion(result);
        }
      } else if (Number.isInteger(action)) {
        await service.goToQuestion(attemptId, action);
        await refresh();
      }
    } catch (error) {
      if (!mounted) {
        return;
      }
      const message =
        error instanceof Error ? error.message : 'The practice session could not be saved.';
      const currentStatus = element.querySelector('[data-session-status]');
      if (currentStatus) {
        currentStatus.textContent = message;
        currentStatus.setAttribute('role', 'alert');
      } else {
        renderError(message);
      }
      element.querySelectorAll('button, input').forEach((control) => {
        control.disabled = false;
      });
    } finally {
      busy = false;
    }
  }

  function handleClick(event) {
    const questionButton = event.target.closest('[data-question-index]');
    if (questionButton) {
      void perform(Number(questionButton.dataset.questionIndex));
      return;
    }
    const action = event.target.closest('[data-session-action]')?.dataset.sessionAction;
    if (action) {
      void perform(action);
    }
  }

  async function handleChange(event) {
    const answerInput = event.target.closest('[data-answer-id]');
    if (!answerInput || busy || !session || !mounted) {
      return;
    }
    busy = true;
    element.querySelectorAll('button, input').forEach((control) => {
      control.disabled = true;
    });
    try {
      const questionId = session.attempt.questionIds[session.attempt.currentQuestionIndex];
      await service.setAnswer(attemptId, questionId, answerInput.dataset.answerId);
      await refresh();
    } catch (error) {
      if (!mounted) {
        return;
      }
      const status = element.querySelector('[data-session-status]');
      if (status) {
        status.textContent =
          error instanceof Error ? error.message : 'Your answer could not be saved.';
        status.setAttribute('role', 'alert');
      }
      element.querySelectorAll('button, input').forEach((control) => {
        control.disabled = false;
      });
    } finally {
      busy = false;
    }
  }

  function handleAudioError(event) {
    if (event.target.matches?.('[data-practice-audio]')) {
      const audioError = event.target
        .closest('.practice-audio')
        ?.querySelector('[data-audio-error]');
      if (audioError) {
        audioError.hidden = false;
      }
    }
  }

  element.addEventListener('click', handleClick);
  element.addEventListener('change', handleChange);
  element.addEventListener('error', handleAudioError, true);

  void refresh().catch((error) => {
    renderError(
      error instanceof Error ? error.message : 'Saved practice session could not be loaded.',
    );
  });

  return () => {
    mounted = false;
    element.removeEventListener('click', handleClick);
    element.removeEventListener('change', handleChange);
    element.removeEventListener('error', handleAudioError, true);
  };
}
