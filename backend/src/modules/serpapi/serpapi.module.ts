import { Module } from "@nestjs/common";
import { SerpApiConnectorService } from "./connector.service";
import { SerpApiQueryBuilderService } from "./query-builder.service";
import { SerpApiRequestManagerService } from "./request-manager.service";
import { SerpApiResponseReceiverService } from "./response-receiver.service";
import { SerpApiResponseValidatorService } from "./response-validator.service";
import { SerpApiService } from "./serpapi.service";

@Module({
  providers: [
    SerpApiQueryBuilderService,
    SerpApiRequestManagerService,
    SerpApiConnectorService,
    SerpApiResponseReceiverService,
    SerpApiResponseValidatorService,
    SerpApiService
  ],
  exports: [SerpApiService]
})
export class SerpApiModule {}
