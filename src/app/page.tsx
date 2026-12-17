import Link from "next/link";
import { ArrowRight, ShieldCheck, TrendingUp, Cpu } from "lucide-react";
import { STRATEGIES } from "@/lib/data";

export default function HomePage() {
  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="border-b border-[#E5E7EB] bg-[#FAFAFA]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-white px-3 py-1 text-xs font-medium text-[#B8860B]">
              Institutional Algorithmic Execution
            </span>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Precision Copytrading &amp; Custom MT4/MT5 Engineering.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              Keep your capital in your own regulated broker account while
              mirroring disciplined synthetic and index algorithms—governed by a
              transparent{" "}
              <span className="font-mono font-semibold text-slate-900">
                70/30
              </span>{" "}
              High-Water Mark model.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/strategies"
                className="inline-flex items-center gap-2 rounded-md bg-[#B8860B] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#9A6F09]"
              >
                Explore Strategies
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/how-it-works"
                className="inline-flex items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-medium text-slate-800 transition hover:bg-[#FAFAFA]"
              >
                How Capital Isolation Works
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[#E5E7EB] sm:grid-cols-4 sm:divide-y-0">
          {[
            { label: "Capital Custody", value: "100% Client" },
            { label: "Profit Split", value: "70 / 30 HWM" },
            { label: "Avg. Max Drawdown", value: "4.5%" },
            { label: "Execution Latency", value: "< 18ms" },
          ].map((stat) => (
            <div key={stat.label} className="px-6 py-6">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {stat.label}
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-slate-900">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Strategies */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Featured Copytrading Strategies
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Verified live execution profiles with strict drawdown controls.
            </p>
          </div>
          <Link
            href="/strategies"
            className="text-sm font-medium text-[#B8860B] hover:underline"
          >
            View all strategies →
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {STRATEGIES.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#B8860B]">
                    {s.market}
                  </span>
                  <span className="rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-xs text-slate-600">
                    {s.riskProfile}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-slate-900">
                  {s.name}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{s.description}</p>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[#E5E7EB] pt-4">
                <div>
                  <p className="text-[11px] text-slate-500">30D Gain</p>
                  <p className="font-mono text-sm font-semibold text-emerald-700">
                    {s.gain30d}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Max DD</p>
                  <p className="font-mono text-sm font-semibold text-slate-900">
                    {s.maxDD}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Win Rate</p>
                  <p className="font-mono text-sm font-semibold text-slate-900">
                    {s.winRate}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* High-Water Mark Summary */}
      <section className="border-t border-[#E5E7EB] bg-[#FAFAFA]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
              <ShieldCheck className="h-6 w-6 text-[#B8860B]" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Direct-Broker Isolation
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Your funds never leave your broker. Flagshiptrader connects via
                read/trade execution permissions with zero withdrawal access.
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
              <TrendingUp className="h-6 w-6 text-[#B8860B]" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                70/30 High-Water Mark
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                You keep 70% of net new profits. Performance fees apply only
                when your account equity exceeds its previous peak.
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
              <Cpu className="h-6 w-6 text-[#B8860B]" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Bespoke Automation Lab
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Have a proprietary edge? Our quantitative engineers convert your
                discretionary rules into institutional MT4/MT5 software.
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#D4AF37]/40 bg-white p-8 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Ready to deploy institutional automation?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Model your returns with our interactive 70/30 High-Water Mark
                calculator.
              </p>
            </div>
            <Link
              href="/pricing"
              className="rounded-md bg-[#B8860B] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#9A6F09]"
            >
              Open Profit Calculator
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
