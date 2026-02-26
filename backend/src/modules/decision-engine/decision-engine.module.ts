import { Module } from "@nestjs/common";
import { DecisionEngineService } from "./decision-engine.service";
import { GroqService } from "./groq.service";

@Module({
  providers: [DecisionEngineService, GroqService],
  exports: [DecisionEngineService]
})
export class DecisionEngineModule {}
