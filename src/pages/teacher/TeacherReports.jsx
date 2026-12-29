/**
 * Teacher Examination Analytics & Reports Module
 *
 * Five report tabs powered by actual Examination Management records,
 * `examAttendance`, `examResults`, and assigned course/subject/batch rosters.
 * All filters work together, KPIs update dynamically, absent students are never
 * counted as failed, pending descriptive evaluations stay pending, and pass/fail
 * percentages are calculated strictly from finalized (Approved / Published) results.
 */
import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  BarChart3,
  Download,
  FileText,
  RotateCcw,
  TrendingDown,
  TrendingUp
} from 'lucide-react';
import {
  downloadCsvFile,
  formatNowTimestamp
} from '../../utils/formatters.js';
import {
  buildReportsBundle,
  buildStudentProgressData,
  fmtMetric,
  getReportExportPayload
} from '../../utils/teacherReportAnalytics.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  AttendanceEvalChart,
  BatchComparisonChart,
  ExamComparisonChart,
  PassFailPieChart,
  StudentProgressLineChart,
  SubjectPerformanceChart
} from './TeacherReportCharts.jsx';

const REPORT_TABS = [
  ['EXAMINATIONS', 'Examination Performance'],
  ['STUDENT_PROGRESS', 'Student Progress'],
  ['SUBJECT_WISE', 'Subject-wise Performance'],
  ['BATCH_WISE', 'Batch-wise Performance'],
  ['ATTENDANCE_EVAL', 'Attendance & Evaluation']
];

const DEFAULT_FILTERS = {
  academicSession: 'ALL',
  courseId: 'ALL',
  subjectId: 'ALL',
  batch: 'ALL',
  examId: 'ALL',
  dateFrom: '',
  dateTo: '',
  resultStatus: 'ALL'
};

