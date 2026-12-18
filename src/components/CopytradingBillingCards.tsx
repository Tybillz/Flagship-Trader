import Link from "next/link";

export default function CopytradingBillingCards() {
  return (
    <section className="mt-14">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
          Copytrading Structure
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Two-Part Execution &amp; Performance Billing
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Transparent billing for XAUUSD and Multi-Currency Forex copytrading
          with direct MT4/MT5 broker custody.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Left Card: 30-Day Execution Access */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
                30-Day Execution Access
              </span>
              <span className="rounded border border-[#D4AF37]/40 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-[#B8860B]">
                Flat Access Fee
              </span>
            </div>
            <h3 className="mt-3 text-xl font-semibold text-slate-900">
              Dedicated Terminal &amp; Bridge Routing
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Covers continuous low-latency signal routing and position
              synchronization between Flagshiptrader strategies and your
              connected MT4/MT5 account for 30 calendar days.
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-[#E5E7EB] pt-4 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Renewal Notice:</strong>{" "}
                  Reminders are issued 5 days before each 30-day cycle expires
                  so you can renew or pause without interruption.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Separate Accounting:</strong>{" "}
                  Access fees are billed independently from High-Water Mark
                  performance credits.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Non-Refundable:</strong>{" "}
                  Once terminal routing is provisioned and active, the 30-day
                  access fee is non-refundable.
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

        {/* Right Card: High-Water Mark Performance Share */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
                High-Water Mark Share
              </span>
              <span className="rounded border border-[#D4AF37]/40 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-[#B8860B]">
                Pay-On-New-Highs
              </span>
            </div>
            <h3 className="mt-3 text-xl font-semibold text-slate-900">
              Performance Credit Accounting
            </h3>

            {/* Top Metric Bar */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] text-center">
              <div className="p-3">
                <p className="text-[11px] text-slate-500">Client Share</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                  75%
                </p>
              </div>
              <div className="p-3">
                <p className="text-[11px] text-slate-500">Perf. Credit</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-[#B8860B]">
                  25%
                </p>
              </div>
              <div className="p-3">
                <p className="text-[11px] text-slate-500">Min. Buffer</p>
                <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                  $25
                </p>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 border-t border-[#E5E7EB] pt-4 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Zero Drawdown Fee:</strong>{" "}
                  No performance credit is assessed during drawdowns or while
                  recovering back to your prior equity ceiling.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Low-Balance Alerts:</strong>{" "}
                  Automated notices trigger when your credit buffer drops below
                  the $25 minimum threshold so copying stays uninterrupted.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8860B]" />
                <span>
                  <strong className="text-slate-900">Unused Credits:</strong>{" "}
                  Any unallocated credit balance above settled fees remains
                  eligible for withdrawal upon subscription closure.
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
