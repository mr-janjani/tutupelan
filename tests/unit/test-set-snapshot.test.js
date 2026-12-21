import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { deleteDB } from 'idb';
import { createDatabaseService } from '../../src/database/DatabaseService.js';
import { createAttemptRepository } from '../../src/database/repositories/AttemptRepository.js';
import { createSnapshotRepository } from '../../src/database/repositories/SnapshotRepository.js';
import { createAudioService } from '../../src/services/AudioService.js';
import { createQuestionService } from '../../src/services/QuestionService.js';
import {
  createTestSetService,
  validateTestSetManifest,
} from '../../src/services/TestSetService.js';
import {
  createQuestionSnapshotService,
  QuestionSnapshotError,
} from '../../src/services/QuestionSnapshotService.js';
import { loadQuestionBank } from '../../scripts/validate-questions.js';

const fixtureRoot = resolve('tests/fixtures/question-validation');
let databaseCounter = 0;
const databaseNames = new Set();
const databaseServices = new Set();

function createManifest(testSets, schemaVersion = 1) {
  return { schemaVersion, testSets };
}

function createTestSet(testSetId, type, sections, overrides = {}) {
  return {
    testSetId,
    version: 1,
    name: `Synthetic ${type}`,
    description: 'Synthetic test manifest for unit tests.',
    type,
    sections,
    ...overrides,
  };
}

function createSyntheticQuestionService(counts) {
  const questions = [];
  const categories = [
    ['listening', 'LIS'],
    ['structure', 'STR'],
    ['written-expression', 'WE'],
    ['reading', 'REA'],
  ];

  for (const [category, prefix] of categories) {
    for (let index = 1; index <= counts[category]; index += 1) {
      const questionId = `${prefix}-SYN-${String(index).padStart(3, '0')}`;
      const question = {
        id: questionId,
        topic: 'synthetic-test',
        difficulty: 'beginner',
        question: `Synthetic ${category} question ${index}.`,
        options: {
          A: 'Synthetic option A.',
          B: 'Synthetic option B.',
          C: 'Synthetic option C.',
          D: 'Synthetic option D.',
        },
        correctAnswer: 'A',
        explanation: 'Synthetic explanation.',
        learningPoint: 'Synthetic learning point.',
        licensing: {
          license: 'CC-BY-4.0',
          creator: 'Project contributors',
          source: null,
          attributionText: 'Created by project contributors.',
          modifications: null,
        },
        tags: ['synthetic-test'],
        status: 'approved',
        version: 1,
        category,
        examSection:
          category === 'listening'
            ? 'listening-comprehension'
            : category === 'reading'
              ? 'reading-comprehension'
              : 'structure-written-expression',
        questionType:
          category === 'written-expression' ? 'error-identification' : 'sentence-completion',
      };
      if (category === 'listening') {
        question.audioGroupId = 'AUD-SYN-001';
      }
      if (category === 'reading') {
        question.passageId = 'PASS-SYN-001';
      }
      if (category === 'written-expression') {
        question.sentenceParts = [
          { id: 'A', text: 'Synthetic segment A' },
          { id: 'B', text: 'Synthetic segment B' },
          { id: 'C', text: 'Synthetic segment C' },
          { id: 'D', text: 'Synthetic segment D' },
        ];
        delete question.options;
      }
      questions.push(question);
    }
  }

  const questionsById = new Map(questions.map((question) => [question.id, question]));
  const listeningIds = questions
    .filter((question) => question.category === 'listening')
    .map((question) => question.id);
  const readingIds = questions
    .filter((question) => question.category === 'reading')
    .map((question) => question.id);
  const audioGroup = {
    audioGroupId: 'AUD-SYN-001',
    audioType: 'short-conversation',
    audioFile: 'assets/audio/synthetic.mp3',
    transcript: 'Synthetic transcript.',
    version: 1,
    questionIds: listeningIds,
    licensing: {
      license: 'CC-BY-4.0',
      creator: 'Project contributors',
      source: null,
      attributionText: 'Created by project contributors.',
      modifications: null,
    },
  };
  const passage = {
    passageId: 'PASS-SYN-001',
    content: 'Synthetic passage.',
    version: 1,
    questionIds: readingIds,
    licensing: {
      license: 'CC-BY-4.0',
      creator: 'Project contributors',
      source: null,
      attributionText: 'Created by project contributors.',
      modifications: null,
    },
  };

  return {
    questions,
    getQuestionById(questionId) {
      return questionsById.get(questionId) ?? null;
    },
    getAudioGroupForQuestion(questionId) {
      return questionsById.get(questionId)?.audioGroupId ? audioGroup : null;
    },
    getPassageForQuestion(questionId) {
      return questionsById.get(questionId)?.passageId ? passage : null;
    },
  };
}

