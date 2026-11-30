import React from 'react';
import { X, Play, ThumbsDown } from 'lucide-react';
import { RankedVideo } from '../types';

interface WhyVideoModalProps {
  ranked: RankedVideo | null;
  onClose: () => void;
  onWatch: (ranked: RankedVideo) => void;
  onLessLikeThis: (ranked: RankedVideo) => void;
}

export const WhyVideoModal: React.FC<WhyVideoModalProps> = ({
  ranked,
  onClose,
  onWatch,
  onLessLikeThis,
}) => {
  if (!ranked) return null;

  const { video, rank, explanation } = ranked;
  const maxContribution =
    explanation.matchedTerms.length > 0
      ? Math.max(...explanation.matchedTerms.map((m) => m.contribution), 0.01)
      : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="why-video-heading"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-medium text-teal-700">
              Why This Video · Rank #{rank}
            </p>
            <h2
              id="why-video-heading"
              className="mt-1 font-display text-lg font-bold text-slate-900 leading-snug"
            >
              {video.title}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {video.channel} · {video.category} · {video.duration}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close explanation"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Primary reasoning */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700">
              Recommendation Summary
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {explanation.bridgeReason}
            </p>
            <p className="mt-1 text-xs text-slate-500">{explanation.algorithmNote}</p>
          </div>

          {/* Numeric score breakdown */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-y border-slate-100 py-4">
            <div>
              <div className="text-xs text-slate-500">Cosine Match</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {(explanation.cosineSimilarity * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">MMR Penalty</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                −{explanation.diversityPenalty.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Streak Penalty</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                −{explanation.categoryStreakPenalty.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Final Score</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-teal-700 tabular-nums">
                {explanation.finalScore.toFixed(3)}
              </div>
            </div>
          </div>

          {/* TF-IDF Matched Terms */}
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-700">
                Top Contributing TF-IDF Terms
              </h3>
              <span className="font-mono text-[11px] text-slate-500">
                Dot-product weight
              </span>
            </div>

            {explanation.matchedTerms.length > 0 ? (
              <div className="mt-3 space-y-2.5">
                {explanation.matchedTerms.map((term) => {
                  const pct = Math.max(8, Math.round((term.contribution / maxContribution) * 100));
                  return (
                    <div key={term.term} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{term.term}</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          +{term.contribution.toFixed(3)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-teal-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Surfaced via FreshFeed diversity exploration to broaden beyond exact keyword matches.
              </p>
            )}
          </div>

          {/* Video Tags */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700">Indexed Topic Terms</h3>
            <p className="mt-1.5 text-xs text-slate-600">
              {video.tags.join(' · ')}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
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
          <button
            type="button"
            onClick={() => {
              onClose();
              onWatch(ranked);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Watch Video
          </button>
        </div>
      </div>
    </div>
  );
};
