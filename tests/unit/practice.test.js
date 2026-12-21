import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { deleteDB } from 'idb';
import { createDatabaseService } from '../../src/database/DatabaseService.js';
import { createAttemptRepository } from '../../src/database/repositories/AttemptRepository.js';
import { createResponseRepository } from '../../src/database/repositories/ResponseRepository.js';
import { createResultsRepository } from '../../src/database/repositories/ResultsRepository.js';
import { createSnapshotRepository } from '../../src/database/repositories/SnapshotRepository.js';
import {
  getEligiblePracticeQuestions,
  findWeaknessTopics,
  PracticeSelectionError,
  selectPracticeQuestions,
} from '../../src/domain/PracticeEngine.js';
import { createAudioService } from '../../src/services/AudioService.js';
import { createQuestionService } from '../../src/services/QuestionService.js';
import { createPracticeSessionService } from '../../src/services/PracticeSessionService.js';

const LICENSING = {
  license: 'CC-BY-4.0',
  creator: 'Project contributors',
  source: null,
  attributionText: 'Created by project contributors.',
  modifications: null,
};

const questions = [
  createQuestion('STR-TEST-001', 'structure', 'subject-verb-agreement'),
  createQuestion('STR-TEST-002', 'structure', 'verb-tenses'),
  createQuestion('LIS-TEST-001', 'listening', 'main-idea'),
  createQuestion('REA-TEST-001', 'reading', 'main-idea'),
  createQuestion('WE-TEST-001', 'written-expression', 'subject-verb-agreement'),
];

const audioGroup = {
  audioGroupId: 'AUD-PRACTICE-001',
  audioType: 'short-conversation',
  audioFile: 'assets/audio/practice-fixture.mp3',
  transcript: 'Synthetic listening transcript.',
  version: 1,
  questionIds: ['LIS-TEST-001'],
  licensing: LICENSING,
};

const passage = {
  passageId: 'PASS-PRACTICE-001',
  content: 'Synthetic reading passage used only by tests.',
  version: 1,
  questionIds: ['REA-TEST-001'],
  licensing: LICENSING,
};

const questionContentService = createQuestionService({
  approvedQuestionFiles: Object.fromEntries(
    questions.map((question) => [
      `../data/questions/approved/${question.category}/${question.id}.json`,
      question,
    ]),
  ),
  passages: [passage],
  audioService: createAudioService([audioGroup], { baseUrl: '/tutupelan/' }),
});

let databaseCounter = 0;
const databaseNames = new Set();
const databaseServices = new Set();

function createQuestion(id, category, topic) {
  const isWrittenExpression = category === 'written-expression';
  return {
    id,
    examSection:
      category === 'listening'
        ? 'listening-comprehension'
        : category === 'reading'
          ? 'reading-comprehension'
          : 'structure-written-expression',
    category,
    topic,
    difficulty: id.endsWith('002') ? 'intermediate' : 'beginner',
    questionType: isWrittenExpression ? 'error-identification' : 'sentence-completion',
    question: `Synthetic prompt for ${id}.`,
    ...(isWrittenExpression
      ? {
          sentenceParts: [
            { id: 'A', text: 'Synthetic segment A' },
            { id: 'B', text: 'Synthetic segment B' },
            { id: 'C', text: 'Synthetic segment C' },
            { id: 'D', text: 'Synthetic segment D' },
          ],
        }
      : {
          options: {
            A: 'Synthetic answer A',
            B: 'Synthetic answer B',
            C: 'Synthetic answer C',
            D: 'Synthetic answer D',
          },
        }),
    ...(category === 'listening' ? { audioGroupId: 'AUD-PRACTICE-001' } : {}),
    ...(category === 'reading' ? { passageId: 'PASS-PRACTICE-001' } : {}),
    correctAnswer: 'A',
    explanation: 'Synthetic explanation.',
    learningPoint: 'Synthetic learning point.',
    tags: ['synthetic'],
    status: 'approved',
    version: 1,
    licensing: LICENSING,
  };
}

