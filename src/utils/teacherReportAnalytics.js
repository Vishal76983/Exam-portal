/**
 * Teacher Examination Analytics & Reports Engine
 *
 * Pure aggregation functions derived strictly from the teacher's assigned
 * Examination Management records, `examAttendance`, `examResults`, and rosters.
 *
 * Key rules enforced:
 * - Absent students are NEVER counted as Failed.
 * - Students with pending descriptive evaluation are NEVER treated as completed/finalized.
 * - Pass/Fail percentages are computed ONLY over finalized results (Approved / Published).
 * - Missing / unavailable metrics return `null` so the UI displays `N/A` or `Pending`, never misleading 0s.
 * - Teachers only see data for their assigned courses, subjects, and batches.
 */
import { calculateGrade, formatDate } from './formatters.js';
import {
  evaluateExamResponses,
  isOnlineExaminationRecord
} from './examEvaluation.js';

export const FINALIZED_RESULT_STATUSES = new Set(['Approved', 'Published']);

export function fmtMetric(value, suffix = '', fallback = 'N/A') {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  return `${value}${suffix}`;
}

export function round1(num) {
  return Math.round(num * 10) / 10;
}

export function round0(num) {
  return Math.round(num);
}

export function getDisplayResultStatus(exam) {
  return exam?.resultStatus || 'Draft';
}

export function getTeacherScopedExams(state) {
  const teacherId = state?.teacher?.erpId;
  const assignmentIdSet = new Set(
    (state?.assignments || []).map((a) => String(a.id || '').trim().toUpperCase())
  );
  return (state?.examinations || []).filter((ex) => {
    if (!isOnlineExaminationRecord(ex, assignmentIdSet)) return false;
    if (ex.moduleType && ex.moduleType !== 'exam') return false;
    if (ex.assignedTeacherId && teacherId && ex.assignedTeacherId !== teacherId) {
      return false;
    }
    return true;
  });
}

export function getTeacherScopedStudents(state, scopedExams = []) {
  const validCourseBatches = new Set(
    (state?.courses || []).map((c) => `${c.courseId}::${c.batch}`)
  );
  scopedExams.forEach((ex) => {
    if (ex.courseId && ex.batch) {
      validCourseBatches.add(`${ex.courseId}::${ex.batch}`);
    }
  });
  return (state?.students || []).filter((stu) => {
    if (validCourseBatches.size === 0) return true;
    return validCourseBatches.has(`${stu.courseId}::${stu.batch}`);
  });
}

