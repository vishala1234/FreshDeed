import {
  CATEGORIES,
  Category,
  DiversityMetrics,
  MatchedTerm,
  RankedVideo,
  UserProfileState,
  VideoItem,
} from '../types';

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'how',
  'why',
  'from',
  'into',
  'that',
  'this',
  'their',
  'than',
  'without',
  'across',
  'behind',
  'inside',
  'using',
  'more',
  'when',
  'they',
  'are',
  'can',
  'what',
  'make',
  'makes',
  'turn',
  'still',
  'over',
  'some',
  'other',
  'others',
  'single',
  'every',
  'about',
]);

type SparseVector = Map<string, number>;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ''))
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

function normalizeVector(vec: SparseVector): SparseVector {
  let normSq = 0;
  for (const val of vec.values()) {
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq);
  const out: SparseVector = new Map();
  if (norm === 0) return out;
  for (const [k, v] of vec.entries()) {
    out.set(k, v / norm);
  }
  return out;
}

function dotProduct(a: SparseVector, b: SparseVector): number {
  let sum = 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const [term, val] of smaller.entries()) {
    const other = larger.get(term);
    if (other !== undefined) {
      sum += val * other;
    }
  }
  return sum;
}

export interface TfidfModel {
  idf: Map<string, number>;
  videoVectors: Map<string, SparseVector>;
  videoMap: Map<string, VideoItem>;
}

export function buildTfidfModel(videos: VideoItem[]): TfidfModel {
  const docFreq = new Map<string, number>();
  const rawTermCounts = new Map<string, Map<string, number>>();
  const videoMap = new Map<string, VideoItem>();

  for (const video of videos) {
    videoMap.set(video.id, video);
    const counts = new Map<string, number>();

    const addWeightedTokens = (tokens: string[], weight: number) => {
      for (const token of tokens) {
        counts.set(token, (counts.get(token) ?? 0) + weight);
      }
    };

    // Weighted fields for richer semantic representation
    addWeightedTokens(tokenize(video.title), 2.0);
    addWeightedTokens(tokenize(video.description), 1.0);
    addWeightedTokens(tokenize(video.category), 1.6);
    for (const tag of video.tags) {
      addWeightedTokens(tokenize(tag), 2.6);
    }

    rawTermCounts.set(video.id, counts);
    for (const term of counts.keys()) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    }
  }

  const N = videos.length;
  const idf = new Map<string, number>();
  for (const [term, df] of docFreq.entries()) {
    idf.set(term, Math.log((N + 1) / (df + 1)) + 1);
  }

  const videoVectors = new Map<string, SparseVector>();
  for (const video of videos) {
    const counts = rawTermCounts.get(video.id)!;
    let totalWeight = 0;
    for (const c of counts.values()) totalWeight += c;

    const tfidf: SparseVector = new Map();
    if (totalWeight > 0) {
      for (const [term, count] of counts.entries()) {
        const tf = count / totalWeight;
        const termIdf = idf.get(term) ?? 1;
        tfidf.set(term, tf * termIdf);
      }
    }
    videoVectors.set(video.id, normalizeVector(tfidf));
  }

  return { idf, videoVectors, videoMap };
}

