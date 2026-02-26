"use client";

import { useState } from "react";
import { clearCache, clearHistory, API_BASE_URL } from "../lib/api";

export function SettingsPanel() {
    const [cacheCleared, setCacheCleared] = useState(false);
    const [historyCleared, setHistoryCleared] = useState(false);

    async function handleClearCache() {
        if (!confirm("Clear the product price cache? Fresh data will be fetched on next search.")) return;
        await clearCache();
        setCacheCleared(true);
        setTimeout(() => setCacheCleared(false), 3000);
    }

    async function handleClearHistory() {
        if (!confirm("Clear all search history? This cannot be undone.")) return;
        await clearHistory();
        setHistoryCleared(true);
        setTimeout(() => setHistoryCleared(false), 3000);
    }

    return (
        <div className="panel">
            <h2 className="panelTitle">
                <span className="icon blue">⚙️</span>
                Settings
            </h2>
            <p className="muted panelHint">Manage application configuration and data.</p>

            {/* API Configuration */}
            <div className="settingsSection">
                <h3 className="settingsSectionTitle">🔌 API Configuration</h3>
                <div className="settingsGrid">
                    <div className="settingItem">
                        <span className="settingLabel">Backend URL</span>
                        <span className="settingValue">{API_BASE_URL}</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">API Prefix</span>
                        <span className="settingValue">/api</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">Recommendations</span>
                        <span className="settingValue">POST /api/recommendations/generate</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">Data Endpoints</span>
                        <span className="settingValue">/api/data/stats, /history, /products</span>
                    </div>
                </div>
            </div>

            {/* Data Sources */}
            <div className="settingsSection">
                <h3 className="settingsSectionTitle">🌐 Data Sources</h3>
                <div className="settingsGrid">
                    <div className="settingItem">
                        <span className="settingLabel">Price Search</span>
                        <span className="settingValue active">SerpAPI (Google Shopping India)</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">Web Research</span>
                        <span className="settingValue active">Tavily Search API</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">AI Engine</span>
                        <span className="settingValue active">Groq (LLaMA 3.3 70B)</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">Platforms</span>
                        <span className="settingValue">Amazon.in, Flipkart</span>
                    </div>
                </div>
            </div>

            {/* Data Management */}
            <div className="settingsSection">
                <h3 className="settingsSectionTitle">🗄 Data Management</h3>
                <div className="settingsActions">
                    <div className="settingAction">
                        <div>
                            <p className="settingActionTitle">Clear Price Cache</p>
                            <p className="settingActionDesc">
                                Remove all cached product prices. Fresh data will be fetched on next search.
                            </p>
                        </div>
                        <button type="button" className="dangerBtn" onClick={handleClearCache}>
                            {cacheCleared ? "✓ Cleared" : "Clear Cache"}
                        </button>
                    </div>

                    <div className="settingAction">
                        <div>
                            <p className="settingActionTitle">Clear Search History</p>
                            <p className="settingActionDesc">
                                Permanently remove all past search records and recommendation runs.
                            </p>
                        </div>
                        <button type="button" className="dangerBtn" onClick={handleClearHistory}>
                            {historyCleared ? "✓ Cleared" : "Clear History"}
                        </button>
                    </div>
                </div>
            </div>

            {/* App Info */}
            <div className="settingsSection">
                <h3 className="settingsSectionTitle">ℹ️ About</h3>
                <div className="settingsGrid">
                    <div className="settingItem">
                        <span className="settingLabel">App</span>
                        <span className="settingValue">KnowBeforeBuy v1.0</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">Stack</span>
                        <span className="settingValue">Next.js + NestJS + SQLite</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">Region</span>
                        <span className="settingValue">India (IN)</span>
                    </div>
                    <div className="settingItem">
                        <span className="settingLabel">Currency</span>
                        <span className="settingValue">INR (₹)</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
