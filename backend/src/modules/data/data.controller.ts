import { Controller, Delete, Get, Param, ParseIntPipe, Query } from "@nestjs/common";
import { CacheService } from "../cache/cache.service";

@Controller("data")
export class DataController {
    constructor(private readonly cacheService: CacheService) { }

    @Get("stats")
    getStats() {
        return this.cacheService.getStats();
    }

    @Get("history")
    getHistory(@Query("limit") limit?: string) {
        const parsedLimit = limit ? parseInt(limit, 10) : 20;
        return this.cacheService.getHistory(parsedLimit > 0 ? parsedLimit : 20);
    }

    @Get("history/:id")
    getRunById(@Param("id", ParseIntPipe) id: number) {
        const run = this.cacheService.getRunById(id);
        if (!run) {
            return { error: "Not found" };
        }

        return run;
    }

    @Get("products")
    getTrackedProducts(@Query("limit") limit?: string) {
        const parsedLimit = limit ? parseInt(limit, 10) : 50;
        return this.cacheService.getTrackedProducts(parsedLimit > 0 ? parsedLimit : 50);
    }

    @Delete("history")
    clearHistory() {
        this.cacheService.clearHistory();
        return { status: "ok" };
    }

    @Delete("cache")
    clearCache() {
        this.cacheService.clearCache();
        return { status: "ok" };
    }
}
