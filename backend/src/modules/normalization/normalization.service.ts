import { Injectable } from "@nestjs/common";
import { NormalizedProductRecord, ProductRecord } from "../../common/types";

const STOP_WORDS = new Set([
  "laptop",
  "notebook",
  "new",
  "edition",
  "with",
  "inch",
  "ssd",
  "ram"
]);

@Injectable()
export class NormalizationService {
  normalize(products: ProductRecord[]): NormalizedProductRecord[] {
    return products.map((item) => {
      const normalizedName = item.title
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const tokens = normalizedName
        .split(" ")
        .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

      const brand = this.findBrand(tokens) ?? tokens[0] ?? "generic";
      const model = (this.findModelToken(tokens) ?? tokens.slice(1, 4).join("-")) || "model";

      return {
        ...item,
        normalizedName,
        normalizedProductId: `${brand}-${model}`
      };
    });
  }

  private findBrand(tokens: string[]): string | null {
    const knownBrands = [
      "dell",
      "lenovo",
      "hp",
      "asus",
      "acer",
      "msi",
      "apple",
      "samsung",
      "realme",
      "xiaomi"
    ];

    for (const brand of knownBrands) {
      if (tokens.includes(brand)) {
        return brand;
      }
    }

    return null;
  }

  private findModelToken(tokens: string[]): string | null {
    for (const token of tokens) {
      if (/^[a-z]{1,4}\d{2,5}[a-z0-9]*$/i.test(token)) {
        return token;
      }
    }

    return null;
  }
}
