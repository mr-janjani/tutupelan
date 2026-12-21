import { ContentLoadingError } from './ContentLoadingError.js';

const AUDIO_TYPES = new Set(['short-conversation', 'long-conversation', 'talk']);

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateAudioFile(audioGroup) {
  const { audioFile, audioGroupId } = audioGroup;
  const pathParts = typeof audioFile === 'string' ? audioFile.split('/') : [];
  const isSafeAssetPath =
    typeof audioFile === 'string' &&
    audioFile.startsWith('assets/audio/') &&
    !audioFile.includes('\\') &&
    !audioFile.includes('?') &&
    !audioFile.includes('#') &&
    pathParts.every((part) => part && part !== '.' && part !== '..');

  if (!isSafeAssetPath) {
    throw new ContentLoadingError(
      `Audio group ${audioGroupId}: audioFile must be a relative path under public/assets/audio/.`,
    );
  }
}

function normalizeBaseUrl(baseUrl) {
  if (!isNonEmptyString(baseUrl)) {
    throw new ContentLoadingError('Vite base URL must be a non-empty string.');
  }

  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
}

export function createAudioService(audioGroups, { baseUrl = '/' } = {}) {
  if (!Array.isArray(audioGroups)) {
    throw new ContentLoadingError('Audio group collection must be an array.');
  }

  const assetBaseUrl = normalizeBaseUrl(baseUrl);
  const audioGroupsById = new Map();

  for (const audioGroup of audioGroups) {
    if (!audioGroup || typeof audioGroup !== 'object' || Array.isArray(audioGroup)) {
      throw new ContentLoadingError('Audio group record must be an object.');
    }

    if (!isNonEmptyString(audioGroup.audioGroupId)) {
      throw new ContentLoadingError('Audio group is missing a valid audioGroupId.');
    }
    if (audioGroupsById.has(audioGroup.audioGroupId)) {
      throw new ContentLoadingError(`Duplicate audioGroupId: ${audioGroup.audioGroupId}.`);
    }
    if (!AUDIO_TYPES.has(audioGroup.audioType)) {
      throw new ContentLoadingError(
        `Audio group ${audioGroup.audioGroupId}: unsupported audioType "${audioGroup.audioType}".`,
      );
    }
    if (!Array.isArray(audioGroup.questionIds)) {
      throw new ContentLoadingError(
        `Audio group ${audioGroup.audioGroupId}: questionIds must be an array.`,
      );
    }
    if (
      audioGroup.questionIds.some((questionId) => !isNonEmptyString(questionId)) ||
      new Set(audioGroup.questionIds).size !== audioGroup.questionIds.length
    ) {
      throw new ContentLoadingError(
        `Audio group ${audioGroup.audioGroupId}: questionIds must contain unique, non-empty IDs.`,
      );
    }

    validateAudioFile(audioGroup);
    audioGroupsById.set(audioGroup.audioGroupId, audioGroup);
  }

  function getAudioAssetUrlForFile(audioFile) {
    validateAudioFile({ audioFile, audioGroupId: 'snapshot' });
    const encodedPath = audioFile
      .split('/')
      .map((pathPart) => encodeURIComponent(pathPart))
      .join('/');
    return `${assetBaseUrl}${encodedPath}`;
  }

  return Object.freeze({
    getAllAudioGroups() {
      return [...audioGroupsById.values()];
    },
    getAudioGroupById(audioGroupId) {
      return audioGroupsById.get(audioGroupId) ?? null;
    },
    getAudioAssetUrl(audioGroupId) {
      const audioGroup = audioGroupsById.get(audioGroupId);
      if (!audioGroup) {
        return null;
      }

      return getAudioAssetUrlForFile(audioGroup.audioFile);
    },
    getAudioAssetUrlForFile,
  });
}
