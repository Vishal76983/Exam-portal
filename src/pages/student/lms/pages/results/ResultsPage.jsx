import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart3, Download, Eye, FileCheck } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { resultService } from '../../services/resultService';
import { generateResultReportPdf } from '../../utils/pdfGenerator';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/SkeletonLoader';
import { formatDate } from '../../utils/formatters';

export default function ResultsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedResult, setSelectedResult] = useState(null);

  const loadResults = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await resultService.getPublishedResults();
      setResults(data);
      const id = searchParams.get('id');
      if (id) {
        const match = data.find((r) => r.id === id);
        if (match) setSelectedResult(match);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, []);

  const overTimeData = useMemo(
    () =>
      [...results]
        .sort((a, b) => new Date(a.examDate) - new Date(b.examDate))
        .map((r) => ({
          date: formatDate(r.examDate),
          percentage: r.percentage,
          exam: r.examName,
        })),
    [results]
  );

  const coursePerformanceData = useMemo(() => {
    const map = {};
    results.forEach((r) => {
      const key = r.courseName.split(' ').slice(0, 2).join(' ');
      if (!map[key]) map[key] = { course: key, total: 0, count: 0 };
      map[key].total += r.percentage;
      map[key].count += 1;
    });
    return Object.values(map).map((item) => ({
      course: item.course,
      average: Math.round(item.total / item.count),
    }));
  }, [results]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadResults} />;

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Results & Performance Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Official published examination scorecards and trend analytics
          </p>
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No published results yet"
          description="Your examination results will appear here once evaluated and published by the Examination Cell."
        />
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="lms-card p-5 sm:p-6">
              <h2 className="text-sm font-bold text-navy mb-4">
                Performance Over Time (%)
              </h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overTimeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#142B4A' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="percentage"
                      stroke="#3478C8"
                      strokeWidth={3}
                      dot={{ r: 5, fill: '#142B4A' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lms-card p-5 sm:p-6">
              <h2 className="text-sm font-bold text-navy mb-4">
                Course-wise Score Comparison (%)
              </h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={coursePerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="course" tick={{ fontSize: 11, fill: '#142B4A' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="average" fill="#3478C8" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Published Results Table */}
          <div className="lms-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-navy">Published Scorecards</h2>
              <span className="text-xs text-slate-500">
                Showing {results.length} published result(s)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-bg text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-6 py-3.5 font-semibold">Examination</th>
                    <th className="px-6 py-3.5 font-semibold">Course</th>
                    <th className="px-6 py-3.5 font-semibold">Date</th>
                    <th className="px-6 py-3.5 font-semibold">Marks</th>
                    <th className="px-6 py-3.5 font-semibold">Percentage</th>
                    <th className="px-6 py-3.5 font-semibold">Grade</th>
                    <th className="px-6 py-3.5 font-semibold">Status</th>
                    <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((res) => (
                    <tr key={res.id} className="hover:bg-ice-soft/20 transition-colors">
                      <td className="px-6 py-4 font-semibold text-navy">
                        {res.examName}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {res.courseName}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {formatDate(res.examDate)}
                      </td>
                      <td className="px-6 py-4 font-semibold text-navy">
                        {res.marksObtained}/{res.maximumMarks}
                      </td>
                      <td className="px-6 py-4 font-bold text-brand">
                        {res.percentage}%
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="purple">{res.grade}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={res.status === 'Pass' ? 'green' : 'red'}>
                          {res.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedResult(res)}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            generateResultReportPdf(res, user);
                            toast.success('Result PDF downloaded!');
                          }}
                          className="btn-primary py-1.5 px-3 text-xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Detailed Result Modal */}
      <Modal
        isOpen={Boolean(selectedResult)}
        onClose={() => setSelectedResult(null)}
        title={selectedResult?.examName || 'Detailed Scorecard'}
        subtitle={selectedResult?.courseName}
        size="lg"
        footer={
          selectedResult && (
            <>
              <button
                type="button"
                onClick={() => setSelectedResult(null)}
                className="btn-secondary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  generateResultReportPdf(selectedResult, user);
                  toast.success('Official result PDF downloaded!');
                }}
                className="btn-primary"
              >
                <Download className="w-4 h-4" />
                Download Result PDF
              </button>
            </>
          )
        }
      >
        {selectedResult && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-ice-soft/50 border border-ice text-center">
              <div>
                <p className="text-xs text-slate-500">Marks</p>
                <p className="text-lg font-bold text-navy">
                  {selectedResult.marksObtained} / {selectedResult.maximumMarks}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Percentage</p>
                <p className="text-lg font-bold text-brand">
                  {selectedResult.percentage}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Grade</p>
                <p className="text-lg font-bold text-navy">{selectedResult.grade}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Result</p>
                <Badge variant={selectedResult.status === 'Pass' ? 'green' : 'red'}>
                  {selectedResult.status}
                </Badge>
              </div>
            </div>

            {/* Section-wise Breakdown */}
            {selectedResult.sections?.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-navy mb-2.5">
                  Section-wise Performance
                </h4>
                <div className="space-y-2.5">
                  {selectedResult.sections.map((sec, idx) => {
                    const pct = sec.max > 0 ? Math.round((sec.obtained / sec.max) * 100) : 0;
                    return (
                      <div key={idx} className="p-3 rounded-xl bg-surface-bg">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-navy">{sec.name}</span>
                          <span className="font-bold text-brand">
                            {sec.obtained}/{sec.max} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full bg-brand rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Question-wise Breakdown */}
            {selectedResult.questionBreakdown?.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-navy mb-2.5">
                  Question-wise Marks Breakdown
                </h4>
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-surface-bg text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Question</th>
                        <th className="px-4 py-2.5">Topic / Section</th>
                        <th className="px-4 py-2.5 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedResult.questionBreakdown.map((qb, i) => (
                        <tr key={i}>
                          <td className="px-4 py-2.5 font-semibold text-navy">{qb.qNo}</td>
                          <td className="px-4 py-2.5 text-slate-600">{qb.topic}</td>
                          <td className="px-4 py-2.5 text-right font-bold text-navy">
                            {qb.obtained} / {qb.max}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {selectedResult.feedback && (
              <div className="p-4 rounded-xl bg-surface-bg border border-slate-200">
                <p className="text-xs font-bold text-navy flex items-center gap-1.5 mb-1">
                  <FileCheck className="w-4 h-4 text-brand" />
                  Instructor Feedback
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {selectedResult.feedback}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
