import { useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { downloadTextFile, formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function AssignmentFormModal({ state, existing, onClose, onSave }) {
  const initialSub = existing
    ? state.subjects.find((s) => s.id === existing.subjectId)
    : state.subjects[0];
  const [courseId, setCourseId] = useState(
    initialSub?.courseId || state.courses[0]?.courseId || ''
  );
  const [subjectId, setSubjectId] = useState(
    existing?.subjectId || initialSub?.id || ''
  );
  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [instructions, setInstructions] = useState(existing?.instructions || '');
  const [maxMarks, setMaxMarks] = useState(existing?.maxMarks || 25);
  const [issueDate, setIssueDate] = useState(
    existing?.issueDate || state.todayDate || '2026-12-23'
  );
  const [dueDate, setDueDate] = useState(existing?.dueDate || '2026-12-30T23:59');
  const [status, setStatus] = useState(existing?.status || 'Active');
  const [file, setFile] = useState(null);

  const courseSubjects = state.subjects.filter((s) => s.courseId === courseId);

  const handleSubmit = (e) => {
    e.preventDefault();
    const sub = state.subjects.find((s) => s.id === subjectId);
    if (!sub) return;
    onSave({
      id: existing?.id || TeacherERPService.generateId('ASG'),
      subjectId: sub.id,
      batch: sub.batch,
      title: title.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      attachmentName: file ? file.name : existing?.attachmentName || '',
      issueDate,
      dueDate,
      maxMarks: Number(maxMarks),
      status,
      submissions: existing?.submissions || []
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="af-course">
            Assigned Course
          </label>
          <select
            id="af-course"
            className="form-select"
            value={courseId}
            required
            onChange={(e) => {
              const nextCourse = e.target.value;
              setCourseId(nextCourse);
              const firstSub = state.subjects.find(
                (s) => s.courseId === nextCourse
              );
              setSubjectId(firstSub?.id || '');
            }}
          >
            {state.courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name} ({c.batch})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="af-sub">
            Subject &amp; Batch
          </label>
          <select
            id="af-sub"
            className="form-select"
            value={subjectId}
            required
            onChange={(e) => setSubjectId(e.target.value)}
          >
            {courseSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name} ({s.batch})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="af-title">
            Assignment Title
          </label>
          <input
            id="af-title"
            className="form-input"
            placeholder="Enter clear assignment title"
            value={title}
            required
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="af-desc">
            Short Description (Optional)
          </label>
          <input
            id="af-desc"
            className="form-input"
            placeholder="Brief summary of the assignment objective"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="af-inst">
            Instructions
          </label>
          <textarea
            id="af-inst"
            className="form-textarea"
            placeholder="Provide guidelines, formatting rules, and deliverables"
            value={instructions}
            required
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="af-marks">
            Maximum Marks
          </label>
          <input
            id="af-marks"
            type="number"
            min="1"
            max="100"
            className="form-input"
            value={maxMarks}
            required
            onChange={(e) => setMaxMarks(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="af-issue">
            Issue Date
          </label>
          <input
            id="af-issue"
            type="date"
            className="form-input"
            value={issueDate}
            required
            onChange={(e) => setIssueDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="af-due">
            Submission Deadline
          </label>
          <input
            id="af-due"
            type="datetime-local"
            className="form-input"
            value={dueDate}
            required
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="af-status">
            Status
          </label>
          <select
            id="af-status"
            className="form-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="Active">Active</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="af-file">
            Assignment Brief File (Optional)
          </label>
          <input
            id="af-file"
            type="file"
            className="form-input"
            accept=".pdf,.doc,.docx,.zip"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          {existing?.attachmentName && (
            <small style={{ color: 'var(--text-muted)' }}>
              Current file: {existing.attachmentName}
            </small>
          )}
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {existing ? 'Save Assignment' : 'Publish Assignment'}
        </button>
      </div>
    </form>
  );
}

function isLateSubmission(submittedAt, dueDate) {
  if (!submittedAt || !dueDate) return false;
  const subTime = new Date(String(submittedAt).replace(' ', 'T')).getTime();
  const dueTime = new Date(dueDate).getTime();
  if (Number.isNaN(subTime) || Number.isNaN(dueTime)) return false;
  return subTime > dueTime;
}

function SubmissionsModal({
  state,
  assignment,
  onClose,
  onEvaluate,
  showToast
}) {
  const [drafts, setDrafts] = useState(() => {
    const map = {};
    assignment.submissions.forEach((s) => {
      map[s.studentId] = {
        marks: s.marks ?? '',
        feedback: s.feedback || ''
      };
    });
    return map;
  });

  const sub = state.subjects.find((s) => s.id === assignment.subjectId);
  const batchStudents = (state.students || []).filter(
    (s) => s.batch === assignment.batch
  );
  const submittedIds = new Set(assignment.submissions.map((s) => s.studentId));
  const pendingStudents = batchStudents.filter((s) => !submittedIds.has(s.id));
  const lateCount = assignment.submissions.filter((s) =>
    isLateSubmission(s.submittedAt, assignment.dueDate)
  ).length;
  const evaluatedItems = assignment.submissions.filter(
    (s) => s.status === 'Evaluated' && s.marks !== null && s.marks !== undefined
  );
  const avgMarks = evaluatedItems.length
    ? (
        evaluatedItems.reduce((sum, s) => sum + (Number(s.marks) || 0), 0) /
        evaluatedItems.length
      ).toFixed(1)
    : '—';

  return (
    <>
      <div
        style={{
          marginBottom: '12px',
          fontSize: '0.86rem',
          color: 'var(--text-muted)'
        }}
      >
        <strong>{assignment.id}</strong> &bull; <strong>{sub?.code || ''}</strong>{' '}
        &bull; Batch {assignment.batch} &bull; Max Marks: {assignment.maxMarks}{' '}
        &bull; Due: {formatDate((assignment.dueDate || '').slice(0, 10))}
      </div>

      <div className="results-summary-grid" style={{ marginBottom: '14px' }}>
        <div className="result-summary-card">
          <span>Batch Students</span>
          <strong>{batchStudents.length || assignment.submissions.length}</strong>
        </div>
        <div className="result-summary-card">
          <span>Submitted</span>
          <strong>{assignment.submissions.length}</strong>
        </div>
        <div className="result-summary-card">
          <span>Pending</span>
          <strong>{pendingStudents.length}</strong>
        </div>
        <div className="result-summary-card">
          <span>Late</span>
          <strong>{lateCount}</strong>
        </div>
        <div className="result-summary-card">
          <span>Avg Marks</span>
          <strong>
            {avgMarks === '—' ? '—' : `${avgMarks}/${assignment.maxMarks}`}
          </strong>
        </div>
      </div>

      {assignment.submissions.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Submitted File</th>
                <th>Marks (/{assignment.maxMarks})</th>
                <th>Feedback</th>
                <th>Status</th>
                <th className="table-actions-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {assignment.submissions.map((item) => {
                const stu = state.students.find((s) => s.id === item.studentId);
                const late = isLateSubmission(item.submittedAt, assignment.dueDate);
                const draft = drafts[item.studentId] || {
                  marks: '',
                  feedback: ''
                };
                return (
                  <tr key={item.studentId}>
                    <td>
                      <strong>{stu?.name || item.studentId}</strong>
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {item.studentId}
                      </small>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-view btn-sm"
                        onClick={() => {
                          downloadTextFile(
                            `${item.fileName}.txt`,
                            `Student Submission\nAssignment ID: ${assignment.id}\nAssignment: ${assignment.title}\nStudent: ${stu?.name || item.studentId} (${item.studentId})\nFile: ${item.fileName}\nSubmitted At: ${item.submittedAt}\n`
                          );
                          showToast('info', `Downloaded ${item.fileName}.`);
                        }}
                      >
                        {item.fileName}
                      </button>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: late ? 'var(--error-text)' : 'var(--text-muted)',
                          marginTop: '3px'
                        }}
                      >
                        {item.submittedAt} {late ? '• Late' : ''}
                      </div>
                    </td>
                    <td>
                      <input
                        type="number"
                        className="form-input"
                        style={{ minWidth: '80px', maxWidth: '100px' }}
                        min="0"
                        max={assignment.maxMarks}
                        value={draft.marks}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [item.studentId]: {
                              ...draft,
                              marks: e.target.value
                            }
                          }))
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Add remarks..."
                        value={draft.feedback}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [item.studentId]: {
                              ...draft,
                              feedback: e.target.value
                            }
                          }))
                        }
                      />
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="table-actions-col">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          const score = Number(draft.marks);
                          if (
                            draft.marks === '' ||
                            Number.isNaN(score) ||
                            score < 0 ||
                            score > assignment.maxMarks
                          ) {
                            showToast(
                              'error',
                              `Enter marks between 0 and ${assignment.maxMarks}.`
                            );
                            return;
                          }
                          onEvaluate(
                            item.studentId,
                            score,
                            draft.feedback.trim()
                          );
                        }}
                      >
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty-state">No student submissions received yet.</p>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}

