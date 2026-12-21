import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileText,
  FileUp,
  Search,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { assignmentService } from '../../services/assignmentService';
import { COURSES, STUDY_MATERIALS } from '../../data/mockData';
import { useDebounce } from '../../hooks/useDebounce';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/common/Pagination';
import { CardGridSkeleton } from '../../components/common/SkeletonLoader';
import { formatDate, formatDateTime, formatFileSize } from '../../utils/formatters';

const STATUS_TABS = ['All', 'Pending', 'Submitted', 'Evaluated', 'Overdue'];

export default function AssignmentsPage() {
  const [searchParams] = useSearchParams();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selectedAsg, setSelectedAsg] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [submissionNotes, setSubmissionNotes] = useState('');
  const [fileError, setFileError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [previewQuestion, setPreviewQuestion] = useState(null);

  const debouncedSearch = useDebounce(search, 200);

  const loadAssignments = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await assignmentService.getAssignments();
      setAssignments(data);
      const targetId = searchParams.get('id');
      if (targetId) {
        const found = data.find((a) => a.id === targetId);
        if (found) setSelectedAsg(found);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, debouncedSearch]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return assignments.filter((a) => {
      const matchesStatus = statusFilter === 'All' || a.status === statusFilter;
      const course = COURSES.find((c) => c.id === a.courseId);
      const matchesSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.subjectName.toLowerCase().includes(q) ||
        (course?.title || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [assignments, statusFilter, debouncedSearch]);

  const pageSize = 6;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const statusVariant = (status) => {
    if (status === 'Evaluated') return 'green';
    if (status === 'Submitted') return 'blue';
    if (status === 'Overdue') return 'red';
    return 'amber';
  };

  const handleFileChange = (e) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file || !selectedAsg) {
      setSelectedFile(null);
      return;
    }

    const ext = `.${file.name.split('.').pop().toLowerCase()}`;
    if (!selectedAsg.acceptedFormats.includes(ext)) {
      setFileError(
        `Invalid file type (${ext}). Accepted formats: ${selectedAsg.acceptedFormats.join(', ')}`
      );
      setSelectedFile(null);
      return;
    }

    const maxBytes = (selectedAsg.maxFileSizeMb || 10) * 1024 * 1024;
    if (file.size > maxBytes) {
      setFileError(
        `File exceeds maximum size limit of ${selectedAsg.maxFileSizeMb} MB.`
      );
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const executeSubmission = async () => {
    if (!selectedAsg || !selectedFile) return;
    setConfirmSubmit(false);
    setUploading(true);
    setUploadProgress(20);

    try {
      const timer = setInterval(() => {
        setUploadProgress((p) => (p < 85 ? p + 20 : p));
      }, 120);

      const updated = await assignmentService.submitAssignment(selectedAsg.id, {
        file: selectedFile,
        notes: submissionNotes,
      });

      clearInterval(timer);
      setUploadProgress(100);

      setAssignments((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a))
      );
      setSelectedAsg(updated);
      setSelectedFile(null);
      setSubmissionNotes('');
      toast.success('Assignment submitted successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  };

  const closeModal = () => {
    setSelectedAsg(null);
    setSelectedFile(null);
    setFileError('');
    setSubmissionNotes('');
    setUploadProgress(0);
  };

  const refMaterial = selectedAsg?.referenceMaterialId
    ? STUDY_MATERIALS.find((m) => m.id === selectedAsg.referenceMaterialId)
    : null;

  const canUpload =
    selectedAsg &&
    selectedAsg.status !== 'Evaluated' &&
    (selectedAsg.status !== 'Submitted' || selectedAsg.allowResubmission);

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Assignments</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track deadlines, upload submissions, and review instructor evaluations
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assignments..."
              className="input-field pl-10 sm:w-60"
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const count =
            tab === 'All'
              ? assignments.length
              : assignments.filter((a) => a.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                statusFilter === tab
                  ? 'bg-brand text-white border-brand shadow-sm'
                  : 'bg-white text-navy border-slate-200 hover:bg-ice-soft/60'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAssignments} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments found"
          description="Try changing your status filter or clearing the search query."
          action={
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setSearch('');
              }}
              className="btn-secondary"
            >
              Show All Assignments
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {paginated.map((asg) => {
              const course = COURSES.find((c) => c.id === asg.courseId);
              return (
                <div
                  key={asg.id}
                  className="lms-card-hover p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-brand">
                        {course?.code}
                      </span>
                      <Badge variant={statusVariant(asg.status)}>{asg.status}</Badge>
                    </div>

                    <h3 className="font-bold text-base text-navy mt-2 line-clamp-2">
                      {asg.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">{asg.subjectName}</p>
                    <p className="text-xs text-slate-600 mt-2.5 line-clamp-2">
                      {asg.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                      <div>
                        <span className="block text-slate-400">Assigned</span>
                        <span className="font-semibold text-navy">
                          {formatDate(asg.assignedDate)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Deadline</span>
                        <span className="font-semibold text-navy">
                          {formatDate(asg.deadline)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-navy">
                        {asg.evaluation
                          ? `Score: ${asg.evaluation.marksObtained}/${asg.maxMarks}`
                          : `Max Marks: ${asg.maxMarks}`}
                      </span>

                      <button
                        type="button"
                        onClick={() => setSelectedAsg(asg)}
                        className="btn-primary py-1.5 px-3.5 text-xs"
                      >
                        {asg.status === 'Pending' || asg.status === 'Overdue'
                          ? 'Open & Submit'
                          : 'View Details'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            currentPage={page}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Assignment Details & Submission Modal */}
      <Modal
        isOpen={Boolean(selectedAsg)}
        onClose={closeModal}
        title={selectedAsg?.title || 'Assignment Details'}
        subtitle={
          selectedAsg
            ? `${COURSES.find((c) => c.id === selectedAsg.courseId)?.title} • ${
                selectedAsg.subjectName
              }`
            : ''
        }
        size="lg"
      >
        {selectedAsg && (
          <div className="space-y-5">
            {/* Metadata Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-surface-bg border border-slate-200/70 text-xs">
              <div>
                <span className="text-slate-400 block">Status</span>
                <div className="mt-1">
                  <Badge variant={statusVariant(selectedAsg.status)}>
                    {selectedAsg.status}
                  </Badge>
                </div>
              </div>
              <div>
                <span className="text-slate-400 block">Deadline</span>
                <span className="font-semibold text-navy mt-1 block">
                  {formatDateTime(selectedAsg.deadline)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Maximum Marks</span>
                <span className="font-semibold text-navy mt-1 block">
                  {selectedAsg.maxMarks} Marks
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Accepted Files</span>
                <span className="font-semibold text-navy mt-1 block">
                  {selectedAsg.acceptedFormats.join(', ')} (≤ {selectedAsg.maxFileSizeMb} MB)
                </span>
              </div>
            </div>

            {/* Instructions */}
            <div>
              <h4 className="text-sm font-bold text-navy mb-1.5">Instructions</h4>
              <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                {selectedAsg.instructions}
              </p>
            </div>

            {/* Question File */}
            {selectedAsg.questionFile && (
              <div className="p-4 rounded-xl bg-accent-purpleSoft/50 border border-purple-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white text-accent-purple flex items-center justify-center shrink-0 border border-purple-200/70">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-navy">
                      Question File: {selectedAsg.questionFile.title}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {selectedAsg.questionFile.fileName} • {selectedAsg.questionFile.fileSize}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewQuestion(selectedAsg.questionFile)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <a
                    href={selectedAsg.questionFile.fileUrl}
                    download={selectedAsg.questionFile.fileName}
                    onClick={() =>
                      toast.success(`Downloading ${selectedAsg.questionFile.fileName}`)
                    }
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </a>
                </div>
              </div>
            )}

            {/* Reference Document */}
            {refMaterial && (
              <div className="p-3.5 rounded-xl bg-ice-soft/50 border border-ice flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-navy">
                    Reference Material: {refMaterial.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {refMaterial.fileName} • {refMaterial.fileSize}
                  </p>
                </div>
                <Link
                  to={`/materials?search=${encodeURIComponent(refMaterial.title)}`}
                  className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                >
                  Open Notes
                </Link>
              </div>
            )}

            {/* Evaluation Block */}
            {selectedAsg.evaluation && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Evaluation Result
                  </h4>
                  <span className="text-base font-bold text-emerald-800">
                    {selectedAsg.evaluation.marksObtained} / {selectedAsg.maxMarks} Marks
                  </span>
                </div>
                <p className="text-xs text-emerald-800">
                  <strong>Teacher Feedback:</strong> {selectedAsg.evaluation.feedback}
                </p>
                <p className="text-[11px] text-emerald-700">
                  Evaluated on {formatDateTime(selectedAsg.evaluation.evaluatedAt)}
                </p>
              </div>
            )}

            {/* Submission History */}
            {selectedAsg.submissions?.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-navy mb-2">Submission History</h4>
                <div className="space-y-2">
                  {selectedAsg.submissions.map((sub, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileCheck2 className="w-4 h-4 text-brand shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-navy truncate">
                            v{sub.version} — {sub.fileName} ({sub.fileSize})
                          </p>
                          {sub.notes && (
                            <p className="text-slate-500 truncate">{sub.notes}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-slate-500 shrink-0 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDateTime(sub.submittedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upload Form */}
            {canUpload && (
              <div className="p-4 rounded-2xl border-2 border-dashed border-ice bg-ice-soft/20 space-y-3">
                <h4 className="text-sm font-bold text-navy flex items-center gap-2">
                  <FileUp className="w-4 h-4 text-brand" />
                  {selectedAsg.submissions?.length > 0
                    ? 'Resubmit Assignment'
                    : 'Upload Assignment Submission'}
                </h4>

                <input
                  type="file"
                  accept={selectedAsg.acceptedFormats.join(',')}
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand file:text-white hover:file:bg-brand-hover cursor-pointer"
                />

                {selectedFile && (
                  <p className="text-xs text-emerald-700 font-medium">
                    Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                  </p>
                )}

                {fileError && (
                  <p className="text-xs text-rose-600 font-medium">{fileError}</p>
                )}

                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">
                    Submission Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={submissionNotes}
                    onChange={(e) => setSubmissionNotes(e.target.value)}
                    placeholder="Add comments for your instructor..."
                    className="input-field"
                  />
                </div>

                {uploading && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-brand font-semibold">
                      <span>Uploading submission...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-brand transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!selectedFile || uploading}
                  onClick={() => setConfirmSubmit(true)}
                  className="btn-primary"
                >
                  <Upload className="w-4 h-4" />
                  {selectedAsg.submissions?.length > 0
                    ? 'Submit Updated Version'
                    : 'Submit Assignment'}
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        onConfirm={executeSubmission}
        title="Confirm Assignment Submission"
        message={`Upload "${selectedFile?.name}" for "${selectedAsg?.title}"?`}
        confirmText="Submit File"
      />

      {/* Question File PDF Preview Modal */}
      <Modal
        isOpen={Boolean(previewQuestion)}
        onClose={() => setPreviewQuestion(null)}
        title={previewQuestion?.title || 'Assignment Question File'}
        subtitle={`${previewQuestion?.fileName} • ${previewQuestion?.fileSize}`}
        size="xl"
        footer={
          previewQuestion && (
            <>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="btn-secondary"
              >
                Close
              </button>
              <a
                href={previewQuestion.fileUrl}
                download={previewQuestion.fileName}
                onClick={() => toast.success(`Downloading ${previewQuestion.fileName}`)}
                className="btn-primary"
              >
                <Download className="w-4 h-4" />
                Download Question PDF
              </a>
            </>
          )
        }
      >
        {previewQuestion && (
          <div className="w-full h-[65vh] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <iframe
              src={previewQuestion.fileUrl}
              title={previewQuestion.title}
              className="w-full h-full"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
