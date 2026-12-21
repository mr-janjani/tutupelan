const CATEGORY_EXAM_SECTIONS = Object.freeze({
  listening: 'listening-comprehension',
  structure: 'structure-written-expression',
  'written-expression': 'structure-written-expression',
  reading: 'reading-comprehension',
});

const CATEGORIES = new Set(Object.keys(CATEGORY_EXAM_SECTIONS));
const MODES = new Set(['topic-based', 'random', 'weakness-based', 'custom']);

export class PracticeSelectionError extends Error {
  constructor(message, { code = 'invalid-configuration' } = {}) {
    super(message);
    this.name = 'PracticeSelectionError';
    this.code = code;
  }
}

function isValidQuestion(question) {
  return (
    question?.status === 'approved' &&
    CATEGORIES.has(question.category) &&
    question.examSection === CATEGORY_EXAM_SECTIONS[question.category]
  );
}

function validateConfiguration(configuration) {
  if (!configuration || !MODES.has(configuration.mode)) {
    throw new PracticeSelectionError('Choose a supported practice mode.');
  }
  if (!Number.isInteger(configuration.questionCount) || configuration.questionCount < 1) {
    throw new PracticeSelectionError('Question count must be a positive whole number.');
  }

  if (configuration.mode === 'topic-based') {
    if (!CATEGORIES.has(configuration.category) || !configuration.topic) {
      throw new PracticeSelectionError('Choose an available category and topic.');
    }
  } else if (configuration.mode === 'random') {
    if (configuration.category !== 'all' && !CATEGORIES.has(configuration.category)) {
      throw new PracticeSelectionError('Choose a category or all categories.');
    }
  } else if (configuration.mode === 'weakness-based') {
    if (!CATEGORIES.has(configuration.category) || !configuration.topic) {
      throw new PracticeSelectionError('Choose an evidence-based weakness topic.');
    }
  } else {
    if (
      !Array.isArray(configuration.categories) ||
      configuration.categories.length === 0 ||
      configuration.categories.some((category) => !CATEGORIES.has(category))
    ) {
      throw new PracticeSelectionError('Choose one or more available categories.');
    }
    if (configuration.topics !== undefined && !Array.isArray(configuration.topics)) {
      throw new PracticeSelectionError('Custom topics must be a list.');
    }
  }
}

export function getEligiblePracticeQuestions(questions, configuration) {
  validateConfiguration(configuration);
  if (!Array.isArray(questions)) {
    throw new PracticeSelectionError('Approved questions must be supplied as a collection.');
  }

  const categories =
    configuration.mode === 'random'
      ? configuration.category === 'all'
        ? [...CATEGORIES]
        : [configuration.category]
      : configuration.mode === 'custom'
        ? configuration.categories
        : [configuration.category];
  const topics =
    configuration.mode === 'custom' && configuration.topics?.length
      ? new Set(configuration.topics)
      : null;

  return questions.filter(
    (question) =>
      isValidQuestion(question) &&
      categories.includes(question.category) &&
      (!configuration.topic || question.topic === configuration.topic) &&
      (!topics || topics.has(question.topic)) &&
      (!configuration.difficulty || question.difficulty === configuration.difficulty),
  );
}

export function selectPracticeQuestions(questions, configuration, random = Math.random) {
  const eligible = getEligiblePracticeQuestions(questions, configuration);
  if (eligible.length === 0) {
    throw new PracticeSelectionError('No approved questions match these settings.', {
      code: 'no-eligible-questions',
    });
  }
  if (configuration.questionCount > eligible.length) {
    throw new PracticeSelectionError(
      `Only ${eligible.length} approved questions match these settings. Reduce the question count.`,
      { code: 'insufficient-questions' },
    );
  }

  const shuffled = [...eligible];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new PracticeSelectionError('Question selection requires a valid random source.');
    }
    const swapIndex = Math.floor(value * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, configuration.questionCount);
}

export function findWeaknessTopics({ attempts, responses, snapshots }) {
  const attemptsById = new Map(
    attempts
      .filter((attempt) => attempt.mode === 'practice' && attempt.status === 'completed')
      .map((attempt) => [attempt.attemptId, attempt]),
  );
  const snapshotsByQuestion = new Map();
  for (const snapshot of snapshots) {
    if (attemptsById.has(snapshot.attemptId)) {
      snapshotsByQuestion.set(`${snapshot.attemptId}:${snapshot.questionId}`, snapshot);
    }
  }

  const grouped = new Map();
  for (const response of responses) {
    if (
      !attemptsById.has(response.attemptId) ||
      typeof response.selectedAnswer !== 'string' ||
      response.selectedAnswer.trim().length === 0
    ) {
      continue;
    }
    if (typeof response.isCorrect !== 'boolean') {
      continue;
    }
    const snapshot = snapshotsByQuestion.get(`${response.attemptId}:${response.questionId}`);
    const question = snapshot?.questionContent;
    if (!question?.topic || !CATEGORIES.has(question.category)) {
      continue;
    }

    const key = `${question.category}:${question.topic}`;
    const entry = grouped.get(key) ?? {
      category: question.category,
      topic: question.topic,
      answeredCount: 0,
      correctCount: 0,
      sessions: new Set(),
    };
    entry.answeredCount += 1;
    entry.correctCount += Number(response.isCorrect);
    entry.sessions.add(response.attemptId);
    grouped.set(key, entry);
  }

  return [...grouped.values()]
    .filter((entry) => entry.answeredCount >= 5)
    .map((entry) => ({
      category: entry.category,
      topic: entry.topic,
      answeredCount: entry.answeredCount,
      correctCount: entry.correctCount,
      accuracy: (entry.correctCount / entry.answeredCount) * 100,
      sessionCount: entry.sessions.size,
    }))
    .filter((entry) => entry.accuracy < 70)
    .sort(
      (left, right) =>
        right.sessionCount - left.sessionCount ||
        left.accuracy - right.accuracy ||
        left.topic.localeCompare(right.topic),
    );
}
