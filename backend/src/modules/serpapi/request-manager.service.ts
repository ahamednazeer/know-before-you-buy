import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SerpApiQuery } from "./query-builder.service";

export interface SerpApiRequest {
  url: string;
  params: Record<string, string | number>;
  timeout: number;
}

@Injectable()
export class SerpApiRequestManagerService {
  constructor(private readonly configService: ConfigService) {}

  hasConfig(): boolean {
    const key = this.configService.get<string>("SERPAPI_KEY", "");
    return Boolean(key && !key.includes("replace"));
  }

  buildRequest(query: SerpApiQuery): SerpApiRequest | null {
    const apiKey = this.configService.get<string>("SERPAPI_KEY", "");
    if (!apiKey) {
      return null;
    }

    const url = this.configService.get<string>("SERPAPI_BASE_URL", "https://serpapi.com/search.json");
    const engine = this.configService.get<string>("SERPAPI_ENGINE", "google_shopping");
    const country = this.configService.get<string>("SERPAPI_COUNTRY", "in");
    const language = this.configService.get<string>("SERPAPI_LANGUAGE", "en");
    const location = this.configService.get<string>("SERPAPI_LOCATION", "India");
    const timeout = this.configService.get<number>("SERPAPI_TIMEOUT_MS", 5000);
    const num = this.configService.get<number>("SERPAPI_RESULTS_LIMIT", 20);

    return {
      url,
      timeout,
      params: {
        api_key: apiKey,
        engine,
        q: query.query,
        gl: country,
        hl: language,
        location,
        num,
        no_cache: "true"
      }
    };
  }

  buildRetryRequest(request: SerpApiRequest): SerpApiRequest {
    const currentLimit = this.toNumber(request.params.num, 20);

    return {
      ...request,
      timeout: Math.max(request.timeout + 3000, 8000),
      params: {
        ...request.params,
        num: Math.max(8, Math.floor(currentLimit / 2))
      }
    };
  }

  private toNumber(value: string | number | undefined, fallback: number): number {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string") {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }

    return fallback;
  }
}
