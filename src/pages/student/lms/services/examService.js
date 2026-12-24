import { EXAMS, RESULTS, COURSES } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, apiPost, apiPut, demoDelay } from './apiClient';
import { calculateGrade } from '../utils/formatters';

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

export const examService = {
  async getExams() {
    if (!IS_DEMO_MODE) {
      return apiGet('/exams');
    }
    await demoDelay(230);
    return getStoredExams();
  },

  async getExamById(examId) {
    if (!IS_DEMO_MODE) {
      return apiGet(`/exams/${examId}`);
    }
    await demoDelay(200);
    const exams = getStoredExams();
    const exam = exams.find((e) => e.id === examId);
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
    const exams = getStoredExams();
    const idx = exams.findIndex((e) => e.id === examId);
    if (idx === -1) throw new Error('Examination not found.');
    const exam = exams[idx];

    if (exam.attemptsUsed >= exam.allowedAttempts) {
      throw new Error('Maximum allowed attempts reached. Duplicate submissions are blocked.');
    }

    // Evaluate objective questions automatically; give provisional score for descriptive if answered
    let obtained = 0;
    const questionBreakdown = [];
    const sectionTotals = {};

    (exam.questions || []).forEach((q, qIdx) => {
      const ans = answers[q.id];
      let score = 0;

      if (q.type === 'mcq' || q.type === 'true_false') {
        if (ans && ans === q.correctAnswer) score = q.marks;
      } else if (q.type === 'fill_blank') {
        if (
          ans &&
          typeof ans === 'string' &&
          ans.trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()
        ) {
          score = q.marks;
        }
      } else if (q.type === 'msq') {
        const selected = Array.isArray(ans) ? [...ans].sort() : [];
        const expected = Array.isArray(q.correctAnswer) ? [...q.correctAnswer].sort() : [];
        if (
          selected.length === expected.length &&
          selected.every((v, i) => v === expected[i])
        ) {
          score = q.marks;
        }
      } else if (q.type === 'descriptive') {
        if (ans && String(ans).trim().length >= 25) {
          score = Math.round(q.marks * 0.8);
        }
      }

      obtained += score;
      const secName = q.section || 'General';
      if (!sectionTotals[secName]) {
        sectionTotals[secName] = { name: secName, obtained: 0, max: 0 };
      }
      sectionTotals[secName].obtained += score;
      sectionTotals[secName].max += q.marks;

      questionBreakdown.push({
        qNo: `Q${qIdx + 1}`,
        topic: secName,
        obtained: score,
        max: q.marks,
      });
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

    // Clear draft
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
