import React, { useState } from 'react';
import { RotateCcw, X, Plus } from 'lucide-react';
import { PERSONA_PRESETS, POPULAR_KEYWORDS } from '../data/videos';
import {
  CATEGORIES,
  Category,
  LessLikeThisFeedback,
  UserProfileState,
} from '../types';

interface InterestTunerProps {
  isOpen: boolean;
  profile: UserProfileState;
  feedbackLog: LessLikeThisFeedback[];
  onClose: () => void;
  onToggleCategory: (category: Category) => void;
  onToggleKeyword: (keyword: string) => void;
  onAddCustomKeyword: (keyword: string) => void;
  onApplyPersona: (personaId: string) => void;
  onChangeDiversityBalance: (val: number) => void;
  onUndoLessLikeThis: (videoId: string) => void;
  onResetProfile: () => void;
}

export const InterestTuner: React.FC<InterestTunerProps> = ({
  isOpen,
  profile,
  feedbackLog,
  onClose,
  onToggleCategory,
  onToggleKeyword,
  onAddCustomKeyword,
  onApplyPersona,
  onChangeDiversityBalance,
  onUndoLessLikeThis,
  onResetProfile,
}) => {
  const [customInput, setCustomInput] = useState('');

  if (!isOpen) return null;

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim().toLowerCase();
    if (!cleaned) return;
    onAddCustomKeyword(cleaned);
    setCustomInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tuner-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="tuner-title" className="font-display text-lg font-bold text-slate-900">
              Interest & Diversity Controls
            </h2>
            <p className="text-xs text-slate-500">
              Changes recompute TF-IDF vectors and MMR diversity immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interest controls"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">
          {/* Quick Personas */}
          <section>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-700">
                Quick Interest Profiles
              </h3>
              <button
                type="button"
                onClick={onResetProfile}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset All
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PERSONA_PRESETS.map((preset) => {
                const isActive = profile.activePersona === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyPersona(preset.id)}
                    className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'border-teal-600 bg-teal-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">
                      {preset.name}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {preset.summary}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Diversity Slider */}
          <section className="border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="diversity-slider"
                className="text-xs font-semibold text-slate-700"
              >
                Diversity vs. Familiarity Balance
              </label>
              <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums">
                {Math.round(profile.diversityBalance * 100)}% Diversity
              </span>
            </div>
            <input
              id="diversity-slider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={profile.diversityBalance}
              onChange={(e) => onChangeDiversityBalance(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer accent-teal-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-500">
              <span>Tighter Topic Focus</span>
              <span>Balanced MMR</span>
              <span>Broad Exploration</span>
            </div>
          </section>

          {/* Favorite Categories */}
          <section className="border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-700">
                Favorite Categories ({profile.selectedCategories.length}/8)
              </h3>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {CATEGORIES.map((category) => {
                const selected = profile.selectedCategories.includes(category);
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => onToggleCategory(category)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-teal-600 bg-teal-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Favorite Keywords */}
          <section className="border-t border-slate-100 pt-5">
            <h3 className="text-xs font-semibold text-slate-700">
              Topic Keywords (TF-IDF Boost)
            </h3>
            <form onSubmit={handleAddCustom} className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Add topic (e.g. jazz, climate, optics)"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {Array.from(new Set([...POPULAR_KEYWORDS, ...profile.selectedKeywords])).map(
                (kw) => {
                  const selected = profile.selectedKeywords.includes(kw);
                  return (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => onToggleKeyword(kw)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {kw}
                    </button>
                  );
                }
              )}
            </div>
          </section>

          {/* Less Like This Suppression Log */}
          {feedbackLog.length > 0 && (
            <section className="border-t border-slate-100 pt-5">
              <h3 className="text-xs font-semibold text-slate-700">
                Demoted via "Less Like This" ({feedbackLog.length})
              </h3>
              <ul className="mt-2.5 divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {feedbackLog.map((item) => (
                  <li
                    key={item.videoId}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        Demoted terms: {item.demotedTerms.join(', ')}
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
            </section>
          )}
        </div>

        <div className="border-t border-slate-200 px-6 py-3.5 flex items-center justify-between bg-slate-50">
          <span className="text-xs text-slate-600 tabular-nums">
            {profile.watchedVideoIds.length} watched · {profile.dislikedVideoIds.length}{' '}
            demoted
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
