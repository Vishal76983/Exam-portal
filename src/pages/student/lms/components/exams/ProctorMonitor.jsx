import { Camera, Mic, ShieldCheck } from 'lucide-react';
import Badge from '../common/Badge';

export default function ProctorMonitor({
  attachVideoStream,
  micLevel = 0,
  logs = [],
  warningCounts = {},
  audioFlagsCount = 0,
}) {
  const totalWarnings = Object.values(warningCounts).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0
  );

  return (
    <div className="lms-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold text-navy flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-brand" />
          Live Proctoring
        </h2>
        <Badge variant={totalWarnings > 0 ? 'amber' : 'green'}>
          {totalWarnings > 0 ? `${totalWarnings} Warning${totalWarnings > 1 ? 's' : ''}` : 'Active'}
        </Badge>
      </div>

      <div className="relative rounded-xl overflow-hidden bg-navy-900 aspect-video border border-slate-200">
        <video
          ref={attachVideoStream}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover scale-x-[-1]"
        />
        <span className="absolute top-2 left-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <Camera className="w-3 h-3" />
          CAM LIVE
        </span>
      </div>

      <div className="space-y-2 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 font-medium text-navy">
            <Mic className="w-3.5 h-3.5 text-brand" />
            Mic Audio
          </span>
          <div className="flex-1 max-w-[120px] h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-150"
              style={{ width: `${micLevel}%` }}
            />
          </div>
        </div>

        {audioFlagsCount > 0 && (
          <p className="text-accent-purple font-medium">
            Suspicious audio flags: {audioFlagsCount}
          </p>
        )}

        {logs.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-1 max-h-24 overflow-y-auto">
            {logs.slice(0, 3).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 text-[10px] text-slate-600"
              >
                <span className="truncate">{entry.label}</span>
                <span
                  className={`font-bold shrink-0 ${
                    entry.action === 'TERMINATED'
                      ? 'text-rose-600'
                      : entry.action === 'FLAGGED'
                      ? 'text-accent-purple'
                      : 'text-amber-700'
                  }`}
                >
                  {entry.action}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
