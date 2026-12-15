import { useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { downloadTextFile, formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function MaterialFormModal({ state, existing, batches, onClose, onSave, showToast }) {
  const [subjectId, setSubjectId] = useState(
    existing?.subjectId || state.subjects[0]?.id || ''
  );
  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [selectedBatches, setSelectedBatches] = useState(
    () => existing?.batches || [state.subjects[0]?.batch || '']
  );
  const [selectedFile, setSelectedFile] = useState(null);

  const toggleBatch = (b) => {
    setSelectedBatches((prev) =>
      prev.includes(b) ? prev.filter((item) => item !== b) : [...prev, b]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedBatches.length) {
      showToast('error', 'Select at least one batch.');
      return;
    }

    let fileName = existing?.fileName || '';
    let fileType = existing?.fileType || 'PDF';
    let fileSize = existing?.fileSize || '1.0 MB';

    if (selectedFile) {
      const ext = selectedFile.name.split('.').pop().toLowerCase();
      const allowed = { pdf: 'PDF', ppt: 'PPT', pptx: 'PPT', doc: 'DOC', docx: 'DOC' };
      if (!allowed[ext]) {
        showToast('error', 'Only PDF, PPT, and DOC files are allowed.');
        return;
      }
      fileName = selectedFile.name;
      fileType = allowed[ext];
      fileSize =
        selectedFile.size >= 1048576
          ? `${(selectedFile.size / 1048576).toFixed(1)} MB`
          : `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`;
    }

    onSave({
      id: existing?.id || TeacherERPService.generateId('MAT'),
      subjectId,
      title: title.trim(),
      description: description.trim(),
      fileName,
      fileType,
      fileSize,
      batches: selectedBatches,
      uploadedAt: existing?.uploadedAt || state.todayDate
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group">
        <label className="form-label" htmlFor="mf-sub">
          Subject
        </label>
        <select
          id="mf-sub"
          className="form-select"
          value={subjectId}
          required
          onChange={(e) => setSubjectId(e.target.value)}
        >
          {state.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} – {s.name} ({s.batch})
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="mf-title">
          Material Title
        </label>
        <input
          id="mf-title"
          type="text"
          className="form-input"
          value={title}
          required
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="mf-desc">
          Description
        </label>
        <textarea
          id="mf-desc"
          className="form-textarea"
          value={description}
          required
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="mf-file">
          Upload File (PDF, PPT, or DOC){existing ? ' – leave empty to keep current' : ''}
        </label>
        <input
          id="mf-file"
          type="file"
          className="form-input"
          accept=".pdf,.ppt,.pptx,.doc,.docx"
          required={!existing}
          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
        />
      </div>

      <div className="form-group">
        <span className="form-label">Share With Batches</span>
        <div className="btn-group">
          {batches.map((b) => (
            <label
              key={b}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.88rem',
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={selectedBatches.includes(b)}
                onChange={() => toggleBatch(b)}
              />
              {b}
            </label>
          ))}
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {existing ? 'Update Material' : 'Upload Material'}
        </button>
      </div>
    </form>
  );
}

export default function TeacherMaterials({
  state,
  mutateState,
  openModal,
  confirmAction,
  showToast
}) {
  const [subjectId, setSubjectId] = useState('ALL');
  const [search, setSearch] = useState('');

  const batches = [...new Set(state.courses.map((c) => c.batch))];

  const filtered = state.materials.filter((mat) => {
    if (subjectId !== 'ALL' && mat.subjectId !== subjectId) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const sub = state.subjects.find((s) => s.id === mat.subjectId);
    return (
      mat.title.toLowerCase().includes(q) ||
      mat.description.toLowerCase().includes(q) ||
      mat.fileName.toLowerCase().includes(q) ||
      (sub && sub.code.toLowerCase().includes(q))
    );
  });

  const handleOpenModal = (existing = null) => {
    openModal({
      title: existing ? 'Update Study Material' : 'Upload Study Material',
      render: (close) => (
        <MaterialFormModal
          state={state}
          existing={existing}
          batches={batches}
          onClose={close}
          showToast={showToast}
          onSave={(record) => {
            mutateState((draft) => {
              if (existing) {
                const target = draft.materials.find((m) => m.id === existing.id);
                if (target) Object.assign(target, record);
              } else {
                draft.materials.unshift(record);
              }
            });
            close();
            showToast(
              'success',
              existing ? 'Study material updated.' : 'Study material uploaded.'
            );
          }}
        />
      )
    });
  };

  return (
    <>
      <div className="section-header-row">
        <div>
          <p className="section-subtitle">
            Upload PDF, PPT, and DOC study materials organized subject-wise for your
            assigned batches.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => handleOpenModal(null)}
        >
          + Upload Study Material
        </button>
      </div>

      <div className="tab-bar">
        <button
          type="button"
          className={`tab-btn ${subjectId === 'ALL' ? 'is-active' : ''}`}
          onClick={() => setSubjectId('ALL')}
        >
          All Subjects
        </button>
        {state.subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`tab-btn ${subjectId === s.id ? 'is-active' : ''}`}
            onClick={() => setSubjectId(s.id)}
          >
            {s.code} ({s.batch})
          </button>
        ))}
      </div>

      <article className="panel-card">
        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search material title, description, or file name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title &amp; Description</th>
                <th>Subject</th>
                <th>File</th>
                <th>Shared Batches</th>
                <th>Uploaded</th>
                <th className="table-actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                filtered.map((mat) => {
                  const sub = state.subjects.find((s) => s.id === mat.subjectId);
                  return (
                    <tr key={mat.id}>
                      <td>
                        <strong>{mat.title}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {mat.description}
                        </small>
                      </td>
                      <td>
                        {sub?.code || ''} &ndash; {sub?.name || ''}
                      </td>
                      <td>
                        <StatusBadge status={mat.fileType} />
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: 'var(--text-muted)',
                            marginTop: '4px'
                          }}
                        >
                          {mat.fileName} ({mat.fileSize})
                        </div>
                      </td>
                      <td>
                        {mat.batches.map((b) => (
                          <span key={b} className="badge badge-slate" style={{ marginRight: '4px' }}>
                            {b}
                          </span>
                        ))}
                      </td>
                      <td>{formatDate(mat.uploadedAt)}</td>
                      <td className="table-actions-col">
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() => {
                              downloadTextFile(
                                `${mat.fileName}.txt`,
                                `StreamLine Tech Study Material\nTitle: ${mat.title}\nFile: ${mat.fileName}\nDescription: ${mat.description}\nShared Batches: ${mat.batches.join(', ')}\n`
                              );
                              showToast('info', `Downloaded ${mat.fileName}.`);
                            }}
                          >
                            Download
                          </button>
                          <button
                            type="button"
                            className="btn btn-edit btn-sm"
                            onClick={() => handleOpenModal(mat)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              confirmAction({
                                title: 'Delete Study Material',
                                message: `Delete "${mat.title}" (${mat.fileName})? Students in shared batches will no longer see this file.`,
                                confirmLabel: 'Delete',
                                confirmVariant: 'btn-danger',
                                onConfirm: () => {
                                  mutateState((draft) => {
                                    draft.materials = draft.materials.filter(
                                      (m) => m.id !== mat.id
                                    );
                                  });
                                  showToast('info', 'Study material deleted.');
                                }
                              })
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No study materials found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
