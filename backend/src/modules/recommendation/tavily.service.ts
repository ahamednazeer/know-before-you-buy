import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios from "axios";

export interface TavilyResult {
    title: string;
    url: string;
    content: string;
    score: number;
}

export interface TavilySearchResult {
    answer: string | null;
    results: TavilyResult[];
    query: string;
}

@Injectable()
export class TavilyService {
    private readonly logger = new Logger(TavilyService.name);

    constructor(private readonly configService: ConfigService) { }

    async search(params: {
        category: string;
        usage: string;
        budgetMax: number;
        preferredFeatures: string[];
        productNames?: string[];
    }): Promise<TavilySearchResult | null> {
        const apiKey = this.configService.get<string>("TAVILY_API_KEY", "");
        if (!apiKey) {
            this.logger.warn("Tavily search skipped: TAVILY_API_KEY missing");
            return null;
        }

        const timeout = this.configService.get<number>("TAVILY_TIMEOUT_MS", 8000);
        const query = this.buildQuery(params);

        try {
            const response = await axios.post(
                "https://api.tavily.com/search",
                {
                    query,
                    search_depth: "advanced",
                    include_answer: "basic",
                    max_results: 5,
                    topic: "general"
                },
                {
                    timeout,
                    headers: {
                        Authorization: `Bearer ${apiKey}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const data = response.data;
            const answer =
                typeof data?.answer === "string" && data.answer.trim().length > 0
                    ? data.answer.trim()
                    : null;

            const results: TavilyResult[] = Array.isArray(data?.results)
                ? data.results
                    .filter(
                        (r: Record<string, unknown>) =>
                            typeof r.title === "string" && typeof r.content === "string"
                    )
                    .map((r: Record<string, unknown>) => ({
                        title: String(r.title).trim(),
                        url: String(r.url ?? "").trim(),
                        content: String(r.content).trim().slice(0, 500),
                        score: typeof r.score === "number" ? r.score : 0
                    }))
                : [];

            this.logger.log(
                `Tavily search returned ${results.length} results (answer=${answer ? "yes" : "no"}) for: "${query}"`
            );

            return { answer, results, query };
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Unknown error";
            this.logger.warn(`Tavily search failed: ${message}`);
            return null;
        }
    }

    private buildQuery(params: {
        category: string;
        usage: string;
        budgetMax: number;
        preferredFeatures: string[];
        productNames?: string[];
    }): string {
        const budgetLabel =
            params.budgetMax >= 100000
                ? `under ₹${Math.round(params.budgetMax / 100000)}L`
                : `under ₹${params.budgetMax.toLocaleString("en-IN")}`;

        const parts = [
            `best ${params.category} for ${params.usage}`,
            budgetLabel,
            "India 2025 buying guide"
        ];

        if (params.preferredFeatures.length > 0) {
            parts.push(params.preferredFeatures.slice(0, 3).join(" "));
        }

        if (params.productNames && params.productNames.length > 0) {
            parts.push(`like ${params.productNames.slice(0, 2).join(" or ")}`);
        }

        return parts.join(" ");
    }
}
