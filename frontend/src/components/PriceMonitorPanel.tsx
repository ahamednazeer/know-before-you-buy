"use client";

import { useEffect, useState } from "react";
import { fetchTrackedProducts, TrackedProduct } from "../lib/api";

function formatPrice(value: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(value);
}

export function PriceMonitorPanel() {
    const [products, setProducts] = useState<TrackedProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<"all" | "amazon" | "flipkart">("all");

    useEffect(() => {
        fetchTrackedProducts(100).then((data) => {
            setProducts(data);
            setLoading(false);
        });
    }, []);

    const filtered = filter === "all" ? products : products.filter((p) => p.source === filter);

    // Group by product name for price tracking
    const grouped = new Map<string, TrackedProduct[]>();
    for (const p of filtered) {
        const key = p.productName.toLowerCase().slice(0, 60);
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key)!.push(p);
    }

    if (loading) {
        return (
            <div className="panel">
                <div className="loadingOverlay">
                    <div className="spinner" />
                    <p>Loading price data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="panel">
            <h2 className="panelTitle">
                <span className="icon blue">💹</span>
                Price Monitor
            </h2>
            <p className="muted panelHint">
                Track prices across platforms. Data from your cached product searches.
            </p>

            {/* Filter bar */}
            <div className="filterBar">
                {(["all", "amazon", "flipkart"] as const).map((f) => (
                    <button
                        key={f}
                        type="button"
                        className={`filterBtn ${filter === f ? "active" : ""}`}
                        onClick={() => setFilter(f)}
                    >
                        {f === "all" ? "All Sources" : f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                ))}
                <span className="filterCount">{filtered.length} products</span>
            </div>

            {filtered.length === 0 ? (
                <div className="emptyState">
                    <div className="emptyIcon">💹</div>
                    <h3>No Price Data Yet</h3>
                    <p>Generate a recommendation first to start tracking product prices.</p>
                </div>
            ) : (
                <div className="priceTable">
                    <div className="priceTableHeader">
                        <span>Product</span>
                        <span>Source</span>
                        <span>Price</span>
                        <span>Rating</span>
                        <span>Last Checked</span>
                        <span>Link</span>
                    </div>
                    {filtered.slice(0, 50).map((p, i) => (
                        <div key={`${p.productName}-${i}`} className="priceTableRow">
                            <span className="productNameCell" title={p.productName}>
                                {p.productName.length > 55 ? p.productName.slice(0, 55) + "..." : p.productName}
                            </span>
                            <span className={`sourceBadge ${p.source}`}>{p.source}</span>
                            <span className="priceCell">{formatPrice(p.price)}</span>
                            <span>{p.rating != null ? `★ ${p.rating}` : "—"}</span>
                            <span className="dateCell">{formatDateShort(p.fetchedAt)}</span>
                            <span>
                                <a href={p.link} target="_blank" rel="noreferrer" className="tableLink">
                                    View →
                                </a>
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function formatDateShort(iso: string): string {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    }).format(d);
}
