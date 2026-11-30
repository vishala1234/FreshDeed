import React from 'react';
import { HelpCircle, ThumbsDown, Check } from 'lucide-react';
import { RankedVideo } from '../types';
import { formatPublishedAge, formatViews } from '../utils/format';
import { VideoThumbnail } from './VideoThumbnail';

interface VideoCardProps {
  ranked: RankedVideo;
  isWatched: boolean;
  onWatch: (ranked: RankedVideo) => void;
  onExplain: (ranked: RankedVideo) => void;
  onLessLikeThis: (ranked: RankedVideo) => void;
  compact?: boolean;
  showRank?: boolean;
}

export const VideoCard: React.FC<VideoCardProps> = ({
  ranked,
  isWatched,
  onWatch,
  onExplain,
  onLessLikeThis,
  compact = false,
  showRank = false,
}) => {
  const { video, rank, explanation } = ranked;

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 transition-colors duration-150 hover:border-slate-300">
      <div>
        <button
          type="button"
          onClick={() => onWatch(ranked)}
          className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 rounded-lg"
        >
          <VideoThumbnail video={video} compact={compact} />
        </button>

        <div className="mt-3 space-y-1.5">
          {/* Quiet 1-line unboxed kicker with rank/match info */}
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
            <span className="truncate font-medium text-teal-700">
              {explanation.isSerendipityPick ? 'New Horizon' : video.category}
            </span>
            <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap shrink-0">
              {showRank ? `#${rank} · ` : ''}
              {Math.round(explanation.cosineSimilarity * 100)}% match
            </span>
          </div>

          <button
            type="button"
            onClick={() => onWatch(ranked)}
            className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 rounded"
          >
            <h3
              className={`font-display font-semibold leading-snug text-slate-900 group-hover:text-teal-700 transition-colors duration-150 line-clamp-2 ${
                compact ? 'text-sm' : 'text-[15px]'
              }`}
            >
              {video.title}
            </h3>
          </button>

          <p className="text-xs text-slate-600 truncate">
            {video.channel}
            {isWatched && (
              <span className="ml-2 inline-flex items-center gap-1 text-teal-700 font-medium">
                <Check className="h-3 w-3" aria-hidden="true" />
                Watched
              </span>
            )}
          </p>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 tabular-nums truncate">
            <span>{video.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatViews(video.views)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatPublishedAge(video.publishedDaysAgo)}</span>
          </div>
        </div>
      </div>

      {/* Action row */}
      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <button
          type="button"
          onClick={() => onExplain(ranked)}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600"
        >
          <HelpCircle className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
          Why This Video
        </button>

        <button
          type="button"
          onClick={() => onLessLikeThis(ranked)}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-600"
        >
          <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
          Less Like This
        </button>
      </div>
    </article>
  );
};
