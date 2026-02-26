import { Injectable, Logger } from "@nestjs/common";
import { FinalRecommendation, PriceComparisonRow, ProductRecord } from "../../common/types";
import { makeQueryHash } from "../../common/utils";
import { CacheService } from "../cache/cache.service";
import { DecisionEngineService } from "../decision-engine/decision-engine.service";
import { FallbackProductsService } from "../fallback/fallback-products.service";
import { NormalizationService } from "../normalization/normalization.service";
import { PriceProcessingService } from "../price-processing/price-processing.service";
import { ProductMatchingService } from "../product-matching/product-matching.service";
import { QuestionInputDto } from "../question/dto/question-input.dto";
import { QuestionService } from "../question/question.service";
import { SerpApiService } from "../serpapi/serpapi.service";
import { FeatureSuggestionService } from "./feature-suggestion.service";
import { OutputService } from "./output.service";
import { RecommendationMergeService } from "./recommendation-merge.service";

@Injectable()
export class RecommendationService {
  private readonly logger = new Logger(RecommendationService.name);

  constructor(
    private readonly questionService: QuestionService,
    private readonly decisionEngineService: DecisionEngineService,
    private readonly productMatchingService: ProductMatchingService,
    private readonly serpApiService: SerpApiService,
    private readonly fallbackProductsService: FallbackProductsService,
    private readonly normalizationService: NormalizationService,
    private readonly priceProcessingService: PriceProcessingService,
    private readonly recommendationMergeService: RecommendationMergeService,
    private readonly outputService: OutputService,
    private readonly featureSuggestionService: FeatureSuggestionService,
    private readonly cacheService: CacheService
  ) { }

  async generate(inputDto: QuestionInputDto): Promise<FinalRecommendation> {
    const input = this.questionService.normalize(inputDto);
    const queryHash = makeQueryHash(input);
    const queryId = queryHash.slice(0, 8);

    this.logger.log(
      `[${queryId}] request category=${input.category} usage=${input.usage} budget=${input.budgetMin}-${input.budgetMax} forceRefresh=${input.forceRefresh} preferredFeatures=${input.preferredFeatures.length}`
    );

    const profile = await this.decisionEngineService.buildProfile(input);
    this.logger.log(
      `[${queryId}] profile cpu=${profile.cpu} ram=${profile.ram} storage=${profile.storage}`
    );
    const intent = this.productMatchingService.buildSearchIntent(profile, input);
    this.logger.log(`[${queryId}] search terms: ${intent.queryTerms.join(" | ")}`);

    let products: ProductRecord[] = [];
    let fromCache = false;

    if (!input.forceRefresh) {
      const cachedProducts = this.cacheService.getFreshProducts(queryHash);
      if (cachedProducts.length > 0) {
        products = cachedProducts;
        fromCache = true;
        this.logger.log(`[${queryId}] cache hit: ${products.length} records`);
      }
    }

    if (products.length === 0) {
      this.logger.log(`[${queryId}] cache miss: querying providers`);
      const serpProducts = await this.serpApiService.fetchProducts(intent, input);
      this.logger.log(`[${queryId}] provider results serp=${serpProducts.length}`);

      products = this.mergeProviderProducts(serpProducts);
      this.logger.log(`[${queryId}] merged unique products=${products.length}`);

      if (products.length === 0) {
        this.logger.warn(`[${queryId}] provider empty; using local fallback products`);
        const fallbackProducts = this.fallbackProductsService.generate(intent, input);
        products = this.filterProducts(fallbackProducts, input.maxResults * 4, input.budgetMin, input.budgetMax);
        this.logger.log(`[${queryId}] fallback products=${products.length}`);
      }

      this.cacheService.saveProducts(queryHash, products);
    }

    const normalizedProducts = this.normalizationService.normalize(products);
    this.logger.log(`[${queryId}] normalized products=${normalizedProducts.length}`);
    const comparedRows = this.priceProcessingService.compare(normalizedProducts, input.maxResults, input.preferredBrands);
    this.logger.log(`[${queryId}] compared rows=${comparedRows.length}`);

    const merged = this.recommendationMergeService.merge(profile, comparedRows);

    this.cacheService.saveRun(queryHash, input, profile, merged.products);
    const enrichedProducts = this.attachPriceHistory(queryHash, merged.products);
    const featureSuggestion = await this.featureSuggestionService.suggest(merged.profile, {
      budgetMin: input.budgetMin,
      budgetMax: input.budgetMax,
      products: enrichedProducts,
      preferredFeatures: input.preferredFeatures
    });
    const recommendedFeatures = featureSuggestion.features;

    this.logger.log(
      `[${queryId}] completed products=${merged.products.length} fromCache=${fromCache} features=${recommendedFeatures.length} tips=${featureSuggestion.buyingTips.length} warnings=${featureSuggestion.warningsToWatch.length} featureSource=${featureSuggestion.source}${featureSuggestion.reason ? ` reason=${featureSuggestion.reason}` : ""}`
    );

    return this.outputService.buildOutput({
      profile: merged.profile,
      products: enrichedProducts,
      recommendedFeatures,
      buyingTips: featureSuggestion.buyingTips,
      warningsToWatch: featureSuggestion.warningsToWatch,
      queryTerms: intent.queryTerms,
      fromCache
    });
  }

  private mergeProviderProducts(products: ProductRecord[]): ProductRecord[] {
    const seen = new Set<string>();
    const merged: ProductRecord[] = [];

    for (const product of products) {
      const sellerKey = product.seller?.toLowerCase().trim() ?? "na";
      const key = `${product.source}|${sellerKey}|${product.title.toLowerCase()}|${Math.round(product.price)}`;
      if (seen.has(key)) {
        continue;
      }

      seen.add(key);
      merged.push(product);
    }

    return merged;
  }

  private filterProducts(
    products: ProductRecord[],
    limit: number,
    budgetMin: number,
    budgetMax: number
  ): ProductRecord[] {
    return products
      .filter(
        (item) =>
          (item.source === "amazon" || item.source === "flipkart") &&
          item.price >= budgetMin &&
          item.price <= budgetMax &&
          item.link.startsWith("http") &&
          item.title.trim().length > 0
      )
      .sort((a, b) => a.price - b.price)
      .slice(0, limit);
  }

  private attachPriceHistory(queryHash: string, rows: PriceComparisonRow[]): PriceComparisonRow[] {
    if (rows.length === 0) {
      return rows;
    }

    const historyByProduct = this.cacheService.getPriceHistory(
      queryHash,
      rows.map((row) => row.normalizedProductId)
    );

    return rows.map((row) => ({
      ...row,
      priceHistory: historyByProduct[row.normalizedProductId] ?? []
    }));
  }
}
