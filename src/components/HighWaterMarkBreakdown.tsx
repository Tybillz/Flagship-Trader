import { DataTable } from "@/components/ui/Table";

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
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#9A6F09]">
            High-Water Mark Accounting
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0D0F14] sm:text-3xl">
            End-of-Day 70/30 Settlement Ledger
          </h2>
        </div>
        <span className="rounded border border-[#C9C1B0] px-3 py-1 text-xs font-medium text-[#525763]">
          Illustrative Daily Ledger (Sample Only)
        </span>
      </div>

      {/* Mobile stacked rows */}
      <div className="mt-6 divide-y divide-[#E6E0D3] border-y border-[#E6E0D3] md:hidden">
        {LEDGER_ROWS.map((row) => (
          <div key={row.day} className="py-4 text-xs">
            <div className="flex items-center justify-between pb-2">
              <span className="font-semibold text-[#0D0F14]">{row.day}</span>
              <span
                className={`font-mono font-semibold ${
                  row.isLoss ? "text-red-700" : "text-emerald-800"
                }`}
              >
                Realized: {row.realized}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-[#525763]">Net P&amp;L</p>
                <p className="font-mono font-medium text-[#0D0F14]">
                  {row.net}
                </p>
              </div>
              <div>
                <p className="text-[#525763]">30% EOD Deduction</p>
                <p className="font-mono font-semibold text-[#9A6F09]">
                  {row.deduction}
                </p>
              </div>
              <div>
                <p className="text-[#525763]">Prior → New HWM</p>
                <p className="font-mono font-medium text-[#0D0F14]">
                  {row.priorHwm} → {row.newHwm}
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-[#525763]">{row.note}</p>
          </div>
        ))}
        <div className="py-4 text-xs">
          <div className="flex items-center justify-between font-semibold text-[#0D0F14]">
            <span>Net Realized: +$150.00</span>
            <span className="font-mono text-[#9A6F09]">
              Total Deductions: $45.00
            </span>
          </div>
          <p className="mt-1 text-xs text-[#525763]">
            Client Keeps $105.00 (70%).
          </p>
        </div>
      </div>

      {/* Desktop table */}
      <div className="mt-6 hidden md:block">
        <DataTable minWidth="680px">
          <thead>
            <tr className="border-b-2 border-[#0D0F14] text-xs font-semibold text-[#0D0F14]">
              <th className="py-3 pr-4">Day</th>
              <th className="py-3 pr-4">Realized</th>
              <th className="py-3 pr-4">Net P&amp;L</th>
              <th className="py-3 pr-4">Prior HWM</th>
              <th className="py-3 pr-4">30% EOD Deduction</th>
              <th className="py-3 pr-4">New HWM</th>
              <th className="py-3">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6E0D3] text-xs">
            {LEDGER_ROWS.map((row) => (
              <tr key={row.day}>
                <td className="py-3.5 pr-4 font-semibold text-[#0D0F14]">
                  {row.day}
                </td>
                <td
                  className={`py-3.5 pr-4 font-mono font-semibold ${
                    row.isLoss ? "text-red-700" : "text-emerald-800"
                  }`}
                >
                  {row.realized}
                </td>
                <td className="py-3.5 pr-4 font-mono text-[#0D0F14]">
                  {row.net}
                </td>
                <td className="py-3.5 pr-4 font-mono text-[#525763]">
                  {row.priorHwm}
                </td>
                <td className="py-3.5 pr-4 font-mono font-semibold text-[#9A6F09]">
                  {row.deduction}
                </td>
                <td className="py-3.5 pr-4 font-mono text-[#0D0F14]">
                  {row.newHwm}
                </td>
                <td className="py-3.5 text-[#525763]">{row.note}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-[#0D0F14] font-semibold">
              <td className="py-3.5 pr-4 text-[#0D0F14]">Summary</td>
              <td className="py-3.5 pr-4 font-mono text-[#525763]">—</td>
              <td className="py-3.5 pr-4 font-mono text-emerald-800">
                +$150.00
              </td>
              <td className="py-3.5 pr-4 font-mono text-[#525763]">—</td>
              <td className="py-3.5 pr-4 font-mono text-[#9A6F09]">$45.00</td>
              <td className="py-3.5 pr-4 font-mono text-[#0D0F14]">$150.00</td>
              <td className="py-3.5 text-[#0D0F14]">
                Client Keeps $105.00 (70%).
              </td>
            </tr>
          </tbody>
        </DataTable>
      </div>
    </section>
  );
}
