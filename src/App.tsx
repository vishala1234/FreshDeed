import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, ArrowRight, X } from 'lucide-react';
import { CompareView } from './components/CompareView';
import { DiscoverNewSection } from './components/DiscoverNewSection';
import { DiversityDashboard } from './components/DiversityDashboard';
import { ActiveTab, Header } from './components/Header';
import { InterestTuner } from './components/InterestTuner';
import { VideoCard } from './components/VideoCard';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { WhyVideoModal } from './components/WhyVideoModal';
import { PERSONA_PRESETS, VIDEOS } from './data/videos';
import {
  buildTfidfModel,
  computeDiversityMetrics,
  getDiscoverSomethingNew,
  getTopProfileTerms,
  getTopVideoTerms,
  rankFreshFeedRecommendations,
  rankNormalRecommendations,
} from './engine/recommender';
import {
  CATEGORIES,
  Category,
  LessLikeThisFeedback,
  RankedVideo,
  UserProfileState,
} from './types';

const DEFAULT_PROFILE: UserProfileState = {
  selectedCategories: ['Technology & AI'],
  selectedKeywords: ['neural', 'systems', 'algorithm', 'geometry', 'simulation'],
  watchedVideoIds: ['tech-01', 'tech-02', 'tech-04'],
  dislikedVideoIds: [],
  suppressedTerms: [],
  diversityBalance: 0.6,
  activePersona: 'tech-echo',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('feed');
  const [profile, setProfile] = useState<UserProfileState>(DEFAULT_PROFILE);
  const [feedbackLog, setFeedbackLog] = useState<LessLikeThisFeedback[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'recommended' | 'all' | Category>(
    'recommended'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [shuffleOffset, setShuffleOffset] = useState(0);
  const [showAllFeed, setShowAllFeed] = useState(false);

  const [isTunerOpen, setIsTunerOpen] = useState(false);
  const [explainingVideo, setExplainingVideo] = useState<RankedVideo | null>(null);
  const [watchingVideo, setWatchingVideo] = useState<RankedVideo | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    undoVideoId?: string;
  } | null>(null);

  // Build TF-IDF model once across the 64-video catalog
  const tfidfModel = useMemo(() => buildTfidfModel(VIDEOS), []);

  const watchedSet = useMemo(
    () => new Set(profile.watchedVideoIds),
    [profile.watchedVideoIds]
  );

  // Live recommendations (FreshFeed MMR vs. Normal Greedy)
  const freshRecommendations = useMemo(
    () => rankFreshFeedRecommendations(VIDEOS, profile, tfidfModel, 24),
    [profile, tfidfModel]
  );

  const normalRecommendations = useMemo(
    () => rankNormalRecommendations(VIDEOS, profile, tfidfModel, 12),
    [profile, tfidfModel]
  );

  const freshTop12 = useMemo(
    () => freshRecommendations.slice(0, 12),
    [freshRecommendations]
  );

  const freshMetrics = useMemo(
    () => computeDiversityMetrics(freshTop12, tfidfModel),
    [freshTop12, tfidfModel]
  );

  const normalMetrics = useMemo(
    () => computeDiversityMetrics(normalRecommendations, tfidfModel),
    [normalRecommendations, tfidfModel]
  );

  const discoverNewItems = useMemo(
    () =>
      getDiscoverSomethingNew(
        VIDEOS,
        profile,
        tfidfModel,
        shuffleOffset,
        activeTab === 'discover' ? 9 : 6
      ),
    [profile, tfidfModel, shuffleOffset, activeTab]
  );

  const topProfileTerms = useMemo(
    () => getTopProfileTerms(profile, tfidfModel, VIDEOS, 10),
    [profile, tfidfModel]
  );

  // Filtered feed list for Home Feed (supports Recommended MMR view, All 64 catalog, or Category drilldown + Search)
  const displayedFeed = useMemo(() => {
    const fullRanked = rankFreshFeedRecommendations(
      VIDEOS,
      profile,
      tfidfModel,
      VIDEOS.length
    );

    let list =
      categoryFilter === 'recommended'
        ? freshRecommendations
        : categoryFilter === 'all'
          ? fullRanked
          : fullRanked.filter((item) => item.video.category === categoryFilter);

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = fullRanked.filter((item) => {
        const v = item.video;
        const matchesCat =
          categoryFilter === 'recommended' || categoryFilter === 'all'
            ? true
            : v.category === categoryFilter;
        if (!matchesCat) return false;
        return (
          v.title.toLowerCase().includes(q) ||
          v.channel.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.tags.some((t) => t.toLowerCase().includes(q))
        );
      });
    }

    if (categoryFilter === 'recommended' && !q && !showAllFeed) {
      return list.slice(0, 12);
    }
    return list;
  }, [
    profile,
    tfidfModel,
    freshRecommendations,
    categoryFilter,
    searchQuery,
    showAllFeed,
  ]);

  // Handlers
  const handleToggleCategory = (category: Category) => {
    setProfile((prev) => {
      const exists = prev.selectedCategories.includes(category);
      const next = exists
        ? prev.selectedCategories.filter((c) => c !== category)
        : [...prev.selectedCategories, category];
      return {
        ...prev,
        selectedCategories: next,
        activePersona: 'custom',
      };
    });
  };

  const handleToggleKeyword = (keyword: string) => {
    setProfile((prev) => {
      const exists = prev.selectedKeywords.includes(keyword);
      const next = exists
        ? prev.selectedKeywords.filter((k) => k !== keyword)
        : [...prev.selectedKeywords, keyword];
      return {
        ...prev,
        selectedKeywords: next,
        activePersona: 'custom',
      };
    });
  };

  const handleAddCustomKeyword = (keyword: string) => {
    setProfile((prev) => {
      if (prev.selectedKeywords.includes(keyword)) return prev;
      return {
        ...prev,
        selectedKeywords: [...prev.selectedKeywords, keyword],
        activePersona: 'custom',
      };
    });
  };

  const handleApplyPersona = (personaId: string) => {
    const preset = PERSONA_PRESETS.find((p) => p.id === personaId);
    if (!preset) return;
    setProfile((prev) => ({
      ...prev,
      selectedCategories: [...preset.categories],
      selectedKeywords: [...preset.keywords],
      watchedVideoIds: [...preset.watchedIds],
      activePersona: preset.id,
    }));
    setToast({
      message: `Switched interest profile to "${preset.name}". Recommendations re-ranked.`,
    });
  };

  const handleChangeDiversityBalance = (val: number) => {
    setProfile((prev) => ({
      ...prev,
      diversityBalance: val,
    }));
  };

  const handleToggleWatched = (videoId: string) => {
    setProfile((prev) => {
      const exists = prev.watchedVideoIds.includes(videoId);
      const next = exists
        ? prev.watchedVideoIds.filter((id) => id !== videoId)
        : [...prev.watchedVideoIds, videoId];
      return {
        ...prev,
        watchedVideoIds: next,
      };
    });
  };

  const handleWatch = (ranked: RankedVideo) => {
    setWatchingVideo(ranked);
  };

  const handleLessLikeThis = (ranked: RankedVideo) => {
    const { video } = ranked;
    const demotedTerms = getTopVideoTerms(video.id, tfidfModel, 3);

    setProfile((prev) => {
      if (prev.dislikedVideoIds.includes(video.id)) return prev;
      const mergedSuppressed = Array.from(
        new Set([...prev.suppressedTerms, ...demotedTerms])
      );
      return {
        ...prev,
        dislikedVideoIds: [...prev.dislikedVideoIds, video.id],
        watchedVideoIds: prev.watchedVideoIds.filter((id) => id !== video.id),
        suppressedTerms: mergedSuppressed,
      };
    });

    setFeedbackLog((prev) => [
      {
        videoId: video.id,
        title: video.title,
        category: video.category,
        demotedTerms,
        timestamp: Date.now(),
      },
      ...prev.filter((item) => item.videoId !== video.id),
    ]);

    setToast({
      message: `Reduced similar videos to "${video.title}" (demoted: ${demotedTerms.join(', ')}).`,
      undoVideoId: video.id,
    });
  };

  const handleUndoLessLikeThis = (videoId: string) => {
    const entry = feedbackLog.find((item) => item.videoId === videoId);
    setFeedbackLog((prev) => prev.filter((item) => item.videoId !== videoId));

    setProfile((prev) => {
      const remainingLog = feedbackLog.filter((item) => item.videoId !== videoId);
      const remainingTerms = new Set(remainingLog.flatMap((i) => i.demotedTerms));
      return {
        ...prev,
        dislikedVideoIds: prev.dislikedVideoIds.filter((id) => id !== videoId),
        suppressedTerms: Array.from(remainingTerms),
      };
    });

    if (entry) {
      setToast({
        message: `Restored "${entry.title}" and updated recommendations.`,
      });
    }
  };

  const handleResetProfile = () => {
    setProfile(DEFAULT_PROFILE);
    setFeedbackLog([]);
    setCategoryFilter('recommended');
    setSearchQuery('');
    setToast({ message: 'Reset interest profile and cleared suppressions.' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenInterests={() => setIsTunerOpen(true)}
      />

      {/* Live Action Feedback Toast */}
      {toast && (
        <div className="border-b border-teal-200 bg-teal-50/90 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 text-xs">
            <p className="font-medium text-teal-950">{toast.message}</p>
            <div className="flex items-center gap-3 shrink-0">
              {toast.undoVideoId && (
                <button
                  type="button"
                  onClick={() => handleUndoLessLikeThis(toast.undoVideoId!)}
                  className="font-semibold text-teal-800 underline hover:text-teal-950 cursor-pointer"
                >
                  Undo
                </button>
              )}
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="rounded p-1 text-teal-800 hover:bg-teal-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'feed' && (
          <div className="space-y-10">
            {/* Editorial Overview + Live Diversity Summary */}
            <section className="space-y-6">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
                    Smart video recommendations without the echo chamber
                  </h1>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                    FreshFeed pairs TF-IDF cosine similarity with Maximal Marginal Relevance
                    across {VIDEOS.length} curated videos in {CATEGORIES.length} categories
                    so every scroll stays relevant without repeating the same topic.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('compare')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Compare Normal vs. FreshFeed
                    <ArrowRight className="h-3.5 w-3.5 text-teal-700" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsTunerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Favorite Interests ({profile.selectedCategories.length})
                  </button>
                </div>
              </div>

              {/* Claim-to-Proof KPI Strip */}
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-slate-500">FreshFeed Diversity</div>
                  <div className="mt-0.5 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-xl font-bold text-teal-700">
                      {freshMetrics.shannonDiversity}%
                    </span>
                    <span className="text-xs text-slate-500">
                      vs {normalMetrics.shannonDiversity}% normal
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Categories Surfaced</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {freshMetrics.uniqueCategories} / {CATEGORIES.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Pairwise Novelty</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {freshMetrics.avgPairwiseNovelty}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Max Topic Streak</div>
                  <div className="mt-0.5 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-xl font-bold text-slate-900">
                      {freshMetrics.maxCategoryStreak}
                    </span>
                    <span className="text-xs text-amber-700">
                      ({normalMetrics.maxCategoryStreak} in normal)
                    </span>
                  </div>
                </div>
              </div>

              {/* Inline Favorite Interests Quick-Select Strip */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-xs font-semibold text-slate-700">
                      Favorite Interests:
                    </span>
                    {CATEGORIES.map((category) => {
                      const active = profile.selectedCategories.includes(category);
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => handleToggleCategory(category)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'border-teal-600 bg-teal-700 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Primary Personalized Feed + Search & Browse Controls */}
            <section aria-labelledby="feed-heading" className="space-y-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2
                    id="feed-heading"
                    className="font-display text-xl font-bold text-slate-900 sm:text-2xl"
                  >
                    {categoryFilter === 'recommended'
                      ? 'Your FreshFeed Recommendations'
                      : categoryFilter === 'all'
                        ? `All Catalog Videos (${VIDEOS.length})`
                        : categoryFilter}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {categoryFilter === 'recommended'
                      ? 'Ranked live using TF-IDF cosine similarity and diversity-aware MMR re-ranking.'
                      : 'Filtered view ordered by your live TF-IDF relevance profile.'}
                  </p>
                </div>

                {/* Live Search */}
                <div className="relative w-full md:w-72">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 64 videos or topics..."
                    aria-label="Search videos"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('recommended')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === 'recommended'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Recommended Mix
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All {VIDEOS.length} Videos
                </button>
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setCategoryFilter(category)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === category
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              {/* Video Grid */}
              {displayedFeed.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {displayedFeed.map((ranked) => (
                      <VideoCard
                        key={ranked.video.id}
                        ranked={ranked}
                        isWatched={watchedSet.has(ranked.video.id)}
                        onWatch={handleWatch}
                        onExplain={setExplainingVideo}
                        onLessLikeThis={handleLessLikeThis}
                        showRank={categoryFilter === 'recommended'}
                      />
                    ))}
                  </div>

                  {categoryFilter === 'recommended' && !searchQuery && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAllFeed((v) => !v)}
                        className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        {showAllFeed
                          ? 'Show Top 12 Diverse Picks'
                          : 'Show Next 12 Diversified Picks'}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                  <p className="text-sm font-semibold text-slate-900">
                    No matching videos found
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try clearing your search filter or restoring demoted videos in Tune
                    Interests.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('recommended');
                    }}
                    className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
                  >
                    Return to Recommended Mix
                  </button>
                </div>
              )}
            </section>

            {/* Discover Something New Section */}
            <DiscoverNewSection
              items={discoverNewItems}
              watchedIds={watchedSet}
              onShuffle={() => setShuffleOffset((s) => s + 3)}
              onWatch={handleWatch}
              onExplain={setExplainingVideo}
              onLessLikeThis={handleLessLikeThis}
            />
          </div>
        )}

        {activeTab === 'discover' && (
          <DiscoverNewSection
            items={discoverNewItems}
            watchedIds={watchedSet}
            onShuffle={() => setShuffleOffset((s) => s + 3)}
            onWatch={handleWatch}
            onExplain={setExplainingVideo}
            onLessLikeThis={handleLessLikeThis}
            isStandalone
          />
        )}

        {activeTab === 'compare' && (
          <CompareView
            normalFeed={normalRecommendations}
            freshFeed={freshTop12}
            normalMetrics={normalMetrics}
            freshMetrics={freshMetrics}
            activePersona={profile.activePersona}
            onApplyPersona={handleApplyPersona}
            onWatch={handleWatch}
            onExplain={setExplainingVideo}
            onLessLikeThis={handleLessLikeThis}
          />
        )}

        {activeTab === 'dashboard' && (
          <DiversityDashboard
            freshMetrics={freshMetrics}
            normalMetrics={normalMetrics}
            topProfileTerms={topProfileTerms}
            profile={profile}
            feedbackLog={feedbackLog}
            videoMap={tfidfModel.videoMap}
            onChangeDiversityBalance={handleChangeDiversityBalance}
            onUndoLessLikeThis={handleUndoLessLikeThis}
            onToggleWatched={handleToggleWatched}
            onOpenInterests={() => setIsTunerOpen(true)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            FreshFeed — Content-based TF-IDF cosine similarity & MMR diversity discovery
          </span>
          <span className="tabular-nums">
            {VIDEOS.length} sample videos · {CATEGORIES.length} categories · Client-side
            ranking
          </span>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <InterestTuner
        isOpen={isTunerOpen}
        profile={profile}
        feedbackLog={feedbackLog}
        onClose={() => setIsTunerOpen(false)}
        onToggleCategory={handleToggleCategory}
        onToggleKeyword={handleToggleKeyword}
        onAddCustomKeyword={handleAddCustomKeyword}
        onApplyPersona={handleApplyPersona}
        onChangeDiversityBalance={handleChangeDiversityBalance}
        onUndoLessLikeThis={handleUndoLessLikeThis}
        onResetProfile={handleResetProfile}
      />

      <WhyVideoModal
        ranked={explainingVideo}
        onClose={() => setExplainingVideo(null)}
        onWatch={handleWatch}
        onLessLikeThis={handleLessLikeThis}
      />

      <VideoPlayerModal
        ranked={watchingVideo}
        isWatched={watchingVideo ? watchedSet.has(watchingVideo.video.id) : false}
        onClose={() => setWatchingVideo(null)}
        onToggleWatched={handleToggleWatched}
        onLessLikeThis={handleLessLikeThis}
      />
    </div>
  );
}
