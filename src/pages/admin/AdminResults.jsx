import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { findCourse, findSubject } from '../../utils/adminHelpers.js';
import {
  calculateGrade,
  downloadCsvFile,
  escapeHtml,
  formatNowTimestamp,
  openPrintDocument
} from '../../utils/formatters.js';
import {
  hasExamAttemptsOrSubmissions,
  isOnlineExaminationRecord
} from '../../utils/examEvaluation.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import AdminVivaResultsPanel from './AdminVivaResultsPanel.jsx';

function ResultRemarksModal({ exam, mode, onClose, onSubmit, showToast }) {
  const [text, setText] = useState(exam.adminRemarks || '');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) {
          showToast('error', 'Please enter remarks.');
          return;
        }
        onSubmit(text.trim());
      }}
    >
      <div className="form-group">
        <label className="form-label" htmlFor="res-remarks-input">
          Remarks / Feedback *
        </label>
        <textarea
          id="res-remarks-input"
          className="form-textarea"
          rows={4}
          required
          placeholder="Enter verification remarks for the faculty member..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`btn ${mode === 'reject' ? 'btn-danger' : 'btn-primary'}`}
        >
          Save
        </button>
      </div>
    </form>
  );
}

export default function AdminResults({
  state,
  mutateBoth,
  openModal,
  confirmAction,
  showToast
}) {
  const [activeTab, setActiveTab] = useState('EXAMS');
  const assignmentIdSet = new Set(
    (state.assignments || []).map((a) => String(a.id || '').trim().toUpperCase())
  );
  const candidateExams = (state.erpExaminations || []).filter(
    (e) =>
      isOnlineExaminationRecord(e, assignmentIdSet) &&
      e.moduleType === 'exam' &&
      e.approvalStatus === 'Approved' &&
      hasExamAttemptsOrSubmissions(e, state)
  );

  const [selectedExamId, setSelectedExamId] = useState(() => {
    const pendingFirst = candidateExams.find(
      (e) => e.resultStatus === 'Submitted for Approval'
    );
    return pendingFirst?.id || candidateExams[0]?.id || '';
  });
  const [search, setSearch] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('all');

  const selectedExam =
    candidateExams.find((e) => e.id === selectedExamId) || candidateExams[0];

  if (!selectedExam) {
    return (
      <div className="panel-card">
        <p className="empty-note">
          No approved examinations available for result review.
        </p>
      </div>
    );
  }

  const course = findCourse(state, selectedExam.courseId);
  const subject = findSubject(state, selectedExam.subjectId);
  const batchStudents = AdminERPService.getAllStudents(state).filter(
    (s) =>
      s.courseId === selectedExam.courseId && s.batch === selectedExam.batch
  );
  const attMap = state.examAttendance?.[selectedExam.id] || {};
  const marksRecords = state.examResults?.[selectedExam.id] || [];
  const resultStatus = selectedExam.resultStatus || 'Draft';

  const studentRows = batchStudents.map((stu) => {
    const att = attMap[stu.id]?.status || 'Not Started';
    const rec = marksRecords.find((r) => r.studentId === stu.id);
    const hasMarks =
      rec && rec.marks !== '' && rec.marks !== null && rec.marks !== undefined;
    if (att === 'Absent') {
      return {
        student: stu,
        marks: 'Absent',
        percentage: '—',
        grade: 'F',
        passFail: 'Absent',
        remarks: rec?.remarks || 'Did not attempt examination'
      };
    }
    if (!hasMarks) {
      return {
        student: stu,
        marks: 'Pending',
        percentage: '—',
        grade: '—',
        passFail: 'Pending',
        remarks: rec?.remarks || 'Awaiting faculty marks entry'
      };
    }
    const calc = calculateGrade(
      rec.marks,
      selectedExam.totalMarks,
      selectedExam.passingMarks
    );
    return {
      student: stu,
      marks: Number(rec.marks),
      percentage: `${calc.percent}%`,
      grade: calc.grade,
      passFail: calc.result,
      remarks: rec.remarks || '—'
    };
  });

  const summary = {
    total: studentRows.length,
    entered: studentRows.filter((r) => typeof r.marks === 'number').length,
    passed: studentRows.filter((r) => r.passFail === 'Pass').length,
    failed: studentRows.filter((r) => r.passFail === 'Fail').length,
    absent: studentRows.filter((r) => r.passFail === 'Absent').length
  };

  const q = search.trim().toLowerCase();
  const visibleRows = studentRows.filter((r) => {
    if (outcomeFilter !== 'all' && r.passFail !== outcomeFilter) return false;
    if (!q) return true;
    return `${r.student.id} ${r.student.name} ${r.remarks}`
      .toLowerCase()
      .includes(q);
  });

  const pushTeacherNotice = (erpDraft, category, message) => {
    erpDraft.notifications = erpDraft.notifications || [];
    erpDraft.notifications.unshift({
      id: TeacherERPService.generateId('NTF'),
      title: category,
      category,
      message,
      time: formatNowTimestamp(),
      read: false,
      unread: true
    });
  };

  const openRemarksModal = (mode) => {
    const titles = {
      return: 'Return Results for Correction',
      reject: 'Reject Submitted Results',
      remarks: 'Add Admin Remarks'
    };
    openModal({
      title: titles[mode],
      render: (close) => (
        <ResultRemarksModal
          exam={selectedExam}
          mode={mode}
          onClose={close}
          showToast={showToast}
          onSubmit={(text) => {
            mutateBoth((erpDraft, admDraft) => {
              const target = erpDraft.erpExaminations.find(
                (e) => e.id === selectedExam.id
              );
              if (!target) return;
              target.adminRemarks = text;
              if (mode === 'return') {
                target.resultStatus = 'Returned for Correction';
              } else if (mode === 'reject') {
                target.resultStatus = 'Rejected';
              }
              target.approvalHistory = target.approvalHistory || [];
              target.approvalHistory.unshift({
                action:
                  mode === 'return'
                    ? 'Results Returned for Correction'
                    : mode === 'reject'
                      ? 'Results Rejected by Admin'
                      : 'Admin Added Result Remarks',
                by: admDraft.adminProfile.name,
                date: formatNowTimestamp(),
                note: text
              });
              pushTeacherNotice(
                erpDraft,
                'Result Update',
                `"${target.name}" (${target.batch}) — ${titles[mode]}: ${text}`
              );
              AdminERPService.logActivity(
                admDraft,
                admDraft.adminProfile.name,
                `${titles[mode]} for "${target.name}" (${target.batch}).`
              );
            });
            close();
            showToast('success', 'Result remarks updated.');
          }}
        />
      )
    });
  };

  const pendingVivaCount = (state.vivaSessions || []).filter(
    (v) => v.resultStatus === 'Submitted for Approval'
  ).length;

  const renderTabBar = () => (
    <div className="tab-bar">
      <button
        type="button"
        className={`tab-btn ${activeTab === 'EXAMS' ? 'is-active' : ''}`}
        onClick={() => setActiveTab('EXAMS')}
      >
        Online Exam Results
      </button>
      <button
        type="button"
        className={`tab-btn ${activeTab === 'VIVAS' ? 'is-active' : ''}`}
        onClick={() => setActiveTab('VIVAS')}
      >
        Viva Results Approval{pendingVivaCount > 0 ? ` (${pendingVivaCount})` : ''}
      </button>
    </div>
  );

  if (activeTab === 'VIVAS') {
    return (
      <>
        {renderTabBar()}
        <AdminVivaResultsPanel
          state={state}
          mutateBoth={mutateBoth}
          openModal={openModal}
          confirmAction={confirmAction}
          showToast={showToast}
        />
      </>
    );
  }

  return (
    <>
      {renderTabBar()}
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Results Review &amp; Publication</h2>
        </div>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-view btn-sm"
            onClick={() => {
              downloadCsvFile(
                `${selectedExam.id}-results.csv`,
                [
                  'Student Name',
                  'Student ID',
                  'Course',
                  'Subject',
                  'Examination',
                  'Marks',
                  'Total Marks',
                  'Percentage',
                  'Grade',
                  'Status'
                ],
                visibleRows.map((r) => [
                  r.student.name,
                  r.student.id,
                  course?.name || selectedExam.courseId,
                  subject?.name || selectedExam.subjectCode || '',
                  selectedExam.name,
                  r.marks,
                  selectedExam.totalMarks,
                  r.percentage,
                  r.grade,
                  r.passFail
                ])
              );
              showToast('success', 'Results CSV exported.');
            }}
          >
            Export CSV
          </button>
          <button
            type="button"
            className="btn btn-view btn-sm"
            onClick={() => {
              openPrintDocument(
                `Results Report — ${selectedExam.name}`,
                `<p><strong>Course:</strong> ${escapeHtml(course?.name || selectedExam.courseId)} &bull; <strong>Batch:</strong> ${escapeHtml(selectedExam.batch)} &bull; <strong>Status:</strong> ${escapeHtml(resultStatus)}</p>
                <table>
                  <thead><tr><th>Student ID</th><th>Student Name</th><th>Marks</th><th>Total</th><th>%</th><th>Grade</th><th>Status</th></tr></thead>
                  <tbody>${visibleRows
                    .map(
                      (r) =>
                        `<tr><td>${escapeHtml(r.student.id)}</td><td>${escapeHtml(r.student.name)}</td><td>${escapeHtml(String(r.marks))}</td><td>${selectedExam.totalMarks}</td><td>${escapeHtml(r.percentage)}</td><td>${escapeHtml(r.grade)}</td><td>${escapeHtml(r.passFail)}</td></tr>`
                    )
                    .join('')}</tbody>
                </table>`
              );
            }}
          >
            Print / PDF
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <select
          className="form-select"
          value={selectedExam.id}
          onChange={(e) => setSelectedExamId(e.target.value)}
        >
          {candidateExams.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({e.batch}) — {e.resultStatus || 'Draft'}
            </option>
          ))}
        </select>
        <input
          type="search"
          className="form-input"
          placeholder="Search Student ID or Name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {['Pass', 'Fail', 'Absent', 'Pending'].map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>

      <div className="exam-info-grid" style={{ marginBottom: '16px' }}>
        <div className="exam-info-item">
          <small>Examination</small>
          <strong>{selectedExam.name}</strong>
        </div>
        <div className="exam-info-item">
          <small>Course &amp; Subject</small>
          <strong>
            {course?.name || selectedExam.courseId} &bull;{' '}
            {subject?.code || selectedExam.subjectCode || ''}
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Batch &amp; Faculty</small>
          <strong>
            {selectedExam.batch} &bull;{' '}
            {selectedExam.assignedTeacherName || 'Faculty'}
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Passing / Total</small>
          <strong>
            {selectedExam.passingMarks} / {selectedExam.totalMarks}
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Result Status</small>
          <div>
            <StatusBadge status={resultStatus} />
          </div>
        </div>
      </div>

      {selectedExam.adminRemarks && (
        <div className="info-banner" style={{ marginBottom: '14px' }}>
          <strong>Admin Remarks:</strong> {selectedExam.adminRemarks}
        </div>
      )}

      <div className="results-summary-grid" style={{ marginBottom: '16px' }}>
        <div className="result-summary-card">
          <span>Total Students</span>
          <strong>{summary.total}</strong>
        </div>
        <div className="result-summary-card">
          <span>Marks Evaluated</span>
          <strong>{summary.entered}</strong>
        </div>
        <div className="result-summary-card">
          <span>Passed</span>
          <strong>{summary.passed}</strong>
        </div>
        <div className="result-summary-card">
          <span>Failed</span>
          <strong>{summary.failed}</strong>
        </div>
        <div className="result-summary-card">
          <span>Absent</span>
          <strong>{summary.absent}</strong>
        </div>
      </div>

      <div className="table-wrap" style={{ marginBottom: '16px' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Student ID</th>
              <th>Course</th>
              <th>Subject</th>
              <th>Examination Name</th>
              <th>Obtained Marks</th>
              <th>Total Marks</th>
              <th>Percentage</th>
              <th>Grade</th>
              <th>Pass/Fail Status</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((r) => (
                <tr key={r.student.id}>
                  <td>{r.student.name}</td>
                  <td>{r.student.id}</td>
                  <td>{course?.name || selectedExam.courseId}</td>
                  <td>{subject?.name || selectedExam.subjectCode || ''}</td>
                  <td>{selectedExam.name}</td>
                  <td className="cell-strong">{String(r.marks)}</td>
                  <td>{selectedExam.totalMarks}</td>
                  <td>{r.percentage}</td>
                  <td>
                    <strong>{r.grade}</strong>
                  </td>
                  <td>
                    <StatusBadge status={r.passFail} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={10} className="empty-note">
                  No student result records found for this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="form-actions">
        {resultStatus === 'Submitted for Approval' && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                confirmAction({
                  title: 'Approve Examination Results',
                  message: `Approve marks submitted for "${selectedExam.name}" (${selectedExam.batch})? After approval, you can publish the results to Student Portal.`,
                  confirmLabel: 'Approve Results',
                  confirmVariant: 'btn-primary',
                  onConfirm: () => {
                    mutateBoth((erpDraft, admDraft) => {
                      const target = erpDraft.erpExaminations.find(
                        (e) => e.id === selectedExam.id
                      );
                      if (!target) return;
                      target.resultStatus = 'Approved';
                      target.approvalHistory = target.approvalHistory || [];
                      target.approvalHistory.unshift({
                        action: 'Results Approved by Admin',
                        by: admDraft.adminProfile.name,
                        date: formatNowTimestamp(),
                        note: `${summary.passed} passed, ${summary.failed} failed, ${summary.absent} absent.`
                      });
                      pushTeacherNotice(
                        erpDraft,
                        'Result Update',
                        `Results for "${target.name}" (${target.batch}) have been approved by Admin.`
                      );
                      AdminERPService.logActivity(
                        admDraft,
                        admDraft.adminProfile.name,
                        `Approved results for "${target.name}" (${target.batch}).`
                      );
                    });
                    showToast(
                      'success',
                      'Results approved. Ready for publication.'
                    );
                  }
                })
              }
            >
              Approve Results
            </button>
            <button
              type="button"
              className="btn btn-edit"
              onClick={() => openRemarksModal('return')}
            >
              Return for Correction
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => openRemarksModal('reject')}
            >
              Reject Results
            </button>
          </>
        )}

        {resultStatus === 'Approved' && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                confirmAction({
                  title: 'Publish Results to Student Portal',
                  message: `Publish "${selectedExam.name}" (${selectedExam.batch}) results? Students will immediately see their marks and grades.`,
                  confirmLabel: 'Publish Results',
                  confirmVariant: 'btn-primary',
                  onConfirm: () => {
                    mutateBoth((erpDraft, admDraft) => {
                      const target = erpDraft.erpExaminations.find(
                        (e) => e.id === selectedExam.id
                      );
                      if (!target) return;
                      target.resultStatus = 'Published';
                      target.approvalHistory = target.approvalHistory || [];
                      target.approvalHistory.unshift({
                        action: 'Results Published by Admin',
                        by: admDraft.adminProfile.name,
                        date: formatNowTimestamp(),
                        note: 'Published to Student Portal.'
                      });
                      pushTeacherNotice(
                        erpDraft,
                        'Result Update',
                        `Results for "${target.name}" (${target.batch}) are now Published.`
                      );
                      admDraft.announcements = admDraft.announcements || [];
                      admDraft.announcements.unshift({
                        id: TeacherERPService.generateId('ANN'),
                        audience: 'Students',
                        category: 'Result Publication',
                        title: `Results Published: ${target.name}`,
                        message: `Official results for Batch ${target.batch} are now available on your Student Portal.`,
                        sentAt: formatNowTimestamp(),
                        read: false
                      });
                      AdminERPService.logActivity(
                        admDraft,
                        admDraft.adminProfile.name,
                        `Published results for "${target.name}" (${target.batch}).`
                      );
                    });
                    showToast(
                      'success',
                      'Results published to Student Portal.'
                    );
                  }
                })
              }
            >
              Publish Results to Students
            </button>
            <button
              type="button"
              className="btn btn-edit"
              onClick={() => openRemarksModal('return')}
            >
              Return for Correction
            </button>
          </>
        )}

        <button
          type="button"
          className="btn btn-edit"
          onClick={() => openRemarksModal('remarks')}
        >
          Add Remarks
        </button>
      </div>
    </div>
    </>
  );
}