function createHarness({ abortCompletionAfterWrites = false } = {}) {
  const name = `practice-test-${Date.now()}-${databaseCounter++}`;
  databaseNames.add(name);
  const database = createDatabaseService({ name });
  databaseServices.add(database);
  const attempts = createAttemptRepository(database);
  const responses = createResponseRepository(database);
  const resultsDatabase = abortCompletionAfterWrites
    ? {
        runTransaction(storeNames, mode, action, operation) {
          return database.runTransaction(
            storeNames,
            mode,
            async (transaction) => {
              const value = await action(transaction);
              if (operation.startsWith('complete practice attempt ')) {
                transaction.abort();
              }
              return value;
            },
            operation,
          );
        },
      }
    : database;
  const results = createResultsRepository(resultsDatabase, {
    now: () => '2026-12-21T10:15:00.000Z',
  });
  const snapshots = createSnapshotRepository(database);
  let attemptNumber = 0;
  let responseNumber = 0;
  let snapshotNumber = 0;
  const service = createPracticeSessionService({
    questionContentService,
    attempts,
    responses,
    results,
    snapshots,
    now: () => '2026-12-21T10:00:00.000Z',
    createAttemptId: () => `ATT-PRACTICE-${++attemptNumber}`,
    createResponseId: () => `RES-PRACTICE-${++responseNumber}`,
    createSnapshotId: () => `SNP-PRACTICE-${++snapshotNumber}`,
  });
  return { database, attempts, responses, results, snapshots, service };
}

afterEach(async () => {
  for (const database of databaseServices) {
    database.close();
  }
  for (const name of databaseNames) {
    await deleteDB(name);
  }
  databaseServices.clear();
  databaseNames.clear();
});

describe('practice question selection', () => {
  it('filters approved questions by category, topic, difficulty, and custom categories', () => {
    const topicQuestions = getEligiblePracticeQuestions(questionContentService.getAllQuestions(), {
      mode: 'topic-based',
      category: 'structure',
      topic: 'subject-verb-agreement',
      difficulty: 'beginner',
      questionCount: 1,
    });
    expect(topicQuestions.map((question) => question.id)).toEqual(['STR-TEST-001']);

    const customQuestions = getEligiblePracticeQuestions(questionContentService.getAllQuestions(), {
      mode: 'custom',
      categories: ['structure', 'written-expression'],
      topics: ['subject-verb-agreement'],
      questionCount: 2,
    });
    expect(customQuestions.map((question) => question.id)).toEqual(['STR-TEST-001', 'WE-TEST-001']);

    expect(
      getEligiblePracticeQuestions(questionContentService.getAllQuestions(), {
        mode: 'weakness-based',
        category: 'structure',
        topic: 'subject-verb-agreement',
        questionCount: 1,
      }).map((question) => question.id),
    ).toEqual(['STR-TEST-001']);
    expect(
      getEligiblePracticeQuestions(
        [
          ...questionContentService.getAllQuestions(),
          { ...questions[0], id: 'DRAFT-001', status: 'draft' },
        ],
        { mode: 'random', category: 'structure', questionCount: 2 },
      ),
    ).toHaveLength(2);
  });

  it('randomly selects a unique question subset and rejects counts beyond the eligible pool', () => {
    const selected = selectPracticeQuestions(
      questionContentService.getAllQuestions(),
      { mode: 'random', category: 'all', questionCount: 4 },
      () => 0.5,
    );
    expect(selected).toHaveLength(4);
    expect(new Set(selected.map((question) => question.id)).size).toBe(4);
    expect(() =>
      selectPracticeQuestions(questionContentService.getAllQuestions(), {
        mode: 'random',
        category: 'structure',
        questionCount: 3,
      }),
    ).toThrow(PracticeSelectionError);
  });

  it('requires sufficient scored evidence and prioritizes repeated weakness topics', () => {
    const attempts = [
      { attemptId: 'ATT-A', mode: 'practice', status: 'completed' },
      { attemptId: 'ATT-B', mode: 'practice', status: 'completed' },
    ];
    const responses = Array.from({ length: 5 }, (_, index) => ({
      attemptId: index < 3 ? 'ATT-A' : 'ATT-B',
      questionId: `Q-${index}`,
      selectedAnswer: 'A',
      isCorrect: index === 4,
    }));
    const snapshots = responses.map((response) => ({
      attemptId: response.attemptId,
      questionId: response.questionId,
      questionContent: { category: 'structure', topic: 'subject-verb-agreement' },
    }));
    expect(findWeaknessTopics({ attempts, responses: responses.slice(0, 4), snapshots })).toEqual(
      [],
    );
    expect(findWeaknessTopics({ attempts, responses, snapshots })).toMatchObject([
      {
        topic: 'subject-verb-agreement',
        answeredCount: 5,
        correctCount: 1,
        sessionCount: 2,
      },
    ]);
  });
});

