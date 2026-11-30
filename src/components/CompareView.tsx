import React from 'react';
import { HelpCircle, ThumbsDown } from 'lucide-react';
import { PERSONA_PRESETS } from '../data/videos';
import { DiversityMetrics, RankedVideo } from '../types';
import { formatViews } from '../utils/format';
import { VideoThumbnail } from './VideoThumbnail';

interface CompareViewProps {
  normalFeed: RankedVideo[];
  freshFeed: RankedVideo[];
  normalMetrics: DiversityMetrics;
  freshMetrics: DiversityMetrics;
  activePersona: string;
  onApplyPersona: (personaId: string) => void;
  onWatch: (ranked: RankedVideo) => void;
  onExplain: (ranked: RankedVideo) => void;
  onLessLikeThis: (ranked: RankedVideo) => void;
}

export const CompareView: React.FC<CompareViewProps> = ({
  normalFeed,
  freshFeed,
  normalMetrics,
  freshMetrics,
  activePersona,
  onApplyPersona,
  onWatch,
  onExplain,
  onLessLikeThis,
}) => {
  const diversityGain = freshMetrics.shannonDiversity - normalMetrics.shannonDiversity;
  const noveltyGain = freshMetrics.avgPairwiseNovelty - normalMetrics.avgPairwiseNovelty;

  // Count consecutive streak position for visual clarity in Normal mode
  const computeStreakNote = (list: RankedVideo[], idx: number): string | null => {
    const cur = list[idx].video.category;
    let streak = 1;
    for (let i = idx - 1; i >= 0; i--) {
      if (list[i].video.category === cur) streak++;
      else break;
    }
    if (streak >= 2) {
      return `${streak}x consecutive in ${cur}`;
    }
    return null;
  };

  return (
    <section aria-labelledby="compare-heading" className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1
            id="compare-heading"
            className="font-display text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            Standard Algorithm vs. FreshFeed
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Both columns evaluate the exact same 64-video catalog and your live TF-IDF
            profile. Compare greedy similarity ranking against MMR diversity re-ranking.
          </p>
        </div>

        {/* Quick Persona Switcher to test Echo Chambers */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-slate-500">Test profile:</span>
          {PERSONA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPersona(preset.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activePersona === preset.id
                  ? 'border-teal-600 bg-teal-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Live Side-by-Side Metric Delta Table */}
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-4">
        <div>
          <div className="text-xs text-slate-500">Shannon Diversity</div>
          <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-xl font-bold text-teal-700">
              {freshMetrics.shannonDiversity}%
            </span>
            <span className="text-xs text-slate-500">
              vs {normalMetrics.shannonDiversity}%
            </span>
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-teal-700 tabular-nums">
            {diversityGain >= 0 ? `+${diversityGain}%` : `${diversityGain}%`} lift
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500">Categories Represented</div>
          <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-xl font-bold text-teal-700">
              {freshMetrics.uniqueCategories}/8
            </span>
            <span className="text-xs text-slate-500">
              vs {normalMetrics.uniqueCategories}/8
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Across top 12 picks</div>
        </div>

        <div>
          <div className="text-xs text-slate-500">Pairwise Topic Novelty</div>
          <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-xl font-bold text-teal-700">
              {freshMetrics.avgPairwiseNovelty}%
            </span>
            <span className="text-xs text-slate-500">
              vs {normalMetrics.avgPairwiseNovelty}%
            </span>
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-teal-700 tabular-nums">
            {noveltyGain >= 0 ? `+${noveltyGain}%` : `${noveltyGain}%`} less overlap
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500">Max Category Streak</div>
          <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-xl font-bold text-teal-700">
              {freshMetrics.maxCategoryStreak}
            </span>
            <span className="text-xs text-amber-700">
              vs {normalMetrics.maxCategoryStreak} in Normal
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Consecutive same-topic</div>
        </div>
      </div>

      {/* Two Comparison Columns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Normal Algorithm */}
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 rounded-t-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-slate-900">
                Normal Algorithm (Greedy Similarity)
              </h2>
              <span className="font-mono text-xs font-medium text-amber-700 tabular-nums">
                {normalMetrics.topCategoryShare}% single-category focus
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Ranks solely by cosine similarity + view count, clustering top picks inside
              one bubble.
            </p>
          </div>

          <ul className="divide-y divide-slate-100">
            {normalFeed.map((ranked, idx) => {
              const streakNote = computeStreakNote(normalFeed, idx);
              return (
                <li key={ranked.video.id} className="p-4 hover:bg-slate-50/60 transition-colors">
                  <div className="flex gap-3.5">
                    <button
                      type="button"
                      onClick={() => onWatch(ranked)}
                      className="group w-36 shrink-0 cursor-pointer"
                    >
                      <VideoThumbnail video={ranked.video} compact />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                        <span className="font-mono font-semibold text-slate-500">
                          #{ranked.rank} · {ranked.video.category}
                        </span>
                        <span className="font-mono text-slate-500">
                          {Math.round(ranked.explanation.cosineSimilarity * 100)}% match
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onWatch(ranked)}
                        className="mt-1 block text-left font-display text-sm font-semibold text-slate-900 hover:text-teal-700 line-clamp-2 cursor-pointer"
                      >
                        {ranked.video.title}
                      </button>

                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        {ranked.video.channel} · {formatViews(ranked.video.views)}
                      </p>

                      {streakNote && (
                        <p className="mt-1 text-[11px] font-medium text-amber-700">
                          Repetition warning: {streakNote}
                        </p>
                      )}

                      <div className="mt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onExplain(ranked)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          <HelpCircle className="h-3 w-3" />
                          Why
                        </button>
                        <button
                          type="button"
                          onClick={() => onLessLikeThis(ranked)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-rose-700 cursor-pointer"
                        >
                          <ThumbsDown className="h-3 w-3" />
                          Less Like This
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right: FreshFeed Algorithm */}
        <div className="rounded-xl border border-teal-200 bg-white">
          <div className="border-b border-teal-100 bg-teal-50/50 px-5 py-4 rounded-t-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-slate-900">
                FreshFeed Algorithm (TF-IDF + MMR Diversity)
              </h2>
              <span className="font-mono text-xs font-medium text-teal-700 tabular-nums">
                {freshMetrics.uniqueCategories} categories balanced
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Balances TF-IDF relevance with pairwise novelty and category streak guards.
            </p>
          </div>

          <ul className="divide-y divide-slate-100">
            {freshFeed.map((ranked) => (
              <li key={ranked.video.id} className="p-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex gap-3.5">
                  <button
                    type="button"
                    onClick={() => onWatch(ranked)}
                    className="group w-36 shrink-0 cursor-pointer"
                  >
                    <VideoThumbnail video={ranked.video} compact />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span className="font-mono font-semibold text-teal-700">
                        #{ranked.rank} · {ranked.video.category}
                      </span>
                      <span className="font-mono text-slate-500">
                        {Math.round(ranked.explanation.cosineSimilarity * 100)}% match
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onWatch(ranked)}
                      className="mt-1 block text-left font-display text-sm font-semibold text-slate-900 hover:text-teal-700 line-clamp-2 cursor-pointer"
                    >
                      {ranked.video.title}
                    </button>

                    <p className="mt-1 text-xs text-slate-500 tabular-nums">
                      {ranked.video.channel} · {formatViews(ranked.video.views)}
                    </p>

                    <p className="mt-1 text-[11px] text-slate-600 line-clamp-1">
                      {ranked.explanation.bridgeReason}
                    </p>

                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onExplain(ranked)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-900 cursor-pointer"
                      >
                        <HelpCircle className="h-3 w-3" />
                        Why This Video
                      </button>
                      <button
                        type="button"
                        onClick={() => onLessLikeThis(ranked)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-rose-700 cursor-pointer"
                      >
                        <ThumbsDown className="h-3 w-3" />
                        Less Like This
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
