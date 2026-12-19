export interface Strategy {
  id: string;
  slug: string;
  name: string;
  market: string;
  gain30d: string;
  maxDD: string;
  winRate: string;
  minDeposit: string;
  maxHardStop?: string;
  masterBalance?: string;
  profitFactor?: string;
  instruments?: string[];
  riskProfile: "Conservative" | "Balanced" | "Aggressive";
  description: string;
}

export const STRATEGIES: Strategy[] = [
  {
    id: "gold-capital-shield",
    slug: "gold-capital-shield",
    name: "Gold Capital Shield",
    market: "XAUUSD",
    gain30d: "+11.4%",
    maxDD: "20.0%",
    winRate: "74.0%",
    maxHardStop: "35.0%",
    minDeposit: "50,000 USC",
    masterBalance: "$12,500",
    profitFactor: "2.18",
    instruments: ["XAUUSD"],
    riskProfile: "Balanced",
    description:
      "Selective trend-continuation execution on XAUUSD engineered for lower drawdown, disciplined risk per trade, and steady compounding.",
  },
  {
    id: "gold-momentum-engine",
    slug: "gold-momentum-engine",
    name: "Gold Momentum Engine",
    market: "XAUUSD",
    gain30d: "+15.6%",
    maxDD: "9.8%",
    winRate: "68.5%",
    minDeposit: "$200",
    masterBalance: "$8,400",
    profitFactor: "1.94",
    instruments: ["XAUUSD"],
    riskProfile: "Conservative",
    description:
      "Session-aware XAUUSD execution balancing breakout entries with structured stop-losses and adaptive risk management.",
  },
  {
    id: "gold-volatility-accelerator",
    slug: "gold-volatility-accelerator",
    name: "Gold Volatility Accelerator",
    market: "XAUUSD",
    gain30d: "+20.2%",
    maxDD: "30.0%",
    winRate: "61.0%",
    maxHardStop: "40.0%",
    minDeposit: "100,000 USC",
    masterBalance: "$18,900",
    profitFactor: "1.76",
    instruments: ["XAUUSD"],
    riskProfile: "Aggressive",
    description:
      "High-beta XAUUSD hedge model with wider equity swings and trailing profit protection.",
  },
  {
    id: "echobeat-multi-currency-aggregator",
    slug: "echobeat-multi-currency-aggregator",
    name: "EchoBeat Multi-Currency Aggregator",
    market: "Multi Currency Basket",
    gain30d: "+6.2%",
    maxDD: "20.4%",
    winRate: "64.0%",
    maxHardStop: "35.0%",
    minDeposit: "20,000 USC",
    masterBalance: "$10,200",
    profitFactor: "1.68",
    instruments: ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD"],
    riskProfile: "Balanced",
    description:
      "Strategic Trend continuation model with medium equity swings and trailing profit protection.",
  },
];

export interface Product {
  id: string;
  name: string;
  category: "Expert Advisor" | "Indicator";
  platform: "MT5" | "MT4 / MT5";
  winRate: string;
  maxDD: string;
  usdLifetime: number;
  usdMonthly: number;
  ngnLifetime: number;
  ngnMonthly: number;
  summary: string;
}

export const PRODUCTS: Product[] = [];

export const AUTOMATION_TIERS = [
  {
    level: "Level 1",
    name: "Rule-Based Indicator & Alert",
    turnaround: "5–7 Business Days",
    price: "$350+",
    features: [
      "Custom MT4/MT5 indicator from your exact rules",
      "Non-repainting signal buffers & mobile push alerts",
      "Clean dashboard overlay with win/loss stats",
    ],
  },
  {
    level: "Level 2",
    name: "Full Automated Expert Advisor",
    turnaround: "10–14 Business Days",
    price: "$850+",
    features: [
      "End-to-end automated entry, SL/TP & trailing logic",
      "Daily equity protection & news/spread filters",
      "Backtest optimization report & parameter guide",
    ],
  },
  {
    level: "Level 3",
    name: "Institutional Multi-Asset Engine",
    turnaround: "3–4 Weeks",
    price: "$2,200+",
    features: [
      "Multi-symbol portfolio correlation & risk parity",
      "Custom license key binding & telemetry",
      "Dedicated quantitative engineering & priority support",
    ],
  },
];
