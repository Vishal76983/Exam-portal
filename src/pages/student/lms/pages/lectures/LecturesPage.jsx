import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  MessageCircleQuestion,
  PlayCircle,
  Radio,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { courseService } from '../../services/courseService';
import { lectureService, WATCH_COMPLETION_THRESHOLD } from '../../services/lectureService';
import VideoPlayer from '../../components/lectures/VideoPlayer';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { formatDurationSeconds } from '../../utils/formatters';
import JitsiMeetingModal from '../../../../../components/common/JitsiMeetingModal.jsx';

export default function LecturesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState([]);
  const [lectures, setLectures] = useState([]);
  const [liveSessions, setLiveSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [meetingSession, setMeetingSession] = useState(null);

  const selectedCourseId = searchParams.get('course') || '';
  const selectedLectureId = searchParams.get('lecture') || '';

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [cList, lList, liveList] = await Promise.all([
        courseService.getEnrolledCourses(user),
        lectureService.getLectures(),
        lectureService.getLiveSessions(),
      ]);
      setCourses(cList);
      setLectures(lList);
      setLiveSessions(liveList);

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

  const activeLecture = useMemo(() => {
    return (
      courseLectures.find((l) => l.id === selectedLectureId) ||
      courseLectures[0] ||
      null
    );
  }, [courseLectures, selectedLectureId]);

  const activeIndex = courseLectures.findIndex((l) => l.id === activeLecture?.id);

  const handleSelectCourse = (courseId) => {
    const firstLec = lectures.find(
      (l) => l.courseId === courseId || l.erpCourseId === courseId
    );
    setOnlyFavorites(false);
    setSearchParams(
      firstLec ? { course: courseId, lecture: firstLec.id } : { course: courseId }
    );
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
      <Breadcrumbs customTitle={activeCourse?.code || 'Video Lectures'} />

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

      {/* Course Selector Header */}
      <div className="lms-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy">Recorded Video Lectures</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatic resume enabled • Lectures mark complete at{' '}
            {Math.round(WATCH_COMPLETION_THRESHOLD * 100)}% watch threshold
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

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`btn-secondary py-2 text-xs ${
              onlyFavorites ? 'border-rose-300 bg-rose-50 text-rose-700' : ''
            }`}
          >
            <Heart
              className={`w-4 h-4 ${onlyFavorites ? 'fill-rose-500 text-rose-500' : ''}`}
            />
            Favorites
          </button>
        </div>
      </div>

      {!activeLecture ? (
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
                      Duration: {activeLecture.durationLabel}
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
                  className={`btn-secondary py-2 text-xs shrink-0 ${
                    activeLecture.isFavorite ? 'border-rose-200 bg-rose-50 text-rose-700' : ''
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      activeLecture.isFavorite ? 'fill-rose-500 text-rose-500' : ''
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

                <Link
                  to={`/doubts?course=${activeCourse?.id}`}
                  className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1.5"
                >
                  <MessageCircleQuestion className="w-4 h-4" />
                  Ask a Doubt on this Topic
                </Link>
              </div>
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
    </div>
  );
}
