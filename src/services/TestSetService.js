import {
  isNonEmptyString,
  validateLicensing,
  validateQuestionContent,
} from './QuestionValidationService.js';

const EXAM_SECTION_REQUIREMENTS = Object.freeze({
  'listening-comprehension': Object.freeze({
    durationMinutes: 35,
    questionCount: 50,
    categories: Object.freeze({ listening: 50 }),
  }),
  'structure-written-expression': Object.freeze({
    durationMinutes: 25,
    questionCount: 40,
    categories: Object.freeze({ structure: 20, 'written-expression': 20 }),
  }),
  'reading-comprehension': Object.freeze({
    durationMinutes: 55,
    questionCount: 50,
    categories: Object.freeze({ reading: 50 }),
  }),
});

const TEST_SET_TYPES = new Set(['full-test', 'section-test', 'practice']);
const AUDIO_TYPES = new Set(['short-conversation', 'long-conversation', 'talk']);
const EXAM_SECTIONS = Object.keys(EXAM_SECTION_REQUIREMENTS);

function createReadiness(testSetId, type) {
  return {
    testSetId,
    type,
    status: 'invalid',
    ready: false,
    requiredQuestionCount: 0,
    selectedQuestionCount: 0,
    availableQuestionCount: 0,
    errors: [],
    incompleteReasons: [],
  };
}

function resolveSharedContent(question, questionService, readiness, location) {
  const category = question.category;
  if (category === 'listening') {
    const audioGroup = questionService.getAudioGroupForQuestion(question.id);
    if (
      !isNonEmptyString(question.audioGroupId) ||
      !audioGroup ||
      audioGroup.audioGroupId !== question.audioGroupId ||
      !Number.isInteger(audioGroup.version) ||
      audioGroup.version < 1 ||
      !AUDIO_TYPES.has(audioGroup.audioType) ||
      !isNonEmptyString(audioGroup.audioFile) ||
      !isNonEmptyString(audioGroup.transcript) ||
      !Array.isArray(audioGroup.questionIds) ||
      !audioGroup.questionIds.includes(question.id)
    ) {
      readiness.errors.push(`${location}: listening audio group does not resolve.`);
      return null;
    }
    const licensingErrors = [];
    validateLicensing(
      audioGroup.licensing,
      `Audio group ${audioGroup.audioGroupId}`,
      licensingErrors,
    );
    if (licensingErrors.length > 0) {
      readiness.errors.push(`${location}: ${licensingErrors.join('; ')}.`);
      return null;
    }
    return;
  }

  if (category === 'reading') {
    const passage = questionService.getPassageForQuestion(question.id);
    if (
      !isNonEmptyString(question.passageId) ||
      !passage ||
      passage.passageId !== question.passageId ||
      !Number.isInteger(passage.version) ||
      passage.version < 1 ||
      !Array.isArray(passage.questionIds) ||
      !passage.questionIds.includes(question.id)
    ) {
      readiness.errors.push(`${location}: reading passage does not resolve.`);
      return null;
    }
    if (!isNonEmptyString(passage.content)) {
      readiness.errors.push(`${location}: reading passage content is empty.`);
      return null;
    }
    const licensingErrors = [];
    validateLicensing(passage.licensing, `Passage ${passage.passageId}`, licensingErrors);
    if (licensingErrors.length > 0) {
      readiness.errors.push(`${location}: ${licensingErrors.join('; ')}.`);
      return null;
    }
    return;
  }

  if (question.audioGroupId !== undefined || question.passageId !== undefined) {
    readiness.errors.push(
      `${location}: non-listening/reading question has an invalid shared reference.`,
    );
    return null;
  }
}

function validateQuestionReference(questionId, sectionId, questionService, readiness) {
  const location = `Test set ${readiness.testSetId}, question ${questionId}`;
  const question = questionService.getQuestionById(questionId);
  if (!question) {
    readiness.errors.push(`${location}: question is not available in approved content.`);
    return null;
  }
  const errorsBeforeQuestion = readiness.errors.length;
  readiness.errors.push(
    ...validateQuestionContent(question, { location: `test set ${readiness.testSetId}` }),
  );
  if (question.id !== questionId) {
    readiness.errors.push(`${location}: question record ID does not match the manifest ID.`);
  }
  if (question.examSection !== sectionId) {
    readiness.errors.push(
      `${location}: question belongs to ${question.examSection}, not ${sectionId}.`,
    );
  }
  resolveSharedContent(question, questionService, readiness, location);
  return readiness.errors.length > errorsBeforeQuestion ? null : question;
}

