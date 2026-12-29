/**
 * Teacher Panel — Results & Grades Module
 *
 * Reads strictly from the existing Examination Management source of truth
 * (`state.examinations`, `state.examAttendance`, `state.students`).
 * Automatically evaluates objective questions from the examination's stored
 * answer keys (including optional MSQ partial marks), enables manual evaluation
 * of descriptive answers with teacher/Admin-only reference answers and per-question
 * feedback, supports saving evaluation progress to continue later, calculates
 * combined totals/percentage/grade/Pass-Fail, and enforces the Admin approval workflow:
 *   Draft -> Submitted for Approval -> Admin Approved / Returned -> Admin Published
 */
import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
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
  isOnlineExaminationRecord,
  validateQuestionScore
} from '../../utils/examEvaluation.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import StudentMarksheet from './StudentMarksheet.jsx';

function getObjectiveStatusClass(status) {
  if (status === 'Correct') return 'is-correct';
  if (status === 'Partial') return 'is-partial';
  if (status === 'Incorrect') return 'is-incorrect';
  return 'is-unanswered';
}

function ReviewAnswersModal({
  exam,
  student,
  attRecord,
  readOnly,
  onSaveProgress,
  onApply,
  onClose,
  showToast
}) {
  const questions = Array.isArray(exam.questions) ? exam.questions : [];
  const answers = attRecord?.answers || {};

  const [descScores, setDescScores] = useState(() => ({
    ...(attRecord?.descriptiveScores || {})
  }));
  const [descFeedback, setDescFeedback] = useState(() => ({
    ...(attRecord?.descriptiveFeedback || {})
  }));
  const [objOverrides, setObjOverrides] = useState(() => ({
    ...(attRecord?.objectiveOverrides || {})
  }));
  const [objFeedback, setObjFeedback] = useState(() => ({
    ...(attRecord?.objectiveFeedback || {})
  }));
  const [expandedOverrides, setExpandedOverrides] = useState(() => {
    const initial = {};
    Object.keys(attRecord?.objectiveOverrides || {}).forEach((qId) => {
      if (
        attRecord.objectiveOverrides[qId] !== undefined &&
        attRecord.objectiveOverrides[qId] !== null &&
        String(attRecord.objectiveOverrides[qId]).trim() !== ''
      ) {
        initial[qId] = true;
      }
    });
    return initial;
  });
  const [fieldErrors, setFieldErrors] = useState({});

  const evaluation = evaluateExamResponses(
    questions,
    answers,
    descScores,
    descFeedback,
    objOverrides,
    objFeedback
  );

  const descriptiveItems = evaluation.breakdown.filter(
    (item) => item.type === 'descriptive'
  );
  const fillBlankItems = evaluation.breakdown.filter(
    (item) => item.type === 'fill_blank'
  );
  const allDescriptiveGraded = descriptiveItems.every(
    (item) => !item.needsManualGrading
  );
  const hasAnyError = Object.values(fieldErrors).some(Boolean);

  const previewCalc = allDescriptiveGraded
    ? calculateGrade(
        evaluation.totalObtained,
        exam.totalMarks || evaluation.totalMax,
        exam.passingMarks
      )
    : null;

  const handleScoreChange = (questionId, rawVal, maxMarks) => {
    setDescScores((prev) => ({
      ...prev,
      [questionId]: rawVal
    }));
    const check = validateQuestionScore(rawVal, maxMarks);
    setFieldErrors((prev) => ({
      ...prev,
      [questionId]: check.valid ? '' : check.error
    }));
  };

  const handleOverrideChange = (questionId, rawVal, maxMarks) => {
    setObjOverrides((prev) => ({
      ...prev,
      [questionId]: rawVal
    }));
    const check = validateQuestionScore(rawVal, maxMarks);
    setFieldErrors((prev) => ({
      ...prev,
      [`ovr-${questionId}`]: check.valid ? '' : check.error
    }));
  };

  const handleResetOverride = (questionId) => {
    setObjOverrides((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    setObjFeedback((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[`ovr-${questionId}`];
      return next;
    });
    setExpandedOverrides((prev) => ({ ...prev, [questionId]: false }));
  };

  const validateAllInputs = () => {
    const nextErrors = {};
    let valid = true;
    const normalizedScores = {};
    const normalizedOverrides = {};

    descriptiveItems.forEach((item) => {
      const check = validateQuestionScore(
        descScores[item.questionId],
        item.max
      );
      if (!check.valid) {
        nextErrors[item.questionId] = check.error;
        valid = false;
      } else if (!check.empty) {
        normalizedScores[item.questionId] = check.value;
      }
    });

    fillBlankItems.forEach((item) => {
      const check = validateQuestionScore(
        objOverrides[item.questionId],
        item.max
      );
      if (!check.valid) {
        nextErrors[`ovr-${item.questionId}`] = check.error;
        valid = false;
      } else if (!check.empty) {
        normalizedOverrides[item.questionId] = check.value;
      }
    });

    setFieldErrors(nextErrors);
    return { valid, normalizedScores, normalizedOverrides };
  };

  const handleSaveProgressClick = () => {
    const { valid, normalizedScores, normalizedOverrides } =
      validateAllInputs();
    if (!valid) {
      showToast?.(
        'error',
        'Please fix invalid marks (must be between 0 and maximum marks) before saving.'
      );
      return;
    }
    const nextEval = evaluateExamResponses(
      questions,
      answers,
      normalizedScores,
      descFeedback,
      normalizedOverrides,
      objFeedback
    );
    onSaveProgress?.(
      nextEval,
      normalizedScores,
      descFeedback,
      normalizedOverrides,
      objFeedback
    );
  };

  const handleApplyClick = () => {
    const { valid, normalizedScores, normalizedOverrides } =
      validateAllInputs();
    if (!valid) {
      showToast?.(
        'error',
        'Please fix invalid marks (must be between 0 and maximum marks) before applying.'
      );
      return;
    }
    const nextEval = evaluateExamResponses(
      questions,
      answers,
      normalizedScores,
      descFeedback,
      normalizedOverrides,
      objFeedback
    );
    onApply?.(
      nextEval,
      normalizedScores,
      descFeedback,
      normalizedOverrides,
      objFeedback
    );
  };

  return (
    <div>
      {/* Combined Live Score Strip */}
      <div className="ev-modal-strip">
        <div className="ev-modal-strip-item">
          <small>Student</small>
          <strong>
            {student.name} ({student.id})
          </strong>
        </div>
        <div className="ev-modal-strip-item">
          <small>Objective (Auto)</small>
          <strong>
            {evaluation.objectiveScore} / {evaluation.objectiveMax}
          </strong>
        </div>
        <div className="ev-modal-strip-item">
          <small>Descriptive (Manual)</small>
          <strong>
            {evaluation.hasDescriptive
              ? `${evaluation.descriptiveScore} / ${evaluation.descriptiveMax}`
              : 'N/A'}
          </strong>
        </div>
        <div className="ev-modal-strip-item">
          <small>Combined Total</small>
          <strong>
            {evaluation.totalObtained} / {exam.totalMarks || evaluation.totalMax}
          </strong>
        </div>
        <div className="ev-modal-strip-item">
          <small>Status / Grade</small>
          <strong>
            {previewCalc
              ? `${previewCalc.percent}% • ${previewCalc.grade} (${previewCalc.result})`
              : 'Pending Desc.'}
          </strong>
        </div>
      </div>

      {/* Question-by-Question Breakdown */}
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
          const formattedStudentAns = item.isUnanswered
            ? '(No answer submitted)'
            : Array.isArray(item.studentAnswer)
              ? item.studentAnswer.join(', ')
              : String(item.studentAnswer || '');
          const formattedCorrectAns = Array.isArray(item.correctAnswer)
            ? item.correctAnswer.join(', ')
            : String(item.correctAnswer || '');

          if (item.type === 'descriptive') {
            const errorMsg = fieldErrors[item.questionId];
            return (
              <div
                key={item.questionId || idx}
                className="ev-q-card is-descriptive"
              >
                <div className="ev-q-head">
                  <div
                    style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}
                  >
                    <span className="badge badge-blue">{item.qNo}</span>
                    <span className="badge badge-slate">
                      {getQuestionTypeLabel(item.type)}
                    </span>
                    {item.section && (
                      <small style={{ color: '#5b6b82' }}>{item.section}</small>
                    )}
                  </div>
                  <span
                    className={`ev-status-pill ${
                      item.needsManualGrading ? 'is-pending' : 'is-evaluated'
                    }`}
                  >
                    {item.needsManualGrading
                      ? 'Pending Evaluation'
                      : `Evaluated: ${item.obtained} / ${item.max}`}
                  </span>
                </div>

                {/* 1. Question */}
                <div className="ev-field-block">
                  <div className="ev-field-label">Question</div>
                  <p className="ev-field-text" style={{ fontWeight: 600 }}>
                    {q?.text}
                  </p>
                </div>

                {/* 2. Student's Answer */}
                <div className="ev-field-block is-student">
                  <div className="ev-field-label">Student&apos;s Answer</div>
                  <p
                    className="ev-field-text"
                    style={
                      item.isUnanswered
                        ? { color: '#5b6b82', fontStyle: 'italic' }
                        : undefined
                    }
                  >
                    {formattedStudentAns}
                  </p>
                </div>

                {/* 3. Reference Answer / Model Answer (Teacher & Admin Only) */}
                <div className="ev-field-block is-ref">
                  <div className="ev-field-label">
                    <span>Reference Answer / Model Answer</span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.68rem',
                        color: '#3478c8',
                        fontWeight: 700
                      }}
                    >
                      <Lock size={11} /> Teacher &amp; Admin Only
                    </span>
                  </div>
                  <p className="ev-field-text">
                    {item.modelAnswer ||
                      'No reference answer was entered for this question.'}
                  </p>
                  {item.evaluationGuidelines && (
                    <p
                      className="ev-field-text"
                      style={{
                        marginTop: '6px',
                        paddingTop: '6px',
                        borderTop: '1px dashed #8ec5f5',
                        fontSize: '0.82rem',
                        color: '#142b4a'
                      }}
                    >
                      <strong>Marking Guidelines:</strong>{' '}
                      {item.evaluationGuidelines}
                    </p>
                  )}
                </div>

                {/* 4, 5, 6. Maximum Marks, Marks Awarded, Teacher Feedback */}
                <div className="ev-grade-grid">
                  <div>
                    <div className="ev-field-label">Maximum Marks</div>
                    <div
                      style={{
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0 12px',
                        borderRadius: '8px',
                        background: '#ffffff',
                        border: '1px solid #d1dce8',
                        fontWeight: 700,
                        color: '#142b4a'
                      }}
                    >
                      {item.max} Marks
                    </div>
                  </div>

                  <div>
                    <label
                      className="ev-field-label"
                      htmlFor={`desc-score-${item.questionId}`}
                    >
                      Marks Awarded
                    </label>
                    <input
                      id={`desc-score-${item.questionId}`}
                      type="number"
                      step="0.5"
                      min="0"
                      max={item.max}
                      disabled={readOnly}
                      className="form-input"
                      placeholder={`0 – ${item.max}`}
                      value={descScores[item.questionId] ?? ''}
                      onChange={(e) =>
                        handleScoreChange(
                          item.questionId,
                          e.target.value,
                          item.max
                        )
                      }
                    />
                    {errorMsg && (
                      <span className="ev-error-text">{errorMsg}</span>
                    )}
                  </div>

                  <div>
                    <label
                      className="ev-field-label"
                      htmlFor={`desc-fb-${item.questionId}`}
                    >
                      Teacher Feedback (Optional)
                    </label>
                    <textarea
                      id={`desc-fb-${item.questionId}`}
                      rows={2}
                      disabled={readOnly}
                      className="form-textarea"
                      style={{ minHeight: '64px' }}
                      placeholder="Add remarks explaining marks awarded..."
                      value={descFeedback[item.questionId] ?? ''}
                      onChange={(e) =>
                        setDescFeedback((prev) => ({
                          ...prev,
                          [item.questionId]: e.target.value
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            );
          }

          const isFillBlank = item.type === 'fill_blank';
          const showOverrideEditor =
            isFillBlank &&
            (Boolean(expandedOverrides[item.questionId]) || item.isOverridden);
          const overrideErr = fieldErrors[`ovr-${item.questionId}`];

          return (
            <div key={item.questionId || idx} className="ev-q-card">
              <div className="ev-q-head">
                <div
                  style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <span className="badge badge-blue">{item.qNo}</span>
                  <span className="badge badge-slate">
                    {getQuestionTypeLabel(item.type)}
                  </span>
                  {item.type === 'msq' && item.allowPartialMarks && (
                    <span className="badge badge-blue">Partial Credit On</span>
                  )}
                  {isFillBlank && item.isOverridden && (
                    <span className="ev-status-pill is-overridden">
                      Overridden (Auto: {item.autoScore})
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span
                    className={`ev-status-pill ${getObjectiveStatusClass(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                  <span className="badge badge-slate">
                    {item.obtained} / {item.max}
                  </span>
                  {isFillBlank && !readOnly && !showOverrideEditor && (
                    <button
                      type="button"
                      className="btn btn-view btn-sm"
                      onClick={() =>
                        setExpandedOverrides((prev) => ({
                          ...prev,
                          [item.questionId]: true
                        }))
                      }
                    >
                      Override Marks
                    </button>
                  )}
                </div>
              </div>

              <p
                style={{
                  margin: '0 0 6px',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  color: '#142b4a'
                }}
              >
                {q?.text}
              </p>

              <p style={{ margin: '0 0 4px', fontSize: '0.84rem', color: '#142b4a' }}>
                <strong>Student&apos;s Answer:</strong>{' '}
                <span
                  style={
                    item.isUnanswered
                      ? { color: '#5b6b82', fontStyle: 'italic' }
                      : undefined
                  }
                >
                  {formattedStudentAns}
                </span>
              </p>

              <p
                style={{
                  margin: 0,
                  fontSize: '0.82rem',
                  color: '#5b6b82'
                }}
              >
                <strong>Correct Answer:</strong> {formattedCorrectAns}
                {item.acceptedAnswers?.length
                  ? ` (Additional accepted: ${item.acceptedAnswers.join(', ')})`
                  : ''}
              </p>

              {isFillBlank && !readOnly && showOverrideEditor && (
                <div className="ev-override-panel">
                  <div className="ev-field-label" style={{ marginBottom: '8px' }}>
                    <span>Teacher Override — Fill in the Blanks</span>
                    <span style={{ color: '#5b6b82', fontWeight: 600 }}>
                      Auto score: {item.autoScore} / {item.max} ({item.autoStatus})
                    </span>
                  </div>
                  <div className="ev-override-grid">
                    <div>
                      <label
                        className="ev-field-label"
                        htmlFor={`ovr-score-${item.questionId}`}
                      >
                        Override Marks (0 – {item.max})
                      </label>
                      <input
                        id={`ovr-score-${item.questionId}`}
                        type="number"
                        step="0.5"
                        min="0"
                        max={item.max}
                        className="form-input"
                        placeholder={`Auto: ${item.autoScore}`}
                        value={objOverrides[item.questionId] ?? ''}
                        onChange={(e) =>
                          handleOverrideChange(
                            item.questionId,
                            e.target.value,
                            item.max
                          )
                        }
                      />
                      {overrideErr && (
                        <span className="ev-error-text">{overrideErr}</span>
                      )}
                    </div>

                    <div>
                      <label
                        className="ev-field-label"
                        htmlFor={`ovr-fb-${item.questionId}`}
                      >
                        Feedback (Optional)
                      </label>
                      <input
                        id={`ovr-fb-${item.questionId}`}
                        type="text"
                        className="form-input"
                        placeholder="Reason for override or optional remark..."
                        value={objFeedback[item.questionId] ?? ''}
                        onChange={(e) =>
                          setObjFeedback((prev) => ({
                            ...prev,
                            [item.questionId]: e.target.value
                          }))
                        }
                      />
                    </div>

                    <button
                      type="button"
                      className="btn btn-cancel btn-sm"
                      onClick={() => handleResetOverride(item.questionId)}
                    >
                      Reset to Auto
                    </button>
                  </div>
                </div>
              )}

              {isFillBlank && readOnly && (item.isOverridden || item.feedback) && (
                <div className="ev-override-panel">
                  <small style={{ color: '#142b4a', display: 'block' }}>
                    <strong>Teacher Override:</strong>{' '}
                    {item.isOverridden
                      ? `${item.obtained} / ${item.max} (Auto score was ${item.autoScore} / ${item.max})`
                      : 'Not overridden'}
                    {item.feedback ? ` • Feedback: ${item.feedback}` : ''}
                  </small>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!readOnly && evaluation.hasDescriptive && !allDescriptiveGraded && (
        <div className="role-banner is-warning" style={{ marginBottom: '12px' }}>
          {evaluation.pendingDescriptiveCount} descriptive question(s) still
          pending evaluation. Use <strong>Save Progress</strong> to save your
          partial grading and continue later.
        </div>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
        {!readOnly && evaluation.hasDescriptive && (
          <button
            type="button"
            className="btn btn-edit"
            disabled={hasAnyError}
            onClick={handleSaveProgressClick}
          >
            Save Progress
          </button>
        )}
        {!readOnly && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={hasAnyError}
            onClick={handleApplyClick}
          >
            Apply Evaluation ({evaluation.totalObtained} /{' '}
            {exam.totalMarks || evaluation.totalMax})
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
  const assignmentIdSet = useMemo(
    () =>
      new Set(
        (state.assignments || []).map((a) =>
          String(a.id || '').trim().toUpperCase()
        )
      ),
    [state.assignments]
  );

  const teacherExams = useMemo(
    () =>
      (state.examinations || []).filter(
        (e) =>
          isOnlineExaminationRecord(e, assignmentIdSet) &&
          e.moduleType === 'exam' &&
          e.approvalStatus === 'Approved' &&
          (!e.assignedTeacherId ||
            e.assignedTeacherId === state.teacher?.erpId) &&
          hasExamAttemptsOrSubmissions(e, state)
      ),
    [state, assignmentIdSet]
  );

  const [activeTab, setActiveTab] = useState('EVALUATION'); // EVALUATION | MARKSHEET
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [selectedExamId, setSelectedExamId] = useState(
    () => teacherExams[0]?.id || ''
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [draftsByExam, setDraftsByExam] = useState({});

  const availableCourses = useMemo(() => {
    const ids = new Set(teacherExams.map((e) => e.courseId));
    return (state.courses || []).filter((c) => ids.has(c.courseId));
  }, [teacherExams, state.courses]);

  const availableSubjects = useMemo(() => {
    const pool =
      courseFilter === 'ALL'
        ? teacherExams
        : teacherExams.filter((e) => e.courseId === courseFilter);
    const ids = new Set(pool.map((e) => e.subjectId));
    return (state.subjects || []).filter((s) => ids.has(s.id));
  }, [teacherExams, courseFilter, state.subjects]);

  const filteredExams = useMemo(
    () =>
      teacherExams.filter((e) => {
        if (courseFilter !== 'ALL' && e.courseId !== courseFilter) return false;
        if (subjectFilter !== 'ALL' && e.subjectId !== subjectFilter)
          return false;
        return true;
      }),
    [teacherExams, courseFilter, subjectFilter]
  );

  const exam =
    filteredExams.find((e) => e.id === selectedExamId) ||
    filteredExams[0] ||
    null;

  const renderTabBar = () => (
    <div className="tab-bar">
      <button
        type="button"
        className={`tab-btn ${activeTab === 'EVALUATION' ? 'is-active' : ''}`}
        onClick={() => setActiveTab('EVALUATION')}
      >
        Marks Entry &amp; Evaluation
      </button>
      <button
        type="button"
        className={`tab-btn ${activeTab === 'MARKSHEET' ? 'is-active' : ''}`}
        onClick={() => setActiveTab('MARKSHEET')}
      >
        Student Marksheet
      </button>
    </div>
  );

  if (activeTab === 'MARKSHEET') {
    return (
      <>
        {renderTabBar()}
        <StudentMarksheet
          state={state}
          openModal={openModal}
          showToast={showToast}
        />
      </>
    );
  }

  if (!teacherExams.length || !exam) {
    return (
      <>
        {renderTabBar()}
        <div className="panel-card">
          <p className="empty-state">
            No approved online examinations with student attempts or submissions
            are available for evaluation yet.
          </p>
        </div>
      </>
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
    const descCount = questions.filter((q) => q.type === 'descriptive').length;
    const examTotalMarks = Number(exam.totalMarks) || objMax + descMax;

    // Absent student
    if (attStatus === 'Absent') {
      return {
        stu,
        attRec,
        attStatus: 'Absent',
        hasOnlineAnswers: false,
        canEnterMarks: false,
        objectiveComplete: false,
        hasDescriptive: descCount > 0,
        descCount,
        evaluatedDescCount: 0,
        pendingDescCount: 0,
        objMax,
        descMax,
        examTotalMarks,
        objectiveText: 'Absent',
        descriptiveText: 'Absent',
        objectiveMarks: null,
        descriptiveMarks: null,
        rawMarks: '',
        remarks: savedEntry.remarks || 'Absent – did not attempt examination',
        isEvaluated: false,
        needsManualGrading: false,
        readyForApproval: false,
        evalStatus: 'Absent',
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
        objectiveComplete: false,
        hasDescriptive: descCount > 0,
        descCount,
        evaluatedDescCount: 0,
        pendingDescCount: 0,
        objMax,
        descMax,
        examTotalMarks,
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
        readyForApproval: false,
        evalStatus: attStatus === 'In Progress' ? 'In Progress' : 'Not Submitted',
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
    let evaluatedDescCount = 0;
    let pendingDescCount = 0;
    let objectiveComplete = objMax === 0;

    if (hasOnlineAnswers) {
      autoEval = evaluateExamResponses(
        questions,
        attRec.answers,
        attRec.descriptiveScores || {},
        attRec.descriptiveFeedback || {},
        attRec.objectiveOverrides || {},
        attRec.objectiveFeedback || {}
      );
      objMarks = autoEval.objectiveScore;
      objectiveComplete = true;
      evaluatedDescCount = autoEval.evaluatedDescriptiveCount;
      pendingDescCount = autoEval.pendingDescriptiveCount;
      needsManual = pendingDescCount > 0;
      descMarks = autoEval.hasDescriptive
        ? needsManual
          ? null
          : autoEval.descriptiveScore
        : null;
    } else if (objMarks !== null && objMarks !== undefined) {
      objectiveComplete = true;
    }

    // Resolve total marks: explicit saved/edited draft value, else combined objective + descriptive
    let rawMarks = String(savedEntry.marks ?? '').trim();
    if (rawMarks === '' && autoEval && !needsManual) {
      rawMarks = String(autoEval.totalObtained);
    } else if (
      rawMarks === '' &&
      !needsManual &&
      objMarks !== null &&
      objMarks !== undefined &&
      descMarks !== null &&
      descMarks !== undefined
    ) {
      rawMarks = String(
        Math.round((Number(objMarks) + Number(descMarks)) * 100) / 100
      );
    }
    const effectiveManualPending =
      hasOnlineAnswers &&
      needsManual &&
      String(savedEntry.marks ?? '').trim() === '';

    const objectiveText =
      hasOnlineAnswers && objMax > 0
        ? `${objMarks} / ${objMax}`
        : objMarks !== null && objMarks !== undefined && objMax > 0
          ? `${objMarks} / ${objMax}`
          : objMax > 0
            ? '—'
            : 'N/A';

    const descriptiveText =
      descMax === 0
        ? 'N/A'
        : hasOnlineAnswers
          ? needsManual
            ? 'Pending'
            : `${descMarks} / ${descMax}`
          : descMarks !== null && descMarks !== undefined
            ? `${descMarks} / ${descMax}`
            : '—';

    if (rawMarks === '' || effectiveManualPending) {
      return {
        stu,
        attRec,
        attStatus: 'Submitted',
        hasOnlineAnswers,
        canEnterMarks: isEditable,
        objectiveComplete,
        hasDescriptive: descCount > 0,
        descCount,
        evaluatedDescCount,
        pendingDescCount: hasOnlineAnswers ? pendingDescCount : descCount,
        objMax,
        descMax,
        examTotalMarks,
        objectiveText,
        descriptiveText,
        objectiveMarks: objMarks,
        descriptiveMarks: descMarks,
        rawMarks: '',
        remarks: savedEntry.remarks || '',
        isEvaluated: false,
        needsManualGrading: needsManual,
        readyForApproval: false,
        evalStatus: needsManual
          ? 'Descriptive Evaluation Pending'
          : objectiveComplete
            ? 'Objective Evaluation Completed'
            : 'Pending Evaluation',
        percentText: '—',
        grade: '—',
        result: 'Pending Evaluation'
      };
    }

    const calc = calculateGrade(rawMarks, examTotalMarks, exam.passingMarks);
    const descCompleted = descCount > 0 && !needsManual;
    return {
      stu,
      attRec,
      attStatus: 'Submitted',
      hasOnlineAnswers,
      canEnterMarks: isEditable,
      objectiveComplete: true,
      hasDescriptive: descCount > 0,
      descCount,
      evaluatedDescCount: hasOnlineAnswers ? evaluatedDescCount : descCount,
      pendingDescCount: 0,
      objMax,
      descMax,
      examTotalMarks,
      objectiveText,
      descriptiveText,
      objectiveMarks: objMarks,
      descriptiveMarks: descMarks,
      rawMarks,
      remarks: savedEntry.remarks || '',
      isEvaluated: true,
      needsManualGrading: false,
      readyForApproval: true,
      evalStatus: descCompleted
        ? 'Descriptive Evaluation Completed'
        : 'Ready for Admin Approval',
      percentText: `${calc.percent}%`,
      grade: calc.grade,
      result: calc.result
    };
  });

  const q = search.trim().toLowerCase();
  const visibleRows = rows.filter((r) => {
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'OBJECTIVE_DONE' && !r.objectiveComplete) return false;
      else if (statusFilter === 'DESC_PENDING' && !(r.attStatus === 'Submitted' && r.hasDescriptive && r.needsManualGrading)) return false;
      else if (statusFilter === 'DESC_DONE' && !(r.attStatus === 'Submitted' && r.hasDescriptive && r.hasOnlineAnswers && !r.needsManualGrading)) return false;
      else if (statusFilter === 'READY_APPROVAL' && !r.readyForApproval) return false;
      else if (
        !['OBJECTIVE_DONE', 'DESC_PENDING', 'DESC_DONE', 'READY_APPROVAL'].includes(statusFilter) &&
        r.result !== statusFilter
      ) {
        return false;
      }
    }
    if (!q) return true;
    return (
      r.stu.id.toLowerCase().includes(q) || r.stu.name.toLowerCase().includes(q)
    );
  });

  const submittedRows = rows.filter((r) => r.attStatus === 'Submitted');
  const descriptiveSubmissionRows = submittedRows.filter(
    (r) => r.hasOnlineAnswers && r.hasDescriptive
  );
  const allSubmittedReady =
    submittedRows.length > 0 &&
    submittedRows.every((r) => r.isEvaluated && !r.needsManualGrading);

  const summary = {
    totalStudents: rows.length,
    submitted: submittedRows.length,
    objectiveCompleted: submittedRows.filter((r) => r.objectiveComplete).length,
    descriptivePending: descriptiveSubmissionRows.filter(
      (r) => r.needsManualGrading
    ).length,
    descriptiveCompleted: descriptiveSubmissionRows.filter(
      (r) => !r.needsManualGrading
    ).length,
    readyForApproval: allSubmittedReady
      ? submittedRows.length
      : submittedRows.filter((r) => r.readyForApproval).length
  };

  const openEvaluationModal = (r) => {
    openModal?.({
      title: `${r.needsManualGrading ? 'Evaluate Descriptive Answers' : 'Review Evaluation'} — ${r.stu.name}`,
      wide: true,
      render: (close) => (
        <ReviewAnswersModal
          exam={exam}
          student={r.stu}
          attRecord={r.attRec}
          readOnly={!isEditable}
          showToast={showToast}
          onClose={close}
          onSaveProgress={(
            evaluation,
            descScores,
            descFeedback,
            objOverrides,
            objFeedback
          ) => {
            mutateState((draft) => {
              const rec = draft.examAttendance?.[exam.id]?.[r.stu.id];
              if (rec) {
                rec.descriptiveScores = descScores;
                rec.descriptiveFeedback = descFeedback;
                rec.objectiveOverrides = objOverrides;
                rec.objectiveFeedback = objFeedback;
                rec.objectiveScore = evaluation.objectiveScore;
                rec.objectiveMax = evaluation.objectiveMax;
                rec.descriptiveMax = evaluation.descriptiveMax;
                rec.manualEvaluated = evaluation.allDescriptiveEvaluated;
                rec.lastEvaluatedAt = formatNowTimestamp();
              }
            });
            // Keep provisional objective score recorded; only update total if all descriptive are done
            if (evaluation.allDescriptiveEvaluated) {
              updateStudentDraft(r.stu.id, {
                marks: String(evaluation.totalObtained),
                objectiveMarks: evaluation.objectiveScore,
                descriptiveMarks: evaluation.descriptiveScore
              });
            } else {
              updateStudentDraft(r.stu.id, {
                objectiveMarks: evaluation.objectiveScore,
                descriptiveMarks: null
              });
            }
            close();
            showToast(
              'success',
              `Evaluation progress saved for ${r.stu.name} (${evaluation.evaluatedDescriptiveCount}/${evaluation.evaluatedDescriptiveCount + evaluation.pendingDescriptiveCount} descriptive graded).`
            );
          }}
          onApply={(
            evaluation,
            descScores,
            descFeedback,
            objOverrides,
            objFeedback
          ) => {
            mutateState((draft) => {
              const rec = draft.examAttendance?.[exam.id]?.[r.stu.id];
              if (rec) {
                rec.descriptiveScores = descScores;
                rec.descriptiveFeedback = descFeedback;
                rec.objectiveOverrides = objOverrides;
                rec.objectiveFeedback = objFeedback;
                rec.objectiveScore = evaluation.objectiveScore;
                rec.objectiveMax = evaluation.objectiveMax;
                rec.descriptiveMax = evaluation.descriptiveMax;
                rec.manualEvaluated = evaluation.allDescriptiveEvaluated;
                rec.lastEvaluatedAt = formatNowTimestamp();
              }
            });
            if (evaluation.allDescriptiveEvaluated) {
              updateStudentDraft(r.stu.id, {
                marks: String(evaluation.totalObtained),
                objectiveMarks: evaluation.objectiveScore,
                descriptiveMarks: evaluation.hasDescriptive
                  ? evaluation.descriptiveScore
                  : null
              });
              close();
              showToast(
                'success',
                `Applied combined score ${evaluation.totalObtained}/${exam.totalMarks} for ${r.stu.name}.`
              );
            } else {
              updateStudentDraft(r.stu.id, {
                marks: '',
                objectiveMarks: evaluation.objectiveScore,
                descriptiveMarks: null
              });
              close();
              showToast(
                'info',
                `Saved partial progress for ${r.stu.name}. ${evaluation.pendingDescriptiveCount} descriptive question(s) still pending.`
              );
            }
          }}
        />
      )
    });
  };

  const persistDraftMarks = (nextStatus, historyNote) => {
    for (const r of rows) {
      if (r.rawMarks !== '') {
        const num = Number(r.rawMarks);
        if (Number.isNaN(num) || num < 0 || num > r.examTotalMarks) {
          showToast(
            'error',
            `Marks for ${r.stu.name} must be between 0 and ${r.examTotalMarks}.`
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
          r.examTotalMarks > 0
            ? Math.round((Number(r.rawMarks) / r.examTotalMarks) * 100)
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
    <>
      {renderTabBar()}
      <article className="panel-card">
        {/* Course, Subject, Examination, Search & Evaluation Status Filters */}
        <div className="ev-filter-grid">
          <select
            className="form-select"
            aria-label="Filter by course"
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setSubjectFilter('ALL');
              setSearch('');
            }}
          >
            <option value="ALL">All Courses</option>
            {availableCourses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setSearch('');
            }}
          >
            <option value="ALL">All Subjects</option>
            {availableSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name}
              </option>
            ))}
          </select>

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
            {filteredExams.map((ex) => {
              const exCrs = state.courses.find(
                (c) => c.courseId === ex.courseId
              );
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
            aria-label="Filter by evaluation status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Evaluation Statuses</option>
            <option value="OBJECTIVE_DONE">Objective Evaluation Completed</option>
            <option value="DESC_PENDING">Descriptive Evaluation Pending</option>
            <option value="DESC_DONE">Descriptive Evaluation Completed</option>
            <option value="READY_APPROVAL">Ready for Admin Approval</option>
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
            This examination is currently <strong>{exam.approvalStatus}</strong>{' '}
            in Examination Management. Student evaluation and result submission
            open only after Admin approves the examination.
          </div>
        )}

        {exam.adminRemarks && (
          <div className="info-banner" style={{ marginBottom: '14px' }}>
            <strong>Admin Remarks:</strong> {exam.adminRemarks}
          </div>
        )}

        {/* Evaluation Dashboard — 6 Summary Cards */}
        <div className="ev-summary-grid">
          <div className="ev-summary-card is-navy">
            <span>Total Students</span>
            <strong>{summary.totalStudents}</strong>
          </div>
          <div className="ev-summary-card">
            <span>Submitted</span>
            <strong>{summary.submitted}</strong>
          </div>
          <div className="ev-summary-card">
            <span>Objective Evaluation Completed</span>
            <strong>{summary.objectiveCompleted}</strong>
          </div>
          <div className="ev-summary-card is-amber">
            <span>Descriptive Evaluation Pending</span>
            <strong>{summary.descriptivePending}</strong>
          </div>
          <div className="ev-summary-card is-green">
            <span>Descriptive Evaluation Completed</span>
            <strong>{summary.descriptiveCompleted}</strong>
          </div>
          <div className="ev-summary-card is-navy">
            <span>Results Ready for Admin Approval</span>
            <strong>{summary.readyForApproval}</strong>
          </div>
        </div>

        {/* Dedicated Evaluate Descriptive Answers Section */}
        {descriptiveSubmissionRows.length > 0 && (
          <section className="ev-desc-section">
            <div className="ev-desc-header">
              <div>
                <h3>Evaluate Descriptive Answers</h3>
                <small>
                  Objective questions are auto-graded. Review each student&apos;s
                  written answers alongside the teacher/Admin-only reference
                  answer and save progress anytime.
                </small>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span className="ev-status-pill is-pending">
                  {summary.descriptivePending} Pending
                </span>
                <span className="ev-status-pill is-evaluated">
                  {summary.descriptiveCompleted} Completed
                </span>
              </div>
            </div>

            <div className="ev-desc-list">
              {descriptiveSubmissionRows.map((r) => (
                <div key={r.stu.id} className="ev-desc-card">
                  <div className="ev-desc-card-top">
                    <div>
                      <strong style={{ color: '#142b4a', fontSize: '0.9rem' }}>
                        {r.stu.name}
                      </strong>
                      <div style={{ fontSize: '0.78rem', color: '#5b6b82' }}>
                        {r.stu.id}
                      </div>
                    </div>
                    <span
                      className={`ev-status-pill ${
                        r.needsManualGrading ? 'is-pending' : 'is-evaluated'
                      }`}
                    >
                      {r.needsManualGrading ? 'Pending Evaluation' : 'Evaluated'}
                    </span>
                  </div>

                  <div className="ev-desc-card-meta">
                    <span>Objective: <strong>{r.objectiveText}</strong></span>
                    <span>
                      Descriptive:{' '}
                      <strong>
                        {r.evaluatedDescCount}/{r.descCount} graded
                      </strong>
                    </span>
                    {r.attRec?.submissionTime && (
                      <span>Submitted: {r.attRec.submissionTime}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm ${
                      r.needsManualGrading && isEditable
                        ? 'btn-primary'
                        : 'btn-view'
                    }`}
                    onClick={() => openEvaluationModal(r)}
                  >
                    {!isEditable
                      ? 'View Evaluation'
                      : r.needsManualGrading
                        ? 'Evaluate Descriptive'
                        : 'Edit Evaluation'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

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
                    <td>
                      {r.attStatus === 'Absent' ? (
                        <span className="trp-muted">Absent</span>
                      ) : (
                        <strong>{r.objectiveText}</strong>
                      )}
                    </td>
                    <td>
                      {r.attStatus === 'Absent' ? (
                        <span className="trp-muted">Absent</span>
                      ) : r.needsManualGrading ? (
                        <div className="tr-desc-pending-cell">
                          <span className="ev-status-pill is-pending">Pending</span>
                          {r.descCount > 1 && r.evaluatedDescCount > 0 && (
                            <small className="tr-sub-note">
                              {r.evaluatedDescCount}/{r.descCount} graded
                            </small>
                          )}
                        </div>
                      ) : (
                        <strong>{r.descriptiveText}</strong>
                      )}
                    </td>
                    <td>
                      {r.attStatus === 'Absent' ? (
                        <StatusBadge status="Absent" />
                      ) : r.hasOnlineAnswers && r.needsManualGrading ? (
                        <div className="tr-marks-stack">
                          <span className="ev-status-pill is-pending">Pending</span>
                          {r.objMax > 0 && (
                            <small className="tr-sub-note">
                              Obj: {r.objectiveText}
                            </small>
                          )}
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() => openEvaluationModal(r)}
                          >
                            {r.canEnterMarks ? 'Grade Descriptive' : 'View Answers'}
                          </button>
                        </div>
                      ) : r.canEnterMarks ? (
                        <div className="tr-marks-stack">
                          <div className="tr-marks-out-of">
                            <input
                              type="number"
                              className="form-input tr-marks-input"
                              aria-label={`Total marks obtained for ${r.stu.name} out of ${r.examTotalMarks}`}
                              min="0"
                              max={r.examTotalMarks}
                              value={r.rawMarks}
                              onChange={(e) =>
                                updateStudentDraft(r.stu.id, {
                                  marks: e.target.value
                                })
                              }
                            />
                            <span className="tr-marks-max">
                              / {r.examTotalMarks}
                            </span>
                          </div>
                          {r.hasOnlineAnswers && (
                            <button
                              type="button"
                              className="btn btn-view btn-sm"
                              onClick={() => openEvaluationModal(r)}
                            >
                              Review Answers
                            </button>
                          )}
                        </div>
                      ) : r.hasOnlineAnswers ? (
                        <div className="tr-marks-stack">
                          <strong>
                            {r.rawMarks !== ''
                              ? `${r.rawMarks} / ${r.examTotalMarks}`
                              : '—'}
                          </strong>
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() => openEvaluationModal(r)}
                          >
                            View Answers
                          </button>
                        </div>
                      ) : (
                        <strong>
                          {r.rawMarks !== ''
                            ? `${r.rawMarks} / ${r.examTotalMarks}`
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
                    r.attStatus === 'Absent'
                      ? 'Absent'
                      : r.needsManualGrading
                        ? 'Pending'
                        : r.rawMarks !== ''
                          ? `${r.rawMarks} / ${r.examTotalMarks}`
                          : '—',
                    r.examTotalMarks,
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
                  <thead><tr><th>Student ID</th><th>Name</th><th>Submission</th><th>Objective</th><th>Descriptive</th><th>Total Obtained</th><th>%</th><th>Grade</th><th>Status</th></tr></thead>
                  <tbody>${visibleRows
                    .map(
                      (r) =>
                        `<tr><td>${escapeHtml(r.stu.id)}</td><td>${escapeHtml(r.stu.name)}</td><td>${escapeHtml(r.attStatus)}</td><td>${escapeHtml(r.objectiveText)}</td><td>${escapeHtml(r.descriptiveText)}</td><td>${escapeHtml(r.attStatus === 'Absent' ? 'Absent' : r.needsManualGrading ? 'Pending' : r.rawMarks !== '' ? `${r.rawMarks} / ${r.examTotalMarks}` : '—')}</td><td>${escapeHtml(r.percentText)}</td><td>${escapeHtml(r.grade)}</td><td>${escapeHtml(r.result)}</td></tr>`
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
    </>
  );
}
