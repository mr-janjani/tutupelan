import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { deleteDB, openDB } from 'idb';
import { DatabaseError } from '../../src/database/DatabaseError.js';
import { createDatabaseService } from '../../src/database/DatabaseService.js';
import {
  DATABASE_MIGRATIONS,
  DATABASE_NAME,
  DATABASE_VERSION,
} from '../../src/database/database-schema.js';
import { createAttemptRepository } from '../../src/database/repositories/AttemptRepository.js';
import { createResponseRepository } from '../../src/database/repositories/ResponseRepository.js';
import { createResultsRepository } from '../../src/database/repositories/ResultsRepository.js';
import { createSnapshotRepository } from '../../src/database/repositories/SnapshotRepository.js';
import { createSettingsRepository } from '../../src/database/repositories/SettingsRepository.js';

let testDatabaseCounter = 0;
const databaseNames = new Set();
const databaseServices = new Set();

function createTestDatabase(options = {}) {
  const name = options.name ?? `toefl-test-${Date.now()}-${testDatabaseCounter++}`;
  databaseNames.add(name);
  const service = createDatabaseService({ ...options, name });
  databaseServices.add(service);
  return { name, service };
}

function createAttempt(attemptId = 'ATT-TEST-001', overrides = {}) {
  const timestamp = '2026-12-21T10:00:00.000Z';
  return {
    attemptId,
    mode: 'practice',
    section: 'structure-written-expression',
    testSetId: null,
    status: 'in-progress',
    startedAt: timestamp,
    completedAt: null,
    durationSeconds: 0,
    questionIds: ['STR-TEST-001'],
    currentQuestionIndex: 0,
    currentSection: null,
    sections: [],
    configuration: { practiceMode: 'topic-based' },
    createdAt: timestamp,
    updatedAt: timestamp,
    schemaVersion: 1,
    ...overrides,
  };
}

function createResponse(responseId = 'RES-TEST-001', overrides = {}) {
  const timestamp = '2026-12-21T10:01:00.000Z';
  return {
    responseId,
    attemptId: 'ATT-TEST-001',
    questionId: 'STR-TEST-001',
    questionVersion: 1,
    selectedAnswer: 'B',
    isCorrect: null,
    isFlagged: false,
    answeredAt: timestamp,
    updatedAt: timestamp,
    schemaVersion: 1,
    ...overrides,
  };
}

function createResult(resultId = 'RES-TEST-001', overrides = {}) {
  return {
    resultId,
    attemptId: 'ATT-TEST-001',
    mode: 'practice',
    section: 'structure-written-expression',
    completedAt: '2026-12-21T10:05:00.000Z',
    durationSeconds: 300,
    answeredCount: 1,
    scoringStatus: 'scored',
    correctCount: 1,
    incorrectCount: 0,
    unansweredCount: 0,
    totalQuestions: 1,
    rawScore: 1,
    accuracy: 100,
    attemptedAccuracy: 100,
    sectionResults: [],
    topicResults: [],
    scoreType: 'raw',
    schemaVersion: 2,
    ...overrides,
  };
}

