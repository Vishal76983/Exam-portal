import {
  LECTURES,
  LIVE_LECTURES,
  INITIAL_LECTURE_PROGRESS,
  INITIAL_FAVORITE_LECTURES,
} from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { formatDurationSeconds } from '../utils/formatters';
import { IS_DEMO_MODE, apiDelete, apiGet, apiPost, apiPut, demoDelay } from './apiClient';
import { loadState } from '../../../../services/erpPortalService.js';
import { AUTH_SESSION_STORAGE_KEY } from '../../../../services/erpAuthService.js';
import {
  SAMPLE_DEMO_VIDEO_URL,
  getMediaBlobUrl
} from '../../../../services/videoMediaStore.js';
import { isStudentMatchedToSession } from '../../../../utils/sessionHelpers.js';

export const WATCH_COMPLETION_THRESHOLD =
  Number(import.meta.env.VITE_VIDEO_COMPLETION_THRESHOLD || 85) / 100;

function getActiveErpStudent() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.role === 'student' && parsed?.userId) {
      const id = String(parsed.userId).trim().toUpperCase();
      const erpState = loadState();
      return (erpState.students || []).find((s) => s.id.toUpperCase() === id) || null;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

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

/**
 * Maps ERP course IDs onto Student LMS course IDs where applicable,
 * while retaining full ERP course/batch metadata.
 */
function mapErpCourseToLmsCourseId(erpCourseId) {
  const map = {
    'CRS-101': 'crs-python',
    'CRS-102': 'crs-web',
    'CRS-103': 'crs-java',
    'CRS-104': 'crs-python',
    'CRS-105': 'crs-java',
    'CRS-112': 'crs-dbms',
  };
  return map[erpCourseId] || erpCourseId;
}

async function getPublishedErpRecordedLectures() {
  const erpState = loadState();
  const erpStudent = getActiveErpStudent();
  const published = (erpState.recordedLectures || []).filter((rec) => {
    if (rec.status !== 'Published') return false;
    // Scope strictly to student's course & batch when logged in as an enrolled ERP student
    if (erpStudent) {
      return isStudentMatchedToSession(rec, erpStudent);
    }
    return true;
  });

  const resolved = await Promise.all(
    published.map(async (rec) => {
      let url = rec.videoUrl || SAMPLE_DEMO_VIDEO_URL;
      if (rec.mediaKey) {
        const blobUrl = await getMediaBlobUrl(rec.mediaKey);
        if (blobUrl) url = blobUrl;
      }
      const courseObj = (erpState.erpCourses || []).find(
        (c) => c.courseId === rec.courseId
      );
      return {
        id: rec.id,
        courseId: mapErpCourseToLmsCourseId(rec.courseId),
        erpCourseId: rec.courseId,
        courseTitle: courseObj?.name || rec.courseId,
        subjectId: rec.subjectId,
        chapterId: `erp-ch-${rec.id}`,
        chapterTitle: rec.chapter || 'Published Lectures',
        unit: rec.unit || 'Unit 1',
        title: rec.title,
        durationSeconds: Number(rec.durationSeconds) || 30,
        durationLabel: rec.durationLabel || '00:30',
        videoUrl: url,
        thumbnailUrl: rec.thumbnailUrl || '',
        uploadedAt: rec.uploadedAt,
        summary: rec.description || '',
        batch: rec.batch,
        isLiveRecording: Boolean(rec.isLiveRecording),
        linkedLiveSessionId: rec.linkedLiveSessionId || null,
        source: 'erp',
      };
    })
  );
  return resolved;
}

export const lectureService = {
  async getLectures(courseId = null) {
    if (!IS_DEMO_MODE) {
      return apiGet('/lectures', courseId ? { courseId } : undefined);
    }
    await demoDelay(220);
    const progressMap = getProgressMap();
    const favorites = getFavoritesList();

    const erpRecorded = await getPublishedErpRecordedLectures();
    const legacy = LECTURES.map((l) => ({
      ...l,
      videoUrl: l.videoUrl || SAMPLE_DEMO_VIDEO_URL,
      source: 'lms',
    }));

    const seen = new Set(erpRecorded.map((l) => l.id));
    const combined = [...erpRecorded, ...legacy.filter((l) => !seen.has(l.id))];
    const list = courseId
      ? combined.filter((l) => l.courseId === courseId || l.erpCourseId === courseId)
      : combined;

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

  async getLiveSessions() {
    if (!IS_DEMO_MODE) {
      return apiGet('/live-sessions');
    }
    await demoDelay(150);
    const erpState = loadState();
    const erpStudent = getActiveErpStudent();
    return (erpState.lectures || [])
      .filter((lec) => lec.sessionType === 'live' || lec.mode === 'Online')
      .filter((lec) => (erpStudent ? isStudentMatchedToSession(lec, erpStudent) : true))
      .map((lec) => {
        const crs = (erpState.erpCourses || []).find((c) => c.courseId === lec.courseId);
        const sub = (crs?.subjects || []).find((s) => s.id === lec.subjectId);
        return {
          id: lec.id,
          title: lec.title || lec.topic,
          courseId: mapErpCourseToLmsCourseId(lec.courseId),
          erpCourseId: lec.courseId,
          courseName: crs?.name || lec.courseId,
          subjectName: sub ? `${sub.code} – ${sub.name}` : '',
          batch: lec.batch,
          instructorName: lec.assignedTeacherName || erpState.teacher?.name || 'Faculty',
          description: lec.description || '',
          date: lec.date,
          time: lec.time,
          durationMinutes: lec.durationMinutes || 60,
          meetingPlatform: lec.meetingPlatform || 'Jitsi Meet',
          meetingLink: lec.meetingLink || lec.location || '',
          instructions: lec.instructions || '',
          status: lec.status || 'Scheduled',
          recordingId: lec.recordingId || null,
          recordingStatus: lec.recordingStatus || 'None',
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
