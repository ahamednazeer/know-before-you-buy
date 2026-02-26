import { Module } from "@nestjs/common";
import { CacheModule } from "../cache/cache.module";
import { RecommendationModule } from "../recommendation/recommendation.module";
import { AdminController } from "./admin.controller";

@Module({
  imports: [CacheModule, RecommendationModule],
  controllers: [AdminController]
})
export class AdminModule {}
