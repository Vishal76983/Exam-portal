import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  MessageCircleQuestion,
  PlayCircle,
  Plus,
  Radio,
  StickyNote,
  Trash2,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { courseService } from '../../services/courseService';
import { lectureService, WATCH_COMPLETION_THRESHOLD } from '../../services/lectureService';
import { materialService } from '../../services/materialService';
import VideoPlayer from '../../components/lectures/VideoPlayer';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { formatDate, formatDateTime, formatDurationSeconds } from '../../utils/formatters';
import JitsiMeetingModal from '../../../../../components/common/JitsiMeetingModal.jsx';

export default function LecturesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState([]);
  const [lectures, setLectures] = useState([]);
  const [liveSessions, setLiveSessions] = useState([]);
  const [liveLectures, setLiveLectures] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [meetingSession, setMeetingSession] = useState(null);
  const [liveTime, setLiveTime] = useState({ currentTime: 0, duration: 0 });
  const [notesOpen, setNotesOpen] = useState(false);
  const [personalNotes, setPersonalNotes] = useState([]);
  const [noteInput, setNoteInput] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [liveFilter, setLiveFilter] = useState('All');

  const selectedCourseId = searchParams.get('course') || '';
  const selectedLectureId = searchParams.get('lecture') || '';
  const lectureMode = searchParams.get('tab') === 'live' ? 'live' : 'recorded';

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [cList, lList, sessList, liveList, mList] = await Promise.all([
        courseService.getEnrolledCourses(user),
        lectureService.getLectures(),
        lectureService.getLiveSessions(),
        lectureService.getLiveLectures(),
        materialService.getMaterials(),
      ]);
      setCourses(cList);
      setLectures(lList);
      setLiveSessions(sessList);
      setLiveLectures(liveList);
      setMaterials(mList);

      if (!selectedCourseId && cList.length > 0) {
        const defaultCourse = cList[0].id;
        const firstLec = lList.find((l) => l.courseId === defaultCourse);
        setSearchParams(
          firstLec
            ? { course: defaultCourse, lecture: firstLec.id }
            : { course: defaultCourse },
          { replace: true }
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || courses[0] || null,
    [courses, selectedCourseId]
  );

  const courseLectures = useMemo(() => {
    if (!activeCourse) return [];
    const base = lectures.filter(
      (l) => l.courseId === activeCourse.id || l.erpCourseId === activeCourse.id
    );
    return onlyFavorites ? base.filter((l) => l.isFavorite) : base;
  }, [lectures, activeCourse, onlyFavorites]);

  const erpPublishedLectures = useMemo(
    () => courseLectures.filter((l) => l.source === 'erp'),
    [courseLectures]
  );

  const courseLiveLectures = useMemo(() => {
    if (!activeCourse) return [];
    const base = liveLectures.filter((l) => l.courseId === activeCourse.id);
    return liveFilter === 'All'
      ? base
      : base.filter((l) => l.status === liveFilter);
  }, [liveLectures, activeCourse, liveFilter]);

  const liveNowCount = useMemo(
    () =>
      liveLectures.filter(
        (l) => l.courseId === activeCourse?.id && l.status === 'Live Now'
      ).length,
    [liveLectures, activeCourse?.id]
  );

  const totalCourseLiveCount = useMemo(
    () => liveLectures.filter((l) => l.courseId === activeCourse?.id).length,
    [liveLectures, activeCourse?.id]
  );

  const activeLecture = useMemo(() => {
    return (
      courseLectures.find((l) => l.id === selectedLectureId) ||
      courseLectures[0] ||
      null
    );
  }, [courseLectures, selectedLectureId]);

  const activeIndex = courseLectures.findIndex((l) => l.id === activeLecture?.id);

  useEffect(() => {
    let active = true;
    if (activeLecture?.id) {
      setNoteInput('');
      lectureService
        .getLectureNotes(activeLecture.id)
        .then((notes) => {
          if (active) setPersonalNotes(Array.isArray(notes) ? notes : []);
        })
        .catch(() => {
          if (active) setPersonalNotes([]);
        });
    }
    return () => {
      active = false;
    };
  }, [activeLecture?.id]);

  const linkedNotes = useMemo(() => {
    if (!activeLecture) return [];
    const topicMatches = materials.filter(
      (m) => m.topicId && m.topicId === activeLecture.topicId
    );
    if (topicMatches.length > 0) return topicMatches;
    const chapterMatches = materials.filter(
      (m) => m.chapterId && m.chapterId === activeLecture.chapterId
    );
    if (chapterMatches.length > 0) return chapterMatches;
    return materials.filter((m) => m.courseId === activeLecture.courseId);
  }, [materials, activeLecture]);

  const activeTopicTitle = useMemo(() => {
    if (!activeCourse || !activeLecture) return '';
    for (const sub of activeCourse.subjects || []) {
      for (const ch of sub.chapters || []) {
        const top = (ch.topics || []).find((t) => t.id === activeLecture.topicId);
        if (top) return top.title;
      }
    }
    return '';
  }, [activeCourse, activeLecture]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!activeLecture || !noteInput.trim()) return;
    try {
      const updated = await lectureService.addLectureNote(
        activeLecture.id,
        noteInput,
        liveTime.currentTime || activeLecture.lastPosition || 0
      );
      setPersonalNotes(updated);
      setNoteInput('');
      toast.success('Note saved for this lecture.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!activeLecture) return;
    try {
      const updated = await lectureService.deleteLectureNote(activeLecture.id, noteId);
      setPersonalNotes(updated);
      toast.success('Note removed.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSelectCourse = (courseId) => {
    const firstLec = lectures.find(
      (l) => l.courseId === courseId || l.erpCourseId === courseId
    );
    setOnlyFavorites(false);
    const params = firstLec
      ? { course: courseId, lecture: firstLec.id }
      : { course: courseId };
    if (lectureMode === 'live') params.tab = 'live';
    setSearchParams(params);
  };

  const handleSwitchMode = (mode) => {
    if (!activeCourse) return;
    const params = { course: activeCourse.id };
    if (activeLecture?.id) params.lecture = activeLecture.id;
    if (mode === 'live') params.tab = 'live';
    setSearchParams(params);
  };

  const handleSelectLecture = (lectureId) => {
    if (!activeCourse) return;
    setSearchParams({ course: activeCourse.id, lecture: lectureId });
  };

  const handleSaveProgress = useCallback(async (lectureId, currentTime, duration) => {
    try {
      const updated = await lectureService.saveWatchProgress(
        lectureId,
        currentTime,
        duration
      );
      setLectures((prev) =>
        prev.map((l) =>
          l.id === lectureId
            ? {
              ...l,
              lastPosition: updated.lastPosition,
              completed: updated.completed,
              ...(updated.duration > 0
                ? {
                  durationSeconds: updated.duration,
                  durationLabel: formatDurationSeconds(updated.duration),
                }
                : {}),
            }
            : l
        )
      );
    } catch (err) {
      console.error('Progress save error:', err);
    }
  }, []);

  const handleToggleFavorite = async (lectureId) => {
    try {
      const res = await lectureService.toggleFavorite(lectureId);
      setLectures((prev) =>
        prev.map((l) =>
          l.id === lectureId ? { ...l, isFavorite: res.isFavorite } : l
        )
      );
      toast.success(
        res.isFavorite ? 'Added lecture to favorites' : 'Removed from favorites'
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleTimeChange = useCallback((currentTime, duration) => {
    setLiveTime({ currentTime, duration });
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const statusBadgeVariant = (status) => {
    if (status === 'Live') return 'blue';
    if (status === 'Scheduled') return 'blue';
    if (status === 'Completed') return 'green';
    if (status === 'Cancelled') return 'red';
    return 'slate';
  };

  return (
    <div className="space-y-5">
      <Breadcrumbs customTitle={activeCourse?.code || 'Lectures'} />

      {/* Live Session Schedule (synced from Teacher Panel -> Lecture Management -> Live Sessions) */}
      {liveSessions.length > 0 && (
        <div className="lms-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-navy flex items-center gap-2">
                <Radio className="w-4 h-4 text-brand" />
                Live Session Schedule
              </h2>
              <p className="text-xs text-slate-500">
                Scheduled online classes and completed session recordings from your faculty
              </p>
            </div>
            <Badge variant="blue">{liveSessions.length} sessions</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {liveSessions.map((sess) => (
              <div
                key={sess.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-surface-bg flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-navy line-clamp-2">{sess.title}</p>
                    <Badge variant={statusBadgeVariant(sess.status)}>{sess.status}</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {sess.courseName} • Batch {sess.batch}
                  </p>
                  <p className="text-[11px] text-navy flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-brand shrink-0" />
                    {sess.date} • {sess.time} ({sess.durationMinutes} mins)
                  </p>
                  {sess.instructions && (
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {sess.instructions}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">{sess.meetingPlatform}</span>
                  {(sess.status === 'Scheduled' || sess.status === 'Live') && sess.meetingLink ? (
                    <button
                      type="button"
                      onClick={() => setMeetingSession(sess)}
                      className="btn-primary py-1.5 px-3 text-[11px]"
                    >
                      Join Live Session
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ) : sess.status === 'Completed' && sess.recordingId ? (
                    <button
                      type="button"
                      onClick={() => {
                        const rec = lectures.find((l) => l.id === sess.recordingId);
                        if (rec) {
                          setSearchParams({ course: rec.courseId, lecture: rec.id });
                        } else {
                          toast.error('Recording is not published yet.');
                        }
                      }}
                      className="btn-secondary py-1.5 px-3 text-[11px]"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      Watch Recording
                    </button>
                  ) : sess.status === 'Cancelled' ? (
                    <span className="text-[11px] font-semibold text-rose-600">Cancelled</span>
                  ) : (
                    <span className="text-[11px] text-slate-400">Recording pending</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Course Selector & Lecture Mode Header */}
      <div className="lms-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-navy">Lectures</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Recorded lectures &amp; live interactive classes • Completion threshold{' '}
              {Math.round(WATCH_COMPLETION_THRESHOLD * 100)}%
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Select course"
              value={activeCourse?.id || ''}
              onChange={(e) => handleSelectCourse(e.target.value)}
              className="input-field sm:w-72"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>

            {lectureMode === 'recorded' && (
              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                className={`btn-secondary py-2 text-xs ${onlyFavorites ? 'border-rose-300 bg-rose-50 text-rose-700' : ''
                  }`}
              >
                <Heart
                  className={`w-4 h-4 ${onlyFavorites ? 'fill-rose-500 text-rose-500' : ''}`}
                />
                Favorites
              </button>
            )}
          </div>
        </div>

        {/* Recorded vs Live Lectures Switcher */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchMode('recorded')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all inline-flex items-center gap-2 ${lectureMode === 'recorded'
                ? 'bg-brand text-white border-brand shadow-sm'
                : 'bg-white text-navy border-slate-200 hover:bg-ice-soft/60'
                }`}
            >
              <PlayCircle className="w-4 h-4" />
              Recorded Lectures ({lectures.filter((l) => l.courseId === activeCourse?.id).length})
            </button>

            <button
              type="button"
              onClick={() => handleSwitchMode('live')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all inline-flex items-center gap-2 ${lectureMode === 'live'
                ? 'bg-brand text-white border-brand shadow-sm'
                : 'bg-white text-navy border-slate-200 hover:bg-ice-soft/60'
                }`}
            >
              <Radio className={`w-4 h-4 ${liveNowCount > 0 && lectureMode !== 'live' ? 'text-rose-500 animate-pulse' : ''}`} />
              Live Lectures ({totalCourseLiveCount})
              {liveNowCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${lectureMode === 'live'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-100 text-rose-700'
                    }`}
                >
                  {liveNowCount} Live
                </span>
              )}
            </button>
          </div>

          {lectureMode === 'live' && (
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Live Now', 'Upcoming', 'Completed'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setLiveFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${liveFilter === st
                    ? 'bg-navy text-white border-navy'
                    : 'bg-surface-bg text-slate-600 border-slate-200 hover:border-ice'
                    }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {lectureMode === 'live' ? (
        courseLiveLectures.length === 0 ? (
          <EmptyState
            icon={Radio}
            title="No live lectures in this filter"
            description="Switch status filters or select another course to view scheduled live sessions."
            action={
              <button
                type="button"
                onClick={() => setLiveFilter('All')}
                className="btn-primary"
              >
                Show All Live Lectures
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {courseLiveLectures.map((live) => {
              const badgeVariant =
                live.status === 'Live Now'
                  ? 'red'
                  : live.status === 'Upcoming'
                    ? 'blue'
                    : 'green';

              return (
                <div
                  key={live.id}
                  className="lms-card-hover p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${live.status === 'Live Now'
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-ice-soft text-brand'
                            }`}
                        >
                          <Radio className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                            {live.platform}
                          </span>
                          <h2 className="font-bold text-base text-navy">{live.title}</h2>
                        </div>
                      </div>
                      <Badge variant={badgeVariant}>{live.status}</Badge>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {live.agenda}
                    </p>

                    <div className="p-3.5 rounded-xl bg-surface-bg border border-slate-200/70 space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-2">
                        <CalendarClock className="w-4 h-4 text-brand shrink-0" />
                        <span>
                          {formatDateTime(live.scheduledAt)} ({live.durationMinutes} mins)
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-brand shrink-0" />
                        <span>
                          {live.instructorName} — {live.instructorRole}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-500">
                      {live.batch}
                    </span>
                    {live.status === 'Completed' ? (
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('recorded')}
                        className="btn-secondary py-2 text-xs"
                      >
                        <PlayCircle className="w-4 h-4" />
                        View Recorded Lectures
                      </button>
                    ) : (
                      <a
                        href={live.sessionLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary py-2 text-xs"
                      >
                        <ExternalLink className="w-4 h-4" />
                        {live.status === 'Live Now' ? 'Join Live Class Now' : 'Join Live Session Room'}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : !activeLecture ? (
        <EmptyState
          icon={PlayCircle}
          title="No lectures match this filter"
          description="Try disabling the Favorites filter or choosing another enrolled course."
          action={
            <button
              type="button"
              onClick={() => setOnlyFavorites(false)}
              className="btn-primary"
            >
              Show All Lectures
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Main Video Player Column */}
          <div className="xl:col-span-2 space-y-4">
            <VideoPlayer
              lecture={activeLecture}
              onSaveProgress={handleSaveProgress}
              onTimeChange={handleTimeChange}
            />

            <div className="lms-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <Badge variant={activeLecture.completed ? 'green' : 'amber'}>
                      {activeLecture.completed ? 'Completed' : 'In Progress'}
                    </Badge>
                    {activeLecture.isLiveRecording && (
                      <Badge variant="blue">Recorded Live Session</Badge>
                    )}
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Video Time: {formatDurationSeconds(liveTime.currentTime)} /{' '}
                      {liveTime.duration > 0
                        ? formatDurationSeconds(liveTime.duration)
                        : activeLecture.durationLabel}
                    </span>
                    <span className="text-xs text-slate-500">
                      Saved at: {formatDurationSeconds(activeLecture.lastPosition)}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-navy">{activeLecture.title}</h2>
                  <p className="text-sm text-slate-600 mt-1">{activeLecture.summary}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleFavorite(activeLecture.id)}
                  className={`btn-secondary py-2 text-xs shrink-0 ${activeLecture.isFavorite ? 'border-rose-200 bg-rose-50 text-rose-700' : ''
                    }`}
                >
                  <Heart
                    className={`w-4 h-4 ${activeLecture.isFavorite ? 'fill-rose-500 text-rose-500' : ''
                      }`}
                  />
                  {activeLecture.isFavorite ? 'Favorited' : 'Favorite'}
                </button>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() =>
                      handleSelectLecture(courseLectures[activeIndex - 1].id)
                    }
                    className="btn-secondary py-2 text-xs"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous Lecture
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex >= courseLectures.length - 1}
                    onClick={() =>
                      handleSelectLecture(courseLectures[activeIndex + 1].id)
                    }
                    className="btn-primary py-2 text-xs"
                  >
                    Next Lecture
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setNotesOpen((prev) => !prev)}
                    aria-expanded={notesOpen}
                    className={`text-xs font-semibold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all ${notesOpen
                      ? 'border-brand bg-ice-soft/70 text-brand'
                      : 'border-slate-200 bg-white text-brand hover:border-ice hover:bg-ice-soft/40'
                      }`}
                  >
                    <StickyNote className="w-4 h-4" />
                    Notes ({linkedNotes.length + personalNotes.length})
                  </button>

                  <Link
                    to={`/doubts?course=${activeCourse?.id}`}
                    className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1.5"
                  >
                    <MessageCircleQuestion className="w-4 h-4" />
                    Ask a Doubt on this Topic
                  </Link>
                </div>
              </div>

              {notesOpen && (
                <div className="pt-4 border-t border-slate-100 space-y-4">
                  {/* Linked Lecture Study Materials & Topic Overview */}
                  <div className="rounded-xl bg-surface-bg border border-slate-200/80 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-navy flex items-center gap-2">
                          <FileText className="w-4 h-4 text-brand" />
                          Lecture Notes &amp; Reference Materials
                        </h3>
                        {activeTopicTitle && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Topic: {activeTopicTitle}
                          </p>
                        )}
                      </div>
                      <Link
                        to="/materials"
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        All Study Materials
                      </Link>
                    </div>

                    {linkedNotes.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No attached files for this topic yet. Use personal notes below to record key takeaways.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {linkedNotes.map((doc) => (
                          <div
                            key={doc.id}
                            className="p-3 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 mb-1">
                                <Badge variant={doc.fileType === 'PDF' ? 'blue' : doc.fileType === 'PPT' ? 'purple' : 'navy'}>
                                  {doc.fileType}
                                </Badge>
                                <span className="text-[11px] text-slate-400">
                                  {doc.fileSize}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-navy line-clamp-1">
                                {doc.title}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="btn-secondary py-1.5 px-2.5 text-[11px]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Preview
                              </button>
                              <a
                                href={doc.fileUrl}
                                download={doc.fileName}
                                onClick={() => toast.success(`Downloading ${doc.fileName}`)}
                                className="btn-primary py-1.5 px-2.5 text-[11px]"
                                aria-label={`Download ${doc.title}`}
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Personal Timestamped Notes for this Video */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-navy flex items-center gap-2">
                      <StickyNote className="w-4 h-4 text-brand" />
                      My Video Notes
                    </h3>

                    <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder={`Add a note for this lecture (tags @ ${formatDurationSeconds(liveTime.currentTime || activeLecture.lastPosition || 0)})...`}
                        className="input-field flex-1 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={!noteInput.trim()}
                        className="btn-primary py-2 text-xs shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        Save Note @ {formatDurationSeconds(liveTime.currentTime || activeLecture.lastPosition || 0)}
                      </button>
                    </form>

                    {personalNotes.length > 0 && (
                      <div className="space-y-2">
                        {personalNotes.map((note) => (
                          <div
                            key={note.id}
                            className="p-3 rounded-xl bg-surface-bg border border-slate-200/80 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="blue">
                                  @{formatDurationSeconds(note.timestampSeconds)}
                                </Badge>
                                <span className="text-[11px] text-slate-400">
                                  {formatDate(note.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-navy leading-relaxed">
                                {note.text}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(note.id)}
                              aria-label="Delete note"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Lecture Playlist Sidebar organized by Faculty Uploads + Subject / Chapter / Topic */}
          <aside className="lms-card p-4 sm:p-5 h-fit max-h-[760px] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-navy">Course Playlist</h3>
              <span className="text-xs text-slate-500">
                {courseLectures.filter((l) => l.completed).length}/{courseLectures.length} done
              </span>
            </div>

            {erpPublishedLectures.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                  Faculty Uploaded &amp; Live Recordings
                </p>
                {erpPublishedLectures.map((lec) => {
                  const isSelected = lec.id === activeLecture.id;
                  return (
                    <button
                      key={lec.id}
                      type="button"
                      onClick={() => handleSelectLecture(lec.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
                        isSelected
                          ? 'bg-ice-soft/70 border-brand shadow-sm'
                          : 'bg-surface-bg border-transparent hover:border-ice'
                      }`}
                    >
                      {lec.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <PlayCircle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isSelected ? 'text-brand' : 'text-slate-400'
                          }`}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-navy line-clamp-2">
                          {lec.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {lec.chapterTitle} • {lec.unit}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] text-slate-400">
                          <span>{lec.durationLabel}</span>
                          {lec.isLiveRecording && (
                            <span className="text-[10px] font-semibold text-brand">
                              Live Recording
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {activeCourse?.subjects?.map((subject) => (
              <div key={subject.id} className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                  {subject.name}
                </p>

                {subject.chapters.map((chapter) => {
                  const chLectures = courseLectures.filter(
                    (l) => l.chapterId === chapter.id
                  );
                  if (chLectures.length === 0) return null;

                  return (
                    <div key={chapter.id} className="space-y-1.5">
                      <p className="text-xs font-semibold text-navy px-1">
                        {chapter.title}
                      </p>

                      {chLectures.map((lec) => {
                        const isSelected = lec.id === activeLecture.id;
                        const topicObj = chapter.topics.find((t) => t.id === lec.topicId);
                        return (
                          <button
                            key={lec.id}
                            type="button"
                            onClick={() => handleSelectLecture(lec.id)}
                            className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${isSelected
                              ? 'bg-ice-soft/70 border-brand shadow-sm'
                              : 'bg-surface-bg border-transparent hover:border-ice'
                              }`}
                          >
                            {lec.completed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <PlayCircle
                                className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-brand' : 'text-slate-400'
                                  }`}
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-navy line-clamp-2">
                                {lec.title}
                              </p>
                              {topicObj && (
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {topicObj.title}
                                </p>
                              )}
                              <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                                <span>{lec.durationLabel}</span>
                                {lec.isFavorite && (
                                  <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}
          </aside>
        </div>
      )}

      <JitsiMeetingModal
        isOpen={Boolean(meetingSession)}
        title={meetingSession?.title || 'Live Session'}
        meetingUrl={meetingSession?.meetingLink || ''}
        meetingPlatform={meetingSession?.meetingPlatform || 'Jitsi Meet'}
        displayName={user?.name || 'Student'}
        roleLabel="Student"
        subtitle={meetingSession ? `Batch ${meetingSession.batch}` : ''}
        onClose={() => setMeetingSession(null)}
      />

      {/* Lecture Note Preview Modal */}
      <Modal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title}
        subtitle={previewDoc?.fileName}
        size="xl"
        footer={
          previewDoc && (
            <>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="btn-secondary"
              >
                Close
              </button>
              <a
                href={previewDoc.fileUrl}
                download={previewDoc.fileName}
                onClick={() => toast.success(`Downloading ${previewDoc.fileName}`)}
                className="btn-primary"
              >
                <Download className="w-4 h-4" />
                Download {previewDoc.fileType || 'File'}
              </a>
            </>
          )
        }
      >
        {previewDoc &&
          (previewDoc.fileType === 'PDF' ? (
            <div className="w-full h-[65vh] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
              <iframe
                src={previewDoc.fileUrl}
                title={previewDoc.title}
                className="w-full h-full"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-surface-bg p-6 text-center space-y-3">
              <Badge variant={previewDoc.fileType === 'PPT' ? 'purple' : 'navy'}>
                {previewDoc.fileType}
              </Badge>
              <h3 className="text-base font-bold text-navy">{previewDoc.title}</h3>
              <p className="text-xs font-mono text-slate-500">
                {previewDoc.fileName} • {previewDoc.fileSize}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                In-browser inline preview is supported for PDF files. Click{' '}
                <strong>Download {previewDoc.fileType}</strong> below to view this file locally.
              </p>
            </div>
          ))}
      </Modal>
    </div>
  );
}
