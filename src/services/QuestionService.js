import { ContentLoadingError } from './ContentLoadingError.js';

const CATEGORY_EXAM_SECTIONS = Object.freeze({
  listening: 'listening-comprehension',
  structure: 'structure-written-expression',
  'written-expression': 'structure-written-expression',
  reading: 'reading-comprehension',
});

const EXAM_SECTIONS = new Set(Object.values(CATEGORY_EXAM_SECTIONS));
const CATEGORIES = new Set(Object.keys(CATEGORY_EXAM_SECTIONS));

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function getApprovedCategory(sourcePath) {
  if (!isNonEmptyString(sourcePath) || !sourcePath.endsWith('.json')) {
    throw new ContentLoadingError(`Invalid approved question source path: ${sourcePath}.`);
  }

  const normalizedPath = sourcePath.replace(/\\/g, '/');
  const match = normalizedPath.match(
    /^(?:\.\.\/data|src\/data)\/questions\/approved\/([^/]+)\/(?:[^/]+\/)*[^/]+\.json$/,
  );
  const categoryDirectory = match?.[1];

  if (!CATEGORIES.has(categoryDirectory)) {
    throw new ContentLoadingError(
      `Question source must be inside an approved category directory: ${sourcePath}.`,
    );
  }

  return categoryDirectory;
}

function createPassageIndex(passages) {
  if (!Array.isArray(passages)) {
    throw new ContentLoadingError('Reading passage collection must be an array.');
  }

  const passagesById = new Map();
  for (const passage of passages) {
    if (!passage || typeof passage !== 'object' || Array.isArray(passage)) {
      throw new ContentLoadingError('Reading passage record must be an object.');
    }
    if (!isNonEmptyString(passage.passageId)) {
      throw new ContentLoadingError('Reading passage is missing a valid passageId.');
    }
    if (passagesById.has(passage.passageId)) {
      throw new ContentLoadingError(`Duplicate passageId: ${passage.passageId}.`);
    }
    if (!isNonEmptyString(passage.content)) {
      throw new ContentLoadingError(`Passage ${passage.passageId}: content must be non-empty.`);
    }
    if (!Array.isArray(passage.questionIds)) {
      throw new ContentLoadingError(`Passage ${passage.passageId}: questionIds must be an array.`);
    }
    if (
      passage.questionIds.some((questionId) => !isNonEmptyString(questionId)) ||
      new Set(passage.questionIds).size !== passage.questionIds.length
    ) {
      throw new ContentLoadingError(
        `Passage ${passage.passageId}: questionIds must contain unique, non-empty IDs.`,
      );
    }

    passagesById.set(passage.passageId, passage);
  }

  return passagesById;
}