export function evaluateStudentExamRecord(exam, stu, attRec, resultRec) {
  const questions = Array.isArray(exam?.questions) ? exam.questions : [];
  const totalMarks = Number(exam?.totalMarks) || 0;
  const passingMarks =
    Number(exam?.passingMarks) || Math.ceil(totalMarks * 0.4);
  const objMax = questions
    .filter((q) => q.type !== 'descriptive')
    .reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const descMax = questions
    .filter((q) => q.type === 'descriptive')
    .reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const hasDescriptive = descMax > 0;

  const rawAttStatus = attRec?.status || 'Not Started';
  const hasOnlineAnswers =
    Boolean(attRec?.answers) &&
    typeof attRec.answers === 'object' &&
    questions.length > 0;

  const resultStatus = getDisplayResultStatus(exam);
  const isFinalizedStatus = FINALIZED_RESULT_STATUSES.has(resultStatus);

  // Absent — NEVER counted as failed
  if (rawAttStatus === 'Absent') {
    return {
      studentId: stu.id,
      studentName: stu.name,
      courseId: exam.courseId,
      subjectId: exam.subjectId,
      batch: exam.batch,
      examId: exam.id,
      attStatus: 'Absent',
      isAbsent: true,
      isSubmitted: false,
      isIncomplete: false,
      isAppeared: false,
      hasOnlineAnswers: false,
      objectiveComplete: false,
      hasDescriptive,
      descriptivePending: false,
      descriptiveCompleted: false,
      isEvaluated: false,
      isPendingEvaluation: false,
      isFinalized: false,
      marks: null,
      totalMarks,
      percent: null,
      grade: '—',
      outcome: 'Absent',
      objectiveMarks: null,
      objectiveMax: objMax,
      descriptiveMarks: null,
      descriptiveMax: descMax,
      resultStatus
    };
  }

  // Not Started / In Progress — NEVER counted as failed
  if (rawAttStatus === 'Not Started' || rawAttStatus === 'In Progress') {
    return {
      studentId: stu.id,
      studentName: stu.name,
      courseId: exam.courseId,
      subjectId: exam.subjectId,
      batch: exam.batch,
      examId: exam.id,
      attStatus: rawAttStatus,
      isAbsent: false,
      isSubmitted: false,
      isIncomplete: true,
      isAppeared: rawAttStatus === 'In Progress',
      hasOnlineAnswers: false,
      objectiveComplete: false,
      hasDescriptive,
      descriptivePending: false,
      descriptiveCompleted: false,
      isEvaluated: false,
      isPendingEvaluation: false,
      isFinalized: false,
      marks: null,
      totalMarks,
      percent: null,
      grade: '—',
      outcome: rawAttStatus === 'In Progress' ? 'In Progress' : 'Not Submitted',
      objectiveMarks: null,
      objectiveMax: objMax,
      descriptiveMarks: null,
      descriptiveMax: descMax,
      resultStatus
    };
  }

  // Submitted attempt
  let autoEval = null;
  let objectiveComplete = false;
  let descriptivePending = false;
  let descriptiveCompleted = false;
  let objectiveMarks =
    resultRec?.objectiveMarks !== undefined && resultRec?.objectiveMarks !== null
      ? Number(resultRec.objectiveMarks)
      : null;
  let descriptiveMarks =
    resultRec?.descriptiveMarks !== undefined &&
    resultRec?.descriptiveMarks !== null
      ? Number(resultRec.descriptiveMarks)
      : null;

  if (hasOnlineAnswers) {
    autoEval = evaluateExamResponses(
      questions,
      attRec.answers,
      attRec.descriptiveScores || {},
      attRec.descriptiveFeedback || {},
      attRec.objectiveOverrides || {},
      attRec.objectiveFeedback || {}
    );
    objectiveComplete = objMax > 0;
    objectiveMarks = autoEval.objectiveScore;
    if (autoEval.hasDescriptive) {
      descriptivePending = autoEval.pendingDescriptiveCount > 0;
      descriptiveCompleted = autoEval.pendingDescriptiveCount === 0;
      descriptiveMarks = descriptivePending ? null : autoEval.descriptiveScore;
    }
  } else if (objectiveMarks !== null) {
    objectiveComplete = true;
  }

  const savedHasMarks =
    resultRec &&
    resultRec.marks !== null &&
    resultRec.marks !== undefined &&
    String(resultRec.marks).trim() !== '' &&
    !Number.isNaN(Number(resultRec.marks));

  // If online answers have ungraded descriptive questions, NEVER treat as evaluated/finalized
  if (hasOnlineAnswers && descriptivePending) {
    return {
      studentId: stu.id,
      studentName: stu.name,
      courseId: exam.courseId,
      subjectId: exam.subjectId,
      batch: exam.batch,
      examId: exam.id,
      attStatus: 'Submitted',
      isAbsent: false,
      isSubmitted: true,
      isIncomplete: false,
      isAppeared: true,
      hasOnlineAnswers: true,
      objectiveComplete,
      hasDescriptive: true,
      descriptivePending: true,
      descriptiveCompleted: false,
      isEvaluated: false,
      isPendingEvaluation: true,
      isFinalized: false,
      marks: null,
      totalMarks,
      percent: null,
      grade: '—',
      outcome: 'Pending Evaluation',
      objectiveMarks,
      objectiveMax: objMax,
      descriptiveMarks: null,
      descriptiveMax: descMax,
      resultStatus
    };
  }

  let finalMarks = null;
  if (savedHasMarks) {
    finalMarks = Number(resultRec.marks);
  } else if (autoEval && !descriptivePending) {
    finalMarks = autoEval.totalObtained;
  }

  if (finalMarks === null || totalMarks <= 0) {
    return {
      studentId: stu.id,
      studentName: stu.name,
      courseId: exam.courseId,
      subjectId: exam.subjectId,
      batch: exam.batch,
      examId: exam.id,
      attStatus: 'Submitted',
      isAbsent: false,
      isSubmitted: true,
      isIncomplete: false,
      isAppeared: true,
      hasOnlineAnswers,
      objectiveComplete: objectiveComplete || objMax === 0,
      hasDescriptive,
      descriptivePending: hasDescriptive && !descriptiveCompleted,
      descriptiveCompleted,
      isEvaluated: false,
      isPendingEvaluation: true,
      isFinalized: false,
      marks: null,
      totalMarks,
      percent: null,
      grade: '—',
      outcome: 'Pending Evaluation',
      objectiveMarks,
      objectiveMax: objMax,
      descriptiveMarks,
      descriptiveMax: descMax,
      resultStatus
    };
  }

  const calc = calculateGrade(finalMarks, totalMarks, passingMarks);
  const isFinalized = isFinalizedStatus;

  return {
    studentId: stu.id,
    studentName: stu.name,
    courseId: exam.courseId,
    subjectId: exam.subjectId,
    batch: exam.batch,
    examId: exam.id,
    attStatus: 'Submitted',
    isAbsent: false,
    isSubmitted: true,
    isIncomplete: false,
    isAppeared: true,
    hasOnlineAnswers,
    objectiveComplete: objectiveComplete || (objMax > 0 && finalMarks !== null),
    hasDescriptive,
    descriptivePending: false,
    descriptiveCompleted: hasDescriptive,
    isEvaluated: true,
    isPendingEvaluation: false,
    isFinalized,
    marks: round1(finalMarks),
    totalMarks,
    percent: calc.percent,
    grade: calc.grade,
    outcome: isFinalized ? calc.result : `${calc.result} (Unfinalized)`,
    passed: calc.passed,
    objectiveMarks: objectiveMarks !== null ? round1(objectiveMarks) : null,
    objectiveMax: objMax,
    descriptiveMarks: descriptiveMarks !== null ? round1(descriptiveMarks) : null,
    descriptiveMax: descMax,
    resultStatus
  };
}

