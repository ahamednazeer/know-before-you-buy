# KnowBeforeBuy

Complete full-stack implementation of the buying assistant architecture using:

- Backend: NestJS
- Frontend: Next.js
- Database: SQLite
- AI: Groq
- Price data: SerpAPI

## Project Structure

```text
.
├── backend
│   └── src
│       ├── modules
│       │   ├── question
│       │   ├── decision-engine
│       │   ├── product-matching
│       │   ├── serpapi
│       │   ├── fallback
│       │   ├── normalization
│       │   ├── price-processing
│       │   ├── cache
│       │   ├── recommendation
│       │   └── admin
│       └── database
├── frontend
│   └── src
│       ├── app
│       ├── components
│       └── lib
└── SYSTEM_ARCHITECTURE.md
```

## Setup

1. Install dependencies at repo root:

```bash
npm install
```

2. Configure env files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

3. Update keys in `backend/.env`:

- `SERPAPI_KEY`
- `GROQ_API_KEY` (optional, system works without it)

4. Start all modules:

```bash
npm run dev
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:4000/api`
- Health: `http://localhost:4000/api/health`

## Main API

### `POST /api/recommendations/generate`

Sample body:

```json
{
  "category": "Laptop",
  "budgetMin": 50000,
  "budgetMax": 80000,
  "usage": "Programming",
  "preferredBrands": ["Dell", "Lenovo"],
  "preferredFeatures": ["Backlit keyboard", "USB-C charging"],
  "maxResults": 5
}
```

### Admin endpoints

- `GET /api/admin/cache/stats`
- `DELETE /api/admin/cache`
- `POST /api/admin/cache/refresh`

If `ADMIN_TOKEN` is set, pass it in `x-admin-token` header.

## Notes

- Backend uses SerpAPI as the only live provider, then falls back to local mock products if SerpAPI returns no usable data.
- SQLite database file is created automatically at `backend/data/knowbeforebuy.db`.
- Cache TTL is controlled by `CACHE_TTL_HOURS`.
