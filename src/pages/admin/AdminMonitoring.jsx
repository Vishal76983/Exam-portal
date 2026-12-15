import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import { getExamPhase } from '../../services/erpPortalService.js';
import {
  findCourse,
  getExamEffectiveStatus
} from '../../utils/adminHelpers.js';
import {
  downloadCsvFile,
  formatDate,
  formatTimeRange
} from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export default function AdminMonitoring({
  state,
  initialExamId = 'all',
  mutateBoth,
  showToast
}) {
  const approvedExams = (state.erpExaminations || []).filter(
    (e) => e.approvalStatus === 'Approved' && e.status !== 'Cancelled'
  );

  const [examFilter, setExamFilter] = useState(() =>
    initialExamId !== 'all' && approvedExams.some((e) => e.id === initialExamId)
      ? initialExamId
      : 'all'
  );
  const [courseFilter, setCourseFilter] = useState('all');
  const [batchFilter, setBatchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const allStudents = AdminERPService.getAllStudents(state);
  const allBatches = [...new Set(approvedExams.map((e) => e.batch))].sort();

  const rawRows = [];
  approvedExams.forEach((exam) => {
    if (examFilter !== 'all' && exam.id !== examFilter) return;
    if (courseFilter !== 'all' && exam.courseId !== courseFilter) return;
    if (batchFilter !== 'all' && exam.batch !== batchFilter) return;

    const course = findCourse(state, exam.courseId);
    allStudents
      .filter((s) => s.courseId === exam.courseId && s.batch === exam.batch)
      .forEach((stu) => {
        const att = state.examAttendance?.[exam.id]?.[stu.id] || {};
        rawRows.push({
          exam,
          courseName: course?.name || exam.courseId,
          student: stu,
          startTime: att.startTime || '—',
          submissionTime: att.submissionTime || '—',
          status: getExamEffectiveStatus(state, exam, stu.id)
        });
      });
  });

  const summary = {
    total: rawRows.length,
    notStarted: rawRows.filter((r) => r.status === 'Not Started').length,
    inProgress: rawRows.filter((r) => r.status === 'In Progress').length,
    submitted: rawRows.filter(
      (r) => r.status === 'Submitted' || r.status === 'Evaluated'
    ).length,
    absent: rawRows.filter((r) => r.status === 'Absent').length,
    evaluated: rawRows.filter((r) => r.status === 'Evaluated').length
  };

  const q = search.trim().toLowerCase();
  const visibleRows = rawRows.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (!q) return true;
    return `${r.student.id} ${r.student.name} ${r.exam.name} ${r.exam.batch}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">
            Live &amp; Batch-Wise Examination Attendance
          </h2>
          <p className="section-subtitle">
            Not-attempted students are marked Absent automatically only after
            the examination window closes.
          </p>
        </div>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-edit btn-sm"
            onClick={() => {
              mutateBoth((erpDraft) => {
                AdminERPService.syncAllAttendance(erpDraft);
              });
              showToast(
                'success',
                'Examination windows and absent statuses synchronized.'
              );
            }}
          >
            Refresh Attendance Sync
          </button>
          <button
            type="button"
            className="btn btn-view btn-sm"
            onClick={() => {
              downloadCsvFile(
                'examination-monitoring-report.csv',
                [
                  'Examination',
                  'Course',
                  'Batch',
                  'Student Name',
                  'Student ID',
                  'Start Time',
                  'Submission Time',
                  'Status'
                ],
                visibleRows.map((r) => [
                  r.exam.name,
                  r.courseName,
                  r.exam.batch,
                  r.student.name,
                  r.student.id,
                  r.startTime,
                  r.submissionTime,
                  r.status
                ])
              );
              showToast('success', 'Monitoring attendance CSV downloaded.');
            }}
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="results-summary-grid" style={{ marginBottom: '16px' }}>
        <div className="result-summary-card">
          <span>Total Enrolled</span>
          <strong>{summary.total}</strong>
        </div>
        <div className="result-summary-card">
          <span>Not Started</span>
          <strong>{summary.notStarted}</strong>
        </div>
        <div className="result-summary-card">
          <span>In Progress</span>
          <strong>{summary.inProgress}</strong>
        </div>
        <div className="result-summary-card">
          <span>Submitted (Incl. Eval)</span>
          <strong>{summary.submitted}</strong>
        </div>
        <div className="result-summary-card">
          <span>Absent</span>
          <strong>{summary.absent}</strong>
        </div>
        <div className="result-summary-card">
          <span>Evaluated</span>
          <strong>{summary.evaluated}</strong>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="search"
          className="form-input"
          placeholder="Search Student ID, Name, or Examination..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          value={examFilter}
          onChange={(e) => setExamFilter(e.target.value)}
        >
          <option value="all">All Approved Examinations</option>
          {approvedExams.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({e.batch})
            </option>
          ))}
        </select>
        <select
          className="form-select"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="all">All Courses</option>
          {(state.erpCourses || []).map((c) => (
            <option key={c.courseId} value={c.courseId}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="form-select"
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
        >
          <option value="all">All Batches</option>
          {allBatches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {[
            'Not Started',
            'In Progress',
            'Submitted',
            'Absent',
            'Evaluated'
          ].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Examination Name</th>
              <th>Course</th>
              <th>Batch</th>
              <th>Student Name</th>
              <th>Student ID</th>
              <th>Exam Start Time</th>
              <th>Submission Time</th>
              <th>Examination Status</th>
              <th className="table-actions-col">Window Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((r) => {
                const phaseInfo = getExamPhase(r.exam, r.student.id);
                const isClosed =
                  phaseInfo.phase === 'Ended' ||
                  r.exam.status === 'Completed';
                const canMarkAbsent = isClosed && r.status === 'Not Started';

                return (
                  <tr key={`${r.exam.id}-${r.student.id}`}>
                    <td>
                      <div className="cell-strong">{r.exam.name}</div>
                      <div className="cell-sub">
                        {formatDate(r.exam.date)} &bull;{' '}
                        {formatTimeRange(
                          r.exam.startTime,
                          r.exam.endTime,
                          r.exam.time
                        )}
                      </div>
                    </td>
                    <td>{r.courseName}</td>
                    <td>{r.exam.batch}</td>
                    <td>{r.student.name}</td>
                    <td>{r.student.id}</td>
                    <td>{r.startTime}</td>
                    <td>{r.submissionTime}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="table-actions-col">
                      {canMarkAbsent ? (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            mutateBoth((erpDraft, admDraft) => {
                              erpDraft.examAttendance =
                                erpDraft.examAttendance || {};
                              erpDraft.examAttendance[r.exam.id] =
                                erpDraft.examAttendance[r.exam.id] || {};
                              erpDraft.examAttendance[r.exam.id][r.student.id] = {
                                status: 'Absent',
                                startTime: '',
                                submissionTime: '',
                                answerNotes:
                                  'Marked absent after examination window close'
                              };
                              AdminERPService.logActivity(
                                admDraft,
                                admDraft.adminProfile.name,
                                `Marked student ${r.student.id} Absent for exam ${r.exam.id} after window closure.`
                              );
                            });
                            showToast(
                              'success',
                              `Marked ${r.student.id} as Absent.`
                            );
                          }}
                        >
                          Mark Absent
                        </button>
                      ) : (
                        <span className="cell-sub">
                          {phaseInfo.phase === 'Live'
                            ? 'Window Open'
                            : phaseInfo.phase === 'Upcoming'
                              ? 'Upcoming'
                              : 'Synced'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={9} className="empty-note">
                  No student attendance records match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
