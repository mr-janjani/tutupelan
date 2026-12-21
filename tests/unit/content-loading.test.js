import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createAudioService } from '../../src/services/AudioService.js';
import { ContentLoadingError } from '../../src/services/ContentLoadingError.js';
import { createQuestionService } from '../../src/services/QuestionService.js';
import {
  audioService as productionAudioService,
  questionService as productionQuestionService,
} from '../../src/services/contentData.js';
import { loadQuestionBank } from '../../scripts/validate-questions.js';

const fixtureRoot = resolve('tests/fixtures/question-validation');

function createFixtureServices({
  approvedQuestionFiles,
  audioGroups,
  passages,
  baseUrl = '/',
} = {}) {
  const fixtureBank = loadQuestionBank(fixtureRoot);
  const questions =
    approvedQuestionFiles ??
    Object.fromEntries(fixtureBank.questions.map(({ source, data }) => [source, data]));
  const audioMetadata = audioGroups ?? fixtureBank.audioGroups;
  const readingPassages = passages ?? fixtureBank.passages;
  const testAudioService = createAudioService(audioMetadata, { baseUrl });
  const testQuestionService = createQuestionService({
    approvedQuestionFiles: questions,
    passages: readingPassages,
    audioService: testAudioService,
  });

  return { audioService: testAudioService, questionService: testQuestionService };
}

describe('content-loading services', () => {
  it('loads empty production collections without importing fixture content', () => {
    expect(productionQuestionService.getAllQuestions()).toEqual([]);
    expect(productionQuestionService.getAllPassages()).toEqual([]);
    expect(productionAudioService.getAllAudioGroups()).toEqual([]);

    const emptyAudioService = createAudioService([]);
    const emptyQuestionService = createQuestionService({
      approvedQuestionFiles: {},
      passages: [],
      audioService: emptyAudioService,
    });

    expect(emptyQuestionService.getAllQuestions()).toEqual([]);
    expect(emptyQuestionService.getQuestionsByCategory('reading')).toEqual([]);
    expect(emptyQuestionService.getQuestionsByExamSection('reading-comprehension')).toEqual([]);
  });

  it('loads both question formats and supports category and examination-section filtering', () => {
    const { questionService } = createFixtureServices();

    expect(questionService.getAllQuestions()).toHaveLength(6);
    expect(questionService.getQuestionById('WE-TEST-001').questionType).toBe(
      'error-identification',
    );
    expect(questionService.getQuestionsByCategory('listening')).toHaveLength(2);
    expect(questionService.getQuestionsByCategory('written-expression')).toHaveLength(1);
    expect(questionService.getQuestionsByExamSection('structure-written-expression')).toHaveLength(
      2,
    );
    expect(questionService.getQuestionsByExamSection('reading-comprehension')).toHaveLength(2);
    expect(() => questionService.getQuestionsByCategory('unknown')).toThrow(RangeError);
  });

  it('retrieves shared passage and audio records by ID and resolves references', () => {
    const { questionService } = createFixtureServices();
    const passage = questionService.getPassageById('PASS-TEST-001');
    const audioGroup = questionService.getAudioGroupById('AUD-TEST-001');

    expect(questionService.getQuestionById('missing-question')).toBeNull();
    expect(questionService.getPassageForQuestion('REA-TEST-001')).toBe(passage);
    expect(questionService.getPassageForQuestion('REA-TEST-002')).toBe(passage);
    expect(questionService.getAudioGroupForQuestion('LIS-TEST-001')).toBe(audioGroup);
    expect(questionService.getAudioGroupForQuestion('LIS-TEST-002')).toBe(audioGroup);
    expect(questionService.getPassageForQuestion('missing-question')).toBeNull();
  });

  it('prefixes audio asset paths with the configured GitHub Pages base', () => {
    const { audioService, questionService } = createFixtureServices({
      baseUrl: '/tutupelan/',
    });

    expect(audioService.getAudioAssetUrl('AUD-TEST-001')).toBe(
      '/tutupelan/assets/audio/synthetic-fixture.mp3',
    );
    expect(questionService.getAudioAssetUrlForQuestion('LIS-TEST-001')).toBe(
      '/tutupelan/assets/audio/synthetic-fixture.mp3',
    );
    expect(audioService.getAudioAssetUrl('missing-audio')).toBeNull();
  });

  it('rejects unapproved records and files outside the approved production directory', () => {
    const fixtureBank = loadQuestionBank(fixtureRoot);
    const questionFiles = Object.fromEntries(
      fixtureBank.questions.map(({ source, data }) => [source, { ...data }]),
    );
    questionFiles[Object.keys(questionFiles)[0]].status = 'reviewed';

    expect(() => createFixtureServices({ approvedQuestionFiles: questionFiles })).toThrow(
      /is not approved/,
    );

    const draftQuestion = fixtureBank.questions[0].data;
    expect(() =>
      createFixtureServices({
        approvedQuestionFiles: {
          'content/drafts/listening/question.json': draftQuestion,
        },
      }),
    ).toThrow(/inside an approved category directory/);

    expect(() =>
      createFixtureServices({
        approvedQuestionFiles: {
          'tests/fixtures/question-validation/src/data/questions/approved/listening/question.json':
            draftQuestion,
        },
      }),
    ).toThrow(/inside an approved category directory/);
  });

  it('rejects duplicate question and shared-entity IDs', () => {
    const fixtureBank = loadQuestionBank(fixtureRoot);
    const questionFiles = Object.fromEntries(
      fixtureBank.questions.map(({ source, data }) => [source, data]),
    );
    questionFiles['src/data/questions/approved/listening/duplicate.json'] =
      fixtureBank.questions[0].data;

    expect(() => createFixtureServices({ approvedQuestionFiles: questionFiles })).toThrow(
      /Duplicate question ID/,
    );

    expect(() =>
      createAudioService([fixtureBank.audioGroups[0], fixtureBank.audioGroups[0]], {
        baseUrl: '/',
      }),
    ).toThrow(/Duplicate audioGroupId/);

    expect(() =>
      createFixtureServices({
        passages: [...fixtureBank.passages, fixtureBank.passages[0]],
      }),
    ).toThrow(/Duplicate passageId/);
  });

  it('reports missing or inconsistent references and invalid entity types', () => {
    const fixtureBank = loadQuestionBank(fixtureRoot);
    const questionFiles = Object.fromEntries(
      fixtureBank.questions.map(({ source, data }) => [source, { ...data }]),
    );
    questionFiles[Object.keys(questionFiles)[0]].audioGroupId = 'MISSING-AUDIO';

    expect(() => createFixtureServices({ approvedQuestionFiles: questionFiles })).toThrow(
      /references missing audio group MISSING-AUDIO/,
    );

    const readingQuestionFiles = Object.fromEntries(
      fixtureBank.questions.map(({ source, data }) => [
        source,
        data.category === 'reading' ? { ...data, passageId: 'MISSING-PASSAGE' } : { ...data },
      ]),
    );
    expect(() => createFixtureServices({ approvedQuestionFiles: readingQuestionFiles })).toThrow(
      /references missing passage MISSING-PASSAGE/,
    );

    expect(() =>
      createAudioService([{ ...fixtureBank.audioGroups[0], audioType: 'reading-passage' }], {
        baseUrl: '/',
      }),
    ).toThrow(ContentLoadingError);

    expect(() =>
      createFixtureServices({
        audioGroups: [{ ...fixtureBank.audioGroups[0], audioFile: 'assets/audio/../outside.mp3' }],
      }),
    ).toThrow(/relative path under public\/assets\/audio/);
  });
});
