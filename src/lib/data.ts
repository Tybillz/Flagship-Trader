export interface Strategy {
  id: string;
  name: string;
  market: string;
  gain30d: string;
  maxDD: string;
  winRate: string;
  minDeposit: string;
  riskProfile: "Conservative" | "Balanced" | "Aggressive";
  description: string;
}

export const STRATEGIES: Strategy[] = [
  {
    id: "volhunter-75-alpha",
    name: "VolHunter 75 Alpha",
    market: "Volatility 75 Index",
    gain30d: "+18.4%",
    maxDD: "4.2%",
    winRate: "71.8%",
    minDeposit: "$500",
    riskProfile: "Balanced",
    description:
      "Mean-reversion and volatility-expansion execution engine calibrated for V75 intraday liquidity sweeps.",
  },
  {
    id: "crash-boom-spike-shield",
    name: "Crash & Boom Spike Shield",
    market: "Crash 1000 / Boom 1000",
    gain30d: "+14.9%",
    maxDD: "2.8%",
    winRate: "78.4%",
    minDeposit: "$300",
    riskProfile: "Conservative",
    description:
      "Anti-spike filtering architecture that captures structured tick-momentum while isolating sudden spike exposure.",
  },
  {
    id: "step-index-trend-breakout",
    name: "Step Index Trend Breakout",
    market: "Step Index",
    gain30d: "+24.1%",
    maxDD: "6.5%",
    winRate: "66.2%",
    minDeposit: "$1,000",
    riskProfile: "Aggressive",
    description:
      "Multi-timeframe breakout model designed to ride sustained Step Index directional expansions with trailing equity stops.",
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
