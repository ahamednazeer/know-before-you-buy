import { Injectable } from "@nestjs/common";
import { NormalizedQuestionInput, ProductProfile } from "../../common/types";
import { GroqService } from "./groq.service";

@Injectable()
export class DecisionEngineService {
  constructor(private readonly groqService: GroqService) { }

  async buildProfile(input: NormalizedQuestionInput): Promise<ProductProfile> {
    const usage = input.usage.toLowerCase();
    const category = input.category;
    const brands = input.preferredBrands.map((b) => b.toLowerCase());

    const baseProfile = this.pickBaseProfile(category, usage, input.budgetMax, brands);

    return this.groqService.enrichProfile(baseProfile, {
      min: input.budgetMin,
      max: input.budgetMax
    }, input.preferredFeatures, input.preferredBrands);
  }

  private pickBaseProfile(
    category: string,
    usage: string,
    budgetMax: number,
    brands: string[]
  ): ProductProfile {
    const isApple = brands.some((b) => b.includes("apple") || b.includes("mac"));

    if (category.toLowerCase().includes("laptop")) {
      // Apple-specific profiles
      if (isApple) {
        return {
          category,
          usage,
          cpu: budgetMax >= 120000 ? "Apple M3 Pro" : budgetMax >= 90000 ? "Apple M3" : "Apple M2",
          ram: budgetMax >= 120000 ? "18GB" : "8GB",
          storage: budgetMax >= 100000 ? "512GB SSD" : "256GB SSD",
          display: "Retina Display"
        };
      }

      if (usage.includes("gaming")) {
        return {
          category,
          usage,
          cpu: budgetMax >= 90000 ? "Intel i7 / Ryzen 7" : "Intel i5 / Ryzen 5",
          ram: budgetMax >= 80000 ? "16GB" : "8GB",
          storage: "512GB SSD",
          display: "15.6 inch FHD 120Hz"
        };
      }

      if (usage.includes("program") || usage.includes("development") || usage.includes("coding")) {
        return {
          category,
          usage,
          cpu: budgetMax >= 90000 ? "Intel i7 / Ryzen 7" : "Intel i5 / Ryzen 5",
          ram: "16GB",
          storage: "512GB SSD",
          display: "14-15.6 inch FHD IPS"
        };
      }

      if (usage.includes("editing") || usage.includes("design")) {
        return {
          category,
          usage,
          cpu: "Intel i7 / Ryzen 7",
          ram: "16GB",
          storage: "1TB SSD",
          display: "FHD/2K color accurate panel"
        };
      }

      return {
        category,
        usage,
        cpu: "Intel i5 / Ryzen 5",
        ram: budgetMax >= 70000 ? "16GB" : "8GB",
        storage: "512GB SSD",
        display: "15.6 inch FHD"
      };
    }

    // Non-laptop generic profile
    if (isApple) {
      return {
        category,
        usage,
        cpu: "Apple Silicon",
        ram: "8GB+",
        storage: "256GB+",
        notes: "Apple product profile"
      };
    }

    return {
      category,
      usage,
      cpu: "Balanced Mid-range",
      ram: "8GB+",
      storage: "128GB+",
      notes: "Profile generated for non-laptop category"
    };
  }
}
