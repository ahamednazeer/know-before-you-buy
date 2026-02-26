import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Post,
  UnauthorizedException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CacheService } from "../cache/cache.service";
import { QuestionInputDto } from "../question/dto/question-input.dto";
import { RecommendationService } from "../recommendation/recommendation.service";

@Controller("admin")
export class AdminController {
  constructor(
    private readonly configService: ConfigService,
    private readonly cacheService: CacheService,
    private readonly recommendationService: RecommendationService
  ) {}

  @Get("cache/stats")
  cacheStats(@Headers("x-admin-token") adminToken?: string) {
    this.assertToken(adminToken);
    return this.cacheService.getStats();
  }

  @Delete("cache")
  clearCache(@Headers("x-admin-token") adminToken?: string) {
    this.assertToken(adminToken);
    this.cacheService.clearCache();
    return { status: "ok" };
  }

  @Post("cache/refresh")
  refreshCache(
    @Headers("x-admin-token") adminToken: string | undefined,
    @Body() body: QuestionInputDto
  ) {
    this.assertToken(adminToken);
    return this.recommendationService.generate({
      ...body,
      forceRefresh: true
    });
  }

  private assertToken(token: string | undefined) {
    const expectedToken = this.configService.get<string>("ADMIN_TOKEN", "");
    if (!expectedToken) {
      return;
    }

    if (!token || token !== expectedToken) {
      throw new UnauthorizedException("Invalid admin token");
    }
  }
}
