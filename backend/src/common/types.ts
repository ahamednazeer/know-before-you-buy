export type SourceName = "amazon" | "flipkart" | "other" | "unknown";

export interface NormalizedQuestionInput {
  category: string;
  usage: string;
  budgetMin: number;
  budgetMax: number;
  preferredBrands: string[];
  preferredFeatures: string[];
  maxResults: number;
  forceRefresh: boolean;
}

export interface ProductProfile {
  category: string;
  usage: string;
  cpu: string;
  ram: string;
  storage: string;
  display?: string;
  notes?: string;
}

export interface SearchIntent {
  queryTerms: string[];
  budgetMin: number;
  budgetMax: number;
  category: string;
  preferredBrands: string[];
  preferredFeatures: string[];
}

export interface ProductRecord {
  title: string;
  price: number;
  source: SourceName;
  link: string;
  image?: string;
  rating?: number;
  seller?: string;
  raw?: unknown;
}

export interface NormalizedProductRecord extends ProductRecord {
  normalizedProductId: string;
  normalizedName: string;
}

export interface PriceComparisonRow {
  normalizedProductId: string;
  productName: string;
  rating: number | null;
  priceHistory: PriceHistoryPoint[];
  prices: {
    amazon: number | null;
    flipkart: number | null;
  };
  links: {
    amazon: string | null;
    flipkart: string | null;
  };
  otherOffers: MarketplaceOffer[];
  image: string | null;
  bestDeal: {
    source: SourceName;
    platform: string | null;
    price: number | null;
    link: string | null;
  };
  savings: number | null;
}

export interface MarketplaceOffer {
  platform: string;
  price: number;
  link: string | null;
}

export interface PriceHistoryPoint {
  capturedAt: string;
  amazon: number | null;
  flipkart: number | null;
  bestPrice: number | null;
}

export interface FinalRecommendation {
  profile: ProductProfile;
  products: PriceComparisonRow[];
  recommendedFeatures: string[];
  buyingTips: string[];
  warningsToWatch: string[];
  metadata: {
    fromCache: boolean;
    queriedAt: string;
    sourcesUsed: SourceName[];
    queryTerms: string[];
  };
}
