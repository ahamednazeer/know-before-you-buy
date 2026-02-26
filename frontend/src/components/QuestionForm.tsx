"use client";

import { FormEvent, useMemo, useState } from "react";
import { RecommendationRequest } from "../lib/types";

interface QuestionFormProps {
  onSubmit: (payload: RecommendationRequest) => Promise<void>;
  loading: boolean;
}

export function QuestionForm({ onSubmit, loading }: QuestionFormProps) {
  const [category, setCategory] = useState("Laptop");
  const [usage, setUsage] = useState("Programming");
  const [budgetMin, setBudgetMin] = useState(50000);
  const [budgetMax, setBudgetMax] = useState(80000);
  const [brands, setBrands] = useState("Dell,Lenovo");
  const [features, setFeatures] = useState("");
  const [maxResults, setMaxResults] = useState(5);
  const [forceRefresh, setForceRefresh] = useState(false);

  const isBudgetValid = useMemo(() => budgetMin > 0 && budgetMax >= budgetMin, [budgetMin, budgetMax]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isBudgetValid || loading) {
      return;
    }

    const preferredBrands = brands
      .split(",")
      .map((brand) => brand.trim())
      .filter(Boolean);

    const preferredFeatures = features
      .split(",")
      .map((feature) => feature.trim())
      .filter(Boolean);

    await onSubmit({
      category,
      usage,
      budgetMin,
      budgetMax,
      preferredBrands,
      preferredFeatures: preferredFeatures.length > 0 ? preferredFeatures : undefined,
      maxResults,
      forceRefresh
    });
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2 className="panelTitle">
        <span className="icon blue">🔍</span>
        Question Module
      </h2>
      <p className="muted panelHint">Configure your search criteria and preferences.</p>

      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>Laptop</option>
          <option>Mobile</option>
          <option>Headphones</option>
          <option>Smartwatch</option>
          <option>Tablet</option>
          <option>Monitor</option>
        </select>
      </label>

      <label>
        Usage
        <select value={usage} onChange={(e) => setUsage(e.target.value)}>
          <option>Programming</option>
          <option>Gaming</option>
          <option>Office Work</option>
          <option>Editing</option>
          <option>Student</option>
          <option>General</option>
          <option>Creative Design</option>
        </select>
      </label>

      <div className="row">
        <label>
          Budget Min (₹)
          <input
            type="number"
            value={budgetMin}
            min={1000}
            onChange={(e) => setBudgetMin(Number(e.target.value))}
          />
        </label>

        <label>
          Budget Max (₹)
          <input
            type="number"
            value={budgetMax}
            min={1000}
            onChange={(e) => setBudgetMax(Number(e.target.value))}
          />
        </label>
      </div>

      <label>
        Preferred Brands
        <input
          type="text"
          value={brands}
          placeholder="Dell, Lenovo, HP, ASUS"
          onChange={(e) => setBrands(e.target.value)}
        />
      </label>

      <label>
        Preferred Features
        <input
          type="text"
          value={features}
          placeholder="Backlit keyboard, USB-C, 120Hz, Thunderbolt"
          onChange={(e) => setFeatures(e.target.value)}
        />
      </label>

      <div className="row">
        <label>
          Max Products
          <input
            type="number"
            value={maxResults}
            min={1}
            max={10}
            onChange={(e) => setMaxResults(Number(e.target.value))}
          />
        </label>
      </div>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={forceRefresh}
          onChange={(e) => setForceRefresh(e.target.checked)}
        />
        Skip cache &amp; fetch live prices
      </label>

      {!isBudgetValid ? (
        <p className="error" style={{ fontSize: "0.8rem", marginTop: "0.5rem" }}>
          ⚠ Budget max must be ≥ budget min.
        </p>
      ) : null}

      <button type="submit" disabled={!isBudgetValid || loading}>
        {loading ? "⚡ Analyzing..." : "🚀 Generate Recommendation"}
      </button>
    </form>
  );
}