export function buildUserVector(
  profile: UserProfileState,
  model: TfidfModel,
  videos: VideoItem[]
): { positive: SparseVector; negative: SparseVector } {
  const posRaw: SparseVector = new Map();
  const negRaw: SparseVector = new Map();

  // 1. Selected category tokens & representative centroid
  for (const category of profile.selectedCategories) {
    const catVideos = videos.filter((v) => v.category === category);
    for (const v of catVideos) {
      const vec = model.videoVectors.get(v.id);
      if (!vec) continue;
      for (const [term, val] of vec.entries()) {
        posRaw.set(term, (posRaw.get(term) ?? 0) + val * 0.35);
      }
    }
    for (const tok of tokenize(category)) {
      const termIdf = model.idf.get(tok) ?? 1.5;
      posRaw.set(tok, (posRaw.get(tok) ?? 0) + termIdf * 1.4);
    }
  }

  // 2. Explicit keyword interests
  for (const kw of profile.selectedKeywords) {
    for (const tok of tokenize(kw)) {
      const termIdf = model.idf.get(tok) ?? 2.0;
      posRaw.set(tok, (posRaw.get(tok) ?? 0) + termIdf * 2.4);
    }
  }

  // 3. Watched videos reinforce profile
  for (const id of profile.watchedVideoIds) {
    const vec = model.videoVectors.get(id);
    if (!vec) continue;
    for (const [term, val] of vec.entries()) {
      posRaw.set(term, (posRaw.get(term) ?? 0) + val * 1.6);
    }
  }

  // Fallback if user has empty selection
  if (posRaw.size === 0) {
    for (const v of videos.slice(0, 12)) {
      const vec = model.videoVectors.get(v.id);
      if (!vec) continue;
      for (const [term, val] of vec.entries()) {
        posRaw.set(term, (posRaw.get(term) ?? 0) + val * 0.25);
      }
    }
  }

  // 4. Disliked ("Less Like This") videos & suppressed terms
  for (const id of profile.dislikedVideoIds) {
    const vec = model.videoVectors.get(id);
    if (!vec) continue;
    for (const [term, val] of vec.entries()) {
      negRaw.set(term, (negRaw.get(term) ?? 0) + val * 1.3);
    }
  }

  for (const term of profile.suppressedTerms) {
    for (const tok of tokenize(term)) {
      const termIdf = model.idf.get(tok) ?? 2.0;
      negRaw.set(tok, (negRaw.get(tok) ?? 0) + termIdf * 1.5);
    }
  }

  // Subtract negative signal gently from positive profile (Rocchio-style update)
  const negNorm = normalizeVector(negRaw);
  const adjustedPos: SparseVector = new Map(posRaw);
  for (const [term, negVal] of negNorm.entries()) {
    const cur = adjustedPos.get(term) ?? 0;
    const next = cur - negVal * 0.85;
    if (next > 0.01) {
      adjustedPos.set(term, next);
    } else {
      adjustedPos.delete(term);
    }
  }

  return {
    positive: normalizeVector(adjustedPos),
    negative: negNorm,
  };
}

function computeMatchedTerms(
  userVec: SparseVector,
  videoVec: SparseVector,
  limit = 5
): MatchedTerm[] {
  const matches: MatchedTerm[] = [];
  for (const [term, vWeight] of videoVec.entries()) {
    const uWeight = userVec.get(term);
    if (uWeight !== undefined && uWeight > 0) {
      matches.push({
        term,
        videoWeight: vWeight,
        userWeight: uWeight,
        contribution: vWeight * uWeight,
      });
    }
  }
  matches.sort((a, b) => b.contribution - a.contribution);
  return matches.slice(0, limit);
}

export function getTopVideoTerms(
  videoId: string,
  model: TfidfModel,
  limit = 4
): string[] {
  const vec = model.videoVectors.get(videoId);
  if (!vec) return [];
  return Array.from(vec.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term]) => term);
}

export function getTopProfileTerms(
  profile: UserProfileState,
  model: TfidfModel,
  videos: VideoItem[],
  limit = 10
): Array<{ term: string; weight: number }> {
  const { positive } = buildUserVector(profile, model, videos);
  return Array.from(positive.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term, weight]) => ({ term, weight }));
}

export function rankNormalRecommendations(
  videos: VideoItem[],
  profile: UserProfileState,
  model: TfidfModel,
  limit = 16
): RankedVideo[] {
  const { positive, negative } = buildUserVector(profile, model, videos);
  const dislikedSet = new Set(profile.dislikedVideoIds);
  const selectedCatSet = new Set(profile.selectedCategories);

  const scored = videos
    .filter((v) => !dislikedSet.has(v.id))
    .map((video) => {
      const vec = model.videoVectors.get(video.id)!;
      const rawSim = dotProduct(positive, vec);
      const negSim = negative.size > 0 ? dotProduct(negative, vec) : 0;

      // Standard echo-chamber recommenders amplify explicit category & popularity
      const categoryAffinity = selectedCatSet.has(video.category) ? 0.28 : 0;
      const popularityBoost = Math.min(0.12, (video.views / 1500000) * 0.12);
      const finalScore = Math.max(
        0,
        rawSim + categoryAffinity + popularityBoost - negSim * 0.45
      );

      const matchedTerms = computeMatchedTerms(positive, vec);

      return {
        video,
        cosineSimilarity: Math.max(0, Math.min(1, rawSim)),
        popularityBoost,
        finalScore,
        matchedTerms,
      };
    });

  scored.sort((a, b) => b.finalScore - a.finalScore);

  return scored.slice(0, limit).map((item, idx) => ({
    video: item.video,
    rank: idx + 1,
    explanation: {
      cosineSimilarity: item.cosineSimilarity,
      popularityBoost: item.popularityBoost,
      diversityPenalty: 0,
      categoryStreakPenalty: 0,
      finalScore: item.finalScore,
      matchedTerms: item.matchedTerms,
      bridgeReason:
        item.matchedTerms.length > 0
          ? `Ranked strictly by greedy TF-IDF similarity on ${item.matchedTerms
              .slice(0, 3)
              .map((m) => `"${m.term}"`)
              .join(', ')} plus view popularity.`
          : 'Ranked by baseline view popularity and category affinity.',
      algorithmNote:
        'Standard greedy ranking (no diversity penalty or category streak guard).',
      isSerendipityPick: false,
    },
  }));
}

