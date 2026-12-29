import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Download,
  Eye,
  File,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { materialService } from '../../services/materialService';
import { COURSES } from '../../data/mockData';
import { useDebounce } from '../../hooks/useDebounce';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/common/Pagination';
import { CardGridSkeleton } from '../../components/common/SkeletonLoader';
import { formatDate } from '../../utils/formatters';
import ErpLectureMaterialsBrowser from './ErpLectureMaterialsBrowser';

function resolveHierarchy(material) {
  const course = COURSES.find((c) => c.id === material.courseId);
  const subject = course?.subjects?.find((s) => s.id === material.subjectId);
  const chapter = subject?.chapters?.find((ch) => ch.id === material.chapterId);
  const topic = chapter?.topics?.find((t) => t.id === material.topicId);
  return {
    courseName: course?.title || 'Course',
    courseCode: course?.code || '',
    subjectName: subject?.name || 'Subject',
    chapterTitle: chapter?.title || '',
    topicTitle: topic?.title || '',
  };
}

function getFileIcon(fileType) {
  if (fileType === 'PDF') return FileText;
  if (fileType === 'PPT') return FileSpreadsheet;
  return File;
}

function getTypeBadge(type) {
  if (type === 'PDF') return 'blue';
  if (type === 'PPT') return 'purple';
  return 'navy';
}