function createFixtureQuestionService() {
  const bank = loadQuestionBank(fixtureRoot);
  const approvedQuestionFiles = Object.fromEntries(
    bank.questions.map(({ source, data }) => [source, data]),
  );
  const audioService = createAudioService(bank.audioGroups);
  return {
    bank,
    questionService: createQuestionService({
      approvedQuestionFiles,
      passages: bank.passages,
      audioService,
    }),
  };
}

function standardSections(questionService) {
  const idsByCategory = Object.fromEntries(
    ['listening', 'structure', 'written-expression', 'reading'].map((category) => [
      category,
      questionService.questions
        .filter((question) => question.category === category)
        .map((question) => question.id),
    ]),
  );
  return [
    {
      section: 'listening-comprehension',
      durationMinutes: 35,
      requiredQuestionCount: 50,
      questionIds: idsByCategory.listening,
    },
    {
      section: 'structure-written-expression',
      durationMinutes: 25,
      requiredQuestionCount: 40,
      questionIds: [...idsByCategory.structure, ...idsByCategory['written-expression']],
    },
    {
      section: 'reading-comprehension',
      durationMinutes: 55,
      requiredQuestionCount: 50,
      questionIds: idsByCategory.reading,
    },
  ];
}

function createDatabase() {
  const name = `test-set-snapshot-${Date.now()}-${databaseCounter++}`;
  const service = createDatabaseService({ name });
  databaseNames.add(name);
  databaseServices.add(service);
  return {
    service,
    attempts: createAttemptRepository(service),
    snapshots: createSnapshotRepository(service),
  };
}

function createAttempt(attemptId, questionIds, status = 'in-progress') {
  const timestamp = '2026-12-21T10:00:00.000Z';
  return {
    attemptId,
    mode: 'practice',
    section: null,
    testSetId: null,
    status,
    startedAt: timestamp,
    completedAt: status === 'completed' ? timestamp : null,
    durationSeconds: 0,
    questionIds,
    currentQuestionIndex: 0,
    currentSection: null,
    sections: [],
    configuration: {},
    createdAt: timestamp,
    updatedAt: timestamp,
    schemaVersion: 1,
  };
}

function createSnapshotService(
  questionService,
  attempts,
  snapshots,
  { idPrefix = 'SNP-TEST', createSnapshotId } = {},
) {
  let nextId = 1;
  return createQuestionSnapshotService({
    questionContentService: questionService,
    attempts,
    snapshots,
    now: () => '2026-12-21T10:01:00.000Z',
    createSnapshotId: createSnapshotId ?? (() => `${idPrefix}-${nextId++}`),
  });
}

afterEach(async () => {
  for (const service of databaseServices) {
    service.close();
  }
  for (const databaseName of databaseNames) {
    await deleteDB(databaseName);
  }
  databaseServices.clear();
  databaseNames.clear();
});

