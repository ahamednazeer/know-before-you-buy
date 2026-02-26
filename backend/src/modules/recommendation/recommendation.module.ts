import { Module } from "@nestjs/common";
import { CacheModule } from "../cache/cache.module";
import { DecisionEngineModule } from "../decision-engine/decision-engine.module";
import { FallbackModule } from "../fallback/fallback.module";
import { NormalizationModule } from "../normalization/normalization.module";
import { PriceProcessingModule } from "../price-processing/price-processing.module";
import { ProductMatchingModule } from "../product-matching/product-matching.module";
import { QuestionModule } from "../question/question.module";
import { SerpApiModule } from "../serpapi/serpapi.module";
import { FeatureSuggestionService } from "./feature-suggestion.service";
import { OutputService } from "./output.service";
import { RecommendationController } from "./recommendation.controller";
import { RecommendationMergeService } from "./recommendation-merge.service";
import { RecommendationService } from "./recommendation.service";
import { TavilyService } from "./tavily.service";

@Module({
  imports: [
    QuestionModule,
    DecisionEngineModule,
    ProductMatchingModule,
    SerpApiModule,
    FallbackModule,
    NormalizationModule,
    PriceProcessingModule,
    CacheModule
  ],
  controllers: [RecommendationController],
  providers: [
    RecommendationService,
    RecommendationMergeService,
    OutputService,
    FeatureSuggestionService,
    TavilyService
  ],
  exports: [RecommendationService]
})
export class RecommendationModule { }
