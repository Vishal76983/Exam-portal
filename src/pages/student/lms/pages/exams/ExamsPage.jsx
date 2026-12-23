import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  MonitorCheck,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { examService } from '../../services/examService';
import { COURSES } from '../../data/mockData';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { CardGridSkeleton } from '../../components/common/SkeletonLoader';
import { formatDate, formatDateTime } from '../../utils/formatters';

const EXAM_TABS = ['All', 'Available', 'Upcoming', 'Completed'];

export default function ExamsPage() {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('All');
  const [instructionExam, setInstructionExam] = useState(null);

  const loadExams = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await examService.getExams();
      setExams(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
    const handleStorage = () => loadExams();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const filtered = useMemo(() => {
    return tab === 'All' ? exams : exams.filter((e) => e.status === tab);
  }, [exams, tab]);

  const statusVariant = (status) => {
    if (status === 'Available') return 'purple';
    if (status === 'Completed') return 'green';
    if (status === 'Terminated') return 'red';
    return 'amber';
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Online Examinations</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Available assessments, upcoming exam schedules, and attempt history
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {EXAM_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${tab === t
                  ? 'bg-brand text-white border-brand shadow-sm'
                  : 'bg-white text-navy border-slate-200 hover:bg-ice-soft/60'
                }`}
            >
              {t} ({t === 'All' ? exams.length : exams.filter((e) => e.status === t).length})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadExams} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MonitorCheck}
          title="No examinations in this category"
          description="Switch tabs to view upcoming or completed examinations."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((exam) => {
            const course = COURSES.find((c) => c.id === exam.courseId);
            const canAttempt =
              exam.status === 'Available' && exam.attemptsUsed < exam.allowedAttempts;

            return (
              <div
                key={exam.id}
                className="lms-card-hover p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-brand">
                      {exam.courseCode || course?.code}
                    </span>
                    <Badge variant={statusVariant(exam.status)}>{exam.status}</Badge>
                  </div>

                  <h3 className="font-bold text-base text-navy mt-2 line-clamp-2">
                    {exam.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {exam.courseTitle || course?.title}
                    {exam.subjectName ? ` • ${exam.subjectName}` : ''}
                  </p>

                  <div className="mt-4 space-y-2 text-xs text-slate-600 bg-surface-bg p-3.5 rounded-xl">
                    <p className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-brand" />
                      <span>Date: {formatDate(exam.date)}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-brand" />
                      <span>
                        {exam.timeWindow} ({exam.durationMinutes} mins)
                      </span>
                    </p>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/70">
                      <span>Max Marks: {exam.maximumMarks}</span>
                      <span>
                        Attempts: {exam.attemptsUsed}/{exam.allowedAttempts}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  {canAttempt ? (
                    <button
                      type="button"
                      onClick={() => setInstructionExam(exam)}
                      className="btn-primary w-full py-2.5 text-xs"
                    >
                      <Play className="w-4 h-4" />
                      Review Instructions & Start
                    </button>
                  ) : exam.status === 'Terminated' ? (
                    <div className="text-xs text-rose-600 font-semibold space-y-1">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        Terminated by Proctoring
                      </span>
                      {exam.terminationReason && (
                        <p className="text-[11px] text-slate-500 font-normal line-clamp-2">
                          {exam.terminationReason}
                        </p>
                      )}
                    </div>
                  ) : exam.status === 'Completed' ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Submitted {exam.submittedAt ? formatDateTime(exam.submittedAt) : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate('/results')}
                        className="font-semibold text-brand hover:underline"
                      >
                        Results
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-amber-700 font-medium flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" />
                      Opens on {formatDate(exam.date)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Exam Instructions Modal */}
      <Modal
        isOpen={Boolean(instructionExam)}
        onClose={() => setInstructionExam(null)}
        title="Examination Instructions"
        subtitle={instructionExam?.title}
        size="md"
        footer={
          instructionExam && (
            <>
              <button
                type="button"
                onClick={() => setInstructionExam(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = instructionExam.id;
                  setInstructionExam(null);
                  navigate(`/exams/${id}/attempt`);
                }}
                className="btn-primary"
              >
                <Play className="w-4 h-4" />
                Start Examination
              </button>
            </>
          )
        }
      >
        {instructionExam && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-ice-soft/50 border border-ice text-center">
              <div>
                <p className="text-[11px] text-slate-500">Duration</p>
                <p className="text-sm font-bold text-navy">
                  {instructionExam.durationMinutes} Mins
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Questions</p>
                <p className="text-sm font-bold text-navy">
                  {instructionExam.questions?.length || 0}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Max Marks</p>
                <p className="text-sm font-bold text-navy">
                  {instructionExam.maximumMarks}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Allowed Attempts</p>
                <p className="text-sm font-bold text-navy">
                  {instructionExam.allowedAttempts}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-navy flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-brand" />
                Important Guidelines
              </h4>
              <ul className="space-y-2 text-xs text-slate-600 list-disc pl-5">
                {instructionExam.instructions?.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
                <li>
                  <strong>AI Proctoring Enabled:</strong> Webcam & microphone must remain connected. Switching tabs or minimizing the browser terminates the exam immediately.
                </li>
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
