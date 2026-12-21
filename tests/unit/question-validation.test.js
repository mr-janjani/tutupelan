import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import {
  analyzeQuestionBank,
  loadQuestionBank,
  validateQuestionBank,
} from '../../scripts/validate-questions.js';

const fixtureRoot = resolve('tests/fixtures/question-validation');

function loadFixtureBank() {
  return loadQuestionBank(fixtureRoot);
}

describe('question bank validation', () => {
  it('accepts valid question formats, shared references, and licensing metadata', () => {
    const bank = loadFixtureBank();

    expect(validateQuestionBank(bank)).toEqual([]);
    expect(bank.questions).toHaveLength(6);
  });

  it('accepts third-party licensing metadata without replacing its actual license', () => {
    const bank = loadFixtureBank();
    bank.questions[0].data.licensing = {
      license: 'CC0-1.0',
      creator: 'Synthetic rights holder',
      source: 'Synthetic reference record',
      attributionText: 'Synthetic reference by Synthetic rights holder.',
      modifications: 'Adapted for validator testing.',
    };

    expect(validateQuestionBank(bank)).toEqual([]);
  });

  it('does not inspect draft or reviewed content', () => {
    const bank = loadFixtureBank();

    expect(bank.errors).toEqual([]);
  });

  it('reports invalid section/category mappings and question fields', () => {
    const bank = loadFixtureBank();
    bank.questions[0].data.examSection = 'listening';
    bank.questions[0].data.explanation = ' ';

    const errors = validateQuestionBank(bank);

    expect(errors).toContain(
      'Question LIS-TEST-001 (src\\data\\questions\\approved\\listening\\LIS-TEST-001.json): examSection must be one of listening-comprehension, structure-written-expression, reading-comprehension',
    );
    expect(errors.some((error) => error.includes('explanation must be a non-empty string'))).toBe(
      true,
    );
  });

  it('detects duplicate IDs, incorrect answer segments, and incomplete licensing metadata', () => {
    const bank = loadFixtureBank();
    bank.questions[1].data.id = bank.questions[0].data.id;
    const errorIdentificationQuestion = bank.questions.find(
      ({ data }) => data.questionType === 'error-identification',
    ).data;
    errorIdentificationQuestion.sentenceParts[0].id = 'B';
    errorIdentificationQuestion.licensing.attributionText = '  ';

    const errors = validateQuestionBank(bank);

    expect(errors.some((error) => error.includes('duplicate question ID'))).toBe(true);
    expect(errors.some((error) => error.includes('sentenceParts[0].id must be A'))).toBe(true);
    expect(errors.some((error) => error.includes('licensing.attributionText'))).toBe(true);
  });

  it('rejects broken shared-content references', () => {
    const bank = loadFixtureBank();
    bank.questions[0].data.audioGroupId = 'MISSING-AUDIO';
    bank.passages[0].questionIds = [];

    const errors = validateQuestionBank(bank);

    expect(errors.some((error) => error.includes('unknown audio group MISSING-AUDIO'))).toBe(true);
    expect(
      errors.some((error) => error.includes('passage PASS-TEST-001 does not list this question')),
    ).toBe(true);
  });

  it('validates licensing and malformed reference lists on shared resources', () => {
    const bank = loadFixtureBank();
    bank.audioGroups[0].licensing.license = 'TBD';
    bank.audioGroups[0].questionIds = null;
    bank.passages[0].licensing.source = 42;
    bank.passages[0].questionIds = null;

    const errors = validateQuestionBank(bank);

    expect(
      errors.some((error) =>
        error.includes('Audio group AUD-TEST-001.licensing.license: must contain meaningful'),
      ),
    ).toBe(true);
    expect(errors).toContain('Audio group AUD-TEST-001: questionIds must be an array');
    expect(errors).toContain('Passage PASS-TEST-001: questionIds must be an array');
    expect(errors.some((error) => error.includes('Passage PASS-TEST-001.licensing.source'))).toBe(
      true,
    );
  });

  it('reports incomplete test sets as not ready without treating them as malformed', () => {
    const bank = loadFixtureBank();
    bank.testSets.push({
      testSetId: 'FULL-TEST',
      version: 1,
      name: 'Synthetic incomplete Full Test',
      description: 'Synthetic manifest used to test incomplete readiness.',
      type: 'full-test',
      sections: [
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
      ],
    });

    const analysis = analyzeQuestionBank(bank);

    expect(analysis.errors).toEqual([]);
    expect(analysis.testSetReadiness).toMatchObject([
      { testSetId: 'FULL-TEST', status: 'incomplete', ready: false },
    ]);
    expect(validateQuestionBank(bank)).toEqual([]);
  });
});
