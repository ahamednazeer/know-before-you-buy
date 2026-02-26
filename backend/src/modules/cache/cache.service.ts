import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  PriceComparisonRow,
  PriceHistoryPoint,
  ProductProfile,
  ProductRecord
} from "../../common/types";
import { DatabaseService } from "../../database/database.service";

@Injectable()
export class CacheService {
  constructor(
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService
  ) { }

  getFreshProducts(queryHash: string): ProductRecord[] {
    const ttlHours = this.configService.get<number>("CACHE_TTL_HOURS", 24);
    return this.databaseService.getFreshProducts(queryHash, ttlHours);
  }

  saveProducts(queryHash: string, products: ProductRecord[]) {
    this.databaseService.upsertProducts(queryHash, products);
  }

  saveRun(queryHash: string, inputPayload: unknown, profile: ProductProfile, rows: PriceComparisonRow[]) {
    this.databaseService.saveRecommendationRun(queryHash, inputPayload, profile, rows);
  }

  clearCache() {
    this.databaseService.clearCache();
  }

  getStats() {
    return this.databaseService.getCacheStats();
  }

  getHistory(limit?: number) {
    return this.databaseService.getRecentRuns(limit);
  }

  getRunById(id: number) {
    return this.databaseService.getRunById(id);
  }

  getTrackedProducts(limit?: number) {
    return this.databaseService.getTrackedProducts(limit);
  }

  clearHistory() {
    this.databaseService.clearHistory();
  }

  getPriceHistory(
    queryHash: string,
    normalizedProductIds: string[],
    limit?: number
  ): Record<string, PriceHistoryPoint[]> {
    const maxPoints = limit ?? this.configService.get<number>("PRICE_HISTORY_MAX_POINTS", 6);
    return this.databaseService.getPriceHistory(queryHash, normalizedProductIds, maxPoints);
  }
}