describe('practice sessions and IndexedDB persistence', () => {
  it('returns no weakness topics when there is no scored practice history', async () => {
    const { service } = createHarness();
    expect(await service.getWeaknessTopics()).toEqual([]);
    await expect(
      service.startSession({
        mode: 'weakness-based',
        category: 'structure',
        topic: 'subject-verb-agreement',
        questionCount: 1,
      }),
    ).rejects.toMatchObject({ code: 'no-weakness-evidence' });
  });

  it('creates ordered snapshots and restores answers, flags, and navigation', async () => {
    const { service, attempts, responses, results, snapshots } = createHarness();
    const attempt = await service.startSession({
      mode: 'random',
      category: 'structure',
      questionCount: 2,
    });
    const storedSnapshots = await snapshots.getByAttemptId(attempt.attemptId);
    expect(storedSnapshots.map((snapshot) => snapshot.questionId)).toEqual(attempt.questionIds);

    const firstQuestionId = attempt.questionIds[0];
    await service.setAnswer(attempt.attemptId, firstQuestionId, 'A');
    await service.setAnswer(attempt.attemptId, firstQuestionId, 'B');
    await service.toggleFlag(attempt.attemptId, firstQuestionId);
    await service.goToQuestion(attempt.attemptId, 1);

    const resumedService = createPracticeSessionService({
      questionContentService,
      attempts,
      responses,
      snapshots,
      results,
      now: () => '2026-12-21T10:01:00.000Z',
      createAttemptId: () => 'ATT-UNUSED',
      createResponseId: () => 'RES-UNUSED',
      createSnapshotId: () => 'SNP-UNUSED',
    });
    const restored = await resumedService.getSession(attempt.attemptId);
    expect(restored.attempt.currentQuestionIndex).toBe(1);
    expect(restored.questions[0].response).toMatchObject({
      selectedAnswer: 'B',
      isFlagged: true,
      isCorrect: null,
    });
    expect(restored.questions[1].response).toBeNull();
    expect(await resumedService.getResumableAttempts()).toHaveLength(1);
  });

  it('preserves reading passages and original listening asset metadata in snapshots', async () => {
    const { service } = createHarness();
    const audioAttempt = await service.startSession({
      mode: 'random',
      category: 'listening',
      questionCount: 1,
    });
    const audioSession = await service.getSession(audioAttempt.attemptId);
    expect(
      audioSession.questions[0].snapshot.questionContent.sharedContent.audioGroup,
    ).toMatchObject({
      audioFile: 'assets/audio/practice-fixture.mp3',
      licensing: LICENSING,
    });
    expect(
      createAudioService([audioGroup], { baseUrl: '/tutupelan/' }).getAudioAssetUrlForFile(
        audioGroup.audioFile,
      ),
    ).toBe('/tutupelan/assets/audio/practice-fixture.mp3');

    const readingAttempt = await service.startSession({
      mode: 'random',
      category: 'reading',
      questionCount: 1,
    });
    const readingSession = await service.getSession(readingAttempt.attemptId);
    expect(
      readingSession.questions[0].snapshot.questionContent.sharedContent.passage,
    ).toMatchObject({ passageId: passage.passageId, content: passage.content });
  });

  it('completes with accurate answered and unanswered counts and no invented score', async () => {
    const { service, attempts, responses, results } = createHarness();
    const attempt = await service.startSession({
      mode: 'random',
      category: 'structure',
      questionCount: 2,
    });
    await service.setAnswer(attempt.attemptId, attempt.questionIds[0], 'A');
    const result = await service.completeAttempt(attempt.attemptId);

    expect(result).toMatchObject({
      attemptId: attempt.attemptId,
      scoringStatus: 'pending',
      answeredCount: 1,
      unansweredCount: 1,
      totalQuestions: 2,
      correctCount: null,
      incorrectCount: null,
      rawScore: null,
      accuracy: null,
      attemptedAccuracy: null,
    });
    expect(await attempts.getById(attempt.attemptId)).toMatchObject({ status: 'completed' });
    expect(await responses.getByAttemptId(attempt.attemptId)).toHaveLength(1);
    expect(await results.getByAttemptId(attempt.attemptId)).toEqual(result);
  });

  it('allows a session to finish unanswered without interpreting null scores as zero', async () => {
    const { service } = createHarness();
    const attempt = await service.startSession({
      mode: 'random',
      category: 'structure',
      questionCount: 2,
    });
    const result = await service.completeAttempt(attempt.attemptId);
    expect(result).toMatchObject({
      answeredCount: 0,
      unansweredCount: 2,
      correctCount: null,
      incorrectCount: null,
      rawScore: null,
      accuracy: null,
      attemptedAccuracy: null,
    });
  });

  it('makes finishing idempotent and prevents completed sessions from resuming or changing', async () => {
    const { service, attempts, responses, results } = createHarness();
    const attempt = await service.startSession({
      mode: 'random',
      category: 'structure',
      questionCount: 1,
    });
    await service.setAnswer(attempt.attemptId, attempt.questionIds[0], 'A');
    const firstResult = await service.completeAttempt(attempt.attemptId);
    const repeatedResult = await service.completeAttempt(attempt.attemptId);
    expect(repeatedResult.resultId).toBe(firstResult.resultId);
    expect(await results.getByAttemptId(attempt.attemptId)).toEqual(firstResult);
    await expect(service.getSession(attempt.attemptId)).rejects.toMatchObject({
      code: 'immutable-attempt',
    });
    await expect(
      attempts.update(attempt.attemptId, { currentQuestionIndex: 0 }),
    ).rejects.toMatchObject({ code: 'immutable-attempt' });
    await expect(
      responses.saveForAttempt({
        responseId: 'RES-TOO-LATE',
        attemptId: attempt.attemptId,
        questionId: attempt.questionIds[0],
        questionVersion: 1,
        updatedAt: '2026-12-21T10:01:00.000Z',
        updates: { selectedAnswer: 'A' },
      }),
    ).rejects.toMatchObject({ code: 'immutable-attempt' });
    const savedResponse = await responses.getByAttemptAndQuestion(
      attempt.attemptId,
      attempt.questionIds[0],
    );
    await expect(
      responses.update(savedResponse.responseId, { selectedAnswer: 'B' }),
    ).rejects.toMatchObject({ code: 'immutable-attempt' });
  });

  it('rolls back result creation and attempt completion when the transaction fails', async () => {
    const { database, attempts, results, service } = createHarness({
      abortCompletionAfterWrites: true,
    });
    const attempt = await service.startSession({
      mode: 'random',
      category: 'structure',
      questionCount: 1,
    });

    await expect(service.completeAttempt(attempt.attemptId)).rejects.toMatchObject({
      name: 'DatabaseError',
    });
    expect(await attempts.getById(attempt.attemptId)).toMatchObject({ status: 'in-progress' });
    expect(await results.getByAttemptId(attempt.attemptId)).toBeNull();
    expect(await database.initialize()).toBeTruthy();
  });

  it('supports updating a pending result in place when scoring becomes available', async () => {
    const { service, results } = createHarness();
    const attempt = await service.startSession({
      mode: 'random',
      category: 'structure',
      questionCount: 1,
    });
    await service.setAnswer(attempt.attemptId, attempt.questionIds[0], 'A');
    const pending = await service.completeAttempt(attempt.attemptId);
    const scored = await results.updateScoring(attempt.attemptId, {
      correctCount: 1,
      incorrectCount: 0,
      rawScore: 1,
      accuracy: 100,
      attemptedAccuracy: 100,
      sectionResults: [],
      topicResults: [],
    });
    expect(scored).toMatchObject({
      resultId: pending.resultId,
      scoringStatus: 'scored',
      rawScore: 1,
    });
    await expect(
      results.updateScoring(attempt.attemptId, {
        correctCount: 1,
        incorrectCount: 0,
        rawScore: 1,
        accuracy: 100,
        attemptedAccuracy: 100,
        sectionResults: [],
        topicResults: [],
      }),
    ).rejects.toMatchObject({ code: 'result-already-scored' });
  });
});