function createSnapshot(snapshotId = 'SNP-TEST-001', overrides = {}) {
  return {
    snapshotId,
    attemptId: 'ATT-TEST-001',
    questionId: 'STR-TEST-001',
    questionVersion: 1,
    examSection: 'structure-written-expression',
    category: 'structure',
    questionType: 'sentence-completion',
    questionContent: { question: 'Synthetic test content.' },
    capturedAt: '2026-12-21T10:00:00.000Z',
    schemaVersion: 1,
    ...overrides,
  };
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

describe('IndexedDB database service', () => {
  it('creates all documented object stores and indexes at the initial version', async () => {
    const { service } = createTestDatabase();
    const database = await service.initialize();

    expect(DATABASE_NAME).toBe('toefl-itp-simulation');
    expect(DATABASE_VERSION).toBe(1);
    expect(Array.from(database.objectStoreNames)).toEqual([
      'attempts',
      'questionSnapshots',
      'responses',
      'results',
      'settings',
    ]);

    const transaction = database.transaction(
      ['attempts', 'responses', 'results', 'questionSnapshots', 'settings'],
      'readonly',
    );
    const attempts = transaction.objectStore('attempts');
    expect(attempts.keyPath).toBe('attemptId');
    expect(Array.from(attempts.indexNames)).toEqual([
      'mode',
      'startedAt',
      'status',
      'status_startedAt',
    ]);
    expect(attempts.index('status_startedAt').keyPath).toEqual(['status', 'startedAt']);

    const responses = transaction.objectStore('responses');
    expect(responses.index('attemptId_questionId').unique).toBe(true);
    expect(responses.index('attemptId_questionId').keyPath).toEqual(['attemptId', 'questionId']);

    const results = transaction.objectStore('results');
    expect(results.index('attemptId').unique).toBe(true);
    expect(results.index('mode_completedAt').keyPath).toEqual(['mode', 'completedAt']);

    const snapshots = transaction.objectStore('questionSnapshots');
    expect(snapshots.index('attemptId_questionId').unique).toBe(true);

    const settings = transaction.objectStore('settings');
    expect(settings.keyPath).toBe('key');
    expect(settings.indexNames.length).toBe(0);
    await transaction.done;
  });

  it('creates, retrieves, updates, filters, and reopens attempts without data loss', async () => {
    const { name, service } = createTestDatabase();
    const attempts = createAttemptRepository(service);
    const attempt = createAttempt();

    await attempts.create(attempt);
    expect(() =>
      attempts.create({ ...attempt, attemptId: 'ATT-COMPLETED', status: 'completed' }),
    ).toThrow('New attempts must begin in progress.');
    expect(await attempts.getById(attempt.attemptId)).toEqual(attempt);
    expect(await attempts.getByMode('practice')).toEqual([attempt]);
    expect(await attempts.getByStatus('in-progress')).toEqual([attempt]);
    expect(await attempts.getByModeAndStatus('practice', 'in-progress')).toEqual([attempt]);
    expect(await attempts.getRecent({ status: 'in-progress' })).toEqual([attempt]);
    expect(await attempts.getById('missing-attempt')).toBeNull();

    await attempts.update(attempt.attemptId, { currentQuestionIndex: 0 });
    await expect(attempts.update(attempt.attemptId, { status: 'completed' })).rejects.toMatchObject(
      { code: 'completion-requires-result' },
    );
    await expect(attempts.update('missing-attempt', { status: 'completed' })).rejects.toMatchObject(
      {
        code: 'record-not-found',
      },
    );

    service.close();
    const reopenedService = createDatabaseService({ name });
    databaseServices.add(reopenedService);
    expect(await createAttemptRepository(reopenedService).getById(attempt.attemptId)).toEqual({
      ...attempt,
      currentQuestionIndex: 0,
    });
  });

  it('creates and updates responses and enforces one response per attempt and question', async () => {
    const { service } = createTestDatabase();
    const attempts = createAttemptRepository(service);
    const responses = createResponseRepository(service);
    await attempts.create(createAttempt());

    const response = createResponse();
    await responses.create(response);
    expect(await responses.getById(response.responseId)).toEqual(response);
    expect(await responses.getByAttemptId(response.attemptId)).toEqual([response]);
    expect(await responses.getByQuestionId(response.questionId)).toEqual([response]);
    expect(
      await responses.getByAttemptAndQuestion(response.attemptId, response.questionId),
    ).toEqual(response);

    await responses.update(response.responseId, { isFlagged: true });
    expect(await responses.getFlaggedByAttemptId(response.attemptId)).toMatchObject([
      { responseId: response.responseId, isFlagged: true },
    ]);
    await expect(responses.create(createResponse('RES-TEST-002'))).rejects.toBeInstanceOf(
      DatabaseError,
    );
    await expect(
      responses.create(createResponse('RES-TEST-003', { attemptId: 'MISSING' })),
    ).rejects.toMatchObject({ code: 'record-not-found' });
  });

  it('creates immutable results and snapshots and cascades permitted attempt deletion transactionally', async () => {
    const { service } = createTestDatabase();
    const attempts = createAttemptRepository(service);
    const responses = createResponseRepository(service);
    const results = createResultsRepository(service);
    const snapshots = createSnapshotRepository(service);
    await attempts.create(createAttempt());

    const response = createResponse();
    const snapshot = createSnapshot();
    await responses.create(response);
    await snapshots.create(snapshot);

    await service.runTransaction(['attempts'], 'readwrite', async (transaction) => {
      const attempt = await transaction.objectStore('attempts').get('ATT-TEST-001');
      await transaction.objectStore('attempts').put({
        ...attempt,
        status: 'completed',
        completedAt: '2026-12-21T10:05:00.000Z',
      });
    });
    const result = createResult();
    await results.create(result);
    expect(await results.getByAttemptId(result.attemptId)).toEqual(result);
    expect(
      await results.getByModeAndDateRange(
        'practice',
        '2026-12-21T00:00:00.000Z',
        '2026-12-22T00:00:00.000Z',
      ),
    ).toEqual([result]);
    expect(await snapshots.getByAttemptId(snapshot.attemptId)).toEqual([snapshot]);
    expect(
      await snapshots.getByAttemptAndQuestion(snapshot.attemptId, snapshot.questionId),
    ).toEqual(snapshot);
    await expect(results.create(createResult('RES-TEST-002'))).rejects.toBeInstanceOf(
      DatabaseError,
    );
    await expect(snapshots.create(createSnapshot('SNP-TEST-002'))).rejects.toBeInstanceOf(
      DatabaseError,
    );

    expect(await attempts.delete('MISSING')).toBe(false);
    expect(await attempts.delete('ATT-TEST-001')).toBe(true);
    expect(await attempts.getById('ATT-TEST-001')).toBeNull();
    expect(await responses.getByAttemptId('ATT-TEST-001')).toEqual([]);
    expect(await results.getByAttemptId('ATT-TEST-001')).toBeNull();
    expect(await snapshots.getByAttemptId('ATT-TEST-001')).toEqual([]);
  });

  it('stores learning preferences in IndexedDB and supports settings CRUD', async () => {
    const { service } = createTestDatabase();
    const settings = createSettingsRepository(service);

    await settings.saveLearningPreferences({
      defaultDifficulty: 'beginner',
      defaultQuestionCount: 10,
    });
    expect(await settings.getLearningPreferences()).toMatchObject({
      key: 'learningPreferences',
      value: { defaultDifficulty: 'beginner', defaultQuestionCount: 10 },
    });

    await settings.set('displayOptions', { explanations: true });
    expect(await settings.getByKey('displayOptions')).toMatchObject({
      value: { explanations: true },
    });
    await settings.update('displayOptions', { value: { explanations: false } });
    expect(await settings.getByKey('displayOptions')).toMatchObject({
      value: { explanations: false },
    });
    expect(await settings.delete('displayOptions')).toBe(true);
    expect(await settings.getByKey('displayOptions')).toBeNull();
    expect(await settings.delete('displayOptions')).toBe(false);
  });

  it('rolls back failed writes and reports quota failures explicitly', async () => {
    const { service } = createTestDatabase();
    const attempts = createAttemptRepository(service);
    const attempt = createAttempt();

    await expect(
      service.runTransaction(
        ['attempts'],
        'readwrite',
        async (transaction) => {
          await transaction.objectStore('attempts').add(attempt);
          throw new Error('forced transaction failure');
        },
        'save test transaction',
      ),
    ).rejects.toMatchObject({ name: 'DatabaseError' });
    expect(await attempts.getById(attempt.attemptId)).toBeNull();

    await expect(
      service.runTransaction(
        ['attempts'],
        'readwrite',
        () => {
          throw Object.assign(new Error('Storage quota reached.'), {
            name: 'QuotaExceededError',
          });
        },
        'save test transaction',
      ),
    ).rejects.toMatchObject({ code: 'quota-exceeded' });
  });

  it('reports unavailable IndexedDB without falling back to LocalStorage', async () => {
    const originalIndexedDB = globalThis.indexedDB;
    globalThis.indexedDB = undefined;

    try {
      const { service } = createTestDatabase();
      await expect(service.initialize()).rejects.toMatchObject({
        code: 'storage-unavailable',
      });
    } finally {
      globalThis.indexedDB = originalIndexedDB;
    }
  });

  it('wraps synchronous database initialization errors consistently', async () => {
    const indexedDBFactory = globalThis.indexedDB;
    const openDescriptor = Object.getOwnPropertyDescriptor(indexedDBFactory, 'open');
    Object.defineProperty(indexedDBFactory, 'open', {
      configurable: true,
      value() {
        throw new Error('forced open failure');
      },
    });

    try {
      const { service } = createTestDatabase();
      await expect(service.initialize()).rejects.toMatchObject({
        name: 'DatabaseError',
        message: 'Unable to initialize database: forced open failure',
      });
    } finally {
      if (openDescriptor) {
        Object.defineProperty(indexedDBFactory, 'open', openDescriptor);
      } else {
        delete indexedDBFactory.open;
      }
    }
  });

  it('preserves existing records through a versioned upgrade and refuses missing migrations', async () => {
    const { name, service } = createTestDatabase();
    const attempt = createAttempt();
    await createAttemptRepository(service).create(attempt);
    service.close();

    const versionTwoService = createDatabaseService({
      name,
      version: 2,
      migrations: [...DATABASE_MIGRATIONS, { version: 2, migrate() {} }],
    });
    databaseServices.add(versionTwoService);
    expect(await createAttemptRepository(versionTwoService).getById(attempt.attemptId)).toEqual(
      attempt,
    );
    versionTwoService.close();

    const missingMigrationName = `toefl-test-${Date.now()}-${testDatabaseCounter++}`;
    databaseNames.add(missingMigrationName);
    const initialService = createDatabaseService({ name: missingMigrationName });
    databaseServices.add(initialService);
    await createAttemptRepository(initialService).create(createAttempt('ATT-PRESERVE-001'));
    initialService.close();

    const unsupportedUpgrade = createDatabaseService({
      name: missingMigrationName,
      version: 2,
    });
    databaseServices.add(unsupportedUpgrade);
    await expect(unsupportedUpgrade.initialize()).rejects.toMatchObject({
      code: 'missing-migration',
    });

    const existingVersion = createDatabaseService({ name: missingMigrationName });
    databaseServices.add(existingVersion);
    expect(
      await createAttemptRepository(existingVersion).getById('ATT-PRESERVE-001'),
    ).not.toBeNull();
  });

  it('reports an upgrade blocked by another open connection', async () => {
    const { name, service } = createTestDatabase();
    await service.initialize();
    service.close();

    const blockingConnection = await openDB(name, DATABASE_VERSION);
    const upgradeService = createDatabaseService({
      name,
      version: DATABASE_VERSION + 1,
      migrations: [...DATABASE_MIGRATIONS, { version: DATABASE_VERSION + 1, migrate() {} }],
    });
    databaseServices.add(upgradeService);

    await expect(upgradeService.initialize()).rejects.toMatchObject({
      code: 'upgrade-blocked',
    });
    blockingConnection.close();
    await new Promise((resolve) => globalThis.setTimeout(resolve, 10));
  });
});