function validateSection(testSet, section, questionService, readiness, seenQuestionIds) {
  const sectionName = isNonEmptyString(section?.section) ? section.section : '(missing section)';
  const location = `Test set ${testSet.testSetId}, section ${sectionName}`;
  const requirement = EXAM_SECTION_REQUIREMENTS[section?.section];
  if (!requirement) {
    readiness.errors.push(`${location}: section must use a canonical examination section value.`);
    return;
  }
  if (!Array.isArray(section.questionIds)) {
    readiness.errors.push(`${location}: questionIds must be an array.`);
    return;
  }

  if (!Number.isInteger(section.requiredQuestionCount) || section.requiredQuestionCount < 1) {
    readiness.errors.push(`${location}: requiredQuestionCount must be a positive integer.`);
  }

  if (testSet.type === 'practice') {
    if (
      section.durationMinutes !== undefined &&
      section.durationMinutes !== null &&
      (!Number.isInteger(section.durationMinutes) || section.durationMinutes < 1)
    ) {
      readiness.errors.push(
        `${location}: durationMinutes must be omitted, null, or a positive integer.`,
      );
    }
    if (
      Number.isInteger(section.requiredQuestionCount) &&
      section.questionIds.length > section.requiredQuestionCount
    ) {
      readiness.errors.push(`${location}: questionIds cannot exceed requiredQuestionCount.`);
    }
  } else if (testSet.type === 'full-test' || testSet.type === 'section-test') {
    if (section.requiredQuestionCount !== requirement.questionCount) {
      readiness.errors.push(
        `${location}: requiredQuestionCount must be ${requirement.questionCount}.`,
      );
    }
    if (section.durationMinutes !== requirement.durationMinutes) {
      readiness.errors.push(`${location}: durationMinutes must be ${requirement.durationMinutes}.`);
    }
    if (section.questionIds.length > requirement.questionCount) {
      readiness.errors.push(`${location}: questionIds cannot exceed ${requirement.questionCount}.`);
    } else if (section.questionIds.length < requirement.questionCount) {
      readiness.incompleteReasons.push(
        `${sectionName}: ${section.questionIds.length} of ${requirement.questionCount} required question IDs are assigned.`,
      );
    }
  }

  const sectionCategoryCounts = new Map();
  const availableQuestionIds = new Set();
  for (const questionId of section.questionIds) {
    if (!isNonEmptyString(questionId)) {
      readiness.errors.push(`${location}: questionIds must contain non-empty strings.`);
      continue;
    }
    if (seenQuestionIds.has(questionId)) {
      readiness.errors.push(`Test set ${testSet.testSetId}: duplicate question ID ${questionId}.`);
      continue;
    }
    seenQuestionIds.add(questionId);

    const result = validateQuestionReference(
      questionId,
      section.section,
      questionService,
      readiness,
    );
    if (result) {
      availableQuestionIds.add(questionId);
      sectionCategoryCounts.set(
        result.category,
        (sectionCategoryCounts.get(result.category) ?? 0) + 1,
      );
    }
  }

  readiness.selectedQuestionCount += section.questionIds.length;
  if (Number.isInteger(section.requiredQuestionCount)) {
    readiness.requiredQuestionCount += section.requiredQuestionCount;
  }
  readiness.availableQuestionCount += availableQuestionIds.size;

  if (testSet.type !== 'practice' && section.questionIds.length === requirement.questionCount) {
    for (const [category, expectedCount] of Object.entries(requirement.categories)) {
      const actualCount = sectionCategoryCounts.get(category) ?? 0;
      if (actualCount !== expectedCount) {
        readiness.errors.push(
          `${location}: expected ${expectedCount} ${category} questions, got ${actualCount}.`,
        );
      }
    }
  }

  const availableCount = availableQuestionIds.size;

  if (
    testSet.type === 'practice' &&
    Number.isInteger(section.requiredQuestionCount) &&
    section.questionIds.length < section.requiredQuestionCount
  ) {
    readiness.incompleteReasons.push(
      `${sectionName}: ${section.questionIds.length} of ${section.requiredQuestionCount} requested questions are assigned.`,
    );
  }
  if (availableCount < section.questionIds.length) {
    readiness.incompleteReasons.push(
      `${sectionName}: only ${availableCount} of ${section.questionIds.length} assigned questions are available.`,
    );
  }
}

