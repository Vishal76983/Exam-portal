import { VIVAS } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, demoDelay } from './apiClient';
import { loadState } from '../../../../services/erpPortalService.js';
import { AUTH_SESSION_STORAGE_KEY } from '../../../../services/erpAuthService.js';
import {
  isStudentMatchedToSession,
  normalizeInstructionsList
} from '../../../../utils/sessionHelpers.js';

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

function getStoredVivas() {
  const stored = loadFromStorage(STORAGE_KEYS.VIVAS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.VIVAS, VIVAS);
    return VIVAS;
  }
  return stored;
}

function getErpVivasForStudent() {
  const erpState = loadState();
  const erpStudent = getActiveErpStudent();
  return (erpState.vivaSessions || [])
    .filter((v) => (erpStudent ? isStudentMatchedToSession(v, erpStudent) : true))
    .map((v) => {
      const course = (erpState.erpCourses || []).find((c) => c.courseId === v.courseId);
      const slot = erpStudent
        ? (v.studentSlots || []).find(
            (s) => String(s.studentId || '').toUpperCase() === erpStudent.id.toUpperCase()
          )
        : (v.studentSlots || []).find((s) => s.marks !== null && s.marks !== undefined) ||
          (v.studentSlots || [])[0];

      // Strictly hide viva marks & feedback until Admin sets resultStatus to 'Published'
      const isScorePublished = v.resultStatus === 'Published';
      const displayStatus =
        v.status === 'Scheduled'
          ? 'Upcoming'
          : v.status === 'Live'
          ? 'Live'
          : v.status === 'Cancelled'
          ? 'Cancelled'
          : 'Completed';

      return {
        id: v.id,
        title: v.title,
        courseId: v.courseId,
        courseName: course?.name || v.courseId,
        batch: v.batch,
        scheduledAt: `${v.date}T${slot?.slotTime || v.startTime || '10:00'}:00`,
        durationMinutes: Number(v.durationMinutes) || 20,
        examinerName: v.examinerName || erpState.teacher?.name || 'Faculty',
        examinerRole: v.examinerRole || 'Examiner',
        topics: v.topics || '',
        description: v.description || '',
        status: displayStatus,
        meetingPlatform: v.meetingPlatform || 'Jitsi Meet',
        sessionLink: displayStatus === 'Cancelled' ? null : v.meetingLink || null,
        instructions: normalizeInstructionsList(v.instructions),
        isScorePublished,
        marksObtained: isScorePublished ? slot?.marks ?? null : null,
        maximumMarks: Number(v.maximumMarks) || 25,
        feedback: isScorePublished ? slot?.feedback || null : null,
        resultStatus: v.resultStatus || 'Draft',
        source: 'erp'
      };
    });
}

export const vivaService = {
  async getVivas() {
    if (!IS_DEMO_MODE) {
      return apiGet('/vivas');
    }
    await demoDelay(220);
    const erpVivas = getErpVivasForStudent();
    if (erpVivas.length > 0) {
      return erpVivas;
    }
    return getStoredVivas().map((v) => ({
      ...v,
      isScorePublished: v.status === 'Completed' && v.marksObtained !== null
    }));
  },
};
