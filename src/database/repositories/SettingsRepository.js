import { databaseService } from '../DatabaseService.js';
import { DatabaseError } from '../DatabaseError.js';
import {
  createRecord,
  deleteRecord,
  getAllRecords,
  getRecord,
  updateRecord,
  validateRecord,
} from './RepositorySupport.js';

const STORE = 'settings';
const KEY = 'key';
export const LEARNING_PREFERENCES_KEY = 'learningPreferences';

function saveSetting(database, key, value) {
  const setting = {
    key,
    value,
    updatedAt: new Date().toISOString(),
  };
  validateRecord(setting, KEY, STORE);
  return database.runTransaction(
    [STORE],
    'readwrite',
    async (transaction) => {
      await transaction.objectStore(STORE).put(setting);
      return setting;
    },
    `save setting ${key}`,
  );
}

export function createSettingsRepository(database = databaseService) {
  return Object.freeze({
    create(setting) {
      validateRecord(setting, KEY, STORE);
      if (!Object.hasOwn(setting, 'value')) {
        throw new DatabaseError('Settings record requires a value field.', {
          code: 'invalid-record',
        });
      }
      return createRecord(database, STORE, KEY, {
        ...setting,
        updatedAt: setting.updatedAt || new Date().toISOString(),
      });
    },
    getByKey(key) {
      return getRecord(database, STORE, key);
    },
    getAll() {
      return getAllRecords(database, STORE);
    },
    update(key, updates) {
      if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
        throw new DatabaseError('Settings updates must be an object.', {
          code: 'invalid-record',
        });
      }
      return updateRecord(database, STORE, KEY, key, {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
    },
    set(key, value) {
      return saveSetting(database, key, value);
    },
    delete(key) {
      return deleteRecord(database, STORE, key);
    },
    getLearningPreferences() {
      return getRecord(database, STORE, LEARNING_PREFERENCES_KEY);
    },
    saveLearningPreferences(value) {
      return saveSetting(database, LEARNING_PREFERENCES_KEY, value);
    },
  });
}

export const settingsRepository = createSettingsRepository();
