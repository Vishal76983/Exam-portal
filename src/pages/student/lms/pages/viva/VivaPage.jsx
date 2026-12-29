import { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  UserCheck,
  Video,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { vivaService } from '../../services/vivaService';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { CardGridSkeleton } from '../../components/common/SkeletonLoader';
import { formatDateTime } from '../../utils/formatters';
import JitsiMeetingModal from '../../../../../components/common/JitsiMeetingModal.jsx';

export default function VivaPage() {
  const { user } = useAuth();
  const [vivas, setVivas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');
  const [meetingViva, setMeetingViva] = useState(null);

  const loadVivas = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await vivaService.getVivas();
      setVivas(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVivas();
  }, []);

  const filtered =
    filter === 'All' ? vivas : vivas.filter((v) => v.status === filter);

  const badgeVariant = (status) => {
    if (status === 'Upcoming' || status === 'Live') return 'blue';
    if (status === 'Completed') return 'green';
    if (status === 'Cancelled') return 'red';
    return 'slate';
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Viva Examinations</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Scheduled oral assessments, live session links, and examiner evaluations
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', 'Upcoming', 'Live', 'Completed', 'Cancelled'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                filter === tab
                  ? 'bg-brand text-white border-brand'
                  : 'bg-white text-navy border-slate-200 hover:bg-ice-soft/60'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <CardGridSkeleton count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadVivas} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No viva examinations found"
          description="Scheduled and completed oral vivas will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((viva) => (
            <div key={viva.id} className="lms-card p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-ice-soft text-brand flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-bold text-base text-navy">{viva.title}</h2>
                      <p className="text-xs text-slate-500">
                        {viva.courseName} {viva.batch ? `• Batch ${viva.batch}` : ''}
                      </p>
                    </div>
                  </div>
                  <Badge variant={badgeVariant(viva.status)}>
                    {viva.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface-bg text-xs">
                  <div className="flex items-center gap-2 text-navy">
                    <CalendarClock className="w-4 h-4 text-brand shrink-0" />
                    <span>
                      {formatDateTime(viva.scheduledAt)} ({viva.durationMinutes} mins)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-navy">
                    <UserCheck className="w-4 h-4 text-brand shrink-0" />
                    <span>{viva.examinerName}</span>
                  </div>
                </div>

                {viva.topics && (
                  <p className="text-xs text-slate-600">
                    <strong className="text-navy">Topics:</strong> {viva.topics}
                  </p>
                )}

                {viva.instructions?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold text-navy mb-1.5">Instructions</h3>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                      {viva.instructions.map((ins, i) => (
                        <li key={i}>{ins}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {viva.status === 'Completed' && viva.isScorePublished && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Published Viva Score
                      </span>
                      <span className="text-sm font-bold text-emerald-800">
                        {viva.marksObtained ?? '—'} / {viva.maximumMarks} Marks
                      </span>
                    </div>
                    {viva.feedback && (
                      <p className="text-xs text-emerald-800">
                        <strong>Examiner Feedback:</strong> {viva.feedback}
                      </p>
                    )}
                  </div>
                )}

                {viva.status === 'Completed' && !viva.isScorePublished && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                    <Clock className="w-4 h-4 shrink-0" />
                    Viva evaluation is awaiting Admin verification and publication.
                  </div>
                )}

                {viva.status === 'Cancelled' && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                    This viva session has been cancelled by faculty.
                  </div>
                )}
              </div>

              {(viva.status === 'Upcoming' || viva.status === 'Live') && viva.sessionLink && (
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    {viva.examinerRole}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMeetingViva(viva)}
                    className="btn-primary text-xs shrink-0"
                  >
                    Join Viva Session
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <JitsiMeetingModal
        isOpen={Boolean(meetingViva)}
        title={meetingViva?.title || 'Viva Session'}
        meetingUrl={meetingViva?.sessionLink || ''}
        meetingPlatform={meetingViva?.meetingPlatform || 'Jitsi Meet'}
        displayName={user?.name || 'Student'}
        roleLabel="Student"
        subtitle={meetingViva ? `${meetingViva.courseName}` : ''}
        onClose={() => setMeetingViva(null)}
      />
    </div>
  );
}
