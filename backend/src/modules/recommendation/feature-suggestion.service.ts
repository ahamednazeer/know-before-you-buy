import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import { PriceComparisonRow, ProductProfile } from "../../common/types";
import { TavilySearchResult, TavilyService } from "./tavily.service";

interface FeatureSuggestionContext {
  budgetMin: number;
  budgetMax: number;
  products: PriceComparisonRow[];
  preferredFeatures: string[];
}

export interface FeatureSuggestionResult {
  features: string[];
  buyingTips: string[];
  warningsToWatch: string[];
  source: "groq" | "fallback";
  reason?: string;
}

@Injectable()
export class FeatureSuggestionService {
  private readonly logger = new Logger(FeatureSuggestionService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly tavilyService: TavilyService
  ) { }

  async suggest(
    profile: ProductProfile,
    context: FeatureSuggestionContext
  ): Promise<FeatureSuggestionResult> {
    // Step 1: Tavily web research (best-effort)
    const tavilyResult = await this.tavilyService.search({
      category: profile.category,
      usage: profile.usage,
      budgetMax: context.budgetMax,
      preferredFeatures: context.preferredFeatures,
      productNames: context.products.slice(0, 3).map((p) => p.productName)
    });

    // Step 2: Groq LLM with Tavily context
    const groqAttempt = await this.suggestWithGroq(profile, context, tavilyResult);
    if (groqAttempt.features.length > 0) {
      return {
        ...groqAttempt,
        features: this.ensurePreferredFeatures(groqAttempt.features, context.preferredFeatures)
      };
    }

    // Step 3: Rich fallback
    return {
      ...this.suggestFallback(profile, context, tavilyResult),
      source: "fallback",
      reason: groqAttempt.reason ?? "groq_empty"
    };
  }

  private suggestFallback(
    profile: ProductProfile,
    context: FeatureSuggestionContext,
    tavilyResult: TavilySearchResult | null
  ): FeatureSuggestionResult {
    const usage = profile.usage.toLowerCase();
    const medianBudget = Math.round((context.budgetMin + context.budgetMax) / 2);
    const features: string[] = [];
    const buyingTips: string[] = [];
    const warningsToWatch: string[] = [];

    // Preferred features first
    for (const pf of context.preferredFeatures.slice(0, 4)) {
      features.push(`🎯 User preference: ${pf}`);
    }

    // Hardware specs with context
    features.push(
      `⚙️ Processor: Look for ${profile.cpu} class CPUs — check benchmark scores (Cinebench/Geekbench) for real-world performance, not just clock speed`
    );
    features.push(
      `💾 RAM: ${profile.ram} — ensure it's DDR5 if budget allows; check if it's upgradeable (single vs dual channel matters for performance)`
    );
    features.push(
      `💿 Storage: ${profile.storage} — prefer NVMe SSD over SATA SSD; check read/write speeds and whether a second M.2 slot is available`
    );

    if (profile.display) {
      features.push(
        `🖥️ Display: ${profile.display} — verify sRGB/DCI-P3 coverage for color accuracy, check if it's IPS/OLED, and look at nits brightness for outdoor use`
      );
    }

    // Usage-specific deep advice
    if (usage.includes("program") || usage.includes("coding") || usage.includes("development")) {
      features.push(
        "⌨️ Keyboard & Thermals: For coding sessions, prioritize a comfortable key travel (1.5mm+), stable thermals under sustained load, and a quiet fan profile"
      );
      features.push(
        "🔌 Port Selection: Ensure USB-C/Thunderbolt for external monitors, at least 2 USB-A ports, and check if charging via USB-C PD is supported"
      );
      buyingTips.push(
        "Consider the laptop's weight vs. screen size tradeoff — 14\" is the sweet spot for coding on the go"
      );
    }

    if (usage.includes("gaming")) {
      features.push(
        "🎮 GPU & Refresh Rate: Match GPU tier to your target games — check TDP wattage (not just model name), and get at least 144Hz for competitive titles"
      );
      features.push(
        "🌡️ Cooling System: Look at thermal reviews — vapor chamber > dual fan > single fan; check sustained GPU clock speeds, not just boost clocks"
      );
      warningsToWatch.push(
        "Avoid laptops with high GPU model numbers but low TDP — a 4050 at 75W can outperform a 4060 at 35W"
      );
    }

    if (usage.includes("editing") || usage.includes("design") || usage.includes("creative")) {
      features.push(
        "🎨 Color Accuracy: For creative work, demand 100% sRGB minimum; for professional use, look for 95%+ DCI-P3 and Delta E < 2 out of the box"
      );
      features.push(
        "📐 Screen Resolution: QHD+ (2560×1600) or higher is ideal for editing — 1080p screens make detail work harder on 15\" and above"
      );
      buyingTips.push(
        "If you need Pantone-validated colors or HDR editing, check if the display is factory-calibrated"
      );
    }

    if (usage.includes("student") || usage.includes("college") || usage.includes("general")) {
      features.push(
        "🔋 Battery Life: Look for 50Wh+ battery; check real-world battery reviews (not manufacturer claims) — aim for 8+ hours of actual usage"
      );
      features.push(
        "📏 Weight & Portability: Under 1.6kg is truly portable; check if the charger is compact (GaN chargers are lighter)"
      );
    }

    // Budget context
    if (context.products.length > 0) {
      features.push(
        `💰 Value Target: With ₹${medianBudget.toLocaleString("en-IN")} as your practical budget center, compare price-to-spec ratios across products — the best deal isn't always the cheapest`
      );
    }

    // Tavily-enriched tips
    if (tavilyResult?.answer) {
      buyingTips.push(`📰 Market insight: ${tavilyResult.answer.slice(0, 300)}`);
    }

    if (tavilyResult?.results && tavilyResult.results.length > 0) {
      for (const result of tavilyResult.results.slice(0, 2)) {
        if (result.content.length > 50) {
          buyingTips.push(`📋 From "${result.title}": ${result.content.slice(0, 200)}`);
        }
      }
    }

    // Generic warnings
    warningsToWatch.push(
      "Always check warranty terms — some brands offer only 1 year and charge heavily for extensions"
    );
    warningsToWatch.push(
      "Read user reviews on Amazon/Flipkart specifically for build quality and after-sales service in India"
    );

    if (profile.notes?.trim()) {
      features.push(`📝 ${profile.notes.trim()}`);
    }

    return {
      features: this.ensurePreferredFeatures(
        [...new Set(features)].slice(0, 12),
        context.preferredFeatures
      ),
      buyingTips: [...new Set(buyingTips)].slice(0, 5),
      warningsToWatch: [...new Set(warningsToWatch)].slice(0, 5),
      source: "fallback"
    };
  }

