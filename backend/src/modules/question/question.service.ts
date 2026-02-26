import { BadRequestException, Injectable } from "@nestjs/common";
import { clamp, toTitleCase } from "../../common/utils";
import { NormalizedQuestionInput } from "../../common/types";
import { QuestionInputDto } from "./dto/question-input.dto";

@Injectable()
export class QuestionService {
  normalize(input: QuestionInputDto): NormalizedQuestionInput {
    if (input.budgetMin > input.budgetMax) {
      throw new BadRequestException("budgetMin cannot be greater than budgetMax");
    }

    return {
      category: toTitleCase(input.category.trim()),
      usage: toTitleCase(input.usage.trim()),
      budgetMin: Math.round(input.budgetMin),
      budgetMax: Math.round(input.budgetMax),
      preferredBrands:
        input.preferredBrands?.map((brand) => toTitleCase(brand.trim())).filter(Boolean) ?? [],
      preferredFeatures:
        input.preferredFeatures
          ?.map((feature) => feature.replace(/\s+/g, " ").trim())
          .filter(Boolean) ?? [],
      maxResults: clamp(input.maxResults ?? 5, 1, 10),
      forceRefresh: input.forceRefresh ?? false
    };
  }
}
