import { Injectable } from "@nestjs/common";
import { SearchIntent } from "../../common/types";

export interface SerpApiQuery {
  query: string;
  minPrice: number;
  maxPrice: number;
}

@Injectable()
export class SerpApiQueryBuilderService {
  buildQueries(intent: SearchIntent): SerpApiQuery[] {
    const queries = intent.queryTerms.slice(0, 4).map((queryTerm) => ({
      query: this.sanitizeQuery(queryTerm),
      minPrice: intent.budgetMin,
      maxPrice: intent.budgetMax
    }));

    if (queries.length === 0) {
      queries.push({
        query: this.sanitizeQuery(intent.category),
        minPrice: intent.budgetMin,
        maxPrice: intent.budgetMax
      });
    }

    return queries.filter((entry) => entry.query.length > 0);
  }

  private sanitizeQuery(query: string): string {
    return query
      .replace(/[\\/|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
}
