import { COURSES, INSTRUCTORS, LECTURES } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, demoDelay } from './apiClient';
import { INITIAL_LECTURE_PROGRESS } from '../data/mockData';

function computeCourseProgress(courseId, progressMap) {
  const courseLectures = LECTURES.filter((l) => l.courseId === courseId);
  const total = courseLectures.length;
  const completed = courseLectures.filter((l) => progressMap[l.id]?.completed).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {
    totalLectures: total,
    completedLectures: completed,
    pendingLectures: Math.max(0, total - completed),
    percentage,
  };
}

export const courseService = {
  async getEnrolledCourses(student) {
    if (!IS_DEMO_MODE) {
      return apiGet('/courses/enrolled');
    }
    await demoDelay(240);
    const enrolledIds = student?.enrolledCourseIds || COURSES.map((c) => c.id);
    const progressMap = loadFromStorage(
      STORAGE_KEYS.LECTURE_PROGRESS,
      INITIAL_LECTURE_PROGRESS
    );

    return COURSES.filter((c) => enrolledIds.includes(c.id)).map((course) => {
      const instructor = INSTRUCTORS.find((i) => i.id === course.instructorId);
      const stats = computeCourseProgress(course.id, progressMap);
      return {
        ...course,
        instructor,
        ...stats,
        computedStatus: stats.percentage === 100 ? 'Completed' : course.status,
      };
    });
  },

  async getCourseById(courseId, student) {
    if (!IS_DEMO_MODE) {
      return apiGet(`/courses/${courseId}`);
    }
    await demoDelay(220);
    const enrolledIds = student?.enrolledCourseIds || COURSES.map((c) => c.id);
    if (!enrolledIds.includes(courseId)) {
      throw new Error('You are not enrolled in this course.');
    }
    const course = COURSES.find((c) => c.id === courseId);
    if (!course) {
      throw new Error('Course not found.');
    }
    const progressMap = loadFromStorage(
      STORAGE_KEYS.LECTURE_PROGRESS,
      INITIAL_LECTURE_PROGRESS
    );
    const instructor = INSTRUCTORS.find((i) => i.id === course.instructorId);
    const stats = computeCourseProgress(course.id, progressMap);
    return {
      ...course,
      instructor,
      ...stats,
      computedStatus: stats.percentage === 100 ? 'Completed' : course.status,
    };
  },

  getInstructors() {
    return INSTRUCTORS;
  },
};
