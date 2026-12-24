import {
  LECTURES,
  LIVE_LECTURES,
  INITIAL_LECTURE_PROGRESS,
  INITIAL_FAVORITE_LECTURES,
} from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { formatDurationSeconds } from '../utils/formatters';
import { IS_DEMO_MODE, apiDelete, apiGet, apiPost, apiPut, demoDelay } from './apiClient';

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
        durationSeconds: prog.duration || lec.durationSeconds,
        durationLabel:
          prog.duration && prog.duration > 0
            ? formatDurationSeconds(prog.duration)
            : lec.durationLabel,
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

  async getLectureNotes(lectureId) {
    if (!IS_DEMO_MODE) {
      return apiGet(`/lectures/${lectureId}/notes`);
    }
    const allNotes = loadFromStorage(STORAGE_KEYS.LECTURE_NOTES, {});
    return allNotes[lectureId] || [];
  },

  async addLectureNote(lectureId, text, timestampSeconds = 0) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return this.getLectureNotes(lectureId);
    if (!IS_DEMO_MODE) {
      return apiPost(`/lectures/${lectureId}/notes`, {
        text: trimmed,
        timestampSeconds: Math.max(0, Math.floor(timestampSeconds || 0)),
      });
    }
    const allNotes = loadFromStorage(STORAGE_KEYS.LECTURE_NOTES, {});
    const current = allNotes[lectureId] || [];
    const newNote = {
      id: `note-${Date.now()}`,
      text: trimmed,
      timestampSeconds: Math.max(0, Math.floor(timestampSeconds || 0)),
      createdAt: new Date().toISOString(),
    };
    const updated = [newNote, ...current];
    saveToStorage(STORAGE_KEYS.LECTURE_NOTES, { ...allNotes, [lectureId]: updated });
    return updated;
  },

  async deleteLectureNote(lectureId, noteId) {
    if (!IS_DEMO_MODE) {
      return apiDelete(`/lectures/${lectureId}/notes/${noteId}`);
    }
    const allNotes = loadFromStorage(STORAGE_KEYS.LECTURE_NOTES, {});
    const current = allNotes[lectureId] || [];
    const updated = current.filter((n) => n.id !== noteId);
    saveToStorage(STORAGE_KEYS.LECTURE_NOTES, { ...allNotes, [lectureId]: updated });
    return updated;
  },

  async getLiveLectures(courseId = null) {
    if (!IS_DEMO_MODE) {
      return apiGet('/lectures/live', courseId ? { courseId } : undefined);
    }
    await demoDelay(150);
    return courseId
      ? LIVE_LECTURES.filter((item) => item.courseId === courseId)
      : LIVE_LECTURES;
  },
};
