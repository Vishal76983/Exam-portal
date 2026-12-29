/**
 * Lecture Management Module (Teacher Panel)
 *
 * Organized into 3 tabs inside the existing Lecture Management sidebar item:
 *   1. Live Sessions (Jitsi Meet rooms, scheduling, live join, attendance, recording upload)
 *   2. Recorded Lectures (MP4/WebM upload, preview, publish/unpublish, live-recording badge)
 *   3. Session History (completed & cancelled sessions with attendance & recording links)
 */
import { useState } from 'react';
import {
  Eye,
  Plus,
  Radio,
  UploadCloud,
  Users,
  Video
} from 'lucide-react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import {
  MEETING_PLATFORMS,
  buildJitsiRoomUrl,
  computeSessionDurationMinutes,
  validateMeetingUrl
} from '../../utils/sessionHelpers.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import JitsiMeetingModal from '../../components/common/JitsiMeetingModal.jsx';
import TeacherRecordedLectures, {
  UploadRecordedLectureModal,
  VideoPreviewModal
} from './TeacherRecordedLectures.jsx';

function LiveSessionFormModal({ state, existingSession, onClose, onSave, showToast }) {
  const initialCourseId =
    existingSession?.courseId || state.courses[0]?.courseId || '';
  const initialSubjects = state.subjects.filter(
    (s) => s.courseId === initialCourseId
  );

  const [title, setTitle] = useState(
    existingSession?.title || existingSession?.topic || ''
  );
  const [courseId, setCourseId] = useState(initialCourseId);
  const [subjectId, setSubjectId] = useState(
    existingSession?.subjectId || initialSubjects[0]?.id || ''
  );
  const [description, setDescription] = useState(existingSession?.description || '');
  const [date, setDate] = useState(existingSession?.date || '2026-12-26');
  const [startTime, setStartTime] = useState(existingSession?.startTime || '11:00');
  const [endTime, setEndTime] = useState(existingSession?.endTime || '12:00');
  const [meetingPlatform, setMeetingPlatform] = useState(
    existingSession?.meetingPlatform || 'Jitsi Meet'
  );
  const [meetingLink, setMeetingLink] = useState(
    existingSession?.meetingLink ||
      (/^https?:\/\//i.test(existingSession?.location || '')
        ? existingSession.location
        : buildJitsiRoomUrl(
            'Live',
            initialSubjects[0]?.code || 'SLT',
            Date.now().toString(36).slice(-5)
          ))
  );
  const [instructions, setInstructions] = useState(
    existingSession?.instructions ||
      'Join 5 minutes before session start with a working microphone and camera.'
  );

  const currentCourse = state.courses.find((c) => c.courseId === courseId);
  const courseSubjects = state.subjects.filter((s) => s.courseId === courseId);
  const activeSub = state.subjects.find((s) => s.id === subjectId);
  const durationMinutes = computeSessionDurationMinutes(startTime, endTime);

  const handleGenerateJitsi = () => {
    const url = buildJitsiRoomUrl(
      'Live',
      activeSub?.code || currentCourse?.code || 'SLT',
      Date.now().toString(36).slice(-6)
    );
    setMeetingPlatform('Jitsi Meet');
    setMeetingLink(url);
    showToast('info', 'Unique Jitsi Meet room generated.');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !activeSub || !date || !startTime || !endTime) {
      showToast('error', 'Please fill in all required live session fields.');
      return;
    }
    if (endTime <= startTime) {
      showToast('error', 'End time must be later than start time.');
      return;
    }
    const urlErr = validateMeetingUrl(meetingLink);
    if (urlErr) {
      showToast('error', urlErr);
      return;
    }

    onSave({
      id: existingSession?.id || TeacherERPService.generateId('LEC-LIVE'),
      sessionType: 'live',
      title: title.trim(),
      topic: title.trim(),
      courseId: activeSub.courseId,
      subjectId: activeSub.id,
      batch: activeSub.batch,
      assignedTeacherId: state.teacher.erpId,
      assignedTeacherName: state.teacher.name,
      description: description.trim(),
      date,
      startTime,
      endTime,
      time: formatTimeRange(startTime, endTime),
      durationMinutes,
      mode: 'Online',
      meetingPlatform,
      meetingLink: meetingLink.trim(),
      location: meetingLink.trim(),
      instructions: instructions.trim(),
      status: existingSession?.status || 'Scheduled',
      attendance: existingSession?.attendance || {},
      recordingId: existingSession?.recordingId || null,
      recordingStatus: existingSession?.recordingStatus || 'None'
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-group is-full">
          <label className="form-label" htmlFor="ls-title">
            Session Title
          </label>
          <input
            id="ls-title"
            className="form-input"
            value={title}
            required
            placeholder="e.g., Data Science – Pandas and Data Visualization"
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ls-course">
            Course
          </label>
          <select
            id="ls-course"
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
                {c.name} ({c.batch})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ls-sub">
            Subject
          </label>
          <select
            id="ls-sub"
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
          <label className="form-label" htmlFor="ls-batch">
            Assigned Batch
          </label>
          <input
            id="ls-batch"
            className="form-input"
            value={currentCourse?.batch || ''}
            readOnly
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ls-date">
            Session Date
          </label>
          <input
            id="ls-date"
            type="date"
            className="form-input"
            value={date}
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ls-start">
            Start Time
          </label>
          <input
            id="ls-start"
            type="time"
            className="form-input"
            value={startTime}
            required
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ls-end">
            End Time
          </label>
          <input
            id="ls-end"
            type="time"
            className="form-input"
            value={endTime}
            required
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ls-dur">
            Session Duration
          </label>
          <input
            id="ls-dur"
            className="form-input"
            value={`${durationMinutes} mins`}
            readOnly
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ls-platform">
            Meeting Platform
          </label>
          <select
            id="ls-platform"
            className="form-select"
            value={meetingPlatform}
            onChange={(e) => setMeetingPlatform(e.target.value)}
          >
            {MEETING_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="ls-link">
            Meeting Link (Jitsi Meet / External)
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              id="ls-link"
              className="form-input"
              style={{ flex: 1, minWidth: '240px' }}
              value={meetingLink}
              required
              placeholder="https://meet.jit.si/StreamLineTech-Live-..."
              onChange={(e) => setMeetingLink(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-edit"
              onClick={handleGenerateJitsi}
            >
              Generate Jitsi Room
            </button>
          </div>
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="ls-desc">
            Session Description
          </label>
          <textarea
            id="ls-desc"
            className="form-textarea"
            value={description}
            placeholder="Describe what will be taught and demonstrated during this live class..."
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="ls-inst">
            Session Instructions
          </label>
          <textarea
            id="ls-inst"
            className="form-textarea"
            value={instructions}
            placeholder="Pre-requisites, IDE setup, microphone/camera guidelines..."
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {existingSession ? 'Save Live Session' : 'Create Live Session'}
        </button>
      </div>
    </form>
  );
}

function SessionAttendanceModal({ state, session, onClose, onSave }) {
  const enrolled = (state.students || []).filter(
    (s) => s.courseId === session.courseId && s.batch === session.batch
  );
  const [attDraft, setAttDraft] = useState(() => {
    const map = {};
    enrolled.forEach((stu) => {
      map[stu.id] = session.attendance?.[stu.id] || 'Present';
    });
    return map;
  });

  const presentCount = Object.values(attDraft).filter((v) => v === 'Present' || v === 'Late').length;

  return (
    <div>
      <div className="role-banner" style={{ marginBottom: '12px' }}>
        <strong>{session.title || session.topic}</strong> — Batch {session.batch} •{' '}
        {presentCount} / {enrolled.length} Present/Late
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Student Name</th>
              <th>Attendance Status</th>
            </tr>
          </thead>
          <tbody>
            {enrolled.length ? (
              enrolled.map((stu) => (
                <tr key={stu.id}>
                  <td><strong>{stu.id}</strong></td>
                  <td>{stu.name}</td>
                  <td>
                    <select
                      className="form-select"
                      value={attDraft[stu.id] || 'Present'}
                      onChange={(e) =>
                        setAttDraft((prev) => ({
                          ...prev,
                          [stu.id]: e.target.value
                        }))
                      }
                    >
                      <option value="Present">Present</option>
                      <option value="Late">Late</option>
                      <option value="Absent">Absent</option>
                    </select>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3} className="empty-state">
                  No enrolled students found for Batch {session.batch}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onSave(attDraft)}
        >
          Save Attendance
        </button>
      </div>
    </div>
  );
}

export default function TeacherLectures({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  const [activeTab, setActiveTab] = useState('LIVE'); // LIVE | RECORDED | HISTORY
  const [subjectId, setSubjectId] = useState('ALL');
  const [liveStatusFilter, setLiveStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [meetingSession, setMeetingSession] = useState(null);

  const allLectures = state.lectures || [];
  const matchesFilter = (lec) => {
    if (subjectId !== 'ALL' && lec.subjectId !== subjectId) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const sub = state.subjects.find((s) => s.id === lec.subjectId);
    return (
      String(lec.title || lec.topic || '').toLowerCase().includes(q) ||
      String(lec.batch || '').toLowerCase().includes(q) ||
      (sub &&
        (sub.code.toLowerCase().includes(q) || sub.name.toLowerCase().includes(q)))
    );
  };

  const liveSessions = allLectures.filter((lec) => {
    if (lec.sessionType !== 'live' && lec.mode !== 'Online') return false;
    if (liveStatusFilter === 'ALL') return true;
    return lec.status === liveStatusFilter;
  }).filter(matchesFilter);

  const historySessions = allLectures.filter((lec) =>
    ['Completed', 'Cancelled'].includes(lec.status)
  ).filter(matchesFilter);

  const handleOpenCreateModal = (existingSession = null) => {
    openModal({
      title: existingSession ? 'Edit Live Session' : 'Create Live Session',
      wide: true,
      render: (close) => (
        <LiveSessionFormModal
          state={state}
          existingSession={existingSession}
          onClose={close}
          showToast={showToast}
          onSave={(payload) => {
            mutateState((draft) => {
              const idx = draft.lectures.findIndex((l) => l.id === payload.id);
              if (idx >= 0) {
                Object.assign(draft.lectures[idx], payload);
              } else {
                draft.lectures.unshift(payload);
              }
            });
            close();
            showToast(
              'success',
              existingSession
                ? 'Live session updated.'
                : 'Live session scheduled and synced with Student Portal.'
            );
          }}
        />
      )
    });
  };

  const handleOpenAttendance = (session) => {
    openModal({
      title: `Attendance — ${session.title || session.topic}`,
      wide: true,
      render: (close) => (
        <SessionAttendanceModal
          state={state}
          session={session}
          onClose={close}
          onSave={(attMap) => {
            mutateState((draft) => {
              const target = draft.lectures.find((l) => l.id === session.id);
              if (target) target.attendance = attMap;
            });
            close();
            showToast('success', 'Session attendance saved.');
          }}
        />
      )
    });
  };

  const handleUploadRecording = (session) => {
    openModal({
      title: 'Upload Live Session Recording',
      wide: true,
      render: (close) => (
        <UploadRecordedLectureModal
          state={state}
          linkedLiveSession={session}
          onClose={close}
          showToast={showToast}
          onSave={(payload) => {
            mutateState((draft) => {
              draft.recordedLectures = draft.recordedLectures || [];
              const idx = draft.recordedLectures.findIndex((r) => r.id === payload.id);
              if (idx >= 0) {
                draft.recordedLectures[idx] = payload;
              } else {
                draft.recordedLectures.unshift(payload);
              }
              const target = draft.lectures.find((l) => l.id === session.id);
              if (target) {
                target.recordingId = payload.id;
                target.recordingStatus = payload.status;
              }
            });
            close();
            showToast(
              'success',
              payload.status === 'Published'
                ? 'Recording linked and published to Student Video Lectures!'
                : 'Recording uploaded and linked to session.'
            );
          }}
        />
      )
    });
  };

  const handlePreviewLinkedRecording = (recordingId) => {
    const rec = (state.recordedLectures || []).find((r) => r.id === recordingId);
    if (!rec) {
      showToast('error', 'Linked recording not found.');
      return;
    }
    openModal({
      title: rec.title,
      wide: true,
      render: (close) => <VideoPreviewModal lecture={rec} onClose={close} />
    });
  };

  const getAttendanceSummary = (session) => {
    const enrolled = (state.students || []).filter(
      (s) => s.courseId === session.courseId && s.batch === session.batch
    );
    const att = session.attendance || {};
    const marked = Object.values(att).filter((v) => v === 'Present' || v === 'Late').length;
    return `${marked} / ${enrolled.length}`;
  };

  return (
    <>
      <div className="tab-bar">
        {[
          ['LIVE', 'Live Sessions'],
          ['RECORDED', 'Recorded Lectures'],
          ['HISTORY', 'Session History']
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`tab-btn ${activeTab === key ? 'is-active' : ''}`}
            onClick={() => setActiveTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'RECORDED' && (
        <TeacherRecordedLectures
          state={state}
          mutateState={mutateState}
          openModal={openModal}
          confirmAction={confirmAction}
          showToast={showToast}
        />
      )}

      {activeTab === 'LIVE' && (
        <article className="panel-card">
          <div className="section-header-row" style={{ marginBottom: '14px' }}>
            <div>
              <h3 style={{ margin: 0 }}>Live Sessions</h3>
              <small style={{ color: 'var(--text-muted)' }}>
                Schedule and conduct Jitsi Meet live classes. After completion, upload the MP4/WebM recording to publish it to Student Video Lectures.
              </small>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleOpenCreateModal(null)}
            >
              <Plus size={15} /> Create Live Session
            </button>
          </div>

          <div className="filter-bar">
            <input
              type="search"
              className="form-input"
              placeholder="Search live session title, subject or batch..."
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
            <select
              className="form-select"
              value={liveStatusFilter}
              onChange={(e) => setLiveStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Live">Live</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Session &amp; Course</th>
                  <th>Batch &amp; Attendance</th>
                  <th>Platform</th>
                  <th>Status</th>
                  <th className="table-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {liveSessions.length ? (
                  liveSessions.map((sess) => {
                    const sub = state.subjects.find((s) => s.id === sess.subjectId);
                    const crs = state.courses.find((c) => c.courseId === sess.courseId);
                    const meetingUrl = sess.meetingLink || sess.location;
                    return (
                      <tr key={sess.id}>
                        <td>
                          <strong>{formatDate(sess.date)}</strong>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            {sess.time} {sess.durationMinutes ? `(${sess.durationMinutes} min)` : ''}
                          </small>
                        </td>
                        <td>
                          <strong>{sess.title || sess.topic}</strong>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            {crs?.name || sess.courseId} • {sub ? `${sub.code} – ${sub.name}` : ''}
                          </small>
                          {sess.recordingId && (
                            <div style={{ marginTop: '4px' }}>
                              <span className="badge badge-green">
                                Recording {sess.recordingStatus || 'Uploaded'}
                              </span>
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{sess.batch}</strong>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            Present: {getAttendanceSummary(sess)}
                          </small>
                        </td>
                        <td>{sess.meetingPlatform || 'Jitsi Meet'}</td>
                        <td>
                          <StatusBadge status={sess.status} />
                        </td>
                        <td className="table-actions-col">
                          <div className="btn-group">
                            {(sess.status === 'Scheduled' || sess.status === 'Live') && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => setMeetingSession(sess)}
                              >
                                <Radio size={13} />{' '}
                                {sess.status === 'Live' ? 'Join Live' : 'Start Meeting'}
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-edit btn-sm"
                              onClick={() => handleOpenAttendance(sess)}
                            >
                              <Users size={13} /> Attendance
                            </button>
                            {(sess.status === 'Scheduled' || sess.status === 'Live') && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-edit btn-sm"
                                  onClick={() => handleOpenCreateModal(sess)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => {
                                    mutateState((draft) => {
                                      const target = draft.lectures.find((l) => l.id === sess.id);
                                      if (target) target.status = 'Completed';
                                    });
                                    showToast(
                                      'success',
                                      'Live session completed. You can now upload the recording.'
                                    );
                                  }}
                                >
                                  Complete
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-cancel btn-sm"
                                  onClick={() =>
                                    confirmAction({
                                      title: 'Cancel Live Session',
                                      message: `Cancel "${sess.title || sess.topic}" scheduled for ${formatDate(sess.date)}? Students will see the Cancelled status.`,
                                      confirmLabel: 'Cancel Session',
                                      confirmVariant: 'btn-danger',
                                      onConfirm: () => {
                                        mutateState((draft) => {
                                          const target = draft.lectures.find((l) => l.id === sess.id);
                                          if (target) target.status = 'Cancelled';
                                        });
                                        showToast('info', 'Live session cancelled.');
                                      }
                                    })
                                  }
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {sess.status === 'Completed' && (
                              sess.recordingId ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handlePreviewLinkedRecording(sess.recordingId)}
                                >
                                  <Eye size={13} /> Watch Recording
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleUploadRecording(sess)}
                                >
                                  <UploadCloud size={13} /> Upload Recording
                                </button>
                              )
                            )}
                            {!meetingUrl && sess.status === 'Cancelled' && (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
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
                    <td colSpan={6} className="empty-state">
                      No live sessions match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      )}

      {activeTab === 'HISTORY' && (
        <article className="panel-card">
          <div className="section-header-row" style={{ marginBottom: '14px' }}>
            <div>
              <h3 style={{ margin: 0 }}>Session History</h3>
              <small style={{ color: 'var(--text-muted)' }}>
                Completed and cancelled classroom &amp; live sessions with attendance summaries and recording links.
              </small>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Session / Topic</th>
                  <th>Type &amp; Batch</th>
                  <th>Attendance</th>
                  <th>Recording</th>
                  <th>Status</th>
                  <th className="table-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {historySessions.length ? (
                  historySessions.map((sess) => {
                    const isLive = sess.sessionType === 'live' || sess.mode === 'Online';
                    return (
                      <tr key={sess.id}>
                        <td>
                          <strong>{formatDate(sess.date)}</strong>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>{sess.time}</small>
                        </td>
                        <td><strong>{sess.title || sess.topic}</strong></td>
                        <td>
                          {isLive ? 'Live Online' : 'Classroom'} • <strong>{sess.batch}</strong>
                        </td>
                        <td>{getAttendanceSummary(sess)}</td>
                        <td>
                          {sess.recordingId ? (
                            <span className="badge badge-green">
                              Recording {sess.recordingStatus || 'Published'}
                            </span>
                          ) : isLive && sess.status === 'Completed' ? (
                            <span className="badge badge-amber">Not Uploaded</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          <StatusBadge status={sess.status} />
                        </td>
                        <td className="table-actions-col">
                          <div className="btn-group">
                            <button
                              type="button"
                              className="btn btn-edit btn-sm"
                              onClick={() => handleOpenAttendance(sess)}
                            >
                              <Users size={13} /> Attendance
                            </button>
                            {isLive && sess.status === 'Completed' && (
                              sess.recordingId ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handlePreviewLinkedRecording(sess.recordingId)}
                                >
                                  <Video size={13} /> View Recording
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleUploadRecording(sess)}
                                >
                                  <UploadCloud size={13} /> Upload Recording
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      No completed or cancelled sessions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      )}

      <JitsiMeetingModal
        isOpen={Boolean(meetingSession)}
        title={meetingSession?.title || meetingSession?.topic || 'Live Class'}
        meetingUrl={meetingSession?.meetingLink || meetingSession?.location || ''}
        meetingPlatform={meetingSession?.meetingPlatform || 'Jitsi Meet'}
        displayName={state.teacher?.name || 'Instructor'}
        roleLabel="Teacher"
        subtitle={meetingSession ? `Batch ${meetingSession.batch}` : ''}
        onClose={() => setMeetingSession(null)}
        onMarkLive={() => {
          if (!meetingSession || meetingSession.status !== 'Scheduled') return;
          mutateState((draft) => {
            const target = draft.lectures.find((l) => l.id === meetingSession.id);
            if (target) target.status = 'Live';
          });
        }}
      />
    </>
  );
}
