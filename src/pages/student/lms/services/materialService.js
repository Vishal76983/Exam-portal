import { STUDY_MATERIALS } from '../data/mockData';
import { IS_DEMO_MODE, apiGet, demoDelay } from './apiClient';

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
};
