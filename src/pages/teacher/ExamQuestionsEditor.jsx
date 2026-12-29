/**
 * Inline Question Creation & Student Preview Components
 * Used directly inside the existing Create/Edit Examination form (no separate sidebar module).
 */
import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import {
  QUESTION_TYPES,
  createEmptyQuestion,
  getQuestionTypeLabel,
  isObjectiveQuestion,
  stripAnswersForStudent,
  validateQuestion
} from '../../utils/examEvaluation.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export function ExamQuestionsEditor({ questions, onChange, showToast }) {
  const [draft, setDraft] = useState(null);
  const [editingIndex, setEditingIndex] = useState(-1);
  const [altAnswersInput, setAltAnswersInput] = useState('');

  const openNew = (type = 'mcq') => {
    setDraft(createEmptyQuestion(type));
    setEditingIndex(-1);
    setAltAnswersInput('');
  };

  const openEdit = (index) => {
    const q = questions[index];
    setDraft({
      ...q,
      options: Array.isArray(q.options) ? [...q.options] : undefined,
      correctAnswer: Array.isArray(q.correctAnswer)
        ? [...q.correctAnswer]
        : q.correctAnswer
    });
    setAltAnswersInput(
      Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.join(', ') : ''
    );
    setEditingIndex(index);
  };

  const cancelDraft = () => {
    setDraft(null);
    setEditingIndex(-1);
    setAltAnswersInput('');
  };

  const handleTypeChange = (nextType) => {
    const base = createEmptyQuestion(nextType);
    setDraft({
      ...base,
      id: draft.id,
      section: draft.section || 'General',
      text: draft.text || '',
      marks: draft.marks || base.marks
    });
    setAltAnswersInput('');
  };

  const handleOptionChange = (idx, value) => {
    setDraft((prev) => {
      const prevOpt = prev.options[idx];
      const nextOpts = prev.options.map((opt, i) => (i === idx ? value : opt));
      let nextCorrect = prev.correctAnswer;
      if (prev.type === 'mcq' && prev.correctAnswer === prevOpt) {
        nextCorrect = value;
      } else if (prev.type === 'msq' && Array.isArray(prev.correctAnswer)) {
        nextCorrect = prev.correctAnswer.map((ans) =>
          ans === prevOpt ? value : ans
        );
      }
      return { ...prev, options: nextOpts, correctAnswer: nextCorrect };
    });
  };

  const handleAddOption = () => {
    setDraft((prev) => ({
      ...prev,
      options: [...(prev.options || []), '']
    }));
  };

  const handleRemoveOption = (idx) => {
    setDraft((prev) => {
      const removed = prev.options[idx];
      const nextOpts = prev.options.filter((_, i) => i !== idx);
      let nextCorrect = prev.correctAnswer;
      if (prev.type === 'mcq' && prev.correctAnswer === removed) {
        nextCorrect = '';
      } else if (prev.type === 'msq' && Array.isArray(prev.correctAnswer)) {
        nextCorrect = prev.correctAnswer.filter((ans) => ans !== removed);
      }
      return { ...prev, options: nextOpts, correctAnswer: nextCorrect };
    });
  };

  const handleToggleMsqAnswer = (optVal) => {
    const clean = String(optVal || '');
    if (!clean.trim()) return;
    setDraft((prev) => {
      const current = Array.isArray(prev.correctAnswer) ? prev.correctAnswer : [];
      const exists = current.includes(clean);
      return {
        ...prev,
        correctAnswer: exists
          ? current.filter((a) => a !== clean)
          : [...current, clean]
      };
    });
  };

  const handleSaveQuestion = () => {
    const prepared = {
      ...draft,
      text: String(draft.text || '').trim(),
      section: String(draft.section || 'General').trim() || 'General',
      marks: Number(draft.marks)
    };
    if (prepared.type === 'mcq' || prepared.type === 'msq') {
      const trimmedOpts = (prepared.options || [])
        .map((o) => String(o || '').trim())
        .filter(Boolean);
      prepared.options = trimmedOpts;
      if (prepared.type === 'mcq') {
        prepared.correctAnswer = String(prepared.correctAnswer || '').trim();
      } else {
        prepared.correctAnswer = (Array.isArray(prepared.correctAnswer)
          ? prepared.correctAnswer
          : []
        )
          .map((a) => String(a || '').trim())
          .filter((a) => trimmedOpts.includes(a));
      }
    } else if (prepared.type === 'fill_blank') {
      prepared.correctAnswer = String(prepared.correctAnswer || '').trim();
      prepared.acceptedAnswers = altAnswersInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (prepared.type === 'descriptive') {
      prepared.modelAnswer = String(prepared.modelAnswer || '').trim();
      prepared.evaluationGuidelines = String(
        prepared.evaluationGuidelines || ''
      ).trim();
    }

    const err = validateQuestion(prepared);
    if (err) {
      showToast?.('error', err);
      return;
    }

    const next = [...questions];
    if (editingIndex >= 0) {
      next[editingIndex] = prepared;
    } else {
      next.push(prepared);
    }
    onChange(next);
    cancelDraft();
    showToast?.(
      'success',
      editingIndex >= 0
        ? `Question ${editingIndex + 1} updated.`
        : `Question added (${next.length} total).`
    );
  };

  const handleDelete = (idx) => {
    const next = questions.filter((_, i) => i !== idx);
    onChange(next);
    if (editingIndex === idx) cancelDraft();
    showToast?.('info', `Question ${idx + 1} deleted.`);
  };

  const handleMove = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <section
      style={{
        marginTop: '18px',
        padding: '16px',
        borderRadius: '12px',
        border: '1px solid var(--border-color)',
        background: '#f8fbff'
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '12px'
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-heading)' }}>
            Add Examination Questions
          </h3>
          <small style={{ color: 'var(--text-muted)' }}>
            Online-only examination — add MCQ, Multiple Select, True/False, Fill in
            the Blanks, or Descriptive questions below.
          </small>
        </div>

        {!draft && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => openNew('mcq')}
          >
            <Plus size={14} /> Add Question
          </button>
        )}
      </div>

      {/* Inline Question Form */}
      {draft && (
        <div
          style={{
            padding: '16px',
            marginBottom: '14px',
            borderRadius: '10px',
            border: '1px solid var(--ice-blue)',
            background: '#ffffff'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px'
            }}
          >
            <strong style={{ color: 'var(--navy-bg)', fontSize: '0.92rem' }}>
              {editingIndex >= 0
                ? `Edit Question ${editingIndex + 1}`
                : 'New Examination Question'}
            </strong>
            <button
              type="button"
              className="btn btn-cancel btn-sm"
              onClick={cancelDraft}
            >
              <X size={14} /> Cancel
            </button>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="eq-type">
                Question Type
              </label>
              <select
                id="eq-type"
                className="form-select"
                value={draft.type}
                onChange={(e) => handleTypeChange(e.target.value)}
              >
                {QUESTION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="eq-marks">
                Marks *
              </label>
              <input
                id="eq-marks"
                type="number"
                min="1"
                max="100"
                className="form-input"
                value={draft.marks}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, marks: e.target.value }))
                }
              />
            </div>

            <div className="form-group is-full">
              <label className="form-label" htmlFor="eq-section">
                Section / Topic (Optional)
              </label>
              <input
                id="eq-section"
                type="text"
                className="form-input"
                placeholder="e.g., Statistical Inference, SQL Joins, Core Python"
                value={draft.section || ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, section: e.target.value }))
                }
              />
            </div>

            <div className="form-group is-full">
              <label className="form-label" htmlFor="eq-text">
                Question Text *
              </label>
              <textarea
                id="eq-text"
                className="form-textarea"
                rows={3}
                placeholder={
                  draft.type === 'fill_blank'
                    ? 'e.g., In SQL, the clause used to filter grouped rows is ________.'
                    : 'Enter clear question text...'
                }
                value={draft.text}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, text: e.target.value }))
                }
              />
            </div>
          </div>

          {/* MCQ / MSQ Options */}
          {(draft.type === 'mcq' || draft.type === 'msq') && (
            <div className="form-group" style={{ marginTop: '6px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px'
                }}
              >
                <span className="form-label" style={{ margin: 0 }}>
                  Answer Options{' '}
                  {draft.type === 'mcq'
                    ? '(min. 4 — select 1 correct answer)'
                    : '(select 1 or more correct answers)'}
                </span>
                <button
                  type="button"
                  className="btn btn-view btn-sm"
                  onClick={handleAddOption}
                >
                  <Plus size={13} /> Add Option
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(draft.options || []).map((opt, idx) => {
                  const isSelected =
                    draft.type === 'mcq'
                      ? Boolean(opt) && draft.correctAnswer === opt
                      : Array.isArray(draft.correctAnswer) &&
                        Boolean(opt) &&
                        draft.correctAnswer.includes(opt);
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <input
                        type={draft.type === 'mcq' ? 'radio' : 'checkbox'}
                        name="eq-correct-choice"
                        aria-label={`Mark option ${idx + 1} as correct`}
                        checked={isSelected}
                        onChange={() => {
                          if (!opt.trim()) {
                            showToast?.('error', 'Enter option text before selecting it as correct.');
                            return;
                          }
                          if (draft.type === 'mcq') {
                            setDraft((prev) => ({ ...prev, correctAnswer: opt }));
                          } else {
                            handleToggleMsqAnswer(opt);
                          }
                        }}
                      />
                      <input
                        type="text"
                        className="form-input"
                        placeholder={`Option ${idx + 1}`}
                        value={opt}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={
                          draft.type === 'mcq'
                            ? draft.options.length <= 4
                            : draft.options.length <= 2
                        }
                        onClick={() => handleRemoveOption(idx)}
                        title="Remove option"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>

              {draft.type === 'msq' && (
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginTop: '10px',
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    color: 'var(--text-heading)',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(draft.allowPartialMarks)}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        allowPartialMarks: e.target.checked
                      }))
                    }
                  />
                  Allow partial marks when only correct options are selected (0 if any wrong option is chosen)
                </label>
              )}
            </div>
          )}

          {/* True / False */}
          {draft.type === 'true_false' && (
            <div className="form-group">
              <span className="form-label">Correct Answer *</span>
              <div style={{ display: 'flex', gap: '18px', padding: '6px 0' }}>
                {['True', 'False'].map((val) => (
                  <label
                    key={val}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      type="radio"
                      name="eq-tf-correct"
                      checked={draft.correctAnswer === val}
                      onChange={() =>
                        setDraft((prev) => ({ ...prev, correctAnswer: val }))
                      }
                    />
                    {val}
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Fill in the Blanks */}
          {draft.type === 'fill_blank' && (
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="eq-fb-ans">
                  Correct Answer *
                </label>
                <input
                  id="eq-fb-ans"
                  type="text"
                  className="form-input"
                  placeholder="e.g., HAVING"
                  value={draft.correctAnswer || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      correctAnswer: e.target.value
                    }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="eq-fb-alt">
                  Additional Accepted Answers (comma-separated, optional)
                </label>
                <input
                  id="eq-fb-alt"
                  type="text"
                  className="form-input"
                  placeholder="e.g., having clause, HAVING clause"
                  value={altAnswersInput}
                  onChange={(e) => setAltAnswersInput(e.target.value)}
                />
              </div>
              <div className="form-group is-full" style={{ marginTop: '-4px' }}>
                <small style={{ color: 'var(--text-muted)' }}>
                  Automatically evaluated by exact match (ignores leading/trailing
                  spaces and letter case). Approximate or unrelated answers are not
                  accepted.
                </small>
              </div>
            </div>
          )}

          {/* Descriptive */}
          {draft.type === 'descriptive' && (
            <div className="form-grid">
              <div className="form-group is-full">
                <label className="form-label" htmlFor="eq-model">
                  Model Answer (Optional — visible only to faculty &amp; Admin)
                </label>
                <textarea
                  id="eq-model"
                  className="form-textarea"
                  rows={2}
                  placeholder="Reference answer to guide manual evaluation..."
                  value={draft.modelAnswer || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      modelAnswer: e.target.value
                    }))
                  }
                />
              </div>
              <div className="form-group is-full">
                <label className="form-label" htmlFor="eq-guide">
                  Evaluation Guidelines / Rubric (Optional)
                </label>
                <textarea
                  id="eq-guide"
                  className="form-textarea"
                  rows={2}
                  placeholder="e.g., 2 marks for definition, 3 marks for example..."
                  value={draft.evaluationGuidelines || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      evaluationGuidelines: e.target.value
                    }))
                  }
                />
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '8px',
              marginTop: '10px'
            }}
          >
            <button type="button" className="btn btn-cancel btn-sm" onClick={cancelDraft}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSaveQuestion}
            >
              {editingIndex >= 0 ? 'Update Question' : 'Save Question to Exam'}
            </button>
          </div>
        </div>
      )}

      {/* Question List */}
      {questions.length === 0 ? (
        <p
          className="empty-state"
          style={{
            margin: 0,
            padding: '18px',
            background: '#fff',
            borderRadius: '10px',
            border: '1px dashed var(--border-strong)'
          }}
        >
          No questions added yet. Click <strong>+ Add Question</strong> to build
          this online examination.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {questions.map((q, idx) => (
            <div
              key={q.id}
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: '#ffffff',
                border: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span className="badge badge-blue">Q{idx + 1}</span>
                  <StatusBadge
                    status={isObjectiveQuestion(q) ? 'Objective' : 'Descriptive'}
                  />
                  <span className="badge badge-slate">
                    {getQuestionTypeLabel(q.type)}
                  </span>
                  <span className="badge badge-green">
                    {q.marks} {Number(q.marks) === 1 ? 'Mark' : 'Marks'}
                  </span>
                </div>

                <div className="btn-group">
                  <button
                    type="button"
                    className="btn btn-view btn-sm"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    title="Move Up"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-view btn-sm"
                    disabled={idx === questions.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    title="Move Down"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-edit btn-sm"
                    onClick={() => openEdit(idx)}
                    title="Edit Question"
                  >
                    <Edit3 size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(idx)}
                    title="Delete Question"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div style={{ fontWeight: 600, color: 'var(--text-heading)', fontSize: '0.9rem' }}>
                {q.text}
              </div>

              {(q.type === 'mcq' || q.type === 'msq' || q.type === 'true_false') && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '2px' }}>
                  {(q.options || []).map((opt, oi) => {
                    const correct =
                      q.type === 'msq'
                        ? Array.isArray(q.correctAnswer) &&
                          q.correctAnswer.includes(opt)
                        : q.correctAnswer === opt;
                    return (
                      <span
                        key={oi}
                        className={`badge ${correct ? 'badge-green' : 'badge-slate'}`}
                      >
                        {opt}
                        {correct ? ' ✓' : ''}
                      </span>
                    );
                  })}
                </div>
              )}

              {q.type === 'fill_blank' && (
                <small style={{ color: 'var(--text-muted)' }}>
                  Correct Answer: <strong>{q.correctAnswer}</strong>
                  {q.acceptedAnswers?.length
                    ? ` (Also accepts: ${q.acceptedAnswers.join(', ')})`
                    : ''}
                </small>
              )}

              {q.type === 'descriptive' && (q.modelAnswer || q.evaluationGuidelines) && (
                <small style={{ color: 'var(--text-muted)' }}>
                  {q.modelAnswer ? `Model Answer: ${q.modelAnswer}` : ''}
                  {q.modelAnswer && q.evaluationGuidelines ? ' • ' : ''}
                  {q.evaluationGuidelines
                    ? `Guidelines: ${q.evaluationGuidelines}`
                    : ''}
                </small>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Exact student-facing preview (NEVER displays correct answers or model answers).
 */
export function ExamStudentPreviewModal({
  examName,
  courseLabel,
  subjectLabel,
  batch,
  durationLabel,
  totalMarks,
  passingMarks,
  instructions,
  questions,
  onClose
}) {
  const safeQuestions = stripAnswersForStudent(questions);

  return (
    <div>
      <div className="info-banner" style={{ marginBottom: '14px' }}>
        <Eye size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'text-bottom' }} />
        <strong>Student Preview Mode:</strong> Correct answers, accepted
        alternatives, and grading guidelines are hidden — exactly as students
        will see this examination.
      </div>

      <div
        style={{
          padding: '16px',
          borderRadius: '12px',
          border: '1px solid var(--border-color)',
          background: '#fafcff',
          marginBottom: '14px'
        }}
      >
        <h3 style={{ margin: '0 0 4px', color: 'var(--navy-bg)' }}>
          {examName || 'Untitled Examination'}
        </h3>
        <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          {courseLabel} &bull; {subjectLabel} &bull; Batch {batch}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <span className="badge badge-blue">Duration: {durationLabel}</span>
          <span className="badge badge-slate">
            Questions: {safeQuestions.length}
          </span>
          <span className="badge badge-green">Total Marks: {totalMarks}</span>
          <span className="badge badge-slate">Passing Marks: {passingMarks}</span>
        </div>
        {instructions && (
          <p style={{ margin: '10px 0 0', fontSize: '0.84rem', color: 'var(--text-body)' }}>
            <strong>Instructions:</strong> {instructions}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {safeQuestions.length === 0 ? (
          <p className="empty-state">No questions added yet.</p>
        ) : (
          safeQuestions.map((q, idx) => (
            <div
              key={q.id}
              style={{
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                background: '#ffffff'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px'
                }}
              >
                <span className="badge badge-blue">Question {idx + 1}</span>
                <span className="badge badge-slate">
                  {getQuestionTypeLabel(q.type)} &bull; {q.marks} Marks
                </span>
              </div>
              <p style={{ margin: '0 0 10px', fontWeight: 600, color: 'var(--text-heading)' }}>
                {q.text}
              </p>

              {(q.type === 'mcq' || q.type === 'true_false') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {q.options.map((opt, oi) => (
                    <label
                      key={oi}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        background: '#f8fafc',
                        fontSize: '0.86rem'
                      }}
                    >
                      <input type="radio" name={`preview-${q.id}`} disabled />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.type === 'msq' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {q.options.map((opt, oi) => (
                    <label
                      key={oi}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        background: '#f8fafc',
                        fontSize: '0.86rem'
                      }}
                    >
                      <input type="checkbox" disabled />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.type === 'fill_blank' && (
                <input
                  type="text"
                  className="form-input"
                  placeholder={q.placeholder || 'Type your answer...'}
                  disabled
                />
              )}

              {q.type === 'descriptive' && (
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder={q.placeholder || 'Write your detailed answer...'}
                  disabled
                />
              )}
            </div>
          ))
        )}
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Close Preview
        </button>
      </div>
    </div>
  );
}
