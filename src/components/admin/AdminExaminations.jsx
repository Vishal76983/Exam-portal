import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import { TeacherERPService } from '../../services/erpPortalService.js';
import {
  findCourse,
  findSubject,
  getExamAttendanceStats
} from '../../utils/adminHelpers.js';
import {
  formatDate,
  formatNowTimestamp,
  formatTimeRange
} from '../../utils/formatters.js';
import StatusBadge from '../common/StatusBadge.jsx';

function ExamDetailsModal({ state, exam, onClose }) {
  const course = findCourse(state, exam.courseId);
  const subject = findSubject(state, exam.subjectId);
  const stats = getExamAttendanceStats(state, exam);

  return (
    <>
      <div className="detail-grid" style={{ marginBottom: '16px' }}>
        <div className="detail-item">
          <span className="detail-label">Examination ID</span>
          <span className="detail-value">{exam.id}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Course</span>
          <span className="detail-value">{course?.name || exam.courseId}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Subject</span>
          <span className="detail-value">
            {subject?.code || exam.subjectCode || ''} — {subject?.name || ''}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Batch</span>
          <span className="detail-value">
            {exam.batch} (Session {exam.academicSession || '2026–27'})
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Assigned Faculty</span>
          <span className="detail-value">
            {exam.assignedTeacherName || 'Faculty'}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Schedule</span>
          <span className="detail-value">
            {formatDate(exam.date)} &bull;{' '}
            {formatTimeRange(exam.startTime, exam.endTime, exam.time)}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Marks Policy</span>
          <span className="detail-value">
            Total: {exam.totalMarks} | Passing: {exam.passingMarks}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Approval / Status</span>
          <span className="detail-value">
            <StatusBadge status={exam.approvalStatus} />{' '}
            <StatusBadge status={exam.status} />
          </span>
        </div>
      </div>

      <div className="form-group">
        <div className="form-label">Question Paper</div>
        <div className="info-banner" style={{ marginBottom: 0 }}>
          <strong>{exam.questionPaperName || 'No question paper attached'}</strong>
        </div>
      </div>

      <div className="form-group">
        <div className="form-label">Examination Instructions</div>
        <p className="page-subtitle" style={{ margin: 0, color: 'var(--text-body)' }}>
          {exam.instructions || 'Standard institutional examination rules apply.'}
        </p>
      </div>

      {exam.adminRemarks && (
        <div
          className={`info-banner ${exam.approvalStatus === 'Rejected' || exam.approvalStatus === 'Returned for Correction' ? 'warning' : ''}`}
          style={{ marginBottom: '14px' }}
        >
          <strong>Admin Remarks:</strong> {exam.adminRemarks}
        </div>
      )}

      {exam.approvalStatus === 'Approved' && (
        <div className="detail-grid" style={{ marginBottom: '14px' }}>
          <div className="detail-item">
            <span className="detail-label">Enrolled</span>
            <span className="detail-value">{stats.total}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Appeared</span>
            <span className="detail-value">{stats.appeared}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Submitted</span>
            <span className="detail-value">{stats.submitted}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Absent</span>
            <span className="detail-value">{stats.absent}</span>
          </div>
        </div>
      )}

      <div>
        <div className="form-label" style={{ marginBottom: '8px' }}>
          Approval &amp; Audit History
        </div>
        <div className="dash-list-stack">
          {(exam.approvalHistory || []).length ? (
            exam.approvalHistory.map((h, i) => (
              <div key={i} className="dash-list-item">
                <div className="dash-list-main">
                  <div className="dash-list-title">{h.action}</div>
                  <div className="dash-list-meta">
                    {h.by} &bull; {h.date}
                    {h.note ? ` — ${h.note}` : ''}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-note">No audit entries recorded yet.</p>
          )}
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}

function RemarksModal({ exam, isReject, onClose, onSubmit, showToast }) {
  const [remarks, setRemarks] = useState(exam.adminRemarks || '');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!remarks.trim()) {
          showToast('error', 'Please enter remarks for the faculty member.');
          return;
        }
        onSubmit(remarks.trim());
      }}
    >
      <div
        className={`info-banner ${isReject ? 'warning' : ''}`}
        style={{ marginBottom: '14px' }}
      >
        <strong>{exam.name}</strong> ({exam.batch}) &bull; Faculty:{' '}
        {exam.assignedTeacherName || 'Faculty'}
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="exam-decision-remarks">
          Admin Remarks / Reason *
        </label>
        <textarea
          id="exam-decision-remarks"
          className="form-textarea"
          rows={4}
          required
          placeholder="Provide clear reasons or corrections required..."
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`btn ${isReject ? 'btn-danger' : 'btn-primary'}`}
        >
          {isReject ? 'Confirm Rejection' : 'Return for Correction'}
        </button>
      </div>
    </form>
  );
}

