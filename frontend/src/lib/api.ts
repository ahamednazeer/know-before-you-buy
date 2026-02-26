import { RecommendationRequest, RecommendationResponse } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export async function fetchRecommendations(
  payload: RecommendationRequest
): Promise<RecommendationResponse> {
  const response = await fetch(`${API_BASE_URL}/api/recommendations/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Failed to fetch recommendations");
  }

  return (await response.json()) as RecommendationResponse;
}

export async function fetchStats(): Promise<{ total: number; lastFetchedAt: string | null }> {
  const response = await fetch(`${API_BASE_URL}/api/data/stats`);
  if (!response.ok) return { total: 0, lastFetchedAt: null };
  return response.json();
}

export interface HistoryRun {
  id: number;
  queryHash: string;
  input: Record<string, unknown>;
  profile: Record<string, unknown>;
  productCount: number;
  createdAt: string;
}

export async function fetchHistory(limit = 20): Promise<HistoryRun[]> {
  const response = await fetch(`${API_BASE_URL}/api/data/history?limit=${limit}`);
  if (!response.ok) return [];
  return response.json();
}

export interface TrackedProduct {
  productName: string;
  source: string;
  price: number;
  link: string;
  image: string | null;
  rating: number | null;
  fetchedAt: string;
}

export async function fetchTrackedProducts(limit = 50): Promise<TrackedProduct[]> {
  const response = await fetch(`${API_BASE_URL}/api/data/products?limit=${limit}`);
  if (!response.ok) return [];
  return response.json();
}

export async function clearHistory(): Promise<void> {
  await fetch(`${API_BASE_URL}/api/data/history`, { method: "DELETE" });
}

export async function clearCache(): Promise<void> {
  await fetch(`${API_BASE_URL}/api/data/cache`, { method: "DELETE" });
}

export { API_BASE_URL };
