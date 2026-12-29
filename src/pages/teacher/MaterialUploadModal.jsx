/**
 * Upload / Edit Study Material Modal (Teacher Panel)
 *
 * Fields in exact required order:
 *   1. Select Course (assigned to teacher)
 *   2. Select Subject (dynamic for selected course)
 *   3. Select Lecture (dynamic for selected subject + live lecture detail card)
 *   4. Material Title
 *   5. Description
 *   6. Material Type (Lecture Notes, PDF Notes, Presentation, Reference Document,
 *                     Practice Questions, Code Files, Other)
 *   7. Upload File (drag-and-drop, replace/remove, validation, progress bar)
 *   8. Visibility (one or more assigned batches)
 *   9. Publish Status (Save as Draft / Publish Now)
 */
import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  FileText,
  RefreshCw,
  Trash2,
  UploadCloud,
  Users
} from 'lucide-react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { saveMediaBlob } from '../../services/videoMediaStore.js';
import { formatDate } from '../../utils/formatters.js';

export const MATERIAL_TYPES = [
  'Lecture Notes',
  'PDF Notes',
  'Presentation',
  'Reference Document',
  'Practice Questions',
  'Code Files',
  'Other'
];

export const ALLOWED_EXTENSIONS = {
  pdf: 'PDF',
  doc: 'DOC',
  docx: 'DOCX',
  ppt: 'PPT',
  pptx: 'PPTX',
  zip: 'ZIP',
  txt: 'TXT',
  md: 'MD',
  csv: 'CSV',
  xlsx: 'XLSX',
  xls: 'XLS',
  py: 'PY',
  js: 'JS',
  jsx: 'JSX',
  java: 'JAVA',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  json: 'JSON'
};

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB demo limit

export function normalizeMaterialType(raw) {
  const val = String(raw || '').trim();
  if (MATERIAL_TYPES.includes(val)) return val;
  const map = {
    Notes: 'Lecture Notes',
    PDF: 'PDF Notes',
    PPT: 'Presentation',
    'DOC/DOCX': 'Reference Document',
    'Reference Material': 'Reference Document'
  };
  return map[val] || 'Other';
}

