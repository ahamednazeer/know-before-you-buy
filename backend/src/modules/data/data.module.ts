import { Module } from "@nestjs/common";
import { CacheModule } from "../cache/cache.module";
import { DataController } from "./data.controller";

@Module({
    imports: [CacheModule],
    controllers: [DataController]
})
export class DataModule { }
