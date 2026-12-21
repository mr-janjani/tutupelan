import { Console } from 'node:console';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  isNonEmptyString,
  validateLicensing,
  validateQuestionContent,
} from '../src/services/QuestionValidationService.js';
import { validateTestSetManifest } from '../src/services/TestSetService.js';

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = resolve(SCRIPT_DIRECTORY, '..');
const logger = new Console({ stdout: process.stdout, stderr: process.stderr });

function readJsonFile(filePath, errors) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error) {
    errors.push(`${filePath}: invalid JSON (${error.message})`);
    return undefined;
  }
}

function listJsonFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      return listJsonFiles(entryPath);
    }

    return entry.isFile() && entry.name.endsWith('.json') ? [entryPath] : [];
  });
}

export function loadQuestionBank(rootDirectory = REPOSITORY_ROOT) {
  const errors = [];
  const questions = [];

  for (const category of CATEGORIES) {
    const categoryDirectory = join(rootDirectory, 'src', 'data', 'questions', 'approved', category);

    try {
      for (const filePath of listJsonFiles(categoryDirectory)) {
        const data = readJsonFile(filePath, errors);
        if (data !== undefined) {
          questions.push({
            data,
            categoryDirectory: category,
            source: relative(rootDirectory, filePath),
          });
        }
      }
    } catch (error) {
      errors.push(
        `${categoryDirectory}: unable to read approved question directory (${error.message})`,
      );
    }
  }

  const audioGroups = readJsonFile(
    join(rootDirectory, 'src', 'data', 'audio', 'listening-audio.json'),
    errors,
  );
  const passages = readJsonFile(
    join(rootDirectory, 'src', 'data', 'passages', 'reading-passages.json'),
    errors,
  );
  const testSetManifest = readJsonFile(
    join(rootDirectory, 'src', 'data', 'test-sets', 'test-sets.json'),
    errors,
  );

  return {
    questions,
    audioGroups,
    passages,
    testSetSchemaVersion: testSetManifest?.schemaVersion,
    testSets: Array.isArray(testSetManifest?.testSets) ? testSetManifest.testSets : [],
    assetRoot: join(rootDirectory, 'public'),
    errors,
  };
}

function validateResources(resources, idField, resourceName, errors) {
  if (!Array.isArray(resources)) {
    errors.push(`${resourceName}: expected a JSON array`);
    return new Map();
  }

  const resourcesById = new Map();
  for (const resource of resources) {
    const id = resource?.[idField];
    if (!isNonEmptyString(id)) {
      errors.push(`${resourceName}: ${idField} must be a non-empty string`);
      continue;
    }
    if (resourcesById.has(id)) {
      errors.push(`${resourceName}: duplicate ${idField} ${id}`);
    } else {
      resourcesById.set(id, resource);
    }
  }

  return resourcesById;
}

function validateAudioGroups(audioGroups, questionsById, assetRoot, errors) {
  const audioById = validateResources(audioGroups, 'audioGroupId', 'Audio groups', errors);

  for (const [id, audio] of audioById) {
    const location = `Audio group ${id}`;
    if (!['short-conversation', 'long-conversation', 'talk'].includes(audio.audioType)) {
      errors.push(`${location}: audioType is invalid`);
    }
    if (!isNonEmptyString(audio.audioFile)) {
      errors.push(`${location}: audioFile must be a non-empty relative path`);
    } else {
      const assetPath = resolve(assetRoot, audio.audioFile);
      const assetRelativePath = relative(assetRoot, assetPath);
      if (
        isAbsolute(audio.audioFile) ||
        assetRelativePath === '..' ||
        assetRelativePath.startsWith(`..${sep}`) ||
        !statSyncSafeFile(assetPath)
      ) {
        errors.push(`${location}: audioFile must resolve to an existing file under public/`);
      }
    }
    if (!isNonEmptyString(audio.transcript)) {
      errors.push(`${location}: transcript must be a non-empty string`);
    }
    if (!Array.isArray(audio.questionIds)) {
      errors.push(`${location}: questionIds must be an array`);
    } else {
      validateResourceQuestionIds(audio, location, questionsById, 'audioGroupId', errors);
    }
    if (!Number.isInteger(audio.version) || audio.version < 1) {
      errors.push(`${location}: version must be a positive integer`);
    }
    validateLicensing(audio.licensing, location, errors);
  }

  return audioById;
}

function statSyncSafeFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function validateResourceQuestionIds(resource, location, questionsById, referenceField, errors) {
  const seenIds = new Set();
  for (const questionId of resource.questionIds) {
    if (!isNonEmptyString(questionId)) {
      errors.push(`${location}: questionIds must contain non-empty IDs`);
      continue;
    }
    if (seenIds.has(questionId)) {
      errors.push(`${location}: duplicate question ID ${questionId}`);
    }
    seenIds.add(questionId);

    const question = questionsById.get(questionId);
    if (!question) {
      errors.push(`${location}: questionIds references unknown question ${questionId}`);
    } else if (
      referenceField === 'audioGroupId' &&
      (question.category !== 'listening' || question.audioGroupId !== resource.audioGroupId)
    ) {
      errors.push(`${location}: question ${questionId} does not reference this audio group`);
    } else if (
      referenceField === 'passageId' &&
      (question.category !== 'reading' || question.passageId !== resource.passageId)
    ) {
      errors.push(`${location}: question ${questionId} does not reference this passage`);
    }
  }
}

