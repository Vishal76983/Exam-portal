/**
 * Student Panel — Faculty Lecture Materials Drill-Down Browser
 *
 * Implements exact student navigation hierarchy:
 *   All Courses -> Select Course -> Select Subject -> Select Lecture -> View Study Materials
 *
 * Shows ONLY Published materials shared with the logged-in student's course & batch.
 */
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Download,
  Eye,
  File,
  FileText,
  FolderOpen,
  Presentation
} from 'lucide-react';
import toast from 'react-hot-toast';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils/formatters';

function getIcon(fileType, materialType) {
  const ft = String(fileType || '').toUpperCase();
  const mt = String(materialType || '').toLowerCase();
  if (ft === 'PPT' || mt.includes('ppt') || mt.includes('presentation')) return Presentation;
  if (ft === 'PDF' || ft === 'DOC' || ft === 'TXT') return FileText;
  return File;
}

export default function ErpLectureMaterialsBrowser({ items = [], onPreview }) {
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [selectedLectureId, setSelectedLectureId] = useState(null);

  const courses = useMemo(() => {
    const map = new Map();
    items.forEach((m) => {
      if (!map.has(m.courseId)) {
        map.set(m.courseId, {
          courseId: m.courseId,
          courseName: m.courseName,
          courseCode: m.courseCode,
          count: 0
        });
      }
      map.get(m.courseId).count += 1;
    });
    return Array.from(map.values());
  }, [items]);

  const subjects = useMemo(() => {
    if (!selectedCourseId) return [];
    const map = new Map();
    items
      .filter((m) => m.courseId === selectedCourseId)
      .forEach((m) => {
        if (!map.has(m.subjectId)) {
          map.set(m.subjectId, {
            subjectId: m.subjectId,
            subjectCode: m.subjectCode,
            subjectName: m.subjectName,
            count: 0
          });
        }
        map.get(m.subjectId).count += 1;
      });
    return Array.from(map.values());
  }, [items, selectedCourseId]);

  const generalSubjectMaterials = useMemo(() => {
    if (!selectedCourseId || !selectedSubjectId) return [];
    return items.filter(
      (m) =>
        m.courseId === selectedCourseId &&
        m.subjectId === selectedSubjectId &&
        !m.lectureId
    );
  }, [items, selectedCourseId, selectedSubjectId]);

  const lectures = useMemo(() => {
    if (!selectedCourseId || !selectedSubjectId) return [];
    const map = new Map();
    items
      .filter(
        (m) =>
          m.courseId === selectedCourseId &&
          m.subjectId === selectedSubjectId &&
          Boolean(m.lectureId)
      )
      .forEach((m) => {
        const key = m.lectureId;
        if (!map.has(key)) {
          map.set(key, {
            lectureId: key,
            lectureTitle: m.lectureTitle,
            lectureDate: m.lectureDate,
            count: 0
          });
        }
        map.get(key).count += 1;
      });
    return Array.from(map.values());
  }, [items, selectedCourseId, selectedSubjectId]);

  const lectureMaterials = useMemo(() => {
    if (!selectedCourseId || !selectedSubjectId || !selectedLectureId) return [];
    return items.filter(
      (m) =>
        m.courseId === selectedCourseId &&
        m.subjectId === selectedSubjectId &&
        m.lectureId === selectedLectureId
    );
  }, [items, selectedCourseId, selectedSubjectId, selectedLectureId]);

  if (!items.length) return null;

  const activeCourse = courses.find((c) => c.courseId === selectedCourseId) || null;
  const activeSubject = subjects.find((s) => s.subjectId === selectedSubjectId) || null;
  const activeLecture = lectures.find((l) => l.lectureId === selectedLectureId) || null;

  const goBack = () => {
    if (selectedLectureId) setSelectedLectureId(null);
    else if (selectedSubjectId) setSelectedSubjectId(null);
    else if (selectedCourseId) setSelectedCourseId(null);
  };

  return (
    <section className="lms-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-navy flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-brand" />
            Lecture-wise Study Materials (Faculty Shared)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Navigate Course → Subject → Lecture to find notes uploaded for your batch
          </p>
        </div>

        {selectedCourseId && (
          <button type="button" onClick={goBack} className="btn-secondary py-1.5 px-3 text-xs">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
        )}
      </div>

      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs bg-surface-bg px-3 py-2 rounded-xl border border-slate-200/70">
        <button
          type="button"
          onClick={() => {
            setSelectedCourseId(null);
            setSelectedSubjectId(null);
            setSelectedLectureId(null);
          }}
          className={`font-semibold ${selectedCourseId ? 'text-brand hover:underline' : 'text-navy'}`}
        >
          My Courses
        </button>
        {activeCourse && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => {
                setSelectedSubjectId(null);
                setSelectedLectureId(null);
              }}
              className={`font-semibold ${selectedSubjectId ? 'text-brand hover:underline' : 'text-navy'}`}
            >
              {activeCourse.courseName}
            </button>
          </>
        )}
        {activeSubject && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => setSelectedLectureId(null)}
              className={`font-semibold ${selectedLectureId ? 'text-brand hover:underline' : 'text-navy'}`}
            >
              {activeSubject.subjectCode ? `${activeSubject.subjectCode} – ` : ''}
              {activeSubject.subjectName}
            </button>
          </>
        )}
        {activeLecture && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-bold text-navy">{activeLecture.lectureTitle}</span>
          </>
        )}
      </div>

      {/* Level 1: Courses */}
      {!selectedCourseId && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {courses.map((c) => (
            <button
              key={c.courseId}
              type="button"
              onClick={() => setSelectedCourseId(c.courseId)}
              className="text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-brand hover:bg-ice-soft/40 transition-all flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase text-brand">{c.courseCode}</p>
                <p className="text-sm font-bold text-navy truncate">{c.courseName}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {c.count} published {c.count === 1 ? 'material' : 'materials'}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Level 2: Subjects */}
      {selectedCourseId && !selectedSubjectId && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {subjects.map((s) => (
            <button
              key={s.subjectId}
              type="button"
              onClick={() => setSelectedSubjectId(s.subjectId)}
              className="text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-brand hover:bg-ice-soft/40 transition-all flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-ice-soft text-brand flex items-center justify-center shrink-0">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-brand">{s.subjectCode}</p>
                  <p className="text-sm font-bold text-navy truncate">{s.subjectName}</p>
                  <p className="text-[11px] text-slate-500">
                    {s.count} {s.count === 1 ? 'resource' : 'resources'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Level 3: General Subject Materials + Lecture-wise Materials */}
      {selectedCourseId && selectedSubjectId && !selectedLectureId && (
        <div className="space-y-5">
          {generalSubjectMaterials.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-navy">
                  General Subject Materials
                </h3>
                <Badge variant="blue">
                  {generalSubjectMaterials.length}{' '}
                  {generalSubjectMaterials.length === 1 ? 'resource' : 'resources'}
                </Badge>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {generalSubjectMaterials.map((mat) => {
                  const Icon = getIcon(mat.fileType, mat.materialType);
                  const downloadHref = mat.resolvedUrl || mat.fileUrl || '#';
                  const isPdf =
                    String(mat.fileType || '').toUpperCase() === 'PDF' ||
                    String(mat.fileName || '').toLowerCase().endsWith('.pdf');
                  return (
                    <div
                      key={mat.id}
                      className="p-4 rounded-xl bg-surface-bg border border-slate-200 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-ice-soft text-brand flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="blue">General Subject</Badge>
                            <Badge variant="blue">{mat.materialType || mat.fileType}</Badge>
                            <span className="text-[11px] text-slate-500">
                              {mat.fileSize} • Uploaded {formatDate(mat.uploadedAt)}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-navy mt-1.5">{mat.title}</h4>
                          {mat.description && (
                            <p className="text-xs text-slate-600 mt-0.5">{mat.description}</p>
                          )}
                          <p className="text-[11px] font-mono text-slate-500 mt-1 truncate">
                            {mat.fileName}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70">
                        {isPdf && downloadHref !== '#' && (
                          <button
                            type="button"
                            onClick={() => onPreview({ ...mat, fileUrl: downloadHref })}
                            className="btn-secondary py-1.5 px-3 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5" /> Preview
                          </button>
                        )}
                        <a
                          href={downloadHref}
                          download={mat.fileName}
                          onClick={() => toast.success(`Downloading ${mat.fileName}`)}
                          className="btn-primary py-1.5 px-3 text-xs"
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {lectures.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-navy">
                  Lecture-wise Materials
                </h3>
                <Badge variant="slate">
                  {lectures.length} {lectures.length === 1 ? 'lecture' : 'lectures'}
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {lectures.map((l) => (
                  <button
                    key={l.lectureId}
                    type="button"
                    onClick={() => setSelectedLectureId(l.lectureId)}
                    className="text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-brand hover:bg-ice-soft/40 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-navy line-clamp-2">
                        {l.lectureTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {l.lectureDate ? `${formatDate(l.lectureDate)} • ` : ''}
                        {l.count} {l.count === 1 ? 'file' : 'files'}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Level 4: Lecture Study Materials */}
      {selectedCourseId && selectedSubjectId && selectedLectureId && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {lectureMaterials.map((mat) => {
            const Icon = getIcon(mat.fileType, mat.materialType);
            const downloadHref = mat.resolvedUrl || mat.fileUrl || '#';
            const isPdf =
              String(mat.fileType || '').toUpperCase() === 'PDF' ||
              String(mat.fileName || '').toLowerCase().endsWith('.pdf');
            return (
              <div
                key={mat.id}
                className="p-4 rounded-xl bg-surface-bg border border-slate-200 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-ice-soft text-brand flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="blue">{mat.materialType || mat.fileType}</Badge>
                      <span className="text-[11px] text-slate-500">
                        {mat.fileSize} • Uploaded {formatDate(mat.uploadedAt)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-navy mt-1.5">{mat.title}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{mat.description}</p>
                    <p className="text-[11px] font-mono text-slate-500 mt-1 truncate">
                      {mat.fileName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70">
                  {isPdf && downloadHref !== '#' && (
                    <button
                      type="button"
                      onClick={() =>
                        onPreview({
                          ...mat,
                          fileUrl: downloadHref
                        })
                      }
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                  )}
                  <a
                    href={downloadHref}
                    download={mat.fileName}
                    onClick={() => toast.success(`Downloading ${mat.fileName}`)}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
