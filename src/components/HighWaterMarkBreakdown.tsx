interface LedgerRow {
  trade: string;
  runningPnl: string;
  priorPeak: string;
  accrual: string;
  peakAfter: string;
  summary: string;
  isLoss?: boolean;
}

const LEDGER_ROWS: LedgerRow[] = [
  {
    trade: "+$120.00",
    runningPnl: "+$120.00",
    priorPeak: "$0.00",
    accrual: "$30.00",
    peakAfter: "$120.00",
    summary: "First equity ceiling; credit accrues on net gain.",
  },
  {
    trade: "-$70.00",
    runningPnl: "+$50.00",
    priorPeak: "$120.00",
    accrual: "$0.00",
    peakAfter: "$120.00",
    summary: "Pullback below ceiling; no accrual.",
    isLoss: true,
  },
  {
    trade: "+$35.00",
    runningPnl: "+$85.00",
    priorPeak: "$120.00",
    accrual: "$0.00",
    peakAfter: "$120.00",
    summary: "Partial recovery; still under prior ceiling.",
  },
  {
    trade: "+$95.00",
    runningPnl: "+$180.00",
    priorPeak: "$120.00",
    accrual: "$15.00",
    peakAfter: "$180.00",
    summary: "Clears prior peak by $60; fee applies only to the excess.",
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
            Performance Credit &amp; Equity Ceiling
          </h2>
        </div>
        <span className="rounded-md border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-medium text-slate-600">
          Illustrative Ledger (Sample Only)
        </span>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
            Direct Broker Custody
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Your capital stays in your own MT4/MT5 brokerage account. All
            deposits, margin, and withdrawals remain under your direct control.
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
            30-Day Terminal Routing
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Each active XAUUSD or Multi-Currency Forex copytrading subscription
            provides 30-day dedicated signal routing to your connected terminal.
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
            75 / 25 Ceiling Rule
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            A 25% performance credit is calculated solely on net realized gains
            that exceed your highest recorded equity ceiling.
          </p>
        </div>
      </div>

      {/* Mobile stacked cards (no horizontal overflow) */}
      <div className="mt-6 space-y-3 md:hidden">
        {LEDGER_ROWS.map((row, idx) => (
          <div
            key={idx}
            className="rounded-lg border border-[#E5E7EB] bg-white p-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
              <span
                className={`font-mono font-semibold ${
                  row.isLoss ? "text-red-700" : "text-emerald-700"
                }`}
              >
                Trade: {row.trade}
              </span>
              <span className="font-mono font-semibold text-[#B8860B]">
                Accrual: {row.accrual}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <div>
                <p className="text-slate-500">Running P&amp;L</p>
                <p className="font-mono font-medium text-slate-900">
                  {row.runningPnl}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Prior → Peak After</p>
                <p className="font-mono font-medium text-slate-900">
                  {row.priorPeak} → {row.peakAfter}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">{row.summary}</p>
          </div>
        ))}
        <div className="rounded-lg border border-[#D4AF37]/40 bg-amber-50/50 p-4 text-xs">
          <div className="flex items-center justify-between font-semibold text-slate-900">
            <span>Net Realized: +$180.00</span>
            <span className="font-mono text-[#B8860B]">Total Accrual: $45.00</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-600">
            Closing Peak $180.00 · Client retains 75% ($135.00 net of accrual).
          </p>
        </div>
      </div>

      {/* Desktop table */}
      <div className="mt-6 hidden overflow-hidden rounded-lg border border-[#E5E7EB] bg-white md:block">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3">Trade</th>
              <th className="px-4 py-3">Running P&amp;L</th>
              <th className="px-4 py-3">Prior Peak</th>
              <th className="px-4 py-3">Accrual</th>
              <th className="px-4 py-3">Peak After</th>
              <th className="px-4 py-3">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {LEDGER_ROWS.map((row, idx) => (
              <tr key={idx} className="hover:bg-[#FAFAFA]/60">
                <td
                  className={`px-4 py-3 font-mono font-semibold ${
                    row.isLoss ? "text-red-700" : "text-emerald-700"
                  }`}
                >
                  {row.trade}
                </td>
                <td className="px-4 py-3 font-mono text-slate-900">
                  {row.runningPnl}
                </td>
                <td className="px-4 py-3 font-mono text-slate-700">
                  {row.priorPeak}
                </td>
                <td className="px-4 py-3 font-mono font-semibold text-[#B8860B]">
                  {row.accrual}
                </td>
                <td className="px-4 py-3 font-mono text-slate-900">
                  {row.peakAfter}
                </td>
                <td className="px-4 py-3 text-slate-600">{row.summary}</td>
              </tr>
            ))}
            <tr className="bg-amber-50/50 font-semibold">
              <td className="px-4 py-3 text-slate-900">Net Realized</td>
              <td className="px-4 py-3 font-mono text-emerald-700">+$180.00</td>
              <td className="px-4 py-3 font-mono text-slate-600">—</td>
              <td className="px-4 py-3 font-mono text-[#B8860B]">$45.00</td>
              <td className="px-4 py-3 font-mono text-slate-900">$180.00</td>
              <td className="px-4 py-3 text-slate-700">
                Client retains 75% ($135.00 net of accrual).
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
