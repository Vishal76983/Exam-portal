const STORAGE_PREFIX = 'streamline_tech_lms_v1_';

export const STORAGE_KEYS = {
  AUTH_SESSION: `${STORAGE_PREFIX}auth_session`,
  THEME: `${STORAGE_PREFIX}theme`,
  STUDENTS: `${STORAGE_PREFIX}students`,
  COURSES: `${STORAGE_PREFIX}courses`,
  LECTURE_PROGRESS: `${STORAGE_PREFIX}lecture_progress`,
  FAVORITE_LECTURES: `${STORAGE_PREFIX}favorite_lectures`,
  MATERIALS: `${STORAGE_PREFIX}materials`,
  ASSIGNMENTS: `${STORAGE_PREFIX}assignments`,
  EXAMS: `${STORAGE_PREFIX}exams`,
  EXAM_DRAFTS: `${STORAGE_PREFIX}exam_drafts`,
  RESULTS: `${STORAGE_PREFIX}results`,
  VIVAS: `${STORAGE_PREFIX}vivas`,
  CERTIFICATES: `${STORAGE_PREFIX}certificates`,
  NOTIFICATIONS: `${STORAGE_PREFIX}notifications`,
  DOUBTS: `${STORAGE_PREFIX}doubts`,
};

export function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

export function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.error('Failed to remove from localStorage:', err);
  }
}

export function resetAllDemoData() {
  Object.values(STORAGE_KEYS).forEach((key) => {
    localStorage.removeItem(key);
  });
}
