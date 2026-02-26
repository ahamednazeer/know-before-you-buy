import { Injectable } from "@nestjs/common";
import { NormalizedProductRecord, PriceComparisonRow, SourceName } from "../../common/types";

interface GroupBucket {
  normalizedProductId: string;
  productName: string;
  image: string | null;
  ratings: number[];
  prices: {
    amazon: number | null;
    flipkart: number | null;
  };
  links: {
    amazon: string | null;
    flipkart: string | null;
  };
  otherOffers: Map<string, { platform: string; price: number; link: string | null }>;
}

@Injectable()
export class PriceProcessingService {
  compare(
    products: NormalizedProductRecord[],
    maxResults: number,
    preferredBrands: string[] = []
  ): PriceComparisonRow[] {
    const grouped = new Map<string, GroupBucket>();

    for (const product of products) {
      const existing = grouped.get(product.normalizedProductId) ?? {
        normalizedProductId: product.normalizedProductId,
        productName: product.title,
        image: product.image ?? null,
        ratings: [],
        prices: {
          amazon: null,
          flipkart: null
        },
        links: {
          amazon: null,
          flipkart: null
        },
        otherOffers: new Map<string, { platform: string; price: number; link: string | null }>()
      };

      if (product.title.length > existing.productName.length) {
        existing.productName = product.title;
      }

      if (!existing.image && product.image) {
        existing.image = product.image;
      }

      if (typeof product.rating === "number") {
        existing.ratings.push(product.rating);
      }

      if (product.source === "amazon") {
        const nextAmazon = this.pickLower(existing.prices.amazon, product.price);
        if (nextAmazon !== existing.prices.amazon || !existing.links.amazon) {
          existing.prices.amazon = nextAmazon;
          existing.links.amazon = product.link;
        }
      }

      if (product.source === "flipkart") {
        const nextFlipkart = this.pickLower(existing.prices.flipkart, product.price);
        if (nextFlipkart !== existing.prices.flipkart || !existing.links.flipkart) {
          existing.prices.flipkart = nextFlipkart;
          existing.links.flipkart = product.link;
        }
      }

      if (product.source === "other" || product.source === "unknown") {
        const platform = this.pickPlatformName(product);
        const existingOffer = existing.otherOffers.get(platform);
        if (!existingOffer || product.price < existingOffer.price) {
          existing.otherOffers.set(platform, {
            platform,
            price: product.price,
            link: product.link
          });
        }
      }

      grouped.set(product.normalizedProductId, existing);
    }

    const brandPatterns = this.expandBrandAliases(
      preferredBrands.filter(Boolean).map((brand) => brand.toLowerCase().trim())
    );

    const rows = [...grouped.values()]
      .map((bucket) => this.toComparisonRow(bucket))
      .sort((a, b) => {
        // Preferred brand boost: matching products go first
        const aMatchesBrand = brandPatterns.length > 0 && brandPatterns.some((brand: string) =>
          a.productName.toLowerCase().includes(brand)
        );
        const bMatchesBrand = brandPatterns.length > 0 && brandPatterns.some((brand: string) =>
          b.productName.toLowerCase().includes(brand)
        );

        // Brand matches always rank above non-matches
        if (aMatchesBrand !== bMatchesBrand) {
          return aMatchesBrand ? -1 : 1;
        }

        // Within same brand-match tier, sort by price then rating
        const priceA = a.bestDeal.price ?? Number.MAX_SAFE_INTEGER;
        const priceB = b.bestDeal.price ?? Number.MAX_SAFE_INTEGER;
        if (priceA !== priceB) {
          return priceA - priceB;
        }

        return (b.rating ?? 0) - (a.rating ?? 0);
      })
      .slice(0, maxResults);

    return rows;
  }

  private toComparisonRow(bucket: GroupBucket): PriceComparisonRow {
    const candidateDeals: Array<{
      source: SourceName;
      platform: string;
      price: number;
      link: string | null;
    }> = [];

    if (bucket.prices.amazon != null) {
      candidateDeals.push({
        source: "amazon",
        platform: "Amazon",
        price: bucket.prices.amazon,
        link: bucket.links.amazon
      });
    }

    if (bucket.prices.flipkart != null) {
      candidateDeals.push({
        source: "flipkart",
        platform: "Flipkart",
        price: bucket.prices.flipkart,
        link: bucket.links.flipkart
      });
    }

    const otherOffers = [...bucket.otherOffers.values()].sort((a, b) => a.price - b.price);
    for (const offer of otherOffers) {
      candidateDeals.push({
        source: "other",
        platform: offer.platform,
        price: offer.price,
        link: offer.link
      });
    }

    const best = candidateDeals.sort((a, b) => a.price - b.price)[0];

    const savings =
      bucket.prices.amazon != null && bucket.prices.flipkart != null
        ? Math.abs(bucket.prices.amazon - bucket.prices.flipkart)
        : null;

    const rating =
      bucket.ratings.length > 0
        ? Number((bucket.ratings.reduce((sum, value) => sum + value, 0) / bucket.ratings.length).toFixed(1))
        : null;

    return {
      normalizedProductId: bucket.normalizedProductId,
      productName: bucket.productName,
      rating,
      priceHistory: [],
      prices: bucket.prices,
      links: bucket.links,
      otherOffers,
      image: bucket.image,
      bestDeal: best
        ? {
          source: best.source,
          platform: best.platform,
          price: best.price,
          link: best.link
        }
        : {
          source: "unknown",
          platform: null,
          price: null,
          link: null
        },
      savings
    };
  }

  private pickPlatformName(product: NormalizedProductRecord): string {
    if (product.seller && product.seller.trim().length > 0) {
      return product.seller.trim();
    }

    try {
      const host = new URL(product.link).hostname.toLowerCase().replace(/^www\./, "");
      return host || "Other Store";
    } catch {
      return "Other Store";
    }
  }

  private pickLower(current: number | null, candidate: number): number {
    if (current == null) {
      return candidate;
    }

    return Math.min(current, candidate);
  }

  private expandBrandAliases(brands: string[]): string[] {
    const aliasMap: Record<string, string[]> = {
      apple: ["apple", "macbook", "mac ", "imac"],
      hp: ["hp", "hewlett", "pavilion", "victus", "omen", "envy", "probook", "elitebook"],
      lenovo: ["lenovo", "thinkpad", "ideapad", "legion", "yoga", "loq"],
      dell: ["dell", "inspiron", "latitude", "xps", "vostro"],
      asus: ["asus", "vivobook", "zenbook", "rog", "tuf gaming"],
      acer: ["acer", "aspire", "nitro", "swift", "predator"],
      samsung: ["samsung", "galaxy book"],
      msi: ["msi", "modern", "prestige", "katana", "stealth"],
      microsoft: ["microsoft", "surface"]
    };

    const expanded = new Set<string>();
    for (const brand of brands) {
      expanded.add(brand);
      const aliases = aliasMap[brand];
      if (aliases) {
        for (const alias of aliases) {
          expanded.add(alias);
        }
      }
    }

    return [...expanded];
  }
}
