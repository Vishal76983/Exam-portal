/**
 * Shared Online Examination Question Validation, Summary, Sanitization & Evaluation Helpers
 *
 * Used across TeacherExaminations, TeacherResults, AdminExamModals, and Student examService
 * so objective auto-grading, answer stripping, and marks totals stay consistent everywhere.
 */

export const QUESTION_TYPES = [
  { value: 'mcq', label: 'MCQ (Single Choice)' },
  { value: 'msq', label: 'Multiple Select (MSQ)' },
  { value: 'true_false', label: 'True / False' },
  { value: 'fill_blank', label: 'Fill in the Blanks' },
  { value: 'descriptive', label: 'Descriptive (Manual Grading)' }
];

export const OBJECTIVE_TYPES = new Set(['mcq', 'msq', 'true_false', 'fill_blank']);

export function isObjectiveQuestion(q) {
  return OBJECTIVE_TYPES.has(q?.type);
}

export function getQuestionTypeLabel(type) {
  return QUESTION_TYPES.find((t) => t.value === type)?.label || String(type || 'Question').toUpperCase();
}

export function createEmptyQuestion(type = 'mcq') {
  const id = `q-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
  if (type === 'true_false') {
    return {
      id,
      type: 'true_false',
      section: 'General',
      text: '',
      marks: 2,
      options: ['True', 'False'],
      correctAnswer: 'True'
    };
  }
  if (type === 'fill_blank') {
    return {
      id,
      type: 'fill_blank',
      section: 'General',
      text: '',
      marks: 2,
      correctAnswer: '',
      acceptedAnswers: [],
      placeholder: 'Type your answer...'
    };
  }
  if (type === 'msq') {
    return {
      id,
      type: 'msq',
      section: 'General',
      text: '',
      marks: 4,
      options: ['', '', '', ''],
      correctAnswer: [],
      allowPartialMarks: false
    };
  }
  if (type === 'descriptive') {
    return {
      id,
      type: 'descriptive',
      section: 'General',
      text: '',
      marks: 5,
      modelAnswer: '',
      evaluationGuidelines: '',
      placeholder: 'Write your detailed response here...'
    };
  }
  return {
    id,
    type: 'mcq',
    section: 'General',
    text: '',
    marks: 2,
    options: ['', '', '', ''],
    correctAnswer: ''
  };
}

export function computeDurationMinutes(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : 0;
}

export function formatDurationLabel(minutes) {
  if (!minutes || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs} hr ${mins} min`;
  if (hrs > 0) return `${hrs} hr`;
  return `${mins} min`;
}

export function computeExamSummary(questions = [], startTime = '', endTime = '') {
  const list = Array.isArray(questions) ? questions : [];
  const totalQuestions = list.length;
  const objectiveCount = list.filter(isObjectiveQuestion).length;
  const descriptiveCount = list.filter((q) => q.type === 'descriptive').length;
  const totalMarks = list.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const durationMinutes = computeDurationMinutes(startTime, endTime);

  return {
    totalQuestions,
    objectiveCount,
    descriptiveCount,
    totalMarks,
    durationMinutes,
    durationLabel: formatDurationLabel(durationMinutes)
  };
}

export function validateQuestion(q) {
  if (!q || !String(q.text || '').trim()) {
    return 'Question text is required.';
  }
  const marks = Number(q.marks);
  if (Number.isNaN(marks) || marks <= 0) {
    return 'Marks must be greater than 0.';
  }
  if (q.type === 'mcq') {
    const cleanOpts = (q.options || []).map((o) => String(o || '').trim()).filter(Boolean);
    if (cleanOpts.length < 4) {
      return 'MCQ questions require at least 4 non-empty options.';
    }
    if (!q.correctAnswer || !cleanOpts.includes(String(q.correctAnswer).trim())) {
      return 'Please select exactly one valid correct answer for MCQ.';
    }
  } else if (q.type === 'msq') {
    const cleanOpts = (q.options || []).map((o) => String(o || '').trim()).filter(Boolean);
    if (cleanOpts.length < 2) {
      return 'Multiple Select questions require at least 2 non-empty options.';
    }
    const selected = Array.isArray(q.correctAnswer)
      ? q.correctAnswer.map((a) => String(a || '').trim()).filter((a) => cleanOpts.includes(a))
      : [];
    if (selected.length === 0) {
      return 'Please select at least one correct answer for Multiple Select.';
    }
  } else if (q.type === 'true_false') {
    if (q.correctAnswer !== 'True' && q.correctAnswer !== 'False') {
      return 'Please select True or False as the correct answer.';
    }
  } else if (q.type === 'fill_blank') {
    if (!String(q.correctAnswer || '').trim()) {
      return 'Please enter the correct answer for Fill in the Blanks.';
    }
  }
  return '';
}

