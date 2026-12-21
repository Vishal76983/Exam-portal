import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  Mail,
  MonitorCheck,
  PlayCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { courseService } from '../../services/courseService';
import { lectureService } from '../../services/lectureService';
import { materialService } from '../../services/materialService';
import { assignmentService } from '../../services/assignmentService';
import { examService } from '../../services/examService';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { formatDate } from '../../utils/formatters';

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [course, setCourse] = useState(null);
  const [lectures, setLectures] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [exams, setExams] = useState([]);
  const [expandedChapters, setExpandedChapters] = useState({});

  const loadCourseDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const [cData, lecData, matData, asgData, exmData] = await Promise.all([
        courseService.getCourseById(courseId, user),
        lectureService.getLectures(courseId),
        materialService.getMaterials({ courseId }),
        assignmentService.getAssignments(courseId),
        examService.getExams(),
      ]);
      setCourse(cData);
      setLectures(lecData);
      setMaterials(matData);
      setAssignments(asgData);
      setExams(exmData.filter((e) => e.courseId === courseId));

      // Expand first chapter by default
      const firstChapter = cData.subjects?.[0]?.chapters?.[0]?.id;
      if (firstChapter) {
        setExpandedChapters({ [firstChapter]: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourseDetails();
  }, [courseId, user?.id]);

  const toggleChapter = (chapterId) => {
    setExpandedChapters((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadCourseDetails} />;

  return (
    <div className="space-y-6">
      <Breadcrumbs customTitle={course.code} />

      {/* Course Hero */}
      <section className="lms-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-3">
          <div className="h-56 lg:h-auto relative bg-navy">
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-full h-full object-cover opacity-90"
            />
            <span className="absolute top-4 left-4 px-3 py-1 rounded-xl bg-navy/90 text-ice text-xs font-bold">
              {course.code} • {course.credits} Credits
            </span>
          </div>

          <div className="lg:col-span-2 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge variant={course.computedStatus === 'Completed' ? 'green' : 'blue'}>
                  {course.computedStatus}
                </Badge>
                <Badge variant="purple">{course.category}</Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-navy">{course.title}</h1>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {course.description}
              </p>

              <div className="flex flex-wrap gap-5 mt-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-brand" /> {course.duration}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-brand" /> {course.totalLectures} Video Lectures
                </span>
                <span>
                  Schedule: {formatDate(course.startDate)} – {formatDate(course.endDate)}
                </span>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1 max-w-md">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-navy">
                    Course Progress ({course.completedLectures}/{course.totalLectures} Lectures)
                  </span>
                  <span className="font-bold text-brand">{course.percentage}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${course.percentage}%` }}
                  />
                </div>
              </div>

              <Link to={`/lectures?course=${course.id}`} className="btn-primary">
                <PlayCircle className="w-4 h-4" />
                Open Video Player
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Curriculum Expandable Chapters & Topics */}
        <section className="xl:col-span-2 space-y-5">
          <h2 className="text-lg font-bold text-navy">
            Curriculum — Subjects, Chapters & Topics
          </h2>

          {course.subjects?.map((subject) => (
            <div key={subject.id} className="lms-card p-5 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                  Subject
                </span>
                <h3 className="text-base font-bold text-navy">{subject.name}</h3>
              </div>

              <div className="space-y-3">
                {subject.chapters.map((chapter) => {
                  const isOpen = Boolean(expandedChapters[chapter.id]);
                  const chapterLectures = lectures.filter(
                    (l) => l.chapterId === chapter.id
                  );

                  return (
                    <div
                      key={chapter.id}
                      className="rounded-xl border border-slate-200/80 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleChapter(chapter.id)}
                        className="w-full px-4 py-3.5 bg-surface-bg hover:bg-ice-soft/40 flex items-center justify-between gap-3 text-left transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4 text-brand shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="text-sm font-bold text-navy">
                            {chapter.title}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 shrink-0">
                          {chapterLectures.length} lectures
                        </span>
                      </button>

                      {isOpen && (
                        <div className="p-4 bg-white space-y-4 divide-y divide-slate-100">
                          {chapter.topics.map((topic) => {
                            const topicLectures = lectures.filter(
                              (l) => l.topicId === topic.id
                            );
                            const topicMaterials = materials.filter(
                              (m) => m.topicId === topic.id
                            );

                            return (
                              <div key={topic.id} className="pt-3 first:pt-0 space-y-2">
                                <p className="text-xs font-bold text-navy-600">
                                  Topic: {topic.title}
                                </p>

                                {topicLectures.map((lec) => (
                                  <Link
                                    key={lec.id}
                                    to={`/lectures?course=${course.id}&lecture=${lec.id}`}
                                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface-bg hover:bg-ice-soft/50 transition-colors"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      {lec.completed ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                      ) : (
                                        <PlayCircle className="w-4 h-4 text-brand shrink-0" />
                                      )}
                                      <span className="text-xs font-medium text-navy truncate">
                                        {lec.title}
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-mono text-slate-500 shrink-0">
                                      {lec.durationLabel}
                                    </span>
                                  </Link>
                                ))}

                                {topicMaterials.map((mat) => (
                                  <Link
                                    key={mat.id}
                                    to={`/materials?search=${encodeURIComponent(mat.title)}`}
                                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 hover:border-ice transition-colors"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <FileText className="w-4 h-4 text-accent-purple shrink-0" />
                                      <span className="text-xs text-slate-700 truncate">
                                        {mat.title}
                                      </span>
                                    </div>
                                    <Badge variant="purple">{mat.fileType}</Badge>
                                  </Link>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {/* Right Sidebar: Instructor + Linked Assignments & Exams */}
        <aside className="space-y-5">
          {/* Instructor Card */}
          {course.instructor && (
            <div className="lms-card p-5">
              <h3 className="text-sm font-bold text-navy mb-3">Course Instructor</h3>
              <div className="flex items-center gap-3.5">
                <img
                  src={course.instructor.avatar}
                  alt={course.instructor.name}
                  className="w-14 h-14 rounded-2xl object-cover border border-ice"
                />
                <div>
                  <p className="font-bold text-sm text-navy">{course.instructor.name}</p>
                  <p className="text-xs text-brand font-medium">
                    {course.instructor.designation}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {course.instructor.qualification}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                {course.instructor.bio}
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-brand" />
                  {course.instructor.email}
                </span>
                <span>{course.instructor.experience}</span>
              </div>
            </div>
          )}

          {/* Course Assignments */}
          <div className="lms-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-navy flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-brand" />
                Assignments ({assignments.length})
              </h3>
              <Link to="/assignments" className="text-xs font-semibold text-brand hover:underline">
                View All
              </Link>
            </div>
            {assignments.length === 0 ? (
              <p className="text-xs text-slate-500">No assignments yet.</p>
            ) : (
              <div className="space-y-2.5">
                {assignments.map((asg) => (
                  <Link
                    key={asg.id}
                    to={`/assignments?id=${asg.id}`}
                    className="block p-3 rounded-xl bg-surface-bg hover:bg-ice-soft/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-navy line-clamp-1">
                        {asg.title}
                      </span>
                      <Badge
                        variant={
                          asg.status === 'Evaluated'
                            ? 'green'
                            : asg.status === 'Overdue'
                            ? 'red'
                            : 'amber'
                        }
                      >
                        {asg.status}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Due: {formatDate(asg.deadline)} • {asg.maxMarks} Marks
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Course Examinations */}
          <div className="lms-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-navy flex items-center gap-2">
                <MonitorCheck className="w-4 h-4 text-accent-purple" />
                Examinations ({exams.length})
              </h3>
              <Link to="/exams" className="text-xs font-semibold text-brand hover:underline">
                Exam Portal
              </Link>
            </div>
            {exams.length === 0 ? (
              <p className="text-xs text-slate-500">No exams scheduled.</p>
            ) : (
              <div className="space-y-2.5">
                {exams.map((ex) => (
                  <Link
                    key={ex.id}
                    to="/exams"
                    className="block p-3 rounded-xl bg-surface-bg hover:bg-ice-soft/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-navy line-clamp-1">
                        {ex.title}
                      </span>
                      <Badge variant={ex.status === 'Completed' ? 'green' : 'purple'}>
                        {ex.status}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {ex.durationMinutes} mins • {ex.maximumMarks} Marks
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