describe('test-set manifests', () => {
  it('marks a complete Full Test ready with standard sections, counts, durations, and category split', () => {
    const questionService = createSyntheticQuestionService({
      listening: 50,
      structure: 20,
      'written-expression': 20,
      reading: 50,
    });
    const testSet = createTestSet('FULL-SYN-001', 'full-test', standardSections(questionService));
    const service = createTestSetService({
      manifest: createManifest([testSet]),
      questionService,
    });

    expect(service.getReadiness(testSet.testSetId)).toMatchObject({
      status: 'ready',
      ready: true,
      requiredQuestionCount: 140,
      selectedQuestionCount: 140,
      availableQuestionCount: 140,
    });
    const prepared = service.prepareTestSet(testSet.testSetId);
    expect(prepared.isStandardExam).toBe(true);
    expect(prepared.totalDurationMinutes).toBe(115);
    expect(prepared.questionIds).toEqual(
      testSet.sections.flatMap(({ questionIds }) => questionIds),
    );
  });

  it('marks a complete Section Test ready and rejects nonstandard counts or durations', () => {
    const questionService = createSyntheticQuestionService({
      structure: 20,
      'written-expression': 20,
    });
    const section = {
      section: 'structure-written-expression',
      durationMinutes: 25,
      requiredQuestionCount: 40,
      questionIds: questionService.questions.map((question) => question.id),
    };
    const testSet = createTestSet('SECTION-SYN-001', 'section-test', [section]);
    const service = createTestSetService({
      manifest: createManifest([testSet]),
      questionService,
    });
    expect(service.getReadiness(testSet.testSetId).status).toBe('ready');

    section.durationMinutes = 30;
    expect(service.getReadiness(testSet.testSetId)).toMatchObject({
      status: 'invalid',
      ready: false,
    });
  });

  it('reports structurally valid but underfilled standard sets as incomplete and not ready', () => {
    const questionService = createSyntheticQuestionService({});
    const testSet = createTestSet('FULL-EMPTY-001', 'full-test', [
      {
        section: 'listening-comprehension',
        durationMinutes: 35,
        requiredQuestionCount: 50,
        questionIds: [],
      },
      {
        section: 'structure-written-expression',
        durationMinutes: 25,
        requiredQuestionCount: 40,
        questionIds: [],
      },
      {
        section: 'reading-comprehension',
        durationMinutes: 55,
        requiredQuestionCount: 50,
        questionIds: [],
      },
    ]);
    const validation = validateTestSetManifest(createManifest([testSet]), questionService);

    expect(validation.errors).toEqual([]);
    expect(validation.readiness[0]).toMatchObject({ status: 'incomplete', ready: false });
    expect(() =>
      createTestSetService({ manifest: createManifest([testSet]), questionService }).prepareTestSet(
        testSet.testSetId,
      ),
    ).toThrow(/incomplete and cannot be prepared/);
  });

  it('keeps the balanced 60-question prototype in practice mode rather than exam readiness', () => {
    const questionService = createSyntheticQuestionService({
      listening: 15,
      structure: 15,
      'written-expression': 15,
      reading: 15,
    });
    const idsByCategory = Object.fromEntries(
      ['listening', 'structure', 'written-expression', 'reading'].map((category) => [
        category,
        questionService.questions
          .filter((question) => question.category === category)
          .map((question) => question.id),
      ]),
    );
    const practice = createTestSet('PRACTICE-PROTOTYPE-001', 'practice', [
      {
        section: 'listening-comprehension',
        requiredQuestionCount: 15,
        questionIds: idsByCategory.listening,
      },
      {
        section: 'structure-written-expression',
        requiredQuestionCount: 30,
        questionIds: [...idsByCategory.structure, ...idsByCategory['written-expression']],
      },
      {
        section: 'reading-comprehension',
        requiredQuestionCount: 15,
        questionIds: idsByCategory.reading,
      },
    ]);
    const prepared = createTestSetService({
      manifest: createManifest([practice]),
      questionService,
    }).prepareTestSet(practice.testSetId);

    expect(prepared.totalQuestions).toBe(60);
    expect(prepared.type).toBe('practice');
    expect(prepared.isStandardExam).toBe(false);
  });

  it('does not let publication status mark an unavailable set ready', () => {
    const questionService = createSyntheticQuestionService({ reading: 1 });
    const practice = createTestSet(
      'PRACTICE-UNAVAILABLE-001',
      'practice',
      [
        {
          section: 'reading-comprehension',
          requiredQuestionCount: 1,
          questionIds: ['REA-SYN-001'],
        },
      ],
      { status: 'unavailable' },
    );
    const service = createTestSetService({
      manifest: createManifest([practice]),
      questionService,
    });

    expect(service.getReadiness(practice.testSetId)).toMatchObject({
      status: 'incomplete',
      ready: false,
    });
    expect(() => service.prepareTestSet(practice.testSetId)).toThrow(
      /incomplete and cannot be prepared/,
    );
  });

  it('detects duplicate IDs, invalid question mappings, unknown references, and manifest versions', () => {
    const questionService = createSyntheticQuestionService({ listening: 2 });
    const firstQuestion = questionService.questions[0];
    const testSet = createTestSet('PRACTICE-INVALID-001', 'practice', [
      {
        section: 'listening-comprehension',
        requiredQuestionCount: 2,
        questionIds: [firstQuestion.id, firstQuestion.id],
      },
    ]);
    const invalidMapping = {
      ...questionService,
      getQuestionById(questionId) {
        const question = questionService.getQuestionById(questionId);
        return question ? { ...question, examSection: 'reading-comprehension' } : null;
      },
    };
    const validation = validateTestSetManifest(createManifest([testSet], 2), invalidMapping);

    expect(validation.errors.some((error) => error.includes('schemaVersion must be 1'))).toBe(true);
    expect(validation.errors.some((error) => error.includes('duplicate question ID'))).toBe(true);
    expect(validation.errors.some((error) => error.includes('examSection must be'))).toBe(true);
    expect(validation.readiness[0].ready).toBe(false);

    const duplicateSet = { ...testSet };
    const duplicateValidation = validateTestSetManifest(
      createManifest([testSet, duplicateSet]),
      questionService,
    );
    expect(duplicateValidation.errors.some((error) => error.includes('Duplicate testSetId'))).toBe(
      true,
    );
    expect(duplicateValidation.readiness.map(({ status }) => status)).toEqual([
      'invalid',
      'invalid',
    ]);

    const invalidSetVersion = {
      ...testSet,
      version: 0,
      testSetId: 'PRACTICE-VERSION-INVALID',
    };
    expect(
      validateTestSetManifest(createManifest([invalidSetVersion]), questionService).errors.some(
        (error) => error.includes('version must be a positive integer'),
      ),
    ).toBe(true);
  });

  it('rejects unknown questions and missing passage or audio references', () => {
    const questionService = createSyntheticQuestionService({ reading: 1 });
    const testSet = createTestSet('PRACTICE-MISSING-001', 'practice', [
      {
        section: 'reading-comprehension',
        requiredQuestionCount: 2,
        questionIds: ['REA-SYN-001', 'REA-UNKNOWN'],
      },
    ]);
    const brokenService = {
      ...questionService,
      getPassageForQuestion() {
        return null;
      },
    };
    const readiness = validateTestSetManifest(createManifest([testSet]), brokenService)
      .readiness[0];

    expect(readiness.status).toBe('invalid');
    expect(
      readiness.errors.some((error) => error.includes('reading passage does not resolve')),
    ).toBe(true);
    expect(
      readiness.errors.some((error) => error.includes('not available in approved content')),
    ).toBe(true);

    const listeningService = createSyntheticQuestionService({ listening: 1 });
    const listeningSet = createTestSet('PRACTICE-AUDIO-MISSING', 'practice', [
      {
        section: 'listening-comprehension',
        requiredQuestionCount: 1,
        questionIds: ['LIS-SYN-001'],
      },
    ]);
    const missingAudio = {
      ...listeningService,
      getAudioGroupForQuestion() {
        return null;
      },
    };
    expect(
      validateTestSetManifest(
        createManifest([listeningSet]),
        missingAudio,
      ).readiness[0].errors.some((error) =>
        error.includes('listening audio group does not resolve'),
      ),
    ).toBe(true);
  });
});

