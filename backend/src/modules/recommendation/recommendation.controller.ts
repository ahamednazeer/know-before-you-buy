import { Body, Controller, Post } from "@nestjs/common";
import { QuestionInputDto } from "../question/dto/question-input.dto";
import { RecommendationService } from "./recommendation.service";

@Controller("recommendations")
export class RecommendationController {
  constructor(private readonly recommendationService: RecommendationService) {}

  @Post("generate")
  generate(@Body() body: QuestionInputDto) {
    return this.recommendationService.generate(body);
  }
}
