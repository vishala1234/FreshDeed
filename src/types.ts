export const CATEGORIES = [
  'Science & Space',
  'Technology & AI',
  'Design & Architecture',
  'Culinary & Food',
  'Music & Sound',
  'History & Culture',
  'Nature & Wildlife',
  'Cinema & Storytelling',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type ThumbnailMotif =
  | 'orbit'
  | 'circuit'
  | 'grid'
  | 'waves'
  | 'botanical'
  | 'culinary'
  | 'arch'
  | 'cinema';

export interface VideoItem {
  id: string;
  title: string;
  channel: string;
  category: Category;
  duration: string;
  durationSeconds: number;
  views: number;
  publishedDaysAgo: number;
  description: string;
  tags: string[];
  motif: ThumbnailMotif;
  accentHue: number;
  takeaways: string[];
}

export interface MatchedTerm {
  term: string;
  videoWeight: number;
  userWeight: number;
  contribution: number;
}

export interface RecommendationExplanation {
  cosineSimilarity: number;
  popularityBoost: number;
  diversityPenalty: number;
  categoryStreakPenalty: number;
  finalScore: number;
  matchedTerms: MatchedTerm[];
  bridgeReason: string;
  algorithmNote: string;
  isSerendipityPick: boolean;
}

export interface RankedVideo {
  video: VideoItem;
  rank: number;
  explanation: RecommendationExplanation;
}

export interface CategoryStat {
  category: Category;
  count: number;
  percentage: number;
}

export interface DiversityMetrics {
  shannonDiversity: number; // 0 to 100
  uniqueCategories: number; // out of 8
  avgPairwiseNovelty: number; // 0 to 100 (Intra-List Dissimilarity)
  maxCategoryStreak: number; // max consecutive videos in same category
  topCategoryShare: number; // 0 to 100
  categoryDistribution: CategoryStat[];
}

export interface LessLikeThisFeedback {
  videoId: string;
  title: string;
  category: Category;
  demotedTerms: string[];
  timestamp: number;
}

export interface UserProfileState {
  selectedCategories: Category[];
  selectedKeywords: string[];
  watchedVideoIds: string[];
  dislikedVideoIds: string[];
  suppressedTerms: string[];
  diversityBalance: number; // 0 (pure relevance) to 1 (max diversity), default 0.55
  activePersona: string;
}
