/**
 * Shared Doubt Synchronization & Notification Service
 *
 * Bridges the existing Student Academic Doubt Portal (`streamline_tech_lms_v1_doubts`)
 * and the Teacher Panel Doubt Resolution module without duplicating records.
 *
 * Production Note:
 * Replace localStorage/IndexedDB calls with REST API endpoints backed by the
 * institutional database once ERP authentication is connected.
 */
import { DOUBTS } from '../pages/student/lms/data/mockData.js';
import { STORAGE_KEYS } from '../pages/student/lms/utils/storage.js';
import { loadState, saveState } from './erpPortalService.js';

export const DOUBTS_STORAGE_KEY = STORAGE_KEYS.DOUBTS;
export const STUDENT_NOTIFS_STORAGE_KEY = STORAGE_KEYS.NOTIFICATIONS;

// Maps Student LMS course IDs to institutional ERP course IDs
const LMS_TO_ERP_COURSE_MAP = {
  'crs-java': 'CRS-103',
  'crs-web': 'CRS-102',
  'crs-python': 'CRS-104',
  'crs-dbms': 'CRS-112',
  'crs-dsa': 'CRS-104'
};

// In-flight guard against rapid duplicate clicks
const recentSubmitFingerprints = new Map();

export function mapLmsCourseToErpCourseId(courseId) {
  if (!courseId) return '';
  if (String(courseId).startsWith('CRS-')) return courseId;
  return LMS_TO_ERP_COURSE_MAP[courseId] || '';
}

/**
 * Resolves the authoritative ERP teacher assigned to a course/subject.
 * Returns `assignedTeacherId: null` if no exact match exists (never assigns randomly).
 */
export function resolveDoubtRouting(courseId, subjectName = '', erpState = null) {
  const state = erpState || loadState();
  const erpCourseId = mapLmsCourseToErpCourseId(courseId);
  const erpCourses = state.erpCourses || [];
  const course = erpCourses.find((c) => c.courseId === erpCourseId) || null;

  let subject = null;
  if (course && subjectName) {
    const target = String(subjectName).trim().toLowerCase();
    subject =
      (course.subjects || []).find(
        (s) =>
          s.id.toLowerCase() === target ||
          s.code.toLowerCase() === target ||
          s.name.toLowerCase() === target ||
          target.includes(s.name.toLowerCase())
      ) || null;
  }

  return {
    erpCourseId: course?.courseId || erpCourseId || '',
    courseName: course?.name || courseId || 'Unknown Course',
    courseCode: course?.code || '',
    batch: course?.batch || '',
    subjectId: subject?.id || '',
    subjectCode: subject?.code || '',
    assignedTeacherId: course?.assignedTeacherId || null,
    assignedTeacherName: course?.assignedTeacherName || 'Unassigned'
  };
}

export function normalizeDoubtRecord(doubt, erpState = null) {
  if (!doubt || typeof doubt !== 'object') return doubt;
  const routing = resolveDoubtRouting(doubt.courseId, doubt.subjectName, erpState);
  const firstStudentMsg = (doubt.messages || []).find((m) => m.senderRole === 'STUDENT');
  return {
    ...doubt,
    studentId: doubt.studentId || 'STU2026001',
    studentName: doubt.studentName || firstStudentMsg?.senderName || 'Student',
    erpCourseId: doubt.erpCourseId || routing.erpCourseId,
    courseName: doubt.courseName || routing.courseName,
    courseCode: doubt.courseCode || routing.courseCode,
    batch: doubt.batch || routing.batch,
    subjectId: doubt.subjectId || routing.subjectId,
    subjectCode: doubt.subjectCode || routing.subjectCode,
    assignedTeacherId:
      doubt.assignedTeacherId !== undefined
        ? doubt.assignedTeacherId
        : routing.assignedTeacherId,
    assignedTeacherName: doubt.assignedTeacherName || routing.assignedTeacherName,
    lectureTitle: doubt.lectureTitle || doubt.topicName || '',
    messages: Array.isArray(doubt.messages) ? doubt.messages : []
  };
}

