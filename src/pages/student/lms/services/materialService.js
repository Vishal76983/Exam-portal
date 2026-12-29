import { STUDY_MATERIALS } from '../data/mockData';
import { IS_DEMO_MODE, apiGet, demoDelay } from './apiClient';
import { loadState } from '../../../../services/erpPortalService.js';
import { AUTH_SESSION_STORAGE_KEY } from '../../../../services/erpAuthService.js';
import { getMediaBlobUrl } from '../../../../services/videoMediaStore.js';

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

export const materialService = {
  async getMaterials(filters = {}) {
    if (!IS_DEMO_MODE) {
      return apiGet('/materials', filters);
    }
    await demoDelay(220);
    let items = [...STUDY_MATERIALS];
    if (filters.courseId && filters.courseId !== 'all') {
      items = items.filter((m) => m.courseId === filters.courseId);
    }
    if (filters.fileType && filters.fileType !== 'all') {
      items = items.filter((m) => m.fileType.toUpperCase() === filters.fileType.toUpperCase());
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.fileName.toLowerCase().includes(q)
      );
    }
    return items.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  },

  /**
   * Returns PUBLISHED faculty-uploaded lecture-wise study materials scoped strictly
   * to the logged-in ERP student's enrolled course & batch. Draft / unpublished
   * materials are NEVER returned.
   */
  async getFacultyLectureMaterials() {
    if (!IS_DEMO_MODE) {
      return apiGet('/materials/lecture-wise');
    }
    await demoDelay(160);
    const erpState = loadState();
    const erpStudent = getActiveErpStudent();
    const erpCourses = erpState.erpCourses || [];
    const erpLectures = erpState.lectures || [];

    const visibleMaterials = (erpState.materials || []).filter((mat) => {
      if (mat.status !== 'Published') return false;
      if (!erpStudent) return true;
      const studentBatch = String(erpStudent.batch || '').toUpperCase();
      const batches = Array.isArray(mat.batches)
        ? mat.batches.map((b) => String(b).toUpperCase())
        : [];
      const matchesBatch = batches.length === 0 || batches.includes(studentBatch);
      const matchesCourse = !mat.courseId || mat.courseId === erpStudent.courseId;
      return matchesCourse && matchesBatch;
    });

    const resolved = await Promise.all(
      visibleMaterials.map(async (mat) => {
        let url = mat.fileUrl || '';
        if (mat.mediaKey) {
          const blobUrl = await getMediaBlobUrl(mat.mediaKey);
          if (blobUrl) url = blobUrl;
        }
        const crs = erpCourses.find((c) => c.courseId === mat.courseId) || null;
        const sub =
          (crs?.subjects || []).find((s) => s.id === mat.subjectId) ||
          (erpState.subjects || []).find((s) => s.id === mat.subjectId) ||
          null;
        const lec = mat.lectureId
          ? erpLectures.find((l) => l.id === mat.lectureId) || null
          : null;
        return {
          ...mat,
          lectureId: mat.lectureId || null,
          materialScope: mat.lectureId ? 'lecture' : 'subject',
          courseName: crs?.name || mat.courseId || 'Course',
          courseCode: crs?.code || mat.courseId || '',
          subjectCode: sub?.code || '',
          subjectName: sub?.name || mat.subjectId || 'Subject',
          lectureTitle: lec ? lec.title || lec.topic : 'General Subject Material',
          lectureDate: lec?.date || '',
          resolvedUrl: url
        };
      })
    );

    return resolved.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  }
};
