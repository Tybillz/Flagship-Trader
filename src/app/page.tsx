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
    a: "Yes. Visit our Software catalog to purchase lifetime licenses or monthly rentals for standalone MT4/MT5 Expert Advisors and indicators.",
  },
  {
    q: "Can you convert my custom manual trading strategy into an automated bot?",
    a: "Yes. Through our Bot Studio, our quantitative engineers convert your exact entry, exit, and risk rules into compiled MT4/MT5 Expert Advisors with unencrypted MQL5 source code.",
  },
  {
    q: "How do I manage or disconnect my subscription?",
    a: "You can pause, resume, or permanently disconnect any copytrading subscription directly from your Member Area at any time.",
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
    <div className="bg-[#fbfbfb] text-[#0e101c]">
      {/* 1. Hero Section (Two-column split) */}
      <section
        className="relative overflow-hidden border-b border-white/10"
        style={{
          background:
            "radial-gradient(circle at 82% 28%, rgba(212, 175, 55, 0.14), transparent 45%), linear-gradient(135deg, #2b0f14 0%, #1c1018 48%, #0f111a 100%)",
        }}
      >
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Column */}
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#3b82f6]/40 bg-[#0a1438] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#00cfff]">
                Algorithmic MT4 &amp; MT5 Execution
              </span>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Execute Your Edge.{" "}
                <span className="text-[#00cfff]">Automatically.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#94a3b8] sm:text-lg">
                Precision trade automation built for{" "}
                <strong className="text-white">XAUUSD</strong> and{" "}
                <strong className="text-white">major Forex pairs</strong>. Your
                funds stay 100% inside your personal broker account, billed under
                a clear{" "}
                <span className="font-mono font-semibold text-[#00cfff]">
                  70/30
                </span>{" "}
                High-Water Mark split.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/systems"
                  className="inline-flex items-center gap-2 rounded-md bg-[#0055ff] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,85,255,0.32)] transition hover:bg-[#0044cc]"
                >
                  Browse Systems
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/bot-studio"
                  className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#0b122e]/75 px-5 py-3 text-sm font-semibold text-white transition hover:border-[#3b82f6]"
                >
                  Build a Custom Bot
                </Link>
                <Link
                  href="/execution-flow"
                  className="inline-flex items-center gap-2 rounded-md px-4 py-3 text-sm font-medium text-[#94a3b8] transition hover:text-white"
                >
                  See the Process
                </Link>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 backdrop-blur-md">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#00cfff]">
                    Fund Safety
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#e2e8f0]">
                    Broker-Held Funds
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 backdrop-blur-md">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#00cfff]">
                    Fee Model
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#e2e8f0]">
                    70/30 High-Water Mark
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 backdrop-blur-md">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#00cfff]">
                    VPS Hosting
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#e2e8f0]">
                    $8/mo per MT5 Terminal
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Floating Terminal Card with Static Portrait */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-2xl backdrop-blur-md">
                <div className="relative h-72 w-full overflow-hidden sm:h-80">
                  <img
                    src="/hero-trader.jpg"
                    alt="Trader reviewing live market chart"
                    className="h-full w-full object-cover object-[center_28%]"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(10,20,56,0.04) 0%, rgba(10,20,56,0.18) 65%, rgba(10,20,56,0.94) 100%)",
                    }}
                  />
                </div>
                <div className="relative -mt-4 p-4 sm:p-5">
                  <div className="rounded-xl border border-white/12 bg-[#04091f]/95 p-5 shadow-xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00cfff]">
                      Connected MT5 Terminal
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      Client Brokerage Account
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3b82f6]/40 bg-[#0a1438] px-2.5 py-1 font-mono text-[11px] font-medium text-[#22c55e]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${snapshot ? "bg-[#22c55e]" : "bg-[#00cfff]"
                        }`}
                    />
                    {snapshot?.status ?? "ACTIVE"}
                  </span>
                </div>

                    <div className="mt-5 grid grid-cols-2 gap-4">
                      <div className="rounded-lg border border-white/10 bg-[#0a1438] p-4">
                        <p className="text-[11px] text-[#94a3b8]">
                          Master Account Equity
                        </p>
                        <p className="mt-1 font-mono text-lg font-bold text-white">
                          {snapshot ? formatUsd(Number(snapshot.equity_usd)) : "--"}
                        </p>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-[#0a1438] p-4">
                        <p className="text-[11px] text-[#94a3b8]">
                          Daily Session P&amp;L
                        </p>
                        <p
                          className={`mt-1 font-mono text-lg font-bold ${snapshot
                            ? Number(snapshot.daily_pnl_usd) >= 0
                              ? "text-[#22c55e]"
                              : "text-[#f43f5e]"
                            : "text-white"
                            }`}
                        >
                          {snapshot
                            ? formatSignedUsd(Number(snapshot.daily_pnl_usd))
                            : "--"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-lg border border-white/10 bg-[#0a1438] p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-white">
                            {snapshot?.strategy_name ??
                              "Gold Capital Shield (XAUUSD)"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#94a3b8]">
                            Auto-Replication Active · 1.0x Risk
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#00cfff]">
                          70/30 HWM
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 text-right font-mono text-[10px] text-[#64748b]">
                      {updatedDateLabel
                        ? `Updated daily · ${updatedDateLabel}`
                        : "Awaiting daily sync"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Trust Strip */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#94a3b8]">
            <span>
              Automated execution for{" "}
              <strong className="text-white">
                XAUUSD &amp; Major Forex Pairs
              </strong>
            </span>
            <span className="font-mono text-[#00cfff]">
              $8/mo VPS Hosting · 70/30 High-Water Mark · Full MQL5 Source Code
            </span>
          </div>
        </div>
      </section>

      {/* 1.5. Three Core Offerings (Custom Graphics) */}
      <section className="border-b border-[#cfd3e7] bg-[#fbfbfb] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
              Our Three Core Pillars
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0e101c]">
              Everything You Need to Trade Systematically
            </h2>
            <p className="mt-2 text-sm text-[#4a5068]">
              Choose hands-free copytrading, license proven MT4/MT5 software, or
              commission a bespoke bot built around your exact strategy rules.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {/* Pillar 1: Copytrading */}
            <Link
              href="/systems"
              className="group flex flex-col rounded-2xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6 transition hover:border-[#181a4a]/60"
            >
              <div className="flex h-36 items-center justify-center rounded-xl border border-[#cfd3e7] bg-[#fbfbfb] p-4">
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
                    stroke="#181a4a"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <path
                    d="M118 55L156 26"
                    stroke="#181a4a"
                    strokeWidth="1.75"
                    strokeOpacity="0.8"
                  />
                  <path
                    d="M118 55L156 84"
                    stroke="#181a4a"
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
                    stroke="#181a4a"
                    strokeWidth="2"
                  />
                  <path
                    d="M31 60L39 50L47 55L56 43"
                    stroke="#181a4a"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Hub dot */}
                  <circle cx="118" cy="55" r="7" fill="#181a4a" />
                  <circle
                    cx="118"
                    cy="55"
                    r="13"
                    stroke="#181a4a"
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
              <span className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#181a4a]">
                01 · Systems
              </span>
              <h3 className="mt-1 text-xl font-bold text-[#0e101c] transition group-hover:text-[#181a4a]">
                Managed Copytrading
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4a5068]">
                Mirror verified XAUUSD &amp; Forex master strategies directly in
                your own MT5 broker account under 70/30 High-Water Mark.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#181a4a]">
                Explore Systems
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>

            {/* Pillar 2: Products Selling / Rent */}
            <Link
              href="/software"
              className="group flex flex-col rounded-2xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6 transition hover:border-[#181a4a]/60"
            >
              <div className="flex h-36 items-center justify-center rounded-xl border border-[#cfd3e7] bg-[#fbfbfb] p-4">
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
                  <circle cx="48" cy="23" r="3" fill="#181a4a" />
                  <circle cx="60" cy="23" r="3" fill="#B8989D" fillOpacity="0.6" />
                  <circle cx="72" cy="23" r="3" fill="#B8989D" fillOpacity="0.6" />
                  {/* Candlesticks */}
                  <line x1="64" y1="48" x2="64" y2="82" stroke="#181a4a" strokeWidth="1.5" />
                  <rect x="59" y="57" width="10" height="16" rx="1.5" fill="#181a4a" />
                  <line x1="88" y1="42" x2="88" y2="76" stroke="#34D399" strokeWidth="1.5" />
                  <rect x="83" y="48" width="10" height="18" rx="1.5" fill="#34D399" />
                  <line x1="112" y1="50" x2="112" y2="84" stroke="#E5D3D6" strokeWidth="1.5" strokeOpacity="0.6" />
                  <rect x="107" y="58" width="10" height="14" rx="1.5" fill="#E5D3D6" fillOpacity="0.6" />
                  <line x1="136" y1="38" x2="136" y2="72" stroke="#181a4a" strokeWidth="1.5" />
                  <rect x="131" y="44" width="10" height="20" rx="1.5" fill="#181a4a" />
                  {/* License badge */}
                  <rect
                    x="154"
                    y="46"
                    width="24"
                    height="28"
                    rx="5"
                    fill="#2B0A10"
                    stroke="#181a4a"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M161 60L164.5 63.5L171 56.5"
                    stroke="#181a4a"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#181a4a]">
                02 · Software
              </span>
              <h3 className="mt-1 text-xl font-bold text-[#0e101c] transition group-hover:text-[#181a4a]">
                Products: Buy or Rent
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4a5068]">
                Purchase lifetime licenses or flexible monthly rentals for our
                standalone MT4/MT5 Expert Advisors and precision indicators.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#181a4a]">
                Browse Software
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>

            {/* Pillar 3: Custom Bot Building */}
            <Link
              href="/bot-studio"
              className="group flex flex-col rounded-2xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6 transition hover:border-[#181a4a]/60"
            >
              <div className="flex h-36 items-center justify-center rounded-xl border border-[#cfd3e7] bg-[#fbfbfb] p-4">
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
                    stroke="#181a4a"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M148 34L172 55L148 76"
                    stroke="#181a4a"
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
                    stroke="#181a4a"
                    strokeOpacity="0.28"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                  />
                </svg>
              </div>
              <span className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#181a4a]">
                03 · Bot Studio
              </span>
              <h3 className="mt-1 text-xl font-bold text-[#0e101c] transition group-hover:text-[#181a4a]">
                Custom Bot Building
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4a5068]">
                Commission a custom MT4/MT5 Expert Advisor or indicator built
                from your exact rules with unencrypted MQL5 source code.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#181a4a]">
                Open Bot Studio
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Featured Strategies Grid */}
      <section className="border-b border-[#cfd3e7] bg-[#fbfbfb] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
                Live Tracked Master Accounts
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0e101c]">
                Top Algorithmic Systems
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
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${marketFilter === tab.value
                    ? "bg-[#181a4a] text-white"
                    : "border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] text-[#4a5068] hover:border-[#181a4a]/50"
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
                className="flex flex-col justify-between rounded-xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#181a4a]">
                      {strategy.market}
                    </span>
                    <span className="rounded border border-[#cfd3e7] bg-[#fbfbfb] px-2.5 py-0.5 text-[11px] font-medium text-[#4a5068]">
                      {strategy.riskProfile}
                    </span>
                  </div>
                  <Link href={`/systems/${strategy.slug}`} className="block">
                    <h3 className="mt-3 text-xl font-bold text-[#0e101c] transition hover:text-[#181a4a]">
                      {strategy.name}
                    </h3>
                  </Link>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
                    {strategy.gain30d}{" "}
                    <span className="text-xs font-normal text-[#4a5068]">
                      30-Day Gain
                    </span>
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#4a5068]">
                    {strategy.description}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-[#cfd3e7] bg-[#fbfbfb] p-3.5 text-xs">
                    <div>
                      <p className="text-[11px] text-[#4a5068]">Max DD</p>
                      <p className="mt-0.5 font-mono font-semibold text-[#0e101c]">
                        {strategy.maxDD}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#4a5068]">Win Rate</p>
                      <p className="mt-0.5 font-mono font-semibold text-[#0e101c]">
                        {strategy.winRate}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#4a5068]">Min Deposit</p>
                      <p className="mt-0.5 font-mono font-semibold text-[#0e101c]">
                        {strategy.minDeposit}
                      </p>
                    </div>
                    {strategy.maxHardStop && (
                      <div>
                        <p className="text-[11px] text-[#4a5068]">
                          Max Hard Stop
                        </p>
                        <p className="mt-0.5 font-mono font-semibold text-[#181a4a]">
                          {strategy.maxHardStop}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <Link
                  href={`/systems/${strategy.slug}`}
                  className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-[#B8860B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#9A6F09]"
                >
                  Copy Strategy
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Value / Benefits Section */}
      <section className="border-b border-[#cfd3e7] bg-[#fbfbfb] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
              Why Flagshiptrader
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0e101c]">
              Trading that works around your life. Not the other way around.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6">
              <ShieldCheck className="h-6 w-6 text-[#181a4a]" />
              <h3 className="mt-4 text-lg font-bold text-[#0e101c]">
                Your Money Stays in Your Broker
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4a5068]">
                Direct MT4/MT5 trade mirroring with zero withdrawal or transfer
                permissions. You retain full custody of your capital at all
                times.
              </p>
            </div>

            <div className="rounded-xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6">
              <Server className="h-6 w-6 text-[#181a4a]" />
              <h3 className="mt-4 text-lg font-bold text-[#0e101c]">
                $8/mo Dedicated VPS Hosting
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4a5068]">
                Flat $8/month per connected MT5 terminal with no separate 30-day
                platform access fee. Continuous low-latency execution without
                leaving your PC on.
              </p>
            </div>

            <div className="rounded-xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6">
              <Lock className="h-6 w-6 text-[#181a4a]" />
              <h3 className="mt-4 text-lg font-bold text-[#0e101c]">
                70/30 High-Water Mark Protection
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4a5068]">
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
      <section className="border-b border-[#cfd3e7] bg-[#fbfbfb] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
              From Your Rules to a Deployed EA
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0e101c]">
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
                className="rounded-xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6"
              >
                <span className="font-mono text-sm font-bold text-[#181a4a]">
                  {item.step}.
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0e101c]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4a5068]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc] p-6">
            <div className="flex items-center gap-3">
              <Cpu className="h-6 w-6 text-[#181a4a]" />
              <p className="text-sm font-semibold text-[#0e101c]">
                Have a Strategy in Mind? Let&apos;s Evaluate Its Feasibility.
              </p>
            </div>
            <Link
              href="/bot-studio"
              className="inline-flex items-center gap-2 rounded-md bg-[#181a4a] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#232668]"
            >
              Open Bot Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. FAQ Accordion */}
      <section className="border-b border-[#cfd3e7] bg-[#fbfbfb] py-16 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
              Clarity &amp; Governance
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0e101c]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-[#c9a961]/30 bg-gradient-to-br from-[#faf6ee] via-[#f1e9d8] to-[#e5d7bc]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#0e101c]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#181a4a] transition-transform ${isOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#cfd3e7] px-5 py-4 text-sm leading-relaxed text-[#4a5068]">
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
      <section className="bg-[#fbfbfb] py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#181a4a]/40 bg-[#ebeef7] p-8 text-center sm:p-12">
            <TrendingUp className="mx-auto h-8 w-8 text-[#181a4a]" />
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#0e101c]">
              Start copytrading on XAUUSD &amp; Forex today
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#4a5068]">
              Connect your MT4/MT5 account in minutes, keep full broker custody,
              and pay performance fees only when your equity reaches new highs.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/systems"
                className="inline-flex items-center gap-2 rounded-md bg-[#181a4a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#232668]"
              >
                Explore Strategies
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/member-area"
                className="inline-flex items-center gap-2 rounded-md border border-[#cfd3e7] bg-[#fbfbfb] px-5 py-3 text-sm font-semibold text-[#0e101c] transition hover:border-[#181a4a]/60"
              >
                Member Area Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
