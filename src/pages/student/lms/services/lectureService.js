import {
  LECTURES,
  INITIAL_LECTURE_PROGRESS,
  INITIAL_FAVORITE_LECTURES,
} from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, apiPost, apiPut, demoDelay } from './apiClient';

export const WATCH_COMPLETION_THRESHOLD =
  Number(import.meta.env.VITE_VIDEO_COMPLETION_THRESHOLD || 85) / 100;

function getProgressMap() {
  const stored = loadFromStorage(STORAGE_KEYS.LECTURE_PROGRESS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.LECTURE_PROGRESS, INITIAL_LECTURE_PROGRESS);
    return INITIAL_LECTURE_PROGRESS;
  }
  return stored;
}

function getFavoritesList() {
  const stored = loadFromStorage(STORAGE_KEYS.FAVORITE_LECTURES, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.FAVORITE_LECTURES, INITIAL_FAVORITE_LECTURES);
    return INITIAL_FAVORITE_LECTURES;
  }
  return stored;
}

export const lectureService = {
  async getLectures(courseId = null) {
    if (!IS_DEMO_MODE) {
      return apiGet('/lectures', courseId ? { courseId } : undefined);
    }
    await demoDelay(220);
    const progressMap = getProgressMap();
    const favorites = getFavoritesList();
    const list = courseId
      ? LECTURES.filter((l) => l.courseId === courseId)
      : LECTURES;

    return list.map((lec) => {
      const prog = progressMap[lec.id] || {
        lastPosition: 0,
        duration: lec.durationSeconds,
        completed: false,
      };
      return {
        ...lec,
        lastPosition: prog.lastPosition || 0,
        completed: Boolean(prog.completed),
        isFavorite: favorites.includes(lec.id),
      };
    });
  },

  async saveWatchProgress(lectureId, currentTime, duration) {
    if (!IS_DEMO_MODE) {
      return apiPut(`/lectures/${lectureId}/progress`, { currentTime, duration });
    }
    const progressMap = getProgressMap();
    const prev = progressMap[lectureId] || { lastPosition: 0, duration, completed: false };
    const safeDuration = duration || prev.duration || 1;
    const ratio = currentTime / safeDuration;
    // Never mark complete merely on open: requires reaching configurable watch-completion threshold
    const isNowCompleted = prev.completed || ratio >= WATCH_COMPLETION_THRESHOLD;

    const updatedEntry = {
      lastPosition: Math.floor(currentTime),
      duration: Math.floor(safeDuration),
      completed: isNowCompleted,
      updatedAt: new Date().toISOString(),
    };

    const nextMap = { ...progressMap, [lectureId]: updatedEntry };
    saveToStorage(STORAGE_KEYS.LECTURE_PROGRESS, nextMap);
    return updatedEntry;
  },

  async toggleFavorite(lectureId) {
    if (!IS_DEMO_MODE) {
      return apiPost(`/lectures/${lectureId}/favorite`);
    }
    const favorites = getFavoritesList();
    const exists = favorites.includes(lectureId);
    const updated = exists
      ? favorites.filter((id) => id !== lectureId)
      : [...favorites, lectureId];
    saveToStorage(STORAGE_KEYS.FAVORITE_LECTURES, updated);
    return { lectureId, isFavorite: !exists };
  },
};