function validateOneTestSet(testSet, questionService, seenTestSetIds, duplicateTestSetIds) {
  const testSetId = isNonEmptyString(testSet?.testSetId)
    ? testSet.testSetId
    : '(missing testSetId)';
  const readiness = createReadiness(testSetId, testSet?.type);

  if (!isNonEmptyString(testSet?.testSetId)) {
    readiness.errors.push('testSetId must be a non-empty string.');
  } else if (duplicateTestSetIds.has(testSet.testSetId) || seenTestSetIds.has(testSet.testSetId)) {
    readiness.errors.push(`Duplicate testSetId ${testSet.testSetId}.`);
  } else {
    seenTestSetIds.add(testSet.testSetId);
  }
  if (!isNonEmptyString(testSet?.name)) {
    readiness.errors.push(`Test set ${testSetId}: name must be a non-empty string.`);
  }
  if (!isNonEmptyString(testSet?.description)) {
    readiness.errors.push(`Test set ${testSetId}: description must be a non-empty string.`);
  }
  if (!Number.isInteger(testSet?.version) || testSet.version < 1) {
    readiness.errors.push(`Test set ${testSetId}: version must be a positive integer.`);
  }
  if (!TEST_SET_TYPES.has(testSet?.type)) {
    readiness.errors.push(
      `Test set ${testSetId}: type must be full-test, section-test, or practice.`,
    );
  }
  if (testSet?.status !== undefined && !['available', 'unavailable'].includes(testSet.status)) {
    readiness.errors.push(`Test set ${testSetId}: status must be available or unavailable.`);
  }
  if (testSet?.status === 'unavailable') {
    readiness.incompleteReasons.push('Manifest publication status is unavailable.');
  }
  if (!Array.isArray(testSet?.sections) || testSet.sections.length === 0) {
    readiness.errors.push(`Test set ${testSetId}: sections must be a non-empty array.`);
    readiness.status = 'invalid';
    return readiness;
  }
  if (testSet.type === 'full-test') {
    const sectionIds = testSet.sections.map((section) => section?.section);
    if (
      sectionIds.length !== EXAM_SECTIONS.length ||
      sectionIds.some((id, i) => id !== EXAM_SECTIONS[i])
    ) {
      readiness.errors.push(
        `Test set ${testSetId}: Full Test sections must be Listening, Structure and Written Expression, then Reading.`,
      );
    }
  }
  if (testSet.type === 'section-test' && testSet.sections.length !== 1) {
    readiness.errors.push(`Test set ${testSetId}: Section Test must contain exactly one section.`);
  }

  const sectionIds = new Set();
  const seenQuestionIds = new Set();
  testSet.sections.forEach((section) => {
    if (sectionIds.has(section?.section)) {
      readiness.errors.push(
        `Test set ${testSetId}: duplicate section ${section?.section ?? '(missing section)'}.`,
      );
    }
    sectionIds.add(section?.section);
    validateSection(testSet, section, questionService, readiness, seenQuestionIds);
  });

  if (testSet.type === 'full-test' && readiness.selectedQuestionCount > 140) {
    readiness.errors.push(`Test set ${testSetId}: Full Test cannot exceed 140 question IDs.`);
  }

  readiness.status = readiness.errors.length
    ? 'invalid'
    : readiness.incompleteReasons.length
      ? 'incomplete'
      : 'ready';
  readiness.ready = readiness.status === 'ready';
  return readiness;
}

