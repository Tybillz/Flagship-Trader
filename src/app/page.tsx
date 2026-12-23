"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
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

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const shield = STRATEGIES.find((s) => s.id === "gold-capital-shield");
  const accelerator = STRATEGIES.find(
    (s) => s.id === "gold-volatility-accelerator"
  );

  return (
    <div className="bg-blue-white text-navy">
      {/* 1. Hero Section — Navy */}
      <section className="border-b border-blue-border-dark bg-navy text-blue-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left-aligned headline */}
            <div className="lg:col-span-5">
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-blue-white sm:text-5xl lg:text-[3.25rem]">
                Algorithmic execution on XAUUSD, paid only on new highs.
              </h1>
              <p className="mt-6 max-w-lg text-base leading-relaxed text-blue-muted-dark">
                Mirror Flagshiptrader strategies inside your own MT4/MT5
                brokerage account. Your capital stays with your broker, paired
                with a flat $8/month VPS fee and a 70/30 High-Water Mark split.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/systems"
                  className="inline-flex items-center gap-2 rounded-md bg-blue-accent px-5 py-3 text-sm font-semibold text-blue-white transition-colors hover:bg-blue-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent-light"
                >
                  Browse systems
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/execution-flow"
                  className="inline-flex items-center gap-2 rounded-md border border-blue-border-dark-hover px-5 py-3 text-sm font-semibold text-blue-white transition-colors hover:border-blue-accent-light hover:text-blue-accent-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent-light"
                >
                  How execution works
                </Link>
              </div>
            </div>

            {/* Large SVG Equity Curve vs. Electric Blue High-Water Mark */}
            <div className="lg:col-span-7">
              <div className="rounded-lg border border-blue-border-dark bg-navy-deep p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 text-xs text-blue-muted-dark">
                  <span>Equity curve vs. High-Water Mark</span>
                  <span className="font-mono text-blue-accent-light">
                    70/30 fee zone above peak
                  </span>
                </div>

                <svg
                  viewBox="0 0 680 300"
                  className="h-auto w-full"
                  role="img"
                  aria-label="Illustrative equity curve crossing an electric blue high-water mark line, showing performance fees apply only above the previous peak."
                >
                  {/* Horizontal reference lines */}
                  <line
                    x1="28"
                    y1="250"
                    x2="652"
                    y2="250"
                    stroke="#1E2E54"
                    strokeWidth="1"
                  />
                  <line
                    x1="28"
                    y1="190"
                    x2="652"
                    y2="190"
                    stroke="#1E2E54"
                    strokeWidth="1"
                  />
                  <line
                    x1="28"
                    y1="130"
                    x2="652"
                    y2="130"
                    stroke="#1E2E54"
                    strokeWidth="1"
                  />
                  <line
                    x1="28"
                    y1="70"
                    x2="652"
                    y2="70"
                    stroke="#1E2E54"
                    strokeWidth="1"
                  />

                  {/* Shaded fee-eligible zone above prior HWM */}
                  <path
                    d="M 454 128 C 482 118, 505 88, 540 76 C 575 64, 608 58, 646 48 L 646 128 Z"
                    fill="#1F5BFF"
                    fillOpacity="0.2"
                    className="hwm-fade-in"
                  />

                  {/* Electric Blue High-Water Mark Line */}
                  <line
                    x1="204"
                    y1="128"
                    x2="652"
                    y2="128"
                    stroke="#1F5BFF"
                    strokeWidth="2.5"
                    strokeDasharray="6 5"
                  />

                  {/* Equity curve */}
                  <path
                    d="M 28 232 C 70 220, 102 195, 134 176 C 162 160, 182 138, 204 128 C 236 113, 256 168, 294 184 C 330 198, 358 172, 390 156 C 420 141, 434 134, 454 128 C 482 118, 505 88, 540 76 C 575 64, 608 58, 646 48"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hwm-curve-draw"
                  />

                  {/* Previous peak marker */}
                  <circle cx="204" cy="128" r="5" fill="#1F5BFF" stroke="#7DA2FF" strokeWidth="1.5" />
                  <circle cx="454" cy="128" r="5" fill="#1F5BFF" stroke="#7DA2FF" strokeWidth="1.5" className="hwm-fade-in" />

                  {/* Annotations */}
                  <text
                    x="204"
                    y="108"
                    textAnchor="middle"
                    fill="#7DA2FF"
                    fontSize="11"
                    fontFamily="var(--font-inter), sans-serif"
                    fontWeight="600"
                  >
                    Previous peak (HWM)
                  </text>

                  <text
                    x="328"
                    y="214"
                    textAnchor="middle"
                    fill="#B6C3E0"
                    fontSize="11"
                    fontFamily="var(--font-inter), sans-serif"
                  >
                    No fee during drawdown or recovery
                  </text>

                  <text
                    x="556"
                    y="108"
                    textAnchor="middle"
                    fill="#7DA2FF"
                    fontSize="11"
                    fontFamily="var(--font-inter), sans-serif"
                    fontWeight="600"
                    className="hwm-fade-in"
                  >
                    30% fee only here
                  </text>

                  <text
                    x="28"
                    y="276"
                    fill="#8FA2C9"
                    fontSize="10.5"
                    fontFamily="var(--font-jetbrains-mono), monospace"
                  >
                    Illustration, not actual results
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. How the Fee Works — White */}
      <section className="border-b border-blue-border-light bg-blue-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
                How the fee works
              </h2>
              <p className="mt-4 text-base leading-relaxed text-blue-muted-light">
                Costs are split between predictable terminal hosting and
                performance fees tied strictly to new realized equity highs.
              </p>
              <Link
                href="/pricing"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-accent-text transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent"
              >
                See full High-Water Mark breakdown
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="divide-y divide-blue-border-light border-y border-blue-border-light lg:col-span-7">
              <div className="grid gap-2 py-6 sm:grid-cols-12 sm:gap-6">
                <p className="font-mono text-2xl font-bold text-blue-accent-text sm:col-span-4">
                  $8 / mo
                </p>
                <div className="sm:col-span-8">
                  <h3 className="text-lg font-semibold text-navy">
                    Flat VPS hosting per MT5 terminal
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-blue-muted-light">
                    No separate 30-day platform access fee. Keeps your connected
                    terminal running continuously without leaving your computer
                    on.
                  </p>
                </div>
              </div>

              <div className="grid gap-2 py-6 sm:grid-cols-12 sm:gap-6">
                <p className="font-mono text-2xl font-bold text-blue-accent-text sm:col-span-4">
                  70 / 30
                </p>
                <div className="sm:col-span-8">
                  <h3 className="text-lg font-semibold text-navy">
                    High-Water Mark profit split
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-blue-muted-light">
                    You keep 70% of net realized profits. The 30% fee is settled
                    daily at end-of-day only when your account crosses above its
                    previous High-Water Mark.
                  </p>
                </div>
              </div>

              <div className="grid gap-2 py-6 sm:grid-cols-12 sm:gap-6">
                <p className="font-mono text-2xl font-bold text-blue-accent-text sm:col-span-4">
                  $20 / $500
                </p>
                <div className="sm:col-span-8">
                  <h3 className="text-lg font-semibold text-navy">
                    Prepaid credit buffer with safe pause
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-blue-muted-light">
                    Performance fees deduct from your prepaid buffer (minimum
                    $20 per $500 balance). If it hits $0.00, copying pauses new
                    cycles only once any open position sequence closes.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Side-by-Side Comparison — Soft Mist (#F5F7FB) */}
      <section className="border-b border-blue-border-light bg-blue-mist py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
              Compare the gold strategies
            </h2>
            <p className="mt-3 text-base text-blue-muted-light">
              Both systems trade XAUUSD inside your own MT4/MT5 broker account
              under the same 70/30 High-Water Mark structure.
            </p>
          </div>

          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-navy">
                  <th className="w-1/4 py-4 pr-6 font-semibold text-blue-muted-light">
                    Specification
                  </th>
                  <th className="w-[37.5%] py-4 pr-6 text-lg font-bold text-navy">
                    {shield?.name ?? "Gold Capital Shield"}
                  </th>
                  <th className="w-[37.5%] py-4 text-lg font-bold text-navy">
                    {accelerator?.name ?? "Gold Volatility Accelerator"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-border-light">
                <tr>
                  <td className="py-4 pr-6 font-medium text-blue-muted-light">
                    Overview
                  </td>
                  <td className="py-4 pr-6 leading-relaxed text-navy">
                    {shield?.description}
                  </td>
                  <td className="py-4 leading-relaxed text-navy">
                    {accelerator?.description}
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-6 font-medium text-blue-muted-light">
                    Market
                  </td>
                  <td className="py-4 pr-6 font-mono text-navy">
                    {shield?.market}
                  </td>
                  <td className="py-4 font-mono text-navy">
                    {accelerator?.market}
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-6 font-medium text-blue-muted-light">
                    Risk profile
                  </td>
                  <td className="py-4 pr-6 font-semibold text-blue-accent-text">
                    {shield?.riskProfile}
                  </td>
                  <td className="py-4 font-semibold text-blue-accent-text">
                    {accelerator?.riskProfile}
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-6 font-medium text-blue-muted-light">
                    Min deposit
                  </td>
                  <td className="py-4 pr-6 font-mono text-navy">
                    {shield?.minDeposit}
                  </td>
                  <td className="py-4 font-mono text-navy">
                    {accelerator?.minDeposit}
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-6 font-medium text-blue-muted-light">
                    Max drawdown (listed)
                  </td>
                  <td className="py-4 pr-6 font-mono text-navy">
                    {shield?.maxDD}
                  </td>
                  <td className="py-4 font-mono text-navy">
                    {accelerator?.maxDD}
                  </td>
                </tr>
                <tr>
                  <td className="py-4 pr-6" />
                  <td className="py-5 pr-6">
                    <Link
                      href={`/systems/${shield?.slug ?? "gold-capital-shield"}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-accent-text transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent"
                    >
                      View Gold Capital Shield
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </td>
                  <td className="py-5">
                    <Link
                      href={`/systems/${accelerator?.slug ?? "gold-volatility-accelerator"}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-accent-text transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent"
                    >
                      View Gold Volatility Accelerator
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-blue-muted-light">
            Listed drawdown parameters reflect the strategy
            specifications configured in Flagshiptrader. Past performance does
            not guarantee future results.
          </p>
        </div>
      </section>

      {/* 4. Software Store & Bot Studio — White */}
      <section className="border-b border-blue-border-light bg-blue-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <h2 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
                Software store
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-blue-muted-light">
                Prefer to run standalone tools without copytrading? The software
                catalog offers MT4/MT5 Expert Advisors and indicators with
                lifetime licenses or monthly rentals.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/software"
                  className="inline-flex items-center gap-2 rounded-md bg-navy px-5 py-3 text-sm font-semibold text-blue-white transition-colors hover:bg-navy-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent"
                >
                  Open software catalog
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="border-t border-blue-border-light pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <h3 className="text-xl font-bold text-navy">
                Custom Bot Studio
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-blue-muted-light">
                Have your own XAUUSD or Forex rules? We translate entry, exit,
                and risk logic into compiled MT4/MT5 Expert Advisors delivered
                with unencrypted MQL5 source code and a 14-day warranty.
              </p>
              <Link
                href="/bot-studio"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-accent-text transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent"
              >
                Explore Bot Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FAQ Accordion — Soft Mist (#F5F7FB) */}
      <section className="border-b border-blue-border-light bg-blue-mist py-16 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            Frequently asked questions
          </h2>

          <div className="mt-8 divide-y divide-blue-border-light border-y border-blue-border-light">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent"
                    aria-expanded={isOpen}
                  >
                    <span className="text-base font-semibold text-navy">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-blue-accent-text transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 text-sm leading-relaxed text-blue-muted-light">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Risk Disclosure — White */}
      <section className="bg-blue-white py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="border-l-2 border-blue-accent pl-5">
            <h2 className="text-base font-semibold text-navy">
              Risk disclosure
            </h2>
            <p className="mt-2 max-w-4xl text-sm leading-relaxed text-blue-muted-light">
              Trading leveraged derivatives including XAUUSD and foreign
              exchange carries a high level of risk and may not be suitable for
              all investors. You can lose some or all of your invested capital.
              Past performance, configured strategy parameters, and illustrative
              diagrams do not guarantee future results. Flagshiptrader never
              holds client deposits and has no withdrawal or transfer
              permissions; your funds remain in your own brokerage account.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
