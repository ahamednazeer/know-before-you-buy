# Stage 1: Install dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache python3 make g++ linux-headers
WORKDIR /app
COPY package.json ./
RUN npm install

# Stage 2: Build
FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx nest build

# Stage 3: Production
FROM node:20-alpine AS prod
RUN apk add --no-cache python3 make g++
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/nest-cli.json ./

RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=4000
ENV CORS_ORIGIN=http://localhost:3000

# SerpAPI
ENV SERPAPI_BASE_URL=https://serpapi.com/search.json
ENV SERPAPI_ENGINE=google_shopping
ENV SERPAPI_COUNTRY=in
ENV SERPAPI_LANGUAGE=en
ENV SERPAPI_LOCATION=India
ENV SERPAPI_RESULTS_LIMIT=20
ENV SERPAPI_TIMEOUT_MS=5000

# Groq
ENV GROQ_MODEL=llama-3.3-70b-versatile
ENV GROQ_TIMEOUT_MS=7000

# Tavily
ENV TAVILY_TIMEOUT_MS=8000

# SQLite
ENV SQLITE_DB_PATH=/app/data/knowbeforebuy.db
ENV CACHE_TTL_HOURS=24

EXPOSE 4000

CMD ["node", "dist/main.js"]
