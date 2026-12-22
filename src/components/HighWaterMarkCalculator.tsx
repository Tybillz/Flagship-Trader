"use client";

import { useState } from "react";

export default function HighWaterMarkCalculator() {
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
    <section id="calculator" className="scroll-mt-24">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-[#9A6F09]">
          Transparent Alignment
        </p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0D0F14] sm:text-3xl">
          High-Water Mark 70/30 Calculator
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#525763]">
          Model your net monthly returns. Performance fees (30%) apply strictly
          to net new profits above your previous High-Water Mark.
        </p>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="space-y-6 border-t border-[#E6E0D3] pt-6">
          <div>
            <div className="flex justify-between text-sm">
              <label
                htmlFor="hwm-capital"
                className="font-medium text-[#0D0F14]"
              >
                Starting Capital (USD)
              </label>
              <span className="font-mono font-bold text-[#0D0F14]">
                ${capital.toLocaleString()}
              </span>
            </div>
            <input
              id="hwm-capital"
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
              className="mt-2 w-full accent-[#C59B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm">
              <label
                htmlFor="hwm-return"
                className="font-medium text-[#0D0F14]"
              >
                Monthly Strategy Return (%)
              </label>
              <span className="font-mono font-bold text-[#0D0F14]">
                {monthlyReturn}%
              </span>
            </div>
            <input
              id="hwm-return"
              type="range"
              min={-15}
              max={40}
              step={1}
              value={monthlyReturn}
              onChange={(e) => setMonthlyReturn(Number(e.target.value))}
              className="mt-2 w-full accent-[#C59B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm">
              <label htmlFor="hwm-peak" className="font-medium text-[#0D0F14]">
                Previous High-Water Mark (USD)
              </label>
              <span className="font-mono font-bold text-[#0D0F14]">
                ${previousPeak.toLocaleString()}
              </span>
            </div>
            <input
              id="hwm-peak"
              type="range"
              min={500}
              max={120000}
              step={500}
              value={previousPeak}
              onChange={(e) => setPreviousPeak(Number(e.target.value))}
              className="mt-2 w-full accent-[#C59B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
            />
            <p className="mt-1.5 text-xs text-[#525763]">
              Set higher than starting capital to simulate recovery from a
              drawdown.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-[#242833] bg-[#0D0F14] p-6 text-[#FFFDF8]">
          <div>
            <h3 className="text-lg font-bold text-[#FFFDF8]">
              Monthly Settlement Breakdown
            </h3>
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#242833] pb-3">
                <span className="text-sm text-[#A3A9B8]">Gross Profit / Loss</span>
                <span className="font-mono text-base font-semibold text-[#FFFDF8]">
                  {grossProfit >= 0 ? "+" : "-"}$
                  {Math.abs(grossProfit).toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#242833] pb-3">
                <span className="text-sm text-[#A3A9B8]">
                  Fee-Eligible New High Profit
                </span>
                <span className="font-mono text-base font-semibold text-[#FFFDF8]">
                  $
                  {newHighProfit.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#242833] pb-3">
                <span className="text-sm text-[#A3A9B8]">
                  Performance Fee (30%)
                </span>
                <span className="font-mono text-base font-semibold text-[#C59B27]">
                  $
                  {performanceFee.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-sm font-semibold text-[#FFFDF8]">
                  Your Net Profit (70%+)
                </span>
                <span className="font-mono text-xl font-bold text-[#C59B27]">
                  {clientNetProfit >= 0 ? "+" : "-"}$
                  {Math.abs(clientNetProfit).toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-[#242833] pt-4">
            <p className="text-xs text-[#A3A9B8]">Projected Ending Equity</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#FFFDF8]">
              $
              {clientEndingEquity.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
