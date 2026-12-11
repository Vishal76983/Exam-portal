/**
 * Shared read/query helpers for Admin Panel modules.
 */
import { AdminERPService } from '../services/adminErpService.js';

export function findCourse(state, courseId) {
  return (state.erpCourses || []).find((c) => c.courseId === courseId);
}

export function findSubject(state, subjectId) {
  for (const crs of state.erpCourses || []) {
    const match = (crs.subjects || []).find((s) => s.id === subjectId);
    if (match) {
      return {
        ...match,
        courseId: crs.courseId,
        courseName: crs.name,
        batch: crs.batch
      };
    }
  }
  return null;
}

export function getExamAttendanceStats(state, exam) {
  const allStudents = AdminERPService.getAllStudents(state).filter(
    (s) => s.courseId === exam.courseId && s.batch === exam.batch
  );
  const attMap = state.examAttendance?.[exam.id] || {};
  const results = state.examResults?.[exam.id] || [];
  let submitted = 0;
  let inProgress = 0;
  let absent = 0;

  allStudents.forEach((stu) => {
    const st = attMap[stu.id]?.status || 'Not Started';
    if (st === 'Submitted') submitted += 1;
    else if (st === 'In Progress') inProgress += 1;
    else if (st === 'Absent') absent += 1;
  });

  return {
    total: allStudents.length,
    submitted,
    inProgress,
    appeared: submitted + inProgress,
    absent,
    evaluated: results.length
  };
}

export function getExamEffectiveStatus(state, exam, stuId) {
  const att = state.examAttendance?.[exam.id]?.[stuId];
  const attStatus = att?.status || 'Not Started';
  const hasMarks = (state.examResults?.[exam.id] || []).some(
    (r) =>
      r.studentId === stuId &&
      r.marks !== '' &&
      r.marks !== null &&
      r.marks !== undefined
  );
  if (attStatus === 'Submitted' && hasMarks) {
    return 'Evaluated';
  }
  return attStatus;
}
