import { Module } from "@nestjs/common";
import { FallbackProductsService } from "./fallback-products.service";

@Module({
  providers: [FallbackProductsService],
  exports: [FallbackProductsService]
})
export class FallbackModule {}
