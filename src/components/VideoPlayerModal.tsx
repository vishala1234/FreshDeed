import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw, ThumbsDown, X } from 'lucide-react';
import { RankedVideo } from '../types';
import { formatPublishedAge, formatViews } from '../utils/format';
import { VideoThumbnail } from './VideoThumbnail';

interface VideoPlayerModalProps {
  ranked: RankedVideo | null;
  isWatched: boolean;
  onClose: () => void;
  onToggleWatched: (videoId: string) => void;
  onLessLikeThis: (ranked: RankedVideo) => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({
  ranked,
  isWatched,
  onClose,
  onToggleWatched,
  onLessLikeThis,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    setElapsed(0);
    setIsPlaying(true);
  }, [ranked?.video.id]);

  useEffect(() => {
    if (!ranked || !isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev >= ranked.video.durationSeconds) {
          setIsPlaying(false);
          return ranked.video.durationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [ranked, isPlaying]);

  if (!ranked) return null;

  const { video, explanation } = ranked;
  const progressPct = Math.min(100, (elapsed / Math.max(1, video.durationSeconds)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-heading"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-teal-700 truncate">
              {video.category} · {video.channel}
            </p>
            <h2
              id="player-heading"
              className="font-display text-lg font-bold text-slate-900 truncate"
            >
              {video.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Simulated Player Viewport */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
            <div className="relative">
              <VideoThumbnail video={video} />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent px-4 pb-3 pt-8">
                {/* Progress Scrubber */}
                <input
                  type="range"
                  aria-label="Seek video timeline"
                  min={0}
                  max={video.durationSeconds}
                  value={elapsed}
                  onChange={(e) => setElapsed(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-teal-500"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-white">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-3 py-1.5 font-medium hover:bg-white/25 transition-colors cursor-pointer"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          Play
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setElapsed(0);
                        setIsPlaying(true);
                      }}
                      aria-label="Restart playback"
                      className="rounded-md p-1.5 text-slate-300 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono tabular-nums text-slate-200">
                      {formatSeconds(elapsed)} / {video.duration}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                    {Math.round(progressPct)}% played
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action & Metadata Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="text-xs text-slate-500 tabular-nums">
              {formatViews(video.views)} · {formatPublishedAge(video.publishedDaysAgo)} ·{' '}
              {Math.round(explanation.cosineSimilarity * 100)}% TF-IDF similarity
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onToggleWatched(video.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  isWatched
                    ? 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
                    : 'bg-teal-700 text-white hover:bg-teal-800'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {isWatched ? 'Watched (Profile Boosted)' : 'Mark Watched & Boost Topic'}
              </button>

              <button
                type="button"
                onClick={() => {
                  onLessLikeThis(ranked);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                Less Like This
              </button>
            </div>
          </div>

          {/* Summary & Takeaways */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                About This Video
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {video.description}
              </p>
              <p className="mt-3 text-xs text-slate-500">
                Topics: {video.tags.join(' · ')}
              </p>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Key Takeaways
              </h3>
              <ul className="mt-2 space-y-2 text-sm text-slate-600">
                {video.takeaways.map((point, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums pt-0.5">
                      0{idx + 1}.
                    </span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Inline Why This Video summary */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-xs font-semibold text-slate-800">
              Why FreshFeed Recommended This
            </h4>
            <p className="mt-1 text-sm text-slate-600">{explanation.bridgeReason}</p>
            <p className="mt-1 text-xs text-slate-500">{explanation.algorithmNote}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
