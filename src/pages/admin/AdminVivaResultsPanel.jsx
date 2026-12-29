/**
 * Admin Viva Results Approval & Publication Panel
 *
 * Plugged into AdminResults.jsx as a clean second tab so teachers' submitted
 * viva marks and feedback flow through the exact same Admin verification,
 * return-for-correction, rejection, and publication workflow as exam results.
 */
import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { formatDate, formatNowTimestamp } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function VivaRemarksModal({ viva, mode, onClose, onSubmit, showToast }) {
  const [text, setText] = useState(viva.adminRemarks || '');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) {
          showToast('error', 'Please enter remarks.');
          return;
        }
        onSubmit(text.trim());
      }}
    >
      <div className="form-group">
        <label className="form-label" htmlFor="vr-remarks">
          {mode === 'return'
            ? 'Correction Remarks for Examiner'
            : 'Rejection Reason'}
        </label>
        <textarea
          id="vr-remarks"
          className="form-textarea"
          value={text}
          required
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className={`btn ${mode === 'reject' ? 'btn-danger' : 'btn-primary'}`}
        >
          {mode === 'return' ? 'Return for Correction' : 'Reject Viva Results'}
        </button>
      </div>
    </form>
  );
}

export default function AdminVivaResultsPanel({
  state,
  mutateBoth,
  openModal,
  confirmAction,
  showToast
}) {
  const vivas = state.vivaSessions || [];
  const [selectedId, setSelectedId] = useState(() => {
    const pending = vivas.find((v) => v.resultStatus === 'Submitted for Approval');
    return pending?.id || vivas[0]?.id || '';
  });

  const viva = vivas.find((v) => v.id === selectedId) || vivas[0];
  if (!viva) {
    return (
      <div className="panel-card">
        <p className="empty-note">No viva sessions available for review yet.</p>
      </div>
    );
  }

  const allStudents = AdminERPService.getAllStudents(state);
  const resultStatus = viva.resultStatus || 'Draft';

  const pushTeacherNotice = (erpDraft, title, message) => {
    erpDraft.notifications = erpDraft.notifications || [];
    erpDraft.notifications.unshift({
      id: TeacherERPService.generateId('NTF'),
      title,
      message,
      time: formatNowTimestamp(),
      read: false,
      unread: true,
      targetSection: 'vivas'
    });
  };

  const applyStatusUpdate = (nextStatus, note, modeLabel) => {
    mutateBoth((erpDraft, admDraft) => {
      const target = (erpDraft.vivaSessions || []).find((v) => v.id === viva.id);
      if (!target) return;
      target.resultStatus = nextStatus;
      if (note !== undefined) target.adminRemarks = note;
      target.approvalHistory = target.approvalHistory || [];
      target.approvalHistory.unshift({
        timestamp: formatNowTimestamp(),
        actor: admDraft.adminProfile?.name || 'Admin Examination Cell',
        action: `${modeLabel}${note ? `: ${note}` : ''}`
      });
      pushTeacherNotice(
        erpDraft,
        `Viva Results ${nextStatus}`,
        `Viva "${target.title}" (${target.batch}) marked as ${nextStatus}.${note ? ` Remarks: ${note}` : ''}`
      );
      if (nextStatus === 'Published') {
        admDraft.announcements = admDraft.announcements || [];
        admDraft.announcements.unshift({
          id: TeacherERPService.generateId('ANN'),
          audience: 'Students',
          category: 'Viva Result Publication',
          title: `Viva Results Published: ${target.title}`,
          message: `Official viva scores and examiner feedback for Batch ${target.batch} are now visible in your Viva Exams panel.`,
          sentAt: formatNowTimestamp(),
          read: false
        });
      }
      AdminERPService.logActivity(
        admDraft,
        admDraft.adminProfile?.name || 'Admin Examination Cell',
        `${modeLabel} for viva "${target.title}" (${target.batch}).`
      );
    });
  };

  const openRemarks = (mode) => {
    openModal({
      title: mode === 'return' ? 'Return Viva Results' : 'Reject Viva Results',
      render: (close) => (
        <VivaRemarksModal
          viva={viva}
          mode={mode}
          onClose={close}
          showToast={showToast}
          onSubmit={(remarks) => {
            const nextStatus =
              mode === 'return' ? 'Returned for Correction' : 'Rejected';
            applyStatusUpdate(
              nextStatus,
              remarks,
              mode === 'return' ? 'Returned for Correction' : 'Rejected'
            );
            close();
            showToast('info', `Viva results marked as ${nextStatus}.`);
          }}
        />
      )
    });
  };

  return (
    <article className="panel-card">
      <div className="filter-bar">
        <select
          className="form-select"
          value={viva.id}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          {vivas.map((v) => (
            <option key={v.id} value={v.id}>
              [{v.id}] {v.title} — Batch {v.batch} • {formatDate(v.date)} ({v.resultStatus || 'Draft'})
            </option>
          ))}
        </select>
      </div>

      <div className="exam-info-grid" style={{ marginBottom: '16px' }}>
        <div className="info-tile">
          <span className="info-label">Viva Examiner</span>
          <strong className="info-value">{viva.examinerName}</strong>
        </div>
        <div className="info-tile">
          <span className="info-label">Batch &amp; Date</span>
          <strong className="info-value">
            {viva.batch} • {formatDate(viva.date)}
          </strong>
        </div>
        <div className="info-tile">
          <span className="info-label">Maximum / Passing</span>
          <strong className="info-value">
            {viva.maximumMarks} / {viva.passingMarks} Marks
          </strong>
        </div>
        <div className="info-tile">
          <span className="info-label">Result Status</span>
          <strong className="info-value">
            <StatusBadge status={resultStatus} />
          </strong>
        </div>
      </div>

      {viva.adminRemarks && (
        <div className="role-banner is-warning" style={{ marginBottom: '14px' }}>
          <strong>Admin Remarks:</strong> {viva.adminRemarks}
        </div>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Student Name</th>
              <th>Slot &amp; Attendance</th>
              <th>Marks (/{viva.maximumMarks})</th>
              <th>Examiner Feedback</th>
            </tr>
          </thead>
          <tbody>
            {(viva.studentSlots || []).map((slot) => {
              const stu = allStudents.find((s) => s.id === slot.studentId);
              return (
                <tr key={slot.studentId}>
                  <td><strong>{slot.studentId}</strong></td>
                  <td>{stu?.name || 'Student'}</td>
                  <td>
                    {slot.slotTime || viva.startTime} •{' '}
                    <StatusBadge status={slot.attendance || 'Scheduled'} />
                  </td>
                  <td>
                    {slot.marks !== null && slot.marks !== undefined
                      ? `${slot.marks} / ${viva.maximumMarks}`
                      : '—'}
                  </td>
                  <td>{slot.feedback || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
          marginTop: '16px'
        }}
      >
        {resultStatus === 'Submitted for Approval' && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                applyStatusUpdate('Approved', '', 'Approved by Admin');
                showToast('success', 'Viva results approved. Ready to publish.');
              }}
            >
              Approve Viva Results
            </button>
            <button
              type="button"
              className="btn btn-edit"
              onClick={() => openRemarks('return')}
            >
              Return for Correction
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => openRemarks('reject')}
            >
              Reject
            </button>
          </>
        )}

        {resultStatus === 'Approved' && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                confirmAction({
                  title: 'Publish Viva Results',
                  message: `Publish "${viva.title}" (${viva.batch}) viva scores to Student Portal?`,
                  confirmLabel: 'Publish Viva Results',
                  confirmVariant: 'btn-primary',
                  onConfirm: () => {
                    applyStatusUpdate('Published', 'Published to Student Portal.', 'Published Viva Results');
                    showToast('success', 'Viva results published to Student Portal.');
                  }
                })
              }
            >
              Publish Viva Results to Students
            </button>
            <button
              type="button"
              className="btn btn-edit"
              onClick={() => openRemarks('return')}
            >
              Return for Correction
            </button>
          </>
        )}
      </div>
    </article>
  );
}