export function validateExamQuestions(questions = [], passingMarks = 0) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return 'Please add at least one question to the online examination before submitting.';
  }
  for (let i = 0; i < questions.length; i += 1) {
    const err = validateQuestion(questions[i]);
    if (err) {
      return `Question ${i + 1}: ${err}`;
    }
  }
  const total = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  if (total <= 0) {
    return 'Total examination marks must be greater than 0.';
  }
  if (Number(passingMarks) < 1 || Number(passingMarks) > total) {
    return `Passing marks must be between 1 and total marks (${total}).`;
  }
  return '';
}

const ASSIGNMENT_ASSESSMENT_TYPES = new Set([
  'assignment',
  'homework',
  'assignment_submission',
  'project_submission'
]);

/**
 * Returns true when a record belongs structurally to Assignment Management.
 * Uses explicit ID prefix, cross-check set, and classification fields —
 * NEVER guesses by title or keywords.
 */
export function isAssignmentRecord(record, assignmentIdSet = new Set()) {
  if (!record || typeof record !== 'object') return false;
  const id = String(record.id || '').trim().toUpperCase();
  if (id.startsWith('ASG-')) return true;
  if (assignmentIdSet && id && assignmentIdSet.has(id)) return true;
  if (record.isAssignment === true) return true;
  const moduleType = String(record.moduleType || '').trim().toLowerCase();
  if (moduleType === 'assignment') return true;
  const assessmentType = String(record.assessmentType || '').trim().toLowerCase();
  if (ASSIGNMENT_ASSESSMENT_TYPES.has(assessmentType)) return true;
  const entityType = String(record.entityType || '').trim().toLowerCase();
  if (entityType === 'assignment') return true;
  const sourceModule = String(record.sourceModule || '').trim().toLowerCase();
  if (sourceModule === 'assignment_management') return true;
  return false;
}

/**
 * Strict structural guard ensuring ONLY genuine online examination records from
 * Examination Management pass into Results & Grades dropdowns and evaluations.
 *
 * Uses `moduleType`, `assessmentType`, `entityType`, `sourceModule`, ID prefix,
 * and cross-checks against the Assignment Management ID set — NEVER guesses by
 * examination title/keywords.
 */
export function isOnlineExaminationRecord(record, assignmentIdSet = new Set()) {
  if (!record || typeof record !== 'object') return false;
  const id = String(record.id || '').trim().toUpperCase();
  if (!id) return false;
  if (isAssignmentRecord(record, assignmentIdSet)) return false;

  const moduleType = String(record.moduleType || '').trim().toLowerCase();
  if (moduleType && moduleType !== 'exam') return false;
  const assessmentType = String(record.assessmentType || '').trim().toLowerCase();
  if (assessmentType && assessmentType !== 'online_exam' && assessmentType !== 'exam') {
    return false;
  }
  const entityType = String(record.entityType || '').trim().toLowerCase();
  if (entityType && entityType !== 'examination') return false;
  const sourceModule = String(record.sourceModule || '').trim().toLowerCase();
  if (sourceModule && sourceModule !== 'examination_management') return false;

  if (!id.startsWith('EXM-') && entityType !== 'examination' && moduleType !== 'exam') {
    return false;
  }
  if (record.mode && String(record.mode).trim().toLowerCase() !== 'online') return false;
  return Array.isArray(record.questions) && record.questions.length > 0;
}

/**
 * Returns true only when an examination has at least one student attempt,
 * active/submitted online response, or existing evaluation result record.
 * Auto-generated `Not Started` / `Absent` placeholders alone do NOT qualify.
 */
export function hasExamAttemptsOrSubmissions(exam, state) {
  if (!exam || !exam.id || !state) return false;
  const attMap = state.examAttendance?.[exam.id];
  if (attMap && typeof attMap === 'object') {
    const hasAttempt = Object.values(attMap).some((rec) => {
      if (!rec || typeof rec !== 'object') return false;
      const status = String(rec.status || '').trim();
      if (status === 'Submitted' || status === 'In Progress') return true;
      if (rec.submittedAt || rec.submissionTime) return true;
      return (
        rec.answers &&
        typeof rec.answers === 'object' &&
        Object.keys(rec.answers).length > 0
      );
    });
    if (hasAttempt) return true;
  }
  const results = state.examResults?.[exam.id];
  if (Array.isArray(results) && results.some((r) => r && r.studentId)) {
    return true;
  }
  return false;
}

