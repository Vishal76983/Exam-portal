import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  MessageSquarePlus,
  MessageCircleQuestion,
  Paperclip,
  Search,
  Send,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { doubtService } from '../../services/doubtService';
import { COURSES } from '../../data/mockData';
import { useDebounce } from '../../hooks/useDebounce';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { CardGridSkeleton } from '../../components/common/SkeletonLoader';
import { formatDateTime } from '../../utils/formatters';

const DOUBT_STATUSES = ['All', 'Pending', 'In Progress', 'Answered', 'Closed'];

export default function DoubtsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [doubts, setDoubts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [activeDoubt, setActiveDoubt] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const [attachmentName, setAttachmentName] = useState('');

  const debouncedSearch = useDebounce(search, 200);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      courseId: searchParams.get('course') || COURSES[0].id,
      subjectName: COURSES[0].subjects[0].name,
      topicName: COURSES[0].subjects[0].chapters[0].topics[0].title,
      title: '',
      description: '',
    },
  });

  const watchedCourseId = watch('courseId');
  const watchedSubjectName = watch('subjectName');

  const selectedCourseObj = useMemo(
    () => COURSES.find((c) => c.id === watchedCourseId) || COURSES[0],
    [watchedCourseId]
  );

  const selectedSubjectObj = useMemo(
    () =>
      selectedCourseObj.subjects.find((s) => s.name === watchedSubjectName) ||
      selectedCourseObj.subjects[0],
    [selectedCourseObj, watchedSubjectName]
  );

  const topicOptions = useMemo(() => {
    const list = [];
    selectedSubjectObj?.chapters?.forEach((ch) => {
      ch.topics.forEach((t) => list.push(t.title));
    });
    return list;
  }, [selectedSubjectObj]);

  const loadDoubts = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await doubtService.getDoubts();
      setDoubts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoubts();
  }, []);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return doubts.filter((d) => {
      const matchesStatus = statusFilter === 'All' || d.status === statusFilter;
      const matchesSearch =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.referenceNo.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [doubts, statusFilter, debouncedSearch]);

  const statusVariant = (status) => {
    if (status === 'Answered') return 'green';
    if (status === 'In Progress') return 'blue';
    if (status === 'Closed') return 'slate';
    return 'amber';
  };

  const onCreateDoubt = async (values) => {
    try {
      const created = await doubtService.createDoubt(
        { ...values, attachmentName },
        user
      );
      setDoubts((prev) => [created, ...prev]);
      setNewModalOpen(false);
      setAttachmentName('');
      reset();
      toast.success(`Doubt ${created.referenceNo} submitted!`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeDoubt) return;
    setReplying(true);
    try {
      const updated = await doubtService.addReply(activeDoubt.id, replyText, user);
      setDoubts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setActiveDoubt(updated);
      setReplyText('');
      toast.success('Clarification sent to instructor.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Academic Doubt Portal</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ask topic-specific questions and track faculty clarifications
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewModalOpen(true)}
          className="btn-primary self-start sm:self-auto"
        >
          <MessageSquarePlus className="w-4 h-4" />
          Submit New Doubt
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {DOUBT_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                statusFilter === st
                  ? 'bg-brand text-white border-brand'
                  : 'bg-white text-navy border-slate-200 hover:bg-ice-soft/60'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or ref #..."
            className="input-field pl-10 sm:w-64"
          />
        </div>
      </div>

      {loading ? (
        <CardGridSkeleton count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDoubts} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MessageCircleQuestion}
          title="No doubt tickets found"
          description="Submit a new academic question to get personalized help from your course instructor."
          action={
            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="btn-primary"
            >
              Ask a Doubt
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((doubt) => {
            const course = COURSES.find((c) => c.id === doubt.courseId);
            const lastInstructorMsg = [...(doubt.messages || [])]
              .reverse()
              .find((m) => m.senderRole === 'INSTRUCTOR');

            return (
              <div
                key={doubt.id}
                className="lms-card-hover p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-brand">
                      {doubt.referenceNo}
                    </span>
                    <Badge variant={statusVariant(doubt.status)}>{doubt.status}</Badge>
                  </div>

                  <h2 className="font-bold text-base text-navy mt-2 line-clamp-2">
                    {doubt.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {course?.code} • {doubt.subjectName}
                  </p>
                  <p className="text-xs text-slate-600 mt-2.5 line-clamp-2">
                    {doubt.description}
                  </p>

                  {lastInstructorMsg && (
                    <div className="mt-3 p-3 rounded-xl bg-ice-soft/45 border border-ice text-xs">
                      <p className="font-bold text-navy">
                        Response from {lastInstructorMsg.senderName}:
                      </p>
                      <p className="text-slate-600 mt-0.5 line-clamp-2">
                        {lastInstructorMsg.body}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {formatDateTime(doubt.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveDoubt(doubt)}
                    className="btn-primary py-1.5 px-3.5 text-xs"
                  >
                    View Conversation ({doubt.messages?.length || 1})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Submit Doubt Modal */}
      <Modal
        isOpen={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Submit Academic Doubt"
        subtitle="Select the course, subject, and topic for faster faculty routing"
        size="md"
      >
        <form onSubmit={handleSubmit(onCreateDoubt)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-navy mb-1">Course</label>
            <select className="input-field" {...register('courseId')}>
              {COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1">Subject</label>
              <select className="input-field" {...register('subjectName')}>
                {selectedCourseObj.subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1">
                Topic / Lecture
              </label>
              <select className="input-field" {...register('topicName')}>
                {topicOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Doubt Title
            </label>
            <input
              type="text"
              placeholder="Concise summary of your question"
              className="input-field"
              {...register('title', { required: 'Doubt title is required' })}
            />
            {errors.title && (
              <p className="text-xs text-rose-600 mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Detailed Description
            </label>
            <textarea
              rows={4}
              placeholder="Explain what you tried and where you got stuck..."
              className="input-field"
              {...register('description', {
                required: 'Please describe your doubt',
                minLength: { value: 15, message: 'Please provide at least 15 characters' },
              })}
            />
            {errors.description && (
              <p className="text-xs text-rose-600 mt-1">{errors.description.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Supporting Image / Document (Optional)
            </label>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.pdf,.docx"
              onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-ice-soft file:text-brand cursor-pointer"
            />
            {attachmentName && (
              <p className="text-xs text-emerald-700 mt-1 flex items-center gap-1">
                <Paperclip className="w-3.5 h-3.5" /> Attached: {attachmentName}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Submitting...' : 'Submit Doubt'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Doubt Conversation Modal */}
      <Modal
        isOpen={Boolean(activeDoubt)}
        onClose={() => {
          setActiveDoubt(null);
          setReplyText('');
        }}
        title={activeDoubt?.title || 'Doubt Details'}
        subtitle={
          activeDoubt
            ? `${activeDoubt.referenceNo} • ${activeDoubt.subjectName} • ${activeDoubt.topicName}`
            : ''
        }
        size="lg"
      >
        {activeDoubt && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <Badge variant={statusVariant(activeDoubt.status)}>
                Status: {activeDoubt.status}
              </Badge>
              {activeDoubt.attachmentName && (
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Paperclip className="w-3.5 h-3.5 text-brand" />
                  {activeDoubt.attachmentName}
                </span>
              )}
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {activeDoubt.messages?.map((msg) => {
                const isStudent = msg.senderRole === 'STUDENT';
                return (
                  <div
                    key={msg.id}
                    className={`p-4 rounded-2xl border ${
                      isStudent
                        ? 'bg-surface-bg border-slate-200 ml-0 sm:mr-10'
                        : 'bg-ice-soft/50 border-ice mr-0 sm:ml-10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-bold text-navy">
                        {msg.senderName}{' '}
                        <span className="font-normal text-slate-500">
                          ({isStudent ? 'You' : 'Faculty'})
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(msg.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{msg.body}</p>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSendReply} className="pt-3 border-t border-slate-100 space-y-2.5">
              <label className="block text-xs font-semibold text-navy">
                Add Follow-up Reply / Clarification
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your reply to the instructor..."
                  className="input-field flex-1"
                />
                <button
                  type="submit"
                  disabled={replying || !replyText.trim()}
                  className="btn-primary shrink-0"
                >
                  <Send className="w-4 h-4" />
                  {replying ? 'Sending...' : 'Reply'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