export default function TeacherAssignments({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  const [tab, setTab] = useState('ALL');
  const [subjectId, setSubjectId] = useState('ALL');
  const [search, setSearch] = useState('');

  const getAsgStats = (asg) => {
    const batchTotal = (state.students || []).filter(
      (s) => s.batch === asg.batch
    ).length;
    const pendingEval = asg.submissions.filter(
      (s) => s.status === 'Pending Evaluation' || s.status === 'Submitted'
    ).length;
    const evaluated = asg.submissions.filter(
      (s) => s.status === 'Evaluated'
    ).length;
    const late = asg.submissions.filter((s) =>
      isLateSubmission(s.submittedAt, asg.dueDate)
    ).length;
    const notSubmitted = Math.max(0, batchTotal - asg.submissions.length);
    return {
      pending: pendingEval,
      evaluated,
      late,
      notSubmitted,
      batchTotal,
      total: asg.submissions.length
    };
  };

  const filtered = state.assignments.filter((asg) => {
    const stats = getAsgStats(asg);
    if (tab === 'ACTIVE' && asg.status !== 'Active') return false;
    if (tab === 'PENDING_EVAL' && stats.pending === 0) return false;
    if (tab === 'EVALUATED' && !(stats.total > 0 && stats.pending === 0)) {
      return false;
    }
    if (subjectId !== 'ALL' && asg.subjectId !== subjectId) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const sub = state.subjects.find((s) => s.id === asg.subjectId);
    return (
      asg.title.toLowerCase().includes(q) ||
      asg.batch.toLowerCase().includes(q) ||
      (sub &&
        (sub.code.toLowerCase().includes(q) || sub.name.toLowerCase().includes(q)))
    );
  });

  const handleOpenForm = (existing = null) => {
    openModal({
      title: existing ? 'Update Assignment' : 'Create New Assignment',
      wide: true,
      render: (close) => (
        <AssignmentFormModal
          state={state}
          existing={existing}
          onClose={close}
          onSave={(payload) => {
            mutateState((draft) => {
              if (existing) {
                const target = draft.assignments.find((a) => a.id === existing.id);
                if (target) Object.assign(target, payload);
              } else {
                draft.assignments.unshift(payload);
              }
            });
            close();
            showToast(
              'success',
              existing
                ? 'Assignment updated.'
                : `Assignment created for ${payload.batch}.`
            );
          }}
        />
      )
    });
  };

  const handleOpenSubmissions = (asg) => {
    openModal({
      title: `Submissions: ${asg.title}`,
      wide: true,
      render: (close) => (
        <SubmissionsModal
          state={state}
          assignment={asg}
          onClose={close}
          showToast={showToast}
          onEvaluate={(studentId, score, feedback) => {
            mutateState((draft) => {
              const targetAsg = draft.assignments.find((a) => a.id === asg.id);
              const subItem = targetAsg?.submissions.find(
                (s) => s.studentId === studentId
              );
              if (subItem) {
                subItem.marks = score;
                subItem.feedback = feedback;
                subItem.status = 'Evaluated';
              }
            });
            showToast('success', 'Student submission evaluated.');
          }}
        />
      )
    });
  };

  return (
    <>
      <div className="section-header-row section-header-row--end">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => handleOpenForm(null)}
        >
          + Create Assignment
        </button>
      </div>

      <div className="tab-bar">
        {[
          ['ALL', 'All Assignments'],
          ['ACTIVE', 'Active Assignments'],
          ['PENDING_EVAL', 'Pending Evaluation'],
          ['EVALUATED', 'Evaluated Assignments']
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`tab-btn ${tab === key ? 'is-active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <article className="panel-card">
        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search assignment title, subject, or batch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
          >
            <option value="ALL">All Assigned Subjects</option>
            {state.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Assignment</th>
                <th>Subject &amp; Batch</th>
                <th>Deadline</th>
                <th>Max Marks</th>
                <th>Evaluation Progress</th>
                <th>Status</th>
                <th className="table-actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                filtered.map((asg) => {
                  const sub = state.subjects.find((s) => s.id === asg.subjectId);
                  const stats = getAsgStats(asg);
                  return (
                    <tr key={asg.id}>
                      <td>
                        <strong>{asg.title}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {asg.id} &bull; {asg.attachmentName || 'No attachment'}
                        </small>
                      </td>
                      <td>
                        <strong>{sub?.code || ''}</strong> &bull; {asg.batch}
                      </td>
                      <td>
                        {asg.issueDate ? (
                          <small style={{ color: 'var(--text-muted)', display: 'block' }}>
                            Issued: {formatDate(asg.issueDate)}
                          </small>
                        ) : null}
                        Due: {formatDate(asg.dueDate.slice(0, 10))}
                      </td>
                      <td>{asg.maxMarks}</td>
                      <td>
                        {stats.evaluated}/{stats.total} Evaluated
                        {(stats.notSubmitted > 0 || stats.late > 0 || stats.pending > 0) && (
                          <>
                            <br />
                            <small style={{ color: 'var(--warning-text)' }}>
                              {stats.pending > 0 ? `${stats.pending} Pending Eval` : ''}
                              {stats.pending > 0 && stats.notSubmitted > 0 ? ' • ' : ''}
                              {stats.notSubmitted > 0 ? `${stats.notSubmitted} Unsubmitted` : ''}
                              {stats.late > 0 ? ` • ${stats.late} Late` : ''}
                            </small>
                          </>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={asg.status} />
                      </td>
                      <td className="table-actions-col">
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleOpenSubmissions(asg)}
                          >
                            Evaluate ({stats.total})
                          </button>
                          <button
                            type="button"
                            className="btn btn-edit btn-sm"
                            onClick={() => handleOpenForm(asg)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              confirmAction({
                                title: 'Delete Assignment',
                                message: `Delete "${asg.title}"? Existing submission records will also be removed.`,
                                confirmLabel: 'Delete',
                                confirmVariant: 'btn-danger',
                                onConfirm: () => {
                                  mutateState((draft) => {
                                    draft.assignments = draft.assignments.filter(
                                      (a) => a.id !== asg.id
                                    );
                                  });
                                  showToast('info', 'Assignment deleted.');
                                }
                              })
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="empty-state">
                    No assignments match the selected view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
