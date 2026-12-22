import { DOUBTS } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, apiPost, demoDelay } from './apiClient';

function getStoredDoubts() {
  const stored = loadFromStorage(STORAGE_KEYS.DOUBTS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.DOUBTS, DOUBTS);
    return DOUBTS;
  }
  return stored;
}

export const doubtService = {
  async getDoubts() {
    if (!IS_DEMO_MODE) {
      return apiGet('/doubts');
    }
    await demoDelay(220);
    return getStoredDoubts().sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  },

  async createDoubt(payload, student) {
    if (!IS_DEMO_MODE) {
      return apiPost('/doubts', payload);
    }
    await demoDelay(320);
    const list = getStoredDoubts();
    const newDoubt = {
      id: `dbt-${Date.now()}`,
      referenceNo: `DBT-2026-${Math.floor(100 + Math.random() * 899)}`,
      title: payload.title.trim(),
      courseId: payload.courseId,
      subjectName: payload.subjectName,
      topicName: payload.topicName,
      description: payload.description.trim(),
      attachmentName: payload.attachmentName || null,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: `m-${Date.now()}`,
          senderRole: 'STUDENT',
          senderName: student?.name || 'Student',
          timestamp: new Date().toISOString(),
          body: payload.description.trim(),
        },
      ],
    };
    const next = [newDoubt, ...list];
    saveToStorage(STORAGE_KEYS.DOUBTS, next);
    return newDoubt;
  },

  async addReply(doubtId, body, student) {
    if (!IS_DEMO_MODE) {
      return apiPost(`/doubts/${doubtId}/reply`, { body });
    }
    await demoDelay(250);
    const list = getStoredDoubts();
    const idx = list.findIndex((d) => d.id === doubtId);
    if (idx === -1) throw new Error('Doubt ticket not found.');

    const updated = {
      ...list[idx],
      status: list[idx].status === 'Closed' ? 'In Progress' : list[idx].status,
      messages: [
        ...(list[idx].messages || []),
        {
          id: `m-${Date.now()}`,
          senderRole: 'STUDENT',
          senderName: student?.name || 'Student',
          timestamp: new Date().toISOString(),
          body: body.trim(),
        },
      ],
    };

    const next = [...list];
    next[idx] = updated;
    saveToStorage(STORAGE_KEYS.DOUBTS, next);
    return updated;
  },
};
