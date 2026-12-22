import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  MessageCircleQuestion,
  MonitorCheck,
  PlayCircle,
  Sparkles,
  TrendingUp,
  Video,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { courseService } from '../../services/courseService';
import { lectureService } from '../../services/lectureService';
import { assignmentService } from '../../services/assignmentService';
import { examService } from '../../services/examService';
import { resultService } from '../../services/resultService';
import { vivaService } from '../../services/vivaService';
import { certificateService } from '../../services/certificateService';
import { materialService } from '../../services/materialService';
import { useNotifications } from '../../context/NotificationContext';
import StatCard from '../../components/dashboard/StatCard';
import Badge from '../../components/common/Badge';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import ErrorState from '../../components/common/ErrorState';
import { formatDate, formatDateTime } from '../../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const { notifications } = useNotifications();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [courses, lectures, assignments, exams, results, vivas, certificates, materials] =
        await Promise.all([
          courseService.getEnrolledCourses(user),
          lectureService.getLectures(),
          assignmentService.getAssignments(),
          examService.getExams(),
          resultService.getPublishedResults(),
          vivaService.getVivas(),
          certificateService.getCertificates(),
          materialService.getMaterials(),
        ]);

      setData({
        courses,
        lectures,
        assignments,
        exams,
        results,
        vivas,
        certificates,
        materials,
      });
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.id]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const {
    courses,
    lectures,
    assignments,
    exams,
    results,
    vivas,
    certificates,
    materials,
  } = data;

  const completedLecturesCount = lectures.filter((l) => l.completed).length;
  const pendingAssignmentsCount = assignments.filter(
    (a) => a.status === 'Pending' || a.status === 'Overdue'
  ).length;
  const upcomingExamsCount = exams.filter(
    (e) => e.status === 'Available' || e.status === 'Upcoming'
  ).length;
  const overallCompletion =
    courses.length > 0
      ? Math.round(
          courses.reduce((acc, c) => acc + c.percentage, 0) / courses.length
        )
      : 0;

  const upcomingExamsList = exams.filter(
    (e) => e.status === 'Available' || e.status === 'Upcoming'
  );
  const upcomingAssignmentsList = assignments
    .filter((a) => a.status === 'Pending' || a.status === 'Overdue')
    .slice(0, 3);
  const upcomingVivasList = vivas.filter((v) => v.status === 'Upcoming');

  const courseChartData = courses.map((c) => ({
    name: c.code,
    completion: c.percentage,
  }));

  const examChartData = [...results]
    .sort((a, b) => new Date(a.examDate) - new Date(b.examDate))
    .map((r) => ({
      name: r.examName.split(' ').slice(0, 2).join(' '),
      score: r.percentage,
    }));

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-navy via-navy-700 to-brand p-6 sm:p-8 text-white shadow-card relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-ice/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <img
              src={user?.avatar}
              alt={user?.name}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-ice shadow-md shrink-0"
            />
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-ice text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Student Learning Portal
              </span>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight">
                Welcome back, {user?.name?.split(' ')[0]}!
              </h1>
              <p className="text-sm text-slate-200 mt-1">
                ID: <span className="font-semibold text-white">{user?.studentId}</span> •{' '}
                {user?.branch} • <span className="text-ice font-medium">{user?.batch}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/lectures"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-navy font-semibold text-sm hover:bg-ice-soft transition-colors"
            >
              <PlayCircle className="w-4 h-4 text-brand" />
              Resume Learning
            </Link>
            <Link
              to="/exams"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 text-white border border-white/25 font-semibold text-sm hover:bg-white/25 transition-colors"
            >
              <MonitorCheck className="w-4 h-4 text-ice" />
              Take Exam
            </Link>
          </div>
        </div>
      </section>

      {/* Statistics Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          icon={BookOpen}
          label="Enrolled Courses"
          value={courses.length}
          subtext="Active semester"
          accent="blue"
          onClick={() => navigate('/courses')}
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed Lectures"
          value={`${completedLecturesCount}/${lectures.length}`}
          subtext="Watch threshold 85%"
          accent="green"
          onClick={() => navigate('/lectures')}
        />
        <StatCard
          icon={ClipboardList}
          label="Pending Assignments"
          value={pendingAssignmentsCount}
          subtext="Action needed"
          accent="amber"
          onClick={() => navigate('/assignments')}
        />
        <StatCard
          icon={MonitorCheck}
          label="Upcoming Exams"
          value={upcomingExamsCount}
          subtext="Available & scheduled"
          accent="purple"
          onClick={() => navigate('/exams')}
        />
        <StatCard
          icon={TrendingUp}
          label="Course Completion"
          value={`${overallCompletion}%`}
          subtext="Across all courses"
          accent="blue"
          onClick={() => navigate('/courses')}
        />
        <StatCard
          icon={Award}
          label="Earned Certificates"
          value={certificates.length}
          subtext="Verified credentials"
          accent="navy"
          onClick={() => navigate('/certificates')}
        />
      </section>

      {/* Quick Actions */}
      <section className="lms-card p-5">
        <h2 className="text-sm font-bold text-navy mb-3.5">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Continue Learning', to: '/lectures', icon: PlayCircle, color: 'text-brand bg-ice-soft' },
            { label: 'View Assignments', to: '/assignments', icon: ClipboardList, color: 'text-amber-600 bg-amber-50' },
            { label: 'Take Examination', to: '/exams', icon: MonitorCheck, color: 'text-accent-purple bg-accent-purpleSoft' },
            { label: 'View Results', to: '/results', icon: BarChart3, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Download Certificates', to: '/certificates', icon: Award, color: 'text-navy bg-navy-50' },
            { label: 'Ask a Doubt', to: '/doubts', icon: MessageCircleQuestion, color: 'text-brand bg-ice-soft' },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                to={action.to}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 hover:border-ice hover:bg-ice-soft/30 transition-all group"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${action.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-navy group-hover:text-brand leading-tight">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Continue Learning + Upcoming Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Continue Learning */}
        <section className="xl:col-span-2 lms-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-navy">Continue Learning</h2>
              <p className="text-xs text-slate-500">Pick up right where you left off</p>
            </div>
            <Link
              to="/courses"
              className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
            >
              All Courses <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.slice(0, 4).map((course) => (
              <div
                key={course.id}
                className="rounded-2xl border border-slate-200/80 overflow-hidden bg-white hover:border-ice hover:shadow-card transition-all flex flex-col"
              >
                <div className="h-32 relative overflow-hidden bg-navy">
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-full object-cover opacity-90"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-navy/85 text-ice text-[11px] font-semibold">
                    {course.code}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <Link
                      to={`/courses/${course.id}`}
                      className="font-bold text-sm text-navy hover:text-brand line-clamp-1"
                    >
                      {course.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {course.instructor?.name}
                    </p>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500">
                        {course.completedLectures}/{course.totalLectures} lectures
                      </span>
                      <span className="font-bold text-brand">{course.percentage}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-300"
                        style={{ width: `${course.percentage}%` }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/lectures?course=${course.id}`)}
                      className="btn-primary w-full mt-3.5 py-2 text-xs"
                    >
                      <PlayCircle className="w-4 h-4" />
                      Continue Learning
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Upcoming Activities */}
        <section className="lms-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-navy">Upcoming Activities</h2>
              <p className="text-xs text-slate-500">Deadlines, exams & oral vivas</p>
            </div>
            <CalendarClock className="w-5 h-5 text-brand" />
          </div>

          <div className="space-y-3 flex-1">
            {upcomingExamsList.slice(0, 2).map((exam) => (
              <button
                key={exam.id}
                type="button"
                onClick={() => navigate('/exams')}
                className="w-full text-left p-3.5 rounded-xl bg-accent-purpleSoft/60 border border-purple-200/70 hover:border-accent-purple transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="purple">Online Exam</Badge>
                  <span className="text-[11px] font-medium text-slate-500">
                    {formatDate(exam.date)}
                  </span>
                </div>
                <p className="text-xs font-bold text-navy mt-1.5 line-clamp-1">
                  {exam.title}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">{exam.timeWindow}</p>
              </button>
            ))}

            {upcomingAssignmentsList.map((asg) => (
              <button
                key={asg.id}
                type="button"
                onClick={() => navigate(`/assignments?id=${asg.id}`)}
                className="w-full text-left p-3.5 rounded-xl bg-surface-bg border border-slate-200/80 hover:border-ice transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={asg.status === 'Overdue' ? 'red' : 'amber'}>
                    {asg.status === 'Overdue' ? 'Overdue' : 'Assignment Due'}
                  </Badge>
                  <span className="text-[11px] text-slate-500">
                    {formatDate(asg.deadline)}
                  </span>
                </div>
                <p className="text-xs font-bold text-navy mt-1.5 line-clamp-1">
                  {asg.title}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Max Marks: {asg.maxMarks}
                </p>
              </button>
            ))}

            {upcomingVivasList.map((viva) => (
              <button
                key={viva.id}
                type="button"
                onClick={() => navigate('/viva')}
                className="w-full text-left p-3.5 rounded-xl bg-ice-soft/60 border border-ice hover:border-brand transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="blue">Scheduled Viva</Badge>
                  <span className="text-[11px] text-slate-500">
                    {formatDateTime(viva.scheduledAt)}
                  </span>
                </div>
                <p className="text-xs font-bold text-navy mt-1.5 line-clamp-1">
                  {viva.title}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Examiner: {viva.examinerName}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Performance Overview Charts + Recent Updates */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Performance Charts */}
        <section className="xl:col-span-2 lms-card p-5 sm:p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-navy">Performance Overview</h2>
              <p className="text-xs text-slate-500">
                Examination score progression & course-wise completion
              </p>
            </div>
            <Link
              to="/results"
              className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
            >
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-600 mb-3">
                Course Completion (%)
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={courseChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#142B4A' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="completion" fill="#3478C8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-600 mb-3">
                Published Exam Scores (%)
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={examChartData}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3478C8" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#8EC5F5" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#142B4A' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#3478C8"
                      strokeWidth={2.5}
                      fill="url(#scoreGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Exam Results Mini-Table */}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold text-slate-600 mb-3">
              Recent Published Examination Results
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {results.slice(0, 3).map((res) => (
                <Link
                  key={res.id}
                  to={`/results?id=${res.id}`}
                  className="p-3.5 rounded-xl bg-surface-bg hover:bg-ice-soft/50 border border-slate-200/70 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="green">Grade {res.grade}</Badge>
                    <span className="text-sm font-bold text-navy">{res.percentage}%</span>
                  </div>
                  <p className="text-xs font-semibold text-navy mt-2 line-clamp-1">
                    {res.examName}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {res.marksObtained}/{res.maximumMarks} Marks
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Updates */}
        <section className="lms-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-navy">Recent Updates</h2>
              <p className="text-xs text-slate-500">Lectures, notes & announcements</p>
            </div>
            <Link
              to="/notifications"
              className="text-xs font-semibold text-brand hover:underline"
            >
              See All
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {materials.slice(0, 2).map((mat) => (
              <Link
                key={mat.id}
                to="/materials"
                className="flex items-start gap-3 p-3 rounded-xl bg-surface-bg hover:bg-ice-soft/40 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-ice-soft text-brand flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-navy line-clamp-1">{mat.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    New {mat.fileType} Note • {formatDate(mat.uploadedAt)}
                  </p>
                </div>
              </Link>
            ))}

            {notifications.slice(0, 3).map((noti) => (
              <Link
                key={noti.id}
                to={noti.link || '/notifications'}
                className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:border-ice transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-navy-50 text-navy flex items-center justify-center shrink-0">
                  <Video className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-navy line-clamp-1">
                    {noti.title}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                    {noti.message}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
