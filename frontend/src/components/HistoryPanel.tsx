"use client";

import { useEffect, useState } from "react";
import { clearHistory, fetchHistory, HistoryRun } from "../lib/api";

export function HistoryPanel() {
    const [runs, setRuns] = useState<HistoryRun[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchHistory(50).then((data) => {
            setRuns(data);
            setLoading(false);
        });
    }, []);

    async function handleClearHistory() {
        if (!confirm("Clear all search history? This cannot be undone.")) return;
        await clearHistory();
        setRuns([]);
    }

    if (loading) {
        return (
            <div className="panel">
                <div className="loadingOverlay">
                    <div className="spinner" />
                    <p>Loading history...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="panel">
            <div className="panelHeaderRow">
                <div>
                    <h2 className="panelTitle">
                        <span className="icon blue">📜</span>
                        Search History
                    </h2>
                    <p className="muted panelHint">All your past recommendation searches.</p>
                </div>
                {runs.length > 0 && (
                    <button type="button" className="dangerBtn" onClick={handleClearHistory}>
                        🗑 Clear All
                    </button>
                )}
            </div>

            {runs.length === 0 ? (
                <div className="emptyState">
                    <div className="emptyIcon">📜</div>
                    <h3>No History Yet</h3>
                    <p>Your recommendation searches will appear here after you run them.</p>
                </div>
            ) : (
                <div className="historyList">
                    {runs.map((run) => (
                        <div key={run.id} className="historyItem">
                            <div className="historyItemHeader">
                                <span className="historyCategory">
                                    {String(run.input.category ?? "Unknown")}
                                </span>
                                <span className="historyUsage">{String(run.input.usage ?? "General")}</span>
                                <span className="historyBudget">
                                    ₹{Number(run.input.budgetMin ?? 0).toLocaleString("en-IN")} — ₹
                                    {Number(run.input.budgetMax ?? 0).toLocaleString("en-IN")}
                                </span>
                            </div>
                            <div className="historyItemMeta">
                                <span>{run.productCount} products found</span>
                                {run.input.preferredBrands && Array.isArray(run.input.preferredBrands) ? (
                                    <span>Brands: {(run.input.preferredBrands as string[]).join(", ")}</span>
                                ) : null}
                                <span>{formatTimeAgo(run.createdAt)}</span>
                            </div>
                            {run.profile && (
                                <div className="historyProfile">
                                    {run.profile.cpu ? <span className="chip"><span className="chipLabel">CPU</span> {String(run.profile.cpu)}</span> : null}
                                    {run.profile.ram ? <span className="chip"><span className="chipLabel">RAM</span> {String(run.profile.ram)}</span> : null}
                                    {run.profile.storage ? <span className="chip"><span className="chipLabel">Storage</span> {String(run.profile.storage)}</span> : null}
                                </div>
                            )}
                        </div>
                    ))}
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
