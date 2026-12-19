"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Cpu,
  ChevronDown,
  Server,
  Lock,
} from "lucide-react";
import { STRATEGIES } from "@/lib/data";

const FAQ_ITEMS = [
  {
    q: "How does copytrading work with Flagshiptrader?",
    a: "You connect your own MT4/MT5 brokerage account to our dedicated execution bridge. Whenever a verified Flagshiptrader strategy opens, modifies, or closes a position on XAUUSD or major Forex pairs, your terminal mirrors the trade proportionally based on your configured risk multiplier.",
  },
  {
    q: "Is my money safe, and do you hold my trading capital?",
    a: "Your capital remains 100% in your own regulated brokerage account at all times. Flagshiptrader never holds client deposits and has zero withdrawal or transfer permissions.",
  },
  {
    q: "Which markets and platforms are supported?",
    a: "Our managed copytrading strategies focus strictly on XAUUSD (Gold) and major Forex pairs across MetaTrader 4 and MetaTrader 5.",
  },
  {
    q: "How does the $8/month VPS Hosting and 70/30 High-Water Mark work?",
    a: "You pay a flat $8/month VPS hosting fee per connected MT5 terminal with no separate 30-day platform access fee. Performance fees are 30% of net realized profits—settled daily at end-of-day from your prepaid credit buffer (minimum $20 per $500 account balance)—only when your account reaches a new High-Water Mark.",
  },
  {
    q: "What happens if my prepaid credit buffer reaches $0.00?",
    a: "Copying automatically transitions to PAUSED until you refill your credit buffer. Pausing stops new trading cycles only once any currently open position sequence closes, so active positions are never abandoned mid-sequence.",
  },
  {
    q: "Can I purchase standalone trading bots without copytrading?",
    a: "Yes. Visit our Products catalog to purchase lifetime licenses or monthly rentals for standalone MT4/MT5 Expert Advisors and indicators.",
  },
  {
    q: "Can you convert my custom manual trading strategy into an automated bot?",
    a: "Yes. Through our Automation Lab, our quantitative engineers convert your exact entry, exit, and risk rules into compiled MT4/MT5 Expert Advisors with unencrypted MQL5 source code.",
  },
  {
    q: "How do I manage or disconnect my subscription?",
    a: "You can pause, resume, or permanently disconnect any copytrading subscription directly from your Client Portal at any time.",
  },
];

interface MasterSnapshot {
  strategy_name: string;
  equity_usd: number;
  daily_pnl_usd: number;
  status: string;
  updated_at: string;
}

function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatSignedUsd(value: number): string {
  const abs = formatUsd(Math.abs(value));
  return value >= 0 ? `+${abs}` : `-${abs}`;
}

