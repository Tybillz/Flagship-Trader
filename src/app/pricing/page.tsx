"use client";

import { useState } from "react";
import HighWaterMarkBreakdown from "@/components/HighWaterMarkBreakdown";
import CopytradingBillingCards from "@/components/CopytradingBillingCards";

export default function PricingPage() {
  const [capital, setCapital] = useState(5000);
  const [monthlyReturn, setMonthlyReturn] = useState(12);
  const [previousPeak, setPreviousPeak] = useState(5000);

  const grossProfit = (capital * monthlyReturn) / 100;
  const endingEquity = capital + grossProfit;
  const newHighProfit = Math.max(0, endingEquity - Math.max(capital, previousPeak));
  const performanceFee = newHighProfit * 0.3;
  const clientNetProfit = grossProfit - performanceFee;
  const clientEndingEquity = capital + clientNetProfit;

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
          Transparent Alignment
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          High-Water Mark 70/30 Calculator
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Model your net monthly returns. Performance fees (30%) apply strictly
          to net new profits above your previous High-Water Mark.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="space-y-6 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
          <div>
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-700">
                Starting Capital (USD)
              </label>
              <span className="font-mono font-semibold text-slate-900">
                ${capital.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={100000}
              step={500}
              value={capital}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCapital(val);
                if (previousPeak < val) setPreviousPeak(val);
              }}
              className="mt-2 w-full accent-[#B8860B]"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-700">
                Monthly Strategy Return (%)
              </label>
              <span className="font-mono font-semibold text-slate-900">
                {monthlyReturn}%
              </span>
            </div>
            <input
              type="range"
              min={-15}
              max={40}
              step={1}
              value={monthlyReturn}
              onChange={(e) => setMonthlyReturn(Number(e.target.value))}
              className="mt-2 w-full accent-[#B8860B]"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm">
              <label className="font-medium text-slate-700">
                Previous High-Water Mark (USD)
              </label>
              <span className="font-mono font-semibold text-slate-900">
                ${previousPeak.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={120000}
              step={500}
              value={previousPeak}
              onChange={(e) => setPreviousPeak(Number(e.target.value))}
              className="mt-2 w-full accent-[#B8860B]"
            />
            <p className="mt-1 text-xs text-slate-500">
              Set higher than starting capital to simulate recovery from a
              drawdown.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#D4AF37]/40 bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Monthly Settlement Breakdown
            </h2>
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <span className="text-sm text-slate-600">Gross Profit / Loss</span>
                <span className="font-mono text-base font-semibold text-slate-900">
                  {grossProfit >= 0 ? "+" : "-"}$
                  {Math.abs(grossProfit).toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <span className="text-sm text-slate-600">
                  Fee-Eligible New High Profit
                </span>
                <span className="font-mono text-base font-semibold text-slate-900">
                  $
                  {newHighProfit.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <span className="text-sm text-slate-600">
                  Performance Fee (30%)
                </span>
                <span className="font-mono text-base font-semibold text-[#B8860B]">
                  $
                  {performanceFee.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-semibold text-slate-900">
                  Your Net Profit (70%+)
                </span>
                <span className="font-mono text-xl font-semibold text-emerald-700">
                  {clientNetProfit >= 0 ? "+" : "-"}$
                  {Math.abs(clientNetProfit).toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
            <p className="text-xs text-slate-500">Projected Ending Equity</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900">
              $
              {clientEndingEquity.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </p>
          </div>
        </div>
      </div>

      <CopytradingBillingCards />

      <HighWaterMarkBreakdown />
    </div>
  );
}
