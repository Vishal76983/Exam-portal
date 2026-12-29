import { useEffect, useRef, useState } from 'react';
import {
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDurationSeconds } from '../../utils/formatters';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function VideoPlayer({
  lecture,
  onSaveProgress,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const lastSavedRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(lecture?.lastPosition || 0);
  const [duration, setDuration] = useState(lecture?.durationSeconds || 60);
  const [videoError, setVideoError] = useState(false);

  // Restore saved position when lecture changes
  useEffect(() => {
    setIsPlaying(false);
    setVideoError(false);
    const saved = lecture?.lastPosition || 0;
    setCurrentTime(saved);
    setDuration(lecture?.durationSeconds || 60);
    lastSavedRef.current = saved;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.load();
    }
  }, [lecture?.id]);

  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.duration && !Number.isNaN(vid.duration)) {
      setDuration(vid.duration);
    }
    const resumeAt = lecture?.lastPosition || 0;
    if (resumeAt > 0 && resumeAt < (vid.duration || duration) - 2) {
      vid.currentTime = resumeAt;
      setCurrentTime(resumeAt);
    }
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const t = vid.currentTime;
    const d = vid.duration || duration;
    setCurrentTime(t);

    // Save periodically every 3 seconds of playback
    if (Math.abs(t - lastSavedRef.current) >= 3) {
      lastSavedRef.current = t;
      onSaveProgress(lecture.id, t, d);
    }
  };

  const handlePauseOrEnd = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setIsPlaying(false);
    onSaveProgress(lecture.id, vid.currentTime, vid.duration || duration);
  };

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (e) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (videoRef.current) {
      videoRef.current.currentTime = nextTime;
      onSaveProgress(lecture.id, nextTime, videoRef.current.duration || duration);
    }
  };

  const handleSpeedChange = (nextSpeed) => {
    setSpeed(nextSpeed);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextSpeed;
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  const progressPct = duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={containerRef}
      className="rounded-2xl overflow-hidden bg-navy-900 border border-navy-700 shadow-card"
    >
      <div className="relative aspect-video bg-black flex items-center justify-center">
        {!videoError ? (
          <video
            ref={videoRef}
            src={lecture.videoUrl}
            poster={lecture.thumbnailUrl || undefined}
            playsInline
            preload="metadata"
            onClick={togglePlay}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onPlay={() => setIsPlaying(true)}
            onPause={handlePauseOrEnd}
            onEnded={() => {
              setIsPlaying(false);
              onSaveProgress(lecture.id, duration, duration);
            }}
            onError={() => setVideoError(true)}
            className="w-full h-full object-contain cursor-pointer"
          />
        ) : (
          <div className="text-center p-6 text-slate-300 space-y-2">
            <p className="text-sm font-semibold text-white">
              Video stream unavailable offline
            </p>
            <p className="text-xs text-slate-400 max-w-md">
              Connect to the internet or configure a local Spring Boot streaming endpoint for{' '}
              <code className="text-ice">{lecture.videoUrl}</code>.
            </p>
          </div>
        )}

        {lecture.lastPosition > 2 && !isPlaying && !videoError && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute bottom-4 left-4 px-3 py-1.5 rounded-xl bg-navy/90 text-ice text-xs font-semibold border border-ice/40 hover:bg-brand hover:text-white transition-colors"
          >
            Resume from {formatDurationSeconds(lecture.lastPosition)}
          </button>
        )}
      </div>

      {/* Custom Player Controls */}
      <div className="bg-navy px-4 py-3 text-white space-y-2.5">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-ice w-12">
            {formatDurationSeconds(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.floor(duration) || 1}
            value={Math.floor(currentTime)}
            onChange={handleSeek}
            aria-label="Seek video progress"
            className="flex-1 accent-[#3478C8] cursor-pointer h-1.5"
          />
          <span className="text-[11px] font-mono text-slate-300 w-12 text-right">
            {formatDurationSeconds(duration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="p-2 rounded-xl bg-brand hover:bg-brand-hover text-white transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (videoRef.current) {
                  videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
                }
              }}
              title="Rewind 10s"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              10s
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <span className="text-xs text-ice font-medium ml-2">
              Watched: {progressPct}%
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-white/10 rounded-xl p-0.5">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSpeedChange(s)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    speed === s ? 'bg-brand text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
            >
              <Maximize className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
