import Link from "next/link";
import { Lock, ArrowLeftRight, BarChart3 } from "lucide-react";

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
          Architecture &amp; Alignment
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          How Flagshiptrader Works
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Designed around institutional capital isolation and strict
          High-Water Mark fee alignment.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
          <Lock className="h-6 w-6 text-[#B8860B]" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            1. Direct-Broker Capital Isolation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            You never deposit funds with Flagshiptrader. Your capital remains
            inside your own regulated brokerage account with full withdrawal
            control at all times.
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
          <ArrowLeftRight className="h-6 w-6 text-[#B8860B]" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            2. Real-Time Trade Mirroring
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Approved strategies execute orders proportionally to your account
            equity with automated lot-size scaling and drawdown circuit
            breakers.
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
          <BarChart3 className="h-6 w-6 text-[#B8860B]" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            3. High-Water Mark 70/30 Split
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            You retain <span className="font-mono font-semibold">70%</span> of
            net new profits. If a drawdown occurs, zero performance fee is
            charged until your equity surpasses its previous peak.
          </p>
        </div>
      </div>

      <div className="mt-12 rounded-xl border border-[#E5E7EB] bg-white p-8">
        <h3 className="text-lg font-semibold text-slate-900">
          High-Water Mark Example
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
            <p className="text-xs text-slate-500">Month 1: +$2,000 Profit</p>
            <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
              Client: +$1,400 · Fee: $600
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
            <p className="text-xs text-slate-500">Month 2: -$500 Drawdown</p>
            <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
              Client: -$500 · Fee: $0
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
            <p className="text-xs text-slate-500">Month 3: +$1,500 Recovery</p>
            <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
              Fee only on $1,000 net new high ($300)
            </p>
          </div>
        </div>
        <div className="mt-6">
          <Link
            href="/pricing"
            className="text-sm font-medium text-[#B8860B] hover:underline"
          >
            Test your own numbers in the Profit Calculator →
          </Link>
        </div>
      </div>
    </div>
  );
}