function exportReportPdf(payload, teacherName, activeFiltersSummary) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 32;
  const usableWidth = pageWidth - margin * 2;

  const drawHeader = () => {
    doc.setFillColor(20, 43, 74);
    doc.rect(0, 0, pageWidth, 58, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('StreamLine Tech Examination Portal', margin, 25);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(payload.title, margin, 43);
    doc.setFontSize(8.5);
    doc.text(`Generated: ${formatNowTimestamp()}`, pageWidth - margin, 25, {
      align: 'right'
    });
    doc.text(`Faculty: ${teacherName || 'Faculty'}`, pageWidth - margin, 43, {
      align: 'right'
    });

    doc.setTextColor(91, 107, 130);
    doc.setFontSize(8);
    doc.text(`Filters: ${activeFiltersSummary}`, margin, 74);
  };

  drawHeader();

  const cols = payload.headers.length;
  const colWidth = usableWidth / Math.max(1, cols);
  let y = 92;

  const drawTableHeader = () => {
    doc.setFillColor(234, 242, 250);
    doc.rect(margin, y, usableWidth, 24, 'F');
    doc.setDrawColor(209, 220, 232);
    doc.rect(margin, y, usableWidth, 24, 'S');
    doc.setTextColor(20, 43, 74);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    payload.headers.forEach((h, i) => {
      const clipped = doc.splitTextToSize(String(h), colWidth - 6)[0] || '';
      doc.text(clipped, margin + i * colWidth + 3, y + 15);
    });
    y += 24;
  };

  drawTableHeader();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);

  if (!payload.rows.length) {
    doc.setTextColor(91, 107, 130);
    doc.text(
      'No records match the currently selected filters.',
      margin + 8,
      y + 20
    );
  } else {
    payload.rows.forEach((row, rIdx) => {
      if (y + 22 > pageHeight - 36) {
        doc.addPage();
        drawHeader();
        y = 92;
        drawTableHeader();
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
      }
      if (rIdx % 2 === 1) {
        doc.setFillColor(243, 246, 251);
        doc.rect(margin, y, usableWidth, 20, 'F');
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 20, margin + usableWidth, y + 20);
      doc.setTextColor(20, 43, 74);
      row.forEach((cell, cIdx) => {
        const text = String(cell ?? '—');
        const clipped = doc.splitTextToSize(text, colWidth - 6)[0] || '';
        doc.text(clipped, margin + cIdx * colWidth + 3, y + 13);
      });
      y += 20;
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setTextColor(91, 107, 130);
    doc.setFontSize(7.5);
    doc.text(
      `Page ${p} of ${totalPages} • StreamLine Tech ERP — Teacher Examination Analytics`,
      pageWidth / 2,
      pageHeight - 14,
      { align: 'center' }
    );
  }

  doc.save(payload.filename.replace(/\.csv$/i, '.pdf'));
}

export default function TeacherReports({ state, showToast }) {
  const [tab, setTab] = useState('EXAMINATIONS');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const bundle = useMemo(
    () => buildReportsBundle(state, filters),
    [state, filters]
  );

  const effectiveStudentId =
    bundle.progressStudents.some((s) => s.id === selectedStudentId)
      ? selectedStudentId
      : bundle.progressStudents[0]?.id || '';

  const selectedStudent = bundle.progressStudents.find(
    (s) => s.id === effectiveStudentId
  );

  const studentProgress = useMemo(
    () => buildStudentProgressData(bundle, effectiveStudentId),
    [bundle, effectiveStudentId]
  );

  const updateFilter = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'courseId') {
        next.subjectId = 'ALL';
        next.batch = 'ALL';
        next.examId = 'ALL';
      } else if (key === 'subjectId' || key === 'batch' || key === 'academicSession') {
        next.examId = 'ALL';
      }
      return next;
    });
  };

  const hasActiveFilters =
    filters.academicSession !== 'ALL' ||
    filters.courseId !== 'ALL' ||
    filters.subjectId !== 'ALL' ||
    filters.batch !== 'ALL' ||
    filters.examId !== 'ALL' ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    filters.resultStatus !== 'ALL';

  const activeFiltersSummary = [
    filters.academicSession !== 'ALL' ? `Session: ${filters.academicSession}` : null,
    filters.courseId !== 'ALL'
      ? `Course: ${bundle.availableCourses.find((c) => c.courseId === filters.courseId)?.name || filters.courseId}`
      : null,
    filters.subjectId !== 'ALL'
      ? `Subject: ${bundle.availableSubjects.find((s) => s.id === filters.subjectId)?.code || filters.subjectId}`
      : null,
    filters.batch !== 'ALL' ? `Batch: ${filters.batch}` : null,
    filters.examId !== 'ALL' ? `Exam: ${filters.examId}` : null,
    filters.dateFrom || filters.dateTo
      ? `Dates: ${filters.dateFrom || 'Any'} to ${filters.dateTo || 'Any'}`
      : null,
    filters.resultStatus !== 'ALL' ? `Status: ${filters.resultStatus}` : null
  ]
    .filter(Boolean)
    .join(' | ') || 'All Assigned Courses, Subjects & Batches';

  const handleExportCsv = () => {
    const payload = getReportExportPayload(
      tab,
      bundle,
      studentProgress,
      selectedStudent
    );
    downloadCsvFile(payload.filename, payload.headers, payload.rows);
    showToast?.('success', `${payload.title} exported as Excel/CSV.`);
  };

  const handleExportPdf = () => {
    const payload = getReportExportPayload(
      tab,
      bundle,
      studentProgress,
      selectedStudent
    );
    exportReportPdf(payload, state.teacher?.name, activeFiltersSummary);
    showToast?.('success', `${payload.title} exported as PDF.`);
  };

  const { summary } = bundle;

  return (
    <div className="trp-page">
      {/* Page Header & Exports */}
      <div className="trp-header">
        <div>
          <h2 className="trp-title">
            <BarChart3 size={20} color="#3478c8" /> Teacher Examination Analytics
            &amp; Reports
          </h2>
          <p className="trp-subtitle">
            Monitor examination performance, student progress, subject weak
            areas, batch comparisons, and evaluation completion across your
            assigned courses.
          </p>
        </div>
        <div className="btn-group">
          <button type="button" className="btn btn-view" onClick={handleExportCsv}>
            <Download size={15} /> Export Excel (CSV)
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExportPdf}>
            <FileText size={15} /> Export PDF
          </button>
        </div>
      </div>

      {/* 5 Dynamic Dashboard Summary Cards */}
      <div className="trp-kpi-grid">
        <div className="trp-kpi-card is-navy">
          <span>Total Examinations</span>
          <strong>{summary.totalExams}</strong>
          <small>Matching active filters</small>
        </div>
        <div className="trp-kpi-card">
          <span>Total Students Evaluated</span>
          <strong>{summary.totalStudentsEvaluated}</strong>
          <small>
            {summary.totalFinalized > 0
              ? `${summary.totalFinalized} finalized`
              : 'Pending finalization'}
          </small>
        </div>
        <div className="trp-kpi-card is-green">
          <span>Overall Pass Percentage</span>
          <strong>{fmtMetric(summary.overallPassPct, '%')}</strong>
          <small>
            {summary.totalFinalized > 0
              ? 'Finalized results only'
              : 'No finalized results yet'}
          </small>
        </div>
        <div className="trp-kpi-card">
          <span>Average Student Score</span>
          <strong>{fmtMetric(summary.avgStudentScore, '%')}</strong>
          <small>
            {summary.totalStudentsEvaluated > 0
              ? 'Across evaluated attempts'
              : 'Awaiting evaluation'}
          </small>
        </div>
        <div className="trp-kpi-card is-amber">
          <span>Pending Evaluations</span>
          <strong>{summary.pendingEvaluations}</strong>
          <small>Submitted, awaiting grading</small>
        </div>
      </div>

      {/* 7 Coordinated Filters */}
      <section className="panel-card trp-filter-card">
        <div className="trp-filter-grid">
          <div className="trp-filter-item">
            <label htmlFor="trp-session">Academic Session</label>
            <select
              id="trp-session"
              className="form-select"
              value={filters.academicSession}
              onChange={(e) => updateFilter('academicSession', e.target.value)}
            >
              <option value="ALL">All Sessions</option>
              {bundle.availableSessions.map((ses) => (
                <option key={ses} value={ses}>
                  {ses}
                </option>
              ))}
            </select>
          </div>

          <div className="trp-filter-item">
            <label htmlFor="trp-course">Course</label>
            <select
              id="trp-course"
              className="form-select"
              value={filters.courseId}
              onChange={(e) => updateFilter('courseId', e.target.value)}
            >
              <option value="ALL">All Assigned Courses</option>
              {bundle.availableCourses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="trp-filter-item">
            <label htmlFor="trp-subject">Subject</label>
            <select
              id="trp-subject"
              className="form-select"
              value={filters.subjectId}
              onChange={(e) => updateFilter('subjectId', e.target.value)}
            >
              <option value="ALL">All Assigned Subjects</option>
              {bundle.availableSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} – {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="trp-filter-item">
            <label htmlFor="trp-batch">Batch</label>
            <select
              id="trp-batch"
              className="form-select"
              value={filters.batch}
              onChange={(e) => updateFilter('batch', e.target.value)}
            >
              <option value="ALL">All Batches</option>
              {bundle.availableBatches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="trp-filter-item">
            <label htmlFor="trp-exam">Examination</label>
            <select
              id="trp-exam"
              className="form-select"
              value={filters.examId}
              onChange={(e) => updateFilter('examId', e.target.value)}
            >
              <option value="ALL">All Examinations</option>
              {bundle.examCandidates.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.batch})
                </option>
              ))}
            </select>
          </div>

          <div className="trp-filter-item">
            <label htmlFor="trp-from">From Date</label>
            <input
              id="trp-from"
              type="date"
              className="form-input"
              value={filters.dateFrom}
              onChange={(e) => updateFilter('dateFrom', e.target.value)}
            />
          </div>

          <div className="trp-filter-item">
            <label htmlFor="trp-to">To Date</label>
            <input
              id="trp-to"
              type="date"
              className="form-input"
              value={filters.dateTo}
              onChange={(e) => updateFilter('dateTo', e.target.value)}
            />
          </div>

          <div className="trp-filter-item">
            <label htmlFor="trp-status">Result Status</label>
            <select
              id="trp-status"
              className="form-select"
              value={filters.resultStatus}
              onChange={(e) => updateFilter('resultStatus', e.target.value)}
            >
              <option value="ALL">All Result Statuses</option>
              <option value="Draft">Draft</option>
              <option value="PENDING_EVAL">Pending Evaluation</option>
              <option value="Returned for Correction">
                Returned for Correction
              </option>
              <option value="Submitted for Approval">
                Pending Admin Approval
              </option>
              <option value="Approved">Approved</option>
              <option value="Published">Published</option>
            </select>
          </div>
        </div>

        <div className="trp-filter-footer">
          <small>
            Showing <strong>{bundle.examPerformanceRows.length}</strong>{' '}
            examination(s) &bull; Pass/Fail % uses finalized (Approved /
            Published) results only.
          </small>
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-edit btn-sm"
              onClick={() => setFilters(DEFAULT_FILTERS)}
            >
              <RotateCcw size={13} /> Clear Filters
            </button>
          )}
        </div>
      </section>

      {/* 5 Report Category Tabs */}
      <div className="tab-bar trp-tabs">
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

      {/* TAB A: Examination Performance */}
      {tab === 'EXAMINATIONS' && (
        <div className="trp-section-stack">
          <div className="trp-charts-grid">
            <article className="panel-card">
              <div className="panel-header">
                <h3 className="panel-title">
                  Examination-wise Performance Comparison
                </h3>
              </div>
              <ExamComparisonChart rows={bundle.examPerformanceRows} />
            </article>
            <article className="panel-card">
              <div className="panel-header">
                <h3 className="panel-title">
                  Pass vs Fail &amp; Status Distribution
                </h3>
              </div>
              <PassFailPieChart distribution={bundle.passFailDistribution} />
            </article>
          </div>

          <article className="panel-card">
            <div className="panel-header">
              <h3 className="panel-title">Examination Performance Details</h3>
            </div>
            <div className="table-wrap trp-table-wrap">
              <table className="data-table trp-wide-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Course &amp; Subject</th>
                    <th>Batch</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th>Appeared</th>
                    <th>Absent</th>
                    <th>Evaluated</th>
                    <th>Avg Marks</th>
                    <th>Highest</th>
                    <th>Lowest</th>
                    <th>Objective Avg</th>
                    <th>Descriptive Avg</th>
                    <th>Pass %</th>
                    <th>Fail %</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.examPerformanceRows.length ? (
                    bundle.examPerformanceRows.map((r) => (
                      <tr key={r.examId}>
                        <td>
                          <strong className="trp-cell-title">{r.examName}</strong>
                          <small className="trp-cell-sub">{r.dateLabel}</small>
                        </td>
                        <td>
                          <span className="trp-cell-title">{r.courseName}</span>
                          <small className="trp-cell-sub">
                            {r.subjectCode} – {r.subjectName}
                          </small>
                        </td>
                        <td>
                          <span className="badge badge-blue">{r.batch}</span>
                        </td>
                        <td>
                          <StatusBadge status={r.resultStatus} />
                        </td>
                        <td>{r.totalStudents}</td>
                        <td>{r.appeared}</td>
                        <td>{r.absent}</td>
                        <td>
                          {r.evaluated}
                          {r.pendingEval > 0 && (
                            <small className="trp-warn-sub">
                              {r.pendingEval} pending
                            </small>
                          )}
                        </td>
                        <td>
                          {r.avgMarks !== null
                            ? `${r.avgMarks}/${r.totalMarks}`
                            : 'N/A'}
                        </td>
                        <td>
                          {r.highestMarks !== null
                            ? `${r.highestMarks}/${r.totalMarks}`
                            : 'N/A'}
                        </td>
                        <td>
                          {r.lowestMarks !== null
                            ? `${r.lowestMarks}/${r.totalMarks}`
                            : 'N/A'}
                        </td>
                        <td>
                          {r.avgObjective !== null
                            ? `${r.avgObjective}/${r.objMax}`
                            : 'N/A'}
                        </td>
                        <td>
                          {r.descMax > 0
                            ? r.avgDescriptive !== null
                              ? `${r.avgDescriptive}/${r.descMax}`
                              : 'Pending'
                            : 'N/A'}
                        </td>
                        <td>
                          {r.passPct !== null ? (
                            <strong>{r.passPct}%</strong>
                          ) : (
                            <span className="trp-muted">Pending</span>
                          )}
                        </td>
                        <td>
                          {r.failPct !== null ? (
                            <strong>{r.failPct}%</strong>
                          ) : (
                            <span className="trp-muted">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={15} className="empty-state">
                        No examinations match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      )}

      {/* TAB B: Student Progress */}
      {tab === 'STUDENT_PROGRESS' && (
        <div className="trp-section-stack">
          {bundle.attentionStudents.length > 0 && (
            <div className="trp-attention-banner">
              <div className="trp-attention-head">
                <AlertTriangle size={16} />
                <strong>
                  {bundle.attentionStudents.length} student(s) may need
                  additional academic attention:
                </strong>
              </div>
              <div className="trp-attention-chips">
                {bundle.attentionStudents.slice(0, 8).map((st) => (
                  <button
                    key={st.studentId}
                    type="button"
                    className={`trp-chip ${
                      st.studentId === effectiveStudentId ? 'is-active' : ''
                    }`}
                    onClick={() => setSelectedStudentId(st.studentId)}
                  >
                    {st.studentId} — {st.studentName} ({st.avgPct}%)
                  </button>
                ))}
              </div>
            </div>
          )}

          <article className="panel-card">
            <div className="trp-student-bar">
              <div className="trp-filter-item" style={{ maxWidth: '420px', flex: 1 }}>
                <label htmlFor="trp-student-select">Select Student</label>
                <select
                  id="trp-student-select"
                  className="form-select"
                  value={effectiveStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                >
                  {bundle.progressStudents.map((stu) => (
                    <option key={stu.id} value={stu.id}>
                      {stu.id} — {stu.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedStudent && (
                <div className="trp-student-meta">
                  <span>
                    <strong>{selectedStudent.name}</strong> ({selectedStudent.id})
                  </span>
                  <small>
                    {studentProgress.summary.needsAttention ? (
                      <span className="trp-flag-bad">
                        Needs Academic Attention
                      </span>
                    ) : (
                      <span className="trp-flag-ok">On Track</span>
                    )}
                  </small>
                </div>
              )}
            </div>

            <div className="trp-mini-kpis">
              <div className="trp-mini-kpi">
                <span>Evaluated Exams</span>
                <strong>{studentProgress.summary.evaluated}</strong>
              </div>
              <div className="trp-mini-kpi">
                <span>Average Score</span>
                <strong>
                  {fmtMetric(studentProgress.summary.avgPct, '%')}
                </strong>
              </div>
              <div className="trp-mini-kpi">
                <span>Passed (Finalized)</span>
                <strong>
                  {studentProgress.summary.passed +
                    studentProgress.summary.failed >
                  0
                    ? studentProgress.summary.passed
                    : 'N/A'}
                </strong>
              </div>
              <div className="trp-mini-kpi">
                <span>Failed (Finalized)</span>
                <strong>
                  {studentProgress.summary.passed +
                    studentProgress.summary.failed >
                  0
                    ? studentProgress.summary.failed
                    : 'N/A'}
                </strong>
              </div>
              <div className="trp-mini-kpi">
                <span>Performance Trend</span>
                <strong className="trp-trend-text">
                  {studentProgress.summary.trendDelta !== null &&
                    studentProgress.summary.trendDelta > 3 && (
                      <TrendingUp size={15} color="#15803d" />
                    )}
                  {studentProgress.summary.trendDelta !== null &&
                    studentProgress.summary.trendDelta < -3 && (
                      <TrendingDown size={15} color="#b91c1c" />
                    )}
                  {studentProgress.summary.trendLabel}
                </strong>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <StudentProgressLineChart chartData={studentProgress.chartData} />
            </div>

            <div className="table-wrap trp-table-wrap">
              <table className="data-table trp-wide-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Date</th>
                    <th>Subject</th>
                    <th>Result Status</th>
                    <th>Marks</th>
                    <th>Percentage</th>
                    <th>Grade</th>
                    <th>Outcome</th>
                    <th>Trend vs Prev</th>
                  </tr>
                </thead>
                <tbody>
                  {studentProgress.rows.length ? (
                    studentProgress.rows.map((r) => (
                      <tr key={r.examId}>
                        <td>
                          <strong className="trp-cell-title">{r.examName}</strong>
                        </td>
                        <td>{r.dateLabel}</td>
                        <td>
                          {r.subjectCode} – {r.subjectName}
                        </td>
                        <td>
                          <StatusBadge status={r.resultStatus} />
                        </td>
                        <td>
                          {r.marks !== null
                            ? `${r.marks} / ${r.totalMarks}`
                            : '—'}
                        </td>
                        <td>{fmtMetric(r.percent, '%')}</td>
                        <td>
                          <strong>{r.grade}</strong>
                        </td>
                        <td>
                          <StatusBadge status={r.outcome} />
                        </td>
                        <td>
                          {r.delta === null ? (
                            <span className="trp-muted">—</span>
                          ) : r.delta > 0 ? (
                            <span className="trp-delta-up">+{r.delta}%</span>
                          ) : r.delta < 0 ? (
                            <span className="trp-delta-down">{r.delta}%</span>
                          ) : (
                            <span className="trp-muted">0%</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="empty-state">
                        No examination records found for this student under the
                        selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      )}

      {/* TAB C: Subject-wise Performance */}
      {tab === 'SUBJECT_WISE' && (
        <div className="trp-section-stack">
          <article className="panel-card">
            <div className="panel-header">
              <h3 className="panel-title">
                Subject-wise Average, Objective &amp; Descriptive Scores
              </h3>
            </div>
            <SubjectPerformanceChart rows={bundle.subjectPerformanceRows} />
          </article>

          <article className="panel-card">
            <div className="panel-header">
              <h3 className="panel-title">Subject Performance Summary</h3>
            </div>
            <div className="table-wrap trp-table-wrap">
              <table className="data-table trp-wide-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Course</th>
                    <th>Exams</th>
                    <th>Evaluated</th>
                    <th>Average %</th>
                    <th>Highest %</th>
                    <th>Lowest %</th>
                    <th>Objective %</th>
                    <th>Descriptive %</th>
                    <th>Pass %</th>
                    <th>Fail %</th>
                    <th>Area Flag</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.subjectPerformanceRows.length ? (
                    bundle.subjectPerformanceRows.map((r) => (
                      <tr key={r.subjectId || r.subjectCode}>
                        <td>
                          <strong className="trp-cell-title">
                            {r.subjectCode}
                          </strong>
                          <small className="trp-cell-sub">{r.subjectName}</small>
                        </td>
                        <td>{r.courseName}</td>
                        <td>{r.examsCount}</td>
                        <td>{r.evaluatedCount}</td>
                        <td>{fmtMetric(r.avgPct, '%')}</td>
                        <td>{fmtMetric(r.highestPct, '%')}</td>
                        <td>{fmtMetric(r.lowestPct, '%')}</td>
                        <td>{fmtMetric(r.objectivePct, '%')}</td>
                        <td>{fmtMetric(r.descriptivePct, '%')}</td>
                        <td>{fmtMetric(r.passPct, '%', 'Pending')}</td>
                        <td>{fmtMetric(r.failPct, '%', 'Pending')}</td>
                        <td>
                          {r.weakArea ? (
                            <span className="trp-flag-bad">{r.weakArea}</span>
                          ) : r.evaluatedCount > 0 ? (
                            <span className="trp-flag-ok">Healthy</span>
                          ) : (
                            <span className="trp-muted">N/A</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={12} className="empty-state">
                        No subject performance data matches the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      )}

      {/* TAB D: Batch-wise Performance */}
      {tab === 'BATCH_WISE' && (
        <div className="trp-section-stack">
          <article className="panel-card">
            <div className="panel-header">
              <h3 className="panel-title">
                Batch-wise Pass Percentage &amp; Average Score Comparison
              </h3>
            </div>
            <BatchComparisonChart rows={bundle.batchPerformanceRows} />
          </article>

          <article className="panel-card">
            <div className="panel-header">
              <h3 className="panel-title">Batch Comparison Table</h3>
            </div>
            <div className="table-wrap trp-table-wrap">
              <table className="data-table trp-wide-table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Course</th>
                    <th>Exams</th>
                    <th>Total Students</th>
                    <th>Appeared</th>
                    <th>Absent</th>
                    <th>Evaluated</th>
                    <th>Passed (Fin.)</th>
                    <th>Failed (Fin.)</th>
                    <th>Average %</th>
                    <th>Pass % (Fin.)</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.batchPerformanceRows.length ? (
                    bundle.batchPerformanceRows.map((r) => (
                      <tr key={r.batch}>
                        <td>
                          <span className="badge badge-blue">{r.batch}</span>
                        </td>
                        <td>{r.courses}</td>
                        <td>{r.examsCount}</td>
                        <td>{r.totalStudents}</td>
                        <td>{r.appeared}</td>
                        <td>{r.absent}</td>
                        <td>{r.evaluated}</td>
                        <td>
                          {r.finalizedCount > 0 ? r.passed : 'Pending'}
                        </td>
                        <td>
                          {r.finalizedCount > 0 ? r.failed : 'Pending'}
                        </td>
                        <td>{fmtMetric(r.avgPct, '%')}</td>
                        <td>
                          {r.passPct !== null ? (
                            <strong>{r.passPct}%</strong>
                          ) : (
                            <span className="trp-muted">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={11} className="empty-state">
                        No batch records match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      )}

      {/* TAB E: Attendance & Evaluation */}
      {tab === 'ATTENDANCE_EVAL' && (
        <div className="trp-section-stack">
          <article className="panel-card">
            <div className="panel-header">
              <h3 className="panel-title">
                Examination Attendance &amp; Evaluation Status Breakdown
              </h3>
            </div>
            <AttendanceEvalChart rows={bundle.attendanceEvaluationRows} />
          </article>

          <article className="panel-card">
            <div className="panel-header">
              <h3 className="panel-title">
                Attendance &amp; Evaluation Progress
              </h3>
            </div>
            <div className="table-wrap trp-table-wrap">
              <table className="data-table trp-wide-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Batch</th>
                    <th>Result Status</th>
                    <th>Total</th>
                    <th>Submitted</th>
                    <th>Absent</th>
                    <th>Incomplete</th>
                    <th>Objective Done</th>
                    <th>Desc. Pending</th>
                    <th>Desc. Done</th>
                    <th>Admin Approval</th>
                    <th>Evaluation Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.attendanceEvaluationRows.length ? (
                    bundle.attendanceEvaluationRows.map((r) => (
                      <tr key={r.examId}>
                        <td>
                          <strong className="trp-cell-title">{r.examName}</strong>
                          <small className="trp-cell-sub">
                            {r.subjectCode} • {r.dateLabel}
                          </small>
                        </td>
                        <td>
                          <span className="badge badge-blue">{r.batch}</span>
                        </td>
                        <td>
                          <StatusBadge status={r.resultStatus} />
                        </td>
                        <td>{r.totalStudents}</td>
                        <td>{r.submitted}</td>
                        <td>{r.absent}</td>
                        <td>{r.incomplete}</td>
                        <td>{r.objectiveCompleted}</td>
                        <td>
                          {r.hasDescriptive ? (
                            r.descPending > 0 ? (
                              <span className="trp-warn-text">
                                {r.descPending}
                              </span>
                            ) : (
                              0
                            )
                          ) : (
                            <span className="trp-muted">N/A</span>
                          )}
                        </td>
                        <td>
                          {r.hasDescriptive ? (
                            r.descCompleted
                          ) : (
                            <span className="trp-muted">N/A</span>
                          )}
                        </td>
                        <td>
                          {r.awaitingAdminApproval ? (
                            <span className="trp-warn-text">Awaiting</span>
                          ) : r.isFinalizedStatus ? (
                            <span className="trp-flag-ok">Completed</span>
                          ) : (
                            <span className="trp-muted">Not Submitted</span>
                          )}
                        </td>
                        <td style={{ minWidth: '140px' }}>
                          {r.evalProgressPct !== null ? (
                            <>
                              <strong>{r.evalProgressPct}%</strong>
                              <div className="progress-track">
                                <div
                                  className="progress-fill"
                                  style={{ width: `${r.evalProgressPct}%` }}
                                />
                              </div>
                            </>
                          ) : (
                            <span className="trp-muted">No Submissions</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={12} className="empty-state">
                        No examination attendance records match the selected
                        filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
