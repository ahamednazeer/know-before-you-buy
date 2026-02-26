import { Module } from "@nestjs/common";
import { PriceProcessingService } from "./price-processing.service";

@Module({
  providers: [PriceProcessingService],
  exports: [PriceProcessingService]
})
export class PriceProcessingModule {}
