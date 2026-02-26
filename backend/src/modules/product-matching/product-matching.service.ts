import { Injectable } from "@nestjs/common";
import { NormalizedQuestionInput, ProductProfile, SearchIntent } from "../../common/types";

@Injectable()
export class ProductMatchingService {
  buildSearchIntent(profile: ProductProfile, input: NormalizedQuestionInput): SearchIntent {
    const category = this.sanitizeToken(profile.category);
    const usage = this.sanitizeToken(input.usage);

    // Build focused, short search queries instead of dumping everything
    const queries: string[] = [];

    // Query 1: Brand-focused (best for finding specific products)
    if (input.preferredBrands.length > 0) {
      const topBrands = input.preferredBrands.slice(0, 2).join(" ");
      queries.push(`${topBrands} ${category} ${usage} under ${input.budgetMax}`);
    }

    // Query 2: Spec-focused (best for finding by specs)
    const keySpecs = [profile.cpu, profile.ram, profile.storage]
      .filter(Boolean)
      .map((s) => this.sanitizeToken(s))
      .join(" ");
    queries.push(`best ${category} ${keySpecs} India`);

    // Query 3: Usage-focused (catches usage-specific recommendations)
    queries.push(`best ${category} for ${usage} under ${input.budgetMax}`);

    // Query 4: Feature-focused if user specified features
    const featureTerms = input.preferredFeatures
      .map((f) => this.sanitizeToken(f))
      .filter(Boolean)
      .slice(0, 2);

    if (featureTerms.length > 0) {
      queries.push(`${category} ${featureTerms.join(" ")} ${input.preferredBrands[0] ?? ""} India`.trim());
    }

    // Dedupe and clean up
    const uniqueTerms = [...new Set(queries.map((q) => q.replace(/\s+/g, " ").trim()))].slice(0, 4);

    return {
      queryTerms: uniqueTerms,
      budgetMin: input.budgetMin,
      budgetMax: input.budgetMax,
      category: input.category,
      preferredBrands: input.preferredBrands,
      preferredFeatures: input.preferredFeatures
    };
  }

  private sanitizeToken(input: string): string {
    return input
      .replace(/[^\w\s/+.-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
}
