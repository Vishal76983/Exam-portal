import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDurationSeconds } from '../../utils/formatters';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

let ytApiPromise = null;

function parseYouTubeSource(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (
      !['youtube.com', 'm.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(
        host
      )
    ) {
      return null;
    }
    const listId = parsed.searchParams.get('list');
    let videoId = parsed.searchParams.get('v');
    if (!videoId && host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] || null;
    }
    if (!videoId && parsed.pathname.startsWith('/embed/')) {
      const seg = parsed.pathname.split('/')[2];
      if (seg && seg !== 'videoseries') videoId = seg;
    }
    if (!listId && !videoId) return null;
    return { isYouTube: true, listId, videoId };
  } catch {
    return null;
  }
}

function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is unavailable'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    const prevReady = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error('YouTube IFrame API failed to initialize.'));
      }
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Unable to load YouTube Player API.'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export default function VideoPlayer({
  lecture,
  onSaveProgress,
  onTimeChange,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const ytMountRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const lastSavedRef = useRef(0);
  const onSaveProgressRef = useRef(onSaveProgress);
  const onTimeChangeRef = useRef(onTimeChange);
  onSaveProgressRef.current = onSaveProgress;
  onTimeChangeRef.current = onTimeChange;

  const ytSource = useMemo(
    () => parseYouTubeSource(lecture?.videoUrl),
    [lecture?.videoUrl]
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(lecture?.lastPosition || 0);
  const [duration, setDuration] = useState(lecture?.durationSeconds || 0);
  const [videoError, setVideoError] = useState(false);

  // Restore saved position when lecture changes
  useEffect(() => {
    setIsPlaying(false);
    setVideoError(false);
    setSpeed(1);
    const saved = lecture?.lastPosition || 0;
    const initDur = lecture?.durationSeconds || 0;
    setCurrentTime(saved);
    setDuration(initDur);
    lastSavedRef.current = saved;
    onTimeChangeRef.current?.(saved, initDur);

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.load();
    }
  }, [lecture?.id]);

  // Initialize YouTube IFrame Player API when lecture is a YouTube video/playlist
  useEffect(() => {
    if (!ytSource || !ytMountRef.current) return undefined;

    let active = true;
    let pollTimer = null;

    const syncYouTubeTime = (forceSave = false) => {
      const player = ytPlayerRef.current;
      if (!player || typeof player.getCurrentTime !== 'function') return;
      const t = Number(player.getCurrentTime() || 0);
      const d = Number(player.getDuration() || 0);
      if (Number.isFinite(t)) setCurrentTime(t);
      if (Number.isFinite(d) && d > 0) setDuration(d);
      onTimeChangeRef.current?.(
        Number.isFinite(t) ? t : 0,
        Number.isFinite(d) && d > 0 ? d : 0
      );

      if (d > 0 && (forceSave || Math.abs(t - lastSavedRef.current) >= 3)) {
        lastSavedRef.current = t;
        onSaveProgressRef.current?.(lecture.id, t, d);
      }
    };

    loadYouTubeIframeApi()
      .then((YT) => {
        if (!active || !ytMountRef.current) return;
        const host = document.createElement('div');
        host.style.width = '100%';
        host.style.height = '100%';
        ytMountRef.current.replaceChildren(host);

        const playerVars = {
          rel: 0,
          modestbranding: 1,
          controls: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        };
        if (ytSource.listId) {
          playerVars.listType = 'playlist';
          playerVars.list = ytSource.listId;
        }

        const playerConfig = {
          width: '100%',
          height: '100%',
          playerVars,
          events: {
            onReady: (event) => {
              if (!active) return;
              const d = Number(event.target.getDuration() || 0);
              if (d > 0) {
                setDuration(d);
                onTimeChangeRef.current?.(lecture?.lastPosition || 0, d);
              }
              const resumeAt = lecture?.lastPosition || 0;
              if (resumeAt > 2 && (!d || resumeAt < d - 2)) {
                event.target.seekTo(resumeAt, true);
              }
              if (muted) event.target.mute();
            },
            onStateChange: (event) => {
              if (!active) return;
              const state = event.data;
              if (state === YT.PlayerState.PLAYING) {
                setIsPlaying(true);
                syncYouTubeTime(true);
                if (!pollTimer) {
                  pollTimer = setInterval(() => syncYouTubeTime(false), 500);
                }
              } else if (state === YT.PlayerState.PAUSED) {
                setIsPlaying(false);
                syncYouTubeTime(true);
              } else if (state === YT.PlayerState.ENDED) {
                setIsPlaying(false);
                syncYouTubeTime(true);
              } else if (state === YT.PlayerState.CUED) {
                syncYouTubeTime(false);
              }
            },
            onError: () => {
              if (active) setVideoError(true);
            },
          },
        };

        if (ytSource.videoId) {
          playerConfig.videoId = ytSource.videoId;
        }

        ytPlayerRef.current = new YT.Player(host, playerConfig);
      })
      .catch(() => {
        if (active) setVideoError(true);
      });

    return () => {
      active = false;
      if (pollTimer) clearInterval(pollTimer);
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore YouTube player cleanup errors.
        }
        ytPlayerRef.current = null;
      }
      if (ytMountRef.current) {
        ytMountRef.current.replaceChildren();
      }
    };
  }, [lecture?.id, ytSource]);

  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const vidDur =
      vid.duration && !Number.isNaN(vid.duration) ? vid.duration : duration;
    setDuration(vidDur);
    const resumeAt = lecture?.lastPosition || 0;
    if (resumeAt > 0 && resumeAt < vidDur - 2) {
      vid.currentTime = resumeAt;
      setCurrentTime(resumeAt);
      onTimeChangeRef.current?.(resumeAt, vidDur);
    } else {
      onTimeChangeRef.current?.(0, vidDur);
    }
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const t = vid.currentTime;
    const d = vid.duration || duration;
    setCurrentTime(t);
    onTimeChangeRef.current?.(t, d);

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
    if (ytSource) {
      const player = ytPlayerRef.current;
      if (!player) return;
      if (isPlaying) {
        player.pauseVideo?.();
      } else {
        player.playVideo?.();
      }
      return;
    }

    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => { });
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (e) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    onTimeChangeRef.current?.(nextTime, duration);

    if (ytSource) {
      const player = ytPlayerRef.current;
      if (player?.seekTo) {
        player.seekTo(nextTime, true);
        if (duration > 0) {
          onSaveProgress(lecture.id, nextTime, duration);
        }
      }
      return;
    }

    if (videoRef.current) {
      videoRef.current.currentTime = nextTime;
      onSaveProgress(lecture.id, nextTime, videoRef.current.duration || duration);
    }
  };

  const handleRewind10 = () => {
    const targetTime = Math.max(0, currentTime - 10);
    setCurrentTime(targetTime);
    onTimeChangeRef.current?.(targetTime, duration);

    if (ytSource) {
      ytPlayerRef.current?.seekTo?.(targetTime, true);
      return;
    }
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
    }
  };

  const handleSpeedChange = (nextSpeed) => {
    setSpeed(nextSpeed);
    if (ytSource) {
      ytPlayerRef.current?.setPlaybackRate?.(nextSpeed);
      return;
    }
    if (videoRef.current) {
      videoRef.current.playbackRate = nextSpeed;
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (ytSource) {
      if (next) ytPlayerRef.current?.mute?.();
      else ytPlayerRef.current?.unMute?.();
      return;
    }
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => { });
    } else {
      containerRef.current.requestFullscreen?.().catch(() => { });
    }
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={containerRef}
      className="rounded-2xl overflow-hidden bg-navy-900 border border-navy-700 shadow-card"
    >
      <div className="relative aspect-video bg-black flex items-center justify-center">
        {videoError ? (
          <div className="text-center p-6 text-slate-300 space-y-3">
            <p className="text-sm font-semibold text-white">
              Video stream unavailable
            </p>
            <p className="text-xs text-slate-400 max-w-md">
              Connect to the internet or open the video source directly for{' '}
              <code className="text-ice break-all">{lecture.videoUrl}</code>.
            </p>
            {ytSource && (
              <a
                href={lecture.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary text-xs inline-flex"
              >
                Open Playlist on YouTube
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        ) : ytSource ? (
          <div ref={ytMountRef} className="w-full h-full" />
        ) : (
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
        )}

        {lecture.lastPosition > 2 && !isPlaying && !videoError && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute bottom-4 left-4 px-3 py-1.5 rounded-xl bg-navy/90 text-ice text-xs font-semibold border border-ice/40 hover:bg-brand hover:text-white transition-colors z-10"
          >
            Resume from {formatDurationSeconds(lecture.lastPosition)}
          </button>
        )}
      </div>

      {/* Custom Player Controls */}
      <div className="bg-navy px-4 py-3 text-white space-y-2.5">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-ice min-w-[46px]">
            {formatDurationSeconds(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.floor(duration) || 1}
            value={Math.min(Math.floor(currentTime), Math.floor(duration) || 1)}
            onChange={handleSeek}
            aria-label="Seek video progress"
            className="flex-1 accent-[#3478C8] cursor-pointer h-1.5"
          />
          <span className="text-[11px] font-mono text-slate-300 min-w-[46px] text-right">
            {duration > 0 ? formatDurationSeconds(duration) : '--:--'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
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
              onClick={handleRewind10}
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

            <span className="text-xs text-white/90 font-mono bg-white/10 px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5 ml-1">
              <Clock className="w-3.5 h-3.5 text-ice" />
              {formatDurationSeconds(currentTime)} /{' '}
              {duration > 0 ? formatDurationSeconds(duration) : '--:--'}
            </span>

            <span className="text-xs text-ice font-medium ml-1">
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
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${speed === s ? 'bg-brand text-white' : 'text-slate-300 hover:text-white'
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
