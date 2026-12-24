import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import {
  findCourse,
  findSubject,
  getExamAttendanceStats
} from '../../utils/adminHelpers.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import {
  computeExamSummary,
  getQuestionTypeLabel
} from '../../utils/examEvaluation.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export function ExamDetailsModal({ state, exam, onClose }) {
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
          <span className="detail-label">Marks &amp; Exam Format</span>
          <span className="detail-value">
            Total: {exam.totalMarks} | Passing: {exam.passingMarks} &bull;{' '}
            {exam.testFormat || 'Descriptive & Objective'}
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
        <div className="form-label">Online Examination Questions</div>
        <div className="info-banner" style={{ marginBottom: 0 }}>
          {(() => {
            const sum = computeExamSummary(exam.questions, exam.startTime, exam.endTime);
            return sum.totalQuestions > 0 ? (
              <strong>
                {sum.totalQuestions} Question{sum.totalQuestions === 1 ? '' : 's'} (
                {sum.objectiveCount} Objective, {sum.descriptiveCount} Descriptive) &bull;{' '}
                Duration: {sum.durationLabel}
              </strong>
            ) : (
              <strong>Online examination (no structured questions attached yet)</strong>
            );
          })()}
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
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}

export function QuestionPaperPreviewModal({ state, exam, onClose }) {
  const course = findCourse(state, exam.courseId);
  const subject = findSubject(state, exam.subjectId);
  const questions = Array.isArray(exam.questions) ? exam.questions : [];
  const summary = computeExamSummary(questions, exam.startTime, exam.endTime);

  return (
    <>
      <div className="info-banner" style={{ marginBottom: '14px' }}>
        <strong>Online Examination:</strong> {exam.name} &bull;{' '}
        <strong>Course:</strong> {course?.name || exam.courseId} &bull;{' '}
        <strong>Subject:</strong> {subject?.code || exam.subjectCode || ''} &bull;{' '}
        <strong>Questions:</strong> {summary.totalQuestions} ({summary.objectiveCount}{' '}
        Obj / {summary.descriptiveCount} Desc)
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
            StreamLine Tech Examination Cell — Admin Verification Copy
          </div>
          <div className="cell-sub">
            Total Marks: {exam.totalMarks} &bull; Passing Marks: {exam.passingMarks} &bull;
            Duration: {summary.durationLabel}
          </div>
        </div>
        <p
          style={{
            fontSize: '13px',
            color: 'var(--text-body)',
            marginBottom: '12px'
          }}
        >
          <strong>Candidate Instructions:</strong>{' '}
          {exam.instructions || 'Answer all compulsory sections cleanly.'}
        </p>

        {questions.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {questions.map((q, idx) => (
              <div
                key={q.id || idx}
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  background: '#ffffff',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '6px'
                  }}
                >
                  <span className="badge badge-blue">Q{idx + 1}</span>
                  <span className="badge badge-slate">
                    {getQuestionTypeLabel(q.type)} &bull; {q.marks} Marks
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  {q.text}
                </div>
                {(q.type === 'mcq' || q.type === 'msq' || q.type === 'true_false') && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {(q.options || []).map((opt, oi) => {
                      const correct =
                        q.type === 'msq'
                          ? Array.isArray(q.correctAnswer) && q.correctAnswer.includes(opt)
                          : q.correctAnswer === opt;
                      return (
                        <span
                          key={oi}
                          className={`badge ${correct ? 'badge-green' : 'badge-slate'}`}
                        >
                          {opt}
                          {correct ? ' ✓' : ''}
                        </span>
                      );
                    })}
                  </div>
                )}
                {q.type === 'fill_blank' && (
                  <small style={{ color: 'var(--text-muted)' }}>
                    Correct Answer: <strong>{q.correctAnswer}</strong>
                    {q.acceptedAnswers?.length
                      ? ` (Also accepts: ${q.acceptedAnswers.join(', ')})`
                      : ''}
                  </small>
                )}
                {q.type === 'descriptive' && (q.modelAnswer || q.evaluationGuidelines) && (
                  <small style={{ color: 'var(--text-muted)' }}>
                    {q.modelAnswer ? `Model Answer: ${q.modelAnswer}` : ''}
                    {q.modelAnswer && q.evaluationGuidelines ? ' • ' : ''}
                    {q.evaluationGuidelines ? `Guidelines: ${q.evaluationGuidelines}` : ''}
                  </small>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-note">
            No online questions attached to this examination yet.
          </p>
        )}
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}

export function RemarksModal({ exam, isReject, onClose, onSubmit, showToast }) {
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
        <button type="button" className="btn btn-cancel" onClick={onClose}>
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

export function RescheduleModal({ exam, onClose, onSubmit, showToast }) {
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
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Save Schedule
        </button>
      </div>
    </form>
  );
}

export function RetestModal({ state, exam, onClose, onSubmit }) {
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
        <button type="button" className="btn btn-cancel" onClick={onClose}>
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
