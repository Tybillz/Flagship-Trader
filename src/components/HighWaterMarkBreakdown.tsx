interface LedgerRow {
  day: string;
  realized: string;
  net: string;
  priorHwm: string;
  deduction: string;
  newHwm: string;
  note: string;
  isLoss?: boolean;
}

const LEDGER_ROWS: LedgerRow[] = [
  {
    day: "Day 1",
    realized: "+$100.00",
    net: "+$100.00",
    priorHwm: "$0.00",
    deduction: "$30.00",
    newHwm: "$100.00",
    note: "New peak; 30% settled from buffer.",
  },
  {
    day: "Day 2",
    realized: "-$60.00",
    net: "+$40.00",
    priorHwm: "$100.00",
    deduction: "$0.00",
    newHwm: "$100.00",
    note: "Drawdown below peak; zero deduction.",
    isLoss: true,
  },
  {
    day: "Day 3",
    realized: "+$30.00",
    net: "+$70.00",
    priorHwm: "$100.00",
    deduction: "$0.00",
    newHwm: "$100.00",
    note: "Recovery still under prior peak; zero deduction.",
  },
  {
    day: "Day 4",
    realized: "+$80.00",
    net: "+$150.00",
    priorHwm: "$100.00",
    deduction: "$15.00",
    newHwm: "$150.00",
    note: "Only the $50 above prior peak is billed.",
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
            End-of-Day 70/30 Settlement Ledger
          </h2>
        </div>
        <span className="rounded-md border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-medium text-slate-600">
          Illustrative Daily Ledger (Sample Only)
        </span>
      </div>

      {/* Mobile stacked cards (no horizontal overflow) */}
      <div className="mt-6 space-y-3 md:hidden">
        {LEDGER_ROWS.map((row) => (
          <div
            key={row.day}
            className="rounded-lg border border-[#E5E7EB] bg-white p-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
              <span className="font-semibold text-slate-900">{row.day}</span>
              <span
                className={`font-mono font-semibold ${
                  row.isLoss ? "text-red-700" : "text-emerald-700"
                }`}
              >
                Realized: {row.realized}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <div>
                <p className="text-slate-500">Net P&amp;L</p>
                <p className="font-mono font-medium text-slate-900">
                  {row.net}
                </p>
              </div>
              <div>
                <p className="text-slate-500">30% EOD Deduction</p>
                <p className="font-mono font-semibold text-[#B8860B]">
                  {row.deduction}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Prior → New HWM</p>
                <p className="font-mono font-medium text-slate-900">
                  {row.priorHwm} → {row.newHwm}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">{row.note}</p>
          </div>
        ))}
        <div className="rounded-lg border border-[#D4AF37]/40 bg-amber-50/50 p-4 text-xs">
          <div className="flex items-center justify-between font-semibold text-slate-900">
            <span>Net Realized: +$150.00</span>
            <span className="font-mono text-[#B8860B]">
              Total Deductions: $45.00
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-600">
            Client Keeps $105.00 (70%).
          </p>
        </div>
      </div>

      {/* Desktop table */}
      <div className="mt-6 hidden overflow-hidden rounded-lg border border-[#E5E7EB] bg-white md:block">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3">Day</th>
              <th className="px-4 py-3">Realized</th>
              <th className="px-4 py-3">Net P&amp;L</th>
              <th className="px-4 py-3">Prior HWM</th>
              <th className="px-4 py-3">30% EOD Deduction</th>
              <th className="px-4 py-3">New HWM</th>
              <th className="px-4 py-3">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {LEDGER_ROWS.map((row) => (
              <tr key={row.day} className="hover:bg-[#FAFAFA]/60">
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {row.day}
                </td>
                <td
                  className={`px-4 py-3 font-mono font-semibold ${
                    row.isLoss ? "text-red-700" : "text-emerald-700"
                  }`}
                >
                  {row.realized}
                </td>
                <td className="px-4 py-3 font-mono text-slate-900">
                  {row.net}
                </td>
                <td className="px-4 py-3 font-mono text-slate-700">
                  {row.priorHwm}
                </td>
                <td className="px-4 py-3 font-mono font-semibold text-[#B8860B]">
                  {row.deduction}
                </td>
                <td className="px-4 py-3 font-mono text-slate-900">
                  {row.newHwm}
                </td>
                <td className="px-4 py-3 text-slate-600">{row.note}</td>
              </tr>
            ))}
            <tr className="bg-amber-50/50 font-semibold">
              <td className="px-4 py-3 text-slate-900">Summary</td>
              <td className="px-4 py-3 font-mono text-slate-600">—</td>
              <td className="px-4 py-3 font-mono text-emerald-700">+$150.00</td>
              <td className="px-4 py-3 font-mono text-slate-600">—</td>
              <td className="px-4 py-3 font-mono text-[#B8860B]">$45.00</td>
              <td className="px-4 py-3 font-mono text-slate-900">$150.00</td>
              <td className="px-4 py-3 text-slate-700">
                Client Keeps $105.00 (70%).
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
