import { NOTIFICATIONS } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, apiPut, demoDelay } from './apiClient';

function getStoredNotifications() {
  const stored = loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, NOTIFICATIONS);
    return NOTIFICATIONS;
  }
  return stored;
}

export const notificationService = {
  async getNotifications() {
    if (!IS_DEMO_MODE) {
      return apiGet('/notifications');
    }
    await demoDelay(180);
    return getStoredNotifications().sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  },

  async toggleReadStatus(id, read) {
    if (!IS_DEMO_MODE) {
      return apiPut(`/notifications/${id}`, { read });
    }
    const list = getStoredNotifications().map((n) =>
      n.id === id ? { ...n, read } : n
    );
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, list);
    return list;
  },

  async markAllAsRead() {
    if (!IS_DEMO_MODE) {
      return apiPut('/notifications/mark-all-read');
    }
    const list = getStoredNotifications().map((n) => ({ ...n, read: true }));
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, list);
    return list;
  },
};