export function rankFreshFeedRecommendations(
  videos: VideoItem[],
  profile: UserProfileState,
  model: TfidfModel,
  limit = 16
): RankedVideo[] {
  const { positive, negative } = buildUserVector(profile, model, videos);
  const dislikedSet = new Set(profile.dislikedVideoIds);
  const selectedCatSet = new Set(profile.selectedCategories);
  const suppressedSet = new Set(profile.suppressedTerms.map((t) => t.toLowerCase()));

  // Track disliked categories count to apply gentle decay
  const dislikedCatCounts = new Map<Category, number>();
  for (const id of profile.dislikedVideoIds) {
    const v = model.videoMap.get(id);
    if (v) {
      dislikedCatCounts.set(v.category, (dislikedCatCounts.get(v.category) ?? 0) + 1);
    }
  }

  // lambda controls Relevance vs Diversity tradeoff
  // diversityBalance = 0 => lambda = 0.92; diversityBalance = 1 => lambda = 0.35
  const lambda = 0.92 - profile.diversityBalance * 0.57;

  const candidates = videos
    .filter((v) => !dislikedSet.has(v.id))
    .map((video) => {
      const vec = model.videoVectors.get(video.id)!;
      const rawSim = dotProduct(positive, vec);
      const negSim = negative.size > 0 ? dotProduct(negative, vec) : 0;

      // Extra penalty for videos containing explicitly suppressed terms
      const tagOverlapPenalty = video.tags.some((t) => suppressedSet.has(t.toLowerCase()))
        ? 0.22
        : 0;
      const catDislikePenalty = (dislikedCatCounts.get(video.category) ?? 0) * 0.08;

      const favoriteBonus = selectedCatSet.has(video.category) ? 0.12 : 0.02;
      const freshnessBoost = Math.max(0, (20 - video.publishedDaysAgo) / 20) * 0.05;
      const baseRelevance = Math.max(
        0,
        rawSim + favoriteBonus + freshnessBoost - negSim * 0.65 - tagOverlapPenalty - catDislikePenalty
      );

      return {
        video,
        vec,
        cosineSimilarity: Math.max(0, Math.min(1, rawSim)),
        baseRelevance,
        matchedTerms: computeMatchedTerms(positive, vec),
      };
    });

  const selected: RankedVideo[] = [];
  const remaining = [...candidates];
  const categoryCount = new Map<Category, number>();

  while (selected.length < limit && remaining.length > 0) {
    let bestIdx = 0;
    let bestScore = -Infinity;
    let bestMeta = {
      mmrPenalty: 0,
      streakPenalty: 0,
      finalScore: 0,
    };

    const lastCat = selected.length > 0 ? selected[selected.length - 1].video.category : null;
    const prevCat = selected.length > 1 ? selected[selected.length - 2].video.category : null;

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      const vec = cand.vec;

      // 1. MMR redundancy: max cosine similarity to already selected items
      let maxSimToSelected = 0;
      for (const s of selected) {
        const sVec = model.videoVectors.get(s.video.id)!;
        const sim = dotProduct(vec, sVec);
        if (sim > maxSimToSelected) maxSimToSelected = sim;
      }

      // 2. Category repetition & streak penalty
      const countInCat = categoryCount.get(cand.video.category) ?? 0;
      let streakPenalty = countInCat * (0.11 + profile.diversityBalance * 0.14);

      if (lastCat === cand.video.category) {
        // Discourage back-to-back identical category
        streakPenalty += 0.24 + profile.diversityBalance * 0.25;
      }
      if (lastCat === cand.video.category && prevCat === cand.video.category) {
        // Strong guard against 3-in-a-row streak
        streakPenalty += 0.5;
      }

      const mmrPenalty = (1 - lambda) * maxSimToSelected;
      const mmrScore = lambda * cand.baseRelevance - mmrPenalty - streakPenalty;

      if (mmrScore > bestScore) {
        bestScore = mmrScore;
        bestIdx = i;
        bestMeta = {
          mmrPenalty,
          streakPenalty,
          finalScore: mmrScore,
        };
      }
    }

    const [chosen] = remaining.splice(bestIdx, 1);
    const cat = chosen.video.category;
    const prevCount = categoryCount.get(cat) ?? 0;
    categoryCount.set(cat, prevCount + 1);

    const isOutsideSelected =
      profile.selectedCategories.length > 0 && !selectedCatSet.has(cat);

    let bridgeReason = '';
    if (isOutsideSelected && chosen.matchedTerms.length > 0) {
      bridgeReason = `Cross-category bridge: connects your interest in "${chosen.matchedTerms[0].term}" to ${cat}.`;
    } else if (isOutsideSelected) {
      bridgeReason = `Introduced from ${cat} to broaden topical coverage beyond your saved categories.`;
    } else if (chosen.matchedTerms.length > 0) {
      bridgeReason = `Strong TF-IDF match on ${chosen.matchedTerms
        .slice(0, 3)
        .map((m) => `"${m.term}"`)
        .join(', ')} while preserving category balance.`;
    } else {
      bridgeReason = `Selected to maintain steady variety across ${cat}.`;
    }

    const algorithmNote =
      bestMeta.streakPenalty === 0 && prevCount === 0
        ? `First pick in ${cat} — zero repetition penalty applied.`
        : `MMR redundancy −${bestMeta.mmrPenalty.toFixed(2)}, category balance −${bestMeta.streakPenalty.toFixed(2)}.`;

    selected.push({
      video: chosen.video,
      rank: selected.length + 1,
      explanation: {
        cosineSimilarity: chosen.cosineSimilarity,
        popularityBoost: 0,
        diversityPenalty: bestMeta.mmrPenalty,
        categoryStreakPenalty: bestMeta.streakPenalty,
        finalScore: bestMeta.finalScore,
        matchedTerms: chosen.matchedTerms,
        bridgeReason,
        algorithmNote,
        isSerendipityPick: isOutsideSelected,
      },
    });
  }

  return selected;
}

