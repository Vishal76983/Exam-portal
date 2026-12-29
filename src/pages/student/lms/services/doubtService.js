import { IS_DEMO_MODE, apiGet, apiPost, demoDelay } from './apiClient';
import {
  getAllDoubts,
  isDuplicateSubmission,
  pushTeacherDoubtNotification,
  resolveDoubtRouting,
  saveAllDoubts
} from '../../../../services/doubtSyncService.js';

export const doubtService = {
  async getDoubts() {
    if (!IS_DEMO_MODE) {
      return apiGet('/doubts');
    }
    await demoDelay(220);
    return getAllDoubts();
  },

  async createDoubt(payload, student) {
    const title = String(payload?.title || '').trim();
    const description = String(payload?.description || '').trim();
    if (!title || !description) {
      throw new Error('Please enter both a doubt title and question description.');
    }
    if (!IS_DEMO_MODE) {
      return apiPost('/doubts', payload);
    }
    const fingerprint = `create:${student?.studentId || student?.id || 'stu'}:${title.toLowerCase()}`;
    if (isDuplicateSubmission(fingerprint)) {
      throw new Error('This doubt was just submitted. Please wait a moment.');
    }
    await demoDelay(320);

    const list = getAllDoubts();
    const routing = resolveDoubtRouting(payload.courseId, payload.subjectName);
    const nowIso = new Date().toISOString();
    const refNo = `DBT-2026-${Math.floor(100 + Math.random() * 899)}`;

    const newDoubt = {
      id: `dbt-${Date.now()}`,
      referenceNo: refNo,
      studentId: student?.studentId || student?.id || 'STU2026001',
      studentName: student?.name || 'Student',
      title,
      courseId: payload.courseId,
      erpCourseId: routing.erpCourseId,
      courseName: routing.courseName,
      courseCode: routing.courseCode,
      batch: routing.batch,
      subjectId: routing.subjectId,
      subjectCode: routing.subjectCode,
      subjectName: payload.subjectName,
      topicName: payload.topicName || '',
      lectureTitle: payload.lectureTitle || payload.topicName || '',
      description,
      attachmentName: payload.attachmentName || null,
      assignedTeacherId: routing.assignedTeacherId,
      assignedTeacherName: routing.assignedTeacherName,
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      messages: [
        {
          id: `m-${Date.now()}`,
          senderRole: 'STUDENT',
          senderId: student?.studentId || student?.id || 'STU2026001',
          senderName: student?.name || 'Student',
          timestamp: nowIso,
          body: description,
        },
      ],
    };

    const next = [newDoubt, ...list];
    saveAllDoubts(next);

    if (routing.assignedTeacherId) {
      pushTeacherDoubtNotification({
        teacherId: routing.assignedTeacherId,
        doubt: newDoubt,
        title: `New Student Doubt #${refNo}`,
        message: `${newDoubt.studentName} asked "${title}" in ${routing.courseName}.`
      });
    }

    return newDoubt;
  },

  async addReply(doubtId, body, student) {
    const trimmed = String(body || '').trim();
    if (!trimmed) {
      throw new Error('Please enter a follow-up message before sending.');
    }
    if (!IS_DEMO_MODE) {
      return apiPost(`/doubts/${doubtId}/reply`, { body: trimmed });
    }
    await demoDelay(250);
    const list = getAllDoubts();
    const idx = list.findIndex((d) => d.id === doubtId);
    if (idx === -1) throw new Error('Doubt ticket not found.');

    const target = list[idx];
    const nowIso = new Date().toISOString();
    const wasClosed = target.status === 'Closed';
    const updated = {
      ...target,
      // Automatically reopen closed doubt if student sends a follow-up message
      status: wasClosed ? 'In Progress' : target.status,
      updatedAt: nowIso,
      messages: [
        ...(target.messages || []),
        {
          id: `m-${Date.now()}`,
          senderRole: 'STUDENT',
          senderId: student?.studentId || student?.id || target.studentId,
          senderName: student?.name || target.studentName || 'Student',
          timestamp: nowIso,
          body: trimmed,
        },
      ],
    };

    const next = [...list];
    next[idx] = updated;
    saveAllDoubts(next);

    if (updated.assignedTeacherId) {
      pushTeacherDoubtNotification({
        teacherId: updated.assignedTeacherId,
        doubt: updated,
        title: wasClosed
          ? `Doubt Reopened #${updated.referenceNo}`
          : `Student Follow-up #${updated.referenceNo}`,
        message: `${student?.name || 'Student'} replied on "${updated.title}".`
      });
    }

    return updated;
  },
};
