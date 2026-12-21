import { EmptyState } from '../components/EmptyState.js';
import { getEligiblePracticeQuestions } from '../domain/PracticeEngine.js';
import { practiceSessionService } from '../services/PracticeSessionService.js';
import { questionService } from '../services/contentData.js';
import { escapeHtml } from '../utils/html.js';

const CATEGORY_LABELS = Object.freeze({
  listening: 'Listening',
  structure: 'Structure',
  'written-expression': 'Written Expression',
  reading: 'Reading',
});

const CATEGORY_EXAM_SECTIONS = Object.freeze({
  listening: 'listening-comprehension',
  structure: 'structure-written-expression',
  'written-expression': 'structure-written-expression',
  reading: 'reading-comprehension',
});

const MODE_OPTIONS = [
  ['topic-based', 'Topic-Based Practice', 'Focus on one category and topic.'],
  ['random', 'Random Practice', 'Choose a random set from approved questions.'],
  [
    'weakness-based',
    'Weakness-Based Practice',
    'Use scored practice history when enough evidence exists.',
  ],
  ['custom', 'Custom Practice', 'Combine categories, topics, and difficulty.'],
];

function option(value, label) {
  return `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;
}

function renderPracticeForm() {
  return `
    <section class="practice-page" data-practice-center aria-labelledby="practice-heading">
      <div class="practice-intro">
        <p class="eyebrow">FLEXIBLE LEARNING</p>
        <h2 id="practice-heading">Choose a way to practice</h2>
        <p>Practice uses approved learning questions. It is not a standard TOEFL ITP examination.</p>
      </div>
      <div class="practice-layout">
        <form class="practice-setup-card" data-practice-form>
          <fieldset class="practice-mode-picker">
            <legend>Practice mode</legend>
            <div class="practice-mode-grid">
              ${MODE_OPTIONS.map(
                ([value, title, description], index) => `
                  <label class="practice-mode-option">
                    <input type="radio" name="practice-mode" value="${value}" ${index === 0 ? 'checked' : ''}>
                    <span class="practice-mode-option__copy">
                      <strong>${title}</strong>
                      <span>${description}</span>
                    </span>
                  </label>
                `,
              ).join('')}
            </div>
          </fieldset>

          <div class="practice-fields">
            <div class="practice-field" data-single-category-field>
              <label for="practice-category">Learning category</label>
              <select id="practice-category" data-practice-category></select>
            </div>
            <fieldset class="practice-field practice-checklist" data-custom-categories-field hidden>
              <legend>Learning categories</legend>
              <div data-custom-categories></div>
            </fieldset>
            <div class="practice-field" data-topic-field>
              <label for="practice-topic">Topic</label>
              <select id="practice-topic" data-practice-topic></select>
            </div>
            <fieldset class="practice-field practice-checklist" data-custom-topics-field hidden>
              <legend>Topics (optional)</legend>
              <div data-custom-topics></div>
            </fieldset>
            <div class="practice-field" data-weakness-field hidden>
              <label for="practice-weakness">Evidence-based topic</label>
              <select id="practice-weakness" data-practice-weakness disabled>
                <option value="">Checking scored practice history…</option>
              </select>
              <p class="practice-field__hint" data-weakness-hint></p>
            </div>
            <div class="practice-field">
              <label for="practice-difficulty">Difficulty</label>
              <select id="practice-difficulty" data-practice-difficulty>
                <option value="">Any available difficulty</option>
              </select>
            </div>
            <div class="practice-field">
              <label for="practice-count">Number of questions</label>
              <input id="practice-count" data-practice-count type="number" min="1" value="1" required>
              <p class="practice-field__hint" data-eligible-count></p>
            </div>
          </div>

          <div class="practice-notice" data-no-content hidden>
            ${EmptyState({
              title: 'No approved questions are available yet',
              description:
                'Practice setup will become available when reviewed educational questions are approved for production.',
            })}
          </div>
          <p class="practice-form-error" data-practice-error role="alert" hidden></p>
          <button class="practice-primary-button" type="submit" data-start-practice>Start practice</button>
        </form>

        <aside class="practice-side-column">
          <div class="practice-guidance-card">
            <p class="eyebrow">PERSONALIZED PRACTICE</p>
            <h3>Recommendations need evidence</h3>
            <p>Weakness-based practice uses scored practice responses and the project's minimum evidence threshold. It will not guess at a topic.</p>
          </div>
          <section class="practice-resumable-card" aria-labelledby="resume-heading">
            <p class="eyebrow">YOUR SESSIONS</p>
            <h3 id="resume-heading">Resume practice</h3>
            <div data-resumable-list>
              <p class="practice-field__hint">Checking for interrupted sessions…</p>
            </div>
          </section>
        </aside>
      </div>
    </section>
  `;
}

function getMode(form) {
  return form.querySelector('[name="practice-mode"]:checked')?.value ?? 'topic-based';
}

export function PracticeCenterPage() {
  return renderPracticeForm();
}

export function mountPracticeCenter(
  element,
  { service = practiceSessionService, content = questionService } = {},
) {
  const form = element.querySelector('[data-practice-form]');
  let mounted = true;
  const allQuestions = content.getAllQuestions();
  const approvedQuestions = allQuestions.filter(
    (question) =>
      question.status === 'approved' &&
      CATEGORY_EXAM_SECTIONS[question.category] === question.examSection,
  );
  const availableCategories = [
    ...new Set(approvedQuestions.map((question) => question.category)),
  ].filter((category) => CATEGORY_LABELS[category]);
  const categorySelect = form.querySelector('[data-practice-category]');
  const topicSelect = form.querySelector('[data-practice-topic]');
  const weaknessSelect = form.querySelector('[data-practice-weakness]');
  const difficultySelect = form.querySelector('[data-practice-difficulty]');
  const questionCount = form.querySelector('[data-practice-count]');
  const errorMessage = form.querySelector('[data-practice-error]');
  const eligibleCount = form.querySelector('[data-eligible-count]');
  const weaknessTopics = [];
  let eligibleQuestions = [];

  categorySelect.innerHTML = [
    option('all', 'All available categories'),
    ...availableCategories.map((category) => option(category, CATEGORY_LABELS[category])),
  ].join('');
  form.querySelector('[data-custom-categories]').innerHTML = availableCategories
    .map(
      (category) => `
        <label class="practice-checklist__item">
          <input type="checkbox" value="${escapeHtml(category)}" checked>
          <span>${escapeHtml(CATEGORY_LABELS[category])}</span>
        </label>
      `,
    )
    .join('');
  if (availableCategories.length) {
    categorySelect.value = availableCategories[0];
  }
  form.querySelector('[data-no-content]').hidden = approvedQuestions.length > 0;
  form.querySelector('[data-start-practice]').disabled = approvedQuestions.length === 0;

  function selectedCustomCategories() {
    return [...form.querySelectorAll('[data-custom-categories] input:checked')].map(
      (input) => input.value,
    );
  }

  function selectedCustomTopics() {
    return [...form.querySelectorAll('[data-custom-topics] input:checked')].map(
      (input) => input.value,
    );
  }

  function selectedWeakness() {
    const index = Number(weaknessSelect.value);
    return Number.isInteger(index) ? (weaknessTopics[index] ?? null) : null;
  }

  function baseConfiguration() {
    const mode = getMode(form);
    const configuration = {
      mode,
      questionCount: Number(questionCount.value),
      difficulty: difficultySelect.value || undefined,
    };
    if (mode === 'topic-based') {
      configuration.category = categorySelect.value;
      configuration.topic = topicSelect.value;
    } else if (mode === 'random') {
      configuration.category = categorySelect.value || 'all';
    } else if (mode === 'weakness-based') {
      const selected = selectedWeakness();
      configuration.category = selected?.category;
      configuration.topic = selected?.topic;
    } else {
      configuration.categories = selectedCustomCategories();
      configuration.topics = selectedCustomTopics();
    }
    return configuration;
  }

  function fillTopics() {
    const mode = getMode(form);
    const selectedTopics = new Set(selectedCustomTopics());
    const categories =
      mode === 'custom' ? selectedCustomCategories() : [categorySelect.value].filter(Boolean);
    const topics = [
      ...new Set(
        approvedQuestions
          .filter((question) => categories.includes(question.category))
          .map((question) => question.topic),
      ),
    ].sort();
    const current = topicSelect.value;
    topicSelect.innerHTML = topics.map((topic) => option(topic, topic)).join('');
    if (topics.includes(current)) {
      topicSelect.value = current;
    }

    const topicContainer = form.querySelector('[data-custom-topics]');
    topicContainer.innerHTML = topics
      .map(
        (topic) => `
          <label class="practice-checklist__item">
            <input type="checkbox" value="${escapeHtml(topic)}" ${selectedTopics.has(topic) ? 'checked' : ''}>
            <span>${escapeHtml(topic)}</span>
          </label>
        `,
      )
      .join('');
  }

  function renderWeaknessTopics() {
    weaknessSelect.innerHTML = weaknessTopics.length
      ? weaknessTopics
          .map((entry, index) =>
            option(
              String(index),
              `${CATEGORY_LABELS[entry.category]} · ${entry.topic} (${entry.accuracy < 50 ? 'Needs Foundation' : 'Developing'}; ${entry.accuracy.toFixed(0)}% across ${entry.answeredCount} answered)`,
            ),
          )
          .join('')
      : option('', 'No evidence-based topics available');
    weaknessSelect.disabled = weaknessTopics.length === 0;
    form.querySelector('[data-weakness-hint]').textContent = weaknessTopics.length
      ? 'Topics are based on scored practice history; repeated patterns are prioritized.'
      : 'A topic needs at least five scored answers and accuracy below 70% before it is offered here.';
  }

  function updateModeFields() {
    const mode = getMode(form);
    if (
      ['topic-based', 'weakness-based'].includes(mode) &&
      !availableCategories.includes(categorySelect.value)
    ) {
      categorySelect.value = availableCategories[0] ?? '';
    }
    form.querySelector('[data-single-category-field]').hidden = [
      'custom',
      'weakness-based',
    ].includes(mode);
    form.querySelector('[data-custom-categories-field]').hidden = mode !== 'custom';
    form.querySelector('[data-topic-field]').hidden = mode !== 'topic-based';
    form.querySelector('[data-custom-topics-field]').hidden = mode !== 'custom';
    form.querySelector('[data-weakness-field]').hidden = mode !== 'weakness-based';
    fillTopics();
  }

  function updateEligibleQuestions() {
    const mode = getMode(form);
    const configuration = baseConfiguration();
    const optionsConfiguration = { ...configuration, difficulty: undefined };
    let optionsQuestions = [];
    try {
      optionsQuestions = getEligiblePracticeQuestions(approvedQuestions, optionsConfiguration);
    } catch {
      optionsQuestions = [];
    }
    try {
      eligibleQuestions = getEligiblePracticeQuestions(approvedQuestions, configuration);
    } catch {
      eligibleQuestions = [];
    }
    const difficulties = [
      ...new Set(optionsQuestions.map((question) => question.difficulty)),
    ].sort();
    const selectedDifficulty = difficultySelect.value;
    difficultySelect.innerHTML = [
      option('', 'Any available difficulty'),
      ...difficulties.map((difficulty) => option(difficulty, difficulty)),
    ].join('');
    if (difficulties.includes(selectedDifficulty)) {
      difficultySelect.value = selectedDifficulty;
    }

    if (questionCount.value === '' || Number(questionCount.value) < 1) {
      questionCount.value = String(Math.max(1, Math.min(10, eligibleQuestions.length)));
    }
    questionCount.max = String(eligibleQuestions.length);
    const count = Number(questionCount.value);
    const hasEnoughQuestions = count > 0 && count <= eligibleQuestions.length;
    eligibleCount.textContent = eligibleQuestions.length
      ? `${eligibleQuestions.length} approved question${eligibleQuestions.length === 1 ? '' : 's'} available for these filters.`
      : 'No approved questions match these settings.';
    if (!hasEnoughQuestions && eligibleQuestions.length > 0) {
      eligibleCount.textContent += ` Choose a count from 1 to ${eligibleQuestions.length}.`;
    }
    form.querySelector('[data-start-practice]').disabled =
      approvedQuestions.length === 0 || !hasEnoughQuestions;
    if (mode === 'weakness-based' && !weaknessTopics.length) {
      form.querySelector('[data-start-practice]').disabled = true;
    }
  }

  function updateSetup() {
    updateModeFields();
    updateEligibleQuestions();
  }

  const handleChange = () => updateSetup();
  const handleCountInput = () => updateEligibleQuestions();
  async function handleSubmit(event) {
    event.preventDefault();
    errorMessage.hidden = true;
    const configuration = baseConfiguration();
    configuration.questionCount = Number(questionCount.value);
    if (configuration.difficulty === '') {
      configuration.difficulty = undefined;
    }

    const button = form.querySelector('[data-start-practice]');
    button.disabled = true;
    try {
      const attempt = await service.startSession(configuration);
      if (mounted) {
        window.location.hash = `#/practice/session/${encodeURIComponent(attempt.attemptId)}`;
      }
    } catch (error) {
      if (mounted) {
        errorMessage.textContent =
          error instanceof Error ? error.message : 'Practice could not start.';
        errorMessage.hidden = false;
        updateEligibleQuestions();
      }
    } finally {
      if (mounted) {
        button.disabled =
          !eligibleQuestions.length || Number(questionCount.value) > eligibleQuestions.length;
      }
    }
  }

  form.addEventListener('change', handleChange);
  questionCount.addEventListener('input', handleCountInput);
  form.addEventListener('submit', handleSubmit);

  updateSetup();
  service
    .getWeaknessTopics()
    .then((topics) => {
      if (!mounted) {
        return;
      }
      weaknessTopics.push(...topics);
      renderWeaknessTopics();
      updateEligibleQuestions();
    })
    .catch((error) => {
      if (!mounted) {
        return;
      }
      weaknessSelect.innerHTML = option('', 'Practice history unavailable');
      weaknessSelect.disabled = true;
      form.querySelector('[data-weakness-hint]').textContent =
        error instanceof Error ? error.message : 'Scored practice history could not be loaded.';
    });

  const resumableList = element.querySelector('[data-resumable-list]');
  service
    .getResumableAttempts()
    .then((attempts) => {
      if (!mounted) {
        return;
      }
      resumableList.innerHTML = attempts.length
        ? attempts
            .map(
              (attempt) => `
                <a class="practice-resume-link" href="#/practice/session/${encodeURIComponent(attempt.attemptId)}">
                  <span>${escapeHtml(attempt.configuration.practiceMode ?? 'Practice')} · ${attempt.questionIds.length} questions</span>
                  <small>Continue at question ${attempt.currentQuestionIndex + 1}</small>
                </a>
              `,
            )
            .join('')
        : '<p class="practice-field__hint">No interrupted practice sessions to resume.</p>';
    })
    .catch((error) => {
      if (!mounted) {
        return;
      }
      resumableList.innerHTML = `<p class="practice-form-error">${escapeHtml(error instanceof Error ? error.message : 'Saved sessions could not be loaded.')}</p>`;
    });

  return () => {
    mounted = false;
    form.removeEventListener('change', handleChange);
    questionCount.removeEventListener('input', handleCountInput);
    form.removeEventListener('submit', handleSubmit);
  };
}
