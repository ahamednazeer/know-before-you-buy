import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import { NormalizedQuestionInput, ProductRecord, SearchIntent } from "../../common/types";
import { SerpApiConnectorService } from "./connector.service";
import { SerpApiQueryBuilderService } from "./query-builder.service";
import { SerpApiRequestManagerService } from "./request-manager.service";
import { SerpApiResponseReceiverService } from "./response-receiver.service";
import { SerpApiResponseValidatorService } from "./response-validator.service";

@Injectable()
export class SerpApiService {
  private readonly logger = new Logger(SerpApiService.name);

  constructor(
    private readonly queryBuilder: SerpApiQueryBuilderService,
    private readonly requestManager: SerpApiRequestManagerService,
    private readonly connector: SerpApiConnectorService,
    private readonly receiver: SerpApiResponseReceiverService,
    private readonly validator: SerpApiResponseValidatorService
  ) {}

  async fetchProducts(intent: SearchIntent, input: NormalizedQuestionInput): Promise<ProductRecord[]> {
    if (!this.requestManager.hasConfig()) {
      this.logger.warn("SerpAPI config missing; live SerpAPI calls are disabled");
      return [];
    }

    const queries = this.queryBuilder.buildQueries(intent);
    const combined: ProductRecord[] = [];
    let shouldStop = false;

    for (const query of queries) {
      if (shouldStop) {
        break;
      }

      const request = this.requestManager.buildRequest(query);
      if (!request) {
        continue;
      }

      try {
        const response = await this.connector.execute(request);
        const extracted = this.receiver.extractProducts(response);
        this.logger.log(`SerpAPI query "${query.query}" extracted ${extracted.length} rows`);
        combined.push(...extracted);
      } catch (error) {
        const firstAttempt = this.describeError(error);

        if (firstAttempt.retryable && this.shouldRetryWithReducedLoad(error)) {
          this.logger.warn(
            `SerpAPI call failed for query: ${query.query} (${firstAttempt.reason}); retrying with reduced load`
          );

          const retryRequest = this.requestManager.buildRetryRequest(request);

          try {
            const retryResponse = await this.connector.execute(retryRequest);
            const retryExtracted = this.receiver.extractProducts(retryResponse);
            this.logger.log(`SerpAPI retry "${query.query}" extracted ${retryExtracted.length} rows`);
            combined.push(...retryExtracted);
            continue;
          } catch (retryError) {
            const finalAttempt = this.describeError(retryError);
            this.logger.warn(`SerpAPI retry failed for query: ${query.query} (${finalAttempt.reason})`);
            shouldStop = !finalAttempt.retryable;
            continue;
          }
        }

        this.logger.warn(`SerpAPI call failed for query: ${query.query} (${firstAttempt.reason})`);
        shouldStop = !firstAttempt.retryable;
      }
    }

    const validated = this.validator.validate(combined, input);
    this.logger.log(`SerpAPI validated ${validated.length} rows from ${combined.length} extracted`);
    return validated;
  }

  private describeError(error: unknown): { reason: string; retryable: boolean } {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const providerMessage = this.extractProviderMessage(error.response?.data);

      if (status != null) {
        const retryable = ![400, 401, 403].includes(status);
        return {
          reason: `HTTP ${status}${providerMessage ? ` - ${providerMessage}` : ""}`,
          retryable
        };
      }

      if (error.code === "ECONNABORTED") {
        return {
          reason: "timeout",
          retryable: true
        };
      }

      return {
        reason: error.message,
        retryable: true
      };
    }

    return {
      reason: error instanceof Error ? error.message : "unknown error",
      retryable: true
    };
  }

  private extractProviderMessage(data: unknown): string | null {
    if (!data || typeof data !== "object") {
      return null;
    }

    const record = data as Record<string, unknown>;
    const candidates = ["error", "message", "details"];

    for (const key of candidates) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    }

    return null;
  }

  private shouldRetryWithReducedLoad(error: unknown): boolean {
    if (!axios.isAxiosError(error)) {
      return false;
    }

    const status = error.response?.status;

    if (error.code === "ECONNABORTED") {
      return true;
    }

    if (status === 429) {
      return true;
    }

    return typeof status === "number" && status >= 500;
  }
}
