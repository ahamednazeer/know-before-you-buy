import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "./database/database.module";
import { HealthController } from "./health.controller";
import { AdminModule } from "./modules/admin/admin.module";
import { CacheModule } from "./modules/cache/cache.module";
import { DataModule } from "./modules/data/data.module";
import { DecisionEngineModule } from "./modules/decision-engine/decision-engine.module";
import { NormalizationModule } from "./modules/normalization/normalization.module";
import { PriceProcessingModule } from "./modules/price-processing/price-processing.module";
import { ProductMatchingModule } from "./modules/product-matching/product-matching.module";
import { QuestionModule } from "./modules/question/question.module";
import { RecommendationModule } from "./modules/recommendation/recommendation.module";
import { SerpApiModule } from "./modules/serpapi/serpapi.module";

@Module({
  controllers: [HealthController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true
    }),
    DatabaseModule,
    QuestionModule,
    DecisionEngineModule,
    ProductMatchingModule,
    SerpApiModule,
    NormalizationModule,
    PriceProcessingModule,
    CacheModule,
    RecommendationModule,
    AdminModule,
    DataModule
  ]
})
export class AppModule { }