/**
 * Strips answer keys, accepted alternatives, model answers, and grading guidelines
 * so students NEVER receive correct answers during an examination attempt.
 */
export function stripAnswersForStudent(questions = []) {
  return (Array.isArray(questions) ? questions : []).map((q) => {
    const safe = {
      id: q.id,
      type: q.type,
      section: q.section || 'General',
      text: q.text,
      marks: Number(q.marks) || 0
    };
    if (q.type === 'mcq' || q.type === 'msq' || q.type === 'true_false') {
      safe.options = Array.isArray(q.options) ? [...q.options] : [];
    }
    if (q.type === 'fill_blank' || q.type === 'descriptive') {
      safe.placeholder = q.placeholder || (q.type === 'fill_blank' ? 'Type your answer...' : 'Write your detailed answer...');
    }
    return safe;
  });
}

/**
 * Validates a teacher-entered score (descriptive or Fill-in-the-Blanks override) against [0, maxMarks].
 */
export function validateQuestionScore(rawValue, maxMarks) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return { valid: true, empty: true, value: null, error: '' };
  }
  const num = Number(rawValue);
  const max = Number(maxMarks) || 0;
  if (Number.isNaN(num)) {
    return { valid: false, empty: false, value: null, error: 'Enter a valid numeric mark.' };
  }
  if (num < 0) {
    return { valid: false, empty: false, value: null, error: 'Marks cannot be negative.' };
  }
  if (num > max) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: `Marks cannot exceed maximum (${max}).`
    };
  }
  return { valid: true, empty: false, value: Math.round(num * 100) / 100, error: '' };
}

export const validateDescriptiveScore = validateQuestionScore;

/**
 * Evaluates all objective questions automatically against the authoritative question list.
 * Supports optional partial credit for MSQ ONLY when `q.allowPartialMarks === true`.
 * Fill in the Blanks is auto-evaluated by exact case-insensitive trimmed match against
 * `correctAnswer` and optional `acceptedAnswers`, with optional teacher override + feedback.
 * Descriptive questions remain pending manual faculty evaluation unless `descriptiveScores`
 * are supplied by the teacher. Reference answers & feedback stay strictly on the server/faculty side.
 */
