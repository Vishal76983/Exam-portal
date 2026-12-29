/**
 * Study Materials Module (Teacher Panel)
 *
 * Clean KPI dashboard, aligned filter bar, 9-column readable table (with
 * single-line ellipsis file names, non-wrapping compact action buttons,
 * alternating rows, and page-size pagination), and compact mobile card view.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  File,
  FileArchive,
  FileCode,
  FileText,
  FolderOpen,
  Pencil,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Trash2
} from 'lucide-react';
import {
  deleteMediaBlob,
  getMediaBlobUrl
} from '../../services/videoMediaStore.js';
import { downloadTextFile, formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import MaterialUploadModal, {
  MATERIAL_TYPES,
  buildSubjectLectureList,
  normalizeMaterialType
} from './MaterialUploadModal.jsx';

const PAGE_SIZE_OPTIONS = [10, 20, 50];

function getFileVisual(fileType, materialType) {
  const ft = String(fileType || '').toUpperCase();
  const mt = String(materialType || '').toLowerCase();
  if (ft === 'PDF' || mt.includes('pdf')) {
    return { Icon: FileText, tone: 'is-pdf' };
  }
  if (ft === 'DOC' || ft === 'DOCX') {
    return { Icon: FileText, tone: 'is-doc' };
  }
  if (ft === 'PPT' || ft === 'PPTX' || mt.includes('presentation')) {
    return { Icon: Presentation, tone: 'is-ppt' };
  }
  if (ft === 'ZIP') {
    return { Icon: FileArchive, tone: 'is-zip' };
  }
  if (
    ['PY', 'JS', 'JSX', 'JAVA', 'SQL', 'HTML', 'CSS', 'JSON'].includes(ft) ||
    mt.includes('code')
  ) {
    return { Icon: FileCode, tone: 'is-code' };
  }
  return { Icon: File, tone: 'is-default' };
}

function MaterialPreviewModal({ material, lectureLabel, onClose, showToast }) {
  const [resolvedUrl, setResolvedUrl] = useState(
    material?.mediaKey ? '' : material?.fileUrl || ''
  );
  const [loading, setLoading] = useState(Boolean(material?.mediaKey));

  useEffect(() => {
    let active = true;
    async function loadUrl() {
      if (material?.mediaKey) {
        setLoading(true);
        const blobUrl = await getMediaBlobUrl(material.mediaKey);
        if (!active) return;
        setResolvedUrl(blobUrl || material.fileUrl || '');
        setLoading(false);
      } else {
        setResolvedUrl(material?.fileUrl || '');
        setLoading(false);
      }
    }
    loadUrl();
    return () => {
      active = false;
    };
  }, [material]);

  const isPdf =
    String(material?.fileType || '').toUpperCase() === 'PDF' ||
    String(material?.fileName || '').toLowerCase().endsWith('.pdf');

  const triggerDownload = () => {
    if (resolvedUrl) {
      const a = document.createElement('a');
      a.href = resolvedUrl;
      a.download = material.fileName || 'study-material';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      downloadTextFile(
        `${material.fileName || 'material'}.txt`,
        `StreamLine Tech Study Material\nTitle: ${material.title}\nLecture: ${lectureLabel}\nDescription: ${material.description}\n`
      );
    }
    showToast('info', `Downloading ${material.fileName}`);
  };

  return (
    <div className="tm-preview-modal">
      <div className="tm-preview-meta">
        <StatusBadge status={normalizeMaterialType(material.materialType)} />
        <StatusBadge status={material.status || 'Published'} />
        <span>
          {material.fileName} ({material.fileSize})
        </span>
      </div>
      {lectureLabel && (
        <div className="tm-preview-lecture">
          <strong>Linked Lecture:</strong> {lectureLabel}
        </div>
      )}

      {loading ? (
        <div className="tm-preview-fallback">Loading preview...</div>
      ) : isPdf && resolvedUrl ? (
        <iframe
          src={resolvedUrl}
          title={material.title}
          className="tm-preview-iframe"
        />
      ) : (
        <div className="tm-preview-fallback">
          <FileText size={38} color="#3478C8" />
          <p style={{ margin: 0, fontWeight: 700, color: '#142B4A' }}>
            {material.fileName}
          </p>
          <p
            style={{
              margin: 0,
              fontSize: '0.84rem',
              color: 'var(--text-muted)',
              maxWidth: '460px'
            }}
          >
            {material.description ||
              'Inline preview is supported for PDF documents. Download to open this file on your device.'}
          </p>
        </div>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn btn-primary" onClick={triggerDownload}>
          <Download size={14} /> Download File
        </button>
      </div>
    </div>
  );
}

export default function TeacherMaterials({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [lectureFilter, setLectureFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const courses = state.courses || [];
  const subjects = state.subjects || [];
  const lectures = state.lectures || [];
  const materials = state.materials || [];

  const lectureInfoMap = useMemo(() => {
    const map = new Map();
    subjects.forEach((sub) => {
      buildSubjectLectureList(lectures, sub.id).forEach((lec) => {
        map.set(lec.id, lec);
      });
    });
    return map;
  }, [subjects, lectures]);

  const summary = useMemo(() => {
    const published = materials.filter(
      (m) => (m.status || 'Published') === 'Published'
    ).length;
    const draft = materials.filter((m) => m.status === 'Draft').length;
    const coveredCourses = new Set(
      materials
        .map((m) => m.courseId || subjects.find((s) => s.id === m.subjectId)?.courseId)
        .filter(Boolean)
    ).size;
    return {
      total: materials.length,
      published,
      draft,
      coveredCourses
    };
  }, [materials, subjects]);

  const availableSubjects = useMemo(
    () =>
      courseFilter === 'ALL'
        ? subjects
        : subjects.filter((s) => s.courseId === courseFilter),
    [subjects, courseFilter]
  );

  const availableLectures = useMemo(() => {
    const allowedSubIds = new Set(availableSubjects.map((s) => s.id));
    const list = [];
    lectureInfoMap.forEach((lec) => {
      if (subjectFilter !== 'ALL') {
        if (lec.subjectId === subjectFilter) list.push(lec);
      } else if (allowedSubIds.has(lec.subjectId)) {
        list.push(lec);
      }
    });
    return list;
  }, [lectureInfoMap, availableSubjects, subjectFilter]);

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((mat) => {
      const sub = subjects.find((s) => s.id === mat.subjectId);
      const effectiveCourseId = mat.courseId || sub?.courseId;
      const normType = normalizeMaterialType(mat.materialType);
      const matStatus = mat.status || 'Published';
      if (courseFilter !== 'ALL' && effectiveCourseId !== courseFilter) return false;
      if (subjectFilter !== 'ALL' && mat.subjectId !== subjectFilter) return false;
      if (lectureFilter === 'GENERAL') {
        if (mat.lectureId) return false;
      } else if (lectureFilter !== 'ALL' && mat.lectureId !== lectureFilter) {
        return false;
      }
      if (typeFilter !== 'ALL' && normType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && matStatus !== statusFilter) return false;
      if (!q) return true;
      const lec = lectureInfoMap.get(mat.lectureId);
      return (
        String(mat.title || '').toLowerCase().includes(q) ||
        String(mat.fileName || '').toLowerCase().includes(q) ||
        String(lec?.displayTitle || '').toLowerCase().includes(q)
      );
    });
  }, [
    materials,
    subjects,
    lectureInfoMap,
    search,
    courseFilter,
    subjectFilter,
    lectureFilter,
    typeFilter,
    statusFilter
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredMaterials.length / pageSize));
  useEffect(() => {
    setPage(1);
  }, [search, courseFilter, subjectFilter, lectureFilter, typeFilter, statusFilter, pageSize]);

  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedMaterials = filteredMaterials.slice(startIdx, startIdx + pageSize);

  const pageNumbers = useMemo(() => {
    const pages = [];
    for (let i = 1; i <= totalPages; i += 1) pages.push(i);
    return pages;
  }, [totalPages]);

  const hasFilters =
    Boolean(search.trim()) ||
    courseFilter !== 'ALL' ||
    subjectFilter !== 'ALL' ||
    lectureFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setCourseFilter('ALL');
    setSubjectFilter('ALL');
    setLectureFilter('ALL');
    setTypeFilter('ALL');
    setStatusFilter('ALL');
  };

  const handleOpenUpload = (existing = null) => {
    openModal({
      title: existing ? 'Edit Study Material' : 'Upload Study Material',
      wide: true,
      render: (close) => (
        <MaterialUploadModal
          state={state}
          existing={existing}
          onClose={close}
          showToast={showToast}
          onSave={(record) => {
            mutateState((draft) => {
              draft.materials = draft.materials || [];
              if (existing) {
                const idx = draft.materials.findIndex((m) => m.id === existing.id);
                if (idx >= 0) draft.materials[idx] = record;
                else draft.materials.unshift(record);
              } else {
                draft.materials.unshift(record);
              }
            });
            close();
            showToast(
              'success',
              record.status === 'Published'
                ? existing
                  ? 'Study material updated and published.'
                  : 'Study material published to selected student batches.'
                : 'Study material saved as Draft.'
            );
          }}
        />
      )
    });
  };

  const handleDownload = async (mat) => {
    const url = mat.mediaKey ? await getMediaBlobUrl(mat.mediaKey) : mat.fileUrl;
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = mat.fileName || 'study-material';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      downloadTextFile(
        `${mat.fileName}.txt`,
        `StreamLine Tech Study Material\nTitle: ${mat.title}\nFile: ${mat.fileName}\nDescription: ${mat.description}\n`
      );
    }
    showToast('info', `Downloading ${mat.fileName}.`);
  };

  const handlePreview = (mat, lectureLabel) => {
    openModal({
      title: mat.title,
      wide: true,
      render: (close) => (
        <MaterialPreviewModal
          material={mat}
          lectureLabel={lectureLabel}
          onClose={close}
          showToast={showToast}
        />
      )
    });
  };

  const handleDelete = (mat) => {
    confirmAction({
      title: 'Delete Study Material',
      message: `Delete "${mat.title}" (${mat.fileName})? Students in shared batches will no longer see it.`,
      confirmLabel: 'Delete',
      confirmVariant: 'btn-danger',
      onConfirm: () => {
        if (mat.mediaKey) deleteMediaBlob(mat.mediaKey);
        mutateState((draft) => {
          draft.materials = (draft.materials || []).filter((m) => m.id !== mat.id);
        });
        showToast('info', 'Study material deleted.');
      }
    });
  };

  const renderActions = (mat, lectureLabel) => (
    <div className="tm-action-row">
      <button
        type="button"
        className="tm-icon-action is-preview"
        title="Preview"
        aria-label={`Preview ${mat.title}`}
        onClick={() => handlePreview(mat, lectureLabel)}
      >
        <Eye size={14} />
      </button>
      <button
        type="button"
        className="tm-icon-action is-download"
        title="Download"
        aria-label={`Download ${mat.title}`}
        onClick={() => handleDownload(mat)}
      >
        <Download size={14} />
      </button>
      <button
        type="button"
        className="tm-icon-action is-edit"
        title="Edit"
        aria-label={`Edit ${mat.title}`}
        onClick={() => handleOpenUpload(mat)}
      >
        <Pencil size={14} />
      </button>
      <button
        type="button"
        className="tm-icon-action is-delete"
        title="Delete"
        aria-label={`Delete ${mat.title}`}
        onClick={() => handleDelete(mat)}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );

  return (
    <div className="tm-page">
      {/* Header */}
      <section className="tm-header-card">
        <div>
          <h2 className="tm-page-title">Study Materials</h2>
          <p className="tm-page-subtitle">
            Upload, organize, and share lecture-linked notes with your assigned courses and batches.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => handleOpenUpload(null)}
        >
          <Plus size={16} /> Upload Study Material
        </button>
      </section>

      {/* Dashboard KPI Summary */}
      <section className="tm-kpi-grid" aria-label="Study materials summary">
        <div className="tm-kpi-card">
          <div>
            <p className="tm-kpi-label">Total Materials</p>
            <p className="tm-kpi-value">{summary.total}</p>
          </div>
          <span className="tm-kpi-icon">
            <FolderOpen size={18} />
          </span>
        </div>

        <div className="tm-kpi-card">
          <div>
            <p className="tm-kpi-label">Published Materials</p>
            <p className="tm-kpi-value">{summary.published}</p>
          </div>
          <span className="tm-kpi-icon is-green">
            <CheckCircle2 size={18} />
          </span>
        </div>

        <div className="tm-kpi-card">
          <div>
            <p className="tm-kpi-label">Draft Materials</p>
            <p className="tm-kpi-value">{summary.draft}</p>
          </div>
          <span className="tm-kpi-icon is-amber">
            <FileText size={18} />
          </span>
        </div>

        <div className="tm-kpi-card">
          <div>
            <p className="tm-kpi-label">Courses Covered</p>
            <p className="tm-kpi-value">{summary.coveredCourses}</p>
          </div>
          <span className="tm-kpi-icon">
            <BookOpen size={18} />
          </span>
        </div>
      </section>

      {/* Listing Card */}
      <section className="tm-listing-card">
        {/* Aligned Search & Filters Toolbar */}
        <div className="tm-toolbar">
          <div className="tm-search-row">
            <div className="tm-search-box">
              <Search size={15} className="tm-search-icon" />
              <input
                type="search"
                className="form-input tm-search-input"
                placeholder="Search by material title or file name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {hasFilters && (
              <button
                type="button"
                className="btn btn-view btn-sm tm-reset-btn"
                onClick={resetFilters}
              >
                <RotateCcw size={13} /> Reset Filters
              </button>
            )}
          </div>

          <div className="tm-filters-row">
            <select
              className="form-select"
              aria-label="Filter by course"
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setSubjectFilter('ALL');
                setLectureFilter('ALL');
              }}
            >
              <option value="ALL">All Courses</option>
              {courses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setLectureFilter('ALL');
              }}
            >
              <option value="ALL">All Subjects</option>
              {availableSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} – {s.name}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              aria-label="Filter by lecture"
              value={lectureFilter}
              onChange={(e) => setLectureFilter(e.target.value)}
            >
              <option value="ALL">All Lectures</option>
              <option value="GENERAL">General Subject Materials</option>
              {availableLectures.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lectureNumber} – {l.displayTitle}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              aria-label="Filter by material type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">All Material Types</option>
              {MATERIAL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              aria-label="Filter by publish status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
        </div>

        {/* Desktop & Tablet Table */}
        <div className="tm-desktop-table-wrap">
          <table className="tm-table">
            <thead>
              <tr>
                <th className="tm-col-material">Material</th>
                <th className="tm-col-course">Course</th>
                <th className="tm-col-subject">Subject</th>
                <th className="tm-col-lecture">Lecture</th>
                <th className="tm-col-type">Material Type</th>
                <th className="tm-col-file">File</th>
                <th className="tm-col-date">Uploaded</th>
                <th className="tm-col-status">Status</th>
                <th className="tm-col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedMaterials.length ? (
                pagedMaterials.map((mat) => {
                  const sub = subjects.find((s) => s.id === mat.subjectId);
                  const crs = courses.find(
                    (c) => c.courseId === (mat.courseId || sub?.courseId)
                  );
                  const lec = mat.lectureId ? lectureInfoMap.get(mat.lectureId) : null;
                  const lectureLabel = lec
                    ? `${lec.lectureNumber} – ${lec.displayTitle}`
                    : 'General Subject Material (Entire Subject)';
                  const normType = normalizeMaterialType(mat.materialType);
                  const { Icon, tone } = getFileVisual(mat.fileType, normType);

                  return (
                    <tr key={mat.id}>
                      <td className="tm-col-material">
                        <div className="tm-mat-title-text" title={mat.title}>
                          {mat.title}
                        </div>
                        <div className="tm-mat-desc-text" title={mat.description}>
                          {mat.description}
                        </div>
                      </td>

                      <td className="tm-col-course">
                        <div className="tm-primary-text">{crs?.name || mat.courseId}</div>
                        <span className="tm-code-tag">{crs?.code || mat.courseId}</span>
                      </td>

                      <td className="tm-col-subject">
                        <div className="tm-primary-text" title={sub?.name || mat.subjectId}>
                          {sub?.name || mat.subjectId}
                        </div>
                        <span className="tm-sub-code">{sub?.code || '—'}</span>
                      </td>

                      <td className="tm-col-lecture">
                        {lec ? (
                          <>
                            <span className="tm-lec-pill">{lec.lectureNumber}</span>
                            <div className="tm-lec-title-text" title={lec.displayTitle}>
                              {lec.displayTitle}
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="tm-lec-pill">General Subject</span>
                            <div
                              className="tm-lec-title-text"
                              title="General Subject Material (Not Linked to Any Lecture)"
                            >
                              Entire subject resource
                            </div>
                          </>
                        )}
                      </td>

                      <td className="tm-col-type">
                        <span className="tm-type-pill">{normType}</span>
                      </td>

                      <td className="tm-col-file">
                        <div className="tm-file-row">
                          <span className={`tm-file-badge ${tone}`}>
                            <Icon size={15} />
                          </span>
                          <div className="tm-file-meta-col">
                            <span className="tm-file-name-ellipsis" title={mat.fileName}>
                              {mat.fileName}
                            </span>
                            <span className="tm-file-sub">
                              {mat.fileType} • {mat.fileSize}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="tm-col-date">
                        <span className="tm-date-text">{formatDate(mat.uploadedAt)}</span>
                      </td>

                      <td className="tm-col-status">
                        <StatusBadge status={mat.status || 'Published'} />
                      </td>

                      <td className="tm-col-actions">
                        {renderActions(mat, lectureLabel)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="tm-empty-cell">
                    No study materials match your current search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="tm-mobile-list">
          {pagedMaterials.length ? (
            pagedMaterials.map((mat) => {
              const sub = subjects.find((s) => s.id === mat.subjectId);
              const crs = courses.find(
                (c) => c.courseId === (mat.courseId || sub?.courseId)
              );
              const lec = mat.lectureId ? lectureInfoMap.get(mat.lectureId) : null;
              const lectureLabel = lec
                ? `${lec.lectureNumber} – ${lec.displayTitle}`
                : 'General Subject Material';
              const normType = normalizeMaterialType(mat.materialType);
              const { Icon, tone } = getFileVisual(mat.fileType, normType);

              return (
                <article key={mat.id} className="tm-mobile-card">
                  <div className="tm-mc-top">
                    <div className="tm-mc-badges">
                      <span className="tm-type-pill">{normType}</span>
                      <StatusBadge status={mat.status || 'Published'} />
                    </div>
                    <span className="tm-date-text">{formatDate(mat.uploadedAt)}</span>
                  </div>

                  <h4 className="tm-mat-title-text">{mat.title}</h4>
                  <p className="tm-mat-desc-text">{mat.description}</p>

                  <div className="tm-mc-meta">
                    <span>
                      <strong>Course:</strong> {crs?.name || mat.courseId} ({crs?.code || mat.courseId})
                    </span>
                    <span>
                      <strong>Subject:</strong> {sub?.code ? `${sub.code} – ` : ''}{sub?.name || mat.subjectId}
                    </span>
                    <span>
                      <strong>Lecture:</strong> {lectureLabel}
                    </span>
                  </div>

                  <div className="tm-file-row tm-mc-file">
                    <span className={`tm-file-badge ${tone}`}>
                      <Icon size={15} />
                    </span>
                    <div className="tm-file-meta-col">
                      <span className="tm-file-name-ellipsis" title={mat.fileName}>
                        {mat.fileName}
                      </span>
                      <span className="tm-file-sub">
                        {mat.fileType} • {mat.fileSize}
                      </span>
                    </div>
                  </div>

                  <div className="tm-mc-actions">
                    {renderActions(mat, lectureLabel)}
                  </div>
                </article>
              );
            })
          ) : (
            <div className="tm-empty-cell">
              No study materials match your current search or filters.
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        <div className="tm-pagination-bar">
          <div className="tm-page-left">
            <span className="tm-page-summary">
              {filteredMaterials.length === 0
                ? 'Showing 0 of 0 materials'
                : `Showing ${startIdx + 1}–${Math.min(
                  startIdx + pageSize,
                  filteredMaterials.length
                )} of ${filteredMaterials.length} materials`}
            </span>
            <label className="tm-pagesize-label">
              <span>Rows:</span>
              <select
                className="form-select tm-pagesize-select"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="tm-page-controls">
            <button
              type="button"
              className="tm-page-btn"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            {pageNumbers.map((n) => (
              <button
                key={n}
                type="button"
                className={`tm-page-num ${n === safePage ? 'is-active' : ''}`}
                onClick={() => setPage(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="tm-page-btn"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
