# KnowBeforeBuy - Complete System Architecture Flow

## 1. End-to-End Pipeline

```text
User
  -> Next.js UI (Question Flow)
  -> NestJS API Gateway
  -> Decision Engine (Groq-assisted + rule layer)
  -> Product Matching
  -> SerpAPI Integration Module
  -> Response Validation + Normalization
  -> Price Processing + Comparison
  -> Recommendation Merge
  -> Cache/Storage (SQLite)
  -> Final Response API
  -> Next.js Results UI
```

---

## 2. Tech Stack Mapping

- Frontend: `Next.js` (App Router, Server Components + client components for forms/results)
- Backend: `NestJS` (modular service architecture)
- Database: `SQLite` (via Prisma or TypeORM)
- AI Engine: `Groq` (recommendation profile + optional ranking/explanation generation)
- External Price Data: `SerpAPI` (Amazon/Flipkart shopping listings)

---

## 3. Core Modules (Backend - NestJS)

### 3.1 Question Module
- Accepts user inputs: category, budget, usage, constraints.
- Validates payload and normalizes units (e.g., `50k-80k -> 50000-80000`).

### 3.2 Decision Engine
- Builds recommended product profile.
- Combines:
  - deterministic rules (budget/usage/category mapping),
  - Groq refinement (optional inference for better fit).
- Output example:
  - category: Laptop
  - cpu: i5
  - ram: 16GB
  - storage: 512GB SSD

### 3.3 Product Matching Module
- Converts profile into structured search intent.
- Creates keyword variants:
  - `"laptop i5 16gb 512gb ssd"`
  - `"programming laptop i5 16gb"`

### 3.4 SerpAPI Integration Module
Sub-components:
1. Query Builder
2. Request Manager
3. Connector
4. Response Receiver
5. Response Validator

Responsibilities:
- Build search query for shopping engine
- Attach SerpAPI key and marketplace filters
- Parse shopping results into normalized product records
- Filter out invalid/out-of-budget products

### 3.5 Product Normalization Module
- Matches equivalent products across sources:
  - `Dell Inspiron 15` vs `Dell Inspiron 15 5515`
- Uses token cleanup + fuzzy matching + model number extraction.
- Produces canonical `normalized_product_id`.

### 3.6 Price Processing Module
- Groups products by `normalized_product_id`.
- Compares source prices (Amazon vs Flipkart).
- Selects best deal + savings delta.
- Produces comparison table.

### 3.7 Cache + Storage Module (SQLite)
- Stores recent product prices and metadata.
- Cache-first fetch strategy:
  - if fresh cache exists (TTL 24h), use cached data
  - else call SerpAPI and upsert cache
  - if SerpAPI returns no usable data, use local fallback products

### 3.8 Recommendation Merge Module
- Merges:
  - product profile (Decision Engine)
  - validated product list
  - price comparison output
- Generates final recommendation object for UI.

### 3.9 Output Module
- Returns frontend-ready payload:
  - recommended type,
  - top products,
  - source-wise prices,
  - best deal,
  - clickable links/images.

### 3.10 Admin Module
- Manual cache clear
- Force refresh prices
- Source health checks

### 3.11 Error Handling + Security + Performance
- Error handling:
  - SerpAPI timeout/failure
  - no results fallback
  - partial data handling
- Security:
  - store API keys in env, never expose to frontend
  - rate-limit public endpoints
  - validate/sanitize all user input
- Performance:
  - cache layer
  - batched query strategy
  - background refresh jobs

---

## 4. SerpAPI Flow (Request Lifecycle)

1. `Question Module` receives user intent.
2. `Decision Engine` creates profile.
3. `Product Matching` generates search keywords.
4. `Query Builder` forms provider query.
5. `Request Manager` adds SerpAPI auth/params.
6. `SerpAPI Connector` fetches provider payloads.
7. Receiver parses source responses into common product records.
8. Validator removes invalid/out-of-budget items.
9. If no provider records exist, local fallback products are used.
10. `Normalization + Price Processing` compares same products across sources.
11. `Recommendation Merge` returns best deals to frontend.

---

## 5. API Contract (Suggested)

### POST `/api/recommendations/generate`
Input:
```json
{
  "category": "laptop",
  "budgetMin": 50000,
  "budgetMax": 80000,
  "usage": "programming",
  "preferredBrands": ["Dell", "Lenovo"]
}
```

Output:
```json
{
  "profile": {
    "category": "laptop",
    "cpu": "i5",
    "ram": "16GB",
    "storage": "512GB SSD"
  },
  "products": [
    {
      "name": "Dell Inspiron 15 5515",
      "image": "https://...",
      "rating": 4.2,
      "prices": {
        "amazon": 62000,
        "flipkart": 59000
      },
      "bestDeal": {
        "source": "flipkart",
        "price": 59000,
        "buyLink": "https://..."
      }
    }
  ],
  "generatedAt": "2026-02-20T00:00:00.000Z"
}
```

---

## 6. SQLite Schema (Minimal)

### `product_cache`
- `id` (PK)
- `normalized_product_id` (TEXT, indexed)
- `product_name` (TEXT)
- `source` (TEXT)  // amazon | flipkart
- `price` (INTEGER)
- `rating` (REAL, nullable)
- `product_link` (TEXT)
- `image_link` (TEXT, nullable)
- `seller_name` (TEXT, nullable)
- `fetched_at` (DATETIME, indexed)
- `raw_payload` (TEXT, nullable)

### `recommendation_runs`
- `id` (PK)
- `user_query_hash` (TEXT, indexed)
- `input_payload` (TEXT)
- `profile_payload` (TEXT)
- `result_payload` (TEXT)
- `created_at` (DATETIME)

---

## 7. NestJS Module Layout (Suggested)

```text
src/
  app.module.ts
  modules/
    question/
    decision-engine/
    product-matching/
    serpapi/
      query-builder.service.ts
      request-manager.service.ts
      connector.service.ts
      response-receiver.service.ts
      response-validator.service.ts
    fallback/
    normalization/
    price-processing/
    recommendation/
    cache/
    admin/
  common/
    dto/
    filters/
    interceptors/
    guards/
```

---

## 8. Next.js Frontend Flow

1. User fills questionnaire page.
2. Frontend calls `POST /api/recommendations/generate`.
3. Loading state + retry logic for transient failures.
4. Results page renders:
  - recommendation summary
  - product cards
  - Amazon vs Flipkart comparison
  - best deal highlight + buy links

---

## 9. Groq Integration Points

- Primary use:
  - profile enrichment from user intent (Decision Engine)
- Optional use:
  - explain "why this product"
  - rank ties when specs are close
- Guardrails:
  - Groq output must be schema-validated
  - pricing always comes from provider APIs/cache, never AI-generated

---

## 10. Real-World Execution Example

Input:
- Category: Laptop
- Budget: 50,000-80,000
- Usage: Programming

System:
1. Builds profile: `i5 / 16GB / 512GB SSD`
2. Queries SerpAPI with keyword variants.
3. Receives Amazon/Flipkart product prices.
4. Normalizes equivalent models.
5. Compares prices and selects best source.
6. Returns ranked recommendations.

Output:
- Recommended Type: Programming Laptop
- Product: Dell Inspiron
- Amazon: INR 62,000
- Flipkart: INR 59,000
- Best Deal: Flipkart

---

## 11. Final Outcome

KnowBeforeBuy functions as an intelligent buying assistant with:
- real product data,
- real-time (or cached-fresh) price comparison,
- decision support tailored to user needs.
