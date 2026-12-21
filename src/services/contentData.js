import audioGroups from '../data/audio/listening-audio.json';
import passages from '../data/passages/reading-passages.json';
import testSetManifest from '../data/test-sets/test-sets.json';
import { createAudioService } from './AudioService.js';
import { createQuestionService } from './QuestionService.js';
import { createTestSetService } from './TestSetService.js';

const approvedQuestionFiles = import.meta.glob('../data/questions/approved/**/*.json', {
  eager: true,
  import: 'default',
});

export const audioService = createAudioService(audioGroups, {
  baseUrl: import.meta.env.BASE_URL,
});

export const questionService = createQuestionService({
  approvedQuestionFiles,
  passages,
  audioService,
});

export const testSetService = createTestSetService({
  manifest: testSetManifest,
  questionService,
});