function validatePassages(passages, questionsById, errors) {
  const passagesById = validateResources(passages, 'passageId', 'Passages', errors);

  for (const [id, passage] of passagesById) {
    const location = `Passage ${id}`;
    if (!isNonEmptyString(passage.content)) {
      errors.push(`${location}: content must be a non-empty string`);
    }
    if (!Array.isArray(passage.questionIds)) {
      errors.push(`${location}: questionIds must be an array`);
    } else {
      validateResourceQuestionIds(passage, location, questionsById, 'passageId', errors);
    }
    if (!Number.isInteger(passage.version) || passage.version < 1) {
      errors.push(`${location}: version must be a positive integer`);
    }
    validateLicensing(passage.licensing, location, errors);
  }

  return passagesById;
}

function validateQuestionReferences(questions, audioById, passagesById, errors) {
  for (const question of questions) {
    if (question.category === 'listening') {
      const audio = audioById.get(question.audioGroupId);
      if (!audio) {
        errors.push(
          `Question ${question.id}: audioGroupId references unknown audio group ${question.audioGroupId}`,
        );
      } else if (Array.isArray(audio.questionIds) && !audio.questionIds.includes(question.id)) {
        errors.push(
          `Question ${question.id}: audio group ${question.audioGroupId} does not list this question`,
        );
      }
    }
    if (question.category === 'reading') {
      const passage = passagesById.get(question.passageId);
      if (!passage) {
        errors.push(
          `Question ${question.id}: passageId references unknown passage ${question.passageId}`,
        );
      } else if (Array.isArray(passage.questionIds) && !passage.questionIds.includes(question.id)) {
        errors.push(
          `Question ${question.id}: passage ${question.passageId} does not list this question`,
        );
      }
    }
  }
}

export function analyzeQuestionBank(questionBank) {
  const errors = [...(questionBank.errors || [])];
  const questionRecords = Array.isArray(questionBank.questions) ? questionBank.questions : [];
  const questions = [];
  const questionsById = new Map();
  const invalidQuestionIds = new Set();

  for (const record of questionRecords) {
    const question = record?.data ?? record;
    const location = record?.source || 'approved question';
    const questionErrors = validateQuestionContent(question, {
      categoryDirectory: record?.categoryDirectory,
      location,
    });
    errors.push(...questionErrors);
    if (question && typeof question === 'object' && !Array.isArray(question)) {
      questions.push(question);
      if (isNonEmptyString(question.id)) {
        if (questionErrors.length > 0) {
          invalidQuestionIds.add(question.id);
        }
        if (questionsById.has(question.id)) {
          errors.push(`Question ${question.id}: duplicate question ID`);
          invalidQuestionIds.add(question.id);
        } else {
          questionsById.set(question.id, question);
        }
      }
    }
  }

  if (questions.length === 60) {
    for (const category of CATEGORIES) {
      const count = questions.filter((question) => question.category === category).length;
      if (count !== 15) {
        errors.push(`60-question prototype: expected 15 ${category} questions, got ${count}`);
      }
    }
  }

  const assetRoot = questionBank.assetRoot || join(REPOSITORY_ROOT, 'public');
  const audioById = validateAudioGroups(questionBank.audioGroups, questionsById, assetRoot, errors);
  const passagesById = validatePassages(questionBank.passages, questionsById, errors);
  validateQuestionReferences(questions, audioById, passagesById, errors);
  const testSetValidation = validateTestSetManifest(
    {
      schemaVersion: questionBank.testSetSchemaVersion,
      testSets: questionBank.testSets,
    },
    {
      getQuestionById(questionId) {
        return invalidQuestionIds.has(questionId) ? null : (questionsById.get(questionId) ?? null);
      },
      getAudioGroupForQuestion(questionId) {
        if (invalidQuestionIds.has(questionId)) {
          return null;
        }
        const question = questionsById.get(questionId);
        return question ? (audioById.get(question.audioGroupId) ?? null) : null;
      },
      getPassageForQuestion(questionId) {
        if (invalidQuestionIds.has(questionId)) {
          return null;
        }
        const question = questionsById.get(questionId);
        return question ? (passagesById.get(question.passageId) ?? null) : null;
      },
    },
  );
  errors.push(...testSetValidation.errors);

  return { errors, testSetReadiness: testSetValidation.readiness };
}

export function validateQuestionBank(questionBank) {
  return analyzeQuestionBank(questionBank).errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const questionBank = loadQuestionBank();
  const { errors, testSetReadiness } = analyzeQuestionBank(questionBank);

  for (const testSet of testSetReadiness) {
    if (testSet.status === 'incomplete') {
      logger.warn(
        `Test set ${testSet.testSetId} is incomplete and not ready: ${testSet.incompleteReasons.join('; ')}`,
      );
    }
  }

  if (errors.length > 0) {
    logger.error(`Question bank validation failed with ${errors.length} error(s):`);
    for (const error of errors) {
      logger.error(`- ${error}`);
    }
    process.exitCode = 1;
  } else if (questionBank.questions.length === 0) {
    logger.log('Question bank structure is valid. No approved questions are present yet.');
  } else {
    logger.log(
      `Question bank validation passed: ${questionBank.questions.length} approved question(s), ${questionBank.audioGroups.length} audio group(s), ${questionBank.passages.length} passage(s), and ${questionBank.testSets.length} test set(s).`,
    );
  }
}
