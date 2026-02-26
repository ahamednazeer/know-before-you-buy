"use client";

import { useEffect, useState } from "react";
import { fetchHistory, fetchStats, fetchTrackedProducts, HistoryRun, TrackedProduct } from "../lib/api";

interface OverviewPanelProps {
    totalSearches: number;
    lastResult: { category?: string; usage?: string; productCount?: number } | null;
}

export function OverviewPanel({ totalSearches, lastResult }: OverviewPanelProps) {
    const [stats, setStats] = useState<{ total: number; lastFetchedAt: string | null } | null>(null);
    const [recentRuns, setRecentRuns] = useState<HistoryRun[]>([]);
    const [topProducts, setTopProducts] = useState<TrackedProduct[]>([]);

    useEffect(() => {
        fetchStats().then(setStats);
        fetchHistory(5).then(setRecentRuns);
        fetchTrackedProducts(6).then(setTopProducts);
    }, []);

    return (
        <div className="overviewGrid">
            {/* Stats cards */}
            <div className="statsRow">
                <div className="statCard">
                    <span className="statValue">{totalSearches}</span>
                    <span className="statLabel">Searches This Session</span>
                </div>
                <div className="statCard">
                    <span className="statValue">{stats?.total ?? 0}</span>
                    <span className="statLabel">Cached Products</span>
                </div>
                <div className="statCard">
                    <span className="statValue">{recentRuns.length}</span>
                    <span className="statLabel">Recent Runs</span>
                </div>
                <div className="statCard">
                    <span className="statValue">{topProducts.length}</span>
                    <span className="statLabel">Tracked Items</span>
                </div>
            </div>

            {/* Last search summary */}
            {lastResult && (
                <div className="insightBox features">
                    <h3>
                        🔍 Last Search
                        <span className="badge">{lastResult.productCount ?? 0} products</span>
                    </h3>
                    <ul>
                        <li>Category: {lastResult.category ?? "N/A"}</li>
                        <li>Usage: {lastResult.usage ?? "N/A"}</li>
                    </ul>
                </div>
            )}

            {/* Recent activity */}
            {recentRuns.length > 0 && (
                <div className="insightBox tips">
                    <h3>
                        📋 Recent Searches
                        <span className="badge">{recentRuns.length} runs</span>
                    </h3>
                    <ul>
                        {recentRuns.map((run) => (
                            <li key={run.id}>
                                <strong>{String(run.input.category ?? "Unknown")}</strong> for{" "}
                                <strong>{String(run.input.usage ?? "General")}</strong> — ₹
                                {Number(run.input.budgetMin ?? 0).toLocaleString("en-IN")} to ₹
                                {Number(run.input.budgetMax ?? 0).toLocaleString("en-IN")} — {run.productCount}{" "}
                                products — {formatTimeAgo(run.createdAt)}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Top products from cache */}
            {topProducts.length > 0 && (
                <div className="insightBox features">
                    <h3>
                        📦 Recently Tracked Products
                        <span className="badge">{topProducts.length} items</span>
                    </h3>
                    <ul>
                        {topProducts.map((p, i) => (
                            <li key={`${p.productName}-${i}`}>
                                {p.productName} — ₹{p.price.toLocaleString("en-IN")} on {p.source}
                                {p.rating != null && ` — ★ ${p.rating}`}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {!lastResult && recentRuns.length === 0 && (
                <div className="emptyState">
                    <div className="emptyIcon">📊</div>
                    <h3>Dashboard Overview</h3>
                    <p>Run your first search to see stats, recent activity, and tracked products here.</p>
                </div>
            )}
        </div>
    );
}

function formatTimeAgo(isoDate: string): string {
    const diff = Date.now() - new Date(isoDate).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}
