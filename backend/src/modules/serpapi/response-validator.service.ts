import { Injectable } from "@nestjs/common";
import { NormalizedQuestionInput, ProductRecord } from "../../common/types";

@Injectable()
export class SerpApiResponseValidatorService {
  validate(products: ProductRecord[], input: NormalizedQuestionInput): ProductRecord[] {
    const filtered = products.filter(
      (item) =>
        (item.source === "amazon" || item.source === "flipkart" || item.source === "other") &&
        item.price >= input.budgetMin &&
        item.price <= input.budgetMax &&
        item.link.startsWith("http") &&
        item.title.trim().length > 0
    );

    const preferred = filtered
      .filter((item) => item.source === "amazon" || item.source === "flipkart")
      .sort((a, b) => a.price - b.price);

    const secondary = filtered
      .filter((item) => item.source === "other")
      .sort((a, b) => a.price - b.price);

    return [...preferred, ...secondary].slice(0, input.maxResults * 6);
  }
}