export function getDiscoverSomethingNew(
  videos: VideoItem[],
  profile: UserProfileState,
  model: TfidfModel,
  shuffleOffset = 0,
  limit = 6
): RankedVideo[] {
  const { positive, negative } = buildUserVector(profile, model, videos);
  const selectedCatSet = new Set(profile.selectedCategories);
  const dislikedSet = new Set(profile.dislikedVideoIds);
  const watchedSet = new Set(profile.watchedVideoIds);

  // Prefer categories the user hasn't chosen; if user selected all 8, pick least represented
  let pool = videos.filter(
    (v) => !selectedCatSet.has(v.category) && !dislikedSet.has(v.id) && !watchedSet.has(v.id)
  );

  if (pool.length < limit) {
    pool = videos.filter((v) => !dislikedSet.has(v.id) && !watchedSet.has(v.id));
  }

  const scored = pool.map((video) => {
    const vec = model.videoVectors.get(video.id)!;
    const sim = dotProduct(positive, vec);
    const negSim = negative.size > 0 ? dotProduct(negative, vec) : 0;

    // Sweet-spot serendipity: prefers gentle conceptual bridge (0.12 - 0.42) over pure clones or total noise
    const sweetSpot = 1 - Math.abs(sim - 0.24) * 1.4;
    const freshness = Math.max(0, (20 - video.publishedDaysAgo) / 20) * 0.25;
    const serendipityScore = Math.max(0, sweetSpot * 0.65 + sim * 0.5 + freshness - negSim * 0.7);

    const matchedTerms = computeMatchedTerms(positive, vec);
    const bridgeReason =
      matchedTerms.length > 0
        ? `Bridges your interest in "${matchedTerms[0].term}" into ${video.category} — outside your usual bubble.`
        : `Fresh perspective from ${video.category} with high conceptual novelty.`;

    return {
      video,
      sim,
      serendipityScore,
      matchedTerms,
      bridgeReason,
    };
  });

  scored.sort((a, b) => b.serendipityScore - a.serendipityScore);

  // Enforce 1 per category first so Discover Something New spans distinct horizons
  const seenCats = new Set<Category>();
  const diverseTop: typeof scored = [];
  const overflow: typeof scored = [];

  for (const item of scored) {
    if (!seenCats.has(item.video.category)) {
      seenCats.add(item.video.category);
      diverseTop.push(item);
    } else {
      overflow.push(item);
    }
  }

  const ordered = [...diverseTop, ...overflow];
  const rotated =
    ordered.length > limit
      ? [
          ...ordered.slice(shuffleOffset % ordered.length),
          ...ordered.slice(0, shuffleOffset % ordered.length),
        ]
      : ordered;

  return rotated.slice(0, limit).map((item, idx) => ({
    video: item.video,
    rank: idx + 1,
    explanation: {
      cosineSimilarity: Math.max(0, Math.min(1, item.sim)),
      popularityBoost: 0,
      diversityPenalty: 0,
      categoryStreakPenalty: 0,
      finalScore: item.serendipityScore,
      matchedTerms: item.matchedTerms,
      bridgeReason: item.bridgeReason,
      algorithmNote: 'Serendipity bridge selector (unexplored category + conceptual overlap).',
      isSerendipityPick: true,
    },
  }));
}

