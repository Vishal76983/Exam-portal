/**
 * Viva Management Module (Teacher Panel)
 *
 * Allows teachers to schedule individual or batch online viva examinations,
 * assign student slots, launch live Jitsi Meet rooms, mark attendance,
 * record marks & examiner feedback, and submit viva scores through the
 * existing Admin approval & publication workflow.
 */
import { useMemo, useState } from 'react';
import { ClipboardCheck, Pencil, Plus, Radio, Users } from 'lucide-react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import {
  MEETING_PLATFORMS,
  buildJitsiRoomUrl,
  normalizeInstructionsList,
  validateMeetingUrl
} from '../../utils/sessionHelpers.js';
import { formatDate, formatNowTimestamp } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import JitsiMeetingModal from '../../components/common/JitsiMeetingModal.jsx';

function VivaFormModal({ state, existing, onClose, onSave, showToast }) {
  const initialCourseId = existing?.courseId || state.courses[0]?.courseId || '';
  const initialSubjects = state.subjects.filter((s) => s.courseId === initialCourseId);

  const [title, setTitle] = useState(existing?.title || '');
  const [courseId, setCourseId] = useState(initialCourseId);
  const [subjectId, setSubjectId] = useState(
    existing?.subjectId || initialSubjects[0]?.id || ''
  );
  const [date, setDate] = useState(existing?.date || '2026-12-28');
  const [startTime, setStartTime] = useState(existing?.startTime || '11:00');
  const [durationMinutes, setDurationMinutes] = useState(existing?.durationMinutes || 20);
  const [examinerName, setExaminerName] = useState(
    existing?.examinerName || state.teacher?.name || ''
  );
  const [maximumMarks, setMaximumMarks] = useState(existing?.maximumMarks || 25);
  const [passingMarks, setPassingMarks] = useState(existing?.passingMarks || 10);
  const [mode, setMode] = useState(existing?.mode || 'batch');
  const [description, setDescription] = useState(existing?.description || '');
  const [topics, setTopics] = useState(existing?.topics || '');
  const [instructions, setInstructions] = useState(
    Array.isArray(existing?.instructions)
      ? existing.instructions.join('\n')
      : existing?.instructions ||
        'Join the virtual viva room 10 minutes before your allotted slot.\nKeep your College ID Card and project workspace ready for screen sharing.\nEnsure a working microphone, camera, and stable internet connection.'
  );
  const [meetingPlatform, setMeetingPlatform] = useState(
    existing?.meetingPlatform || 'Jitsi Meet'
  );
  const [meetingLink, setMeetingLink] = useState(
    existing?.meetingLink ||
      buildJitsiRoomUrl(
        'Viva',
        initialSubjects[0]?.code || 'SLT',
        Date.now().toString(36).slice(-5)
      )
  );
  const [selectedStudentIds, setSelectedStudentIds] = useState(() =>
    Array.isArray(existing?.studentSlots) && existing.studentSlots.length > 0
      ? existing.studentSlots.map((s) => s.studentId)
      : []
  );

  const activeCourse = state.courses.find((c) => c.courseId === courseId);
  const courseSubjects = state.subjects.filter((s) => s.courseId === courseId);
  const activeSub = state.subjects.find((s) => s.id === subjectId);
  const batchStudents = (state.students || []).filter(
    (s) => s.courseId === courseId && s.batch === activeCourse?.batch
  );

  const toggleStudent = (stuId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(stuId) ? prev.filter((id) => id !== stuId) : [...prev, stuId]
    );
  };

  const handleGenerateJitsi = () => {
    const url = buildJitsiRoomUrl(
      'Viva',
      activeSub?.code || activeCourse?.code || 'SLT',
      Date.now().toString(36).slice(-6)
    );
    setMeetingPlatform('Jitsi Meet');
    setMeetingLink(url);
    showToast('info', 'Unique Jitsi Meet viva room generated.');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !activeSub || !date || !startTime || !examinerName.trim()) {
      showToast('error', 'Please complete all required viva fields.');
      return;
    }
    const maxM = Number(maximumMarks);
    const passM = Number(passingMarks);
    if (Number.isNaN(maxM) || maxM < 1 || Number.isNaN(passM) || passM < 1 || passM > maxM) {
      showToast('error', 'Passing marks must be between 1 and maximum marks.');
      return;
    }
    const urlErr = validateMeetingUrl(meetingLink);
    if (urlErr) {
      showToast('error', urlErr);
      return;
    }

    const assignedStudents =
      mode === 'individual' && selectedStudentIds.length > 0
        ? selectedStudentIds
        : batchStudents.map((s) => s.id);

    if (mode === 'individual' && selectedStudentIds.length === 0) {
      showToast('error', 'Select at least one student for an individual viva session.');
      return;
    }

    const existingSlotMap = new Map(
      (existing?.studentSlots || []).map((slot) => [slot.studentId, slot])
    );

    const [sh, sm] = startTime.split(':').map(Number);
    const dur = Math.max(5, Number(durationMinutes) || 20);
    const studentSlots = assignedStudents.map((stuId, idx) => {
      const prev = existingSlotMap.get(stuId);
      if (prev) return { ...prev, maxMarks: maxM };
      const totalMins = (sh || 10) * 60 + (sm || 0) + idx * dur;
      const slotH = Math.floor((totalMins / 60) % 24);
      const slotM = totalMins % 60;
      const slotTime = `${String(slotH).padStart(2, '0')}:${String(slotM).padStart(2, '0')}`;
      return {
        studentId: stuId,
        slotTime,
        attendance: 'Scheduled',
        marks: null,
        maxMarks: maxM,
        feedback: ''
      };
    });

    onSave({
      id: existing?.id || TeacherERPService.generateId('VIVA'),
      title: title.trim(),
      courseId: activeSub.courseId,
      subjectId: activeSub.id,
      batch: activeSub.batch,
      assignedTeacherId: state.teacher.erpId,
      examinerName: examinerName.trim(),
      examinerRole: existing?.examinerRole || `${state.teacher.designation} & Examiner`,
      date,
      startTime,
      durationMinutes: dur,
      description: description.trim(),
      topics: topics.trim(),
      instructions: normalizeInstructionsList(instructions),
      meetingPlatform,
      meetingLink: meetingLink.trim(),
      mode,
      maximumMarks: maxM,
      passingMarks: passM,
      status: existing?.status || 'Scheduled',
      resultStatus: existing?.resultStatus || 'Draft',
      adminRemarks: existing?.adminRemarks || '',
      studentSlots,
      approvalHistory: existing?.approvalHistory || [
        {
          timestamp: formatNowTimestamp(),
          actor: state.teacher.name,
          action: 'Viva session scheduled and published to Student Viva Exams.'
        }
      ]
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-group is-full">
          <label className="form-label" htmlFor="vf-title">
            Viva Title
          </label>
          <input
            id="vf-title"
            className="form-input"
            value={title}
            required
            placeholder="e.g., Java Spring Boot & SQL Server Architecture Viva"
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-course">
            Course
          </label>
          <select
            id="vf-course"
            className="form-select"
            value={courseId}
            required
            onChange={(e) => {
              const nextCourse = e.target.value;
              setCourseId(nextCourse);
              const first = state.subjects.find((s) => s.courseId === nextCourse);
              setSubjectId(first?.id || '');
              setSelectedStudentIds([]);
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
          <label className="form-label" htmlFor="vf-sub">
            Subject
          </label>
          <select
            id="vf-sub"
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
          <label className="form-label" htmlFor="vf-batch">
            Assigned Batch
          </label>
          <input
            id="vf-batch"
            className="form-input"
            value={activeCourse?.batch || ''}
            readOnly
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-mode">
            Viva Mode
          </label>
          <select
            id="vf-mode"
            className="form-select"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="batch">Batch Viva (All Enrolled Students)</option>
            <option value="individual">Individual Viva Slots (Select Students)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-date">
            Viva Date
          </label>
          <input
            id="vf-date"
            type="date"
            className="form-input"
            value={date}
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-start">
            Start Time
          </label>
          <input
            id="vf-start"
            type="time"
            className="form-input"
            value={startTime}
            required
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-dur">
            Duration per Slot (mins)
          </label>
          <input
            id="vf-dur"
            type="number"
            min="5"
            max="120"
            className="form-input"
            value={durationMinutes}
            required
            onChange={(e) => setDurationMinutes(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-examiner">
            Examiner Name
          </label>
          <input
            id="vf-examiner"
            className="form-input"
            value={examinerName}
            required
            onChange={(e) => setExaminerName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-max">
            Maximum Marks
          </label>
          <input
            id="vf-max"
            type="number"
            min="1"
            max="100"
            className="form-input"
            value={maximumMarks}
            required
            onChange={(e) => setMaximumMarks(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-pass">
            Passing Marks
          </label>
          <input
            id="vf-pass"
            type="number"
            min="1"
            max={maximumMarks}
            className="form-input"
            value={passingMarks}
            required
            onChange={(e) => setPassingMarks(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="vf-platform">
            Meeting Platform
          </label>
          <select
            id="vf-platform"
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
          <label className="form-label" htmlFor="vf-link">
            Meeting Link (Jitsi Meet / External)
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              id="vf-link"
              className="form-input"
              style={{ flex: 1, minWidth: '240px' }}
              value={meetingLink}
              required
              onChange={(e) => setMeetingLink(e.target.value)}
            />
            <button type="button" className="btn btn-edit" onClick={handleGenerateJitsi}>
              Generate Jitsi Room
            </button>
          </div>
        </div>

        {mode === 'individual' && (
          <div className="form-group is-full">
            <label className="form-label">
              Assign Students to Individual Viva Slots ({selectedStudentIds.length} selected)
            </label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: '8px',
                padding: '10px',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                maxHeight: '160px',
                overflowY: 'auto'
              }}
            >
              {batchStudents.map((stu) => (
                <label
                  key={stu.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.includes(stu.id)}
                    onChange={() => toggleStudent(stu.id)}
                  />
                  <span>
                    <strong>{stu.id}</strong> — {stu.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="form-group is-full">
          <label className="form-label" htmlFor="vf-desc">
            Viva Description
          </label>
          <textarea
            id="vf-desc"
            className="form-textarea"
            value={description}
            placeholder="Describe the objective and format of the oral assessment..."
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="vf-topics">
            Topics to be Covered
          </label>
          <input
            id="vf-topics"
            className="form-input"
            value={topics}
            placeholder="e.g., Bean Lifecycle, JPA N+1 query problem, REST status codes"
            onChange={(e) => setTopics(e.target.value)}
          />
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="vf-inst">
            Instructions (one per line)
          </label>
          <textarea
            id="vf-inst"
            className="form-textarea"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {existing ? 'Save Viva Session' : 'Create Viva Session'}
        </button>
      </div>
    </form>
  );
}

function VivaEvaluationModal({ state, viva, onClose, onSave, showToast }) {
  const isEditable =
    viva.resultStatus === 'Draft' ||
    viva.resultStatus === 'Returned for Correction' ||
    !viva.resultStatus;

  const [slots, setSlots] = useState(() =>
    (viva.studentSlots || []).map((slot) => ({ ...slot }))
  );

  const updateSlot = (studentId, patch) => {
    setSlots((prev) =>
      prev.map((slot) => (slot.studentId === studentId ? { ...slot, ...patch } : slot))
    );
  };

  const handlePersist = (submitToAdmin) => {
    for (const slot of slots) {
      if (slot.marks !== null && slot.marks !== '') {
        const num = Number(slot.marks);
        if (Number.isNaN(num) || num < 0 || num > viva.maximumMarks) {
          showToast(
            'error',
            `Marks for ${slot.studentId} must be between 0 and ${viva.maximumMarks}.`
          );
          return;
        }
      }
    }
    if (submitToAdmin) {
      const evaluatedAny = slots.some(
        (s) => s.attendance === 'Present' && s.marks !== null && s.marks !== ''
      );
      if (!evaluatedAny) {
        showToast(
          'error',
          'Please mark attendance and enter marks for at least one student before submitting to Admin.'
        );
        return;
      }
    }

    const cleanedSlots = slots.map((s) => ({
      ...s,
      marks:
        s.marks === '' || s.marks === null || s.marks === undefined
          ? null
          : Number(s.marks),
      maxMarks: viva.maximumMarks,
      feedback: String(s.feedback || '').trim()
    }));

    onSave(cleanedSlots, submitToAdmin);
  };

  return (
    <div>
      <div className="role-banner" style={{ marginBottom: '12px' }}>
        <strong>{viva.title}</strong> • Max Marks: {viva.maximumMarks} • Passing: {viva.passingMarks} • Result Status:{' '}
        <StatusBadge status={viva.resultStatus || 'Draft'} />
      </div>

      {viva.adminRemarks && (
        <div className="role-banner is-warning" style={{ marginBottom: '12px' }}>
          <strong>Admin Remarks:</strong> {viva.adminRemarks}
        </div>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student &amp; Slot</th>
              <th>Attendance</th>
              <th>Marks (/{viva.maximumMarks})</th>
              <th>Examiner Feedback</th>
            </tr>
          </thead>
          <tbody>
            {slots.length ? (
              slots.map((slot) => {
                const stu = (state.students || []).find((s) => s.id === slot.studentId);
                return (
                  <tr key={slot.studentId}>
                    <td>
                      <strong>{slot.studentId}</strong>
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {stu?.name || 'Student'} • Slot {slot.slotTime || viva.startTime}
                      </small>
                    </td>
                    <td>
                      <select
                        className="form-select"
                        disabled={!isEditable}
                        value={slot.attendance || 'Scheduled'}
                        onChange={(e) =>
                          updateSlot(slot.studentId, { attendance: e.target.value })
                        }
                      >
                        <option value="Scheduled">Scheduled</option>
                        <option value="Present">Present</option>
                        <option value="Absent">Absent</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        className="form-input"
                        style={{ width: '90px' }}
                        min="0"
                        max={viva.maximumMarks}
                        disabled={!isEditable || slot.attendance === 'Absent'}
                        value={slot.marks ?? ''}
                        onChange={(e) =>
                          updateSlot(slot.studentId, { marks: e.target.value })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-input"
                        disabled={!isEditable}
                        placeholder="Add oral feedback..."
                        value={slot.feedback || ''}
                        onChange={(e) =>
                          updateSlot(slot.studentId, { feedback: e.target.value })
                        }
                      />
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="empty-state">
                  No students assigned to this viva session.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
        {isEditable && (
          <>
            <button
              type="button"
              className="btn btn-edit"
              onClick={() => handlePersist(false)}
            >
              Save Evaluation Draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handlePersist(true)}
            >
              Submit to Admin for Approval
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function TeacherVivas({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  const [statusTab, setStatusTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [meetingViva, setMeetingViva] = useState(null);

  const vivas = useMemo(() => {
    const teacherId = state.teacher?.erpId;
    return (state.vivaSessions || [])
      .filter((v) => !v.assignedTeacherId || v.assignedTeacherId === teacherId)
      .filter((v) => statusTab === 'ALL' || v.status === statusTab)
      .filter((v) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          String(v.title || '').toLowerCase().includes(q) ||
          String(v.batch || '').toLowerCase().includes(q) ||
          String(v.examinerName || '').toLowerCase().includes(q) ||
          String(v.topics || '').toLowerCase().includes(q)
        );
      });
  }, [state.vivaSessions, state.teacher?.erpId, statusTab, search]);

  const handleOpenCreate = (existing = null) => {
    openModal({
      title: existing ? 'Edit Viva Session' : 'Create Viva Session',
      wide: true,
      render: (close) => (
        <VivaFormModal
          state={state}
          existing={existing}
          onClose={close}
          showToast={showToast}
          onSave={(payload) => {
            mutateState((draft) => {
              draft.vivaSessions = draft.vivaSessions || [];
              const idx = draft.vivaSessions.findIndex((v) => v.id === payload.id);
              if (idx >= 0) {
                draft.vivaSessions[idx] = payload;
              } else {
                draft.vivaSessions.unshift(payload);
              }
            });
            close();
            showToast(
              'success',
              existing
                ? 'Viva session updated.'
                : 'Viva session scheduled and synced with Student Viva Exams.'
            );
          }}
        />
      )
    });
  };

  const handleOpenEvaluation = (viva) => {
    openModal({
      title: `Attendance & Evaluation — ${viva.title}`,
      wide: true,
      render: (close) => (
        <VivaEvaluationModal
          state={state}
          viva={viva}
          onClose={close}
          showToast={showToast}
          onSave={(slots, submitToAdmin) => {
            mutateState((draft) => {
              const target = (draft.vivaSessions || []).find((v) => v.id === viva.id);
              if (!target) return;
              target.studentSlots = slots;
              if (submitToAdmin) {
                target.status = 'Completed';
                target.resultStatus = 'Submitted for Approval';
                target.approvalHistory = target.approvalHistory || [];
                target.approvalHistory.unshift({
                  timestamp: formatNowTimestamp(),
                  actor: draft.teacher.name,
                  action: 'Viva marks and examiner feedback submitted to Admin for approval.'
                });
                draft.adminNotifications = draft.adminNotifications || [];
                draft.adminNotifications.unshift({
                  id: TeacherERPService.generateId('ANTF'),
                  title: `Viva Result Approval Pending (${target.batch})`,
                  message: `${draft.teacher.name} submitted viva marks for "${target.title}" for Admin verification.`,
                  time: formatNowTimestamp(),
                  read: false
                });
              } else {
                target.resultStatus = target.resultStatus || 'Draft';
              }
            });
            close();
            showToast(
              'success',
              submitToAdmin
                ? 'Viva results submitted to Admin for approval & publication.'
                : 'Viva evaluation draft saved.'
            );
          }}
        />
      )
    });
  };

  return (
    <>
      <div className="tab-bar">
        {[
          ['ALL', 'All Vivas'],
          ['Scheduled', 'Upcoming'],
          ['Live', 'Live'],
          ['Completed', 'Completed'],
          ['Cancelled', 'Cancelled']
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`tab-btn ${statusTab === key ? 'is-active' : ''}`}
            onClick={() => setStatusTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <article className="panel-card">
        <div className="section-header-row" style={{ marginBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0 }}>Viva Examinations</h3>
            <small style={{ color: 'var(--text-muted)' }}>
              Schedule Jitsi Meet viva sessions, record attendance, enter marks &amp; feedback, and submit results for Admin approval and publication.
            </small>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleOpenCreate(null)}
          >
            <Plus size={15} /> Create Viva Session
          </button>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search viva title, topics, batch or examiner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Viva Title &amp; Course</th>
                <th>Schedule &amp; Examiner</th>
                <th>Slots</th>
                <th>Session Status</th>
                <th>Result Workflow</th>
                <th className="table-actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {vivas.length ? (
                vivas.map((viva) => {
                  const crs = state.courses.find((c) => c.courseId === viva.courseId);
                  const sub = state.subjects.find((s) => s.id === viva.subjectId);
                  const slotCount = (viva.studentSlots || []).length;
                  const gradedCount = (viva.studentSlots || []).filter(
                    (s) => s.marks !== null && s.marks !== undefined && s.marks !== ''
                  ).length;
                  return (
                    <tr key={viva.id}>
                      <td>
                        <strong>{viva.title}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {crs?.name || viva.courseId} • {sub ? `${sub.code}` : ''} • Batch {viva.batch}
                        </small>
                        {viva.topics && (
                          <div>
                            <small style={{ color: 'var(--text-muted)' }}>
                              Topics: {viva.topics}
                            </small>
                          </div>
                        )}
                      </td>
                      <td>
                        <strong>{formatDate(viva.date)}</strong> at {viva.startTime} ({viva.durationMinutes} min)
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {viva.examinerName} • {viva.meetingPlatform}
                        </small>
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Users size={13} /> {slotCount} ({gradedCount} graded)
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={viva.status} />
                      </td>
                      <td>
                        <StatusBadge status={viva.resultStatus || 'Draft'} />
                      </td>
                      <td className="table-actions-col">
                        <div className="btn-group">
                          {(viva.status === 'Scheduled' || viva.status === 'Live') && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setMeetingViva(viva)}
                            >
                              <Radio size={13} /> Start Viva
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-edit btn-sm"
                            onClick={() => handleOpenEvaluation(viva)}
                          >
                            <ClipboardCheck size={13} /> Evaluate
                          </button>
                          {(viva.status === 'Scheduled' || viva.status === 'Live') && (
                            <>
                              <button
                                type="button"
                                className="btn btn-edit btn-sm"
                                onClick={() => handleOpenCreate(viva)}
                              >
                                <Pencil size={13} /> Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-cancel btn-sm"
                                onClick={() =>
                                  confirmAction({
                                    title: 'Cancel Viva Session',
                                    message: `Cancel "${viva.title}" scheduled for ${formatDate(viva.date)}?`,
                                    confirmLabel: 'Cancel Viva',
                                    confirmVariant: 'btn-danger',
                                    onConfirm: () => {
                                      mutateState((draft) => {
                                        const target = (draft.vivaSessions || []).find(
                                          (v) => v.id === viva.id
                                        );
                                        if (target) target.status = 'Cancelled';
                                      });
                                      showToast('info', 'Viva session cancelled.');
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
                  <td colSpan={6} className="empty-state">
                    No viva sessions match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>

      <JitsiMeetingModal
        isOpen={Boolean(meetingViva)}
        title={meetingViva?.title || 'Viva Examination'}
        meetingUrl={meetingViva?.meetingLink || ''}
        meetingPlatform={meetingViva?.meetingPlatform || 'Jitsi Meet'}
        displayName={meetingViva?.examinerName || state.teacher?.name || 'Examiner'}
        roleLabel="Teacher"
        subtitle={meetingViva ? `Batch ${meetingViva.batch}` : ''}
        onClose={() => setMeetingViva(null)}
        onMarkLive={() => {
          if (!meetingViva || meetingViva.status !== 'Scheduled') return;
          mutateState((draft) => {
            const target = (draft.vivaSessions || []).find((v) => v.id === meetingViva.id);
            if (target) target.status = 'Live';
          });
        }}
      />
    </>
  );
}
