import { Injectable } from "@nestjs/common";
import { PriceComparisonRow, ProductProfile } from "../../common/types";

@Injectable()
export class RecommendationMergeService {
  merge(profile: ProductProfile, comparedRows: PriceComparisonRow[]): {
    profile: ProductProfile;
    products: PriceComparisonRow[];
  } {
    return {
      profile,
      products: comparedRows
    };
  }
}