export function computeDiversityMetrics(
  ranked: RankedVideo[],
  model: TfidfModel
): DiversityMetrics {
  const n = ranked.length;
  if (n === 0) {
    return {
      shannonDiversity: 0,
      uniqueCategories: 0,
      avgPairwiseNovelty: 0,
      maxCategoryStreak: 0,
      topCategoryShare: 0,
      categoryDistribution: CATEGORIES.map((c) => ({ category: c, count: 0, percentage: 0 })),
    };
  }

  const counts = new Map<Category, number>();
  for (const c of CATEGORIES) counts.set(c, 0);
  for (const item of ranked) {
    counts.set(item.video.category, (counts.get(item.video.category) ?? 0) + 1);
  }

  let entropy = 0;
  let uniqueCategories = 0;
  let maxCount = 0;

  for (const count of counts.values()) {
    if (count > 0) {
      uniqueCategories++;
      const p = count / n;
      entropy -= p * Math.log(p);
      if (count > maxCount) maxCount = count;
    }
  }

  const maxEntropy = Math.log(CATEGORIES.length);
  const shannonDiversity = maxEntropy > 0 ? Math.round((entropy / maxEntropy) * 100) : 0;

  // Max consecutive streak of identical category
  let maxCategoryStreak = 1;
  let currentStreak = 1;
  for (let i = 1; i < n; i++) {
    if (ranked[i].video.category === ranked[i - 1].video.category) {
      currentStreak++;
      if (currentStreak > maxCategoryStreak) maxCategoryStreak = currentStreak;
    } else {
      currentStreak = 1;
    }
  }

  // Intra-List Dissimilarity (1 - average cosine similarity across pairs)
  let pairSum = 0;
  let pairCount = 0;
  for (let i = 0; i < n; i++) {
    const vecA = model.videoVectors.get(ranked[i].video.id);
    if (!vecA) continue;
    for (let j = i + 1; j < n; j++) {
      const vecB = model.videoVectors.get(ranked[j].video.id);
      if (!vecB) continue;
      const sim = dotProduct(vecA, vecB);
      pairSum += 1 - sim;
      pairCount++;
    }
  }

  const avgPairwiseNovelty = pairCount > 0 ? Math.round((pairSum / pairCount) * 100) : 0;
  const topCategoryShare = Math.round((maxCount / n) * 100);

  const categoryDistribution = CATEGORIES.map((category) => {
    const count = counts.get(category) ?? 0;
    return {
      category,
      count,
      percentage: Math.round((count / n) * 100),
    };
  });

  return {
    shannonDiversity,
    uniqueCategories,
    avgPairwiseNovelty,
    maxCategoryStreak,
    topCategoryShare,
    categoryDistribution,
  };
}
