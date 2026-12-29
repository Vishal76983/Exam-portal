/**
 * Admin Examination Approval & Scheduling Workflow
 * Enforces: Teacher Creates -> Pending Admin Approval -> Approved / Rejected / Returned -> Completed & Retest.
 */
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
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  ExamDetailsModal,
  QuestionPaperPreviewModal,
  RemarksModal,
  RescheduleModal,
  RetestModal
} from './AdminExamModals.jsx';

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
    const qCount = Array.isArray(exam.questions) ? exam.questions.length : 0;
    openModal({
      title: `Online Questions Preview — ${exam.name} (${qCount} Questions)`,
      wide: true,
      render: (close) => (
        <QuestionPaperPreviewModal state={state} exam={exam} onClose={close} />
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
                <th>Online Questions</th>
                <th className="table-actions-col">Admin Actions</th>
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
                          {exam.id} &bull; {exam.subjectCode || subject?.code || ''} &bull;{' '}
                          {exam.testFormat || 'Descriptive & Objective'}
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
                          className="btn btn-view btn-sm"
                          onClick={() => openPreview(exam)}
                        >
                          {Array.isArray(exam.questions) && exam.questions.length > 0
                            ? `${exam.questions.length} Questions`
                            : 'Preview'}
                        </button>
                      </td>
                      <td className="table-actions-col">
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() => openDetails(exam)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              confirmAction({
                                title: 'Approve Examination',
                                message: `Approve "${exam.name}" for Batch ${exam.batch} (${formatDate(exam.date)})? Once approved, students in ${exam.batch} will see the schedule and gain access during the scheduled window.`,
                                confirmLabel: 'Approve & Schedule',
                                confirmVariant: 'btn-primary',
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
                            className="btn btn-edit btn-sm"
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
                <th className="table-actions-col">Actions</th>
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
                      <td className="table-actions-col">
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() => openDetails(exam)}
                          >
                            Details
                          </button>
                          {exam.status !== 'Cancelled' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-edit btn-sm"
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
                                className="btn btn-cancel btn-sm"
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
                <th className="table-actions-col">Actions</th>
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
                      <td className="table-actions-col">
                        <button
                          type="button"
                          className="btn btn-view btn-sm"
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
                <th className="table-actions-col">Actions</th>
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
                      <td className="table-actions-col">
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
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