  private async suggestWithGroq(
    profile: ProductProfile,
    context: FeatureSuggestionContext,
    tavilyResult: TavilySearchResult | null
  ): Promise<FeatureSuggestionResult> {
    const apiKey = this.configService.get<string>("GROQ_API_KEY", "");
    if (!apiKey) {
      this.logger.warn("Groq feature suggestion skipped: GROQ_API_KEY missing");
      return {
        features: [],
        buyingTips: [],
        warningsToWatch: [],
        source: "fallback",
        reason: "missing_api_key"
      };
    }

    const timeout = this.configService.get<number>("GROQ_TIMEOUT_MS", 7000);
    const model = this.configService.get<string>("GROQ_MODEL", "llama-3.3-70b-versatile");

    const sampleProducts = context.products.slice(0, 5).map((product) => ({
      name: product.productName,
      bestPrice: product.bestDeal.price,
      source: product.bestDeal.source,
      rating: product.rating,
      amazonPrice: product.prices.amazon,
      flipkartPrice: product.prices.flipkart
    }));

    // Build Tavily context section for the prompt
    const tavilyContext = this.buildTavilyContext(tavilyResult);

    const systemPrompt = `You are an expert Indian electronics buying advisor. Generate comprehensive, specific, and actionable buying guidance for a customer.

RESPONSE FORMAT — Return ONLY valid JSON:
{
  "features": ["..."], 
  "buyingTips": ["..."],
  "warningsToWatch": ["..."]
}

RULES:
1. "features" — provide 10-12 detailed feature recommendations. Each feature should explain WHAT to look for AND WHY it matters. Group by: Performance, Display, Build & Portability, Value & Ecosystem.
2. "buyingTips" — provide 3-5 practical tips: best time to buy, which platform has better deals, coupon tricks, exchange offers, EMI options, etc.
3. "warningsToWatch" — provide 2-4 specific warnings: known issues with products in this category/price range, things commonly overlooked, misleading marketing specs.
4. Use INR (₹) for all prices. Target Indian market and shopping platforms (Amazon.in, Flipkart, Croma, Reliance Digital).
5. Be specific with numbers: mention exact specs, benchmark names, wattage, Hz, nits, etc. instead of vague adjectives.
6. If preferredFeatures are given, make them a priority and expand on each with expert context.
7. Reference the sample products by name when giving comparative advice.
8. If web research context is provided below, incorporate those real-world insights into your recommendations.`;

    const userContent = JSON.stringify({
      category: profile.category,
      usage: profile.usage,
      profile,
      budget: { min: context.budgetMin, max: context.budgetMax },
      preferredFeatures: context.preferredFeatures,
      sampleProducts,
      ...(tavilyContext ? { webResearchContext: tavilyContext } : {})
    });

    const primaryMessage = await this.requestGroq({
      apiKey,
      timeout: timeout + 3000,
      model,
      temperature: 0.55,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent }
      ]
    });

    const primaryParsed = primaryMessage ? this.extractEnrichedResult(primaryMessage) : null;
    if (primaryParsed && primaryParsed.features.length > 0) {
      this.logger.log(
        `Groq feature suggestion generated ${primaryParsed.features.length} features, ${primaryParsed.buyingTips.length} tips, ${primaryParsed.warningsToWatch.length} warnings`
      );
      return { ...primaryParsed, source: "groq" };
    }

    // Retry with simpler prompt
    const retryMessage = await this.requestGroq({
      apiKey,
      timeout: timeout + 4000,
      model,
      temperature: 0.4,
      messages: [
        {
          role: "system",
          content:
            'Return strict JSON only: {"features":["..."],"buyingTips":["..."],"warningsToWatch":["..."]}. Provide 8 detailed feature suggestions, 3 buying tips, and 2 warnings based on category, usage, and budget. Be specific with specs and numbers. Use INR.'
        },
        {
          role: "user",
          content: JSON.stringify({
            category: profile.category,
            usage: profile.usage,
            budgetMin: context.budgetMin,
            budgetMax: context.budgetMax,
            preferredFeatures: context.preferredFeatures,
            ...(tavilyContext ? { webResearchContext: tavilyContext } : {})
          })
        }
      ]
    });

    const retryParsed = retryMessage ? this.extractEnrichedResult(retryMessage) : null;
    if (retryParsed && retryParsed.features.length > 0) {
      this.logger.log(
        `Groq feature suggestion generated ${retryParsed.features.length} features (retry)`
      );
      return { ...retryParsed, source: "groq" };
    }

    this.logger.warn("Groq feature suggestion returned no usable output, using fallback features");
    return {
      features: [],
      buyingTips: [],
      warningsToWatch: [],
      source: "fallback",
      reason: "groq_unusable_output"
    };
  }

  private buildTavilyContext(tavilyResult: TavilySearchResult | null): string | null {
    if (!tavilyResult) {
      return null;
    }

    const parts: string[] = [];

    if (tavilyResult.answer) {
      parts.push(`EXPERT SUMMARY: ${tavilyResult.answer}`);
    }

    if (tavilyResult.results.length > 0) {
      parts.push("WEB SOURCES:");
      for (const result of tavilyResult.results.slice(0, 4)) {
        parts.push(`- [${result.title}] ${result.content}`);
      }
    }

    return parts.length > 0 ? parts.join("\n") : null;
  }

  private safeParse(content: string): Record<string, unknown> | null {
    try {
      return JSON.parse(content) as Record<string, unknown>;
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      if (!match) {
        return null;
      }

      try {
        return JSON.parse(match[0]) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
  }

  private normalizeFeatures(features: unknown[], limit = 12): string[] {
    return [
      ...new Set(
        features
          .filter((feature): feature is string => typeof feature === "string")
          .map((feature) => feature.trim())
          .map((feature) => feature.replace(/^[-*]\s*/, ""))
          .filter((feature) => feature.length > 0)
      )
    ].slice(0, limit);
  }

  private extractEnrichedResult(
    content: string
  ): Omit<FeatureSuggestionResult, "source" | "reason"> | null {
    const parsed = this.safeParse(content);
    if (!parsed) {
      // Try to extract features from bullet list
      const bullets = content
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((line) => line.replace(/^[-*]\s*/, ""));

      const features = this.normalizeFeatures(bullets);
      return features.length > 0
        ? { features, buyingTips: [], warningsToWatch: [] }
        : null;
    }

    const features = Array.isArray(parsed.features)
      ? this.normalizeFeatures(parsed.features)
      : [];

    const buyingTips = Array.isArray(parsed.buyingTips)
      ? this.normalizeFeatures(parsed.buyingTips, 5)
      : [];

    const warningsToWatch = Array.isArray(parsed.warningsToWatch)
      ? this.normalizeFeatures(parsed.warningsToWatch, 5)
      : [];

    return features.length > 0 ? { features, buyingTips, warningsToWatch } : null;
  }

  private ensurePreferredFeatures(features: string[], preferredFeatures: string[]): string[] {
    if (preferredFeatures.length === 0) {
      return features;
    }

    const normalizedFeatures = features.map((feature) => this.normalizeMatchToken(feature));
    const result = [...features];

    for (const preferredFeature of preferredFeatures.slice(0, 4)) {
      const normalizedPreference = this.normalizeMatchToken(preferredFeature);
      if (!normalizedPreference) {
        continue;
      }

      const exists = normalizedFeatures.some(
        (feature) =>
          feature.includes(normalizedPreference) || normalizedPreference.includes(feature)
      );

      if (!exists) {
        result.unshift(`🎯 User preference: ${preferredFeature}`);
        normalizedFeatures.unshift(normalizedPreference);
      }
    }

    return [...new Set(result)].slice(0, 12);
  }

  private normalizeMatchToken(input: string): string {
    return input
      .toLowerCase()
      .replace(/[^\w\s]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  private async requestGroq(params: {
    apiKey: string;
    timeout: number;
    model: string;
    temperature: number;
    messages: Array<{ role: "system" | "user"; content: string }>;
  }): Promise<string | null> {
    try {
      const response = await axios.post(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          model: params.model,
          temperature: params.temperature,
          messages: params.messages
        },
        {
          timeout: params.timeout,
          headers: {
            Authorization: `Bearer ${params.apiKey}`,
            "Content-Type": "application/json"
          }
        }
      );

      const message = response.data?.choices?.[0]?.message?.content;
      if (typeof message !== "string" || message.trim().length === 0) {
        return null;
      }

      return message;
    } catch {
      return null;
    }
  }
}