export default function HomePage() {
  const [marketFilter, setMarketFilter] = useState<string>("ALL");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [snapshot, setSnapshot] = useState<MasterSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/master-snapshot")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.snapshot) {
          setSnapshot(data.snapshot);
        }
      })
      .catch(() => {
        // Keep awaiting sync state on error
      });
    return () => {
      active = false;
    };
  }, []);

  const updatedDateLabel = snapshot?.updated_at
    ? new Date(snapshot.updated_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const filteredStrategies =
    marketFilter === "ALL"
      ? STRATEGIES
      : STRATEGIES.filter((s) => s.market === marketFilter);

  return (
    <div className="bg-[#2B0A10] text-[#F5E9EC]">
      {/* 1. Hero Section (Two-column split) */}
      <section className="border-b border-[#5A222C] bg-[#2B0A10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Column */}
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#3A1118] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                MT4 / MT5 Automation Technology
              </span>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Your Trading Strategy.{" "}
                <span className="text-[#D4AF37]">Automated.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#E2D0D4] sm:text-lg">
                Institutional-grade algorithmic execution for{" "}
                <strong className="text-white">XAUUSD</strong> and{" "}
                <strong className="text-white">major Forex pairs</strong>. Keep
                100% of your capital in your own brokerage account under a
                transparent{" "}
                <span className="font-mono font-semibold text-[#D4AF37]">
                  70/30
                </span>{" "}
                High-Water Mark model.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/strategies"
                  className="inline-flex items-center gap-2 rounded-md bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#2B0A10] shadow-sm transition hover:bg-[#E5C158]"
                >
                  Explore Strategies
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/automation-lab"
                  className="inline-flex items-center gap-2 rounded-md border border-[#5A222C] bg-[#3A1118] px-5 py-3 text-sm font-semibold text-white transition hover:border-[#D4AF37]/60"
                >
                  Automate Your Strategy
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex items-center gap-2 rounded-md px-4 py-3 text-sm font-medium text-[#E2D0D4] transition hover:text-[#D4AF37]"
                >
                  How It Works
                </Link>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-[#5A222C] bg-[#3A1118] px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Fund Safety
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-white">
                    Direct Broker Custody
                  </p>
                </div>
                <div className="rounded-lg border border-[#5A222C] bg-[#3A1118] px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Fee Model
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-white">
                    70/30 High-Water Mark
                  </p>
                </div>
                <div className="rounded-lg border border-[#5A222C] bg-[#3A1118] px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    VPS Hosting
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-white">
                    $8/mo per MT5 Terminal
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Floating Terminal Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#5A222C] bg-[#3A1118] p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#5A222C] pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                      Supported MT5 Terminal
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      Direct Broker Account
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#2B0A10] px-2.5 py-1 font-mono text-[11px] font-medium text-[#D4AF37]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        snapshot ? "bg-emerald-400" : "bg-[#D4AF37]"
                      }`}
                    />
                    {snapshot?.status ?? "ACTIVE"}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[#5A222C] bg-[#2B0A10] p-4">
                    <p className="text-[11px] text-[#E2D0D4]">
                      Master Account Equity
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-white">
                      {snapshot ? formatUsd(Number(snapshot.equity_usd)) : "--"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#5A222C] bg-[#2B0A10] p-4">
                    <p className="text-[11px] text-[#E2D0D4]">
                      Daily Session P&amp;L
                    </p>
                    <p
                      className={`mt-1 font-mono text-lg font-bold ${
                        snapshot
                          ? Number(snapshot.daily_pnl_usd) >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                          : "text-white"
                      }`}
                    >
                      {snapshot
                        ? formatSignedUsd(Number(snapshot.daily_pnl_usd))
                        : "--"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-[#5A222C] bg-[#2B0A10] p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {snapshot?.strategy_name ??
                          "Gold Capital Shield (XAUUSD)"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#E2D0D4]">
                        Auto-Replication Active · 1.0x Risk
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#D4AF37]">
                      70/30 HWM
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-right font-mono text-[10px] text-[#B8989D]">
                  {updatedDateLabel
                    ? `Updated daily · ${updatedDateLabel}`
                    : "Awaiting daily sync"}
                </p>
              </div>
            </div>
          </div>

          {/* Trust Strip */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#5A222C] pt-6 text-xs text-[#E2D0D4]">
            <span>
              Automated execution for{" "}
              <strong className="text-white">
                XAUUSD &amp; Major Forex Pairs
              </strong>
            </span>
            <span className="font-mono text-[#D4AF37]">
              $8/mo VPS Hosting · 70/30 High-Water Mark · Full MQL5 Source Code
            </span>
          </div>
        </div>
      </section>

      {/* 1.5. Three Core Offerings (Custom Graphics) */}
      <section className="border-b border-[#5A222C] bg-[#2B0A10] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              Our Three Core Pillars
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Everything You Need to Trade Systematically
            </h2>
            <p className="mt-2 text-sm text-[#E2D0D4]">
              Choose hands-free copytrading, license proven MT4/MT5 software, or
              commission a bespoke bot built around your exact strategy rules.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {/* Pillar 1: Copytrading */}
            <Link
              href="/strategies"
              className="group flex flex-col rounded-2xl border border-[#5A222C] bg-[#3A1118] p-6 transition hover:border-[#D4AF37]/60"
            >
              <div className="flex h-36 items-center justify-center rounded-xl border border-[#5A222C] bg-[#2B0A10] p-4">
                <svg
                  viewBox="0 0 220 110"
                  className="h-full w-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  {/* Signal arcs */}
                  <path
                    d="M68 55H118"
                    stroke="#D4AF37"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <path
                    d="M118 55L156 26"
                    stroke="#D4AF37"
                    strokeWidth="1.75"
                    strokeOpacity="0.8"
                  />
                  <path
                    d="M118 55L156 84"
                    stroke="#D4AF37"
                    strokeWidth="1.75"
                    strokeOpacity="0.8"
                  />
                  {/* Master node */}
                  <rect
                    x="18"
                    y="33"
                    width="50"
                    height="44"
                    rx="10"
                    fill="#3A1118"
                    stroke="#D4AF37"
                    strokeWidth="2"
                  />
                  <path
                    d="M31 60L39 50L47 55L56 43"
                    stroke="#D4AF37"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Hub dot */}
                  <circle cx="118" cy="55" r="7" fill="#D4AF37" />
                  <circle
                    cx="118"
                    cy="55"
                    r="13"
                    stroke="#D4AF37"
                    strokeOpacity="0.35"
                    strokeWidth="1.5"
                  />
                  {/* Client nodes */}
                  <rect
                    x="156"
                    y="12"
                    width="46"
                    height="28"
                    rx="7"
                    fill="#3A1118"
                    stroke="#5A222C"
                    strokeWidth="1.5"
                  />
                  <circle cx="170" cy="26" r="3" fill="#34D399" />
                  <path
                    d="M179 26H192"
                    stroke="#E5D3D6"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <rect
                    x="156"
                    y="70"
                    width="46"
                    height="28"
                    rx="7"
                    fill="#3A1118"
                    stroke="#5A222C"
                    strokeWidth="1.5"
                  />
                  <circle cx="170" cy="84" r="3" fill="#34D399" />
                  <path
                    d="M179 84H192"
                    stroke="#E5D3D6"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <span className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                01 · Systems
              </span>
              <h3 className="mt-1 text-xl font-bold text-white transition group-hover:text-[#D4AF37]">
                Managed Copytrading
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#E2D0D4]">
                Mirror verified XAUUSD &amp; Forex master strategies directly in
                your own MT5 broker account under 70/30 High-Water Mark.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                Explore Systems
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>

            {/* Pillar 2: Products Selling / Rent */}
            <Link
              href="/products"
              className="group flex flex-col rounded-2xl border border-[#5A222C] bg-[#3A1118] p-6 transition hover:border-[#D4AF37]/60"
            >
              <div className="flex h-36 items-center justify-center rounded-xl border border-[#5A222C] bg-[#2B0A10] p-4">
                <svg
                  viewBox="0 0 220 110"
                  className="h-full w-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  {/* Terminal window */}
                  <rect
                    x="32"
                    y="14"
                    width="156"
                    height="82"
                    rx="10"
                    fill="#3A1118"
                    stroke="#5A222C"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="32"
                    y1="32"
                    x2="188"
                    y2="32"
                    stroke="#5A222C"
                    strokeWidth="1.5"
                  />
                  <circle cx="48" cy="23" r="3" fill="#D4AF37" />
                  <circle cx="60" cy="23" r="3" fill="#B8989D" fillOpacity="0.6" />
                  <circle cx="72" cy="23" r="3" fill="#B8989D" fillOpacity="0.6" />
                  {/* Candlesticks */}
                  <line x1="64" y1="48" x2="64" y2="82" stroke="#D4AF37" strokeWidth="1.5" />
                  <rect x="59" y="57" width="10" height="16" rx="1.5" fill="#D4AF37" />
                  <line x1="88" y1="42" x2="88" y2="76" stroke="#34D399" strokeWidth="1.5" />
                  <rect x="83" y="48" width="10" height="18" rx="1.5" fill="#34D399" />
                  <line x1="112" y1="50" x2="112" y2="84" stroke="#E5D3D6" strokeWidth="1.5" strokeOpacity="0.6" />
                  <rect x="107" y="58" width="10" height="14" rx="1.5" fill="#E5D3D6" fillOpacity="0.6" />
                  <line x1="136" y1="38" x2="136" y2="72" stroke="#D4AF37" strokeWidth="1.5" />
                  <rect x="131" y="44" width="10" height="20" rx="1.5" fill="#D4AF37" />
                  {/* License badge */}
                  <rect
                    x="154"
                    y="46"
                    width="24"
                    height="28"
                    rx="5"
                    fill="#2B0A10"
                    stroke="#D4AF37"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M161 60L164.5 63.5L171 56.5"
                    stroke="#D4AF37"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                02 · Software
              </span>
              <h3 className="mt-1 text-xl font-bold text-white transition group-hover:text-[#D4AF37]">
                Products: Buy or Rent
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#E2D0D4]">
                Purchase lifetime licenses or flexible monthly rentals for our
                standalone MT4/MT5 Expert Advisors and precision indicators.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                Browse Software
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>

            {/* Pillar 3: Custom Bot Building */}
            <Link
              href="/automation-lab"
              className="group flex flex-col rounded-2xl border border-[#5A222C] bg-[#3A1118] p-6 transition hover:border-[#D4AF37]/60"
            >
              <div className="flex h-36 items-center justify-center rounded-xl border border-[#5A222C] bg-[#2B0A10] p-4">
                <svg
                  viewBox="0 0 220 110"
                  className="h-full w-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  {/* Blueprint grid lines */}
                  <line x1="20" y1="28" x2="200" y2="28" stroke="#5A222C" strokeOpacity="0.4" strokeDasharray="3 3" />
                  <line x1="20" y1="55" x2="200" y2="55" stroke="#5A222C" strokeOpacity="0.4" strokeDasharray="3 3" />
                  <line x1="20" y1="82" x2="200" y2="82" stroke="#5A222C" strokeOpacity="0.4" strokeDasharray="3 3" />
                  {/* Code brackets & slash */}
                  <path
                    d="M72 34L48 55L72 76"
                    stroke="#D4AF37"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M148 34L172 55L148 76"
                    stroke="#D4AF37"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M120 28L100 82"
                    stroke="#E5D3D6"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Center gear ring */}
                  <circle
                    cx="110"
                    cy="55"
                    r="28"
                    stroke="#D4AF37"
                    strokeOpacity="0.28"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                  />
                </svg>
              </div>
              <span className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                03 · Bot Studio
              </span>
              <h3 className="mt-1 text-xl font-bold text-white transition group-hover:text-[#D4AF37]">
                Custom Bot Building
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#E2D0D4]">
                Commission a custom MT4/MT5 Expert Advisor or indicator built
                from your exact rules with unencrypted MQL5 source code.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                Open Bot Studio
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Featured Strategies Grid */}
      <section className="border-b border-[#5A222C] bg-[#2B0A10] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                Verified Master Accounts
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
                Featured Systematic Strategies
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: "All Strategies", value: "ALL" },
                { label: "XAUUSD", value: "XAUUSD" },
                { label: "Multi Currency Basket", value: "Multi Currency Basket" },
              ].map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setMarketFilter(tab.value)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                    marketFilter === tab.value
                      ? "bg-[#D4AF37] text-[#2B0A10]"
                      : "border border-[#5A222C] bg-[#3A1118] text-[#E2D0D4] hover:border-[#D4AF37]/50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredStrategies.map((strategy) => (
              <div
                key={strategy.id}
                className="flex flex-col justify-between rounded-xl border border-[#5A222C] bg-[#3A1118] p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#D4AF37]">
                      {strategy.market}
                    </span>
                    <span className="rounded border border-[#5A222C] bg-[#2B0A10] px-2.5 py-0.5 text-[11px] font-medium text-[#E2D0D4]">
                      {strategy.riskProfile}
                    </span>
                  </div>
                  <Link href={`/strategies/${strategy.slug}`} className="block">
                    <h3 className="mt-3 text-xl font-bold text-white transition hover:text-[#D4AF37]">
                      {strategy.name}
                    </h3>
                  </Link>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
                    {strategy.gain30d}{" "}
                    <span className="text-xs font-normal text-[#E2D0D4]">
                      30-Day Gain
                    </span>
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#E2D0D4]">
                    {strategy.description}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-[#5A222C] bg-[#2B0A10] p-3.5 text-xs">
                    <div>
                      <p className="text-[11px] text-[#E2D0D4]">Max DD</p>
                      <p className="mt-0.5 font-mono font-semibold text-white">
                        {strategy.maxDD}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#E2D0D4]">Win Rate</p>
                      <p className="mt-0.5 font-mono font-semibold text-white">
                        {strategy.winRate}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#E2D0D4]">Min Deposit</p>
                      <p className="mt-0.5 font-mono font-semibold text-white">
                        {strategy.minDeposit}
                      </p>
                    </div>
                    {strategy.maxHardStop && (
                      <div>
                        <p className="text-[11px] text-[#E2D0D4]">
                          Max Hard Stop
                        </p>
                        <p className="mt-0.5 font-mono font-semibold text-[#D4AF37]">
                          {strategy.maxHardStop}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <Link
                  href={`/strategies/${strategy.slug}`}
                  className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#2B0A10] transition hover:bg-[#E5C158]"
                >
                  Copy Strategy
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Value / Benefits Section */}
      <section className="border-b border-[#5A222C] bg-[#2B0A10] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              Why Flagshiptrader
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Trading that works around your life. Not the other way around.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-[#5A222C] bg-[#3A1118] p-6">
              <ShieldCheck className="h-6 w-6 text-[#D4AF37]" />
              <h3 className="mt-4 text-lg font-bold text-white">
                Your Money Stays in Your Broker
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E2D0D4]">
                Direct MT4/MT5 trade mirroring with zero withdrawal or transfer
                permissions. You retain full custody of your capital at all
                times.
              </p>
            </div>

            <div className="rounded-xl border border-[#5A222C] bg-[#3A1118] p-6">
              <Server className="h-6 w-6 text-[#D4AF37]" />
              <h3 className="mt-4 text-lg font-bold text-white">
                $8/mo Dedicated VPS Hosting
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E2D0D4]">
                Flat $8/month per connected MT5 terminal with no separate 30-day
                platform access fee. Continuous low-latency execution without
                leaving your PC on.
              </p>
            </div>

            <div className="rounded-xl border border-[#5A222C] bg-[#3A1118] p-6">
              <Lock className="h-6 w-6 text-[#D4AF37]" />
              <h3 className="mt-4 text-lg font-bold text-white">
                70/30 High-Water Mark Protection
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#E2D0D4]">
                Keep 70% of net realized profits. The 30% EOD share settles from
                your $20/$500 prepaid credit buffer only on new highs—and
                zero-buffer safe pause stops new cycles only once any open
                position sequence closes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Automation Pipeline Steps */}
      <section className="border-b border-[#5A222C] bg-[#2B0A10] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              From Your Rules to a Deployed EA
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Turn Your XAUUSD &amp; Forex Strategy Into a Custom MT5 Bot.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Strategy Submission",
                desc: "Share your entry rules, indicators, confirmations, and risk parameters.",
              },
              {
                step: "02",
                title: "Technical Analysis",
                desc: "We review mathematical conditions, resolve edge cases, and author a technical spec.",
              },
              {
                step: "03",
                title: "Development & Testing",
                desc: "Custom EA programmed in MQL5 and verified against tick-level historical data.",
              },
              {
                step: "04",
                title: "Delivery & Support",
                desc: "Compiled EA, unencrypted MQL5 source code, parameter guide, and 14-day warranty.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[#5A222C] bg-[#3A1118] p-6"
              >
                <span className="font-mono text-sm font-bold text-[#D4AF37]">
                  {item.step}.
                </span>
                <h3 className="mt-2 text-lg font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#E2D0D4]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#5A222C] bg-[#3A1118] p-6">
            <div className="flex items-center gap-3">
              <Cpu className="h-6 w-6 text-[#D4AF37]" />
              <p className="text-sm font-semibold text-white">
                Have a Strategy in Mind? Let&apos;s Evaluate Its Feasibility.
              </p>
            </div>
            <Link
              href="/automation-lab"
              className="inline-flex items-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#2B0A10] transition hover:bg-[#E5C158]"
            >
              Open Automation Lab
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. FAQ Accordion */}
      <section className="border-b border-[#5A222C] bg-[#2B0A10] py-16 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              Clarity &amp; Governance
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-[#5A222C] bg-[#3A1118]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#D4AF37] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#5A222C] px-5 py-4 text-sm leading-relaxed text-[#E2D0D4]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. CTA Banner */}
      <section className="bg-[#2B0A10] py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#3A1118] p-8 text-center sm:p-12">
            <TrendingUp className="mx-auto h-8 w-8 text-[#D4AF37]" />
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white">
              Start copytrading on XAUUSD &amp; Forex today
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#E2D0D4]">
              Connect your MT4/MT5 account in minutes, keep full broker custody,
              and pay performance fees only when your equity reaches new highs.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/strategies"
                className="inline-flex items-center gap-2 rounded-md bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#2B0A10] transition hover:bg-[#E5C158]"
              >
                Explore Strategies
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/portal"
                className="inline-flex items-center gap-2 rounded-md border border-[#5A222C] bg-[#2B0A10] px-5 py-3 text-sm font-semibold text-white transition hover:border-[#D4AF37]/60"
              >
                Client Portal Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
