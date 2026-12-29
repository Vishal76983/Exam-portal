import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Lock,
  Mic,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { examService } from '../../services/examService';
import { PROCTOR_RULES, useExamProctor } from '../../hooks/useExamProctor';
import ProctorMonitor from '../../components/exams/ProctorMonitor';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Badge from '../../components/common/Badge';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { formatDateTime, formatDurationSeconds } from '../../utils/formatters';

const POLICY_BADGE = {
  warning_then_terminate: { text: 'Warning, then terminate', variant: 'amber' },
  immediate_warning: { text: 'Immediate warning', variant: 'amber' },
  flag_audio: { text: 'Flag suspicious audio', variant: 'purple' },
  immediate_terminate: { text: 'Immediate termination', variant: 'red' },
};

export default function ExamAttemptPage() {
  const { examId } = useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [examStarted, setExamStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedReview, setMarkedReview] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionOutcome, setSubmissionOutcome] = useState(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submittedOnceRef = useRef(false);
  const proctorRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    examService
      .getExamById(examId)
      .then(async (data) => {
        if (!active) return;
        setExam(data);
        if (
          data.attemptsUsed >= data.allowedAttempts ||
          data.status === 'Completed' ||
          data.status === 'Terminated'
        ) {
          setError(
            data.status === 'Terminated'
              ? `This examination was terminated (${data.terminationReason || 'proctoring violation'}). Re-attempts are blocked.`
              : 'You have already completed this examination. Duplicate attempts are not allowed.'
          );
          return;
        }
        const draft = await examService.getDraft(examId);
        if (draft) {
          setAnswers(draft.answers || {});
          setMarkedReview(draft.markedReview || {});
          setSecondsLeft(
            typeof draft.secondsLeft === 'number' && draft.secondsLeft > 0
              ? draft.secondsLeft
              : data.durationMinutes * 60
          );
        } else {
          setSecondsLeft(data.durationMinutes * 60);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [examId]);

  const handleProctorTerminate = useCallback(
    async (reason, proctoringLog) => {
      if (submittedOnceRef.current || !exam) return;
      submittedOnceRef.current = true;
      setConfirmOpen(false);
      setSubmitting(true);
      toast.error(reason, { duration: 6000 });
      try {
        const res = await examService.submitExam(exam.id, answersRef.current, {
          terminated: true,
          terminationReason: reason,
          proctoringLog,
        });
        setSubmissionOutcome(res);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSubmitting(false);
      }
    },
    [exam]
  );

  const proctor = useExamProctor({
    enabled: Boolean(examStarted && exam && !submissionOutcome && !error),
    onWarning: useCallback((msg) => toast.error(msg, { duration: 4500 }), []),
    onAudioFlag: useCallback((msg) => toast(msg, { icon: '🎙️', duration: 4000 }), []),
    onTerminate: handleProctorTerminate,
  });
  proctorRef.current = proctor;

  const handleFinalSubmit = useCallback(
    async (auto = false) => {
      if (submittedOnceRef.current || !exam) return;
      submittedOnceRef.current = true;
      setConfirmOpen(false);
      setSubmitting(true);
      proctorRef.current?.stopMedia();
      try {
        const res = await examService.submitExam(exam.id, answersRef.current, {
          terminated: false,
          proctoringLog: proctorRef.current?.logs || [],
        });
        setSubmissionOutcome(res);
        toast.success(
          auto
            ? 'Time expired — Examination auto-submitted!'
            : 'Examination submitted successfully!'
        );
      } catch (err) {
        submittedOnceRef.current = false;
        toast.error(err.message);
      } finally {
        setSubmitting(false);
      }
    },
    [exam]
  );

  // Countdown timer (only runs once proctored exam starts)
  useEffect(() => {
    if (!examStarted || !exam || submissionOutcome || error) return undefined;
    if (secondsLeft <= 0) return undefined;

    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          clearInterval(id);
          handleFinalSubmit(true);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [examStarted, exam, submissionOutcome, error, secondsLeft > 0, handleFinalSubmit]);

  // Auto-save draft whenever answers, review flags, or timer tick every 5s
  useEffect(() => {
    if (!examStarted || !exam || submissionOutcome || error) return;
    examService.saveDraft(exam.id, {
      answers,
      markedReview,
      secondsLeft,
    });
  }, [examStarted, exam, answers, markedReview, Math.floor(secondsLeft / 5), submissionOutcome, error]);

  const handleBeginProctoredExam = async () => {
    if (proctor.permissionState === 'granted') {
      setExamStarted(true);
      return;
    }
    const ok = await proctor.requestDevices();
    if (ok) {
      setExamStarted(true);
      toast.success('Camera & Microphone verified. Proctored exam started!');
    }
  };

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <ErrorState
          title="Examination Access Restricted"
          message={error}
          onRetry={() => navigate('/exams')}
        />
      </div>
    );
  }

  // Terminated Screen
  if (submissionOutcome?.terminated) {
    return (
      <div className="max-w-2xl mx-auto lms-card p-6 sm:p-8 space-y-6 border-rose-200">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-9 h-9" />
          </div>
          <Badge variant="red">Exam Terminated</Badge>
          <h1 className="text-2xl font-bold text-navy">Examination Terminated</h1>
          <p className="text-sm text-rose-700 font-medium">
            {submissionOutcome.terminationReason}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-surface-bg border border-slate-200 space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-navy">
            Proctoring Incident Log ({submissionOutcome.proctoringLog?.length || 0})
          </h2>
          {submissionOutcome.proctoringLog?.length > 0 ? (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {submissionOutcome.proctoringLog.map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-navy">{entry.label}</p>
                    <p className="text-slate-600">{entry.message}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge
                      variant={
                        entry.action === 'TERMINATED'
                          ? 'red'
                          : entry.action === 'FLAGGED'
                            ? 'purple'
                            : 'amber'
                      }
                    >
                      {entry.action}
                    </Badge>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {formatDateTime(entry.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Violation logged.</p>
          )}
        </div>

        <div className="text-center">
          <Link to="/exams" className="btn-primary">
            Return to Examinations
          </Link>
        </div>
      </div>
    );
  }

  // Post-Submission Result Screen
  if (submissionOutcome) {
    const { published, result } = submissionOutcome;
    return (
      <div className="max-w-2xl mx-auto lms-card p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold text-navy">Examination Submitted!</h1>
          <p className="text-sm text-slate-500">{exam.title}</p>
        </div>

        {published ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-ice-soft/50 border border-ice text-center">
              <div>
                <p className="text-xs text-slate-500">Marks</p>
                <p className="text-lg font-bold text-navy">
                  {result.marksObtained} / {result.maximumMarks}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Percentage</p>
                <p className="text-lg font-bold text-brand">{result.percentage}%</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Grade</p>
                <p className="text-lg font-bold text-navy">{result.grade}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <Badge variant={result.status === 'Pass' ? 'green' : 'red'}>
                  {result.status}
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Link to={`/results?id=${result.id}`} className="btn-primary">
                View Detailed Scorecard
              </Link>
              <Link to="/exams" className="btn-secondary">
                Back to Exams
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-surface-bg border border-slate-200 text-center space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-navy bg-white px-3 py-1.5 rounded-full border border-slate-200">
              <Lock className="w-3.5 h-3.5 text-brand" />
              Results Pending Publication
            </div>
            <p className="text-sm text-slate-600">
              Your responses have been securely recorded. Scores for this exam include manual descriptive grading and will appear in the Results portal once published by faculty.
            </p>
            <Link to="/exams" className="btn-primary mt-2">
              Return to Examinations
            </Link>
          </div>
        )}
      </div>
    );
  }

  // Pre-Exam Proctoring Verification Gate
  if (!examStarted) {
    return (
      <div className="max-w-3xl mx-auto lms-card p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-ice-soft text-brand flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy">
              Proctoring & Device Verification
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <p className="text-sm text-slate-500">{exam.title}</p>
              <Badge variant={exam.testFormat === 'Descriptive' ? 'amber' : exam.testFormat === 'Objective' ? 'blue' : 'navy'}>
                {exam.testFormat || 'Descriptive & Objective'}
              </Badge>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-surface-bg border-b border-slate-200 text-xs font-bold text-navy">
            Automated Proctoring Rules & System Responses
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {Object.values(PROCTOR_RULES).map((rule) => {
              const badge = POLICY_BADGE[rule.policy];
              return (
                <div
                  key={rule.key}
                  className="px-4 py-2.5 flex items-center justify-between gap-3"
                >
                  <span className="font-medium text-navy">{rule.label}</span>
                  <Badge variant={badge.variant}>{badge.text}</Badge>
                </div>
              );
            })}
          </div>
        </div>

        {proctor.permissionError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
          >
            {proctor.permissionError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link to="/exams" className="btn-secondary">
            Back to Exams
          </Link>
          <button
            type="button"
            disabled={proctor.permissionState === 'requesting'}
            onClick={handleBeginProctoredExam}
            className="btn-primary"
          >
            <Camera className="w-4 h-4" />
            <Mic className="w-4 h-4" />
            {proctor.permissionState === 'requesting'
              ? 'Verifying Camera & Mic...'
              : 'Enable Camera & Mic & Begin Exam'}
          </button>
        </div>
      </div>
    );
  }

  const questions = exam.questions || [];
  const currentQ = questions[currentIdx];

  const isAnswered = (q) => {
    const val = answers[q.id];
    if (Array.isArray(val)) return val.length > 0;
    return typeof val === 'string' && val.trim().length > 0;
  };

  const handleMsqToggle = (option) => {
    const prev = Array.isArray(answers[currentQ.id]) ? answers[currentQ.id] : [];
    const exists = prev.includes(option);
    const updated = exists ? prev.filter((o) => o !== option) : [...prev, option];
    setAnswers((a) => ({ ...a, [currentQ.id]: updated }));
  };

  const answeredCount = questions.filter(isAnswered).length;
  const reviewCount = questions.filter((q) => markedReview[q.id]).length;

  return (
    <div className="space-y-5">
      {/* Top Exam Bar */}
      <div className="lms-card p-4 flex flex-wrap items-center justify-between gap-4 sticky top-16 z-20">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-lg font-bold text-navy">{exam.title}</h1>
            <Badge variant={exam.testFormat === 'Descriptive' ? 'amber' : exam.testFormat === 'Objective' ? 'blue' : 'navy'}>
              {exam.testFormat || 'Descriptive & Objective'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500">
            Answered: {answeredCount}/{questions.length} • Marked for Review: {reviewCount} • Auto-saved
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`px-3.5 py-2 rounded-xl font-mono text-sm font-bold flex items-center gap-2 border ${secondsLeft <= 120
                ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                : 'bg-ice-soft text-navy border-ice'
              }`}
          >
            <Clock className="w-4 h-4 text-brand" />
            {formatDurationSeconds(secondsLeft)}
          </div>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            className="btn-primary py-2"
          >
            <Send className="w-4 h-4" />
            Submit Exam
          </button>
        </div>
      </div>

      {/* Live Proctoring Warning / Flag Banner */}
      {proctor.latestAlert && (
        <div
          role="alert"
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold ${proctor.latestAlert.type === 'flag'
              ? 'bg-accent-purpleSoft border-purple-300 text-navy'
              : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{proctor.latestAlert.message}</span>
          </div>
          <button
            type="button"
            onClick={proctor.clearLatestAlert}
            aria-label="Dismiss proctoring alert"
            className="p-1 rounded-lg hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Question Canvas */}
        <div className="lg:col-span-3 lms-card p-6 space-y-6">
          {currentQ && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-navy text-white text-xs font-bold">
                    Question {currentIdx + 1} of {questions.length}
                  </span>
                  <Badge variant="purple">
                    {currentQ.type.replace('_', ' ').toUpperCase()}
                  </Badge>
                  <span className="text-xs text-slate-500">{currentQ.section}</span>
                </div>
                <span className="text-xs font-bold text-brand">
                  {currentQ.marks} Marks
                </span>
              </div>

              <p className="text-base font-semibold text-navy leading-relaxed">
                {currentQ.text}
              </p>

              {(currentQ.type === 'mcq' || currentQ.type === 'true_false') && (
                <div className="space-y-2.5">
                  {currentQ.options.map((opt) => {
                    const selected = answers[currentQ.id] === opt;
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all ${selected
                            ? 'bg-ice-soft/60 border-brand shadow-sm'
                            : 'bg-white border-slate-200 hover:border-ice'
                          }`}
                      >
                        <input
                          type="radio"
                          name={currentQ.id}
                          checked={selected}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [currentQ.id]: opt }))
                          }
                          className="text-brand focus:ring-brand"
                        />
                        <span className="text-sm text-navy">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {currentQ.type === 'msq' && (
                <div className="space-y-2.5">
                  {currentQ.options.map((opt) => {
                    const selected =
                      Array.isArray(answers[currentQ.id]) &&
                      answers[currentQ.id].includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all ${selected
                            ? 'bg-ice-soft/60 border-brand shadow-sm'
                            : 'bg-white border-slate-200 hover:border-ice'
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => handleMsqToggle(opt)}
                          className="rounded text-brand focus:ring-brand"
                        />
                        <span className="text-sm text-navy">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {currentQ.type === 'fill_blank' && (
                <div>
                  <input
                    type="text"
                    value={answers[currentQ.id] || ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                    }
                    placeholder={currentQ.placeholder || 'Type your answer...'}
                    className="input-field max-w-md"
                  />
                </div>
              )}

              {currentQ.type === 'descriptive' && (() => {
                const rawText = String(answers[currentQ.id] || '');
                const charCount = rawText.trim().length;
                const wordCount = rawText.trim()
                  ? rawText.trim().split(/\s+/).length
                  : 0;
                return (
                  <div className="space-y-2">
                    <textarea
                      rows={8}
                      value={rawText}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                      }
                      placeholder={currentQ.placeholder || 'Write your detailed answer...'}
                      className="input-field"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        {wordCount} {wordCount === 1 ? 'word' : 'words'} • {charCount} characters
                      </span>
                      <span
                        className={
                          charCount >= 25
                            ? 'text-emerald-600 font-semibold'
                            : 'text-amber-600 font-medium'
                        }
                      >
                        {charCount >= 25
                          ? 'Response ready for descriptive evaluation'
                          : `Write at least ${25 - charCount} more character${25 - charCount === 1 ? '' : 's'} for minimum detail`}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setMarkedReview((prev) => ({
                      ...prev,
                      [currentQ.id]: !prev[currentQ.id],
                    }))
                  }
                  className={`btn-secondary text-xs ${markedReview[currentQ.id]
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : ''
                    }`}
                >
                  <Flag className="w-4 h-4" />
                  {markedReview[currentQ.id] ? 'Marked for Review' : 'Mark for Review'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => i - 1)}
                    className="btn-secondary text-xs"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => i + 1)}
                      className="btn-primary text-xs"
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmOpen(true)}
                      className="btn-navy text-xs"
                    >
                      Finish & Submit
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Sidebar: Live Proctoring + Question Navigator */}
        <aside className="space-y-4">
          <ProctorMonitor
            attachVideoStream={proctor.attachVideoStream}
            micLevel={proctor.micLevel}
            logs={proctor.logs}
            warningCounts={proctor.warningCounts}
            audioFlagsCount={proctor.audioFlagsCount}
            onSimulateViolation={proctor.simulateViolation}
          />

          <div className="lms-card p-5 space-y-4">
            <h2 className="text-sm font-bold text-navy">Question Navigator</h2>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = isAnswered(q);
                const review = Boolean(markedReview[q.id]);
                const isCurrent = idx === currentIdx;

                let btnStyle = 'bg-slate-100 text-slate-600 border-slate-200';
                if (review) {
                  btnStyle = 'bg-amber-100 text-amber-800 border-amber-300';
                } else if (answered) {
                  btnStyle = 'bg-emerald-100 text-emerald-800 border-emerald-300';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-xl text-xs font-bold border transition-all ${btnStyle} ${isCurrent ? 'ring-2 ring-brand ring-offset-1' : ''
                      }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-300" />
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-amber-100 border border-amber-300" />
                <span>Marked for Review ({reviewCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-200" />
                <span>Unanswered ({questions.length - answeredCount})</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => handleFinalSubmit(false)}
        loading={submitting}
        title="Submit Examination?"
        message={`You have answered ${answeredCount} out of ${questions.length} questions. Once submitted, you cannot re-attempt this examination.`}
        confirmText="Submit Examination"
      />
    </div>
  );
}
