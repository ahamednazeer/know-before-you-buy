"use client";

import { useState } from "react";
import { HistoryPanel } from "../components/HistoryPanel";
import { OverviewPanel } from "../components/OverviewPanel";
import { PriceMonitorPanel } from "../components/PriceMonitorPanel";
import { QuestionForm } from "../components/QuestionForm";
import { ResultPanel } from "../components/ResultPanel";
import { SettingsPanel } from "../components/SettingsPanel";
import { fetchRecommendations } from "../lib/api";
import { RecommendationRequest, RecommendationResponse } from "../lib/types";

const PIPELINE_STEPS = [
  "Question Intake",
  "Decision Engine",
  "Tavily Research",
  "SerpAPI Fetch",
  "Validation",
  "Price Comparison",
  "AI Suggestions",
  "Final Output"
];

type NavTab = "overview" | "recommendations" | "pricemonitor" | "history" | "settings";

const NAV_ITEMS: { id: NavTab; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "📊" },
  { id: "recommendations", label: "Recommendations", icon: "🎯" },
  { id: "pricemonitor", label: "Price Monitor", icon: "💹" },
  { id: "history", label: "History", icon: "📜" },
  { id: "settings", label: "Settings", icon: "⚙️" }
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<NavTab>("recommendations");
  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(-1);
  const [searchCount, setSearchCount] = useState(0);

  async function handleSubmit(payload: RecommendationRequest) {
    setLoading(true);
    setError(null);
    setActiveStep(0);

    const stepInterval = setInterval(() => {
      setActiveStep((prev) => (prev < PIPELINE_STEPS.length - 1 ? prev + 1 : prev));
    }, 1200);

    try {
      const response = await fetchRecommendations(payload);
      setResult(response);
      setActiveStep(PIPELINE_STEPS.length - 1);
      setSearchCount((c) => c + 1);
    } catch (submissionError) {
      const message = submissionError instanceof Error ? submissionError.message : "Unexpected error";
      setError(message);
    } finally {
      clearInterval(stepInterval);
      setLoading(false);
      setTimeout(() => setActiveStep(-1), 2000);
    }
  }

  function renderTabContent() {
    switch (activeTab) {
      case "overview":
        return (
          <OverviewPanel
            totalSearches={searchCount}
            lastResult={
              result
                ? {
                  category: result.profile.category,
                  usage: result.profile.usage,
                  productCount: result.products.length
                }
                : null
            }
          />
        );
      case "recommendations":
        return (
          <>
            <section className="content">
              <QuestionForm onSubmit={handleSubmit} loading={loading} />
              <ResultPanel result={result} loading={loading} />
            </section>
            {error ? <p className="error floating">⚠ {error}</p> : null}
          </>
        );
      case "pricemonitor":
        return <PriceMonitorPanel />;
      case "history":
        return <HistoryPanel />;
      case "settings":
        return <SettingsPanel />;
      default:
        return null;
    }
  }

  return (
    <main className="appShell">
      <div className="scanlines" />

      <aside className="sidebar">
        <div className="sidebarHeader">
          <p className="brandTitle">KnowBeforeBuy</p>
          <p className="brandSub">Intelligent Buying Platform</p>
        </div>

        <nav className="sidebarNav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`navItem ${activeTab === item.id ? "active" : ""}`}
              onClick={() => setActiveTab(item.id)}
            >
              <span className="navIcon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebarFooter">
          <p>ENV: Production Demo</p>
          <p>REGION: IN</p>
        </div>
      </aside>

      <section className="mainArea">
        <header className="topbar">
          <div>
            <p className="topbarKicker">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.icon}{" "}
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </p>
            <h1>Decision Dashboard</h1>
          </div>
          <div className="topbarMeta">
            <span className={loading ? "running" : ""}>
              {loading ? "⚡ PROCESSING" : "● IDLE"}
            </span>
            <span className={result?.metadata.fromCache ? "cacheHit" : ""}>
              {result?.metadata.fromCache ? "◉ CACHE HIT" : "○ CACHE MISS"}
            </span>
            {searchCount > 0 && <span>{searchCount} searches</span>}
          </div>
        </header>

        <section className="page">
          {activeTab === "recommendations" && (
            <section className="hero">
              <p className="kicker">KnowBeforeBuy // AI-Powered Research Engine</p>
              <h2>Smart Recommendation Center</h2>
              <div className="pipeline">
                {PIPELINE_STEPS.map((step, index) => (
                  <span key={step}>
                    {index > 0 && <span className="arrow"> → </span>}
                    <span className={`step ${index <= activeStep ? "active" : ""}`}>{step}</span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {renderTabContent()}
        </section>
      </section>
    </main>
  );
}
