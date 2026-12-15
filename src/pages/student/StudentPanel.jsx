/**
 * Student Portal Controller
 * Exposes strictly Admin-approved examinations during scheduled windows and
 * displays marks/grades only after Admin publishes final results.
 */
import { useCallback, useEffect, useState } from 'react';
import useToast from '../../hooks/useToast.js';
import { clearAuthSession } from '../../services/erpAuthService.js';
import {
  STORAGE_KEY,
  getExamPhase,
  loadState,
  saveState,
  syncExaminationLifecycle
} from '../../services/erpPortalService.js';
import { AdminERPService } from '../../services/adminErpService.js';
import {
  calculateGrade,
  formatCurrentTime12h,
  formatDate,
  formatTimeRange,
  getInitials,
  openCertificatePdf
} from '../../utils/formatters.js';
import PortalShell from '../../components/layout/PortalShell.jsx';
import CertificatePreviewCard from '../../components/common/CertificatePreviewCard.jsx';
import { ConfirmDialog, Modal } from '../../components/common/Modal.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ToastContainer from '../../components/common/ToastContainer.jsx';
import {
  AwardIcon,
  FileTextIcon,
  SquareCheckIcon
} from '../../components/common/Icons.jsx';

const MENU_ITEMS = [
  { id: 'exams', label: 'My Examinations', icon: FileTextIcon },
  { id: 'results', label: 'Published Results', icon: SquareCheckIcon },
  { id: 'certificates', label: 'My Certificates', icon: AwardIcon }
];

function ExamAttemptModal({
  exam,
  courseName,
  initialNotes,
  onSaveProgress,
  onSubmitExam,
  onClose,
  showToast
}) {
  const [answerNotes, setAnswerNotes] = useState(initialNotes || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!answerNotes.trim()) {
      showToast('error', 'Please enter your responses before submitting.');
      return;
    }
    onSubmitExam(answerNotes.trim());
  };

  return (
    <>
      <div className="exam-info-grid" style={{ marginBottom: '16px' }}>
        <div className="exam-info-item">
          <small>Course &amp; Batch</small>
          <strong>
            {courseName} ({exam.batch})
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Question Paper</small>
          <strong>{exam.questionPaperName || 'Online Assessment'}</strong>
        </div>
        <div className="exam-info-item">
          <small>Schedule</small>
          <strong>
            {formatDate(exam.date)} |{' '}
            {formatTimeRange(exam.startTime, exam.endTime, exam.time)}
          </strong>
        </div>
        <div className="exam-info-item">
          <small>Marks (Pass / Total)</small>
          <strong>
            {exam.passingMarks} / {exam.totalMarks}
          </strong>
        </div>
      </div>

      <div className="role-banner" style={{ marginBottom: '14px' }}>
        <strong>Instructions:</strong> {exam.instructions}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="stu-ans-text">
            Examination Response / Answer Summary
          </label>
          <textarea
            id="stu-ans-text"
            className="form-textarea"
            style={{ minHeight: '130px' }}
            placeholder="Enter your examination answers or solution notes before submitting..."
            value={answerNotes}
            required
            onChange={(e) => setAnswerNotes(e.target.value)}
          />
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onSaveProgress(answerNotes);
              onClose();
            }}
          >
            Save &amp; Continue Later
          </button>
          <button type="submit" className="btn btn-primary">
            Submit Examination
          </button>
        </div>
      </form>
    </>
  );
}

