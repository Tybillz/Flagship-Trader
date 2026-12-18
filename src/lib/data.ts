export interface Strategy {
  id: string;
  name: string;
  market: string;
  gain30d: string;
  maxDD: string;
  winRate: string;
  minDeposit: string;
  maxHardStop?: string;
  riskProfile: "Conservative" | "Balanced" | "Aggressive";
  description: string;
}

export const STRATEGIES: Strategy[] = [
  {
    id: "gold-capital-shield",
    name: "Gold Capital Shield",
    market: "XAUUSD",
    gain30d: "+11.4%",
    maxDD: "20.0%",
    winRate: "74.0%",
    maxHardStop: "35.0%",
    minDeposit: "50,000 USC",
    riskProfile: "Balanced",
    description:
      "Selective trend-continuation execution on XAUUSD engineered for lower drawdown, disciplined risk per trade, and steady compounding.",
  },
  {
    id: "gold-momentum-engine",
    name: "Gold Momentum Engine",
    market: "XAUUSD",
    gain30d: "+15.6%",
    maxDD: "9.8%",
    winRate: "68.5%",
    minDeposit: "$200",
    riskProfile: "Conservative",
    description:
      "Session-aware XAUUSD execution balancing breakout entries with structured stop-losses and adaptive risk management.",
  },
  {
    id: "gold-volatility-accelerator",
    name: "Gold Volatility Accelerator",
    market: "XAUUSD",
    gain30d: "+20.2%",
    maxDD: "30.0%",
    winRate: "61.0%",
    maxHardStop: "40.0%",
    minDeposit: "100,000 USC",
    riskProfile: "Aggressive",
    description:
      "High-beta XAUUSD hedge model with wider equity swings and trailing profit protection.",
  },
  {
    id: "echobeat-multi-currency-aggregator",
    name: "EchoBeat Multi-Currency Aggregator",
    market: "Multi Currency Basket",
    gain30d: "+6.2%",
    maxDD: "20.4%",
    winRate: "64.0%",
    maxHardStop: "35.0%",
    minDeposit: "20,000 USC",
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

export const PRODUCTS: Product[] = [
  {
    id: "v75-institutional-ea",
    name: "V75 Institutional Scalper EA",
    category: "Expert Advisor",
    platform: "MT5",
    winRate: "73.2%",
    maxDD: "4.5%",
    usdLifetime: 450,
    usdMonthly: 85,
    ngnLifetime: 720000,
    ngnMonthly: 136000,
    summary:
      "Automated Volatility 75 execution suite with built-in spread guard, daily drawdown lock, and session filtering.",
  },
  {
    id: "spike-detector-pro",
    name: "Crash & Boom Spike Detector Pro",
    category: "Indicator",
    platform: "MT5",
    winRate: "79.1%",
    maxDD: "3.1%",
    usdLifetime: 220,
    usdMonthly: 45,
    ngnLifetime: 352000,
    ngnMonthly: 72000,
    summary:
      "Non-repainting institutional order-block and spike-exhaustion indicator with real-time mobile & desktop alerts.",
  },
  {
    id: "step-breakout-ea",
    name: "Step Index Precision Breakout EA",
    category: "Expert Advisor",
    platform: "MT5",
    winRate: "68.5%",
    maxDD: "5.8%",
    usdLifetime: 380,
    usdMonthly: 75,
    ngnLifetime: 608000,
    ngnMonthly: 120000,
    summary:
      "ATR-adaptive breakout bot engineered for Step Index with dynamic lot sizing and partial take-profit scaling.",
  },
  {
    id: "liquidity-sweep-hud",
    name: "Flagship Liquidity Sweep HUD",
    category: "Indicator",
    platform: "MT4 / MT5",
    winRate: "75.0%",
    maxDD: "2.9%",
    usdLifetime: 180,
    usdMonthly: 35,
    ngnLifetime: 288000,
    ngnMonthly: 56000,
    summary:
      "Clean chart overlay mapping Asian/London/NY liquidity pools, fair value gaps, and institutional pivot zones.",
  },
];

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
