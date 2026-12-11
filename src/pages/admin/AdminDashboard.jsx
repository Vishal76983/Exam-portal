import { AdminERPService } from '../../services/adminErpService.js';
import { findCourse, getExamAttendanceStats } from '../../utils/adminHelpers.js';
import { formatDate, formatTimeRange } from '../../utils/formatters.js';
import {
  ClockIcon,
  FileTextIcon,
  PresentationIcon,
  SquareCheckIcon,
  UserRoundIcon,
  UsersIcon
} from '../../components/common/Icons.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export default function AdminDashboard({
  state,
  adminState,
  navigateTo
}) {
  const allStudents = AdminERPService.getAllStudents(state);
  const allTeachers = AdminERPService.getAllTeachers(state);
  const allExams = state.erpExaminations || [];

  const totalStudentsCount = (state.erpCourses || []).reduce(
    (sum, c) => sum + (c.enrolledStudentsCount || 0),
    0
  );
  const upcomingExams = allExams.filter(
    (e) => e.approvalStatus === 'Approved' && e.status === 'Scheduled'
  );
  const pendingExamApprovals = allExams.filter(
    (e) => e.approvalStatus === 'Pending Admin Approval'
  );
  const resultsPendingApproval = allExams.filter(
    (e) =>
      e.approvalStatus === 'Approved' &&
      e.resultStatus === 'Submitted for Approval'
  );
  const completedExams = allExams
    .filter((e) => e.approvalStatus === 'Approved' && e.status === 'Completed')
    .slice(0, 5);

  const formattedToday = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const summaryCards = [
    {
      label: 'Total Students',
      value: Math.max(totalStudentsCount, allStudents.length),
      Icon: UsersIcon
    },
    {
      label: 'Total Teachers',
      value: allTeachers.length,
      Icon: UserRoundIcon
    },
    {
      label: 'Total Examinations',
      value: allExams.length,
      Icon: FileTextIcon
    },
    {
      label: 'Upcoming Examinations',
      value: upcomingExams.length,
      Icon: PresentationIcon
    },
    {
      label: 'Pending Exam Approvals',
      value: pendingExamApprovals.length,
      Icon: ClockIcon
    },
    {
      label: 'Results Pending Approval',
      value: resultsPendingApproval.length,
      Icon: SquareCheckIcon
    }
  ];

  const recentActivities = (adminState.activityLogs || []).slice(0, 4);

  return (
    <>
      <section className="dash-welcome-card" aria-label="Admin Welcome Overview">
        <div>
          <h2 className="dash-welcome-title">
            Welcome back, {adminState.adminProfile.name}
          </h2>
          <p className="dash-welcome-subtitle">
            Institutional examination governance, approvals, and result publishing
            overview.
          </p>
        </div>
        <div className="dash-date-badge">{formattedToday}</div>
      </section>

      <section className="admin-stats-grid" aria-label="Portal Summary Cards">
        {summaryCards.map((card) => {
          const Icon = card.Icon;
          return (
            <article key={card.label} className="dash-stat-card">
              <div>
                <p className="dash-stat-heading">{card.label}</p>
                <p className="dash-stat-value">{card.value}</p>
              </div>
              <span className="dash-stat-icon">
                <Icon size={18} />
              </span>
            </article>
          );
        })}
      </section>

      <section className="dash-row-grid">
        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Upcoming Examination Schedule</h2>
            <button
              type="button"
              className="dash-link"
              onClick={() => navigateTo('examinations', { examTab: 'approved' })}
            >
              View All
            </button>
          </div>
          {upcomingExams.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Course &amp; Batch</th>
                    <th>Teacher</th>
                    <th>Date &amp; Time</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingExams.slice(0, 5).map((ex) => {
                    const crs = findCourse(state, ex.courseId);
                    return (
                      <tr key={ex.id}>
                        <td>
                          <strong>{ex.name}</strong>
                        </td>
                        <td>
                          {crs?.name || ''} ({ex.batch})
                        </td>
                        <td>{ex.assignedTeacherName || ex.assignedTeacherId}</td>
                        <td>
                          {formatDate(ex.date)}
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            {formatTimeRange(ex.startTime, ex.endTime, ex.time)}
                          </small>
                        </td>
                        <td>
                          <StatusBadge status={ex.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">
              No upcoming approved examinations scheduled.
            </p>
          )}
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Pending Examination Approval List</h2>
            <button
              type="button"
              className="dash-link"
              onClick={() => navigateTo('examinations', { examTab: 'pending' })}
            >
              Review All
            </button>
          </div>
          {pendingExamApprovals.length ? (
            <div className="dash-list">
              {pendingExamApprovals.slice(0, 4).map((ex) => {
                const crs = findCourse(state, ex.courseId);
                return (
                  <div key={ex.id} className="dash-list-item">
                    <div>
                      <p className="dash-list-title">{ex.name}</p>
                      <p className="dash-list-meta">
                        {crs?.name || ''} ({ex.batch}) &bull;{' '}
                        {ex.assignedTeacherName || ''} &bull;{' '}
                        {formatDate(ex.date)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        navigateTo('examinations', { examTab: 'pending' })
                      }
                    >
                      Review
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="empty-state">
              All teacher examination requests have been reviewed.
            </p>
          )}
        </article>
      </section>

      <section className="dash-row-grid">
        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Recently Completed Examinations</h2>
            <button
              type="button"
              className="dash-link"
              onClick={() => navigateTo('monitoring')}
            >
              Monitor Attendance
            </button>
          </div>
          {completedExams.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Batch</th>
                    <th>Submitted</th>
                    <th>Absent</th>
                    <th>Result Status</th>
                  </tr>
                </thead>
                <tbody>
                  {completedExams.map((ex) => {
                    const stats = getExamAttendanceStats(state, ex);
                    return (
                      <tr key={ex.id}>
                        <td>
                          <strong>{ex.name}</strong>
                          <br />
                          <small style={{ color: 'var(--text-muted)' }}>
                            {formatDate(ex.date)}
                          </small>
                        </td>
                        <td>{ex.batch}</td>
                        <td>
                          {stats.submitted} / {stats.total}
                        </td>
                        <td>{stats.absent}</td>
                        <td>
                          <StatusBadge status={ex.resultStatus || 'Draft'} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">
              No completed examinations recorded yet.
            </p>
          )}
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Recent Activities</h2>
          </div>
          <div className="dash-list">
            {recentActivities.map((act) => (
              <div key={act.id} className="dash-list-item">
                <div>
                  <p className="dash-list-title">{act.action}</p>
                  <p className="dash-list-meta">
                    {act.actor} &bull; {act.timestamp}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  );
}
