import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import { ProductProfile } from "../../common/types";

interface GroqProfilePatch {
  cpu?: string;
  ram?: string;
  storage?: string;
  display?: string;
  notes?: string;
}

@Injectable()
export class GroqService {
  private readonly logger = new Logger(GroqService.name);

  constructor(private readonly configService: ConfigService) { }

  async enrichProfile(
    baseProfile: ProductProfile,
    budget: { min: number; max: number },
    preferredFeatures: string[] = [],
    preferredBrands: string[] = []
  ) {
    const apiKey = this.configService.get<string>("GROQ_API_KEY", "");
    if (!apiKey) {
      return baseProfile;
    }

    const timeout = this.configService.get<number>("GROQ_TIMEOUT_MS", 7000);
    const model = this.configService.get<string>("GROQ_MODEL", "llama-3.3-70b-versatile");

    const prompt = {
      category: baseProfile.category,
      usage: baseProfile.usage,
      budget,
      preferredBrands,
      preferredFeatures,
      baseProfile
    };

    const systemMsg = preferredBrands.length > 0
      ? `You refine product specs for ${preferredBrands.join(", ")} products. The user specifically wants ${preferredBrands.join("/")} brand products. Generate specs that match this brand's product lineup. Return only compact JSON object with keys cpu,ram,storage,display,notes.`
      : "You refine product specs. Return only compact JSON object with keys cpu,ram,storage,display,notes.";

    try {
      const response = await axios.post(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          model,
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content: systemMsg
            },
            {
              role: "user",
              content: JSON.stringify(prompt)
            }
          ]
        },
        {
          timeout,
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          }
        }
      );

      const message = response.data?.choices?.[0]?.message?.content;
      if (typeof message !== "string") {
        return baseProfile;
      }

      const parsed = this.safeParse(message);
      if (!parsed) {
        return baseProfile;
      }

      return {
        ...baseProfile,
        ...parsed
      };
    } catch (error) {
      this.logger.warn("Groq enrichment failed, using deterministic profile");
      return baseProfile;
    }
  }

  private safeParse(content: string): GroqProfilePatch | null {
    try {
      return JSON.parse(content) as GroqProfilePatch;
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      if (!match) {
        return null;
      }

      try {
        return JSON.parse(match[0]) as GroqProfilePatch;
      } catch {
        return null;
      }
    }
  }
}
