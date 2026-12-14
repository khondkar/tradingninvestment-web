import { nasdaqMonthlyReturnsConfig } from "./nasdaq"
import { sp500MonthlyReturnsConfig } from "./sp500"

export const monthlyReturnsRegistry = [
  {
    config: {
      ...nasdaqMonthlyReturnsConfig,
      seo: {
        ...nasdaqMonthlyReturnsConfig.seo,
        socialTitle: nasdaqMonthlyReturnsConfig.seo.title,
        socialDescription: nasdaqMonthlyReturnsConfig.seo.description,
      },
    },
    featured: true,
    previewImage: "/images/social/nasdaq-monthly-return-context.png",
  },

  {
    config: {
      ...sp500MonthlyReturnsConfig,

      seo: {
        ...sp500MonthlyReturnsConfig.seo,

        socialTitle: sp500MonthlyReturnsConfig.seo.title,
        socialDescription: sp500MonthlyReturnsConfig.seo.description,
      },
    },

    featured: true,

    // Branded research-card image generated from the
    // latest monthly return context.
    previewImage:
      "/images/social/sp500-monthly-return-context.png",
  },
]
