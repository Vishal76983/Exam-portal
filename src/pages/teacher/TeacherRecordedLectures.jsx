/**
 * Recorded Lectures Management (Teacher Panel Tab)
 *
 * Supports uploading MP4/WebM recorded lectures (stored locally in IndexedDB
 * for demo mode), optional thumbnails, video preview, metadata editing,
 * publish/unpublish toggling, deletion, and linking uploaded recordings to
 * completed live sessions (`isLiveRecording: true`).
 */
import { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Radio, Trash2, UploadCloud } from 'lucide-react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import {
  SAMPLE_DEMO_VIDEO_URL,
  deleteMediaBlob,
  getMediaBlobUrl,
  readVideoDurationFromFile,
  saveMediaBlob,
  validateVideoFile
} from '../../services/videoMediaStore.js';
import {
  formatSecondsToDurationLabel,
  parseDurationToSeconds
} from '../../utils/sessionHelpers.js';
import { formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export function VideoPreviewModal({ lecture, onClose }) {
  const [resolvedUrl, setResolvedUrl] = useState(
    lecture?.videoSource === 'sample' || !lecture?.mediaKey
      ? lecture?.videoUrl || SAMPLE_DEMO_VIDEO_URL
      : ''
  );
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadUrl() {
      if (lecture?.mediaKey) {
        const blobUrl = await getMediaBlobUrl(lecture.mediaKey);
        if (!active) return;
        if (blobUrl) {
          setResolvedUrl(blobUrl);
        } else if (lecture.videoUrl) {
          setResolvedUrl(lecture.videoUrl);
        } else {
          setLoadError(
            'Local video file is not available in this browser session. Please re-upload the MP4/WebM file.'
          );
        }
      } else {
        setResolvedUrl(lecture?.videoUrl || SAMPLE_DEMO_VIDEO_URL);
      }
    }
    loadUrl();
    return () => {
      active = false;
    };
  }, [lecture]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div
        style={{
          background: '#0F172A',
          borderRadius: '10px',
          overflow: 'hidden',
          aspectRatio: '16 / 9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {loadError ? (
          <p style={{ color: '#F8FAFC', padding: '20px', textAlign: 'center', fontSize: '0.88rem' }}>
            {loadError}
          </p>
        ) : resolvedUrl ? (
          <video
            src={resolvedUrl}
            poster={lecture?.thumbnailUrl || undefined}
            controls
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        ) : (
          <p style={{ color: '#CBD5E1', fontSize: '0.86rem' }}>Loading preview...</p>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        <StatusBadge status={lecture?.status || 'Draft'} />
        {lecture?.isLiveRecording && (
          <span className="badge badge-blue">Recorded Live Session</span>
        )}
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {lecture?.chapter} • {lecture?.unit || 'Unit 1'} • Duration: {lecture?.durationLabel || '00:30'}
        </span>
      </div>

      {lecture?.description && (
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-main)' }}>
          {lecture.description}
        </p>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close Preview
        </button>
      </div>
    </div>
  );
}

export function UploadRecordedLectureModal({
  state,
  existing = null,
  linkedLiveSession = null,
  onClose,
  onSave,
  showToast
}) {
  const initialCourseId =
    existing?.courseId ||
    linkedLiveSession?.courseId ||
    state.courses[0]?.courseId ||
    '';
  const initialSubjects = state.subjects.filter(
    (s) => s.courseId === initialCourseId
  );

  const [title, setTitle] = useState(
    existing?.title ||
      (linkedLiveSession ? `${linkedLiveSession.title} (Recording)` : '')
  );
  const [courseId, setCourseId] = useState(initialCourseId);
  const [subjectId, setSubjectId] = useState(
    existing?.subjectId ||
      linkedLiveSession?.subjectId ||
      initialSubjects[0]?.id ||
      ''
  );
  const [chapter, setChapter] = useState(
    existing?.chapter ||
      (linkedLiveSession ? 'Recorded Live Sessions' : 'Chapter 1: Foundations')
  );
  const [unit, setUnit] = useState(existing?.unit || 'Unit 1');
  const [description, setDescription] = useState(
    existing?.description || linkedLiveSession?.description || ''
  );
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrlInput, setVideoUrlInput] = useState(
    existing?.videoUrl || ''
  );
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState(
    existing?.thumbnailUrl || ''
  );
  const [durationLabel, setDurationLabel] = useState(
    existing?.durationLabel || '00:30'
  );
  const [uploadDate, setUploadDate] = useState(
    existing?.uploadedAt || state.todayDate || new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState(existing?.status || 'Published');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const activeCourse = state.courses.find((c) => c.courseId === courseId);
  const courseSubjects = state.subjects.filter((s) => s.courseId === courseId);

  const handleVideoChange = async (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setVideoFile(null);
      return;
    }
    const err = validateVideoFile(file);
    if (err) {
      showToast('error', err);
      e.target.value = '';
      setVideoFile(null);
      return;
    }
    setVideoFile(file);
    const secs = await readVideoDurationFromFile(file);
    if (secs > 0) {
      setDurationLabel(formatSecondsToDurationLabel(secs));
    }
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Please select a valid image file (PNG/JPG/WebP) for the thumbnail.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setThumbnailDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const sub = state.subjects.find((s) => s.id === subjectId);
    if (!sub) {
      showToast('error', 'Please select a valid subject.');
      return;
    }
    if (!title.trim()) {
      showToast('error', 'Please enter a lecture title.');
      return;
    }
    if (!existing && !videoFile && !videoUrlInput.trim()) {
      showToast('error', 'Please upload an MP4/WebM video file or enter a valid video URL.');
      return;
    }

    const lectureId = existing?.id || TeacherERPService.generateId('RLC');
    let mediaKey = existing?.mediaKey || null;
    let videoSource = existing?.videoSource || 'sample';
    let finalVideoUrl = videoUrlInput.trim() || existing?.videoUrl || SAMPLE_DEMO_VIDEO_URL;
    let fileName = existing?.fileName || '';
    let mimeType = existing?.mimeType || 'video/mp4';

    try {
      setUploading(true);
      if (videoFile) {
        const key = `media-${lectureId}`;
        setUploadProgress(5);
        const saved = await saveMediaBlob(
          key,
          videoFile,
          { fileName: videoFile.name, mimeType: videoFile.type },
          (pct) => setUploadProgress(pct)
        );
        mediaKey = saved.key;
        videoSource = 'upload';
        finalVideoUrl = '';
        fileName = saved.fileName;
        mimeType = saved.mimeType;
        // Brief visible Processing state before final visibility status
        await new Promise((r) => setTimeout(r, 180));
      } else if (videoUrlInput.trim()) {
        videoSource =
          videoUrlInput.trim() === SAMPLE_DEMO_VIDEO_URL ? 'sample' : 'url';
        finalVideoUrl = videoUrlInput.trim();
        mediaKey = null;
      }

      const durationSeconds = parseDurationToSeconds(durationLabel);
      onSave({
        id: lectureId,
        title: title.trim(),
        courseId: sub.courseId,
        subjectId: sub.id,
        batch: sub.batch,
        assignedTeacherId: state.teacher.erpId,
        assignedTeacherName: state.teacher.name,
        chapter: chapter.trim() || 'General',
        unit: unit.trim() || 'Unit 1',
        description: description.trim(),
        videoSource,
        videoUrl: finalVideoUrl,
        mediaKey,
        fileName: fileName || 'streamline_demo_lecture.mp4',
        mimeType,
        thumbnailUrl: thumbnailDataUrl,
        durationSeconds,
        durationLabel: formatSecondsToDurationLabel(durationSeconds),
        uploadedAt: uploadDate,
        status,
        isLiveRecording: Boolean(linkedLiveSession || existing?.isLiveRecording),
        linkedLiveSessionId:
          linkedLiveSession?.id || existing?.linkedLiveSessionId || null
      });
    } catch (err) {
      showToast('error', err.message || 'Failed to upload video file.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {linkedLiveSession && (
        <div className="role-banner" style={{ marginBottom: '12px' }}>
          <strong>Linking recording to Live Session:</strong> {linkedLiveSession.title} ({formatDate(linkedLiveSession.date)} • Batch {linkedLiveSession.batch})
        </div>
      )}

      <div
        style={{
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          background: 'var(--bg-soft, #F3F6FB)',
          border: '1px solid #E2E8F0',
          borderRadius: '8px',
          padding: '8px 12px',
          marginBottom: '14px'
        }}
      >
        <strong>Demo Storage Mode:</strong> Uploaded MP4/WebM files are stored locally in this browser (IndexedDB, up to 150 MB) and play immediately in both Teacher Preview and Student Video Lectures.
      </div>

      <div className="form-grid">
        <div className="form-group is-full">
          <label className="form-label" htmlFor="rl-title">
            Lecture Title
          </label>
          <input
            id="rl-title"
            className="form-input"
            value={title}
            required
            placeholder="e.g., Java – JVM Architecture and OOP Principles"
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-course">
            Course
          </label>
          <select
            id="rl-course"
            className="form-select"
            value={courseId}
            required
            onChange={(e) => {
              const nextCourse = e.target.value;
              setCourseId(nextCourse);
              const first = state.subjects.find((s) => s.courseId === nextCourse);
              setSubjectId(first?.id || '');
            }}
          >
            {state.courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name} ({c.batch})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-subject">
            Subject
          </label>
          <select
            id="rl-subject"
            className="form-select"
            value={subjectId}
            required
            onChange={(e) => setSubjectId(e.target.value)}
          >
            {courseSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-batch">
            Assigned Batch
          </label>
          <input
            id="rl-batch"
            className="form-input"
            value={activeCourse?.batch || ''}
            readOnly
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-chapter">
            Chapter / Unit Title
          </label>
          <input
            id="rl-chapter"
            className="form-input"
            value={chapter}
            placeholder="e.g., Chapter 1: JVM Internals"
            onChange={(e) => setChapter(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-unit">
            Unit Label
          </label>
          <input
            id="rl-unit"
            className="form-input"
            value={unit}
            placeholder="e.g., Unit 1"
            onChange={(e) => setUnit(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-duration">
            Video Duration (MM:SS)
          </label>
          <input
            id="rl-duration"
            className="form-input"
            value={durationLabel}
            placeholder="00:30"
            onChange={(e) => setDurationLabel(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-date">
            Upload Date
          </label>
          <input
            id="rl-date"
            type="date"
            className="form-input"
            value={uploadDate}
            required
            onChange={(e) => setUploadDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-status">
            Visibility / Publication Status
          </label>
          <select
            id="rl-status"
            className="form-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="Draft">Draft (Hidden from Students)</option>
            <option value="Uploaded">Uploaded</option>
            <option value="Processing">Processing</option>
            <option value="Published">Published (Visible to Students)</option>
          </select>
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="rl-desc">
            Lecture Description
          </label>
          <textarea
            id="rl-desc"
            className="form-textarea"
            value={description}
            placeholder="Summarize key concepts, topics, and takeaways..."
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-group is-full">
          <label className="form-label" htmlFor="rl-file">
            Video File Upload (MP4 / WebM)
          </label>
          <input
            id="rl-file"
            type="file"
            className="form-input"
            accept="video/mp4,video/webm,.mp4,.webm"
            onChange={handleVideoChange}
          />
          {videoFile ? (
            <small style={{ color: '#047857', fontWeight: 600 }}>
              Selected: {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(2)} MB)
            </small>
          ) : existing?.fileName ? (
            <small style={{ color: 'var(--text-muted)' }}>
              Current file: {existing.fileName}
            </small>
          ) : (
            <small style={{ color: 'var(--text-muted)' }}>
              Or enter/use the local demo sample video URL below.
            </small>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-url">
            Video Stream URL (Optional Fallback)
          </label>
          <input
            id="rl-url"
            className="form-input"
            value={videoUrlInput}
            placeholder={SAMPLE_DEMO_VIDEO_URL}
            onChange={(e) => setVideoUrlInput(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="rl-thumb">
            Thumbnail Image (Optional)
          </label>
          <input
            id="rl-thumb"
            type="file"
            className="form-input"
            accept="image/*"
            onChange={handleThumbnailChange}
          />
        </div>
      </div>

      {uploading && (
        <div style={{ margin: '12px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
            <span>
              {uploadProgress < 100
                ? 'Uploading video to local media store...'
                : 'Processing metadata...'}
            </span>
            <strong>{uploadProgress}%</strong>
          </div>
          <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${uploadProgress}%`,
                height: '100%',
                background: '#3478C8',
                transition: 'width 180ms ease'
              }}
            />
          </div>
        </div>
      )}

      <div className="modal-footer">
        <button
          type="button"
          className="btn btn-cancel"
          disabled={uploading}
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-edit"
          disabled={uploading}
          onClick={() => setVideoUrlInput(SAMPLE_DEMO_VIDEO_URL)}
        >
          Use Sample MP4
        </button>
        <button type="submit" className="btn btn-primary" disabled={uploading}>
          <UploadCloud size={15} />
          {uploading
            ? 'Uploading...'
            : existing
            ? 'Save Lecture'
            : linkedLiveSession
            ? 'Upload & Link Recording'
            : 'Upload Recorded Lecture'}
        </button>
      </div>
    </form>
  );
}

export default function TeacherRecordedLectures({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const records = useMemo(() => {
    const teacherId = state.teacher?.erpId;
    return (state.recordedLectures || [])
      .filter((r) => !r.assignedTeacherId || r.assignedTeacherId === teacherId)
      .filter((r) => courseFilter === 'ALL' || r.courseId === courseFilter)
      .filter((r) => statusFilter === 'ALL' || r.status === statusFilter)
      .filter((r) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          String(r.title || '').toLowerCase().includes(q) ||
          String(r.chapter || '').toLowerCase().includes(q) ||
          String(r.unit || '').toLowerCase().includes(q) ||
          String(r.batch || '').toLowerCase().includes(q)
        );
      });
  }, [state.recordedLectures, state.teacher?.erpId, courseFilter, statusFilter, search]);

  const handleOpenUpload = (existing = null) => {
    openModal({
      title: existing ? 'Edit Recorded Lecture' : 'Upload Recorded Lecture',
      wide: true,
      render: (close) => (
        <UploadRecordedLectureModal
          state={state}
          existing={existing}
          onClose={close}
          showToast={showToast}
          onSave={(payload) => {
            mutateState((draft) => {
              draft.recordedLectures = draft.recordedLectures || [];
              const idx = draft.recordedLectures.findIndex((r) => r.id === payload.id);
              if (idx >= 0) {
                draft.recordedLectures[idx] = payload;
              } else {
                draft.recordedLectures.unshift(payload);
              }
              if (payload.linkedLiveSessionId) {
                const live = (draft.lectures || []).find(
                  (l) => l.id === payload.linkedLiveSessionId
                );
                if (live) {
                  live.recordingId = payload.id;
                  live.recordingStatus = payload.status;
                }
              }
            });
            close();
            showToast(
              'success',
              payload.status === 'Published'
                ? 'Recorded lecture published to Student Video Lectures.'
                : `Recorded lecture saved as ${payload.status}.`
            );
          }}
        />
      )
    });
  };

  const handlePreview = (lecture) => {
    openModal({
      title: lecture.title,
      wide: true,
      render: (close) => <VideoPreviewModal lecture={lecture} onClose={close} />
    });
  };

  const handleTogglePublish = (lecture) => {
    const nextStatus = lecture.status === 'Published' ? 'Draft' : 'Published';
    mutateState((draft) => {
      const target = (draft.recordedLectures || []).find((r) => r.id === lecture.id);
      if (target) target.status = nextStatus;
      if (lecture.linkedLiveSessionId) {
        const live = (draft.lectures || []).find(
          (l) => l.id === lecture.linkedLiveSessionId
        );
        if (live) live.recordingStatus = nextStatus;
      }
    });
    showToast(
      'success',
      nextStatus === 'Published'
        ? 'Lecture published to Student Video Lectures.'
        : 'Lecture unpublished and hidden from students.'
    );
  };

  return (
    <article className="panel-card">
      <div className="section-header-row" style={{ marginBottom: '14px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Recorded Lectures</h3>
          <small style={{ color: 'var(--text-muted)' }}>
            Upload MP4/WebM lectures and live-session recordings. Published lectures automatically appear in Student Video Lectures.
          </small>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => handleOpenUpload(null)}
        >
          <UploadCloud size={15} />
          Upload Recorded Lecture
        </button>
      </div>

      <div className="filter-bar">
        <input
          type="search"
          className="form-input"
          placeholder="Search by title, chapter, unit or batch..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="ALL">All Assigned Courses</option>
          {state.courses.map((c) => (
            <option key={c.courseId} value={c.courseId}>
              {c.name} ({c.batch})
            </option>
          ))}
        </select>
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
          <option value="Uploaded">Uploaded</option>
          <option value="Processing">Processing</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Lecture Title</th>
              <th>Course &amp; Subject</th>
              <th>Chapter / Unit</th>
              <th>Duration &amp; Date</th>
              <th>Status</th>
              <th className="table-actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.length ? (
              records.map((lec) => {
                const sub = state.subjects.find((s) => s.id === lec.subjectId);
                const crs = state.courses.find((c) => c.courseId === lec.courseId);
                return (
                  <tr key={lec.id}>
                    <td>
                      <strong>{lec.title}</strong>
                      {lec.isLiveRecording && (
                        <div style={{ marginTop: '4px' }}>
                          <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Radio size={11} /> Recorded Live Session
                          </span>
                        </div>
                      )}
                      {lec.fileName && (
                        <div>
                          <small style={{ color: 'var(--text-muted)' }}>{lec.fileName}</small>
                        </div>
                      )}
                    </td>
                    <td>
                      <strong>{crs?.name || lec.courseId}</strong>
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {sub ? `${sub.code} – ${sub.name}` : ''} • Batch {lec.batch}
                      </small>
                    </td>
                    <td>
                      {lec.chapter}
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>{lec.unit}</small>
                    </td>
                    <td>
                      <strong>{lec.durationLabel || '00:30'}</strong>
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {formatDate(lec.uploadedAt)}
                      </small>
                    </td>
                    <td>
                      <StatusBadge status={lec.status} />
                    </td>
                    <td className="table-actions-col">
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn btn-edit btn-sm"
                          onClick={() => handlePreview(lec)}
                        >
                          <Eye size={13} /> Preview
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleTogglePublish(lec)}
                        >
                          {lec.status === 'Published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-edit btn-sm"
                          onClick={() => handleOpenUpload(lec)}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-cancel btn-sm"
                          onClick={() =>
                            confirmAction({
                              title: 'Delete Recorded Lecture',
                              message: `Delete "${lec.title}" permanently?`,
                              confirmLabel: 'Delete',
                              confirmVariant: 'btn-danger',
                              onConfirm: () => {
                                if (lec.mediaKey) deleteMediaBlob(lec.mediaKey);
                                mutateState((draft) => {
                                  draft.recordedLectures = (draft.recordedLectures || []).filter(
                                    (r) => r.id !== lec.id
                                  );
                                  if (lec.linkedLiveSessionId) {
                                    const live = (draft.lectures || []).find(
                                      (l) => l.id === lec.linkedLiveSessionId
                                    );
                                    if (live) {
                                      live.recordingId = null;
                                      live.recordingStatus = 'None';
                                    }
                                  }
                                });
                                showToast('info', 'Recorded lecture deleted.');
                              }
                            })
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="empty-state">
                  No recorded lectures match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </article>
  );
}
