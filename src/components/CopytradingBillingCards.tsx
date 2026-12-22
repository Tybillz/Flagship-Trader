import { ButtonLink } from "@/components/ui/Button";

export default function CopytradingBillingCards() {
  return (
    <section>
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-[#9A6F09]">
          Copytrading Structure
        </p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0D0F14] sm:text-3xl">
          Monthly VPS Hosting &amp; 70/30 High-Water Mark Share
        </h2>
        <p className="mt-2 text-sm text-[#525763]">
          Transparent billing for XAUUSD and Multi-Currency Forex copytrading
          with direct MT4/MT5 broker custody.
        </p>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        {/* Left: Monthly VPS Hosting */}
        <div className="flex flex-col justify-between border-t-2 border-[#0D0F14] pt-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#9A6F09]">
                Monthly VPS Hosting
              </span>
              <span className="rounded border border-[#C9C1B0] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#0D0F14]">
                $8 / month
              </span>
            </div>
            <h3 className="mt-3 text-xl font-bold text-[#0D0F14]">
              Dedicated MT5 Terminal Hosting
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#525763]">
              A flat $8/month fee per connected MT5 terminal covers continuous
              low-latency execution routing. There is no separate 30-day
              platform access fee.
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-[#E6E0D3] pt-4 text-sm text-[#525763]">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B27]" />
                <span>
                  <strong className="text-[#0D0F14]">No Platform Access Fee:</strong>{" "}
                  Your $8/month hosting covers full terminal connectivity with no
                  additional 30-day access surcharge.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B27]" />
                <span>
                  <strong className="text-[#0D0F14]">Separate Billing:</strong>{" "}
                  Monthly VPS hosting is billed independently from your prepaid
                  performance credit buffer.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B27]" />
                <span>
                  <strong className="text-[#0D0F14]">Non-Refundable:</strong>{" "}
                  Once your terminal is provisioned and active, the monthly
                  hosting fee is non-refundable.
                </span>
              </li>
            </ul>
          </div>

          <ButtonLink href="/systems" variant="obsidian" className="mt-6 w-full">
            Select a Strategy
          </ButtonLink>
        </div>

        {/* Right: 70/30 High-Water Mark Profit Share */}
        <div className="flex flex-col justify-between border-t-2 border-[#C59B27] pt-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#9A6F09]">
                70/30 High-Water Mark
              </span>
              <span className="rounded border border-[#C9C1B0] px-2.5 py-0.5 text-xs font-medium text-[#525763]">
                End-of-Day Settlement
              </span>
            </div>
            <h3 className="mt-3 text-xl font-bold text-[#0D0F14]">
              Prepaid Credit Buffer &amp; Profit Share
            </h3>

            {/* Top Metric Bar */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-[#E6E0D3] border-y border-[#E6E0D3] text-center">
              <div className="p-3">
                <p className="text-xs text-[#525763]">Client Keeps</p>
                <p className="mt-0.5 font-mono text-base font-bold text-[#0D0F14]">
                  70%
                </p>
              </div>
              <div className="p-3">
                <p className="text-xs text-[#525763]">EOD Share</p>
                <p className="mt-0.5 font-mono text-base font-bold text-[#9A6F09]">
                  30%
                </p>
              </div>
              <div className="p-3">
                <p className="text-xs text-[#525763]">Min. Buffer</p>
                <p className="mt-0.5 font-mono text-base font-bold text-[#0D0F14]">
                  $20 / $500
                </p>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 text-sm text-[#525763]">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B27]" />
                <span>
                  <strong className="text-[#0D0F14]">Daily HWM Settlement:</strong>{" "}
                  30% is settled daily at end-of-day strictly from your prepaid
                  credit buffer when net realized P&amp;L clears your High-Water
                  Mark.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B27]" />
                <span>
                  <strong className="text-[#0D0F14]">Credit Buffer Rule:</strong>{" "}
                  Minimum $20 prepaid credit buffer per $500 of trading account
                  balance (e.g., $40 for $1,000, $80 for $2,000).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B27]" />
                <span>
                  <strong className="text-[#0D0F14]">
                    Zero-Buffer Safe Pause:
                  </strong>{" "}
                  When the buffer reaches $0.00, copying automatically transitions
                  to PAUSED until refilled. Pausing stops new trading cycles
                  only once any currently open position sequence closes.
                </span>
              </li>
            </ul>
          </div>

          <ButtonLink href="/member-area" variant="outline" className="mt-6 w-full">
            Manage in Member Area
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