describe('historical question snapshots', () => {
  it('snapshots question and shared content immutably and restores selected question order', async () => {
    const { bank, questionService } = createFixtureQuestionService();
    const { attempts, snapshots } = createDatabase();
    const questionIds = ['REA-TEST-002', 'LIS-TEST-002', 'WE-TEST-001'];
    await attempts.create(createAttempt('ATT-SNAPSHOT-001', questionIds));
    const service = createSnapshotService(questionService, attempts, snapshots);

    const saved = await service.createForAttempt('ATT-SNAPSHOT-001');
    expect(saved.map((snapshot) => snapshot.questionId)).toEqual(questionIds);
    expect(saved[0].questionContent.sharedContent.passage).toMatchObject({
      passageId: 'PASS-TEST-001',
      version: 1,
      content: 'A small synthetic garden stands beside the school.',
    });
    expect(saved[1].questionContent.sharedContent.audioGroup).toMatchObject({
      audioGroupId: 'AUD-TEST-001',
      audioFile: 'assets/audio/synthetic-fixture.mp3',
      version: 1,
      transcript: 'Synthetic validator fixture transcript.',
      licensing: {
        license: 'CC-BY-4.0',
        creator: 'Project contributors',
        attributionText: 'Created by project contributors.',
      },
    });

    const readingQuestion = bank.questions.find(({ data }) => data.id === 'REA-TEST-002').data;
    readingQuestion.question = 'Revised synthetic question text.';
    readingQuestion.version = 2;
    bank.passages[0].content = 'Revised synthetic passage.';
    bank.passages[0].version = 2;
    bank.audioGroups[0].audioFile = 'assets/audio/listening/revised-v2.mp3';
    bank.audioGroups[0].transcript = 'Revised synthetic transcript.';
    bank.audioGroups[0].version = 2;
    bank.audioGroups[0].licensing.creator = 'Revised synthetic creator';

    await expect(service.createForAttempt('ATT-SNAPSHOT-001')).rejects.toMatchObject({
      name: 'DatabaseError',
    });
    const historical = await service.getByAttemptId('ATT-SNAPSHOT-001');
    expect(historical.map((snapshot) => snapshot.questionId)).toEqual(questionIds);
    expect(historical[0].questionContent.sharedContent.passage.content).toBe(
      'A small synthetic garden stands beside the school.',
    );
    expect(historical[1].questionContent.sharedContent.audioGroup.transcript).toBe(
      'Synthetic validator fixture transcript.',
    );
    expect(historical[1].questionContent.sharedContent.audioGroup.audioFile).toBe(
      'assets/audio/synthetic-fixture.mp3',
    );
    expect(historical[1].questionContent.sharedContent.audioGroup.licensing.creator).toBe(
      'Project contributors',
    );
  });

  it('supports multiple attempts using the same source question', async () => {
    const { questionService } = createFixtureQuestionService();
    const { attempts, snapshots } = createDatabase();
    const service = createSnapshotService(questionService, attempts, snapshots);
    await attempts.create(createAttempt('ATT-SNAPSHOT-002', ['LIS-TEST-001']));
    await attempts.create(createAttempt('ATT-SNAPSHOT-003', ['LIS-TEST-001']));

    const first = await service.createForAttempt('ATT-SNAPSHOT-002');
    const second = await service.createForAttempt('ATT-SNAPSHOT-003');

    expect(first[0].questionId).toBe(second[0].questionId);
    expect(first[0].snapshotId).not.toBe(second[0].snapshotId);
  });

  it('rejects snapshot creation for completed attempts and missing shared content', async () => {
    const { questionService } = createFixtureQuestionService();
    const { service: database, attempts, snapshots } = createDatabase();
    const service = createSnapshotService(questionService, attempts, snapshots);
    await database.runTransaction(['attempts'], 'readwrite', (transaction) =>
      transaction
        .objectStore('attempts')
        .add(createAttempt('ATT-COMPLETED-001', ['LIS-TEST-001'], 'completed')),
    );
    await expect(service.createForAttempt('ATT-COMPLETED-001')).rejects.toMatchObject({
      code: 'immutable-attempt',
    });

    await attempts.create(createAttempt('ATT-BROKEN-001', ['REA-TEST-001']));
    const brokenQuestionService = {
      ...questionService,
      getPassageForQuestion() {
        return null;
      },
    };
    const brokenService = createSnapshotService(brokenQuestionService, attempts, snapshots, {
      idPrefix: 'SNP-BROKEN',
    });
    await expect(brokenService.createForAttempt('ATT-BROKEN-001')).rejects.toBeInstanceOf(
      QuestionSnapshotError,
    );
    expect(await snapshots.getByAttemptId('ATT-BROKEN-001')).toEqual([]);
  });

  it('rolls back the complete snapshot batch when a write fails', async () => {
    const { questionService } = createFixtureQuestionService();
    const { attempts, snapshots } = createDatabase();
    await attempts.create(createAttempt('ATT-ROLLBACK-001', ['LIS-TEST-001', 'WE-TEST-001']));
    const service = createSnapshotService(questionService, attempts, snapshots, {
      createSnapshotId: () => 'SNP-DUPLICATE-ID',
    });
    await expect(service.createForAttempt('ATT-ROLLBACK-001')).rejects.toMatchObject({
      name: 'DatabaseError',
    });
    expect(await snapshots.getByAttemptId('ATT-ROLLBACK-001')).toEqual([]);
  });
});
