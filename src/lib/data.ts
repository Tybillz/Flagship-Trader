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
    gain30d: "—",
    maxDD: "—",
    winRate: "—",
    maxHardStop: "35.0%",
    minDeposit: "50,000 USC",
    masterBalance: "—",
    profitFactor: "—",
    instruments: ["XAUUSD"],
    riskProfile: "Aggressive",
    description:
      "Automated gold (XAUUSD) strategy that builds positions in steps and closes them at a shared target. It needs room for large drawdowns while trades stay open. Recovery is not guaranteed, and you could lose a large part of your balance.",
  },
  {
    id: "gold-momentum-engine",
    slug: "gold-momentum-engine",
    name: "Gold Momentum Engine",
    market: "XAUUSD",
    gain30d: "—",
    maxDD: "—",
    winRate: "—",
    minDeposit: "$200",
    masterBalance: "—",
    profitFactor: "—",
    instruments: ["XAUUSD"],
    riskProfile: "Balanced",
    description:
      "Session-aware XAUUSD execution balancing breakout entries with structured stop-losses and adaptive risk management. Up to 5 trades at 0.01 lot per $200, with stop losses of 20 to 60 pips. Losses can add up across open trades, and slippage may increase them.",
  },
  {
    id: "gold-volatility-accelerator",
    slug: "gold-volatility-accelerator",
    name: "Gold Volatility Accelerator",
    market: "XAUUSD",
    gain30d: "—",
    maxDD: "—",
    winRate: "—",
    maxHardStop: "40.0%",
    minDeposit: "100,000 USC",
    masterBalance: "—",
    profitFactor: "—",
    instruments: ["XAUUSD"],
    riskProfile: "Aggressive",
    description:
      "Automated gold (XAUUSD) strategy using hedging and step-up position sizing. It needs room for wide equity swings while trades stay open. Recovery is not guaranteed, and you could lose a large part of your balance.",
  },
  {
    id: "echobeat-multi-currency-aggregator",
    slug: "echobeat-multi-currency-aggregator",
    name: "EchoBeat Multi-Currency Aggregator",
    market: "Multi Currency Basket",
    gain30d: "—",
    maxDD: "—",
    winRate: "—",
    maxHardStop: "35.0%",
    minDeposit: "25,000 USC",
    masterBalance: "—",
    profitFactor: "—",
    instruments: ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD"],
    riskProfile: "Balanced",
    description:
      "Automated multi-currency strategy that follows trends and uses recovery/grid orders. It needs room for drawdowns while trades stay open. Recovery is not guaranteed, and you could lose a large part of your balance.",
  },
];

export interface Product {
  id: string;
  name: string;
  category: "Expert Advisor" | "Indicator";
  platform: "MT5" | "MT5";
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
      "Custom MT5 indicator from your exact rules",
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
