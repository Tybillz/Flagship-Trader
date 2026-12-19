"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Share2,
  ShieldAlert,
} from "lucide-react";
import { Strategy } from "@/lib/data";

const TIMEFRAMES = ["7D", "1M", "3M", "6M", "1Y", "ALL"] as const;
type Timeframe = (typeof TIMEFRAMES)[number];

const ILLUSTRATIVE_CURVES: Record<Timeframe, number[]> = {
  "7D": [100, 101.2, 100.8, 102.4, 103.1, 104.0, 104.8],
  "1M": [100, 102.1, 101.4, 104.5, 106.2, 108.9, 111.4],
  "3M": [100, 104.0, 108.5, 106.2, 113.8, 119.4, 126.0],
  "6M": [100, 106.5, 112.0, 118.4, 115.9, 129.2, 138.5],
  "1Y": [100, 110.2, 121.0, 118.5, 134.0, 148.6, 164.2],
  ALL: [100, 114.0, 128.5, 124.0, 145.2, 168.0, 189.4],
};

export default function StrategyDetailClient({
  strategy,
}: {
  strategy: Strategy;
}) {
  const [timeframe, setTimeframe] = useState<Timeframe>("1M");
  const [copied, setCopied] = useState(false);

  const series = ILLUSTRATIVE_CURVES[timeframe];
  const minVal = Math.min(...series) - 2;
  const maxVal = Math.max(...series) + 2;
  const peakVal = Math.max(...series);

  const points = series
    .map((val, idx) => {
      const x = (idx / (series.length - 1)) * 600;
      const y = 180 - ((val - minVal) / (maxVal - minVal)) * 150;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const peakY = (
    180 -
    ((peakVal - minVal) / (maxVal - minVal)) * 150
  ).toFixed(1);

  const monogram = strategy.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="min-h-screen bg-[#2B0A10] pb-28 text-[#E5D3D6]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* 1. Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#5A222C] pb-4 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#B8989D]">
            <Link
              href="/strategies"
              className="inline-flex items-center gap-1.5 font-medium text-[#D4AF37] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Strategies Directory
            </Link>
            <span>&gt;</span>
            <span>{strategy.market}</span>
            <span>&gt;</span>
            <span className="font-semibold text-white">{strategy.name}</span>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#5A222C] bg-[#3A1118] px-3 py-1.5 text-xs font-medium text-[#E5D3D6] transition hover:border-[#D4AF37]/60"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#D4AF37]" />
                Copied
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                Share
              </>
            )}
          </button>
        </div>

        {/* 2. Header Card */}
        <div className="mt-6 rounded-xl border border-[#5A222C] bg-[#3A1118] p-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-[#2B0A10] font-mono text-lg font-bold text-[#D4AF37]">
                {monogram}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[#5A222C] bg-[#2B0A10] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#D4AF37]">
                    MT5
                  </span>
                  <span className="rounded border border-[#5A222C] bg-[#2B0A10] px-2.5 py-0.5 text-[11px] font-medium text-[#E5D3D6]">
                    {strategy.riskProfile}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#5A222C] bg-[#2B0A10] px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Live Telemetry
                  </span>
                </div>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {strategy.name}
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-[#E5D3D6]">
                  {strategy.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/strategies"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#2B0A10] transition hover:bg-[#E5C158]"
              >
                Start Copying
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/portal"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#5A222C] bg-[#2B0A10] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#D4AF37]/60"
              >
                Portal Direct
              </Link>
            </div>
          </div>
        </div>

        {/* 3. 6-Stat KPI Row */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              label: "Master Balance",
              value: strategy.masterBalance ?? "$10,000",
            },
            { label: "Estimated ROI (30D)", value: strategy.gain30d },
            { label: "Historical Max DD", value: strategy.maxDD },
            { label: "Win Rate", value: strategy.winRate },
            { label: "Profit Factor", value: strategy.profitFactor ?? "1.85" },
            { label: "HWM Fee", value: "30% Only on net profit" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-[#5A222C] bg-[#3A1118] p-4"
            >
              <p className="text-[11px] text-[#B8989D]">{kpi.label}</p>
              <p className="mt-1 font-mono text-sm font-bold text-white">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* 4. Equity Growth & HWM Peak Chart */}
        <div className="mt-6 rounded-xl border border-[#5A222C] bg-[#3A1118] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                Equity Growth &amp; HWM Peak
              </h2>
              <p className="text-xs text-[#B8989D]">
                Illustrative curve data (sample growth trajectory)
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded px-2.5 py-1 font-mono text-xs font-semibold transition ${
                    timeframe === tf
                      ? "bg-[#D4AF37] text-[#2B0A10]"
                      : "border border-[#5A222C] bg-[#2B0A10] text-[#E5D3D6] hover:border-[#D4AF37]/50"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-lg border border-[#5A222C] bg-[#2B0A10] p-4">
            <svg
              viewBox="0 0 600 190"
              className="h-48 w-full"
              preserveAspectRatio="none"
            >
              <line
                x1="0"
                y1={peakY}
                x2="600"
                y2={peakY}
                stroke="#D4AF37"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <polyline
                fill="none"
                stroke="#D4AF37"
                strokeWidth="2.5"
                points={points}
              />
            </svg>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#B8989D]">
              <span>Timeframe: {timeframe}</span>
              <span className="font-mono text-[#D4AF37]">
                --- High-Water Mark Peak
              </span>
            </div>
          </div>
        </div>

        {/* 5. 2-Column Info Cards */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Left: Instruments & Trade Rules */}
          <div className="rounded-xl border border-[#5A222C] bg-[#3A1118] p-6">
            <h2 className="text-lg font-bold text-white">
              Instruments &amp; Trade Rules
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {(strategy.instruments ?? [strategy.market]).map((inst) => (
                <span
                  key={inst}
                  className="rounded-md border border-[#D4AF37]/40 bg-[#2B0A10] px-3 py-1 font-mono text-xs font-semibold text-[#D4AF37]"
                >
                  {inst}
                </span>
              ))}
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-[#E5D3D6]">
              <li>
                • Fractional and proportional lot scaling supported across
                standard and cent accounts.
              </li>
              <li>
                • Flexible lot modes: <strong className="text-white">Equity Ratio</strong>{" "}
                or <strong className="text-white">Same as Master</strong> via your
                configured risk multiplier.
              </li>
              {strategy.maxHardStop && (
                <li>
                  • Configured Max Hard Stop:{" "}
                  <span className="font-mono font-semibold text-[#D4AF37]">
                    {strategy.maxHardStop}
                  </span>
                </li>
              )}
            </ul>
          </div>

          {/* Right: Transparent Fee Structure */}
          <div className="rounded-xl border border-[#5A222C] bg-[#3A1118] p-6">
            <h2 className="text-lg font-bold text-white">
              Transparent Fee Structure
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#E5D3D6]">
              <li>
                <strong className="text-white">
                  30% High-Water Mark Fee:
                </strong>{" "}
                Settled daily at end-of-day strictly on net realized profits
                above your High-Water Mark ($0.00 during drawdown recovery).
              </li>
              <li>
                <strong className="text-white">
                  Monthly VPS Hosting ($8/month):
                </strong>{" "}
                Flat monthly fee per connected MT5 terminal with no separate
                30-day platform access fee.
              </li>
              <li>
                <strong className="text-white">
                  $20 per $500 Credit Buffer &amp; Safe Pause:
                </strong>{" "}
                Minimum $20 prepaid buffer per $500 balance; reaching $0.00
                transitions copying to PAUSED, stopping new trading cycles only
                once any currently open position sequence closes.
              </li>
              <li>
                <strong className="text-white">
                  0% Management Fee &amp; 0% Volume Fee:
                </strong>{" "}
                100% client-retained broker capital custody.
              </li>
            </ul>
          </div>
        </div>

        {/* 6. Compliance & Risk Disclosure Box */}
        <div className="mt-6 rounded-xl border border-[#5A222C] bg-[#3A1118] p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
            <div className="text-xs leading-relaxed text-[#B8989D]">
              <strong className="text-white">
                Compliance &amp; Risk Disclosure:
              </strong>{" "}
              Trading XAUUSD and Forex pairs on margin carries a high level of
              risk and may not be suitable for all investors. Execution results
              can be affected by broker spreads, slippage, and network latency.
              Flagshiptrader provides non-custodial copytrading software and
              does not hold client funds.
            </div>
          </div>
        </div>
      </div>

      {/* 7. Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#5A222C] bg-[#2B0A10]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <span className="font-semibold text-white">
              Selected Strategy: {strategy.name} ({strategy.gain30d} / mo)
            </span>
            <span className="font-mono text-[#B8989D]">
              Recommended Capital: {strategy.minDeposit}+
            </span>
          </div>
          <Link
            href="/strategies"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#2B0A10] transition hover:bg-[#E5C158] sm:text-sm"
          >
            Configure &amp; Start Copying
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