export function evaluateExamResponses(
  questions = [],
  answers = {},
  descriptiveScores = {},
  descriptiveFeedback = {},
  objectiveOverrides = {},
  objectiveFeedback = {}
) {
  let objectiveScore = 0;
  let objectiveMax = 0;
  let descriptiveScore = 0;
  let descriptiveMax = 0;
  let hasDescriptive = false;
  let pendingDescriptiveCount = 0;
  let evaluatedDescriptiveCount = 0;

  const breakdown = (Array.isArray(questions) ? questions : []).map((q, idx) => {
    const marks = Number(q.marks) || 0;
    const rawAns = answers?.[q.id];
    const section = q.section || 'General';
    const isUnanswered =
      rawAns === undefined ||
      rawAns === null ||
      (Array.isArray(rawAns) ? rawAns.length === 0 : String(rawAns).trim() === '');

    if (q.type === 'descriptive') {
      hasDescriptive = true;
      descriptiveMax += marks;
      const manual = descriptiveScores?.[q.id];
      const hasManual = manual !== undefined && manual !== null && String(manual).trim() !== '';
      const parsed = hasManual ? Number(manual) : null;
      const isValidNumber = parsed !== null && !Number.isNaN(parsed);
      const score = isValidNumber ? Math.max(0, Math.min(marks, Math.round(parsed * 100) / 100)) : null;
      if (score !== null) {
        descriptiveScore += score;
        evaluatedDescriptiveCount += 1;
      } else {
        pendingDescriptiveCount += 1;
      }
      const feedback = String(descriptiveFeedback?.[q.id] || '').trim();
      return {
        qNo: `Q${idx + 1}`,
        questionId: q.id,
        type: q.type,
        section,
        topic: section,
        studentAnswer: rawAns || '',
        isUnanswered,
        modelAnswer: q.modelAnswer || '',
        evaluationGuidelines: q.evaluationGuidelines || '',
        feedback,
        marks,
        max: marks,
        obtained: score,
        status: score === null ? 'Pending Evaluation' : 'Evaluated',
        needsManualGrading: score === null
      };
    }

    objectiveMax += marks;
    let isCorrect = false;
    let isPartial = false;
    let autoScore = 0;

    if (!isUnanswered) {
      if (q.type === 'mcq' || q.type === 'true_false') {
        isCorrect = String(rawAns).trim() === String(q.correctAnswer).trim();
        autoScore = isCorrect ? marks : 0;
      } else if (q.type === 'fill_blank') {
        const candidate = String(rawAns).trim().toLowerCase();
        const accepted = [
          q.correctAnswer,
          ...(Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : [])
        ]
          .map((a) => String(a || '').trim().toLowerCase())
          .filter(Boolean);
        isCorrect = Boolean(candidate) && accepted.includes(candidate);
        autoScore = isCorrect ? marks : 0;
      } else if (q.type === 'msq') {
        const selected = Array.isArray(rawAns)
          ? [...new Set(rawAns.map((a) => String(a || '').trim()).filter(Boolean))].sort()
          : [];
        const expected = Array.isArray(q.correctAnswer)
          ? [...new Set(q.correctAnswer.map((a) => String(a || '').trim()).filter(Boolean))].sort()
          : [];
        const expectedSet = new Set(expected);
        const exactMatch =
          expected.length > 0 &&
          selected.length === expected.length &&
          selected.every((val, i) => val === expected[i]);

        if (exactMatch) {
          isCorrect = true;
          autoScore = marks;
        } else if (q.allowPartialMarks === true && expected.length > 0 && selected.length > 0) {
          const allSelectedCorrect = selected.every((val) => expectedSet.has(val));
          if (allSelectedCorrect) {
            isPartial = true;
            // Round partial credit to nearest 0.5 mark inside [0, marks]
            const rawPartial = (selected.length / expected.length) * marks;
            autoScore = Math.round(rawPartial * 2) / 2;
            autoScore = Math.max(0, Math.min(marks, autoScore));
          }
        }
      }
    }

    let autoStatus = 'Incorrect';
    if (isUnanswered) autoStatus = 'Unanswered';
    else if (isCorrect) autoStatus = 'Correct';
    else if (isPartial) autoStatus = 'Partial';

    // Support optional teacher mark override + feedback on Fill in the Blanks
    let score = autoScore;
    let isOverridden = false;
    let feedback = '';
    if (q.type === 'fill_blank') {
      const overrideRaw = objectiveOverrides?.[q.id];
      const hasOverride =
        overrideRaw !== undefined &&
        overrideRaw !== null &&
        String(overrideRaw).trim() !== '';
      if (hasOverride) {
        const parsedOverride = Number(overrideRaw);
        if (!Number.isNaN(parsedOverride)) {
          score = Math.max(0, Math.min(marks, Math.round(parsedOverride * 100) / 100));
          isOverridden = true;
        }
      }
      feedback = String(objectiveFeedback?.[q.id] || '').trim();
    }

    objectiveScore += score;

    return {
      qNo: `Q${idx + 1}`,
      questionId: q.id,
      type: q.type,
      section,
      topic: section,
      studentAnswer: rawAns ?? '',
      correctAnswer: q.correctAnswer,
      acceptedAnswers: q.acceptedAnswers || [],
      allowPartialMarks: q.type === 'msq' ? Boolean(q.allowPartialMarks) : false,
      marks,
      max: marks,
      autoScore,
      autoStatus,
      obtained: score,
      isCorrect,
      isPartial,
      isUnanswered,
      isOverridden,
      feedback,
      status: autoStatus,
      needsManualGrading: false
    };
  });

  const roundedObjective = Math.round(objectiveScore * 100) / 100;
  const roundedDescriptive = Math.round(descriptiveScore * 100) / 100;

  return {
    objectiveScore: roundedObjective,
    objectiveMax,
    descriptiveScore: roundedDescriptive,
    descriptiveMax,
    hasDescriptive,
    pendingDescriptiveCount,
    evaluatedDescriptiveCount,
    allDescriptiveEvaluated: hasDescriptive ? pendingDescriptiveCount === 0 : true,
    totalObtained: Math.round((roundedObjective + roundedDescriptive) * 100) / 100,
    totalMax: objectiveMax + descriptiveMax,
    breakdown
  };
}
