import { useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function LectureFormModal({ state, existingLecture, onClose, onSave, showToast }) {
  const defaultCourseId =
    existingLecture?.courseId || state.courses[0]?.courseId || '';
  const defaultSubjects = state.subjects.filter(
    (s) => s.courseId === defaultCourseId
  );

  const [courseId, setCourseId] = useState(defaultCourseId);
  const [subjectId, setSubjectId] = useState(
    existingLecture?.subjectId || defaultSubjects[0]?.id || ''
  );
  const [date, setDate] = useState(existingLecture?.date || state.todayDate);
  const [time, setTime] = useState(existingLecture?.time || '10:00 AM - 11:00 AM');
  const [mode, setMode] = useState(existingLecture?.mode || 'Classroom');
  const [location, setLocation] = useState(existingLecture?.location || '');
  const [topic, setTopic] = useState(existingLecture?.topic || '');

  const currentCourse = state.courses.find((c) => c.courseId === courseId);
  const courseSubjects = state.subjects.filter((s) => s.courseId === courseId);

  const handleSubmit = (e) => {
    e.preventDefault();
    const sub = state.subjects.find((s) => s.id === subjectId);
    if (!sub) return;
    if (mode === 'Online' && !/^https?:\/\//i.test(location.trim())) {
      showToast('error', 'Please enter a valid meeting URL starting with https://');
      return;
    }
    onSave({
      id: existingLecture?.id || TeacherERPService.generateId('LEC'),
      courseId: sub.courseId,
      subjectId: sub.id,
      batch: sub.batch,
      date,
      time: time.trim(),
      mode,
      location: location.trim(),
      topic: topic.trim(),
      status: existingLecture?.status || 'Scheduled'
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="lf-course-sel">
            Assigned Course
          </label>
          <select
            id="lf-course-sel"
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
          <label className="form-label" htmlFor="lf-subject">
            Subject
          </label>
          <select
            id="lf-subject"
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

        <div className="form-group">
          <label className="form-label" htmlFor="lf-batch">
            Batch
          </label>
          <input
            id="lf-batch"
            type="text"
            className="form-input"
            value={currentCourse?.batch || ''}
            readOnly
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="lf-date">
            Lecture Date
          </label>
          <input
            id="lf-date"
            type="date"
            className="form-input"
            value={date}
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="lf-time">
            Lecture Time
          </label>
          <input
            id="lf-time"
            type="text"
            className="form-input"
            value={time}
            required
            onChange={(e) => setTime(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="lf-mode">
            Delivery Mode
          </label>
          <select
            id="lf-mode"
            className="form-select"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="Classroom">Classroom</option>
            <option value="Online">Online Meeting Link</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="lf-loc">
          Classroom or Online Meeting Link
        </label>
        <input
          id="lf-loc"
          type="text"
          className="form-input"
          value={location}
          placeholder="e.g., Room B-204 or https://meet.streamlinetech.edu/session"
          required
          onChange={(e) => setLocation(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="lf-topic">
          Lecture Topic
        </label>
        <input
          id="lf-topic"
          type="text"
          className="form-input"
          value={topic}
          placeholder="Enter topic to cover"
          required
          onChange={(e) => setTopic(e.target.value)}
        />
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {existingLecture ? 'Save Changes' : 'Schedule Lecture'}
        </button>
      </div>
    </form>
  );
}

export default function TeacherLectures({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  const [tab, setTab] = useState('ALL');
  const [subjectId, setSubjectId] = useState('ALL');
  const [search, setSearch] = useState('');

  const filtered = state.lectures.filter((lec) => {
    if (tab === 'UPCOMING' && lec.status !== 'Scheduled') return false;
    if (tab === 'COMPLETED' && lec.status !== 'Completed') return false;
    if (tab === 'HISTORY' && !['Completed', 'Cancelled'].includes(lec.status)) {
      return false;
    }
    if (subjectId !== 'ALL' && lec.subjectId !== subjectId) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const sub = state.subjects.find((s) => s.id === lec.subjectId);
    return (
      lec.topic.toLowerCase().includes(q) ||
      lec.batch.toLowerCase().includes(q) ||
      lec.location.toLowerCase().includes(q) ||
      (sub &&
        (sub.code.toLowerCase().includes(q) || sub.name.toLowerCase().includes(q)))
    );
  });

  const handleOpenModal = (existingLecture = null) => {
    openModal({
      title: existingLecture ? 'Update Lecture' : 'Schedule New Lecture',
      render: (close) => (
        <LectureFormModal
          state={state}
          existingLecture={existingLecture}
          onClose={close}
          showToast={showToast}
          onSave={(payload) => {
            mutateState((draft) => {
              if (existingLecture) {
                const target = draft.lectures.find(
                  (l) => l.id === existingLecture.id
                );
                if (target) Object.assign(target, payload);
              } else {
                draft.lectures.unshift(payload);
              }
            });
            close();
            showToast(
              'success',
              existingLecture ? 'Lecture updated.' : 'New lecture scheduled.'
            );
          }}
        />
      )
    });
  };

  return (
    <>
      <div className="section-header-row">
        <div>
          <p className="section-subtitle">
            Schedule, update, or cancel lectures across your assigned subjects and
            batches.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => handleOpenModal(null)}
        >
          + Schedule New Lecture
        </button>
      </div>

      <div className="tab-bar">
        {[
          ['ALL', 'All Lectures'],
          ['UPCOMING', 'Upcoming Lectures'],
          ['COMPLETED', 'Completed Lectures'],
          ['HISTORY', 'Lecture History']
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
            placeholder="Search by topic, subject, batch or room..."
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
                <th>Date &amp; Time</th>
                <th>Subject &amp; Course</th>
                <th>Batch</th>
                <th>Topic</th>
                <th>Classroom / Online Link</th>
                <th>Status</th>
                <th className="table-actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                filtered.map((lec) => {
                  const sub = state.subjects.find((s) => s.id === lec.subjectId);
                  const crs = state.courses.find(
                    (c) => c.courseId === lec.courseId
                  );
                  const isOnline =
                    lec.mode === 'Online' || /^https?:\/\//i.test(lec.location);
                  return (
                    <tr key={lec.id}>
                      <td>
                        <strong>{formatDate(lec.date)}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {lec.time}
                        </small>
                      </td>
                      <td>
                        <strong>{sub?.code || ''}</strong> {sub?.name || ''}
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {crs?.name || crs?.code || ''}
                        </small>
                      </td>
                      <td>{lec.batch}</td>
                      <td>{lec.topic}</td>
                      <td>
                        {isOnline ? (
                          <a
                            href={lec.location}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              color: 'var(--primary-blue)',
                              fontWeight: 600
                            }}
                          >
                            Join Online Session
                          </a>
                        ) : (
                          lec.location
                        )}
                      </td>
                      <td>
                        <StatusBadge status={lec.status} />
                      </td>
                      <td className="table-actions-col">
                        <div className="btn-group">
                          {lec.status === 'Scheduled' ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-edit btn-sm"
                                onClick={() => handleOpenModal(lec)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => {
                                  mutateState((draft) => {
                                    const target = draft.lectures.find(
                                      (l) => l.id === lec.id
                                    );
                                    if (target) target.status = 'Completed';
                                  });
                                  showToast('success', 'Lecture marked as completed.');
                                }}
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                className="btn btn-cancel btn-sm"
                                onClick={() =>
                                  confirmAction({
                                    title: 'Cancel Lecture',
                                    message: `Are you sure you want to cancel "${lec.topic}" scheduled for ${formatDate(lec.date)}?`,
                                    confirmLabel: 'Cancel Lecture',
                                    confirmVariant: 'btn-danger',
                                    onConfirm: () => {
                                      mutateState((draft) => {
                                        const target = draft.lectures.find(
                                          (l) => l.id === lec.id
                                        );
                                        if (target) target.status = 'Cancelled';
                                      });
                                      showToast('info', 'Lecture has been cancelled.');
                                    }
                                  })
                                }
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <span
                              style={{
                                color: 'var(--text-muted)',
                                fontSize: '0.8rem'
                              }}
                            >
                              Archived
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="empty-state">
                    No lectures match the current filter.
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
