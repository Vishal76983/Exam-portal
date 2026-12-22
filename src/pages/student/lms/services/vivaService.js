import { VIVAS } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, demoDelay } from './apiClient';

function getStoredVivas() {
  const stored = loadFromStorage(STORAGE_KEYS.VIVAS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.VIVAS, VIVAS);
    return VIVAS;
  }
  return stored;
}

export const vivaService = {
  async getVivas() {
    if (!IS_DEMO_MODE) {
      return apiGet('/vivas');
    }
    await demoDelay(220);
    return getStoredVivas();
  },
};
