import Link from "next/link";

export default function CopytradingBillingCards() {
  return (
    <section className="mt-14">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
          Copytrading Structure
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Monthly VPS Hosting &amp; 70/30 High-Water Mark Share
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Transparent billing for XAUUSD and Multi-Currency Forex copytrading
          with direct MT4/MT5 broker custody.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Left Card: Monthly VPS Hosting */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
                Monthly VPS Hosting
              </span>
              <span className="rounded border border-[#D4AF37]/40 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B8860B]">
                $8 / month
              </span>
            </div>
            <h3 className="mt-3 text-xl font-semibold text-slate-900">
              Dedicated MT5 Terminal Hosting
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              A flat $8/month fee per connected MT5 terminal covers continuous
              low-latency execution routing. There is no separate 30-day
              platform access fee.
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-[#E5E7EB] pt-4 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">No Platform Access Fee:</strong>{" "}
                  Your $8/month hosting covers full terminal connectivity with no
                  additional 30-day access surcharge.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Separate Billing:</strong>{" "}
                  Monthly VPS hosting is billed independently from your prepaid
                  performance credit buffer.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Non-Refundable:</strong>{" "}
                  Once your terminal is provisioned and active, the monthly
                  hosting fee is non-refundable.
                </span>
              </li>
            </ul>
          </div>

          <Link
            href="/strategies"
            className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-[#B8860B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#9A6F09]"
          >
            Select a Strategy
          </Link>
        </div>

        {/* Right Card: 70/30 High-Water Mark Profit Share */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
                70/30 High-Water Mark
              </span>
              <span className="rounded border border-[#D4AF37]/40 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-[#B8860B]">
                End-of-Day Settlement
              </span>
            </div>
            <h3 className="mt-3 text-xl font-semibold text-slate-900">
              Prepaid Credit Buffer &amp; Profit Share
            </h3>

            {/* Top Metric Bar */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] text-center">
              <div className="p-3">
                <p className="text-[11px] text-slate-500">Client Keeps</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                  70%
                </p>
              </div>
              <div className="p-3">
                <p className="text-[11px] text-slate-500">EOD Share</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-[#B8860B]">
                  30%
                </p>
              </div>
              <div className="p-3">
                <p className="text-[11px] text-slate-500">Min. Buffer</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                  $20 / $500
                </p>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 border-t border-[#E5E7EB] pt-4 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Daily HWM Settlement:</strong>{" "}
                  30% is settled daily at end-of-day strictly from your prepaid
                  credit buffer when net realized P&amp;L clears your High-Water
                  Mark.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Credit Buffer Rule:</strong>{" "}
                  Minimum $20 prepaid credit buffer per $500 of trading account
                  balance (e.g., $40 for $1,000, $80 for $2,000).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">
                    Zero-Buffer Safe Pause:
                  </strong>{" "}
                  When the buffer reaches $0.00, copying automatically transitions
                  to PAUSED until refilled. Pausing stops new trading cycles
                  only once any currently open martingale/grid basket closes.
                </span>
              </li>
            </ul>
          </div>

          <Link
            href="/portal"
            className="mt-6 inline-flex w-full items-center justify-center rounded-md border border-[#B8860B] bg-white px-4 py-2.5 text-sm font-medium text-[#B8860B] transition hover:bg-amber-50"
          >
            Manage in Client Portal
          </Link>
        </div>
      </div>
    </section>
  );
}
