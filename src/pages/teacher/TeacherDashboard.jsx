import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  BookOpenIcon,
  ClipboardListIcon,
  SquareCheckIcon,
  UsersIcon
} from '../../components/common/Icons.jsx';

export default function TeacherDashboard({ state, navigateTo, onSelectCourse }) {
  const dash = state.dashboard || {};
  const summary = {
    assignedCourses: dash.summary?.assignedCourses ?? state.courses.length,
    totalStudents:
      dash.summary?.totalStudents ??
      state.courses.reduce((sum, c) => sum + (c.enrolledStudentsCount || 0), 0),
    todaysLectures: dash.summary?.todaysLectures ?? 0,
    totalExaminations: (state.examinations || []).length,
    scheduledExams:
      dash.summary?.scheduledExams ??
      state.examinations.filter(
        (e) =>
          e.status === 'Scheduled' || e.approvalStatus === 'Pending Admin Approval'
      ).length
  };
  const todaysSchedule = dash.todaysSchedule || [];
  const pendingTasks = (dash.pendingTasks || []).filter(
    (task) => task.section !== 'assignments' && task.section !== 'certificates'
  );
  const latestNotifications = (state.notifications || [])
    .filter(
      (n) =>
        n.targetSection !== 'assignments' &&
        n.targetSection !== 'certificates' &&
        !/assignment|certificate/i.test(`${n.title || ''} ${n.message || ''}`)
    )
    .slice(0, 4);

  const formattedToday = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const summaryCards = [
    { label: 'Assigned Courses', value: summary.assignedCourses, Icon: BookOpenIcon },
    { label: 'Total Students', value: summary.totalStudents, Icon: UsersIcon },
    { label: "Today's Lectures", value: summary.todaysLectures, Icon: ClipboardListIcon },
    { label: 'Examinations', value: summary.totalExaminations, Icon: SquareCheckIcon }
  ];

  return (
    <>
      <section className="dash-welcome-card" aria-label="Welcome Overview">
        <div>
          <h2 className="dash-welcome-title">Welcome back, {state.teacher.name}</h2>
          <p className="dash-welcome-subtitle">Here is your teaching overview for today.</p>
        </div>
        <div className="dash-date-badge">{formattedToday}</div>
      </section>

      <section className="dash-stats-grid" aria-label="Key Metrics">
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
            <h2 className="panel-title">Today&apos;s Lecture Schedule</h2>
            <button
              type="button"
              className="dash-link"
              onClick={() => navigateTo('lectures')}
            >
              View All Lectures
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Course</th>
                  <th>Batch</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {todaysSchedule.map((lec, idx) => (
                  <tr key={`${lec.subject}-${idx}`}>
                    <td>
                      <strong>{lec.subject}</strong>
                    </td>
                    <td>{lec.course}</td>
                    <td>{lec.batch}</td>
                    <td>{lec.time}</td>
                    <td>
                      <StatusBadge status={lec.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Pending Tasks</h2>
          </div>
          <div className="dash-list">
            {pendingTasks.map((task, idx) => (
              <div key={`${task.section}-${idx}`} className="dash-list-item">
                <div className="dash-list-main">
                  <span
                    className={`status-dot is-${task.indicator}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="dash-list-title">{task.label}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="dash-link"
                  onClick={() => navigateTo(task.section)}
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="dash-row-grid">
        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">My Assigned Courses</h2>
            <button
              type="button"
              className="dash-link"
              onClick={() => navigateTo('courses')}
            >
              View All Courses
            </button>
          </div>
          <div className="dash-list">
            {state.courses.map((crs) => (
              <div key={crs.courseId} className="dash-list-item">
                <div>
                  <p className="dash-list-title">{crs.name}</p>
                  <p className="dash-list-meta">
                    Batch: {crs.batch} &bull; {crs.enrolledStudentsCount} Students
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-view btn-sm"
                  onClick={() => onSelectCourse(crs.courseId)}
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Recent Notifications</h2>
          </div>
          <div className="dash-list">
            {latestNotifications.map((notif) => (
              <div key={notif.id} className="dash-list-item">
                <div>
                  <p className="dash-list-title">{notif.title || notif.category}</p>
                  <p className="dash-list-meta">{notif.time}</p>
                </div>
                <span
                  className={`status-dot ${notif.read ? 'is-slate' : 'is-blue'}`}
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  );
}
