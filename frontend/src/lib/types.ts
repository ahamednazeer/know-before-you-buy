export interface RecommendationRequest {
  category: string;
  usage: string;
  budgetMin: number;
  budgetMax: number;
  preferredBrands?: string[];
  preferredFeatures?: string[];
  maxResults?: number;
  forceRefresh?: boolean;
}

export interface ProductRow {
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
    source: "amazon" | "flipkart" | "other" | "unknown";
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

export interface RecommendationResponse {
  profile: {
    category: string;
    usage: string;
    cpu: string;
    ram: string;
    storage: string;
    display?: string;
    notes?: string;
  };
  products: ProductRow[];
  recommendedFeatures: string[];
  buyingTips?: string[];
  warningsToWatch?: string[];
  metadata: {
    fromCache: boolean;
    queriedAt: string;
    queryTerms: string[];
    sourcesUsed: Array<"amazon" | "flipkart" | "other" | "unknown">;
  };
}