function RescheduleModal({ exam, onClose, onSubmit, showToast }) {
  const [date, setDate] = useState(exam.date);
  const [startTime, setStartTime] = useState(exam.startTime || '10:00');
  const [endTime, setEndTime] = useState(exam.endTime || '12:00');
  const [reason, setReason] = useState('');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!date || !startTime || !endTime || endTime <= startTime) {
          showToast('error', 'Please enter a valid date and start/end time range.');
          return;
        }
        onSubmit({ date, startTime, endTime, reason: reason.trim() });
      }}
    >
      <div className="form-grid-3">
        <div className="form-group">
          <label className="form-label" htmlFor="resched-date">
            New Date *
          </label>
          <input
            id="resched-date"
            type="date"
            className="form-input"
            value={date}
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="resched-start">
            Start Time *
          </label>
          <input
            id="resched-start"
            type="time"
            className="form-input"
            value={startTime}
            required
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="resched-end">
            End Time *
          </label>
          <input
            id="resched-end"
            type="time"
            className="form-input"
            value={endTime}
            required
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="resched-reason">
          Reschedule Note
        </label>
        <input
          id="resched-reason"
          type="text"
          className="form-input"
          placeholder="Reason for schedule adjustment..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Save Schedule
        </button>
      </div>
    </form>
  );
}

function RetestModal({ state, exam, onClose, onSubmit }) {
  const batchStudents = AdminERPService.getAllStudents(state).filter(
    (s) => s.courseId === exam.courseId && s.batch === exam.batch
  );
  const attMap = state.examAttendance?.[exam.id] || {};
  const eligible = batchStudents.filter((s) => {
    const st = attMap[s.id]?.status || 'Not Started';
    return st === 'Absent' || st === 'Not Started';
  });
  const [selectedIds, setSelectedIds] = useState(
    () => new Set(exam.retestStudents || [])
  );

  const toggleStudent = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit([...selectedIds]);
      }}
    >
      <p className="page-subtitle" style={{ marginBottom: '12px' }}>
        Select absent students in Batch {exam.batch} to authorize a retest window.
      </p>
      {eligible.length ? (
        <div className="dash-list-stack" style={{ marginBottom: '14px' }}>
          {eligible.map((s) => (
            <label
              key={s.id}
              className="dash-list-item"
              style={{ cursor: 'pointer' }}
            >
              <div className="dash-list-main">
                <div className="dash-list-title">
                  {s.name} ({s.id})
                </div>
                <div className="dash-list-meta">
                  Current Status: {attMap[s.id]?.status || 'Absent'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={selectedIds.has(s.id)}
                onChange={() => toggleStudent(s.id)}
              />
            </label>
          ))}
        </div>
      ) : (
        <p className="empty-note" style={{ marginBottom: '14px' }}>
          No absent students require retest authorization for this examination.
        </p>
      )}
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
        {eligible.length > 0 && (
          <button type="submit" className="btn btn-primary">
            Save Retest Authorization
          </button>
        )}
      </div>
    </form>
  );
}