export default function MaterialsPage() {
  const [searchParams] = useSearchParams();
  const [materials, setMaterials] = useState([]);
  const [facultyMaterials, setFacultyMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCourseId, setSelectedCourseId] = useState('all');
  const [selectedChapterId, setSelectedChapterId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 200);

  const loadMaterials = async () => {
    setLoading(true);
    setError('');
    try {
      const [data, facultyData] = await Promise.all([
        materialService.getMaterials(),
        materialService.getFacultyLectureMaterials(),
      ]);
      setMaterials(data);
      setFacultyMaterials(facultyData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMaterials();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCourseId, selectedChapterId]);

  const recentMaterials = useMemo(
    () => materials.filter((m) => m.isRecent).slice(0, 4),
    [materials]
  );

  const selectedCourse = useMemo(
    () => COURSES.find((c) => c.id === selectedCourseId) || null,
    [selectedCourseId]
  );

  const courseChapters = useMemo(() => {
    if (!selectedCourse) return [];
    const chapters = [];
    selectedCourse.subjects?.forEach((sub) => {
      sub.chapters?.forEach((ch) => {
        const chMaterials = materials.filter((m) => m.chapterId === ch.id);
        chapters.push({
          ...ch,
          subjectId: sub.id,
          subjectName: sub.name,
          materials: chMaterials,
        });
      });
    });
    return chapters;
  }, [selectedCourse, materials]);

  const selectedChapter = useMemo(
    () => courseChapters.find((ch) => ch.id === selectedChapterId) || null,
    [courseChapters, selectedChapterId]
  );

  const searchResults = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return [];
    return materials.filter((m) => {
      const matchesCourse =
        selectedCourseId === 'all' || m.courseId === selectedCourseId;
      const matchesSearch =
        m.title.toLowerCase().includes(q) ||
        m.fileName.toLowerCase().includes(q);
      return matchesCourse && matchesSearch;
    });
  }, [materials, debouncedSearch, selectedCourseId]);

  const pageSize = 6;
  const paginatedSearch = searchResults.slice((page - 1) * pageSize, page * pageSize);

  const handleSelectCourse = (courseId) => {
    setSelectedCourseId(courseId);
    setSelectedChapterId(null);
  };

  const renderMaterialActionButtons = (mat) => (
    <div className="flex items-center gap-2 shrink-0">
      {mat.fileType === 'PDF' && (
        <button
          type="button"
          onClick={() => setPreviewDoc(mat)}
          className="btn-secondary py-1.5 px-3 text-xs"
        >
          <Eye className="w-3.5 h-3.5" />
          Read / Preview
        </button>
      )}
      <a
        href={mat.fileUrl}
        download={mat.fileName}
        onClick={() => toast.success(`Downloading ${mat.fileName}`)}
        className="btn-primary py-1.5 px-3 text-xs"
      >
        <Download className="w-3.5 h-3.5" />
        Download
      </a>
    </div>
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Study Materials & Notes</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Browse chapterwise notes, topic handouts, slide decks, and downloadable PDFs
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes or filename..."
              className="input-field pl-10 sm:w-64"
            />
          </div>

          <select
            aria-label="Filter by course"
            value={selectedCourseId}
            onChange={(e) => handleSelectCourse(e.target.value)}
            className="input-field sm:w-64"
          >
            <option value="all">All Subjects / Courses</option>
            {COURSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Faculty Lecture-wise Materials (synced from Teacher Panel -> Published only) */}
      {!loading && !error && !debouncedSearch && facultyMaterials.length > 0 && (
        <ErpLectureMaterialsBrowser
          items={facultyMaterials}
          onPreview={(doc) => setPreviewDoc(doc)}
        />
      )}

      {/* Recently Uploaded Materials (shown at top level) */}
      {!loading && !debouncedSearch && selectedCourseId === 'all' && recentMaterials.length > 0 && (
        <section className="lms-card p-5">
          <h2 className="text-sm font-bold text-navy flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-brand" />
            Recently Uploaded Materials
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentMaterials.map((mat) => (
              <div
                key={mat.id}
                className="p-3.5 rounded-xl bg-ice-soft/45 border border-ice/70 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={getTypeBadge(mat.fileType)}>{mat.fileType}</Badge>
                    <span className="text-[11px] text-slate-500">{mat.fileSize}</span>
                  </div>
                  <p className="text-xs font-bold text-navy mt-2 line-clamp-2">
                    {mat.title}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-ice/60">
                  <span className="text-[11px] text-slate-500">
                    {formatDate(mat.uploadedAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(mat)}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Preview
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Content */}
      {loading ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadMaterials} />
      ) : debouncedSearch.trim() ? (
        /* Search Results View */
        searchResults.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="No study materials found"
            description="No documents match your active course or search query."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedCourseId('all');
                  setSelectedChapterId(null);
                }}
                className="btn-secondary"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-slate-500">
              Found {searchResults.length} matching note(s) for &ldquo;{debouncedSearch}&rdquo;
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {paginatedSearch.map((mat) => {
                const meta = resolveHierarchy(mat);
                const Icon = getFileIcon(mat.fileType);
                return (
                  <div key={mat.id} className="lms-card-hover p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-11 h-11 rounded-xl bg-ice-soft text-brand flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={getTypeBadge(mat.fileType)}>{mat.fileType}</Badge>
                          <span className="text-xs text-slate-500">{mat.fileSize}</span>
                        </div>
                      </div>
                      <h3 className="font-bold text-sm text-navy mt-3.5 line-clamp-2">
                        {mat.title}
                      </h3>
                      <p className="text-xs font-mono text-slate-500 mt-1 truncate">
                        {mat.fileName}
                      </p>
                      <div className="mt-3 p-3 rounded-xl bg-surface-bg text-[11px] text-slate-600 space-y-1">
                        <p className="font-semibold text-navy">
                          {meta.courseCode} • {meta.subjectName}
                        </p>
                        {meta.chapterTitle && <p className="truncate">{meta.chapterTitle}</p>}
                        {meta.topicTitle && (
                          <p className="text-slate-500 truncate">Topic: {meta.topicTitle}</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        {formatDate(mat.uploadedAt)}
                      </span>
                      {renderMaterialActionButtons(mat)}
                    </div>
                  </div>
                );
              })}
            </div>
            <Pagination
              currentPage={page}
              totalItems={searchResults.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        )
      ) : (
        /* Chapterwise Hierarchical Drill-down View */
        <div className="space-y-5">
          {/* Interactive Level Breadcrumb */}
          {selectedCourse && (
            <div className="lms-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSelectCourse('all')}
                  className="font-semibold text-brand hover:underline"
                >
                  All Courses
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setSelectedChapterId(null)}
                  className={`font-semibold ${
                    selectedChapter ? 'text-brand hover:underline' : 'text-navy'
                  }`}
                >
                  {selectedCourse.code} — {selectedCourse.title}
                </button>
                {selectedChapter && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-bold text-navy">{selectedChapter.title}</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (selectedChapter) {
                    setSelectedChapterId(null);
                  } else {
                    handleSelectCourse('all');
                  }
                }}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {selectedChapter ? 'Back to Chapters' : 'Back to Courses'}
              </button>
            </div>
          )}

          {/* LEVEL 1: Subject / Course Cards */}
          {!selectedCourse && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-navy">
                Select a Course / Subject
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {COURSES.map((course) => {
                  const totalChapters =
                    course.subjects?.reduce(
                      (sum, sub) => sum + (sub.chapters?.length || 0),
                      0
                    ) || 0;
                  const courseNotesCount = materials.filter(
                    (m) => m.courseId === course.id
                  ).length;

                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => handleSelectCourse(course.id)}
                      className="lms-card-hover p-5 text-left flex flex-col justify-between gap-4 group"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-navy text-ice text-xs font-bold">
                            {course.code}
                          </span>
                          <Badge variant="blue">
                            {courseNotesCount} {courseNotesCount === 1 ? 'Note' : 'Notes'}
                          </Badge>
                        </div>

                        <div>
                          <h3 className="font-bold text-base text-navy group-hover:text-brand transition-colors">
                            {course.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {course.subjects?.map((s) => s.name).join(' • ')}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-brand" />
                          {totalChapters} {totalChapters === 1 ? 'Chapter' : 'Chapters'}
                        </span>
                        <span className="font-semibold text-brand inline-flex items-center gap-1">
                          View Chapters <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* LEVEL 2: Chapter Cards */}
          {selectedCourse && !selectedChapter && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-navy">
                Chapters in {selectedCourse.code} — {selectedCourse.title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {courseChapters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapterId(ch.id)}
                    className="lms-card-hover p-5 text-left flex flex-col justify-between gap-4 group"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="purple">{ch.subjectName}</Badge>
                        <span className="text-xs font-semibold text-brand">
                          {ch.materials.length}{' '}
                          {ch.materials.length === 1 ? 'File' : 'Files'}
                        </span>
                      </div>

                      <h3 className="font-bold text-base text-navy group-hover:text-brand transition-colors">
                        {ch.title}
                      </h3>

                      <ul className="text-xs text-slate-500 space-y-1 pt-1">
                        {ch.topics?.map((t, idx) => (
                          <li key={t.id} className="truncate">
                            Topic {idx + 1}: {t.title}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 inline-flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-brand" />
                        {ch.topics?.length || 0} Topics
                      </span>
                      <span className="font-semibold text-brand inline-flex items-center gap-1">
                        Open Notes <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* LEVEL 3: Topic-wise Notes & Complete Notes / PDF */}
          {selectedCourse && selectedChapter && (
            <div className="space-y-5">
              <div className="lms-card p-5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                  {selectedChapter.subjectName}
                </span>
                <h2 className="text-xl font-bold text-navy mt-0.5">
                  {selectedChapter.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Topic-wise study notes — read, preview PDFs, and download materials
                </p>
              </div>

              {selectedChapter.topics?.map((topic, idx) => {
                const topicNotes = selectedChapter.materials.filter(
                  (m) => m.topicId === topic.id
                );

                return (
                  <section key={topic.id} className="lms-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                          Topic {idx + 1}
                        </span>
                        <h3 className="text-base font-bold text-navy">{topic.title}</h3>
                      </div>
                      <Badge variant={topicNotes.length > 0 ? 'blue' : 'slate'}>
                        {topicNotes.length} {topicNotes.length === 1 ? 'Note' : 'Notes'}
                      </Badge>
                    </div>

                    {topicNotes.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">
                        No study notes uploaded for this topic yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {topicNotes.map((mat) => {
                          const Icon = getFileIcon(mat.fileType);
                          return (
                            <div
                              key={mat.id}
                              className="p-4 rounded-xl bg-surface-bg border border-slate-200/80 flex flex-col justify-between gap-4"
                            >
                              <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-ice-soft text-brand flex items-center justify-center shrink-0">
                                  <Icon className="w-5 h-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <Badge variant={getTypeBadge(mat.fileType)}>
                                      {mat.fileType}
                                    </Badge>
                                    <span className="text-[11px] text-slate-500">
                                      {mat.fileSize} • Uploaded {formatDate(mat.uploadedAt)}
                                    </span>
                                  </div>
                                  <h4 className="font-bold text-sm text-navy mt-1.5">
                                    {mat.title}
                                  </h4>
                                  <p className="text-xs font-mono text-slate-500 mt-0.5 truncate">
                                    {mat.fileName}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-end pt-2 border-t border-slate-200/70">
                                {renderMaterialActionButtons(mat)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Document Preview Modal */}
      <Modal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || 'Document Preview'}
        subtitle={`${previewDoc?.fileName} • ${previewDoc?.fileSize}`}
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
            (() => {
              const meta = resolveHierarchy(previewDoc);
              const Icon = getFileIcon(previewDoc.fileType);
              return (
                <div className="rounded-xl border border-slate-200 bg-surface-bg p-6 sm:p-8 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-ice-soft text-brand flex items-center justify-center mx-auto">
                    <Icon className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-2">
                      <Badge variant={getTypeBadge(previewDoc.fileType)}>
                        {previewDoc.fileType}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {previewDoc.fileSize} • Uploaded {formatDate(previewDoc.uploadedAt)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-navy pt-1">
                      {previewDoc.title}
                    </h3>
                    <p className="text-xs font-mono text-slate-500">
                      {previewDoc.fileName}
                    </p>
                  </div>
                  <div className="max-w-md mx-auto rounded-xl bg-white border border-slate-200 p-4 text-xs text-slate-600 space-y-1 text-left">
                    <p>
                      <strong className="text-navy">Course:</strong> {meta.courseCode} —{' '}
                      {meta.courseName}
                    </p>
                    <p>
                      <strong className="text-navy">Subject:</strong> {meta.subjectName}
                    </p>
                    {meta.chapterTitle && (
                      <p>
                        <strong className="text-navy">Chapter:</strong> {meta.chapterTitle}
                      </p>
                    )}
                    {meta.topicTitle && (
                      <p>
                        <strong className="text-navy">Topic:</strong> {meta.topicTitle}
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    In-browser inline rendering is supported for PDF files. Use the{' '}
                    <strong>Download {previewDoc.fileType}</strong> button below to open this{' '}
                    {previewDoc.fileType} file locally.
                  </p>
                </div>
              );
            })()
          ))}
      </Modal>
    </div>
  );
}
