import { RESULTS } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, demoDelay } from './apiClient';

function getStoredResults() {
  const stored = loadFromStorage(STORAGE_KEYS.RESULTS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.RESULTS, RESULTS);
    return RESULTS;
  }
  return stored;
}

export const resultService = {
  async getPublishedResults() {
    if (!IS_DEMO_MODE) {
      return apiGet('/results/published');
    }
    await demoDelay(220);
    // Only display published results
    return getStoredResults().filter((r) => r.isPublished === true);
  },

  async getResultById(resultId) {
    if (!IS_DEMO_MODE) {
      return apiGet(`/results/${resultId}`);
    }
    await demoDelay(180);
    const match = getStoredResults().find(
      (r) => r.id === resultId && r.isPublished === true
    );
    if (!match) {
      throw new Error('Published result not found.');
    }
    return match;
  },
};
