import { useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import {
  downloadCsvFile,
  escapeHtml,
  formatDate,
  formatNowTimestamp,
  formatTimeRange,
  openPrintDocument
} from '../../utils/formatters.js';
import {
  computeExamSummary,
  validateExamQuestions
} from '../../utils/examEvaluation.js';
import {
  ExamQuestionsEditor,
  ExamStudentPreviewModal
} from './ExamQuestionsEditor.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function ExamFormModal({ state, existing, onClose, onSave, showToast }) {
  const initialSub = existing
    ? state.subjects.find((s) => s.id === existing.subjectId)
    : state.subjects[0];
  const [name, setName] = useState(existing?.name || '');
  const [courseId, setCourseId] = useState(
    existing?.courseId || initialSub?.courseId || state.courses[0]?.courseId || ''
  );
  const [subjectId, setSubjectId] = useState(
    existing?.subjectId || initialSub?.id || ''
  );
  const [date, setDate] = useState(existing?.date || '2026-12-22');
  const [startTime, setStartTime] = useState(existing?.startTime || '10:00');
  const [endTime, setEndTime] = useState(existing?.endTime || '12:00');
<<<<<<< HEAD
  const [totalMarks, setTotalMarks] = useState(existing?.totalMarks || 50);
  const [passingMarks, setPassingMarks] = useState(existing?.passingMarks || 20);
  const [testFormat, setTestFormat] = useState(
    existing?.testFormat || 'Descriptive & Objective'
  );
=======
  const [passingMarks, setPassingMarks] = useState(existing?.passingMarks || 1);
>>>>>>> bc39fbc75a7d0fa4bf86cb94b4c924e1acc2a152
  const [instructions, setInstructions] = useState(existing?.instructions || '');
  const [questions, setQuestions] = useState(() =>
    Array.isArray(existing?.questions) ? existing.questions : []
  );
  const [previewOpen, setPreviewOpen] = useState(false);

  const courseSubjects = state.subjects.filter((s) => s.courseId === courseId);
  const activeSub = state.subjects.find((s) => s.id === subjectId);
  const activeCourse = state.courses.find((c) => c.courseId === courseId);
  const summary = computeExamSummary(questions, startTime, endTime);
  const effectiveTotalMarks = summary.totalMarks;

  const savePayload = (submitForApproval) => {
    if (
      !name.trim() ||
      !date ||
      !startTime ||
      !endTime ||
      !instructions.trim() ||
      !activeSub
    ) {
      showToast('error', 'Please complete all required examination fields.');
      return;
    }
    if (endTime <= startTime) {
      showToast('error', 'End time must be after start time.');
      return;
    }

    if (submitForApproval) {
      const qErr = validateExamQuestions(questions, passingMarks);
      if (qErr) {
        showToast('error', qErr);
        return;
      }
    } else if (effectiveTotalMarks > 0 && Number(passingMarks) > effectiveTotalMarks) {
      showToast('error', `Passing marks cannot exceed total marks (${effectiveTotalMarks}).`);
      return;
    }

    const approvalStatus = submitForApproval ? 'Pending Admin Approval' : 'Draft';
    onSave(
      {
        id: existing?.id || TeacherERPService.generateId('EXM'),
        name: name.trim(),
        courseId: activeSub.courseId,
        subjectId: activeSub.id,
        subjectCode: activeSub.code,
        batch: activeSub.batch,
        assignedTeacherId: state.teacher.erpId,
        assignedTeacherName: state.teacher.name,
        academicSession: state.teacher.academicSession,
        date,
        startTime,
        endTime,
        time: formatTimeRange(startTime, endTime),
        durationMinutes: summary.durationMinutes || 60,
        totalMarks: effectiveTotalMarks > 0 ? effectiveTotalMarks : Number(existing?.totalMarks || 0),
        passingMarks: Number(passingMarks),
        testFormat,
        instructions: instructions.trim(),
        mode: 'Online',
        questions,
        approvalStatus,
        status: approvalStatus,
        adminRemarks: submitForApproval ? '' : existing?.adminRemarks || '',
        retestStudents: existing?.retestStudents || [],
        resultStatus: existing?.resultStatus || 'Draft',
        approvalHistory: existing?.approvalHistory || []
      },
      submitForApproval
    );
  };

  if (previewOpen) {
    return (
      <ExamStudentPreviewModal
        examName={name}
        courseLabel={activeCourse?.name || courseId}
        subjectLabel={activeSub ? `${activeSub.code} – ${activeSub.name}` : ''}
        batch={activeSub?.batch || ''}
        durationLabel={summary.durationLabel}
        totalMarks={effectiveTotalMarks}
        passingMarks={passingMarks}
        instructions={instructions}
        questions={questions}
        onClose={() => setPreviewOpen(false)}
      />
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        savePayload(true);
      }}
    >
      {(existing?.approvalStatus === 'Rejected' ||
        existing?.approvalStatus === 'Returned for Correction') &&
        existing?.adminRemarks && (
          <div className="role-banner is-warning" style={{ marginBottom: '14px' }}>
            <strong>Admin Remarks:</strong> {existing.adminRemarks}
          </div>
        )}

      <div className="form-grid">
        <div className="form-group is-full">
          <label className="form-label" htmlFor="ef-name">
            Examination Name
          </label>
          <input
            id="ef-name"
            className="form-input"
            placeholder="e.g., Data Science – End-Semester Online Examination"
            value={name}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-course">
            Assigned Course
          </label>
          <select
            id="ef-course"
            className="form-select"
            value={courseId}
            required
            onChange={(e) => {
              const nextCourse = e.target.value;
              setCourseId(nextCourse);
              const first = state.subjects.find((s) => s.courseId === nextCourse);
              setSubjectId(first?.id || '');
            }}
          >
            {state.courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-sub">
            Subject
          </label>
          <select
            id="ef-sub"
            className="form-select"
            value={subjectId}
            required
            onChange={(e) => setSubjectId(e.target.value)}
          >
            {courseSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-meta">
            Batch (Auto-selected)
          </label>
          <input
            id="ef-meta"
            className="form-input"
            value={activeSub?.batch || ''}
            disabled
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-format">
            Examination Format
          </label>
          <select
            id="ef-format"
            className="form-select"
            value={testFormat}
            onChange={(e) => setTestFormat(e.target.value)}
          >
            <option value="Descriptive & Objective">Descriptive &amp; Objective</option>
            <option value="Descriptive">Descriptive</option>
            <option value="Objective">Objective</option>
            <option value="Practical Assessment">Practical Assessment</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-date">
            Examination Date
          </label>
          <input
            id="ef-date"
            type="date"
            className="form-input"
            value={date}
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-start">
            Start Time
          </label>
          <input
            id="ef-start"
            type="time"
            className="form-input"
            value={startTime}
            required
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-end">
            End Time
          </label>
          <input
            id="ef-end"
            type="time"
            className="form-input"
            value={endTime}
            required
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-total">
            Total Marks (Auto-calculated from questions)
          </label>
          <input
            id="ef-total"
            type="number"
            className="form-input"
            value={effectiveTotalMarks}
            readOnly
            disabled
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ef-pass">
            Passing Marks
          </label>
          <input
            id="ef-pass"
            type="number"
            min="1"
            max={Math.max(1, effectiveTotalMarks || 200)}
            className="form-input"
            value={passingMarks}
            required
            onChange={(e) => setPassingMarks(e.target.value)}
          />
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="ef-inst">
            Examination Instructions
          </label>
          <textarea
            id="ef-inst"
            className="form-textarea"
            placeholder="Enter instructions for students"
            value={instructions}
            required
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>
      </div>

      {/* Inline Question Builder */}
      <ExamQuestionsEditor
        questions={questions}
        onChange={setQuestions}
        showToast={showToast}
      />

      {/* Live Examination Summary */}
      <div
        className="results-summary-grid"
        style={{ marginTop: '16px', marginBottom: '4px' }}
        aria-label="Examination Summary"
      >
        <div className="result-summary-card">
          <span>Total Questions</span>
          <strong>{summary.totalQuestions}</strong>
        </div>
        <div className="result-summary-card">
          <span>Total Marks</span>
          <strong>{summary.totalMarks}</strong>
        </div>
        <div className="result-summary-card">
          <span>Objective</span>
          <strong>{summary.objectiveCount}</strong>
        </div>
        <div className="result-summary-card">
          <span>Descriptive</span>
          <strong>{summary.descriptiveCount}</strong>
        </div>
        <div className="result-summary-card">
          <span>Duration</span>
          <strong>{summary.durationLabel}</strong>
        </div>
        <div className="result-summary-card">
          <span>Passing Marks</span>
          <strong>{passingMarks}</strong>
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-view"
          onClick={() => setPreviewOpen(true)}
        >
          Preview Examination
        </button>
        <button
          type="button"
          className="btn btn-edit"
          onClick={() => savePayload(false)}
        >
          Save as Draft
        </button>
        <button type="submit" className="btn btn-primary">
          Submit to Admin for Approval
        </button>
      </div>
    </form>
  );
}

export default function TeacherExaminations({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  const [tab, setTab] = useState('LIST');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [attExamId, setAttExamId] = useState('ALL');
  const [attCourseId, setAttCourseId] = useState('ALL');
  const [attBatch, setAttBatch] = useState('ALL');
  const [attStatus, setAttStatus] = useState('ALL');
  const [attSearch, setAttSearch] = useState('');

  const filteredExams = state.examinations.filter((ex) => {
    if (
      statusFilter !== 'ALL' &&
      ex.approvalStatus !== statusFilter &&
      ex.status !== statusFilter
    ) {
      return false;
    }
    if (subjectFilter !== 'ALL' && ex.subjectId !== subjectFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const sub = state.subjects.find((s) => s.id === ex.subjectId);
    return (
      ex.name.toLowerCase().includes(q) ||
      ex.batch.toLowerCase().includes(q) ||
      (sub &&
        (sub.code.toLowerCase().includes(q) || sub.name.toLowerCase().includes(q)))
    );
  });

  const handleOpenExamModal = (existing = null) => {
    openModal({
      title: existing ? 'Edit & Submit Examination' : 'Create Examination',
      wide: true,
      render: (close) => (
        <ExamFormModal
          state={state}
          existing={existing}
          onClose={close}
          showToast={showToast}
          onSave={(payload, submitted) => {
            mutateState((draft) => {
              const targetIdx = draft.erpExaminations.findIndex(
                (item) => item.id === payload.id
              );
              if (submitted) {
                payload.approvalHistory = [
                  {
                    action: existing
                      ? 'Resubmitted for Admin Approval'
                      : 'Submitted for Admin Approval',
                    by: draft.teacher.name,
                    date: formatNowTimestamp(),
                    note: 'Awaiting Admin review.'
                  },
                  ...(payload.approvalHistory || [])
                ];
                draft.adminNotifications = draft.adminNotifications || [];
                draft.adminNotifications.unshift({
                  id: TeacherERPService.generateId('ANTF'),
                  category: 'Exam Approval Request',
                  message: `${draft.teacher.name} submitted "${payload.name}" (${payload.batch}) for Admin approval.`,
                  time: formatNowTimestamp(),
                  unread: true
                });
              }
              if (targetIdx >= 0) {
                Object.assign(draft.erpExaminations[targetIdx], payload);
              } else {
                draft.erpExaminations.unshift(payload);
              }
            });
            close();
            showToast(
              'success',
              submitted
                ? `"${payload.name}" submitted for Admin approval.`
                : `"${payload.name}" saved as Draft.`
            );
          }}
        />
      )
    });
  };

  // Attendance tab rows
  const approvedExams = state.examinations.filter(
    (e) => e.approvalStatus === 'Approved'
  );
  const batches = [...new Set(state.courses.map((c) => c.batch))];
  const allAttRows = [];
  approvedExams.forEach((ex) => {
    if (attExamId !== 'ALL' && ex.id !== attExamId) return;
    if (attCourseId !== 'ALL' && ex.courseId !== attCourseId) return;
    if (attBatch !== 'ALL' && ex.batch !== attBatch) return;
    const crs = state.courses.find((c) => c.courseId === ex.courseId);
    const attMap = state.examAttendance?.[ex.id] || {};
    state.students
      .filter((stu) => stu.courseId === ex.courseId && stu.batch === ex.batch)
      .forEach((stu) => {
        const rec = attMap[stu.id] || {
          status: 'Not Started',
          startTime: '',
          submissionTime: ''
        };
        allAttRows.push({
          examId: ex.id,
          examName: ex.name,
          courseName: crs?.name || ex.courseId,
          batch: ex.batch,
          studentId: stu.id,
          studentName: stu.name,
          status: rec.status || 'Not Started',
          startTime: rec.startTime || '—',
          submissionTime: rec.submissionTime || '—'
        });
      });
  });

  const attSummary = {
    total: allAttRows.length,
    submitted: allAttRows.filter((r) => r.status === 'Submitted').length,
    inProgress: allAttRows.filter((r) => r.status === 'In Progress').length,
    absent: allAttRows.filter((r) => r.status === 'Absent').length
  };
  attSummary.appeared = attSummary.submitted + attSummary.inProgress;

  const qAtt = attSearch.trim().toLowerCase();
  const visibleAttRows = allAttRows.filter((r) => {
    if (attStatus !== 'ALL' && r.status !== attStatus) return false;
    if (!qAtt) return true;
    return (
      r.studentId.toLowerCase().includes(qAtt) ||
      r.studentName.toLowerCase().includes(qAtt)
    );
  });

  return (
    <>
      <div className="section-header-row section-header-row--end">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => handleOpenExamModal(null)}
        >
          + Create Examination
        </button>
      </div>

      <div className="tab-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'LIST' ? 'is-active' : ''}`}
          onClick={() => setTab('LIST')}
        >
          Examinations &amp; Approval Status
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'ATTENDANCE' ? 'is-active' : ''}`}
          onClick={() => setTab('ATTENDANCE')}
        >
          Examination Attendance
        </button>
      </div>

      {tab === 'LIST' ? (
        <article className="panel-card">
          <div className="filter-bar">
            <input
              type="search"
              className="form-input"
              placeholder="Search examination name, subject, or batch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="form-select"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
            >
              <option value="ALL">All Subjects</option>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} – {s.name}
                </option>
              ))}
            </select>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Approval &amp; Exam Statuses</option>
              {[
                'Draft',
                'Pending Admin Approval',
                'Approved',
                'Rejected',
                'Returned for Correction',
                'Scheduled',
                'Completed'
              ].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Examination</th>
                  <th>Course, Subject &amp; Batch</th>
                  <th>Date &amp; Time</th>
                  <th>Marks (Pass / Total)</th>
                  <th>Online Questions</th>
                  <th>Approval &amp; Schedule Status</th>
                  <th className="table-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExams.length ? (
                  filteredExams.map((ex) => {
                    const sub = state.subjects.find((s) => s.id === ex.subjectId);
                    const crs = state.courses.find(
                      (c) => c.courseId === ex.courseId
                    );
                    const canEdit =
                      ex.approvalStatus === 'Draft' ||
                      ex.approvalStatus === 'Rejected' ||
                      ex.approvalStatus === 'Returned for Correction';
                    return (
                      <tr key={ex.id}>
                        <td>
                          <strong>{ex.name}</strong>
                          <span
                            className="badge"
                            style={{
                              marginLeft: '8px',
                              background:
                                (ex.testFormat || '').startsWith('Descriptive') &&
                                ex.testFormat !== 'Descriptive & Objective'
                                  ? '#fff7ed'
                                  : ex.testFormat === 'Objective'
                                    ? '#e9f3fd'
                                    : '#eef2ff',
                              color:
                                (ex.testFormat || '').startsWith('Descriptive') &&
                                ex.testFormat !== 'Descriptive & Objective'
                                  ? '#b45309'
                                  : ex.testFormat === 'Objective'
                                    ? '#1d4ed8'
                                    : '#3730a3',
                              fontSize: '0.7rem'
                            }}
                          >
                            {ex.testFormat || 'Descriptive & Objective'}
                          </span>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            {ex.instructions.slice(0, 68)}
                            {ex.instructions.length > 68 ? '...' : ''}
                          </small>
                          {ex.adminRemarks && (
                            <div
                              style={{
                                marginTop: '4px',
                                fontSize: '0.78rem',
                                color:
                                  ex.approvalStatus === 'Rejected'
                                    ? 'var(--error-text)'
                                    : 'var(--text-muted)'
                              }}
                            >
                              <strong>Admin Note:</strong> {ex.adminRemarks}
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{crs?.name || sub?.courseName || ''}</strong>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            {ex.subjectCode || sub?.code || ''} &bull; Batch{' '}
                            {ex.batch}
                          </small>
                        </td>
                        <td>
                          <strong>{formatDate(ex.date)}</strong>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            {formatTimeRange(ex.startTime, ex.endTime, ex.time)}
                          </small>
                        </td>
                        <td>
                          {ex.passingMarks} / {ex.totalMarks}
                        </td>
                        <td>
                          {Array.isArray(ex.questions) && ex.questions.length > 0 ? (
                            <button
                              type="button"
                              className="btn btn-view btn-sm"
                              onClick={() => {
                                const sum = computeExamSummary(
                                  ex.questions,
                                  ex.startTime,
                                  ex.endTime
                                );
                                openModal({
                                  title: `Preview — ${ex.name}`,
                                  wide: true,
                                  render: (close) => (
                                    <ExamStudentPreviewModal
                                      examName={ex.name}
                                      courseLabel={crs?.name || ex.courseId}
                                      subjectLabel={`${ex.subjectCode || sub?.code || ''}`}
                                      batch={ex.batch}
                                      durationLabel={sum.durationLabel}
                                      totalMarks={ex.totalMarks}
                                      passingMarks={ex.passingMarks}
                                      instructions={ex.instructions}
                                      questions={ex.questions}
                                      onClose={close}
                                    />
                                  )
                                });
                              }}
                            >
                              {ex.questions.length} Question{ex.questions.length === 1 ? '' : 's'} • Preview
                            </button>
                          ) : (
                            <span
                              style={{
                                color: 'var(--text-muted)',
                                fontSize: '0.8rem'
                              }}
                            >
                              No questions added
                            </span>
                          )}
                        </td>
                        <td>
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '4px'
                            }}
                          >
                            <StatusBadge status={ex.approvalStatus} />
                            {ex.approvalStatus === 'Approved' && (
                              <StatusBadge status={ex.status} />
                            )}
                          </div>
                        </td>
                        <td className="table-actions-col">
                          <div className="btn-group">
                            {canEdit && (
                              <button
                                type="button"
                                className="btn btn-edit btn-sm"
                                onClick={() => handleOpenExamModal(ex)}
                              >
                                {ex.approvalStatus === 'Rejected' ||
                                ex.approvalStatus === 'Returned for Correction'
                                  ? 'Edit & Resubmit'
                                  : 'Edit / Submit'}
                              </button>
                            )}
                            {ex.approvalStatus === 'Approved' && (
                              <button
                                type="button"
                                className="btn btn-view btn-sm"
                                onClick={() => {
                                  setAttExamId(ex.id);
                                  setTab('ATTENDANCE');
                                }}
                              >
                                Attendance
                              </button>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  confirmAction({
                                    title: 'Delete Examination',
                                    message: `Delete "${ex.name}"?`,
                                    confirmLabel: 'Delete',
                                    confirmVariant: 'btn-danger',
                                    onConfirm: () => {
                                      mutateState((draft) => {
                                        draft.erpExaminations =
                                          draft.erpExaminations.filter(
                                            (item) => item.id !== ex.id
                                          );
                                      });
                                      showToast('info', 'Examination removed.');
                                    }
                                  })
                                }
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      No examinations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      ) : (
        <>
          <div
            className="results-summary-grid"
            aria-label="Examination Attendance Summary"
          >
            <div className="result-summary-card">
              <span>Total Students</span>
              <strong>{attSummary.total}</strong>
            </div>
            <div className="result-summary-card">
              <span>Appeared</span>
              <strong>{attSummary.appeared}</strong>
            </div>
            <div className="result-summary-card">
              <span>Submitted</span>
              <strong>{attSummary.submitted}</strong>
            </div>
            <div className="result-summary-card">
              <span>In Progress</span>
              <strong>{attSummary.inProgress}</strong>
            </div>
            <div className="result-summary-card">
              <span>Absent</span>
              <strong>{attSummary.absent}</strong>
            </div>
          </div>

          <article className="panel-card">
            <div className="panel-header">
              <h2 className="panel-title">Examination Attendance Report</h2>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn-view btn-sm"
                  onClick={() => {
                    downloadCsvFile(
                      'teacher-examination-attendance.csv',
                      [
                        'Student ID',
                        'Student Name',
                        'Course',
                        'Batch',
                        'Examination Name',
                        'Examination Status',
                        'Start Time',
                        'Submission Time'
                      ],
                      visibleAttRows.map((r) => [
                        r.studentId,
                        r.studentName,
                        r.courseName,
                        r.batch,
                        r.examName,
                        r.status,
                        r.startTime,
                        r.submissionTime
                      ])
                    );
                    showToast('success', 'Attendance CSV downloaded.');
                  }}
                >
                  Export Attendance Report (CSV)
                </button>
                <button
                  type="button"
                  className="btn btn-view btn-sm"
                  onClick={() => {
                    openPrintDocument(
                      'Examination Attendance Report',
                      `<table>
                        <thead><tr><th>Student ID</th><th>Name</th><th>Course</th><th>Batch</th><th>Examination</th><th>Status</th><th>Start</th><th>Submitted</th></tr></thead>
                        <tbody>${visibleAttRows
                          .map(
                            (r) =>
                              `<tr><td>${escapeHtml(r.studentId)}</td><td>${escapeHtml(r.studentName)}</td><td>${escapeHtml(r.courseName)}</td><td>${escapeHtml(r.batch)}</td><td>${escapeHtml(r.examName)}</td><td>${escapeHtml(r.status)}</td><td>${escapeHtml(r.startTime)}</td><td>${escapeHtml(r.submissionTime)}</td></tr>`
                          )
                          .join('')}</tbody>
                      </table>`
                    );
                  }}
                >
                  Print Attendance Report (PDF)
                </button>
              </div>
            </div>

            <div className="filter-bar">
              <input
                type="search"
                className="form-input"
                placeholder="Search by Student ID or Name..."
                value={attSearch}
                onChange={(e) => setAttSearch(e.target.value)}
              />
              <select
                className="form-select"
                value={attExamId}
                onChange={(e) => setAttExamId(e.target.value)}
              >
                <option value="ALL">
                  All Approved Examinations ({approvedExams.length})
                </option>
                {approvedExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.batch})
                  </option>
                ))}
              </select>
              <select
                className="form-select"
                value={attCourseId}
                onChange={(e) => setAttCourseId(e.target.value)}
              >
                <option value="ALL">All Courses</option>
                {state.courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                className="form-select"
                value={attBatch}
                onChange={(e) => setAttBatch(e.target.value)}
              >
                <option value="ALL">All Batches</option>
                {batches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                className="form-select"
                value={attStatus}
                onChange={(e) => setAttStatus(e.target.value)}
              >
                <option value="ALL">All Attendance Statuses</option>
                {['Not Started', 'In Progress', 'Submitted', 'Absent'].map(
                  (st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Course</th>
                    <th>Batch</th>
                    <th>Examination Name</th>
                    <th>Examination Status</th>
                    <th>Start Time</th>
                    <th>Submission Time</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleAttRows.length ? (
                    visibleAttRows.map((r) => (
                      <tr key={`${r.examId}-${r.studentId}`}>
                        <td>
                          <strong>{r.studentId}</strong>
                        </td>
                        <td>{r.studentName}</td>
                        <td>{r.courseName}</td>
                        <td>{r.batch}</td>
                        <td>{r.examName}</td>
                        <td>
                          <StatusBadge status={r.status} />
                        </td>
                        <td>{r.startTime}</td>
                        <td>{r.submissionTime}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="empty-state">
                        No attendance records match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </>
      )}
    </>
  );
}
