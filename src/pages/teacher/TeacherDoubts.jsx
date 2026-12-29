/**
 * Doubt Resolution Module (Teacher Panel)
 *
 * Connected directly to the Student Panel's Academic Doubt Portal via
 * `doubtSyncService.js`. Features:
 *   - 5 KPI summary cards (Total, Pending, In Progress, Answered, Closed)
 *   - Status tabs (All, Pending, In Progress, Answered, Closed)
 *   - Search + Course, Subject, Status & Submission Date filters
 *   - Interactive doubt list cards scoped strictly to teacher's assigned courses
 *   - Full Conversation view with multi-reply thread, optional file attachment
 *     (PDF/image/document via IndexedDB), auto status updates (Pending -> In Progress
 *     on open, -> Answered on reply), Close Doubt action, and live Student notifications.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  MessageCircle,
  MessageCircleQuestion,
  Paperclip,
  RotateCcw,
  Search,
  Send,
  User,
  X
} from 'lucide-react';
import {
  DOUBTS_STORAGE_KEY,
  closeDoubtConversation,
  getDoubtsForTeacher,
  markDoubtInProgress,
  teacherReplyToDoubt
} from '../../services/doubtSyncService.js';
import {
  getMediaBlobUrl,
  saveMediaBlob
} from '../../services/videoMediaStore.js';
import { formatDate } from '../../utils/formatters.js';

const STATUS_TABS = ['All', 'Pending', 'In Progress', 'Answered', 'Closed'];
const ALLOWED_ATTACHMENT_EXTS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'doc',
  'docx',
  'txt'
]);
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

function formatDateTimeLabel(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function getDoubtBadgeClass(status) {
  if (status === 'Answered') return 'badge badge-green';
  if (status === 'In Progress') return 'badge badge-blue';
  if (status === 'Closed') return 'badge badge-slate';
  return 'badge badge-amber';
}

function AttachmentLink({ fileName, mediaKey }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      if (!mediaKey) return;
      const resolved = await getMediaBlobUrl(mediaKey);
      if (active && resolved) setUrl(resolved);
    }
    load();
    return () => {
      active = false;
    };
  }, [mediaKey]);

  if (!fileName) return null;
  if (url) {
    return (
      <a
        href={url}
        download={fileName}
        className="td-attachment-chip is-link"
        title={`Download ${fileName}`}
      >
        <Paperclip size={12} />
        <span>{fileName}</span>
        <Download size={12} />
      </a>
    );
  }
  return (
    <span className="td-attachment-chip">
      <Paperclip size={12} />
      <span>{fileName}</span>
    </span>
  );
}

export default function TeacherDoubts({
  state,
  initialDoubtId = null,
  onClearInitialDoubt,
  confirmAction,
  showToast
}) {
  const teacher = state.teacher;
  const teacherId = teacher?.erpId;
  const fileInputRef = useRef(null);

  const [doubts, setDoubts] = useState(() =>
    getDoubtsForTeacher(teacherId, state)
  );
  const [statusTab, setStatusTab] = useState('All');
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [activeDoubtId, setActiveDoubtId] = useState(initialDoubtId || null);

  const [replyText, setReplyText] = useState('');
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [replyError, setReplyError] = useState('');
  const [sending, setSending] = useState(false);

  const reloadDoubts = () => {
    setDoubts(getDoubtsForTeacher(teacherId, state));
  };

  useEffect(() => {
    reloadDoubts();
    const onStorage = (e) => {
      if (!e.key || e.key === DOUBTS_STORAGE_KEY) {
        reloadDoubts();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [teacherId]);

  useEffect(() => {
    if (initialDoubtId) {
      setActiveDoubtId(initialDoubtId);
      if (onClearInitialDoubt) onClearInitialDoubt();
    }
  }, [initialDoubtId]);

  const activeDoubt = useMemo(
    () => doubts.find((d) => d.id === activeDoubtId) || null,
    [doubts, activeDoubtId]
  );

  const summary = useMemo(
    () => ({
      total: doubts.length,
      pending: doubts.filter((d) => d.status === 'Pending').length,
      inProgress: doubts.filter((d) => d.status === 'In Progress').length,
      answered: doubts.filter((d) => d.status === 'Answered').length,
      closed: doubts.filter((d) => d.status === 'Closed').length
    }),
    [doubts]
  );

  const availableSubjects = useMemo(() => {
    const map = new Map();
    doubts
      .filter((d) => courseFilter === 'ALL' || d.erpCourseId === courseFilter)
      .forEach((d) => {
        if (d.subjectName && !map.has(d.subjectName)) {
          map.set(d.subjectName, d.subjectName);
        }
      });
    return Array.from(map.values());
  }, [doubts, courseFilter]);

  const filteredDoubts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doubts.filter((d) => {
      if (statusTab !== 'All' && d.status !== statusTab) return false;
      if (courseFilter !== 'ALL' && d.erpCourseId !== courseFilter) return false;
      if (subjectFilter !== 'ALL' && d.subjectName !== subjectFilter) return false;
      if (dateFilter && String(d.createdAt || '').slice(0, 10) !== dateFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(d.title || '').toLowerCase().includes(q) ||
        String(d.referenceNo || '').toLowerCase().includes(q) ||
        String(d.studentName || '').toLowerCase().includes(q) ||
        String(d.studentId || '').toLowerCase().includes(q)
      );
    });
  }, [doubts, statusTab, courseFilter, subjectFilter, dateFilter, search]);

  const hasFilters =
    Boolean(search.trim()) ||
    courseFilter !== 'ALL' ||
    subjectFilter !== 'ALL' ||
    Boolean(dateFilter) ||
    statusTab !== 'All';

  const resetFilters = () => {
    setSearch('');
    setCourseFilter('ALL');
    setSubjectFilter('ALL');
    setDateFilter('');
    setStatusTab('All');
  };

  const handleOpenConversation = (doubt) => {
    setActiveDoubtId(doubt.id);
    setReplyText('');
    setAttachmentFile(null);
    setReplyError('');
    if (doubt.status === 'Pending') {
      try {
        markDoubtInProgress(doubt.id, teacherId);
        reloadDoubts();
        showToast('info', `Doubt #${doubt.referenceNo} moved to In Progress.`);
      } catch (err) {
        showToast('error', err.message);
      }
    }
  };

  const handleAttachmentChange = (e) => {
    setReplyError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = String(file.name || '').split('.').pop().toLowerCase();
    if (!ALLOWED_ATTACHMENT_EXTS.has(ext)) {
      setReplyError(
        'Unsupported attachment. Allowed: PDF, PNG, JPG, JPEG, WebP, DOC, DOCX, TXT.'
      );
      return;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setReplyError('Attachment exceeds the 10 MB limit.');
      return;
    }
    setAttachmentFile(file);
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeDoubt) return;
    setReplyError('');
    if (!replyText.trim() && !attachmentFile) {
      setReplyError('Please type an answer or attach a supporting file.');
      return;
    }

    try {
      setSending(true);
      let attachmentMediaKey = null;
      let attachmentName = null;
      if (attachmentFile) {
        attachmentMediaKey = `dbt-att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        attachmentName = attachmentFile.name;
        await saveMediaBlob(attachmentMediaKey, attachmentFile, {
          fileName: attachmentFile.name,
          mimeType: attachmentFile.type || 'application/octet-stream'
        });
      }

      teacherReplyToDoubt({
        doubtId: activeDoubt.id,
        teacher,
        body: replyText,
        attachmentName,
        attachmentMediaKey
      });
      reloadDoubts();
      setReplyText('');
      setAttachmentFile(null);
      showToast('success', 'Reply sent and student notified.');
    } catch (err) {
      setReplyError(err.message || 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const handleCloseDoubt = (doubt) => {
    confirmAction({
      title: 'Close Doubt Conversation',
      message: `Mark doubt #${doubt.referenceNo} ("${doubt.title}") as resolved and closed? The student can still reopen it by sending a follow-up message.`,
      confirmLabel: 'Close Doubt',
      confirmVariant: 'btn-primary',
      onConfirm: () => {
        try {
          closeDoubtConversation({ doubtId: doubt.id, teacher });
          reloadDoubts();
          showToast('success', `Doubt #${doubt.referenceNo} closed.`);
        } catch (err) {
          showToast('error', err.message);
        }
      }
    });
  };

  // Detailed Conversation View
  if (activeDoubt) {
    return (
      <div className="td-page">
        <div className="td-conv-topbar">
          <button
            type="button"
            className="td-back-btn"
            onClick={() => setActiveDoubtId(null)}
          >
            <ArrowLeft size={16} /> Back to Doubts
          </button>

          <div className="td-conv-top-actions">
            <span className={getDoubtBadgeClass(activeDoubt.status)}>
              {activeDoubt.status}
            </span>
            {activeDoubt.status !== 'Closed' && (
              <button
                type="button"
                className="btn btn-view btn-sm"
                onClick={() => handleCloseDoubt(activeDoubt)}
              >
                <CheckCircle2 size={14} /> Mark as Closed
              </button>
            )}
          </div>
        </div>

        <article className="td-conv-card">
          <div className="td-conv-header">
            <div className="td-conv-head-main">
              <span className="td-ref-pill">#{activeDoubt.referenceNo}</span>
              <h2 className="td-conv-title">{activeDoubt.title}</h2>
              <div className="td-conv-meta">
                <span>
                  <User size={13} /> <strong>{activeDoubt.studentName}</strong> ({activeDoubt.studentId})
                </span>
                <span>
                  <BookOpen size={13} /> {activeDoubt.courseName} • {activeDoubt.subjectName}
                </span>
                {activeDoubt.lectureTitle && (
                  <span>
                    <MessageCircle size={13} /> {activeDoubt.lectureTitle}
                  </span>
                )}
                <span>
                  <Calendar size={13} /> {formatDateTimeLabel(activeDoubt.createdAt)}
                </span>
              </div>
              {activeDoubt.attachmentName && (
                <div style={{ marginTop: '8px' }}>
                  <AttachmentLink
                    fileName={activeDoubt.attachmentName}
                    mediaKey={activeDoubt.attachmentMediaKey}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="td-thread">
            {(activeDoubt.messages || []).map((msg) => {
              const isTeacher = msg.senderRole === 'INSTRUCTOR';
              return (
                <div
                  key={msg.id}
                  className={`td-msg-row ${isTeacher ? 'is-teacher' : 'is-student'}`}
                >
                  <div className={`td-msg-bubble ${isTeacher ? 'is-teacher' : 'is-student'}`}>
                    <div className="td-msg-meta">
                      <strong>{msg.senderName}</strong>
                      <span className="td-msg-role">
                        {isTeacher ? 'Faculty' : 'Student'}
                      </span>
                      <span className="td-msg-time">
                        {formatDateTimeLabel(msg.timestamp)}
                      </span>
                    </div>
                    <p className="td-msg-body">{msg.body}</p>
                    {msg.attachmentName && (
                      <AttachmentLink
                        fileName={msg.attachmentName}
                        mediaKey={msg.attachmentMediaKey}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form className="td-reply-box" onSubmit={handleSendReply}>
            {activeDoubt.status === 'Closed' && (
              <div className="td-closed-note">
                <Lock size={14} />
                <span>
                  This doubt is closed. Sending a new reply will update the status to Answered and notify the student.
                </span>
              </div>
            )}

            {replyError && (
              <div className="tm-error-banner" role="alert">
                <span>{replyError}</span>
              </div>
            )}

            <textarea
              className="form-textarea td-reply-textarea"
              rows={3}
              placeholder="Write your detailed clarification or answer..."
              value={replyText}
              disabled={sending}
              onChange={(e) => setReplyText(e.target.value)}
            />

            <input
              ref={fileInputRef}
              type="file"
              style={{ display: 'none' }}
              accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt"
              onChange={handleAttachmentChange}
            />

            <div className="td-reply-footer">
              <div className="td-reply-attach">
                <button
                  type="button"
                  className="btn btn-view btn-sm"
                  disabled={sending}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip size={14} /> Attach File
                </button>
                {attachmentFile && (
                  <span className="td-attachment-chip">
                    <Paperclip size={12} />
                    <span>{attachmentFile.name}</span>
                    <button
                      type="button"
                      className="td-chip-remove"
                      aria-label="Remove attachment"
                      onClick={() => setAttachmentFile(null)}
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}
              </div>

              <button type="submit" className="btn btn-primary" disabled={sending}>
                <Send size={14} />
                {sending ? 'Sending...' : 'Send Reply'}
              </button>
            </div>
          </form>
        </article>
      </div>
    );
  }

  return (
    <div className="td-page">
      {/* Header */}
      <section className="td-header-card">
        <div>
          <h2 className="td-page-title">Doubt Resolution</h2>
          <p className="td-page-subtitle">
            Review and respond to student questions routed from your assigned courses and subjects.
          </p>
        </div>
        <span className="badge badge-blue">{doubts.length} Assigned Tickets</span>
      </section>

      {/* 5 Summary KPI Cards */}
      <section className="td-kpi-grid" aria-label="Doubt resolution summary">
        <div className="td-kpi-card">
          <div>
            <p className="td-kpi-label">Total Doubts</p>
            <p className="td-kpi-val">{summary.total}</p>
          </div>
          <span className="td-kpi-icon">
            <MessageCircleQuestion size={18} />
          </span>
        </div>

        <div className="td-kpi-card">
          <div>
            <p className="td-kpi-label">Pending Doubts</p>
            <p className="td-kpi-val">{summary.pending}</p>
          </div>
          <span className="td-kpi-icon is-amber">
            <Clock size={18} />
          </span>
        </div>

        <div className="td-kpi-card">
          <div>
            <p className="td-kpi-label">In Progress</p>
            <p className="td-kpi-val">{summary.inProgress}</p>
          </div>
          <span className="td-kpi-icon">
            <MessageCircle size={18} />
          </span>
        </div>

        <div className="td-kpi-card">
          <div>
            <p className="td-kpi-label">Answered</p>
            <p className="td-kpi-val">{summary.answered}</p>
          </div>
          <span className="td-kpi-icon is-green">
            <CheckCircle2 size={18} />
          </span>
        </div>

        <div className="td-kpi-card">
          <div>
            <p className="td-kpi-label">Closed</p>
            <p className="td-kpi-val">{summary.closed}</p>
          </div>
          <span className="td-kpi-icon is-slate">
            <Lock size={18} />
          </span>
        </div>
      </section>

      {/* Status Tabs */}
      <div className="tab-bar">
        {STATUS_TABS.map((tab) => {
          const count =
            tab === 'All'
              ? summary.total
              : tab === 'Pending'
              ? summary.pending
              : tab === 'In Progress'
              ? summary.inProgress
              : tab === 'Answered'
              ? summary.answered
              : summary.closed;
          return (
            <button
              key={tab}
              type="button"
              className={`tab-btn ${statusTab === tab ? 'is-active' : ''}`}
              onClick={() => setStatusTab(tab)}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {/* Filters & Doubt Cards */}
      <article className="panel-card td-list-card">
        <div className="td-filter-grid">
          <div className="td-search-box">
            <Search size={15} className="td-search-icon" />
            <input
              type="search"
              className="form-input td-search-input"
              placeholder="Search title, ref ID, or student name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            aria-label="Filter by course"
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setSubjectFilter('ALL');
            }}
          >
            <option value="ALL">All Assigned Courses</option>
            {(state.courses || []).map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="ALL">All Subjects</option>
            {availableSubjects.map((subName) => (
              <option key={subName} value={subName}>
                {subName}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by status"
            value={statusTab}
            onChange={(e) => setStatusTab(e.target.value)}
          >
            {STATUS_TABS.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Statuses' : s}
              </option>
            ))}
          </select>

          <input
            type="date"
            className="form-input"
            aria-label="Filter by submission date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />

          {hasFilters && (
            <button type="button" className="btn btn-view btn-sm" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        {filteredDoubts.length ? (
          <div className="td-cards-grid">
            {filteredDoubts.map((doubt) => {
              const replyCount = Math.max(0, (doubt.messages || []).length - 1);
              return (
                <article key={doubt.id} className="td-doubt-card">
                  <div className="td-card-top">
                    <span className="td-ref-pill">#{doubt.referenceNo}</span>
                    <span className={getDoubtBadgeClass(doubt.status)}>
                      {doubt.status}
                    </span>
                  </div>

                  <h3 className="td-card-title">{doubt.title}</h3>
                  <p className="td-card-question">{doubt.description}</p>

                  <div className="td-card-meta">
                    <span>
                      <User size={13} /> <strong>{doubt.studentName}</strong> ({doubt.studentId})
                    </span>
                    <span>
                      <BookOpen size={13} /> {doubt.courseName} • {doubt.subjectName}
                    </span>
                    {doubt.lectureTitle && (
                      <span>
                        <MessageCircle size={13} /> {doubt.lectureTitle}
                      </span>
                    )}
                    <span>
                      <Calendar size={13} /> {formatDateTimeLabel(doubt.createdAt)}
                    </span>
                  </div>

                  <div className="td-card-footer">
                    <span className="td-replies-count">
                      <MessageCircle size={13} /> {replyCount}{' '}
                      {replyCount === 1 ? 'reply' : 'replies'}
                      {doubt.attachmentName && ' • Attachment'}
                    </span>

                    <div className="btn-group">
                      {doubt.status !== 'Closed' && (
                        <button
                          type="button"
                          className="btn btn-edit btn-sm"
                          onClick={() => handleCloseDoubt(doubt)}
                        >
                          Close
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleOpenConversation(doubt)}
                      >
                        View Conversation
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="td-empty">
            <MessageCircleQuestion size={34} />
            <h4>No doubts match the current filters</h4>
            <p>
              Student doubts submitted for your assigned courses and subjects will appear here automatically.
            </p>
          </div>
        )}
      </article>
    </div>
  );
}