export function buildReportsBundle(state, filters = {}) {
  const {
    academicSession = 'ALL',
    courseId = 'ALL',
    subjectId = 'ALL',
    batch = 'ALL',
    examId = 'ALL',
    dateFrom = '',
    dateTo = '',
    resultStatus = 'ALL'
  } = filters;

  const scopedExams = getTeacherScopedExams(state);
  const courses = state?.courses || [];
  const subjects = state?.subjects || [];
  const students = getTeacherScopedStudents(state, scopedExams);

  // Filter options derived strictly from teacher's scoped records
  const availableSessions = [
    ...new Set(
      scopedExams.map((e) => e.academicSession || '2026–27').filter(Boolean)
    )
  ];
  const availableCourses = courses.filter((c) =>
    scopedExams.some((e) => e.courseId === c.courseId)
  );
  const subjectsPool =
    courseId === 'ALL'
      ? scopedExams
      : scopedExams.filter((e) => e.courseId === courseId);
  const availableSubjects = subjects.filter((s) =>
    subjectsPool.some((e) => e.subjectId === s.id)
  );
  const availableBatches = [
    ...new Set(subjectsPool.map((e) => e.batch).filter(Boolean))
  ].sort();

  const examCandidates = scopedExams.filter((ex) => {
    if (
      academicSession !== 'ALL' &&
      (ex.academicSession || '2026–27') !== academicSession
    ) {
      return false;
    }
    if (courseId !== 'ALL' && ex.courseId !== courseId) return false;
    if (subjectId !== 'ALL' && ex.subjectId !== subjectId) return false;
    if (batch !== 'ALL' && ex.batch !== batch) return false;
    if (dateFrom && ex.date && ex.date < dateFrom) return false;
    if (dateTo && ex.date && ex.date > dateTo) return false;
    return true;
  });

  const filteredExams = examCandidates.filter((ex) => {
    if (examId !== 'ALL' && ex.id !== examId) return false;
    const status = getDisplayResultStatus(ex);
    if (resultStatus !== 'ALL') {
      if (resultStatus === 'PENDING_EVAL') {
        // Include exams with at least one pending student evaluation
        const roster = students.filter(
          (s) => s.courseId === ex.courseId && s.batch === ex.batch
        );
        const attMap = state.examAttendance?.[ex.id] || {};
        const resList = state.examResults?.[ex.id] || [];
        const hasPending = roster.some((stu) => {
          const rec = evaluateStudentExamRecord(
            ex,
            stu,
            attMap[stu.id],
            resList.find((r) => r.studentId === stu.id)
          );
          return rec.isPendingEvaluation;
        });
        if (!hasPending) return false;
      } else if (status !== resultStatus) {
        return false;
      }
    }
    return true;
  });

  // Evaluate every (exam, student) record once for consistent cross-tab numbers
  const allEntries = [];
  const examPerformanceRows = filteredExams
    .slice()
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
    .map((ex) => {
      const crs = courses.find((c) => c.courseId === ex.courseId);
      const sub = subjects.find((s) => s.id === ex.subjectId);
      const roster = students.filter(
        (s) => s.courseId === ex.courseId && s.batch === ex.batch
      );
      const attMap = state.examAttendance?.[ex.id] || {};
      const resList = state.examResults?.[ex.id] || [];

      const entries = roster.map((stu) => {
        const entry = evaluateStudentExamRecord(
          ex,
          stu,
          attMap[stu.id],
          resList.find((r) => r.studentId === stu.id)
        );
        allEntries.push({
          ...entry,
          examName: ex.name,
          examDate: ex.date,
          academicSession: ex.academicSession || '2026–27',
          courseName: crs?.name || ex.courseId,
          subjectCode: sub?.code || ex.subjectCode || '',
          subjectName: sub?.name || ex.subjectCode || ''
        });
        return entry;
      });

      const totalStudents = entries.length;
      const submitted = entries.filter((e) => e.isSubmitted).length;
      const appeared = entries.filter((e) => e.isAppeared).length;
      const absent = entries.filter((e) => e.isAbsent).length;
      const incomplete = entries.filter((e) => e.isIncomplete).length;
      const evaluatedEntries = entries.filter((e) => e.isEvaluated);
      const evaluated = evaluatedEntries.length;
      const pendingEval = entries.filter((e) => e.isPendingEvaluation).length;
      const objectiveCompleted = entries.filter(
        (e) => e.isSubmitted && e.objectiveComplete
      ).length;
      const descPending = entries.filter(
        (e) => e.isSubmitted && e.descriptivePending
      ).length;
      const descCompleted = entries.filter(
        (e) => e.isSubmitted && e.descriptiveCompleted
      ).length;

      const finalizedEntries = entries.filter((e) => e.isFinalized);
      const finalizedCount = finalizedEntries.length;
      const passedFinalized = finalizedEntries.filter((e) => e.passed).length;
      const failedFinalized = finalizedEntries.filter((e) => !e.passed).length;

      const marksArr = evaluatedEntries.map((e) => e.marks);
      const pctArr = evaluatedEntries.map((e) => e.percent);
      const avgMarks = marksArr.length
        ? round1(marksArr.reduce((a, b) => a + b, 0) / marksArr.length)
        : null;
      const avgPct = pctArr.length
        ? round0(pctArr.reduce((a, b) => a + b, 0) / pctArr.length)
        : null;
      const highestMarks = marksArr.length ? Math.max(...marksArr) : null;
      const lowestMarks = marksArr.length ? Math.min(...marksArr) : null;

      const objEntries = entries.filter(
        (e) => e.objectiveMarks !== null && e.objectiveMax > 0
      );
      const descEntries = entries.filter(
        (e) => e.descriptiveMarks !== null && e.descriptiveMax > 0
      );
      const avgObjective = objEntries.length
        ? round1(
            objEntries.reduce((a, b) => a + b.objectiveMarks, 0) /
              objEntries.length
          )
        : null;
      const objMax = entries[0]?.objectiveMax || 0;
      const avgDescriptive = descEntries.length
        ? round1(
            descEntries.reduce((a, b) => a + b.descriptiveMarks, 0) /
              descEntries.length
          )
        : null;
      const descMax = entries[0]?.descriptiveMax || 0;

      const passPct =
        finalizedCount > 0
          ? round0((passedFinalized / finalizedCount) * 100)
          : null;
      const failPct =
        finalizedCount > 0
          ? round0((failedFinalized / finalizedCount) * 100)
          : null;

      const rStatus = getDisplayResultStatus(ex);
      const evalProgressPct =
        submitted > 0 ? round0((evaluated / submitted) * 100) : null;

      return {
        examId: ex.id,
        examName: ex.name,
        shortName:
          ex.name.length > 26 ? `${ex.name.slice(0, 24)}…` : ex.name,
        date: ex.date,
        dateLabel: formatDate(ex.date),
        academicSession: ex.academicSession || '2026–27',
        courseId: ex.courseId,
        courseName: crs?.name || ex.courseId,
        subjectId: ex.subjectId,
        subjectCode: sub?.code || ex.subjectCode || '',
        subjectName: sub?.name || ex.subjectCode || '',
        batch: ex.batch,
        totalMarks: Number(ex.totalMarks) || 0,
        passingMarks: Number(ex.passingMarks) || 0,
        approvalStatus: ex.approvalStatus || 'Pending Admin Approval',
        resultStatus: rStatus,
        isFinalizedStatus: FINALIZED_RESULT_STATUSES.has(rStatus),
        awaitingAdminApproval: rStatus === 'Submitted for Approval',
        totalStudents,
        appeared,
        submitted,
        absent,
        incomplete,
        evaluated,
        pendingEval,
        objectiveCompleted,
        descPending,
        descCompleted,
        hasDescriptive: descMax > 0,
        finalizedCount,
        passedFinalized,
        failedFinalized,
        avgMarks,
        avgPct,
        highestMarks,
        lowestMarks,
        avgObjective,
        objMax,
        avgDescriptive,
        descMax,
        passPct,
        failPct,
        evalProgressPct
      };
    });

  // Top-level summary KPIs (strictly matching active filters)
  const evaluatedAll = allEntries.filter((e) => e.isEvaluated);
  const finalizedAll = allEntries.filter((e) => e.isFinalized);
  const finalizedPassedAll = finalizedAll.filter((e) => e.passed).length;
  const pendingEvaluations = allEntries.filter(
    (e) => e.isPendingEvaluation
  ).length;

  const summary = {
    totalExams: examPerformanceRows.length,
    totalStudentsEvaluated: evaluatedAll.length,
    overallPassPct:
      finalizedAll.length > 0
        ? round0((finalizedPassedAll / finalizedAll.length) * 100)
        : null,
    avgStudentScore: evaluatedAll.length
      ? round0(
          evaluatedAll.reduce((sum, e) => sum + e.percent, 0) /
            evaluatedAll.length
        )
      : null,
    pendingEvaluations,
    totalFinalized: finalizedAll.length,
    totalAbsent: allEntries.filter((e) => e.isAbsent).length
  };

  // Pass / Fail / Pending / Absent distribution
  const finalizedFailedAll = finalizedAll.filter((e) => !e.passed).length;
  const passFailDistribution = [
    { name: 'Passed (Finalized)', value: finalizedPassedAll, color: '#15803d' },
    { name: 'Failed (Finalized)', value: finalizedFailedAll, color: '#b91c1c' },
    {
      name: 'Unfinalized / Evaluated',
      value: Math.max(0, evaluatedAll.length - finalizedAll.length),
      color: '#3478c8'
    },
    { name: 'Pending Evaluation', value: pendingEvaluations, color: '#d97706' },
    { name: 'Absent', value: summary.totalAbsent, color: '#64748b' }
  ].filter((d) => d.value > 0);

  // Subject-wise Performance (Tab C)
  const subjectGroups = new Map();
  allEntries.forEach((e) => {
    const key = e.subjectId || e.subjectCode || 'UNKNOWN';
    if (!subjectGroups.has(key)) {
      subjectGroups.set(key, {
        subjectId: e.subjectId,
        subjectCode: e.subjectCode,
        subjectName: e.subjectName,
        courseName: e.courseName,
        examIds: new Set(),
        entries: []
      });
    }
    const g = subjectGroups.get(key);
    g.examIds.add(e.examId);
    g.entries.push(e);
  });

  const subjectPerformanceRows = [...subjectGroups.values()].map((g) => {
    const evalList = g.entries.filter((e) => e.isEvaluated);
    const finList = g.entries.filter((e) => e.isFinalized);
    const passed = finList.filter((e) => e.passed).length;
    const failed = finList.filter((e) => !e.passed).length;

    const avgPct = evalList.length
      ? round0(evalList.reduce((s, e) => s + e.percent, 0) / evalList.length)
      : null;
    const highestPct = evalList.length
      ? Math.max(...evalList.map((e) => e.percent))
      : null;
    const lowestPct = evalList.length
      ? Math.min(...evalList.map((e) => e.percent))
      : null;

    const objList = g.entries.filter(
      (e) => e.objectiveMarks !== null && e.objectiveMax > 0
    );
    const descList = g.entries.filter(
      (e) => e.descriptiveMarks !== null && e.descriptiveMax > 0
    );
    const objectivePct = objList.length
      ? round0(
          (objList.reduce((s, e) => s + e.objectiveMarks / e.objectiveMax, 0) /
            objList.length) *
            100
        )
      : null;
    const descriptivePct = descList.length
      ? round0(
          (descList.reduce(
            (s, e) => s + e.descriptiveMarks / e.descriptiveMax,
            0
          ) /
            descList.length) *
            100
        )
      : null;

    const passPct =
      finList.length > 0 ? round0((passed / finList.length) * 100) : null;
    const failPct =
      finList.length > 0 ? round0((failed / finList.length) * 100) : null;

    let weakArea = null;
    if (avgPct !== null && avgPct < 55) weakArea = 'Low Overall Score';
    else if (failPct !== null && failPct >= 40) weakArea = 'High Failure Rate';
    else if (
      objectivePct !== null &&
      descriptivePct !== null &&
      Math.abs(objectivePct - descriptivePct) >= 20
    ) {
      weakArea =
        objectivePct < descriptivePct
          ? 'Weak in Objective Questions'
          : 'Weak in Descriptive Questions';
    }

    return {
      subjectId: g.subjectId,
      subjectCode: g.subjectCode,
      subjectName: g.subjectName,
      courseName: g.courseName,
      examsCount: g.examIds.size,
      evaluatedCount: evalList.length,
      finalizedCount: finList.length,
      avgPct,
      highestPct,
      lowestPct,
      passPct,
      failPct,
      objectivePct,
      descriptivePct,
      weakArea
    };
  });

  // Batch-wise Performance (Tab D)
  const batchGroups = new Map();
  allEntries.forEach((e) => {
    const key = e.batch || 'Unassigned';
    if (!batchGroups.has(key)) {
      batchGroups.set(key, {
        batch: key,
        courseNames: new Set(),
        studentIds: new Set(),
        examIds: new Set(),
        entries: []
      });
    }
    const g = batchGroups.get(key);
    g.courseNames.add(e.courseName);
    g.studentIds.add(e.studentId);
    g.examIds.add(e.examId);
    g.entries.push(e);
  });

  const batchPerformanceRows = [...batchGroups.values()]
    .sort((a, b) => a.batch.localeCompare(b.batch))
    .map((g) => {
      const evalList = g.entries.filter((e) => e.isEvaluated);
      const finList = g.entries.filter((e) => e.isFinalized);
      const passed = finList.filter((e) => e.passed).length;
      const failed = finList.filter((e) => !e.passed).length;
      const appeared = g.entries.filter((e) => e.isAppeared).length;
      const absent = g.entries.filter((e) => e.isAbsent).length;

      return {
        batch: g.batch,
        courses: [...g.courseNames].join(', '),
        examsCount: g.examIds.size,
        totalStudents: g.studentIds.size,
        appeared,
        absent,
        evaluated: evalList.length,
        finalizedCount: finList.length,
        passed,
        failed,
        avgPct: evalList.length
          ? round0(evalList.reduce((s, e) => s + e.percent, 0) / evalList.length)
          : null,
        passPct:
          finList.length > 0 ? round0((passed / finList.length) * 100) : null
      };
    });

  // Eligible students for Student Progress selector (filtered by course/batch if selected)
  const progressStudents = students
    .filter((stu) => {
      if (courseId !== 'ALL' && stu.courseId !== courseId) return false;
      if (batch !== 'ALL' && stu.batch !== batch) return false;
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  // Highlight students needing attention across filtered exams
  const attentionStudents = progressStudents
    .map((stu) => {
      const stuEntries = allEntries.filter(
        (e) => e.studentId === stu.id && e.isEvaluated
      );
      if (!stuEntries.length) return null;
      const avg = round0(
        stuEntries.reduce((s, e) => s + e.percent, 0) / stuEntries.length
      );
      const finalizedFails = stuEntries.filter(
        (e) => e.isFinalized && !e.passed
      ).length;
      const needsAttention = avg < 50 || finalizedFails > 0;
      if (!needsAttention) return null;
      return {
        studentId: stu.id,
        studentName: stu.name,
        avgPct: avg,
        failedCount: finalizedFails,
        examsEvaluated: stuEntries.length
      };
    })
    .filter(Boolean);

  return {
    availableSessions,
    availableCourses,
    availableSubjects,
    availableBatches,
    examCandidates,
    filteredExams,
    allEntries,
    summary,
    passFailDistribution,
    examPerformanceRows,
    subjectPerformanceRows,
    batchPerformanceRows,
    attendanceEvaluationRows: examPerformanceRows,
    progressStudents,
    attentionStudents
  };
}

export function buildStudentProgressData(bundle, studentId) {
  if (!bundle || !studentId) {
    return {
      rows: [],
      chartData: [],
      summary: {
        totalAttempts: 0,
        evaluated: 0,
        avgPct: null,
        passed: 0,
        failed: 0,
        trendLabel: 'No Data',
        trendDelta: null,
        needsAttention: false
      }
    };
  }

  const rows = bundle.allEntries
    .filter((e) => e.studentId === studentId)
    .sort((a, b) => String(a.examDate || '').localeCompare(String(b.examDate || '')));

  const evalRows = rows.filter((r) => r.isEvaluated);
  let prevPct = null;
  const enrichedRows = rows.map((r) => {
    let delta = null;
    if (r.isEvaluated && prevPct !== null) {
      delta = r.percent - prevPct;
    }
    if (r.isEvaluated) prevPct = r.percent;
    return {
      ...r,
      dateLabel: formatDate(r.examDate),
      delta
    };
  });

  const chartData = evalRows.map((r) => ({
    label: `${r.subjectCode || r.examId} (${formatDate(r.examDate)})`,
    examName: r.examName,
    percent: r.percent,
    marks: `${r.marks}/${r.totalMarks}`,
    resultStatus: r.resultStatus
  }));

  let trendDelta = null;
  let trendLabel = 'Insufficient Data';
  if (evalRows.length >= 2) {
    trendDelta = evalRows[evalRows.length - 1].percent - evalRows[0].percent;
    if (trendDelta > 3) trendLabel = `Improving (+${trendDelta}%)`;
    else if (trendDelta < -3) trendLabel = `Declining (${trendDelta}%)`;
    else trendLabel = 'Steady';
  } else if (evalRows.length === 1) {
    trendLabel = 'Single Exam';
  }

  const finalized = evalRows.filter((r) => r.isFinalized);
  const passed = finalized.filter((r) => r.passed).length;
  const failed = finalized.filter((r) => !r.passed).length;
  const avgPct = evalRows.length
    ? round0(evalRows.reduce((s, r) => s + r.percent, 0) / evalRows.length)
    : null;
  const needsAttention =
    (avgPct !== null && avgPct < 50) || failed > 0 || (trendDelta !== null && trendDelta <= -10);

  return {
    rows: enrichedRows,
    chartData,
    summary: {
      totalAttempts: rows.filter((r) => r.isAppeared || r.isAbsent).length,
      evaluated: evalRows.length,
      avgPct,
      passed,
      failed,
      trendLabel,
      trendDelta,
      needsAttention
    }
  };
}

export function getReportExportPayload(tab, bundle, studentProgress, selectedStudent) {
  if (tab === 'EXAMINATIONS') {
    return {
      title: 'Examination Performance Report',
      filename: 'teacher-examination-performance-report.csv',
      headers: [
        'Examination',
        'Course',
        'Subject',
        'Batch',
        'Date',
        'Result Status',
        'Total Students',
        'Appeared',
        'Absent',
        'Evaluated',
        'Avg Marks',
        'Highest',
        'Lowest',
        'Objective Avg',
        'Descriptive Avg',
        'Pass % (Finalized)',
        'Fail % (Finalized)'
      ],
      rows: bundle.examPerformanceRows.map((r) => [
        r.examName,
        r.courseName,
        `${r.subjectCode} - ${r.subjectName}`,
        r.batch,
        r.dateLabel,
        r.resultStatus,
        r.totalStudents,
        r.appeared,
        r.absent,
        r.evaluated,
        r.avgMarks !== null ? `${r.avgMarks}/${r.totalMarks}` : 'N/A',
        r.highestMarks !== null ? `${r.highestMarks}/${r.totalMarks}` : 'N/A',
        r.lowestMarks !== null ? `${r.lowestMarks}/${r.totalMarks}` : 'N/A',
        r.avgObjective !== null ? `${r.avgObjective}/${r.objMax}` : 'N/A',
        r.descMax > 0
          ? r.avgDescriptive !== null
            ? `${r.avgDescriptive}/${r.descMax}`
            : 'Pending'
          : 'N/A',
        r.passPct !== null ? `${r.passPct}%` : 'Pending Finalization',
        r.failPct !== null ? `${r.failPct}%` : 'Pending Finalization'
      ])
    };
  }

  if (tab === 'STUDENT_PROGRESS') {
    const label = selectedStudent
      ? `${selectedStudent.id} - ${selectedStudent.name}`
      : 'Selected Student';
    return {
      title: `Student Progress Report (${label})`,
      filename: `student-progress-${selectedStudent?.id || 'report'}.csv`,
      headers: [
        'Student ID',
        'Student Name',
        'Examination',
        'Subject',
        'Date',
        'Result Status',
        'Marks Obtained',
        'Total Marks',
        'Percentage',
        'Grade',
        'Outcome',
        'Change vs Previous'
      ],
      rows: (studentProgress?.rows || []).map((r) => [
        r.studentId,
        r.studentName,
        r.examName,
        `${r.subjectCode} - ${r.subjectName}`,
        r.dateLabel,
        r.resultStatus,
        r.marks !== null ? r.marks : r.outcome,
        r.totalMarks,
        r.percent !== null ? `${r.percent}%` : 'N/A',
        r.grade,
        r.outcome,
        r.delta !== null ? `${r.delta > 0 ? '+' : ''}${r.delta}%` : '—'
      ])
    };
  }

  if (tab === 'SUBJECT_WISE') {
    return {
      title: 'Subject-wise Performance Report',
      filename: 'teacher-subject-performance-report.csv',
      headers: [
        'Subject Code',
        'Subject Name',
        'Course',
        'Exams',
        'Evaluated Entries',
        'Average %',
        'Highest %',
        'Lowest %',
        'Objective %',
        'Descriptive %',
        'Pass % (Finalized)',
        'Fail % (Finalized)',
        'Attention Flag'
      ],
      rows: bundle.subjectPerformanceRows.map((r) => [
        r.subjectCode,
        r.subjectName,
        r.courseName,
        r.examsCount,
        r.evaluatedCount,
        fmtMetric(r.avgPct, '%'),
        fmtMetric(r.highestPct, '%'),
        fmtMetric(r.lowestPct, '%'),
        fmtMetric(r.objectivePct, '%'),
        fmtMetric(r.descriptivePct, '%'),
        fmtMetric(r.passPct, '%', 'Pending Finalization'),
        fmtMetric(r.failPct, '%', 'Pending Finalization'),
        r.weakArea || 'Healthy'
      ])
    };
  }

  if (tab === 'BATCH_WISE') {
    return {
      title: 'Batch-wise Performance Report',
      filename: 'teacher-batch-performance-report.csv',
      headers: [
        'Batch',
        'Course',
        'Exams',
        'Total Students',
        'Appeared',
        'Absent',
        'Evaluated',
        'Passed (Finalized)',
        'Failed (Finalized)',
        'Average %',
        'Pass % (Finalized)'
      ],
      rows: bundle.batchPerformanceRows.map((r) => [
        r.batch,
        r.courses,
        r.examsCount,
        r.totalStudents,
        r.appeared,
        r.absent,
        r.evaluated,
        r.finalizedCount > 0 ? r.passed : 'Pending',
        r.finalizedCount > 0 ? r.failed : 'Pending',
        fmtMetric(r.avgPct, '%'),
        fmtMetric(r.passPct, '%', 'Pending Finalization')
      ])
    };
  }

  return {
    title: 'Attendance & Evaluation Report',
    filename: 'teacher-attendance-evaluation-report.csv',
    headers: [
      'Examination',
      'Subject',
      'Batch',
      'Date',
      'Result Status',
      'Total Students',
      'Submitted',
      'Absent',
      'Incomplete',
      'Objective Completed',
      'Descriptive Pending',
      'Descriptive Completed',
      'Awaiting Admin Approval',
      'Evaluation Progress'
    ],
    rows: bundle.attendanceEvaluationRows.map((r) => [
      r.examName,
      r.subjectCode,
      r.batch,
      r.dateLabel,
      r.resultStatus,
      r.totalStudents,
      r.submitted,
      r.absent,
      r.incomplete,
      r.objectiveCompleted,
      r.hasDescriptive ? r.descPending : 'N/A',
      r.hasDescriptive ? r.descCompleted : 'N/A',
      r.awaitingAdminApproval ? 'Yes' : 'No',
      r.evalProgressPct !== null ? `${r.evalProgressPct}%` : 'N/A'
    ])
  };
}