export function getAllDoubts(erpState = null) {
  let raw = null;
  try {
    const saved = localStorage.getItem(DOUBTS_STORAGE_KEY);
    if (saved) raw = JSON.parse(saved);
  } catch {
    raw = null;
  }
  if (!Array.isArray(raw)) {
    raw = DOUBTS;
    try {
      localStorage.setItem(DOUBTS_STORAGE_KEY, JSON.stringify(raw));
    } catch {
      // Ignore quota errors
    }
  }
  const state = erpState || loadState();
  return raw
    .map((d) => normalizeDoubtRecord(d, state))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function saveAllDoubts(list) {
  try {
    localStorage.setItem(DOUBTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDoubtsForTeacher(teacherErpId, erpState = null) {
  if (!teacherErpId) return [];
  return getAllDoubts(erpState).filter(
    (d) => d.assignedTeacherId && d.assignedTeacherId === teacherErpId
  );
}

export function isDuplicateSubmission(fingerprint, windowMs = 5000) {
  const now = Date.now();
  const prev = recentSubmitFingerprints.get(fingerprint);
  if (prev && now - prev < windowMs) return true;
  recentSubmitFingerprints.set(fingerprint, now);
  return false;
}

export function pushTeacherDoubtNotification({
  teacherId,
  doubt,
  title,
  message
}) {
  if (!teacherId || !doubt) return;
  const erpState = loadState();
  if (erpState.teacher?.erpId !== teacherId) return;
  erpState.notifications = Array.isArray(erpState.notifications)
    ? erpState.notifications
    : [];
  erpState.notifications.unshift({
    id: `NTF-DBT-${Date.now().toString(36).toUpperCase()}`,
    category: 'Doubt Resolution',
    title,
    message,
    time: 'Just now',
    read: false,
    unread: true,
    targetSection: 'doubts',
    doubtId: doubt.id
  });
  saveState(erpState);
}

export function pushStudentDoubtNotification({ doubt, title, message }) {
  if (!doubt) return;
  let list = [];
  try {
    const raw = localStorage.getItem(STUDENT_NOTIFS_STORAGE_KEY);
    list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) list = [];
  } catch {
    list = [];
  }
  list.unshift({
    id: `not-dbt-${Date.now().toString(36)}`,
    category: 'Doubt',
    title,
    message,
    createdAt: new Date().toISOString(),
    read: false,
    link: '/doubts',
    doubtId: doubt.id
  });
  try {
    localStorage.setItem(STUDENT_NOTIFS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

export function markDoubtInProgress(doubtId, teacherErpId) {
  const list = getAllDoubts();
  const idx = list.findIndex((d) => d.id === doubtId);
  if (idx === -1) return null;
  const target = list[idx];
  if (target.assignedTeacherId && target.assignedTeacherId !== teacherErpId) {
    throw new Error('You are not authorized to access this doubt.');
  }
  if (target.status === 'Pending') {
    const updated = { ...target, status: 'In Progress', updatedAt: new Date().toISOString() };
    const next = [...list];
    next[idx] = updated;
    saveAllDoubts(next);
    return updated;
  }
  return target;
}

export function teacherReplyToDoubt({
  doubtId,
  teacher,
  body,
  attachmentName = null,
  attachmentMediaKey = null
}) {
  const trimmed = String(body || '').trim();
  if (!trimmed && !attachmentName) {
    throw new Error('Please write a reply or attach a supporting file.');
  }
  const list = getAllDoubts();
  const idx = list.findIndex((d) => d.id === doubtId);
  if (idx === -1) throw new Error('Doubt conversation not found.');
  const target = list[idx];
  if (target.assignedTeacherId && target.assignedTeacherId !== teacher?.erpId) {
    throw new Error('You are not authorized to reply to this doubt.');
  }

  const nowIso = new Date().toISOString();
  const newMsg = {
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderRole: 'INSTRUCTOR',
    senderId: teacher?.erpId || '',
    senderName: teacher?.name || 'Faculty',
    timestamp: nowIso,
    body: trimmed || `Shared supporting file: ${attachmentName}`,
    attachmentName: attachmentName || null,
    attachmentMediaKey: attachmentMediaKey || null
  };

  const updated = {
    ...target,
    status: 'Answered',
    updatedAt: nowIso,
    messages: [...(target.messages || []), newMsg]
  };
  const next = [...list];
  next[idx] = updated;
  saveAllDoubts(next);

  pushStudentDoubtNotification({
    doubt: updated,
    title: `Teacher Replied to Doubt #${updated.referenceNo}`,
    message: `${teacher?.name || 'Faculty'} responded to "${updated.title}".`
  });

  return updated;
}

export function closeDoubtConversation({ doubtId, teacher }) {
  const list = getAllDoubts();
  const idx = list.findIndex((d) => d.id === doubtId);
  if (idx === -1) throw new Error('Doubt conversation not found.');
  const target = list[idx];
  if (target.assignedTeacherId && target.assignedTeacherId !== teacher?.erpId) {
    throw new Error('You are not authorized to close this doubt.');
  }

  const nowIso = new Date().toISOString();
  const updated = {
    ...target,
    status: 'Closed',
    closedAt: nowIso,
    closedBy: teacher?.name || 'Faculty',
    updatedAt: nowIso
  };
  const next = [...list];
  next[idx] = updated;
  saveAllDoubts(next);

  pushStudentDoubtNotification({
    doubt: updated,
    title: `Doubt Resolved & Closed #${updated.referenceNo}`,
    message: `${teacher?.name || 'Faculty'} marked "${updated.title}" as Closed.`
  });

  return updated;
}
