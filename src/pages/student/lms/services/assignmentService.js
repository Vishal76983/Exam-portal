import { ASSIGNMENTS } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, apiPost, demoDelay } from './apiClient';
import { formatFileSize } from '../utils/formatters';

function getStoredAssignments() {
  const stored = loadFromStorage(STORAGE_KEYS.ASSIGNMENTS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.ASSIGNMENTS, ASSIGNMENTS);
    return ASSIGNMENTS;
  }
  return stored.map((item) => {
    if (item.questionFile) return item;
    const base = ASSIGNMENTS.find((a) => a.id === item.id);
    return base?.questionFile ? { ...item, questionFile: base.questionFile } : item;
  });
}

export const assignmentService = {
  async getAssignments(courseId = null) {
    if (!IS_DEMO_MODE) {
      return apiGet('/assignments', courseId ? { courseId } : undefined);
    }
    await demoDelay(240);
    const list = getStoredAssignments();
    return courseId ? list.filter((a) => a.courseId === courseId) : list;
  },

  async submitAssignment(assignmentId, { file, notes = '' }) {
    if (!IS_DEMO_MODE) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('notes', notes);
      return apiPost(`/assignments/${assignmentId}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    await demoDelay(450);
    const list = getStoredAssignments();
    const idx = list.findIndex((a) => a.id === assignmentId);
    if (idx === -1) throw new Error('Assignment not found.');

    const target = list[idx];
    if (target.status === 'Evaluated') {
      throw new Error('This assignment has already been evaluated.');
    }
    if (target.status === 'Submitted' && !target.allowResubmission) {
      throw new Error('Resubmission is not permitted for this assignment.');
    }

    const newSubmission = {
      version: (target.submissions?.length || 0) + 1,
      fileName: file.name,
      fileSize: formatFileSize(file.size),
      submittedAt: new Date().toISOString(),
      notes: notes.trim(),
    };

    const updated = {
      ...target,
      status: 'Submitted',
      submissions: [newSubmission, ...(target.submissions || [])],
    };

    const nextList = [...list];
    nextList[idx] = updated;
    saveToStorage(STORAGE_KEYS.ASSIGNMENTS, nextList);
    return updated;
  },
};
