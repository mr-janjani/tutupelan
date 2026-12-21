export const CATEGORIES = Object.freeze([
  'listening',
  'structure',
  'written-expression',
  'reading',
]);

export const EXAM_SECTIONS = Object.freeze([
  'listening-comprehension',
  'structure-written-expression',
  'reading-comprehension',
]);

export const CATEGORY_SECTIONS = Object.freeze({
  listening: 'listening-comprehension',
  structure: 'structure-written-expression',
  'written-expression': 'structure-written-expression',
  reading: 'reading-comprehension',
});

export const QUESTION_TYPES = Object.freeze({
  listening: 'sentence-completion',
  structure: 'sentence-completion',
  'written-expression': 'error-identification',
  reading: 'sentence-completion',
});

export const ANSWER_LETTERS = Object.freeze(['A', 'B', 'C', 'D']);

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isMeaningfulString(value) {
  return (
    isNonEmptyString(value) &&
    !['n/a', 'tbd', 'todo', 'unknown', 'placeholder'].includes(value.trim().toLowerCase())
  );
}

export function validateLicensing(licensing, location, errors) {
  if (!licensing || typeof licensing !== 'object' || Array.isArray(licensing)) {
    errors.push(`${location}.licensing: must be an object`);
    return;
  }

  for (const field of ['license', 'creator', 'attributionText']) {
    if (!isMeaningfulString(licensing[field])) {
      errors.push(`${location}.licensing.${field}: must contain meaningful, non-placeholder text`);
    }
  }

  if (licensing.source !== null && !isMeaningfulString(licensing.source)) {
    errors.push(`${location}.licensing.source: must be null or meaningful, non-placeholder text`);
  }

  if (licensing.modifications !== null && !isMeaningfulString(licensing.modifications)) {
    errors.push(
      `${location}.licensing.modifications: must be null or meaningful, non-placeholder text`,
    );
  }
}

export function validateQuestionContent(
  question,
  { categoryDirectory, location = 'approved question' } = {},
) {
  const errors = [];
  if (!question || typeof question !== 'object' || Array.isArray(question)) {
    errors.push(`${location}: question record must be an object`);
    return errors;
  }

  const questionId = isNonEmptyString(question.id) ? question.id : '(missing id)';
  const questionLocation = `Question ${questionId} (${location})`;
  const requiredStrings = [
    'id',
    'topic',
    'question',
    'correctAnswer',
    'explanation',
    'learningPoint',
  ];

  for (const field of requiredStrings) {
    if (!isNonEmptyString(question[field])) {
      errors.push(`${questionLocation}: ${field} must be a non-empty string`);
    }
  }

  if (!EXAM_SECTIONS.includes(question.examSection)) {
    errors.push(`${questionLocation}: examSection must be one of ${EXAM_SECTIONS.join(', ')}`);
  }

  if (!CATEGORIES.includes(question.category)) {
    errors.push(`${questionLocation}: category must be one of ${CATEGORIES.join(', ')}`);
  } else {
    if (question.examSection !== CATEGORY_SECTIONS[question.category]) {
      errors.push(
        `${questionLocation}: examSection must be ${CATEGORY_SECTIONS[question.category]} for category ${question.category}`,
      );
    }
    if (categoryDirectory && question.category !== categoryDirectory) {
      errors.push(
        `${questionLocation}: category must match its approved directory (${categoryDirectory})`,
      );
    }
    if (question.questionType !== QUESTION_TYPES[question.category]) {
      errors.push(
        `${questionLocation}: questionType must be ${QUESTION_TYPES[question.category]} for category ${question.category}`,
      );
    }
  }

  if (!['beginner', 'intermediate', 'advanced'].includes(question.difficulty)) {
    errors.push(`${questionLocation}: difficulty must be beginner, intermediate, or advanced`);
  }

  if (!['sentence-completion', 'error-identification'].includes(question.questionType)) {
    errors.push(
      `${questionLocation}: questionType must be sentence-completion or error-identification`,
    );
  }

  if (!Array.isArray(question.tags) || question.tags.some((tag) => !isNonEmptyString(tag))) {
    errors.push(`${questionLocation}: tags must be an array of non-empty strings`);
  }

  if (!Number.isInteger(question.version) || question.version < 1) {
    errors.push(`${questionLocation}: version must be a positive integer`);
  }

  if (question.status !== 'approved') {
    errors.push(`${questionLocation}: status must be approved in production`);
  }

  if (question.questionType === 'sentence-completion') {
    if (
      !question.options ||
      typeof question.options !== 'object' ||
      Array.isArray(question.options) ||
      Object.keys(question.options).length !== ANSWER_LETTERS.length ||
      ANSWER_LETTERS.some((letter) => !isNonEmptyString(question.options[letter]))
    ) {
      errors.push(
        `${questionLocation}: options must contain non-empty choices A, B, C, and D only`,
      );
    }
    if (!ANSWER_LETTERS.includes(question.correctAnswer)) {
      errors.push(`${questionLocation}: correctAnswer must reference option A, B, C, or D`);
    }
  }

  if (question.questionType === 'error-identification') {
    if (!Array.isArray(question.sentenceParts) || question.sentenceParts.length !== 4) {
      errors.push(`${questionLocation}: sentenceParts must contain exactly four entries`);
    } else {
      question.sentenceParts.forEach((part, index) => {
        if (!part || part.id !== ANSWER_LETTERS[index]) {
          errors.push(
            `${questionLocation}: sentenceParts[${index}].id must be ${ANSWER_LETTERS[index]}`,
          );
        }
        if (!isNonEmptyString(part?.text)) {
          errors.push(`${questionLocation}: sentenceParts[${index}].text must be non-empty`);
        }
      });
    }
    if (!ANSWER_LETTERS.includes(question.correctAnswer)) {
      errors.push(`${questionLocation}: correctAnswer must reference segment A, B, C, or D`);
    }
  }

  validateLicensing(question.licensing, questionLocation, errors);

  if (question.category === 'listening' && !isNonEmptyString(question.audioGroupId)) {
    errors.push(`${questionLocation}: audioGroupId is required for Listening questions`);
  }
  if (question.category === 'reading' && !isNonEmptyString(question.passageId)) {
    errors.push(`${questionLocation}: passageId is required for Reading questions`);
  }

  return errors;
}
