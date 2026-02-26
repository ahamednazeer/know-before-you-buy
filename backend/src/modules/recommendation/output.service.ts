import { Injectable } from "@nestjs/common";
import { FinalRecommendation, PriceComparisonRow, ProductProfile, SourceName } from "../../common/types";

@Injectable()
export class OutputService {
  buildOutput(params: {
    profile: ProductProfile;
    products: PriceComparisonRow[];
    recommendedFeatures: string[];
    buyingTips: string[];
    warningsToWatch: string[];
    queryTerms: string[];
    fromCache: boolean;
  }): FinalRecommendation {
    const sources = this.collectSources(params.products);

    return {
      profile: params.profile,
      products: params.products,
      recommendedFeatures: params.recommendedFeatures,
      buyingTips: params.buyingTips,
      warningsToWatch: params.warningsToWatch,
      metadata: {
        fromCache: params.fromCache,
        queriedAt: new Date().toISOString(),
        queryTerms: params.queryTerms,
        sourcesUsed: sources
      }
    };
  }

  private collectSources(rows: PriceComparisonRow[]): SourceName[] {
    const sourceSet = new Set<SourceName>();

    for (const row of rows) {
      if (row.prices.amazon != null) {
        sourceSet.add("amazon");
      }

      if (row.prices.flipkart != null) {
        sourceSet.add("flipkart");
      }

      if (row.otherOffers.length > 0) {
        sourceSet.add("other");
      }
    }

    if (sourceSet.size === 0) {
      sourceSet.add("unknown");
    }

    return [...sourceSet];
  }
}
