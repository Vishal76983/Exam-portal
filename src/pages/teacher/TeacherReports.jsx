import { useState } from 'react';
import {
  downloadCsvFile,
  escapeHtml,
  openPrintDocument
} from '../../utils/formatters.js';

const REPORT_TABS = [
  ['ASSIGNMENTS', 'Assignment Performance'],
  ['EXAMINATIONS', 'Examination Reports'],
  ['STUDENT_PROGRESS', 'Student Progress'],
  ['SUBJECT_WISE', 'Subject-wise Performance'],
  ['BATCH_WISE', 'Batch-wise Performance']
];

export default function TeacherReports({ state, showToast }) {
  const [tab, setTab] = useState('ASSIGNMENTS');
  const [subjectId, setSubjectId] = useState('ALL');
  const [search, setSearch] = useState('');

  const buildReportData = () => {
    const q = search.trim().toLowerCase();

    if (tab === 'ASSIGNMENTS') {
      const headers = [
        'Assignment',
        'Subject',
        'Batch',
        'Submissions',
        'Evaluated',
        'Average Marks (%)'
      ];
      const rows = state.assignments
        .filter((a) => subjectId === 'ALL' || a.subjectId === subjectId)
        .filter(
          (a) =>
            !q ||
            a.title.toLowerCase().includes(q) ||
            a.batch.toLowerCase().includes(q)
        )
        .map((a) => {
          const sub = state.subjects.find((s) => s.id === a.subjectId);
          const evaluated = a.submissions.filter((s) => s.marks !== null);
          const avgPct = evaluated.length
            ? Math.round(
                (evaluated.reduce((sum, s) => sum + s.marks, 0) /
                  (evaluated.length * a.maxMarks)) *
                  100
              )
            : 0;
          return [
            a.title,
            `${sub?.code || ''} – ${sub?.name || ''}`,
            a.batch,
            a.submissions.length,
            evaluated.length,
            avgPct
          ];
        });
      return {
        title: 'Assignment Performance Report',
        headers,
        rows,
        pctColIndex: 5
      };
    }

    if (tab === 'EXAMINATIONS') {
      const headers = [
        'Examination',
        'Subject',
        'Batch',
        'Students Graded',
        'Pass Rate (%)',
        'Average Score (%)'
      ];
      const rows = state.examinations
        .filter((ex) => subjectId === 'ALL' || ex.subjectId === subjectId)
        .filter(
          (ex) =>
            !q ||
            ex.name.toLowerCase().includes(q) ||
            ex.batch.toLowerCase().includes(q)
        )
        .map((ex) => {
          const sub = state.subjects.find((s) => s.id === ex.subjectId);
          const scores = state.examResults[ex.id] || [];
          const passed = scores.filter((r) => r.marks >= ex.passingMarks).length;
          const passRate = scores.length
            ? Math.round((passed / scores.length) * 100)
            : 0;
          const avgScore = scores.length
            ? Math.round(
                (scores.reduce((sum, r) => sum + r.marks, 0) /
                  (scores.length * ex.totalMarks)) *
                  100
              )
            : 0;
          return [
            ex.name,
            sub?.code || '',
            ex.batch,
            scores.length,
            passRate,
            avgScore
          ];
        });
      return {
        title: 'Examination Performance Report',
        headers,
        rows,
        pctColIndex: 5
      };
    }

    if (tab === 'STUDENT_PROGRESS') {
      const headers = [
        'Student ID',
        'Student Name',
        'Batch',
        'Attendance (%)',
        'Assignments Evaluated',
        'Avg Exam Score (%)'
      ];
      const rows = state.students
        .filter(
          (stu) => subjectId === 'ALL' || stu.subjects.includes(subjectId)
        )
        .filter(
          (stu) =>
            !q ||
            stu.name.toLowerCase().includes(q) ||
            stu.id.toLowerCase().includes(q)
        )
        .map((stu) => {
          let evalCount = 0;
          state.assignments.forEach((a) => {
            if (
              a.submissions.some(
                (s) => s.studentId === stu.id && s.status === 'Evaluated'
              )
            ) {
              evalCount += 1;
            }
          });
          const stuScores = [];
          state.examinations.forEach((ex) => {
            const found = (state.examResults[ex.id] || []).find(
              (r) => r.studentId === stu.id
            );
            if (found) stuScores.push((found.marks / ex.totalMarks) * 100);
          });
          const avgExam = stuScores.length
            ? Math.round(
                stuScores.reduce((a, b) => a + b, 0) / stuScores.length
              )
            : 0;
          return [
            stu.id,
            stu.name,
            stu.batch,
            stu.attendance,
            evalCount,
            avgExam
          ];
        });
      return {
        title: 'Student Progress Report',
        headers,
        rows,
        pctColIndex: 3
      };
    }

    if (tab === 'SUBJECT_WISE') {
      const headers = [
        'Subject Code',
        'Subject Name',
        'Batch',
        'Enrolled Students',
        'Materials Shared',
        'Avg Attendance (%)'
      ];
      const rows = state.subjects
        .filter((sub) => subjectId === 'ALL' || sub.id === subjectId)
        .filter(
          (sub) =>
            !q ||
            sub.name.toLowerCase().includes(q) ||
            sub.code.toLowerCase().includes(q)
        )
        .map((sub) => {
          const enrolled = state.students.filter((stu) =>
            stu.subjects.includes(sub.id)
          );
          const matCount = state.materials.filter(
            (m) => m.subjectId === sub.id
          ).length;
          const avgAtt = enrolled.length
            ? Math.round(
                enrolled.reduce((sum, stu) => sum + stu.attendance, 0) /
                  enrolled.length
              )
            : 0;
          return [
            sub.code,
            sub.name,
            sub.batch,
            enrolled.length,
            matCount,
            avgAtt
          ];
        });
      return {
        title: 'Subject-wise Performance Report',
        headers,
        rows,
        pctColIndex: 5
      };
    }

    const batches = [...new Set(state.subjects.map((s) => s.batch))];
    const headers = [
      'Batch',
      'Course',
      'Students',
      'Scheduled Lectures',
      'Avg Attendance (%)'
    ];
    const rows = batches
      .filter((b) => !q || b.toLowerCase().includes(q))
      .map((batch) => {
        const batchStudents = state.students.filter((stu) => stu.batch === batch);
        const crs = state.courses.find((c) => c.batch === batch);
        const lecCount = state.lectures.filter(
          (l) => l.batch === batch && l.status !== 'Cancelled'
        ).length;
        const avgAtt = batchStudents.length
          ? Math.round(
              batchStudents.reduce((sum, s) => sum + s.attendance, 0) /
                batchStudents.length
            )
          : 0;
        return [
          batch,
          crs?.name || crs?.code || '',
          batchStudents.length,
          lecCount,
          avgAtt
        ];
      });
    return {
      title: 'Batch-wise Performance Report',
      headers,
      rows,
      pctColIndex: 4
    };
  };

  const report = buildReportData();

  return (
    <>
      <div className="section-header-row">
        <div>
          <p className="section-subtitle">
            Generate performance analytics across assignments, examinations,
            students, subjects, and batches.
          </p>
        </div>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              downloadCsvFile(
                `streamline-teacher-${tab.toLowerCase()}-report.csv`,
                report.headers,
                report.rows
              );
              showToast('success', `${report.title} exported as Excel/CSV.`);
            }}
          >
            Export Excel (CSV)
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              openPrintDocument(
                report.title,
                `<table>
                  <thead><tr>${report.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
                  <tbody>${report.rows
                    .map(
                      (r) =>
                        `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`
                    )
                    .join('')}</tbody>
                </table>`
              );
            }}
          >
            Export PDF
          </button>
        </div>
      </div>

      <div className="tab-bar">
        {REPORT_TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`tab-btn ${tab === key ? 'is-active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">{report.title}</h2>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Filter records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
          >
            <option value="ALL">All Assigned Subjects</option>
            {state.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {report.headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.rows.length ? (
                report.rows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>
                        {cIdx === report.pctColIndex ? (
                          <>
                            <strong>{cell}%</strong>
                            <div className="progress-track">
                              <div
                                className="progress-fill"
                                style={{
                                  width: `${Math.min(100, Number(cell) || 0)}%`
                                }}
                              />
                            </div>
                          </>
                        ) : (
                          cell
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={report.headers.length}
                    className="empty-state"
                  >
                    No report records match the selected filters.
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
