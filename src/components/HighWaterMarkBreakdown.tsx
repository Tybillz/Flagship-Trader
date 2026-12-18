interface HwmPeriod {
  period: string;
  startEquity: string;
  endEquity: string;
  hwmBefore: string;
  newProfitAboveHwm: string;
  performanceFee: string;
  hwmAfter: string;
  note: string;
}

const HWM_EXAMPLE_PERIODS: HwmPeriod[] = [
  {
    period: "Cycle 1",
    startEquity: "$2,000",
    endEquity: "$2,400",
    hwmBefore: "$2,000",
    newProfitAboveHwm: "+$400",
    performanceFee: "$120 (30%)",
    hwmAfter: "$2,400",
    note: "New peak reached; fee applies only to +$400 gain.",
  },
  {
    period: "Cycle 2",
    startEquity: "$2,400",
    endEquity: "$2,150",
    hwmBefore: "$2,400",
    newProfitAboveHwm: "$0",
    performanceFee: "$0",
    hwmAfter: "$2,400",
    note: "Drawdown cycle; no performance fee charged.",
  },
  {
    period: "Cycle 3",
    startEquity: "$2,150",
    endEquity: "$2,650",
    hwmBefore: "$2,400",
    newProfitAboveHwm: "+$250",
    performanceFee: "$75 (30%)",
    hwmAfter: "$2,650",
    note: "Recovery to $2,400 is fee-free; fee applies only to +$250 above HWM.",
  },
];

export default function HighWaterMarkBreakdown() {
  return (
    <section className="mt-14 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center rounded-full border border-[#D4AF37]/40 bg-amber-50 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#B8860B]">
            High-Water Mark Accounting
          </span>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Billing &amp; High-Water Mark Breakdown
          </h2>
        </div>
        <span className="rounded-md border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-medium text-slate-600">
          Illustrative example
        </span>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
            Direct Broker Custody
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Your capital remains in your own MT4/MT5 brokerage account at all
            times. Flagshiptrader never holds client deposits or withdrawals.
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
            30-Day Terminal Access
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Each active XAUUSD or Multi-Currency Forex copytrading subscription
            includes 30-day dedicated copier bridge routing to your terminal.
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
            70 / 30 HWM Split
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Performance fees (30%) are assessed only on net new equity above your
            all-time High-Water Mark—never on recovered drawdown.
          </p>
        </div>
      </div>

      {/* Mobile stacked cards (no horizontal overflow) */}
      <div className="mt-6 space-y-3 md:hidden">
        {HWM_EXAMPLE_PERIODS.map((row) => (
          <div
            key={row.period}
            className="rounded-lg border border-[#E5E7EB] bg-white p-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
              <span className="font-semibold text-slate-900">{row.period}</span>
              <span className="font-mono font-semibold text-[#B8860B]">
                Fee: {row.performanceFee}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <div>
                <p className="text-slate-500">Start / End Equity</p>
                <p className="font-mono font-medium text-slate-900">
                  {row.startEquity} → {row.endEquity}
                </p>
              </div>
              <div>
                <p className="text-slate-500">HWM Before / After</p>
                <p className="font-mono font-medium text-slate-900">
                  {row.hwmBefore} → {row.hwmAfter}
                </p>
              </div>
              <div>
                <p className="text-slate-500">New Profit &gt; HWM</p>
                <p className="font-mono font-medium text-emerald-700">
                  {row.newProfitAboveHwm}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">{row.note}</p>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="mt-6 hidden overflow-hidden rounded-lg border border-[#E5E7EB] bg-white md:block">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3">Period</th>
              <th className="px-4 py-3">Start Equity</th>
              <th className="px-4 py-3">End Equity</th>
              <th className="px-4 py-3">HWM Before</th>
              <th className="px-4 py-3">New Profit &gt; HWM</th>
              <th className="px-4 py-3">30% Fee</th>
              <th className="px-4 py-3">HWM After</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {HWM_EXAMPLE_PERIODS.map((row) => (
              <tr key={row.period} className="hover:bg-[#FAFAFA]/60">
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {row.period}
                </td>
                <td className="px-4 py-3 font-mono text-slate-700">
                  {row.startEquity}
                </td>
                <td className="px-4 py-3 font-mono text-slate-900">
                  {row.endEquity}
                </td>
                <td className="px-4 py-3 font-mono text-slate-700">
                  {row.hwmBefore}
                </td>
                <td className="px-4 py-3 font-mono font-medium text-emerald-700">
                  {row.newProfitAboveHwm}
                </td>
                <td className="px-4 py-3 font-mono font-semibold text-[#B8860B]">
                  {row.performanceFee}
                </td>
                <td className="px-4 py-3 font-mono text-slate-900">
                  {row.hwmAfter}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
