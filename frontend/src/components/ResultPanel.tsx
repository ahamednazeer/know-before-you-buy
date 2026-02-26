import { RecommendationResponse } from "../lib/types";

interface ResultPanelProps {
  result: RecommendationResponse | null;
  loading?: boolean;
}

function formatPrice(value: number | null): string {
  if (value == null) {
    return "–";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(parsed);
}

export function ResultPanel({ result, loading }: ResultPanelProps) {
  if (loading) {
    return (
      <section className="panel">
        <div className="loadingOverlay">
          <div className="spinner" />
          <p>Researching products &amp; analyzing deals...</p>
          <p style={{ fontSize: "0.65rem", opacity: 0.6, marginTop: "-0.5rem" }}>
            Tavily search → Groq AI → Price comparison
          </p>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="panel">
        <div className="emptyState">
          <div className="emptyIcon">🎯</div>
          <h3>Ready to Analyze</h3>
          <p>
            Configure your preferences and hit generate to get AI-powered buying recommendations with
            live price comparison across Amazon &amp; Flipkart.
          </p>
        </div>
      </section>
    );
  }

  const { profile, products, recommendedFeatures, buyingTips, warningsToWatch, metadata } = result;

  return (
    <section className="panel results">
      <h2 className="panelTitle">
        <span className="icon green">📊</span>
        Analysis Results
      </h2>

      {/* Profile chips */}
      <div className="profileCard">
        <span className="chip">
          <span className="chipLabel">Category</span> {profile.category}
        </span>
        <span className="chip">
          <span className="chipLabel">CPU</span> {profile.cpu}
        </span>
        <span className="chip">
          <span className="chipLabel">RAM</span> {profile.ram}
        </span>
        <span className="chip">
          <span className="chipLabel">Storage</span> {profile.storage}
        </span>
        {profile.display && (
          <span className="chip">
            <span className="chipLabel">Display</span> {profile.display}
          </span>
        )}
      </div>

      {/* Metadata badges */}
      <div className="metadata">
        <span>{metadata.fromCache ? "◉ cached" : "○ fresh"}</span>
        <span>Sources: {metadata.sourcesUsed.join(", ")}</span>
        <span>{products.length} products</span>
      </div>

      {/* Product cards — FIRST */}
      <div className="grid">
        {products.map((product) => (
          <article key={product.normalizedProductId} className="productCard">
            <div className="cardImage">
              {product.image ? (
                <img src={product.image} alt={product.productName} loading="lazy" />
              ) : (
                <div className="imagePlaceholder">No image available</div>
              )}
            </div>

            <div className="cardBody">
              <h3>{product.productName}</h3>

              {product.rating != null && (
                <span className="ratingBadge">★ {product.rating}</span>
              )}

              <div className="prices">
                <div>
                  <strong>Amazon</strong>
                  <p>{formatPrice(product.prices.amazon)}</p>
                  {product.links.amazon && (
                    <a href={product.links.amazon} target="_blank" rel="noreferrer">
                      View →
                    </a>
                  )}
                </div>

                <div>
                  <strong>Flipkart</strong>
                  <p>{formatPrice(product.prices.flipkart)}</p>
                  {product.links.flipkart && (
                    <a href={product.links.flipkart} target="_blank" rel="noreferrer">
                      View →
                    </a>
                  )}
                </div>
              </div>

              <p className="bestDeal">
                🏷️ Best: {product.bestDeal.platform ?? product.bestDeal.source} — {formatPrice(product.bestDeal.price)}
              </p>

              {product.savings != null && product.savings > 0 && (
                <p className="savings">↓ Save {formatPrice(product.savings)} by switching platforms</p>
              )}

              {product.otherOffers.length > 0 && (
                <div className="otherOffers">
                  <p className="otherOffersTitle">Other Platforms</p>
                  <ul>
                    {product.otherOffers.slice(0, 4).map((offer) => (
                      <li key={`${product.normalizedProductId}-${offer.platform}-${offer.price}`}>
                        <span>{offer.platform}</span>
                        <span>{formatPrice(offer.price)}</span>
                        {offer.link ? (
                          <a href={offer.link} target="_blank" rel="noreferrer">
                            Open
                          </a>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {product.priceHistory.length > 0 && (
                <div className="history">
                  <p className="historyTitle">📉 Price History</p>
                  <ul>
                    {product.priceHistory
                      .slice(-4)
                      .reverse()
                      .map((point) => (
                        <li key={`${product.normalizedProductId}-${point.capturedAt}`}>
                          <span>{formatDate(point.capturedAt)}</span>
                          <span>Best {formatPrice(point.bestPrice)}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      <hr className="sectionDivider" />

      {/* Recommended features */}
      {recommendedFeatures.length > 0 && (
        <div className="insightBox features">
          <h3>
            🔍 Suggested Features
            <span className="badge">{recommendedFeatures.length} items</span>
          </h3>
          <ul>
            {recommendedFeatures.map((feature, i) => (
              <li key={`feature-${i}`}>{feature}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Buying tips */}
      {buyingTips && buyingTips.length > 0 && (
        <div className="insightBox tips">
          <h3>
            💡 Buying Tips
            <span className="badge">{buyingTips.length} tips</span>
          </h3>
          <ul>
            {buyingTips.map((tip, i) => (
              <li key={`tip-${i}`}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Warnings */}
      {warningsToWatch && warningsToWatch.length > 0 && (
        <div className="insightBox warnings">
          <h3>
            ⚠️ Watch Out
            <span className="badge">{warningsToWatch.length} warnings</span>
          </h3>
          <ul>
            {warningsToWatch.map((warning, i) => (
              <li key={`warn-${i}`}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
