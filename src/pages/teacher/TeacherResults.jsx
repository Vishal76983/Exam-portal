import { useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import {
  calculateGrade,
  downloadCsvFile,
  escapeHtml,
  formatDate,
  formatNowTimestamp,
  openPrintDocument
} from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export default function TeacherResults({
  state,
  mutateState,
  confirmAction,
  showToast
}) {
  const approvedExams = state.examinations.filter(
    (e) => e.approvalStatus === 'Approved'
  );
  const [selectedExamId, setSelectedExamId] = useState(
    () => approvedExams[0]?.id || ''
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [draftsByExam, setDraftsByExam] = useState({});

  const exam =
    approvedExams.find((e) => e.id === selectedExamId) || approvedExams[0];

  if (!exam) {
    return (
      <div className="panel-card">
        <p className="empty-state">
          No Admin-approved examinations available for results entry yet.
        </p>
      </div>
    );
  }

  const sub = state.subjects.find((s) => s.id === exam.subjectId);
  const crs = state.courses.find((c) => c.courseId === exam.courseId);
  const batchStudents = state.students.filter(
    (s) => s.courseId === exam.courseId && s.batch === exam.batch
  );
  const attMap = state.examAttendance?.[exam.id] || {};
  const isEditable =
    exam.resultStatus === 'Draft' ||
    exam.resultStatus === 'Returned for Correction';

  // Build active marks map for selected exam from local React draft or saved ERP state
  const getSavedMap = () => {
    const map = {};
    (state.examResults[exam.id] || []).forEach((r) => {
      map[r.studentId] = {
        marks:
          r.marks !== null && r.marks !== undefined ? String(r.marks) : '',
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

  const rows = batchStudents.map((stu) => {
    const attStatus = attMap[stu.id]?.status || 'Not Started';
    if (attStatus === 'Absent') {
      return {
        stu,
        attStatus,
        canEnterMarks: false,
        rawMarks: '',
        remarks: 'Absent – did not attempt examination',
        isEntered: false,
        percentText: '—',
        grade: '—',
        result: 'Absent'
      };
    }
    if (attStatus === 'Not Started' || attStatus === 'In Progress') {
      return {
        stu,
        attStatus,
        canEnterMarks: false,
        rawMarks: '',
        remarks: `Attendance: ${attStatus}`,
        isEntered: false,
        percentText: '—',
        grade: '—',
        result: attStatus
      };
    }

    const entry = draftMap[stu.id] || { marks: '', remarks: '' };
    const rawMarks = String(entry.marks ?? '').trim();
    if (rawMarks === '') {
      return {
        stu,
        attStatus,
        canEnterMarks: isEditable,
        rawMarks: '',
        remarks: entry.remarks || '',
        isEntered: false,
        percentText: '—',
        grade: '—',
        result: 'Pending'
      };
    }

    const calc = calculateGrade(rawMarks, exam.totalMarks, exam.passingMarks);
    return {
      stu,
      attStatus,
      canEnterMarks: isEditable,
      rawMarks,
      remarks: entry.remarks || '',
      isEntered: true,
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
    entered: rows.filter((r) => r.isEntered).length,
    passed: rows.filter((r) => r.result === 'Pass').length,
    failed: rows.filter((r) => r.result === 'Fail').length,
    pendingOrAbsent: rows.filter(
      (r) => !r.isEntered || r.result === 'Absent'
    ).length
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
          note: `${records.length} student mark(s) recorded.`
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

  const steps = [
    '1. Teacher Enters Marks',
    '2. Draft Saved',
    '3. Submitted to Admin',
    '4. Admin Verified & Approved',
    '5. Published to Students'
  ];
  const stepIndex =
    exam.resultStatus === 'Draft'
      ? 1
      : exam.resultStatus === 'Submitted for Approval' ||
          exam.resultStatus === 'Returned for Correction'
        ? 2
        : exam.resultStatus === 'Approved'
          ? 3
          : 4;

  return (
    <>
      <div className="role-banner is-warning">
        <strong>Result Workflow:</strong> Teacher enters &amp; saves marks &rarr;
        Teacher submits results to Admin &rarr; Admin verifies &amp; approves &rarr;
        Admin publishes results &rarr; Students view results. Teachers cannot publish
        final results.
      </div>

      <article className="panel-card">
        <div className="filter-bar">
          <select
            className="form-select"
            value={exam.id}
            onChange={(e) => {
              setSelectedExamId(e.target.value);
              setSearch('');
              setStatusFilter('ALL');
            }}
          >
            {approvedExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.subjectCode || ''}) – Batch {ex.batch} [
                {ex.resultStatus || 'Draft'}]
              </option>
            ))}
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
            <option value="Pending">Pending</option>
            <option value="Absent">Absent</option>
          </select>
        </div>

        <div className="workflow-bar" style={{ marginBottom: '16px' }}>
          {steps.map((label, idx) => (
            <span
              key={label}
              className={`workflow-step ${idx < stepIndex ? 'done' : idx === stepIndex ? 'current' : ''}`}
            >
              {label}
            </span>
          ))}
        </div>

        <div className="exam-info-grid" style={{ marginBottom: '16px' }}>
          <div className="exam-info-item">
            <small>Examination Name</small>
            <strong>{exam.name}</strong>
          </div>
          <div className="exam-info-item">
            <small>Course &amp; Subject</small>
            <strong>
              {crs?.name || exam.courseId} &bull; {sub?.code || exam.subjectCode}
            </strong>
          </div>
          <div className="exam-info-item">
            <small>Batch &amp; Session</small>
            <strong>
              {exam.batch} (Session {exam.academicSession || '2026–27'})
            </strong>
          </div>
          <div className="exam-info-item">
            <small>Marks &amp; Date</small>
            <strong>
              Pass {exam.passingMarks} / {exam.totalMarks} &bull;{' '}
              {formatDate(exam.date)}
            </strong>
          </div>
          <div className="exam-info-item">
            <small>Result Status</small>
            <div>
              <StatusBadge status={exam.resultStatus || 'Draft'} />
            </div>
          </div>
        </div>

        {exam.adminRemarks && (
          <div className="info-banner" style={{ marginBottom: '14px' }}>
            <strong>Admin Remarks:</strong> {exam.adminRemarks}
          </div>
        )}

        <div className="results-summary-grid" style={{ marginBottom: '16px' }}>
          <div className="result-summary-card">
            <span>Total Students</span>
            <strong>{summary.total}</strong>
          </div>
          <div className="result-summary-card">
            <span>Results Entered</span>
            <strong>{summary.entered}</strong>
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
            <span>Pending / Absent</span>
            <strong>{summary.pendingOrAbsent}</strong>
          </div>
        </div>

        <div className="table-wrap" style={{ marginBottom: '16px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Marks Obtained</th>
                <th>Total Marks</th>
                <th>Percentage</th>
                <th>Grade</th>
                <th>Result Status</th>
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
                      {r.canEnterMarks ? (
                        <input
                          type="number"
                          className="form-input"
                          style={{ minWidth: '80px', maxWidth: '100px' }}
                          min="0"
                          max={exam.totalMarks}
                          value={r.rawMarks}
                          onChange={(e) =>
                            updateStudentDraft(r.stu.id, {
                              marks: e.target.value
                            })
                          }
                        />
                      ) : r.attStatus === 'Absent' ? (
                        <StatusBadge status="Absent" />
                      ) : (
                        <strong>{r.rawMarks || '—'}</strong>
                      )}
                    </td>
                    <td>{exam.totalMarks}</td>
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
                  <td colSpan={8} className="empty-state">
                    No students match your search/filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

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
                    'Marks',
                    'Total Marks',
                    'Percentage',
                    'Grade',
                    'Status',
                    'Remarks'
                  ],
                  visibleRows.map((r) => [
                    r.stu.id,
                    r.stu.name,
                    r.attStatus === 'Absent' ? 'Absent' : r.rawMarks || 'Pending',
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
                  <thead><tr><th>Student ID</th><th>Name</th><th>Marks</th><th>Total</th><th>%</th><th>Grade</th><th>Status</th></tr></thead>
                  <tbody>${visibleRows
                    .map(
                      (r) =>
                        `<tr><td>${escapeHtml(r.stu.id)}</td><td>${escapeHtml(r.stu.name)}</td><td>${escapeHtml(r.attStatus === 'Absent' ? 'Absent' : r.rawMarks || '—')}</td><td>${exam.totalMarks}</td><td>${escapeHtml(r.percentText)}</td><td>${escapeHtml(r.grade)}</td><td>${escapeHtml(r.result)}</td></tr>`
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
                className="btn btn-primary"
                onClick={() => {
                  if (persistDraftMarks('Draft', 'Draft Saved by Teacher')) {
                    showToast('success', 'Marks saved as Draft.');
                  }
                }}
              >
                Save Draft
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const hasMissing = rows.some(
                    (r) => r.attStatus === 'Submitted' && r.rawMarks === ''
                  );
                  if (hasMissing) {
                    showToast(
                      'error',
                      'Enter marks for all Submitted students before sending to Admin.'
                    );
                    return;
                  }
                  confirmAction({
                    title: 'Submit Results to Admin',
                    message: `Submit marks for "${exam.name}" (${exam.batch}) to Admin for verification? Marks will be locked unless Admin returns them for correction.`,
                    confirmLabel: 'Submit to Admin',
                    confirmVariant: 'btn-primary',
                    onConfirm: () => {
                      if (
                        persistDraftMarks(
                          'Submitted for Approval',
                          'Results Submitted to Admin'
                        )
                      ) {
                        showToast(
                          'success',
                          'Results submitted to Admin for verification.'
                        );
                      }
                    }
                  });
                }}
              >
                Submit Results to Admin
              </button>
            </div>
          )}
        </div>
      </article>
    </>
  );
}