export function validateTestSetManifest(manifest, questionService) {
  const errors = [];
  const readiness = [];
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { errors: ['Test-set manifest must be an object.'], readiness };
  }
  const invalidSchemaVersion = manifest.schemaVersion !== 1;
  if (!Array.isArray(manifest.testSets)) {
    if (invalidSchemaVersion) {
      errors.push('Test-set manifest schemaVersion must be 1.');
    }
    errors.push('Test-set manifest testSets must be an array.');
    return { errors, readiness };
  }
  if (
    !questionService ||
    typeof questionService.getQuestionById !== 'function' ||
    typeof questionService.getAudioGroupForQuestion !== 'function' ||
    typeof questionService.getPassageForQuestion !== 'function'
  ) {
    return {
      errors: [...errors, 'A complete question, audio, and passage service is required.'],
      readiness,
    };
  }

  const testSetIdCounts = new Map();
  for (const testSet of manifest.testSets) {
    if (isNonEmptyString(testSet?.testSetId)) {
      testSetIdCounts.set(testSet.testSetId, (testSetIdCounts.get(testSet.testSetId) ?? 0) + 1);
    }
  }
  const duplicateTestSetIds = new Set(
    [...testSetIdCounts].filter(([, count]) => count > 1).map(([id]) => id),
  );
  const seenTestSetIds = new Set();
  for (const testSet of manifest.testSets) {
    const result = validateOneTestSet(
      testSet,
      questionService,
      seenTestSetIds,
      duplicateTestSetIds,
    );
    if (invalidSchemaVersion) {
      result.status = 'invalid';
    }
    result.ready = result.status === 'ready';
    readiness.push(result);
    errors.push(...result.errors.map((error) => `Test-set manifest: ${error}`));
  }

  if (invalidSchemaVersion) {
    errors.unshift('Test-set manifest schemaVersion must be 1.');
  }

  return { errors, readiness };
}

export class TestSetError extends Error {
  constructor(message, { code = 'test-set-error', readiness } = {}) {
    super(message);
    this.name = 'TestSetError';
    this.code = code;
    if (readiness) {
      this.readiness = readiness;
    }
  }
}

export function createTestSetService({ manifest, questionService } = {}) {
  if (
    !questionService ||
    typeof questionService.getQuestionById !== 'function' ||
    typeof questionService.getAudioGroupForQuestion !== 'function' ||
    typeof questionService.getPassageForQuestion !== 'function'
  ) {
    throw new TestSetError('A complete question, audio, and passage service is required.', {
      code: 'invalid-service',
    });
  }

  function getValidation() {
    return validateTestSetManifest(manifest, questionService);
  }

  function getTestSetById(testSetId) {
    if (!Array.isArray(manifest?.testSets)) {
      return null;
    }
    return manifest.testSets.find((testSet) => testSet.testSetId === testSetId) ?? null;
  }

  function getReadiness(testSetId) {
    const validation = getValidation();
    const result = validation.readiness.find((item) => item.testSetId === testSetId);
    if (!result) {
      throw new TestSetError(`Test set ${testSetId} does not exist.`, {
        code: 'test-set-not-found',
      });
    }
    return result;
  }

  return Object.freeze({
    getAllTestSets() {
      return [...(Array.isArray(manifest?.testSets) ? manifest.testSets : [])];
    },
    getTestSetById,
    validateManifest: getValidation,
    getReadiness,
    prepareTestSet(testSetId) {
      const testSet = getTestSetById(testSetId);
      if (!testSet) {
        throw new TestSetError(`Test set ${testSetId} does not exist.`, {
          code: 'test-set-not-found',
        });
      }

      const readiness = getReadiness(testSetId);
      if (!readiness.ready) {
        throw new TestSetError(
          `Test set ${testSetId} is ${readiness.status} and cannot be prepared.`,
          { code: `test-set-${readiness.status}`, readiness },
        );
      }

      const sections = testSet.sections.map((section) => ({
        section: section.section,
        durationMinutes: section.durationMinutes ?? null,
        questionIds: [...section.questionIds],
        questions: section.questionIds.map((questionId) => {
          const question = questionService.getQuestionById(questionId);
          return {
            question,
            audioGroup:
              question.category === 'listening'
                ? questionService.getAudioGroupForQuestion(questionId)
                : null,
            passage:
              question.category === 'reading'
                ? questionService.getPassageForQuestion(questionId)
                : null,
          };
        }),
      }));

      return {
        testSetId: testSet.testSetId,
        version: testSet.version,
        type: testSet.type,
        isStandardExam: testSet.type !== 'practice',
        sections,
        questionIds: sections.flatMap((section) => section.questionIds),
        totalQuestions: readiness.selectedQuestionCount,
        totalDurationMinutes: sections.reduce(
          (total, section) => total + (section.durationMinutes ?? 0),
          0,
        ),
      };
    },
  });
}
