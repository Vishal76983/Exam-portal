import { EXAMS, RESULTS, COURSES } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, apiPost, apiPut, demoDelay } from './apiClient';
import { calculateGrade } from '../utils/formatters';
import { loadState, saveState } from '../../../../services/erpPortalService.js';
import { AUTH_SESSION_STORAGE_KEY } from '../../../../services/erpAuthService.js';
import {
  computeDurationMinutes,
  evaluateExamResponses,
  stripAnswersForStudent
} from '../../../../utils/examEvaluation.js';

function getActiveErpStudentId() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    if (parsed?.role === 'student' && parsed?.userId) {
      return String(parsed.userId).trim().toUpperCase();
    }
  } catch {
    // Ignore storage read errors.
  }
  return '';
}

function getStoredExams() {
  const stored = loadFromStorage(STORAGE_KEYS.EXAMS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.EXAMS, EXAMS);
    return EXAMS;
  }
  const defaultById = new Map(EXAMS.map((item) => [item.id, item]));
  const storedById = new Map(stored.map((item) => [item.id, item]));
  let changed = false;

  const updatedExisting = stored.map((item) => {
    const def = defaultById.get(item.id);
    if (def && !item.testFormat && def.testFormat) {
      changed = true;
      return { ...item, testFormat: def.testFormat };
    }
    return item;
  });

  const missingDefaults = EXAMS.filter((item) => !storedById.has(item.id));
  if (missingDefaults.length > 0 || changed) {
    const merged = [...missingDefaults, ...updatedExisting];
    saveToStorage(STORAGE_KEYS.EXAMS, merged);
    return merged;
  }
  return stored;
}

function getStoredResults() {
  const stored = loadFromStorage(STORAGE_KEYS.RESULTS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.RESULTS, RESULTS);
    return RESULTS;
  }
  return stored;
}

/**
 * Maps Admin-approved online ERP examinations relevant to the logged-in student
 * into the Student LMS exam format, strictly stripping ALL answer keys,
 * accepted alternatives, model answers, and evaluation guidelines.
 */
function getApprovedErpExamsForStudent() {
  const erpState = loadState();
  const activeId = getActiveErpStudentId();
  const erpStudent = activeId
    ? (erpState.students || []).find((s) => s.id.toUpperCase() === activeId)
    : null;

  return (erpState.erpExaminations || [])
    .filter((ex) => {
      if (ex.approvalStatus !== 'Approved' || ex.status === 'Cancelled') return false;
      if (!Array.isArray(ex.questions) || ex.questions.length === 0) return false;
      if (erpStudent) {
        return (
          ex.courseId === erpStudent.courseId &&
          ex.batch.toUpperCase() === erpStudent.batch.toUpperCase()
        );
      }
      return true;
    })
    .map((ex) => {
      const course = (erpState.erpCourses || []).find(
        (c) => c.courseId === ex.courseId
      );
      const subject = (course?.subjects || []).find((s) => s.id === ex.subjectId);
      const attKey = activeId || 'DEMO';
      const att = erpState.examAttendance?.[ex.id]?.[attKey] || null;
      const attStatus = att?.status || 'Not Started';

      const startDt = new Date(`${ex.date}T${ex.startTime || '00:00'}:00`);
      const endDt = new Date(`${ex.date}T${ex.endTime || '23:59'}:00`);
      const now = new Date();
      const retestAllowed =
        Array.isArray(ex.retestStudents) &&
        ex.retestStudents.some((id) => id.toUpperCase() === attKey);

      let status = 'Available';
      if (att?.terminated) {
        status = 'Terminated';
      } else if (attStatus === 'Submitted') {
        status = 'Completed';
      } else if (attStatus === 'In Progress' || retestAllowed) {
        status = 'Available';
      } else if (!Number.isNaN(startDt.getTime()) && now < startDt) {
        status = 'Upcoming';
      } else if (!Number.isNaN(endDt.getTime()) && now <= endDt) {
        status = 'Available';
      } else if (ex.status === 'Completed') {
        status = 'Completed';
      }

      const durationMinutes =
        Number(ex.durationMinutes) ||
        computeDurationMinutes(ex.startTime, ex.endTime) ||
        60;

      return {
        id: ex.id,
        title: ex.name,
        courseId: ex.courseId,
        courseCode: course?.code || ex.courseId,
        courseTitle: course?.name || ex.courseId,
        subjectName: subject ? `${subject.code} – ${subject.name}` : ex.subjectCode || '',
        batch: ex.batch,
        date: ex.date,
        timeWindow: ex.time || `${ex.startTime || ''} – ${ex.endTime || ''}`,
        durationMinutes,
        maximumMarks: Number(ex.totalMarks) || 0,
        passingMarks: Number(ex.passingMarks) || 0,
        allowedAttempts: retestAllowed ? 2 : 1,
        attemptsUsed: attStatus === 'Submitted' ? 1 : 0,
        status,
        submittedAt: att?.submittedAt || att?.submissionTime || null,
        terminationReason: att?.terminationReason || null,
        publishResultImmediately: false,
        instructions: [
          ex.instructions || 'Follow standard StreamLine Tech online examination rules.',
          `Passing Marks: ${ex.passingMarks} / ${ex.totalMarks}.`,
          'Objective questions are evaluated automatically. Descriptive responses are evaluated manually by faculty and published after Admin approval.'
        ],
        // SECURITY: strip all correct answers, accepted alternatives, and model answers
        questions: stripAnswersForStudent(ex.questions),
        source: 'erp'
      };
    });
}