export function buildSubjectLectureList(lectures = [], subjectId = '') {
  return lectures
    .filter((l) => l.subjectId === subjectId && l.status !== 'Cancelled')
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
    .map((lec, idx) => ({
      ...lec,
      lectureNumber: `Lecture ${String(idx + 1).padStart(2, '0')}`,
      displayTitle: lec.title || lec.topic || 'Untitled Lecture'
    }));
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '1 KB';
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function MaterialUploadModal({
  state,
  existing = null,
  onClose,
  onSave,
  showToast
}) {
  const fileInputRef = useRef(null);

  const initialCourseId =
    existing?.courseId ||
    state.subjects.find((s) => s.id === existing?.subjectId)?.courseId ||
    state.courses[0]?.courseId ||
    '';

  const initialSubjectId =
    existing?.subjectId ||
    state.subjects.find((s) => s.courseId === initialCourseId)?.id ||
    '';

  const initialLectures = buildSubjectLectureList(state.lectures || [], initialSubjectId);

  const [courseId, setCourseId] = useState(initialCourseId);
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [lectureId, setLectureId] = useState(
    existing?.lectureId || ''
  );
  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [materialType, setMaterialType] = useState(
    normalizeMaterialType(existing?.materialType)
  );
  const [selectedFile, setSelectedFile] = useState(null);
  const [removedExistingFile, setRemovedExistingFile] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState('');
  const [formError, setFormError] = useState('');
  const [selectedBatches, setSelectedBatches] = useState(() => {
    if (Array.isArray(existing?.batches) && existing.batches.length > 0) {
      return existing.batches;
    }
    const c = state.courses.find((crs) => crs.courseId === initialCourseId);
    return c?.batch ? [c.batch] : [];
  });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  const allAssignedBatches = useMemo(
    () => [...new Set((state.courses || []).map((c) => c.batch).filter(Boolean))],
    [state.courses]
  );

  const courseSubjects = useMemo(
    () => (state.subjects || []).filter((s) => s.courseId === courseId),
    [state.subjects, courseId]
  );

  const subjectLectures = useMemo(
    () => buildSubjectLectureList(state.lectures || [], subjectId),
    [state.lectures, subjectId]
  );

  const selectedLecture = useMemo(
    () => subjectLectures.find((l) => l.id === lectureId) || null,
    [subjectLectures, lectureId]
  );

  const handleCourseChange = (nextCourseId) => {
    setCourseId(nextCourseId);
    const nextCourse = state.courses.find((c) => c.courseId === nextCourseId);
    if (nextCourse?.batch) setSelectedBatches([nextCourse.batch]);
    const nextSub = state.subjects.find((s) => s.courseId === nextCourseId);
    const nextSubId = nextSub?.id || '';
    setSubjectId(nextSubId);
    setLectureId('');
    setFormError('');
  };

  const handleSubjectChange = (nextSubId) => {
    setSubjectId(nextSubId);
    setLectureId('');
    setFormError('');
  };

  const validateAndAttachFile = (file) => {
    setFileError('');
    if (!file) return;
    const ext = String(file.name || '').split('.').pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS[ext]) {
      setFileError(
        'Unsupported file type. Allowed: PDF, DOC, DOCX, PPT, PPTX, ZIP, TXT, MD, CSV, XLSX, PY, JS, JAVA, SQL, HTML, CSS.'
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError(
        `File is too large (${formatBytes(file.size)}). Maximum allowed size is 50 MB.`
      );
      return;
    }
    setSelectedFile(file);
    setRemovedExistingFile(false);
  };

  const toggleBatch = (batch) => {
    setSelectedBatches((prev) =>
      prev.includes(batch) ? prev.filter((b) => b !== batch) : [...prev, batch]
    );
  };

  const hasCurrentFile =
    Boolean(selectedFile) || (Boolean(existing?.fileName) && !removedExistingFile);

  const handleSubmit = async (targetStatus) => {
    setFormError('');
    if (!courseId || !subjectId) {
      setFormError('Please select both Course and Subject before uploading.');
      return;
    }
    if (!title.trim()) {
      setFormError('Please enter a Material Title.');
      return;
    }
    if (!hasCurrentFile) {
      setFileError('Please upload a study material file.');
      return;
    }
    if (selectedBatches.length === 0) {
      setFormError('Please select at least one batch under Visibility.');
      return;
    }

    const matId = existing?.id || TeacherERPService.generateId('MAT');
    let fileName = existing?.fileName || '';
    let fileType = existing?.fileType || 'PDF';
    let fileSize = existing?.fileSize || '0 KB';
    let mediaKey = existing?.mediaKey || null;
    let fileUrl = existing?.fileUrl || '';

    try {
      setSaving(true);
      if (selectedFile) {
        const ext = selectedFile.name.split('.').pop().toLowerCase();
        const key = `doc-${matId}`;
        setUploadProgress(10);
        await saveMediaBlob(
          key,
          selectedFile,
          { fileName: selectedFile.name, mimeType: selectedFile.type || 'application/octet-stream' },
          (pct) => setUploadProgress(pct)
        );
        mediaKey = key;
        fileUrl = '';
        fileName = selectedFile.name;
        fileType = ALLOWED_EXTENSIONS[ext] || ext.toUpperCase();
        fileSize = formatBytes(selectedFile.size);
        await new Promise((r) => setTimeout(r, 150));
      }

      const normalizedLectureId = lectureId ? lectureId : null;
      onSave({
        id: matId,
        courseId,
        subjectId,
        lectureId: normalizedLectureId,
        materialScope: normalizedLectureId ? 'lecture' : 'subject',
        title: title.trim(),
        description: description.trim(),
        materialType,
        fileName,
        fileType,
        fileSize,
        mediaKey,
        fileUrl,
        batches: selectedBatches,
        status: targetStatus,
        uploadedAt:
          existing?.uploadedAt ||
          state.todayDate ||
          new Date().toISOString().slice(0, 10)
      });
    } catch (err) {
      setFormError(err.message || 'Failed to upload study material.');
      showToast('error', err.message || 'Upload failed.');
    } finally {
      setSaving(false);
    }
  };

  const activeFileName = selectedFile
    ? selectedFile.name
    : !removedExistingFile
    ? existing?.fileName
    : '';
  const activeFileSize = selectedFile
    ? formatBytes(selectedFile.size)
    : !removedExistingFile
    ? existing?.fileSize
    : '';
  const activeFileExt = activeFileName
    ? activeFileName.split('.').pop().toUpperCase()
    : '';

  return (
    <form
      className="tm-upload-form"
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit('Published');
      }}
    >
      {formError && (
        <div className="tm-error-banner" role="alert">
          <AlertCircle size={16} />
          <span>{formError}</span>
        </div>
      )}

      {/* 1. Select Course | 2. Select Subject */}
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="um-course">
            1. Select Course <span className="tm-req">*</span>
          </label>
          <select
            id="um-course"
            className="form-select"
            value={courseId}
            required
            onChange={(e) => handleCourseChange(e.target.value)}
          >
            {state.courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name} ({c.batch})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="um-subject">
            2. Select Subject <span className="tm-req">*</span>
          </label>
          <select
            id="um-subject"
            className="form-select"
            value={subjectId}
            required
            disabled={courseSubjects.length === 0}
            onChange={(e) => handleSubjectChange(e.target.value)}
          >
            {courseSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Select Lecture (Optional) */}
        <div className="form-group is-full">
          <label className="form-label" htmlFor="um-lecture">
            3. Select Lecture{' '}
            <span style={{ color: '#5B6B82', fontWeight: 500, fontSize: '0.78rem' }}>
              (Optional)
            </span>
          </label>
          <select
            id="um-lecture"
            className="form-select"
            value={lectureId}
            onChange={(e) => setLectureId(e.target.value)}
          >
            <option value="">
              General Subject Material (Not Linked to Any Lecture)
            </option>
            {subjectLectures.map((lec) => (
              <option key={lec.id} value={lec.id}>
                {lec.lectureNumber} – {lec.displayTitle} ({formatDate(lec.date)})
              </option>
            ))}
          </select>

          {selectedLecture ? (
            <div className="tm-lecture-preview">
              <div className="tm-lp-title">
                <span className="tm-lp-num">{selectedLecture.lectureNumber}</span>
                <strong>{selectedLecture.displayTitle}</strong>
              </div>
              <div className="tm-lp-meta">
                <span>
                  <Calendar size={12} /> {formatDate(selectedLecture.date)}
                </span>
                <span>
                  <Clock size={12} /> {selectedLecture.time || 'Scheduled'}
                </span>
                <span className="badge badge-blue">
                  {selectedLecture.sessionType === 'live' ? 'Live Session' : 'Classroom'}
                </span>
                <span className="badge badge-slate">
                  Batch {selectedLecture.batch}
                </span>
              </div>
            </div>
          ) : (
            <div className="tm-lecture-preview">
              <div className="tm-lp-title">
                <span className="tm-lp-num">Subject Level</span>
                <strong>General Subject Material</strong>
              </div>
              <div className="tm-lp-meta">
                <span>
                  Applies to the entire selected subject and is not linked to any specific lecture.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 4. Material Title */}
        <div className="form-group is-full">
          <label className="form-label" htmlFor="um-title">
            4. Material Title <span className="tm-req">*</span>
          </label>
          <input
            id="um-title"
            className="form-input"
            value={title}
            required
            placeholder="e.g., Introduction to Data Analysis – Complete Notes"
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* 5. Description (Optional) */}
        <div className="form-group is-full">
          <label className="form-label" htmlFor="um-desc">
            5. Description{' '}
            <span style={{ color: '#5B6B82', fontWeight: 500, fontSize: '0.78rem' }}>
              (Optional)
            </span>
          </label>
          <textarea
            id="um-desc"
            className="form-textarea"
            rows={3}
            value={description}
            placeholder="Briefly explain what topics, examples, or exercises are covered..."
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* 6. Material Type */}
        <div className="form-group is-full">
          <label className="form-label" htmlFor="um-type">
            6. Material Type <span className="tm-req">*</span>
          </label>
          <select
            id="um-type"
            className="form-select"
            value={materialType}
            onChange={(e) => setMaterialType(e.target.value)}
          >
            {MATERIAL_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* 7. Upload File */}
        <div className="form-group is-full">
          <label className="form-label">
            7. Upload File <span className="tm-req">*</span>
          </label>

          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt,.md,.csv,.xlsx,.xls,.py,.js,.jsx,.java,.sql,.html,.css,.json"
            onChange={(e) => {
              validateAndAttachFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          {activeFileName ? (
            <div className="tm-selected-file">
              <div className="tm-sf-left">
                <div className="tm-sf-icon">
                  <FileText size={20} />
                </div>
                <div className="tm-sf-info">
                  <strong>{activeFileName}</strong>
                  <small>
                    {activeFileExt} • {activeFileSize}{' '}
                    {selectedFile ? '• Ready to upload' : '• Currently attached'}
                  </small>
                </div>
              </div>
              <div className="tm-sf-actions">
                <button
                  type="button"
                  className="btn btn-view btn-sm"
                  disabled={saving}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <RefreshCw size={13} /> Replace
                </button>
                <button
                  type="button"
                  className="btn btn-cancel btn-sm"
                  disabled={saving}
                  onClick={() => {
                    setSelectedFile(null);
                    setRemovedExistingFile(true);
                    setFileError('');
                  }}
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`tm-dropzone ${dragActive ? 'is-drag' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                validateAndAttachFile(e.dataTransfer.files?.[0]);
              }}
            >
              <UploadCloud size={28} color="#3478C8" />
              <p className="tm-dz-title">
                Click to choose a file or drag and drop here
              </p>
              <p className="tm-dz-sub">
                Supports PDF, DOC, DOCX, PPT, PPTX, ZIP, TXT, CSV, XLSX, PY, JS, JAVA (max 50 MB)
              </p>
            </div>
          )}

          {fileError && (
            <small className="tm-field-error" role="alert">
              {fileError}
            </small>
          )}
        </div>

        {/* 8. Visibility (Batch selection) */}
        <div className="form-group is-full">
          <span className="form-label">
            8. Visibility — Share With Batches <span className="tm-req">*</span>
          </span>
          <div className="tm-batch-checks">
            {allAssignedBatches.map((batch) => {
              const checked = selectedBatches.includes(batch);
              return (
                <label
                  key={batch}
                  className={`tm-batch-check ${checked ? 'is-checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleBatch(batch)}
                  />
                  <Users size={13} />
                  <span>All students in Batch {batch}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Upload Progress */}
      {saving && (
        <div className="tm-upload-progress">
          <div className="tm-up-row">
            <span>
              {uploadProgress < 100
                ? 'Uploading file to local media storage...'
                : 'Finalizing lecture association...'}
            </span>
            <strong>{uploadProgress}%</strong>
          </div>
          <div className="tm-up-track">
            <div
              className="tm-up-fill"
              style={{ width: `${Math.max(10, uploadProgress)}%` }}
            />
          </div>
        </div>
      )}

      {/* 9. Publish Status Actions */}
      <div className="tm-form-footer">
        <div className="tm-footer-left">
          <span className="tm-status-hint">9. Publish Status</span>
        </div>
        <div className="tm-footer-actions">
          <button
            type="button"
            className="btn btn-cancel"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-edit"
            disabled={saving}
            onClick={() => handleSubmit('Draft')}
          >
            Save as Draft
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
          >
            <UploadCloud size={15} />
            {saving ? 'Uploading...' : existing ? 'Update & Publish' : 'Publish Now'}
          </button>
        </div>
      </div>
    </form>
  );
}