export function createQuestionService({ approvedQuestionFiles, passages, audioService } = {}) {
  if (
    !approvedQuestionFiles ||
    typeof approvedQuestionFiles !== 'object' ||
    Array.isArray(approvedQuestionFiles)
  ) {
    throw new ContentLoadingError(
      'Approved question files must be an object keyed by source path.',
    );
  }
  if (
    !audioService ||
    typeof audioService.getAudioGroupById !== 'function' ||
    typeof audioService.getAllAudioGroups !== 'function'
  ) {
    throw new ContentLoadingError('A valid audio service is required to load questions.');
  }

  const passagesById = createPassageIndex(passages);
  const questionsById = new Map();

  for (const [sourcePath, question] of Object.entries(approvedQuestionFiles)) {
    const categoryDirectory = getApprovedCategory(sourcePath);
    if (!question || typeof question !== 'object' || Array.isArray(question)) {
      throw new ContentLoadingError(`Question file ${sourcePath} must contain an object.`);
    }
    if (!isNonEmptyString(question.id)) {
      throw new ContentLoadingError(`Question file ${sourcePath} is missing a valid id.`);
    }
    if (question.status !== 'approved') {
      throw new ContentLoadingError(
        `Question ${question.id} (${sourcePath}) is not approved and cannot be loaded.`,
      );
    }
    if (!CATEGORIES.has(question.category) || question.category !== categoryDirectory) {
      throw new ContentLoadingError(
        `Question ${question.id} category must match its approved directory (${categoryDirectory}).`,
      );
    }
    if (question.examSection !== CATEGORY_EXAM_SECTIONS[question.category]) {
      throw new ContentLoadingError(
        `Question ${question.id} has an invalid examSection for category ${question.category}.`,
      );
    }
    if (questionsById.has(question.id)) {
      throw new ContentLoadingError(`Duplicate question ID: ${question.id}.`);
    }

    questionsById.set(question.id, question);
  }

  for (const question of questionsById.values()) {
    if (question.category === 'listening') {
      const audioGroup = audioService.getAudioGroupById(question.audioGroupId);
      if (!audioGroup) {
        throw new ContentLoadingError(
          `Question ${question.id} references missing audio group ${question.audioGroupId}.`,
        );
      }
      if (!audioGroup.questionIds.includes(question.id)) {
        throw new ContentLoadingError(
          `Audio group ${audioGroup.audioGroupId} does not list question ${question.id}.`,
        );
      }
    } else if (question.audioGroupId !== undefined) {
      throw new ContentLoadingError(
        `Question ${question.id} has audioGroupId but is not a Listening question.`,
      );
    }

    if (question.category === 'reading') {
      const passage = passagesById.get(question.passageId);
      if (!passage) {
        throw new ContentLoadingError(
          `Question ${question.id} references missing passage ${question.passageId}.`,
        );
      }
      if (!passage.questionIds.includes(question.id)) {
        throw new ContentLoadingError(
          `Passage ${passage.passageId} does not list question ${question.id}.`,
        );
      }
    } else if (question.passageId !== undefined) {
      throw new ContentLoadingError(
        `Question ${question.id} has passageId but is not a Reading question.`,
      );
    }
  }

  for (const audioGroup of audioService.getAllAudioGroups()) {
    for (const questionId of audioGroup.questionIds) {
      const question = questionsById.get(questionId);
      if (
        !question ||
        question.category !== 'listening' ||
        question.audioGroupId !== audioGroup.audioGroupId
      ) {
        throw new ContentLoadingError(
          `Audio group ${audioGroup.audioGroupId} has an invalid question reference: ${questionId}.`,
        );
      }
    }
  }

  for (const passage of passagesById.values()) {
    for (const questionId of passage.questionIds) {
      const question = questionsById.get(questionId);
      if (
        !question ||
        question.category !== 'reading' ||
        question.passageId !== passage.passageId
      ) {
        throw new ContentLoadingError(
          `Passage ${passage.passageId} has an invalid question reference: ${questionId}.`,
        );
      }
    }
  }

  return Object.freeze({
    getAllQuestions() {
      return [...questionsById.values()];
    },
    getQuestionsByCategory(category) {
      if (!CATEGORIES.has(category)) {
        throw new RangeError(`Unsupported question category: ${category}.`);
      }
      return [...questionsById.values()].filter((question) => question.category === category);
    },
    getQuestionsByExamSection(examSection) {
      if (!EXAM_SECTIONS.has(examSection)) {
        throw new RangeError(`Unsupported examination section: ${examSection}.`);
      }
      return [...questionsById.values()].filter((question) => question.examSection === examSection);
    },
    getQuestionById(questionId) {
      return questionsById.get(questionId) ?? null;
    },
    getAllPassages() {
      return [...passagesById.values()];
    },
    getPassageById(passageId) {
      return passagesById.get(passageId) ?? null;
    },
    getPassageForQuestion(questionId) {
      const question = questionsById.get(questionId);
      return question?.passageId ? (passagesById.get(question.passageId) ?? null) : null;
    },
    getAudioGroupById(audioGroupId) {
      return audioService.getAudioGroupById(audioGroupId);
    },
    getAudioGroupForQuestion(questionId) {
      const question = questionsById.get(questionId);
      return question?.audioGroupId ? audioService.getAudioGroupById(question.audioGroupId) : null;
    },
    getAudioAssetUrlForQuestion(questionId) {
      const question = questionsById.get(questionId);
      return question?.audioGroupId ? audioService.getAudioAssetUrl(question.audioGroupId) : null;
    },
  });
}