function getAllVisibleExams() {
  const legacy = getStoredExams().map((e) => ({
    ...e,
    questions: stripAnswersForStudent(e.questions)
  }));
  const erpExams = getApprovedErpExamsForStudent();
  const seen = new Set(erpExams.map((e) => e.id));
  return [...erpExams, ...legacy.filter((e) => !seen.has(e.id))];
}

export const examService = {
  async getExams() {
    if (!IS_DEMO_MODE) {
      return apiGet('/exams');
    }
    await demoDelay(230);
    return getAllVisibleExams();
  },

  async getExamById(examId) {
    if (!IS_DEMO_MODE) {
      return apiGet(`/exams/${examId}`);
    }
    await demoDelay(200);
    const exam = getAllVisibleExams().find((e) => e.id === examId);
    if (!exam) throw new Error('Examination not found.');
    return exam;
  },

  async saveDraft(examId, draftState) {
    if (!IS_DEMO_MODE) {
      return apiPut(`/exams/${examId}/draft`, draftState);
    }
    const drafts = loadFromStorage(STORAGE_KEYS.EXAM_DRAFTS, {});
    const updated = { ...drafts, [examId]: draftState };
    saveToStorage(STORAGE_KEYS.EXAM_DRAFTS, updated);
    return draftState;
  },

  async getDraft(examId) {
    if (!IS_DEMO_MODE) {
      return apiGet(`/exams/${examId}/draft`);
    }
    const drafts = loadFromStorage(STORAGE_KEYS.EXAM_DRAFTS, {});
    return drafts[examId] || null;
  },

  async submitExam(examId, answers, options = {}) {
    const {
      terminated = false,
      terminationReason = null,
      proctoringLog = [],
    } = options || {};
    if (!IS_DEMO_MODE) {
      return apiPost(`/exams/${examId}/submit`, {
        answers,
        terminated,
        terminationReason,
        proctoringLog,
      });
    }
    await demoDelay(450);

    // 1. Handle authoritative ERP online examination submission
    const erpState = loadState();
    const erpExam = (erpState.erpExaminations || []).find(
      (e) => e.id === examId && e.approvalStatus === 'Approved'
    );
    if (erpExam) {
      const studentId = getActiveErpStudentId() || 'DEMO';
      erpState.examAttendance = erpState.examAttendance || {};
      erpState.examAttendance[erpExam.id] = erpState.examAttendance[erpExam.id] || {};
      const prevAtt = erpState.examAttendance[erpExam.id][studentId];
      const retestAllowed =
        Array.isArray(erpExam.retestStudents) &&
        erpExam.retestStudents.some((id) => id.toUpperCase() === studentId);
      if (prevAtt?.status === 'Submitted' && !retestAllowed) {
        throw new Error('Maximum allowed attempts reached. Duplicate submissions are blocked.');
      }

      // Evaluate objective questions against authoritative answer keys (NEVER sent to Student UI)
      const evalResult = evaluateExamResponses(erpExam.questions || [], answers || {});
      const nowIso = new Date().toISOString();
      const nowTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });

      erpState.examAttendance[erpExam.id][studentId] = {
        studentId,
        examId: erpExam.id,
        status: 'Submitted',
        startTime: prevAtt?.startTime || nowTime,
        submissionTime: nowTime,
        submittedAt: nowIso,
        answers: answers || {},
        objectiveScore: evalResult.objectiveScore,
        objectiveMax: evalResult.objectiveMax,
        descriptiveMax: evalResult.descriptiveMax,
        hasDescriptive: evalResult.hasDescriptive,
        autoBreakdown: evalResult.breakdown,
        answerNotes: evalResult.hasDescriptive
          ? `Objective auto-graded: ${evalResult.objectiveScore}/${evalResult.objectiveMax}. Descriptive pending manual evaluation.`
          : `Auto-graded online score: ${evalResult.objectiveScore}/${evalResult.totalMax}.`,
        terminated: Boolean(terminated),
        terminationReason: terminationReason || null,
        proctoringLog
      };

      // Pre-populate objective-only provisional marks in Teacher Results (resultStatus stays Draft until Teacher submits & Admin publishes!)
      if (!terminated && !evalResult.hasDescriptive) {
        erpState.examResults = erpState.examResults || {};
        const list = Array.isArray(erpState.examResults[erpExam.id])
          ? erpState.examResults[erpExam.id]
          : [];
        const existingIdx = list.findIndex((r) => r.studentId === studentId);
        const rec = {
          studentId,
          marks: evalResult.objectiveScore,
          objectiveMarks: evalResult.objectiveScore,
          descriptiveMarks: null,
          remarks: 'Auto-evaluated objective online examination.'
        };
        if (existingIdx >= 0) list[existingIdx] = rec;
        else list.push(rec);
        erpState.examResults[erpExam.id] = list;
      }

      saveState(erpState);

      // Clear draft
      const drafts = loadFromStorage(STORAGE_KEYS.EXAM_DRAFTS, {});
      delete drafts[examId];
      saveToStorage(STORAGE_KEYS.EXAM_DRAFTS, drafts);

      return {
        exam: {
          ...erpExam,
          title: erpExam.name,
          attemptsUsed: 1,
          status: terminated ? 'Terminated' : 'Completed',
          submittedAt: nowIso,
          ...(terminationReason ? { terminationReason } : {}),
          ...(proctoringLog?.length ? { proctoringLog } : {})
        },
        result: null,
        published: false,
        terminated,
        terminationReason,
        proctoringLog
      };
    }

    // 2. Fallback: existing standalone LMS mock examination submission
    const exams = getStoredExams();
    const idx = exams.findIndex((e) => e.id === examId);
    if (idx === -1) throw new Error('Examination not found.');
    const exam = exams[idx];

    if (exam.attemptsUsed >= exam.allowedAttempts) {
      throw new Error('Maximum allowed attempts reached. Duplicate submissions are blocked.');
    }

    const evalResult = evaluateExamResponses(exam.questions || [], answers || {});
    let obtained = evalResult.objectiveScore;
    const sectionTotals = {};
    const questionBreakdown = evalResult.breakdown.map((item) => {
      let score = item.obtained ?? 0;
      if (item.type === 'descriptive' && String(item.studentAnswer || '').trim().length >= 25) {
        score = Math.round(item.max * 0.8);
        obtained += score;
      }
      const secName = item.section || 'General';
      if (!sectionTotals[secName]) {
        sectionTotals[secName] = { name: secName, obtained: 0, max: 0 };
      }
      sectionTotals[secName].obtained += score;
      sectionTotals[secName].max += item.max;
      return { qNo: item.qNo, topic: secName, obtained: score, max: item.max };
    });

    const percentage =
      exam.maximumMarks > 0 ? Math.round((obtained / exam.maximumMarks) * 100) : 0;
    const grade = calculateGrade(percentage);
    const passStatus = percentage >= 40 ? 'Pass' : 'Fail';

    const updatedExam = {
      ...exam,
      attemptsUsed: exam.attemptsUsed + 1,
      status: terminated ? 'Terminated' : 'Completed',
      submittedAt: new Date().toISOString(),
      ...(terminationReason ? { terminationReason } : {}),
      ...(proctoringLog?.length ? { proctoringLog } : {}),
    };
    const nextExams = [...exams];
    nextExams[idx] = updatedExam;
    saveToStorage(STORAGE_KEYS.EXAMS, nextExams);

    const drafts = loadFromStorage(STORAGE_KEYS.EXAM_DRAFTS, {});
    delete drafts[examId];
    saveToStorage(STORAGE_KEYS.EXAM_DRAFTS, drafts);

    const course = COURSES.find((c) => c.id === exam.courseId);
    const resultRecord = {
      id: `res-${Date.now()}`,
      examId: exam.id,
      examName: exam.title,
      courseId: exam.courseId,
      courseName: course?.title || 'Course Examination',
      examDate: new Date().toISOString().split('T')[0],
      publishedDate:
        !terminated && exam.publishResultImmediately
          ? new Date().toISOString().split('T')[0]
          : null,
      isPublished: !terminated && Boolean(exam.publishResultImmediately),
      marksObtained: obtained,
      maximumMarks: exam.maximumMarks,
      percentage,
      grade,
      status: passStatus,
      feedback: terminated
        ? `Examination terminated by proctoring (${terminationReason || 'rule violation'}).`
        : exam.publishResultImmediately
          ? 'Auto-graded examination completed. Review section-wise performance below.'
          : 'Submission recorded. Result pending faculty evaluation & publication.',
      ...(terminationReason ? { terminationReason } : {}),
      sections: Object.values(sectionTotals),
      questionBreakdown,
    };

    const results = getStoredResults();
    saveToStorage(STORAGE_KEYS.RESULTS, [resultRecord, ...results]);

    return {
      exam: updatedExam,
      result: resultRecord,
      published: !terminated && Boolean(exam.publishResultImmediately),
      terminated,
      terminationReason,
      proctoringLog,
    };
  },
};
