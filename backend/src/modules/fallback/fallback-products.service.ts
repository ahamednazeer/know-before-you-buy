import { Injectable } from "@nestjs/common";
import { NormalizedQuestionInput, ProductRecord, SearchIntent } from "../../common/types";

@Injectable()
export class FallbackProductsService {
  generate(intent: SearchIntent, input: NormalizedQuestionInput): ProductRecord[] {
    const basePrice = Math.max(input.budgetMin, Math.min(input.budgetMax - 4000, input.budgetMin + 8000));
    const category = intent.category.toLowerCase();

    if (category.includes("laptop")) {
      return [
        {
          title: "Dell Inspiron 15 5515",
          source: "amazon",
          price: basePrice + 3000,
          link: "https://www.amazon.in/",
          image: "https://images.unsplash.com/photo-1517336714739-489689fd1ca8",
          rating: 4.2,
          seller: "Dell Store"
        },
        {
          title: "Dell Inspiron 15 5515",
          source: "flipkart",
          price: basePrice,
          link: "https://www.flipkart.com/",
          image: "https://images.unsplash.com/photo-1517336714739-489689fd1ca8",
          rating: 4.1,
          seller: "RetailNet"
        },
        {
          title: "Lenovo IdeaPad Slim 5",
          source: "amazon",
          price: basePrice + 5000,
          link: "https://www.amazon.in/",
          image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853",
          rating: 4.0,
          seller: "Lenovo"
        },
        {
          title: "Lenovo IdeaPad Slim 5",
          source: "flipkart",
          price: basePrice + 2500,
          link: "https://www.flipkart.com/",
          image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853",
          rating: 4.1,
          seller: "SVPeripherals"
        }
      ];
    }

    return [
      {
        title: `${intent.category} Premium Option`,
        source: "amazon",
        price: basePrice,
        link: "https://www.amazon.in/",
        rating: 4.0
      },
      {
        title: `${intent.category} Premium Option`,
        source: "flipkart",
        price: Math.max(input.budgetMin, basePrice - 1200),
        link: "https://www.flipkart.com/",
        rating: 4.0
      }
    ];
  }
}
