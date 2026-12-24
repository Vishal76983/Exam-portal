/**
 * Teacher Panel — Results & Grades Module
 *
 * Reads strictly from the existing Examination Management source of truth
 * (`state.examinations`, `state.examAttendance`, `state.students`).
 * Automatically evaluates objective questions from the examination's stored
 * answer keys, enables manual grading of descriptive answers, calculates
 * totals/percentage/grade/Pass-Fail, and enforces the approval workflow:
 *   Draft -> Submitted for Approval -> Admin Approved / Returned -> Admin Published
 */
import { useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import {
  calculateGrade,
  downloadCsvFile,
  escapeHtml,
  formatDate,
  formatNowTimestamp,
  formatTimeRange,
  openPrintDocument
} from '../../utils/formatters.js';
import {
  computeExamSummary,
  evaluateExamResponses,
  getQuestionTypeLabel,
  hasExamAttemptsOrSubmissions,
  isOnlineExaminationRecord
} from '../../utils/examEvaluation.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function ReviewAnswersModal({
  exam,
  student,
  attRecord,
  initialDescScores,
  readOnly,
  onApply,
  onClose
}) {
  const questions = Array.isArray(exam.questions) ? exam.questions : [];
  const answers = attRecord?.answers || {};
  const [descScores, setDescScores] = useState(
    () => ({ ...(initialDescScores || attRecord?.descriptiveScores || {}) })
  );

  const evaluation = evaluateExamResponses(questions, answers, descScores);
  const allDescriptiveGraded = evaluation.breakdown
    .filter((item) => item.type === 'descriptive')
    .every((item) => !item.needsManualGrading);

  return (
    <div>
      <div className="info-banner" style={{ marginBottom: '14px' }}>
        <strong>Student:</strong> {student.name} ({student.id}) &bull;{' '}
        <strong>Objective (Auto):</strong> {evaluation.objectiveScore} /{' '}
        {evaluation.objectiveMax} &bull;{' '}
        <strong>Descriptive (Manual):</strong> {evaluation.descriptiveScore} /{' '}
        {evaluation.descriptiveMax} &bull;{' '}
        <strong>Total:</strong> {evaluation.totalObtained} / {evaluation.totalMax}
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          marginBottom: '14px'
        }}
      >
        {evaluation.breakdown.map((item, idx) => {
          const q = questions[idx];
          const formattedStudentAns = Array.isArray(item.studentAnswer)
            ? item.studentAnswer.join(', ')
            : String(item.studentAnswer || '').trim() || '(No answer submitted)';
          const formattedCorrectAns = Array.isArray(item.correctAnswer)
            ? item.correctAnswer.join(', ')
            : String(item.correctAnswer || '');

          return (
            <div
              key={item.questionId || idx}
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                background: '#fafcff'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '6px'
                }}
              >
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <span className="badge badge-blue">{item.qNo}</span>
                  <span className="badge badge-slate">
                    {getQuestionTypeLabel(item.type)}
                  </span>
                </div>
                {item.type === 'descriptive' ? (
                  <StatusBadge
                    status={
                      item.needsManualGrading
                        ? 'Pending Evaluation'
                        : `Graded: ${item.obtained}/${item.max}`
                    }
                  />
                ) : (
                  <span
                    className={`badge ${
                      item.isCorrect ? 'badge-green' : 'badge-slate'
                    }`}
                  >
                    Auto: {item.obtained} / {item.max}
                  </span>
                )}
              </div>

              <p style={{ margin: '0 0 6px', fontWeight: 600, fontSize: '0.9rem' }}>
                {q?.text}
              </p>

              <p style={{ margin: '0 0 4px', fontSize: '0.84rem' }}>
                <strong>Student Answer:</strong> {formattedStudentAns}
              </p>

              {item.type !== 'descriptive' ? (
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.82rem',
                    color: 'var(--text-muted)'
                  }}
                >
                  <strong>Correct Answer:</strong> {formattedCorrectAns}
                  {item.acceptedAnswers?.length
                    ? ` (Also accepts: ${item.acceptedAnswers.join(', ')})`
                    : ''}
                </p>
              ) : (
                <div
                  style={{
                    marginTop: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  {(q?.modelAnswer || q?.evaluationGuidelines) && (
                    <small style={{ color: 'var(--text-muted)' }}>
                      {q.modelAnswer ? `Model Answer: ${q.modelAnswer}` : ''}
                      {q.modelAnswer && q.evaluationGuidelines ? ' • ' : ''}
                      {q.evaluationGuidelines
                        ? `Guidelines: ${q.evaluationGuidelines}`
                        : ''}
                    </small>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <label
                      htmlFor={`desc-score-${item.questionId}`}
                      style={{ fontSize: '0.82rem', fontWeight: 600 }}
                    >
                      Award Marks (0 – {item.max}):
                    </label>
                    <input
                      id={`desc-score-${item.questionId}`}
                      type="number"
                      min="0"
                      max={item.max}
                      disabled={readOnly}
                      className="form-input"
                      style={{ maxWidth: '100px' }}
                      value={descScores[item.questionId] ?? ''}
                      onChange={(e) =>
                        setDescScores((prev) => ({
                          ...prev,
                          [item.questionId]: e.target.value
                        }))
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!readOnly && evaluation.hasDescriptive && !allDescriptiveGraded && (
        <div className="role-banner is-warning" style={{ marginBottom: '12px' }}>
          One or more descriptive questions still need marks before this
          student&apos;s evaluation is complete.
        </div>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
        {!readOnly && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onApply(evaluation, descScores)}
          >
            Apply Evaluation ({evaluation.totalObtained} / {evaluation.totalMax})
          </button>
        )}
      </div>
    </div>
  );
}

export default function TeacherResults({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  // Strict structural filter: ONLY Admin-approved online Examination Management records
  // (`moduleType === 'exam'`) assigned to the logged-in teacher with student attempts
  // or submissions available for evaluation. Assignment records are always excluded.
  const assignmentIdSet = new Set(
    (state.assignments || []).map((a) => String(a.id || '').trim().toUpperCase())
  );
  const teacherExams = (state.examinations || []).filter(
    (e) =>
      isOnlineExaminationRecord(e, assignmentIdSet) &&
      e.moduleType === 'exam' &&
      e.approvalStatus === 'Approved' &&
      (!e.assignedTeacherId || e.assignedTeacherId === state.teacher?.erpId) &&
      hasExamAttemptsOrSubmissions(e, state)
  );

  const [selectedExamId, setSelectedExamId] = useState(
    () => teacherExams[0]?.id || ''
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [draftsByExam, setDraftsByExam] = useState({});

  const exam =
    teacherExams.find((e) => e.id === selectedExamId) || teacherExams[0];

  if (!exam) {
    return (
      <div className="panel-card">
        <p className="empty-state">
          No approved online examinations with student attempts or submissions
          are available for evaluation yet.
        </p>
      </div>
    );
  }

  const sub = state.subjects.find((s) => s.id === exam.subjectId);
  const crs = state.courses.find((c) => c.courseId === exam.courseId);
  const questions = Array.isArray(exam.questions) ? exam.questions : [];
  const examSummary = computeExamSummary(
    questions,
    exam.startTime,
    exam.endTime
  );
  const batchStudents = (state.students || []).filter(
    (s) => s.courseId === exam.courseId && s.batch === exam.batch
  );
  const attMap = state.examAttendance?.[exam.id] || {};
  const isExamApproved = exam.approvalStatus === 'Approved';
  const resultStatus = exam.resultStatus || 'Draft';
  const isEditable =
    isExamApproved &&
    (resultStatus === 'Draft' || resultStatus === 'Returned for Correction');

  const getSavedMap = () => {
    const map = {};
    (state.examResults?.[exam.id] || []).forEach((r) => {
      map[r.studentId] = {
        marks:
          r.marks !== null && r.marks !== undefined ? String(r.marks) : '',
        objectiveMarks: r.objectiveMarks ?? null,
        descriptiveMarks: r.descriptiveMarks ?? null,
        remarks: r.remarks || ''
      };
    });
    return map;
  };
  const draftMap = draftsByExam[exam.id] || getSavedMap();

  const updateStudentDraft = (studentId, patch) => {
    setDraftsByExam((prev) => {
      const currentExamDraft = prev[exam.id] || getSavedMap();
      const currentEntry = currentExamDraft[studentId] || {
        marks: '',
        objectiveMarks: null,
        descriptiveMarks: null,
        remarks: ''
      };
      return {
        ...prev,
        [exam.id]: {
          ...currentExamDraft,
          [studentId]: { ...currentEntry, ...patch }
        }
      };
    });
  };

  // Derive rows strictly from the assigned batch roster + actual examination submissions
  const rows = batchStudents.map((stu) => {
    const attRec = attMap[stu.id] || null;
    const attStatus = attRec?.status || 'Not Started';
    const hasOnlineAnswers =
      Boolean(attRec?.answers) &&
      typeof attRec.answers === 'object' &&
      questions.length > 0;
    const savedEntry = draftMap[stu.id] || {
      marks: '',
      objectiveMarks: null,
      descriptiveMarks: null,
      remarks: ''
    };

    const objMax = questions
      .filter((q) => q.type !== 'descriptive')
      .reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
    const descMax = questions
      .filter((q) => q.type === 'descriptive')
      .reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

    // Absent student
    if (attStatus === 'Absent') {
      return {
        stu,
        attRec,
        attStatus: 'Absent',
        hasOnlineAnswers: false,
        canEnterMarks: false,
        objectiveText: '—',
        descriptiveText: '—',
        objectiveMarks: null,
        descriptiveMarks: null,
        rawMarks: '',
        remarks: savedEntry.remarks || 'Absent – did not attempt examination',
        isEvaluated: false,
        needsManualGrading: false,
        percentText: '—',
        grade: '—',
        result: 'Absent'
      };
    }

    // Unsubmitted / In Progress — NEVER mark as Failed before examination closes
    if (attStatus === 'Not Started' || attStatus === 'In Progress') {
      return {
        stu,
        attRec,
        attStatus,
        hasOnlineAnswers: false,
        canEnterMarks: false,
        objectiveText: '—',
        descriptiveText: '—',
        objectiveMarks: null,
        descriptiveMarks: null,
        rawMarks: '',
        remarks:
          savedEntry.remarks ||
          (attStatus === 'In Progress'
            ? 'Examination currently in progress'
            : 'Not yet submitted'),
        isEvaluated: false,
        needsManualGrading: false,
        percentText: '—',
        grade: '—',
        result: attStatus === 'In Progress' ? 'In Progress' : 'Not Submitted'
      };
    }

    // Submitted student — compute objective auto-evaluation if online answers exist
    let autoEval = null;
    let objMarks = savedEntry.objectiveMarks;
    let descMarks = savedEntry.descriptiveMarks;
    let needsManual = false;

    if (hasOnlineAnswers) {
      autoEval = evaluateExamResponses(
        questions,
        attRec.answers,
        attRec.descriptiveScores || {}
      );
      objMarks = autoEval.objectiveScore;
      const pendingDesc = autoEval.breakdown.some(
        (b) => b.type === 'descriptive' && b.needsManualGrading
      );
      needsManual = pendingDesc;
      descMarks = autoEval.hasDescriptive
        ? pendingDesc
          ? null
          : autoEval.descriptiveScore
        : null;
    }

    // Resolve total marks: explicit saved/edited draft value, else auto-evaluated total if complete
    let rawMarks = String(savedEntry.marks ?? '').trim();
    if (rawMarks === '' && autoEval && !needsManual) {
      rawMarks = String(autoEval.totalObtained);
    }

    const objectiveText =
      hasOnlineAnswers && objMax > 0
        ? `${objMarks} / ${objMax}`
        : objMarks !== null && objMarks !== undefined && objMax > 0
        ? `${objMarks} / ${objMax}`
        : '—';

    const descriptiveText =
      descMax === 0
        ? 'N/A'
        : hasOnlineAnswers
        ? needsManual
          ? `Pending / ${descMax}`
          : `${descMarks} / ${descMax}`
        : descMarks !== null && descMarks !== undefined
        ? `${descMarks} / ${descMax}`
        : '—';

    if (rawMarks === '' || (hasOnlineAnswers && needsManual && String(savedEntry.marks ?? '').trim() === '')) {
      return {
        stu,
        attRec,
        attStatus: 'Submitted',
        hasOnlineAnswers,
        canEnterMarks: isEditable,
        objectiveText,
        descriptiveText,
        objectiveMarks: objMarks,
        descriptiveMarks: descMarks,
        rawMarks: '',
        remarks: savedEntry.remarks || '',
        isEvaluated: false,
        needsManualGrading: needsManual,
        percentText: '—',
        grade: '—',
        result: 'Pending Evaluation'
      };
    }

    const calc = calculateGrade(rawMarks, exam.totalMarks, exam.passingMarks);
    return {
      stu,
      attRec,
      attStatus: 'Submitted',
      hasOnlineAnswers,
      canEnterMarks: isEditable,
      objectiveText,
      descriptiveText,
      objectiveMarks: objMarks,
      descriptiveMarks: descMarks,
      rawMarks,
      remarks: savedEntry.remarks || '',
      isEvaluated: true,
      needsManualGrading: needsManual,
      percentText: `${calc.percent}%`,
      grade: calc.grade,
      result: calc.result
    };
  });

  const q = search.trim().toLowerCase();
  const visibleRows = rows.filter((r) => {
    if (statusFilter !== 'ALL' && r.result !== statusFilter) return false;
    if (!q) return true;
    return (
      r.stu.id.toLowerCase().includes(q) || r.stu.name.toLowerCase().includes(q)
    );
  });

  const summary = {
    total: rows.length,
    evaluated: rows.filter((r) => r.isEvaluated).length,
    passed: rows.filter((r) => r.result === 'Pass').length,
    failed: rows.filter((r) => r.result === 'Fail').length,
    pendingOrAbsent: rows.filter((r) => !r.isEvaluated).length
  };

  const persistDraftMarks = (nextStatus, historyNote) => {
    for (const r of rows) {
      if (r.rawMarks !== '') {
        const num = Number(r.rawMarks);
        if (Number.isNaN(num) || num < 0 || num > exam.totalMarks) {
          showToast(
            'error',
            `Marks for ${r.stu.name} must be between 0 and ${exam.totalMarks}.`
          );
          return false;
        }
      }
    }

    const records = rows
      .filter((r) => r.rawMarks !== '')
      .map((r) => ({
        studentId: r.stu.id,
        marks: Number(r.rawMarks),
        objectiveMarks: r.objectiveMarks ?? null,
        descriptiveMarks: r.descriptiveMarks ?? null,
        percentage:
          exam.totalMarks > 0
            ? Math.round((Number(r.rawMarks) / exam.totalMarks) * 100)
            : 0,
        grade: r.grade,
        result: r.result,
        remarks: r.remarks
      }));

    mutateState((draft) => {
      draft.examResults = draft.examResults || {};
      draft.examResults[exam.id] = records;
      const target = draft.erpExaminations.find((e) => e.id === exam.id);
      if (target && nextStatus) {
        target.resultStatus = nextStatus;
        target.approvalHistory = target.approvalHistory || [];
        target.approvalHistory.unshift({
          action: historyNote,
          by: draft.teacher.name,
          date: formatNowTimestamp(),
          note: `${records.length} student result(s) saved.`
        });
        if (nextStatus === 'Submitted for Approval') {
          draft.adminNotifications = draft.adminNotifications || [];
          draft.adminNotifications.unshift({
            id: TeacherERPService.generateId('ANTF'),
            category: 'Result Approval Request',
            message: `${draft.teacher.name} submitted results for "${target.name}" (${target.batch}) for Admin verification.`,
            time: formatNowTimestamp(),
            unread: true
          });
        }
      }
    });
    return true;
  };

  return (
    <article className="panel-card">
      {/* Examination Selection & Filters */}
      <div className="filter-bar">
        <select
          className="form-select"
          aria-label="Select examination from Examination Management"
          value={exam.id}
          onChange={(e) => {
            setSelectedExamId(e.target.value);
            setSearch('');
            setStatusFilter('ALL');
          }}
        >
          {teacherExams.map((ex) => {
            const exCrs = state.courses.find((c) => c.courseId === ex.courseId);
            const exSub = state.subjects.find((s) => s.id === ex.subjectId);
            return (
              <option key={ex.id} value={ex.id}>
                [{ex.id}] {ex.name} — {exCrs?.name || ex.courseId} (
                {ex.subjectCode || exSub?.code || ''}) • Batch {ex.batch} •{' '}
                {formatDate(ex.date)}
              </option>
            );
          })}
        </select>

        <input
          type="search"
          className="form-input"
          placeholder="Search student ID or name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="Pass">Pass</option>
          <option value="Fail">Fail</option>
          <option value="Pending Evaluation">Pending Evaluation</option>
          <option value="Not Submitted">Not Submitted</option>
          <option value="In Progress">In Progress</option>
          <option value="Absent">Absent</option>
        </select>
      </div>

      {/* Examination Information Card (Read-Only from Examination Management) */}
      <div className="exam-info-grid" style={{ marginBottom: '16px' }}>
        <div className="exam-info-item">
          <small>Examination Name</small>
          <strong>{exam.name}</strong>
        </div>
        <div className="exam-info-item">
          <small>Course &amp; Subject</small>
          <strong>
            {crs?.name || exam.courseId} &bull;{' '}
            {sub ? `${sub.code} – ${sub.name}` : exam.subjectCode || ''}
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Batch &amp; Session</small>
          <strong>
            {exam.batch} (Session {exam.academicSession || '2026–27'})
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Date &amp; Time</small>
          <strong>
            {formatDate(exam.date)} &bull;{' '}
            {formatTimeRange(exam.startTime, exam.endTime, exam.time)}
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Total / Passing Marks</small>
          <strong>
            {exam.totalMarks} Total &bull; {exam.passingMarks} Passing
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Questions</small>
          <strong>
            {examSummary.totalQuestions} ({examSummary.objectiveCount} Obj /{' '}
            {examSummary.descriptiveCount} Desc)
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Exam Status</small>
          <div>
            <StatusBadge status={exam.status} />
          </div>
        </div>
        <div className="exam-info-item">
          <small>Exam Approval Status</small>
          <div>
            <StatusBadge status={exam.approvalStatus} />
          </div>
        </div>
        <div className="exam-info-item">
          <small>Result Approval Status</small>
          <div>
            <StatusBadge status={resultStatus} />
          </div>
        </div>
      </div>

      {!isExamApproved && (
        <div className="role-banner is-warning" style={{ marginBottom: '14px' }}>
          This examination is currently <strong>{exam.approvalStatus}</strong> in
          Examination Management. Student evaluation and result submission open
          only after Admin approves the examination.
        </div>
      )}

      {exam.adminRemarks && (
        <div className="info-banner" style={{ marginBottom: '14px' }}>
          <strong>Admin Remarks:</strong> {exam.adminRemarks}
        </div>
      )}

      {/* Result Summary Cards */}
      <div className="results-summary-grid" style={{ marginBottom: '16px' }}>
        <div className="result-summary-card">
          <span>Total Students</span>
          <strong>{summary.total}</strong>
        </div>
        <div className="result-summary-card">
          <span>Results Evaluated</span>
          <strong>{summary.evaluated}</strong>
        </div>
        <div className="result-summary-card">
          <span>Passed Students</span>
          <strong>{summary.passed}</strong>
        </div>
        <div className="result-summary-card">
          <span>Failed Students</span>
          <strong>{summary.failed}</strong>
        </div>
        <div className="result-summary-card">
          <span>Pending Evaluation / Absent</span>
          <strong>{summary.pendingOrAbsent}</strong>
        </div>
      </div>

      {/* Student Evaluation Table */}
      <div className="table-wrap" style={{ marginBottom: '16px' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Student Name</th>
              <th>Submission</th>
              <th>Objective</th>
              <th>Descriptive</th>
              <th>Total Obtained</th>
              <th>%</th>
              <th>Grade</th>
              <th>Result</th>
              <th>Faculty Remarks</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((r) => (
                <tr key={r.stu.id}>
                  <td>
                    <strong>{r.stu.id}</strong>
                  </td>
                  <td>{r.stu.name}</td>
                  <td>
                    <StatusBadge status={r.attStatus} />
                  </td>
                  <td>{r.objectiveText}</td>
                  <td>{r.descriptiveText}</td>
                  <td>
                    {r.canEnterMarks ? (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}
                      >
                        <input
                          type="number"
                          className="form-input"
                          style={{ minWidth: '78px', maxWidth: '96px' }}
                          min="0"
                          max={exam.totalMarks}
                          value={r.rawMarks}
                          onChange={(e) =>
                            updateStudentDraft(r.stu.id, {
                              marks: e.target.value
                            })
                          }
                        />
                        {r.hasOnlineAnswers && (
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() =>
                              openModal?.({
                                title: `Review Online Answers — ${r.stu.name}`,
                                wide: true,
                                render: (close) => (
                                  <ReviewAnswersModal
                                    exam={exam}
                                    student={r.stu}
                                    attRecord={r.attRec}
                                    readOnly={!isEditable}
                                    onClose={close}
                                    onApply={(evaluation, descScores) => {
                                      updateStudentDraft(r.stu.id, {
                                        marks: String(evaluation.totalObtained),
                                        objectiveMarks: evaluation.objectiveScore,
                                        descriptiveMarks: evaluation.hasDescriptive
                                          ? evaluation.descriptiveScore
                                          : null
                                      });
                                      mutateState((draft) => {
                                        const rec =
                                          draft.examAttendance?.[exam.id]?.[
                                            r.stu.id
                                          ];
                                        if (rec) {
                                          rec.descriptiveScores = descScores;
                                          rec.manualEvaluated = true;
                                        }
                                      });
                                      close();
                                      showToast(
                                        'success',
                                        `Applied score ${evaluation.totalObtained}/${exam.totalMarks} for ${r.stu.name}.`
                                      );
                                    }}
                                  />
                                )
                              })
                            }
                          >
                            {r.needsManualGrading
                              ? 'Grade Descriptive'
                              : 'Review Answers'}
                          </button>
                        )}
                      </div>
                    ) : r.hasOnlineAnswers ? (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}
                      >
                        <strong>
                          {r.rawMarks !== ''
                            ? `${r.rawMarks} / ${exam.totalMarks}`
                            : '—'}
                        </strong>
                        <button
                          type="button"
                          className="btn btn-view btn-sm"
                          onClick={() =>
                            openModal?.({
                              title: `View Online Answers — ${r.stu.name}`,
                              wide: true,
                              render: (close) => (
                                <ReviewAnswersModal
                                  exam={exam}
                                  student={r.stu}
                                  attRecord={r.attRec}
                                  readOnly
                                  onClose={close}
                                />
                              )
                            })
                          }
                        >
                          View Answers
                        </button>
                      </div>
                    ) : r.attStatus === 'Absent' ? (
                      <StatusBadge status="Absent" />
                    ) : (
                      <strong>
                        {r.rawMarks !== ''
                          ? `${r.rawMarks} / ${exam.totalMarks}`
                          : '—'}
                      </strong>
                    )}
                  </td>
                  <td>{r.percentText}</td>
                  <td>
                    <strong>{r.grade}</strong>
                  </td>
                  <td>
                    <StatusBadge status={r.result} />
                  </td>
                  <td>
                    {r.canEnterMarks ? (
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Optional remarks..."
                        value={r.remarks}
                        onChange={(e) =>
                          updateStudentDraft(r.stu.id, {
                            remarks: e.target.value
                          })
                        }
                      />
                    ) : (
                      r.remarks
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={10} className="empty-state">
                  No students match your search or status filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Actions */}
      <div className="panel-actions">
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-view"
            onClick={() => {
              downloadCsvFile(
                `${exam.id}-teacher-results.csv`,
                [
                  'Student ID',
                  'Student Name',
                  'Submission Status',
                  'Objective Marks',
                  'Descriptive Marks',
                  'Total Obtained',
                  'Total Marks',
                  'Percentage',
                  'Grade',
                  'Result Status',
                  'Faculty Remarks'
                ],
                visibleRows.map((r) => [
                  r.stu.id,
                  r.stu.name,
                  r.attStatus,
                  r.objectiveText,
                  r.descriptiveText,
                  r.rawMarks !== '' ? r.rawMarks : r.attStatus,
                  exam.totalMarks,
                  r.percentText,
                  r.grade,
                  r.result,
                  r.remarks
                ])
              );
              showToast('success', 'Result report CSV exported.');
            }}
          >
            Export Report (CSV)
          </button>
          <button
            type="button"
            className="btn btn-view"
            onClick={() => {
              openPrintDocument(
                `Results — ${exam.name}`,
                `<table>
                  <thead><tr><th>Student ID</th><th>Name</th><th>Submission</th><th>Objective</th><th>Descriptive</th><th>Total</th><th>%</th><th>Grade</th><th>Status</th></tr></thead>
                  <tbody>${visibleRows
                    .map(
                      (r) =>
                        `<tr><td>${escapeHtml(r.stu.id)}</td><td>${escapeHtml(r.stu.name)}</td><td>${escapeHtml(r.attStatus)}</td><td>${escapeHtml(r.objectiveText)}</td><td>${escapeHtml(r.descriptiveText)}</td><td>${escapeHtml(r.rawMarks !== '' ? `${r.rawMarks}/${exam.totalMarks}` : '—')}</td><td>${escapeHtml(r.percentText)}</td><td>${escapeHtml(r.grade)}</td><td>${escapeHtml(r.result)}</td></tr>`
                    )
                    .join('')}</tbody>
                </table>`
              );
            }}
          >
            Print / PDF Report
          </button>
        </div>

        {isEditable && (
          <div className="btn-group">
            <button
              type="button"
              className="btn btn-edit"
              onClick={() => {
                if (persistDraftMarks('Draft', 'Draft Saved by Teacher')) {
                  showToast('success', 'Results saved as Draft.');
                }
              }}
            >
              Save Draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const missingEval = rows.some(
                  (r) =>
                    r.attStatus === 'Submitted' &&
                    (r.rawMarks === '' || r.needsManualGrading)
                );
                if (missingEval) {
                  showToast(
                    'error',
                    'Complete evaluation (including descriptive marks) for all submitted students before submitting to Admin.'
                  );
                  return;
                }
                confirmAction({
                  title:
                    resultStatus === 'Returned for Correction'
                      ? 'Resubmit Results to Admin'
                      : 'Submit Results to Admin',
                  message: `Submit evaluated results for "${exam.name}" (${exam.batch}) to Admin for verification and approval? Only Admin can publish final results to students.`,
                  confirmLabel:
                    resultStatus === 'Returned for Correction'
                      ? 'Resubmit to Admin'
                      : 'Submit to Admin',
                  confirmVariant: 'btn-primary',
                  onConfirm: () => {
                    if (
                      persistDraftMarks(
                        'Submitted for Approval',
                        resultStatus === 'Returned for Correction'
                          ? 'Results Resubmitted to Admin'
                          : 'Results Submitted to Admin'
                      )
                    ) {
                      showToast(
                        'success',
                        'Results submitted to Admin for approval.'
                      );
                    }
                  }
                });
              }}
            >
              {resultStatus === 'Returned for Correction'
                ? 'Resubmit Results to Admin'
                : 'Submit Results to Admin'}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