export default function AdminExaminations({
  state,
  initialTab = 'pending',
  mutateBoth,
  navigateTo,
  openModal,
  confirmAction,
  showToast
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');

  const allExams = state.erpExaminations || [];
  const pendingList = allExams.filter(
    (e) => e.approvalStatus === 'Pending Admin Approval'
  );
  const approvedList = allExams.filter(
    (e) => e.approvalStatus === 'Approved' && e.status !== 'Completed'
  );
  const rejectedList = allExams.filter(
    (e) =>
      e.approvalStatus === 'Rejected' ||
      e.approvalStatus === 'Returned for Correction'
  );
  const completedList = allExams.filter(
    (e) => e.approvalStatus === 'Approved' && e.status === 'Completed'
  );

  const q = search.trim().toLowerCase();
  const matchesFilter = (exam) => {
    if (courseFilter !== 'all' && exam.courseId !== courseFilter) return false;
    if (!q) return true;
    const courseName = (findCourse(state, exam.courseId)?.name || '').toLowerCase();
    const hay = `${exam.name} ${exam.id} ${exam.batch} ${exam.assignedTeacherName || ''} ${exam.subjectCode || ''} ${courseName}`.toLowerCase();
    return hay.includes(q);
  };

  const currentList = (
    activeTab === 'pending'
      ? pendingList
      : activeTab === 'approved'
        ? approvedList
        : activeTab === 'rejected'
          ? rejectedList
          : completedList
  ).filter(matchesFilter);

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

  const pushAnnouncement = (admDraft, { audience, category, title, message }) => {
    admDraft.announcements = admDraft.announcements || [];
    admDraft.announcements.unshift({
      id: TeacherERPService.generateId('ANN'),
      audience,
      category,
      title,
      message,
      sentAt: formatNowTimestamp(),
      read: false
    });
  };

  const openDetails = (exam) => {
    openModal({
      title: exam.name,
      wide: true,
      render: (close) => (
        <ExamDetailsModal state={state} exam={exam} onClose={close} />
      )
    });
  };

  const openPreview = (exam) => {
    const course = findCourse(state, exam.courseId);
    const subject = findSubject(state, exam.subjectId);
    openModal({
      title: `Question Paper Preview — ${exam.questionPaperName || exam.id}`,
      wide: true,
      render: (close) => (
        <>
          <div className="info-banner" style={{ marginBottom: '14px' }}>
            <strong>File:</strong>{' '}
            {exam.questionPaperName || 'Untitled_Paper.pdf'} &bull;{' '}
            <strong>Course:</strong> {course?.name || exam.courseId} &bull;{' '}
            <strong>Subject:</strong> {subject?.code || exam.subjectCode || ''}
          </div>
          <div
            style={{
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-control)',
              padding: '18px',
              background: '#fafcff'
            }}
          >
            <div
              style={{
                borderBottom: '1px solid var(--border-color)',
                paddingBottom: '10px',
                marginBottom: '12px'
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  color: 'var(--text-heading)',
                  fontSize: '15px'
                }}
              >
                StreamLine Tech Examination Cell — Question Paper Verification
                Copy
              </div>
              <div className="cell-sub">
                {exam.name} &bull; Total Marks: {exam.totalMarks} &bull; Passing
                Marks: {exam.passingMarks} &bull; Duration:{' '}
                {formatTimeRange(exam.startTime, exam.endTime, exam.time)}
              </div>
            </div>
            <p
              style={{
                fontSize: '13px',
                color: 'var(--text-body)',
                marginBottom: '10px'
              }}
            >
              <strong>Candidate Instructions:</strong>{' '}
              {exam.instructions || 'Answer all compulsory sections cleanly.'}
            </p>
            <ol
              style={{
                margin: 0,
                paddingLeft: '18px',
                fontSize: '13px',
                color: 'var(--text-body)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <li>
                <strong>Section A (Short Conceptual Questions):</strong> Explain
                core principles and architecture of{' '}
                {subject?.name || course?.name || 'the subject'}.
              </li>
              <li>
                <strong>Section B (Applied Problem Solving):</strong> Analyze the
                provided specification and justify your implementation steps.
              </li>
              <li>
                <strong>Section C (Practical Scenario):</strong> Design a
                structured solution adhering to Session{' '}
                {exam.academicSession || '2026–27'} rubric standards.
              </li>
            </ol>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-primary" onClick={close}>
              Close
            </button>
          </div>
        </>
      )
    });
  };

  return (
    <div className="panel-card">
      <div className="tab-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'pending' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          Pending Approvals ({pendingList.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'approved' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('approved')}
        >
          Approved Examinations ({approvedList.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'rejected' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('rejected')}
        >
          Rejected / Returned ({rejectedList.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'completed' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('completed')}
        >
          Completed Examinations ({completedList.length})
        </button>
      </div>

      <div className="filter-bar">
        <input
          type="search"
          className="form-input"
          placeholder="Search examination, batch, or teacher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="all">All Courses</option>
          {(state.erpCourses || []).map((c) => (
            <option key={c.courseId} value={c.courseId}>
              {c.name} ({c.batch})
            </option>
          ))}
        </select>
      </div>

      {activeTab === 'pending' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Examination</th>
                <th>Course &amp; Subject</th>
                <th>Batch</th>
                <th>Teacher</th>
                <th>Date &amp; Time</th>
                <th>Total / Pass</th>
                <th>Question Paper</th>
                <th>Admin Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentList.length ? (
                currentList.map((exam) => {
                  const course = findCourse(state, exam.courseId);
                  const subject = findSubject(state, exam.subjectId);
                  return (
                    <tr key={exam.id}>
                      <td>
                        <div className="cell-strong">{exam.name}</div>
                        <div className="cell-sub">
                          {exam.id} &bull; {exam.subjectCode || subject?.code || ''}
                        </div>
                      </td>
                      <td>
                        <div>{course?.name || exam.courseId}</div>
                        <div className="cell-sub">{subject?.name || ''}</div>
                      </td>
                      <td>{exam.batch}</td>
                      <td>{exam.assignedTeacherName || 'Faculty'}</td>
                      <td>
                        <div>{formatDate(exam.date)}</div>
                        <div className="cell-sub">
                          {formatTimeRange(
                            exam.startTime,
                            exam.endTime,
                            exam.time
                          )}
                        </div>
                      </td>
                      <td>
                        {exam.totalMarks} / {exam.passingMarks}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openPreview(exam)}
                        >
                          {exam.questionPaperName || 'Preview'}
                        </button>
                      </td>
                      <td>
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openDetails(exam)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() =>
                              confirmAction({
                                title: 'Approve Examination',
                                message: `Approve "${exam.name}" for Batch ${exam.batch} (${formatDate(exam.date)})? Once approved, students in ${exam.batch} will see the schedule and gain access during the scheduled window.`,
                                confirmLabel: 'Approve & Schedule',
                                confirmVariant: 'btn-success',
                                onConfirm: () => {
                                  mutateBoth((erpDraft, admDraft) => {
                                    const target = erpDraft.erpExaminations.find(
                                      (e) => e.id === exam.id
                                    );
                                    if (!target) return;
                                    target.approvalStatus = 'Approved';
                                    target.status = 'Scheduled';
                                    target.adminRemarks =
                                      'Approved by Examination Cell.';
                                    target.approvalHistory =
                                      target.approvalHistory || [];
                                    target.approvalHistory.unshift({
                                      action: 'Approved by Admin',
                                      by: admDraft.adminProfile.name,
                                      date: formatNowTimestamp(),
                                      note: 'Scheduled for Student Portal publication.'
                                    });
                                    pushTeacherNotice(
                                      erpDraft,
                                      'Examination Approval',
                                      `Your examination "${target.name}" (${target.batch}) has been approved and scheduled for ${formatDate(target.date)}.`
                                    );
                                    pushAnnouncement(admDraft, {
                                      audience: 'Students',
                                      category: 'Upcoming Examination',
                                      title: `Scheduled: ${target.name}`,
                                      message: `Examination scheduled for Batch ${target.batch} on ${formatDate(target.date)} (${formatTimeRange(target.startTime, target.endTime, target.time)}).`
                                    });
                                    AdminERPService.logActivity(
                                      admDraft,
                                      admDraft.adminProfile.name,
                                      `Approved examination "${target.name}" (${target.batch}).`
                                    );
                                  });
                                  showToast(
                                    'success',
                                    `Examination "${exam.name}" approved and scheduled.`
                                  );
                                }
                              })
                            }
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              openModal({
                                title: 'Request Changes / Return Examination',
                                render: (close) => (
                                  <RemarksModal
                                    exam={exam}
                                    isReject={false}
                                    onClose={close}
                                    showToast={showToast}
                                    onSubmit={(remarks) => {
                                      mutateBoth((erpDraft, admDraft) => {
                                        const target =
                                          erpDraft.erpExaminations.find(
                                            (e) => e.id === exam.id
                                          );
                                        if (!target) return;
                                        target.approvalStatus =
                                          'Returned for Correction';
                                        target.status = 'Returned for Correction';
                                        target.adminRemarks = remarks;
                                        target.approvalHistory =
                                          target.approvalHistory || [];
                                        target.approvalHistory.unshift({
                                          action:
                                            'Returned by Admin for Changes',
                                          by: admDraft.adminProfile.name,
                                          date: formatNowTimestamp(),
                                          note: remarks
                                        });
                                        pushTeacherNotice(
                                          erpDraft,
                                          'Examination Approval',
                                          `Examination "${target.name}" was marked "Returned for Correction". Remarks: ${remarks}`
                                        );
                                        AdminERPService.logActivity(
                                          admDraft,
                                          admDraft.adminProfile.name,
                                          `Returned examination "${target.name}" (${target.batch}) for correction.`
                                        );
                                      });
                                      close();
                                      showToast(
                                        'success',
                                        'Examination returned for correction.'
                                      );
                                    }}
                                  />
                                )
                              })
                            }
                          >
                            Request Changes
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              openModal({
                                title: 'Reject Examination',
                                render: (close) => (
                                  <RemarksModal
                                    exam={exam}
                                    isReject
                                    onClose={close}
                                    showToast={showToast}
                                    onSubmit={(remarks) => {
                                      mutateBoth((erpDraft, admDraft) => {
                                        const target =
                                          erpDraft.erpExaminations.find(
                                            (e) => e.id === exam.id
                                          );
                                        if (!target) return;
                                        target.approvalStatus = 'Rejected';
                                        target.status = 'Rejected';
                                        target.adminRemarks = remarks;
                                        target.approvalHistory =
                                          target.approvalHistory || [];
                                        target.approvalHistory.unshift({
                                          action: 'Rejected by Admin',
                                          by: admDraft.adminProfile.name,
                                          date: formatNowTimestamp(),
                                          note: remarks
                                        });
                                        pushTeacherNotice(
                                          erpDraft,
                                          'Examination Approval',
                                          `Examination "${target.name}" was marked "Rejected". Remarks: ${remarks}`
                                        );
                                        AdminERPService.logActivity(
                                          admDraft,
                                          admDraft.adminProfile.name,
                                          `Rejected examination "${target.name}" (${target.batch}).`
                                        );
                                      });
                                      close();
                                      showToast(
                                        'success',
                                        'Examination marked as Rejected.'
                                      );
                                    }}
                                  />
                                )
                              })
                            }
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="empty-note">
                    No examinations awaiting Admin approval.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'approved' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Exam Name</th>
                <th>Course</th>
                <th>Batch</th>
                <th>Teacher</th>
                <th>Date</th>
                <th>Time</th>
                <th>Total Marks</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentList.length ? (
                currentList.map((exam) => {
                  const course = findCourse(state, exam.courseId);
                  return (
                    <tr key={exam.id}>
                      <td>
                        <div className="cell-strong">{exam.name}</div>
                        <div className="cell-sub">
                          {exam.id} &bull; {exam.subjectCode || ''}
                        </div>
                      </td>
                      <td>{course?.name || exam.courseId}</td>
                      <td>{exam.batch}</td>
                      <td>{exam.assignedTeacherName || 'Faculty'}</td>
                      <td>{formatDate(exam.date)}</td>
                      <td>
                        {formatTimeRange(
                          exam.startTime,
                          exam.endTime,
                          exam.time
                        )}
                      </td>
                      <td>{exam.totalMarks}</td>
                      <td>
                        <StatusBadge status={exam.status} />
                      </td>
                      <td>
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openDetails(exam)}
                          >
                            Details
                          </button>
                          {exam.status !== 'Cancelled' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() =>
                                  openModal({
                                    title: `Reschedule Examination — ${exam.name}`,
                                    render: (close) => (
                                      <RescheduleModal
                                        exam={exam}
                                        onClose={close}
                                        showToast={showToast}
                                        onSubmit={({
                                          date,
                                          startTime,
                                          endTime,
                                          reason
                                        }) => {
                                          mutateBoth((erpDraft, admDraft) => {
                                            const target =
                                              erpDraft.erpExaminations.find(
                                                (e) => e.id === exam.id
                                              );
                                            if (!target) return;
                                            target.date = date;
                                            target.startTime = startTime;
                                            target.endTime = endTime;
                                            target.time = formatTimeRange(
                                              startTime,
                                              endTime
                                            );
                                            target.status = 'Scheduled';
                                            target.approvalHistory =
                                              target.approvalHistory || [];
                                            target.approvalHistory.unshift({
                                              action: 'Rescheduled by Admin',
                                              by: admDraft.adminProfile.name,
                                              date: formatNowTimestamp(),
                                              note:
                                                reason ||
                                                `Moved to ${formatDate(date)} (${startTime} - ${endTime}).`
                                            });
                                            pushTeacherNotice(
                                              erpDraft,
                                              'Examination Schedule',
                                              `"${target.name}" (${target.batch}) was rescheduled to ${formatDate(date)} (${formatTimeRange(startTime, endTime)}).`
                                            );
                                            pushAnnouncement(admDraft, {
                                              audience: 'Students',
                                              category:
                                                'Rescheduled Examination',
                                              title: `Rescheduled: ${target.name}`,
                                              message: `Batch ${target.batch} exam moved to ${formatDate(date)} (${formatTimeRange(startTime, endTime)}). ${reason}`.trim()
                                            });
                                            AdminERPService.logActivity(
                                              admDraft,
                                              admDraft.adminProfile.name,
                                              `Rescheduled examination "${target.name}" to ${formatDate(date)}.`
                                            );
                                          });
                                          close();
                                          showToast(
                                            'success',
                                            'Examination schedule updated.'
                                          );
                                        }}
                                      />
                                    )
                                  })
                                }
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  confirmAction({
                                    title: 'Cancel Approved Examination',
                                    message: `Cancel "${exam.name}" for Batch ${exam.batch}? Students and the assigned teacher will be notified immediately.`,
                                    confirmLabel: 'Cancel Examination',
                                    confirmVariant: 'btn-danger',
                                    onConfirm: () => {
                                      mutateBoth((erpDraft, admDraft) => {
                                        const target =
                                          erpDraft.erpExaminations.find(
                                            (e) => e.id === exam.id
                                          );
                                        if (!target) return;
                                        target.status = 'Cancelled';
                                        target.approvalHistory =
                                          target.approvalHistory || [];
                                        target.approvalHistory.unshift({
                                          action: 'Cancelled by Admin',
                                          by: admDraft.adminProfile.name,
                                          date: formatNowTimestamp(),
                                          note: 'Cancelled by Examination Cell.'
                                        });
                                        pushTeacherNotice(
                                          erpDraft,
                                          'Examination Schedule',
                                          `"${target.name}" (${target.batch}) was cancelled by Admin.`
                                        );
                                        pushAnnouncement(admDraft, {
                                          audience: 'Students',
                                          category: 'Cancelled Examination',
                                          title: `Cancelled: ${target.name}`,
                                          message: `The examination for Batch ${target.batch} scheduled on ${formatDate(target.date)} has been cancelled by Examination Cell.`
                                        });
                                        AdminERPService.logActivity(
                                          admDraft,
                                          admDraft.adminProfile.name,
                                          `Cancelled examination "${target.name}" (${target.batch}).`
                                        );
                                      });
                                      showToast(
                                        'success',
                                        `Examination "${exam.name}" cancelled.`
                                      );
                                    }
                                  })
                                }
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="empty-note">
                    No approved examinations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'rejected' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Examination</th>
                <th>Course, Subject &amp; Batch</th>
                <th>Teacher</th>
                <th>Decision</th>
                <th>Admin Reason / Remarks</th>
                <th>Resubmission</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentList.length ? (
                currentList.map((exam) => {
                  const course = findCourse(state, exam.courseId);
                  const subject = findSubject(state, exam.subjectId);
                  const wasResubmitted = (exam.approvalHistory || []).some(
                    (h) => (h.action || '').toLowerCase().includes('resubmit')
                  );
                  return (
                    <tr key={exam.id}>
                      <td>
                        <div className="cell-strong">{exam.name}</div>
                        <div className="cell-sub">{exam.id}</div>
                      </td>
                      <td>
                        <div>{course?.name || exam.courseId}</div>
                        <div className="cell-sub">
                          {subject?.name || exam.subjectCode || ''} &bull; Batch{' '}
                          {exam.batch}
                        </div>
                      </td>
                      <td>{exam.assignedTeacherName || 'Faculty'}</td>
                      <td>
                        <StatusBadge status={exam.approvalStatus} />
                      </td>
                      <td>{exam.adminRemarks || 'Remarks not recorded.'}</td>
                      <td>
                        <StatusBadge
                          status={wasResubmitted ? 'Submitted' : 'Pending'}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openDetails(exam)}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="empty-note">
                    No rejected or returned examinations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'completed' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Examination</th>
                <th>Course</th>
                <th>Batch</th>
                <th>Total Students</th>
                <th>Appeared</th>
                <th>Absent</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentList.length ? (
                currentList.map((exam) => {
                  const course = findCourse(state, exam.courseId);
                  const stats = getExamAttendanceStats(state, exam);
                  return (
                    <tr key={exam.id}>
                      <td>
                        <div className="cell-strong">{exam.name}</div>
                        <div className="cell-sub">
                          {formatDate(exam.date)} &bull;{' '}
                          {exam.subjectCode || ''}
                        </div>
                      </td>
                      <td>{course?.name || exam.courseId}</td>
                      <td>{exam.batch}</td>
                      <td>{stats.total}</td>
                      <td>{stats.appeared}</td>
                      <td>{stats.absent}</td>
                      <td>{stats.submitted}</td>
                      <td>
                        <StatusBadge status={exam.status} />{' '}
                        <StatusBadge status={exam.resultStatus || 'Draft'} />
                      </td>
                      <td>
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              navigateTo('monitoring', {
                                monitoringExamId: exam.id
                              })
                            }
                          >
                            Attendance
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              openModal({
                                title: `Authorize Retest — ${exam.name}`,
                                render: (close) => (
                                  <RetestModal
                                    state={state}
                                    exam={exam}
                                    onClose={close}
                                    onSubmit={(selected) => {
                                      mutateBoth((erpDraft, admDraft) => {
                                        const target =
                                          erpDraft.erpExaminations.find(
                                            (e) => e.id === exam.id
                                          );
                                        if (!target) return;
                                        target.retestStudents = selected;
                                        erpDraft.examAttendance =
                                          erpDraft.examAttendance || {};
                                        erpDraft.examAttendance[target.id] =
                                          erpDraft.examAttendance[target.id] ||
                                          {};
                                        selected.forEach((stuId) => {
                                          erpDraft.examAttendance[target.id][
                                            stuId
                                          ] = {
                                            status: 'Not Started',
                                            startTime: '',
                                            submissionTime: '',
                                            answerNotes: ''
                                          };
                                        });
                                        AdminERPService.logActivity(
                                          admDraft,
                                          admDraft.adminProfile.name,
                                          `Updated retest authorization for "${target.name}" (${selected.length} student(s)).`
                                        );
                                      });
                                      close();
                                      showToast(
                                        'success',
                                        `Retest authorization updated for ${selected.length} student(s).`
                                      );
                                    }}
                                  />
                                )
                              })
                            }
                          >
                            Authorize Retest
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="empty-note">
                    No completed examinations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
