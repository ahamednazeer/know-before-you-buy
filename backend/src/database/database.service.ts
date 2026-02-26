import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Database = require("better-sqlite3");
import { existsSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import {
  PriceComparisonRow,
  PriceHistoryPoint,
  ProductProfile,
  ProductRecord
} from "../common/types";

interface CacheRow {
  title: string;
  price: number;
  source: "amazon" | "flipkart" | "other" | "unknown";
  link: string;
  image: string | null;
  rating: number | null;
  seller: string | null;
  raw_payload: string | null;
}

interface RecommendationRunRow {
  id: number;
  query_hash: string;
  input_payload: string;
  profile_payload: string;
  result_payload: string;
  created_at: string;
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private db!: Database.Database;

  constructor(private readonly configService: ConfigService) { }

  onModuleInit() {
    const configuredPath = this.configService.get<string>(
      "SQLITE_DB_PATH",
      "./data/knowbeforebuy.db"
    );

    const dbPath = resolve(configuredPath);
    const directory = dirname(dbPath);
    if (!existsSync(directory)) {
      mkdirSync(directory, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");

    this.initializeSchema();
  }

  onModuleDestroy() {
    if (this.db) {
      this.db.close();
    }
  }

  private initializeSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS product_cache (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        query_hash TEXT NOT NULL,
        normalized_product_id TEXT,
        product_name TEXT NOT NULL,
        source TEXT NOT NULL,
        price INTEGER NOT NULL,
        product_link TEXT NOT NULL,
        image_link TEXT,
        rating REAL,
        seller_name TEXT,
        fetched_at TEXT NOT NULL,
        raw_payload TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_product_cache_query_hash
      ON product_cache (query_hash);

      CREATE INDEX IF NOT EXISTS idx_product_cache_fetched_at
      ON product_cache (fetched_at);

      CREATE TABLE IF NOT EXISTS recommendation_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        query_hash TEXT NOT NULL,
        input_payload TEXT NOT NULL,
        profile_payload TEXT NOT NULL,
        result_payload TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_recommendation_runs_query_hash
      ON recommendation_runs (query_hash);
    `);
  }

  getFreshProducts(queryHash: string, ttlHours: number): ProductRecord[] {
    const now = Date.now();
    const minDate = new Date(now - ttlHours * 60 * 60 * 1000).toISOString();

    const rows = this.db
      .prepare(
        `
          SELECT
            product_name AS title,
            price,
            source,
            product_link AS link,
            image_link AS image,
            rating,
            seller_name AS seller,
            raw_payload
          FROM product_cache
          WHERE query_hash = ?
            AND fetched_at >= ?
          ORDER BY fetched_at DESC
        `
      )
      .all(queryHash, minDate) as CacheRow[];

    return rows.map((row) => ({
      title: row.title,
      price: row.price,
      source: row.source,
      link: row.link,
      image: row.image ?? undefined,
      rating: row.rating ?? undefined,
      seller: row.seller ?? undefined,
      raw: row.raw_payload ? JSON.parse(row.raw_payload) : undefined
    }));
  }

  upsertProducts(queryHash: string, products: ProductRecord[]) {
    const now = new Date().toISOString();

    const transaction = this.db.transaction((records: ProductRecord[]) => {
      this.db
        .prepare("DELETE FROM product_cache WHERE query_hash = ?")
        .run(queryHash);

      const statement = this.db.prepare(`
        INSERT INTO product_cache (
          query_hash,
          normalized_product_id,
          product_name,
          source,
          price,
          product_link,
          image_link,
          rating,
          seller_name,
          fetched_at,
          raw_payload
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of records) {
        statement.run(
          queryHash,
          null,
          item.title,
          item.source,
          Math.round(item.price),
          item.link,
          item.image ?? null,
          item.rating ?? null,
          item.seller ?? null,
          now,
          item.raw ? JSON.stringify(item.raw) : null
        );
      }
    });

    transaction(products);
  }

  saveRecommendationRun(
    queryHash: string,
    inputPayload: unknown,
    profile: ProductProfile,
    result: PriceComparisonRow[]
  ) {
    this.db
      .prepare(
        `
          INSERT INTO recommendation_runs (
            query_hash,
            input_payload,
            profile_payload,
            result_payload,
            created_at
          ) VALUES (?, ?, ?, ?, ?)
        `
      )
      .run(
        queryHash,
        JSON.stringify(inputPayload),
        JSON.stringify(profile),
        JSON.stringify(result),
        new Date().toISOString()
      );
  }

  getRecentRuns(limit: number = 20): Array<{
    id: number;
    queryHash: string;
    input: Record<string, unknown>;
    profile: Record<string, unknown>;
    productCount: number;
    createdAt: string;
  }> {
    const rows = this.db
      .prepare(
        `
          SELECT id, query_hash, input_payload, profile_payload, result_payload, created_at
          FROM recommendation_runs
          ORDER BY datetime(created_at) DESC, id DESC
          LIMIT ?
        `
      )
      .all(limit) as RecommendationRunRow[];

    return rows.map((row) => {
      let input: Record<string, unknown> = {};
      let profile: Record<string, unknown> = {};
      let productCount = 0;

      try { input = JSON.parse(row.input_payload) as Record<string, unknown>; } catch { }
      try { profile = JSON.parse(row.profile_payload) as Record<string, unknown>; } catch { }
      try {
        const result = JSON.parse(row.result_payload);
        productCount = Array.isArray(result) ? result.length : 0;
      } catch { }

      return {
        id: row.id,
        queryHash: row.query_hash,
        input,
        profile,
        productCount,
        createdAt: row.created_at
      };
    });
  }

  getRunById(id: number): {
    input: Record<string, unknown>;
    profile: Record<string, unknown>;
    products: unknown[];
    createdAt: string;
  } | null {
    const row = this.db
      .prepare(
        `SELECT input_payload, profile_payload, result_payload, created_at FROM recommendation_runs WHERE id = ?`
      )
      .get(id) as RecommendationRunRow | undefined;

    if (!row) return null;

    let input: Record<string, unknown> = {};
    let profile: Record<string, unknown> = {};
    let products: unknown[] = [];

    try { input = JSON.parse(row.input_payload) as Record<string, unknown>; } catch { }
    try { profile = JSON.parse(row.profile_payload) as Record<string, unknown>; } catch { }
    try {
      const parsed = JSON.parse(row.result_payload);
      products = Array.isArray(parsed) ? parsed : [];
    } catch { }

    return { input, profile, products, createdAt: row.created_at };
  }

  getTrackedProducts(limit: number = 50): Array<{
    productName: string;
    source: string;
    price: number;
    link: string;
    image: string | null;
    rating: number | null;
    fetchedAt: string;
  }> {
    const rows = this.db
      .prepare(
        `
          SELECT product_name, source, price, product_link, image_link, rating, fetched_at
          FROM product_cache
          ORDER BY datetime(fetched_at) DESC
          LIMIT ?
        `
      )
      .all(limit) as Array<{
        product_name: string;
        source: string;
        price: number;
        product_link: string;
        image_link: string | null;
        rating: number | null;
        fetched_at: string;
      }>;

    return rows.map((row) => ({
      productName: row.product_name,
      source: row.source,
      price: row.price,
      link: row.product_link,
      image: row.image_link,
      rating: row.rating,
      fetchedAt: row.fetched_at
    }));
  }

  clearCache() {
    this.db.prepare("DELETE FROM product_cache").run();
  }

  clearHistory() {
    this.db.prepare("DELETE FROM recommendation_runs").run();
  }

  getCacheStats() {
    const row = this.db
      .prepare(
        `
          SELECT
            COUNT(*) AS total,
            MAX(fetched_at) AS lastFetchedAt
          FROM product_cache
        `
      )
      .get() as { total: number; lastFetchedAt: string | null };

    return {
      total: row.total ?? 0,
      lastFetchedAt: row.lastFetchedAt
    };
  }

  getPriceHistory(
    queryHash: string,
    normalizedProductIds: string[],
    limit: number
  ): Record<string, PriceHistoryPoint[]> {
    if (normalizedProductIds.length === 0 || limit <= 0) {
      return {};
    }

    const uniqueIds = [...new Set(normalizedProductIds)];
    const idSet = new Set(uniqueIds);
    const historyByProduct = uniqueIds.reduce<Record<string, PriceHistoryPoint[]>>((acc, id) => {
      acc[id] = [];
      return acc;
    }, {});

    const rows = this.db
      .prepare(
        `
          SELECT
            created_at,
            result_payload
          FROM recommendation_runs
          WHERE query_hash = ?
          ORDER BY datetime(created_at) DESC, id DESC
          LIMIT ?
        `
      )
      .all(queryHash, limit) as RecommendationRunRow[];

    for (const row of rows) {
      let parsed: unknown;

      try {
        parsed = JSON.parse(row.result_payload);
      } catch {
        continue;
      }

      if (!Array.isArray(parsed)) {
        continue;
      }

      for (const candidate of parsed) {
        if (!candidate || typeof candidate !== "object") {
          continue;
        }

        const record = candidate as Record<string, unknown>;
        const normalizedProductId = record.normalizedProductId;
        if (typeof normalizedProductId !== "string" || !idSet.has(normalizedProductId)) {
          continue;
        }

        const prices = this.pickObject(record.prices);
        const amazon = this.pickNumber(prices?.amazon);
        const flipkart = this.pickNumber(prices?.flipkart);
        const bestDeal = this.pickObject(record.bestDeal);
        const bestPrice = this.pickNumber(bestDeal?.price) ?? this.pickBestPrice(amazon, flipkart);

        historyByProduct[normalizedProductId].push({
          capturedAt: row.created_at,
          amazon,
          flipkart,
          bestPrice
        });
      }
    }

    for (const productId of uniqueIds) {
      historyByProduct[productId] = historyByProduct[productId].sort((a, b) =>
        a.capturedAt.localeCompare(b.capturedAt)
      );
    }

    return historyByProduct;
  }

  private pickObject(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== "object") {
      return null;
    }

    return value as Record<string, unknown>;
  }

  private pickNumber(value: unknown): number | null {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return null;
    }

    return value;
  }

  private pickBestPrice(amazon: number | null, flipkart: number | null): number | null {
    if (amazon == null && flipkart == null) {
      return null;
    }

    if (amazon == null) {
      return flipkart;
    }

    if (flipkart == null) {
      return amazon;
    }

    return Math.min(amazon, flipkart);
  }
}
