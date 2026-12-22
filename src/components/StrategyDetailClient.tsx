"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, Share2 } from "lucide-react";
import { Strategy } from "@/lib/data";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Button, ButtonLink } from "@/components/ui/Button";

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
    <div className="bg-[#FFFDF8] pb-24 text-[#0D0F14]">
      <PageHeader
        meta={
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A3A9B8]">
            <Link
              href="/systems"
              className="inline-flex items-center gap-1.5 font-medium text-[#C59B27] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All systems
            </Link>
            <span>/</span>
            <span>{strategy.market}</span>
            <span>/</span>
            <span className="text-[#FFFDF8]">{strategy.riskProfile}</span>
          </div>
        }
        title={strategy.name}
        description={strategy.description}
        actions={
          <>
            <ButtonLink href="/systems" variant="gold">
              Start Copying
              <ArrowUpRight className="h-4 w-4" />
            </ButtonLink>
            <Button
              type="button"
              variant="outlineDark"
              onClick={handleShare}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  Share
                </>
              )}
            </Button>
          </>
        }
      />

      {/* 1. Key Facts & Risk First */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-bold tracking-tight text-[#0D0F14]">
              Key facts &amp; risk parameters
            </h2>
            <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-[#E6E0D3] py-6 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-[#525763]">Risk profile</dt>
                <dd className="mt-1 text-base font-semibold text-[#9A6F09]">
                  {strategy.riskProfile}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525763]">Historical Max DD</dt>
                <dd className="mt-1 font-mono text-base font-bold text-[#0D0F14]">
                  {strategy.maxDD}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525763]">Max hard stop</dt>
                <dd className="mt-1 font-mono text-base font-bold text-[#0D0F14]">
                  {strategy.maxHardStop ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525763]">Min deposit</dt>
                <dd className="mt-1 font-mono text-base font-bold text-[#0D0F14]">
                  {strategy.minDeposit}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525763]">Master balance</dt>
                <dd className="mt-1 font-mono text-base font-bold text-[#0D0F14]">
                  {strategy.masterBalance ?? "$10,000"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525763]">30-Day gain (listed)</dt>
                <dd className="mt-1 font-mono text-base font-bold text-[#0D0F14]">
                  {strategy.gain30d}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525763]">Win rate (listed)</dt>
                <dd className="mt-1 font-mono text-base font-bold text-[#0D0F14]">
                  {strategy.winRate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525763]">Profit factor</dt>
                <dd className="mt-1 font-mono text-base font-bold text-[#0D0F14]">
                  {strategy.profitFactor ?? "1.85"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525763]">Performance fee</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-[#0D0F14]">
                  30% HWM only
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-[#E6E0D3] pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <h2 className="text-2xl font-bold tracking-tight text-[#0D0F14]">
              Risk disclosure
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#525763]">
              Trading XAUUSD and Forex pairs on margin carries a high level of
              risk and may not be suitable for all investors. Execution results
              can be affected by broker spreads, slippage, and network latency.
              Flagshiptrader provides non-custodial copytrading software and
              does not hold client funds.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/systems" variant="gold">
                Configure &amp; Start Copying
                <ArrowUpRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/member-area" variant="outline">
                Member Area
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      {/* 2. Illustrative Curve */}
      <Section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0D0F14]">
              Equity growth &amp; HWM peak
            </h2>
            <p className="mt-1 text-xs text-[#525763]">
              Illustrative curve data (sample growth trajectory, not actual results)
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`rounded px-2.5 py-1 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27] ${
                  timeframe === tf
                    ? "bg-[#0D0F14] text-[#FFFDF8]"
                    : "border border-[#C9C1B0] bg-[#FFFDF8] text-[#525763] hover:border-[#0D0F14] hover:text-[#0D0F14]"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-[#E6E0D3] bg-[#0D0F14] p-4 sm:p-6">
          <svg
            viewBox="0 0 600 190"
            className="h-48 w-full"
            preserveAspectRatio="none"
            role="img"
            aria-label="Illustrative equity growth curve and high-water mark peak line"
          >
            <line
              x1="0"
              y1={peakY}
              x2="600"
              y2={peakY}
              stroke="#C59B27"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <polyline
              fill="none"
              stroke="#FFFDF8"
              strokeWidth="2.5"
              points={points}
            />
          </svg>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A3A9B8]">
            <span>Timeframe: {timeframe}</span>
            <span className="font-mono text-[#C59B27]">
              --- High-Water Mark peak
            </span>
          </div>
        </div>
      </Section>

      {/* 3. Instruments, Rules & Fees */}
      <Section bordered={false}>
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0D0F14]">
              Instruments &amp; trade rules
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {(strategy.instruments ?? [strategy.market]).map((inst) => (
                <span
                  key={inst}
                  className="rounded border border-[#C9C1B0] px-3 py-1 font-mono text-xs font-semibold text-[#0D0F14]"
                >
                  {inst}
                </span>
              ))}
            </div>
            <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-[#525763]">
              <li>
                Fractional and proportional lot scaling supported across
                standard and cent accounts.
              </li>
              <li>
                Flexible lot modes:{" "}
                <strong className="text-[#0D0F14]">Equity Ratio</strong> or{" "}
                <strong className="text-[#0D0F14]">Same as Master</strong> via
                your configured risk multiplier.
              </li>
              {strategy.maxHardStop && (
                <li>
                  Configured Max Hard Stop:{" "}
                  <span className="font-mono font-semibold text-[#9A6F09]">
                    {strategy.maxHardStop}
                  </span>
                </li>
              )}
            </ul>
          </div>

          <div className="border-t border-[#E6E0D3] pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <h2 className="text-2xl font-bold tracking-tight text-[#0D0F14]">
              Transparent fee structure
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#525763]">
              <li>
                <strong className="text-[#0D0F14]">
                  30% High-Water Mark Fee:
                </strong>{" "}
                Settled daily at end-of-day strictly on net realized profits
                above your High-Water Mark ($0.00 during drawdown recovery).
              </li>
              <li>
                <strong className="text-[#0D0F14]">
                  Monthly VPS Hosting ($8/month):
                </strong>{" "}
                Flat monthly fee per connected MT5 terminal with no separate
                30-day platform access fee.
              </li>
              <li>
                <strong className="text-[#0D0F14]">
                  $20 per $500 Credit Buffer &amp; Safe Pause:
                </strong>{" "}
                Minimum $20 prepaid buffer per $500 balance; reaching $0.00
                transitions copying to PAUSED, stopping new trading cycles only
                once any currently open position sequence closes.
              </li>
              <li>
                <strong className="text-[#0D0F14]">
                  0% Management Fee &amp; 0% Volume Fee:
                </strong>{" "}
                100% client-retained broker capital custody.
              </li>
            </ul>
          </div>
        </div>
      </Section>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#242833] bg-[#0D0F14] text-[#FFFDF8]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
            <span className="font-semibold">
              {strategy.name} ({strategy.gain30d} / mo)
            </span>
            <span className="font-mono text-[#A3A9B8]">
              Min: {strategy.minDeposit}
            </span>
          </div>
          <ButtonLink href="/systems" variant="gold" className="py-2 text-xs sm:text-sm">
            Configure &amp; Start Copying
            <ArrowUpRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
