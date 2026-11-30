import React from 'react';
import { RefreshCw } from 'lucide-react';
import { RankedVideo } from '../types';
import { VideoCard } from './VideoCard';

interface DiscoverNewSectionProps {
  items: RankedVideo[];
  watchedIds: Set<string>;
  onShuffle: () => void;
  onWatch: (ranked: RankedVideo) => void;
  onExplain: (ranked: RankedVideo) => void;
  onLessLikeThis: (ranked: RankedVideo) => void;
  isStandalone?: boolean;
}

export const DiscoverNewSection: React.FC<DiscoverNewSectionProps> = ({
  items,
  watchedIds,
  onShuffle,
  onWatch,
  onExplain,
  onLessLikeThis,
  isStandalone = false,
}) => {
  return (
    <section
      aria-labelledby="discover-new-heading"
      className={isStandalone ? '' : 'border-t border-slate-200 pt-10'}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="discover-new-heading"
            className="font-display text-xl font-bold text-slate-900 sm:text-2xl"
          >
            Discover Something New
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Videos from categories outside your saved interests, chosen via cross-domain
            TF-IDF concept bridges rather than repetitive clicks.
          </p>
        </div>

        <button
          type="button"
          onClick={onShuffle}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
          Shuffle Horizons
        </button>
      </div>

      {items.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((ranked) => (
            <div key={ranked.video.id} className="flex flex-col gap-2">
              <VideoCard
                ranked={ranked}
                isWatched={watchedIds.has(ranked.video.id)}
                onWatch={onWatch}
                onExplain={onExplain}
                onLessLikeThis={onLessLikeThis}
              />
              <p className="px-1 text-xs leading-relaxed text-slate-600">
                {ranked.explanation.bridgeReason}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-800">
            No unexplored categories left to surface right now.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Deselect a few categories in Tune Interests or restore demoted videos to reopen
            new horizons.
          </p>
        </div>
      )}
    </section>
  );
};
