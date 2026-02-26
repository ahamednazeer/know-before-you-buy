import { Injectable } from "@nestjs/common";
import { ProductRecord, SourceName } from "../../common/types";
import { toNumber } from "../../common/utils";

interface UnknownRecord {
  [key: string]: unknown;
}

@Injectable()
export class SerpApiResponseReceiverService {
  extractProducts(payload: unknown): ProductRecord[] {
    if (!payload || typeof payload !== "object") {
      return [];
    }

    const root = payload as UnknownRecord;
    const shoppingResults = this.extractArray(root, "shopping_results");
    const inlineResults = this.extractArray(root, "inline_shopping_results");
    const productResults = this.extractArray(root, "organic_results");

    const rows = [...shoppingResults, ...inlineResults, ...productResults];

    const mapped = rows
      .map((row) => this.mapRow(row))
      .filter((item): item is ProductRecord => item !== null);

    const seen = new Set<string>();
    return mapped.filter((item) => {
      const key = `${item.source}|${item.seller ?? "na"}|${item.title}|${Math.round(item.price)}`;
      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
  }

  private extractArray(root: UnknownRecord, key: string): UnknownRecord[] {
    const value = root[key];
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((item): item is UnknownRecord => typeof item === "object" && item !== null);
  }

  private mapRow(row: UnknownRecord): ProductRecord | null {
    const title = this.pickString(row, ["title", "name"]);
    const link = this.pickString(row, ["product_link", "link", "url"]);
    const sourceText = this.pickString(row, ["source", "seller", "merchant", "store"]) ?? "";

    const priceValue =
      this.pickNumber(row, ["extracted_price", "price", "total_price"]) ??
      this.pickString(row, ["price", "extracted_price", "total_price"]);

    const price = toNumber(priceValue, -1);

    if (!title || !link || price <= 0) {
      return null;
    }

    const seller = sourceText || this.extractHostLabel(link);

    return {
      title,
      price,
      link,
      source: this.detectSource(seller, link),
      image: this.pickString(row, ["thumbnail", "image", "image_url"]) ?? undefined,
      rating: this.pickNumber(row, ["rating", "reviews_rating"]) ?? undefined,
      seller,
      raw: row
    };
  }

  private detectSource(source: string, link: string): SourceName {
    const normalized = source.toLowerCase();

    if (normalized.includes("amazon") || link.includes("amazon")) {
      return "amazon";
    }

    if (normalized.includes("flipkart") || link.includes("flipkart")) {
      return "flipkart";
    }

    return "other";
  }

  private extractHostLabel(link: string): string {
    try {
      const host = new URL(link).hostname.toLowerCase().replace(/^www\./, "");
      const base = host.split(".")[0];
      if (!base) {
        return "Other Store";
      }

      return base
        .split(/[-_]/g)
        .filter(Boolean)
        .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
        .join(" ");
    } catch {
      return "Other Store";
    }
  }

  private pickString(row: UnknownRecord, fields: string[]): string | null {
    for (const field of fields) {
      const value = row[field];
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    }

    return null;
  }

  private pickNumber(row: UnknownRecord, fields: string[]): number | null {
    for (const field of fields) {
      const value = row[field];
      if (typeof value === "number" && Number.isFinite(value)) {
        return value;
      }
    }

    return null;
  }
}