export default function StudentPanel({ onNavigatePath, authenticatedStudentId }) {
  const [state, setState] = useState(() => loadState());
  const [activeSection, setActiveSection] = useState('exams');
  const [attemptExamId, setAttemptExamId] = useState(null);
  const [viewCertId, setViewCertId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const { toasts, showToast } = useToast();

  const mutateState = useCallback((updater) => {
    setState((prev) => {
      const cloned = JSON.parse(JSON.stringify(prev));
      updater(cloned);
      syncExaminationLifecycle(cloned);
      saveState(cloned);
      return cloned;
    });
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || e.key === STORAGE_KEY) {
        setState(loadState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const params = new URLSearchParams(window.location.search);
  const requestedId = authenticatedStudentId || params.get('studentId');
  const allStudents = AdminERPService.getAllStudents(state);
  const student =
    (requestedId &&
      allStudents.find(
        (s) => s.id.toUpperCase() === requestedId.toUpperCase()
      )) ||
    state.students[0];

  const findCourse = (courseId) =>
    (state.erpCourses || state.courses || []).find(
      (c) => c.courseId === courseId
    );

  const approvedExams = (state.erpExaminations || []).filter(
    (ex) =>
      ex.approvalStatus === 'Approved' &&
      ex.courseId === student.courseId &&
      ex.batch === student.batch
  );

  const enrichedExams = approvedExams.map((ex) => {
    const att = state.examAttendance?.[ex.id]?.[student.id] || {
      status: 'Not Started',
      startTime: '',
      submissionTime: ''
    };
    const phaseInfo = getExamPhase(ex, student.id);
    return { ex, att, phaseInfo };
  });

  const upcomingCount = enrichedExams.filter(
    (item) => item.phaseInfo.phase === 'Upcoming'
  ).length;
  const liveCount = enrichedExams.filter(
    (item) => item.phaseInfo.canAttempt && item.att.status !== 'Submitted'
  ).length;
  const submittedCount = enrichedExams.filter(
    (item) => item.att.status === 'Submitted'
  ).length;

  const publishedExams = approvedExams.filter(
    (ex) => ex.resultStatus === 'Published'
  );

  // Strictly show ONLY Admin-issued certificates belonging to the logged-in student
  const findSubject = (subjectId) => {
    for (const c of state.erpCourses || state.courses || []) {
      const sub = (c.subjects || []).find((s) => s.id === subjectId);
      if (sub) return { ...sub, courseName: c.name };
    }
    return null;
  };

  const issuedCertificates = (state.certificates || [])
    .filter(
      (c) =>
        c.studentId === student.id &&
        (c.status === 'Issued' || c.status === 'Approved & Issued')
    )
    .map((c) => {
      const sub = findSubject(c.subjectId);
      const certCourse = findCourse(c.courseId || student.courseId);
      const d = c.certificateDetails || {};
      return {
        ...c,
        studentName: student.name,
        courseName: d.courseName || certCourse?.name || '',
        subjectName:
          d.subjectName ||
          (sub ? `${sub.code} – ${sub.name}` : c.subjectId || ''),
        certificateType: d.certificateType || c.certificateType,
        issueDate: d.issueDate || c.issuedAt || c.requestedAt,
        certificateId:
          d.certificateId || c.certificateNumber || `SLT-2026-${c.id}`,
        academicSession: d.academicSession || c.academicSession || '2026–27',
        authorizedSignatory:
          d.authorizedSignatory ||
          c.authorizedSignatory ||
          'Dr. Arvind Kulkarni',
        institutionName:
          d.institutionName ||
          c.institutionName ||
          'StreamLine Tech Institute of Technology',
        description:
          d.description ||
          `In recognition of commendable academic performance and completion of ${sub ? `${sub.code} – ${sub.name}` : certCourse?.name || ''}.`
      };
    });

  const activeViewCert = viewCertId
    ? issuedCertificates.find((c) => c.id === viewCertId)
    : null;

  const handleStartExam = (ex) => {
    const phaseInfo = getExamPhase(ex, student.id);
    if (!phaseInfo.canAttempt) {
      showToast('error', 'This examination is not currently open for attempts.');
      return;
    }
    const existing = state.examAttendance?.[ex.id]?.[student.id];
    if (!existing || existing.status === 'Not Started' || existing.status === 'Absent') {
      mutateState((draft) => {
        draft.examAttendance = draft.examAttendance || {};
        draft.examAttendance[ex.id] = draft.examAttendance[ex.id] || {};
        draft.examAttendance[ex.id][student.id] = {
          status: 'In Progress',
          startTime: formatCurrentTime12h(),
          submissionTime: '',
          answerNotes: existing?.answerNotes || ''
        };
      });
    }
    setAttemptExamId(ex.id);
  };

  const activeAttemptExam = attemptExamId
    ? approvedExams.find((ex) => ex.id === attemptExamId)
    : null;
  const crs = findCourse(student.courseId);

  const handleLogout = () => {
    setConfirmState({
      title: 'Logout from Student Portal',
      message: 'End your current StreamLine Tech Student session?',
      confirmLabel: 'Logout',
      confirmVariant: 'btn-danger',
      onConfirm: () => {
        clearAuthSession();
        if (onNavigatePath) onNavigatePath('/');
        else window.location.assign('/');
      }
    });
  };

  const overlays = (
    <>
      <ToastContainer toasts={toasts} />
      <Modal
        isOpen={Boolean(activeAttemptExam)}
        title={
          activeAttemptExam
            ? `${activeAttemptExam.name} (${activeAttemptExam.subjectCode || ''})`
            : ''
        }
        wide
        onClose={() => setAttemptExamId(null)}
      >
        {activeAttemptExam && (
          <ExamAttemptModal
            exam={activeAttemptExam}
            courseName={findCourse(activeAttemptExam.courseId)?.name || ''}
            initialNotes={
              state.examAttendance?.[activeAttemptExam.id]?.[student.id]
                ?.answerNotes || ''
            }
            showToast={showToast}
            onClose={() => setAttemptExamId(null)}
            onSaveProgress={(notes) => {
              mutateState((draft) => {
                draft.examAttendance = draft.examAttendance || {};
                draft.examAttendance[activeAttemptExam.id] =
                  draft.examAttendance[activeAttemptExam.id] || {};
                const rec =
                  draft.examAttendance[activeAttemptExam.id][student.id] || {
                    status: 'In Progress',
                    startTime: formatCurrentTime12h(),
                    submissionTime: ''
                  };
                rec.answerNotes = notes;
                draft.examAttendance[activeAttemptExam.id][student.id] = rec;
              });
              showToast('info', 'Attempt saved as In Progress.');
            }}
            onSubmitExam={(answerText) => {
              setConfirmState({
                title: 'Submit Examination',
                message: `Submit "${activeAttemptExam.name}" now? You will not be able to modify your submission afterward.`,
                confirmLabel: 'Submit Examination',
                confirmVariant: 'btn-primary',
                onConfirm: () => {
                  mutateState((draft) => {
                    draft.examAttendance = draft.examAttendance || {};
                    draft.examAttendance[activeAttemptExam.id] =
                      draft.examAttendance[activeAttemptExam.id] || {};
                    const existing =
                      draft.examAttendance[activeAttemptExam.id][student.id] ||
                      {};
                    draft.examAttendance[activeAttemptExam.id][student.id] = {
                      status: 'Submitted',
                      startTime: existing.startTime || formatCurrentTime12h(),
                      submissionTime: formatCurrentTime12h(),
                      answerNotes: answerText
                    };
                    const targetEx = draft.erpExaminations.find(
                      (e) => e.id === activeAttemptExam.id
                    );
                    if (targetEx && Array.isArray(targetEx.retestStudents)) {
                      targetEx.retestStudents = targetEx.retestStudents.filter(
                        (id) => id !== student.id
                      );
                    }
                  });
                  setAttemptExamId(null);
                  showToast('success', 'Examination submitted successfully.');
                }
              });
            }}
          />
        )}
      </Modal>
      <Modal
        isOpen={Boolean(activeViewCert)}
        title={
          activeViewCert
            ? `Official Certificate — ${activeViewCert.certificateId}`
            : ''
        }
        wide
        onClose={() => setViewCertId(null)}
      >
        {activeViewCert && (
          <>
            <CertificatePreviewCard certificate={activeViewCert} />
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setViewCertId(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const ok = openCertificatePdf(activeViewCert);
                  if (!ok) {
                    showToast(
                      'error',
                      'Allow pop-ups to download your certificate PDF.'
                    );
                  }
                }}
              >
                Download PDF
              </button>
            </div>
          </>
        )}
      </Modal>
      <ConfirmDialog
        confirmState={confirmState}
        onClose={() => setConfirmState(null)}
      />
    </>
  );

  return (
    <PortalShell
      portalLabel="Student Portal"
      menuItems={MENU_ITEMS}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onLogout={handleLogout}
      pageTitle={
        activeSection === 'results'
          ? 'Published Results'
          : activeSection === 'certificates'
            ? 'My Certificates'
            : 'My Examinations'
      }
      profile={{
        name: student.name,
        subtitle: `${student.id} • ${student.batch}`,
        initials: getInitials(student.name)
      }}
      showNotifications={false}
      overlays={overlays}
    >
      {activeSection === 'exams' ? (
        <>
          <div className="role-banner">
            Showing Admin-approved examinations for{' '}
            <strong>{crs?.name || ''}</strong> (Batch{' '}
            <strong>{student.batch}</strong>). Pending or rejected examinations
            are not visible.
          </div>

          <div className="dash-stats-grid" style={{ marginBottom: '20px' }}>
            <article className="dash-stat-card">
              <div>
                <p className="dash-stat-heading">Approved Examinations</p>
                <p className="dash-stat-value">{enrichedExams.length}</p>
              </div>
            </article>
            <article className="dash-stat-card">
              <div>
                <p className="dash-stat-heading">Upcoming</p>
                <p className="dash-stat-value">{upcomingCount}</p>
              </div>
            </article>
            <article className="dash-stat-card">
              <div>
                <p className="dash-stat-heading">Available Now</p>
                <p className="dash-stat-value">{liveCount}</p>
              </div>
            </article>
            <article className="dash-stat-card">
              <div>
                <p className="dash-stat-heading">Submitted</p>
                <p className="dash-stat-value">{submittedCount}</p>
              </div>
            </article>
          </div>

          <article className="panel-card">
            <div className="panel-header">
              <h2 className="panel-title">Scheduled &amp; Active Examinations</h2>
            </div>
            {enrichedExams.length ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Examination &amp; Subject</th>
                      <th>Date &amp; Time</th>
                      <th>Marks (Pass / Total)</th>
                      <th>Schedule Window</th>
                      <th>Your Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrichedExams.map(({ ex, att, phaseInfo }) => (
                      <tr key={ex.id}>
                        <td>
                          <strong>{ex.name}</strong>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            {ex.subjectCode || ''} &bull;{' '}
                            {ex.instructions.slice(0, 64)}
                            {ex.instructions.length > 64 ? '...' : ''}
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
                          <StatusBadge status={phaseInfo.phase} />
                        </td>
                        <td>
                          <StatusBadge status={att.status} />
                        </td>
                        <td>
                          {att.status === 'Submitted' ? (
                            <span
                              style={{
                                fontSize: '0.82rem',
                                color: 'var(--success-text)',
                                fontWeight: 600
                              }}
                            >
                              Submitted at {att.submissionTime || '—'}
                            </span>
                          ) : phaseInfo.phase === 'Upcoming' ? (
                            <span className="badge badge-blue">
                              Starts in {phaseInfo.countdown}
                            </span>
                          ) : phaseInfo.canAttempt ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleStartExam(ex)}
                            >
                              {att.status === 'In Progress'
                                ? 'Resume Examination'
                                : 'Start Examination'}
                            </button>
                          ) : (
                            <span
                              style={{
                                fontSize: '0.8rem',
                                color: 'var(--text-muted)'
                              }}
                            >
                              Attempt Closed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty-state">
                No approved examinations scheduled for your batch yet.
              </p>
            )}
          </article>
        </>
      ) : activeSection === 'results' ? (
        <article className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Published Examination Results</h2>
              <p className="section-subtitle">
                Only results verified and published by Admin are shown here.
              </p>
            </div>
            <span className="badge badge-blue">Batch {student.batch}</span>
          </div>

          {publishedExams.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Subject</th>
                    <th>Date</th>
                    <th>Marks Obtained</th>
                    <th>Percentage</th>
                    <th>Grade</th>
                    <th>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {publishedExams.map((ex) => {
                    const attStatus =
                      state.examAttendance?.[ex.id]?.[student.id]?.status ||
                      'Not Started';
                    const entry = (state.examResults?.[ex.id] || []).find(
                      (r) => r.studentId === student.id
                    );

                    if (attStatus === 'Absent') {
                      return (
                        <tr key={ex.id}>
                          <td>
                            <strong>{ex.name}</strong>
                          </td>
                          <td>{ex.subjectCode || ''}</td>
                          <td>{formatDate(ex.date)}</td>
                          <td>— / {ex.totalMarks}</td>
                          <td>—</td>
                          <td>—</td>
                          <td>
                            <StatusBadge status="Absent" />
                          </td>
                          <td>Absent – did not attempt examination</td>
                        </tr>
                      );
                    }

                    const calc = entry
                      ? calculateGrade(
                          entry.marks,
                          ex.totalMarks,
                          ex.passingMarks
                        )
                      : { percent: '—', grade: '—', result: 'Pending' };

                    return (
                      <tr key={ex.id}>
                        <td>
                          <strong>{ex.name}</strong>
                        </td>
                        <td>{ex.subjectCode || ''}</td>
                        <td>{formatDate(ex.date)}</td>
                        <td>
                          <strong>{entry ? entry.marks : '—'}</strong> /{' '}
                          {ex.totalMarks}
                        </td>
                        <td>{entry ? `${calc.percent}%` : '—'}</td>
                        <td>
                          <strong>{calc.grade}</strong>
                        </td>
                        <td>
                          <StatusBadge status={calc.result} />
                        </td>
                        <td>{entry?.remarks || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">
              No published examination results available yet. Once your teacher
              submits marks and Admin publishes the results, they will appear
              here.
            </p>
          )}
        </article>
      ) : (
        <article className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">My Issued Certificates</h2>
              <p className="section-subtitle">
                Official certificates approved and issued by StreamLine Tech
                Examination Cell.
              </p>
            </div>
            <span className="badge badge-green">
              {issuedCertificates.length} Issued
            </span>
          </div>

          {issuedCertificates.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Certificate ID</th>
                    <th>Certificate Type</th>
                    <th>Course / Subject</th>
                    <th>Issue Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {issuedCertificates.map((cert) => (
                    <tr key={cert.id}>
                      <td>
                        <span className="badge badge-blue">
                          {cert.certificateId}
                        </span>
                      </td>
                      <td className="cell-strong">{cert.certificateType}</td>
                      <td>
                        <div>{cert.courseName}</div>
                        <div className="cell-sub">{cert.subjectName}</div>
                      </td>
                      <td>{formatDate(cert.issueDate)}</td>
                      <td>
                        <StatusBadge status="Issued" />
                      </td>
                      <td>
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setViewCertId(cert.id)}
                          >
                            View Certificate
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              const ok = openCertificatePdf(cert);
                              if (!ok) {
                                showToast(
                                  'error',
                                  'Allow pop-ups to download your certificate PDF.'
                                );
                              }
                            }}
                          >
                            Download PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">
              No certificates have been issued yet. Certificates approved and
              issued by Admin will appear here for download.
            </p>
          )}
        </article>
      )}
    </PortalShell>
  );
}
