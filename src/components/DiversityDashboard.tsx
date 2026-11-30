import React from 'react';
import {
  DiversityMetrics,
  LessLikeThisFeedback,
  UserProfileState,
  VideoItem,
} from '../types';

interface DiversityDashboardProps {
  freshMetrics: DiversityMetrics;
  normalMetrics: DiversityMetrics;
  topProfileTerms: Array<{ term: string; weight: number }>;
  profile: UserProfileState;
  feedbackLog: LessLikeThisFeedback[];
  videoMap: Map<string, VideoItem>;
  onChangeDiversityBalance: (val: number) => void;
  onUndoLessLikeThis: (videoId: string) => void;
  onToggleWatched: (videoId: string) => void;
  onOpenInterests: () => void;
}

export const DiversityDashboard: React.FC<DiversityDashboardProps> = ({
  freshMetrics,
  normalMetrics,
  topProfileTerms,
  profile,
  feedbackLog,
  videoMap,
  onChangeDiversityBalance,
  onUndoLessLikeThis,
  onToggleWatched,
  onOpenInterests,
}) => {
  const maxTermWeight =
    topProfileTerms.length > 0 ? Math.max(...topProfileTerms.map((t) => t.weight), 0.01) : 1;

  const shannonDelta = freshMetrics.shannonDiversity - normalMetrics.shannonDiversity;
  const noveltyDelta = freshMetrics.avgPairwiseNovelty - normalMetrics.avgPairwiseNovelty;

  return (
    <section aria-labelledby="dashboard-heading" className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id="dashboard-heading"
            className="font-display text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            Diversity Score Dashboard
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Real-time metrics computed over your top 12 recommended videos using Shannon
            entropy, category coverage, and pairwise TF-IDF dissimilarity.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenInterests}
          className="self-start rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Adjust Interests & Signals
        </button>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Shannon Diversity Index
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-slate-900">
              {freshMetrics.shannonDiversity}%
            </span>
            <span className="text-xs font-medium text-teal-700">
              {shannonDelta >= 0 ? `+${shannonDelta}%` : `${shannonDelta}%`} vs Normal
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Measures how evenly recommendations span categories (100% = uniform balance).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Category Coverage
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-slate-900">
              {freshMetrics.uniqueCategories} / 8
            </span>
            <span className="text-xs text-slate-500">
              Normal: {normalMetrics.uniqueCategories} / 8
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Distinct topic domains surfaced in your primary feed window.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Pairwise Novelty (ILD)
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-slate-900">
              {freshMetrics.avgPairwiseNovelty}%
            </span>
            <span className="text-xs font-medium text-teal-700">
              {noveltyDelta >= 0 ? `+${noveltyDelta}%` : `${noveltyDelta}%`} vs Normal
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Average 1 − cosine similarity between every pair of recommended videos.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Max Same-Category Streak
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-slate-900">
              {freshMetrics.maxCategoryStreak}
            </span>
            <span className="text-xs font-medium text-amber-700">
              Normal: {normalMetrics.maxCategoryStreak} consecutive
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Longest back-to-back run of videos from one category.
          </p>
        </div>
      </div>

      {/* Live Diversity Slider Control Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label
              htmlFor="dashboard-diversity-slider"
              className="font-display text-sm font-semibold text-slate-900"
            >
              MMR Diversity Weight (λ Balance)
            </label>
            <p className="text-xs text-slate-500">
              Drag to observe how FreshFeed trades strict topic similarity for broader
              topical entropy in real time.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-teal-700 tabular-nums shrink-0">
            {Math.round(profile.diversityBalance * 100)}% Exploration
          </span>
        </div>
        <input
          id="dashboard-diversity-slider"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={profile.diversityBalance}
          onChange={(e) => onChangeDiversityBalance(Number(e.target.value))}
          className="mt-3 h-2 w-full cursor-pointer accent-teal-600"
        />
      </div>

      {/* Category Distribution Comparison + TF-IDF Profile Weights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Category Distribution Bars */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Category Distribution (Top 12 Picks)
              </h2>
              <p className="text-xs text-slate-500">
                FreshFeed (teal) vs. Standard Echo-Chamber Mode (slate)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" />
                FreshFeed
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-300" />
                Normal
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-3.5">
            {freshMetrics.categoryDistribution.map((item, idx) => {
              const normalItem = normalMetrics.categoryDistribution[idx];
              return (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{item.category}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      FreshFeed: {item.count} ({item.percentage}%) · Normal:{' '}
                      {normalItem?.count ?? 0} ({normalItem?.percentage ?? 0}%)
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-200"
                        style={{ width: `${Math.max(item.percentage, item.count > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-slate-400 transition-all duration-200"
                        style={{
                          width: `${Math.max(
                            normalItem?.percentage ?? 0,
                            (normalItem?.count ?? 0) > 0 ? 6 : 0
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live TF-IDF Profile Terms */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Active TF-IDF User Vector
            </h2>
            <p className="text-xs text-slate-500">
              Top semantic dimensions computed from your selected interests, watched
              videos, and negative feedback.
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            {topProfileTerms.map((entry) => {
              const pct = Math.max(8, Math.round((entry.weight / maxTermWeight) * 100));
              return (
                <div key={entry.term} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{entry.term}</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {entry.weight.toFixed(3)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-800"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Watched & Less Like This Signal Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-bold text-slate-900">
            Watched Videos Reinforcing Profile ({profile.watchedVideoIds.length})
          </h2>
          {profile.watchedVideoIds.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {profile.watchedVideoIds.map((id) => {
                const v = videoMap.get(id);
                if (!v) return null;
                return (
                  <li
                    key={id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{v.title}</p>
                      <p className="text-slate-500">{v.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleWatched(id)}
                      className="shrink-0 font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Watch any video to add its TF-IDF vector to your interest profile.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-bold text-slate-900">
            "Less Like This" Suppressions ({feedbackLog.length})
          </h2>
          {feedbackLog.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {feedbackLog.map((item) => (
                <li
                  key={item.videoId}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{item.title}</p>
                    <p className="text-slate-500 truncate">
                      Demoted: {item.demotedTerms.join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUndoLessLikeThis(item.videoId)}
                    className="shrink-0 font-medium text-teal-700 hover:underline cursor-pointer"
                  >
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Click "Less Like This" on any video card to suppress similar topics and
              watch your feed re-rank immediately.
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
