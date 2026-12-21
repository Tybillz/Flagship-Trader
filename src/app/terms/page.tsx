import Link from "next/link";
import { ShieldCheck, FileText, PauseCircle, DollarSign } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
          Platform Governance
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Terms of Service
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          These terms govern your use of Flagshiptrader&apos;s algorithmic
          copytrading execution, dedicated MT5 terminal hosting, custom software
          services, and High-Water Mark billing structure.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Last updated: December 21, 2026
        </p>
      </div>

      <div className="mt-10 space-y-8">
        {/* 1. Custody & Execution */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#181a4a]" />
            <h2 className="text-lg font-semibold text-slate-900">
              1. Direct-Broker Capital Isolation
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Flagshiptrader is a non-custodial software and execution-routing
            provider. You never deposit trading capital with Flagshiptrader. Your
            funds remain inside your own brokerage account under your direct
            control at all times.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Trading leveraged foreign exchange and metals derivatives involves
            substantial risk of loss. Past performance does not guarantee future
            results.
          </p>
        </section>

        {/* 2. Fee & HWM Mechanics */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <DollarSign className="h-5 w-5 text-[#181a4a]" />
            <h2 className="text-lg font-semibold text-slate-900">
              2. Fee Structure &amp; High-Water Mark (HWM) Mechanics
            </h2>
          </div>

          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
              <h3 className="font-semibold text-slate-900">
                70/30 End-of-Day High-Water Mark Profit Share
              </h3>
              <p className="mt-1">
                Clients retain <span className="font-mono font-semibold">70%</span>{" "}
                of net realized profits. Flagshiptrader charges a{" "}
                <span className="font-mono font-semibold">30%</span> end-of-day
                performance share calculated strictly on net-new gains above the
                client&apos;s prior High-Water Mark peak.
              </p>
            </div>

            <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
              <h3 className="font-semibold text-slate-900">
                Zero Fee During Drawdown
              </h3>
              <p className="mt-1">
                Whenever{" "}
                <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-900">
                  equity &lt;= high_water_mark
                </code>
                , no profit-share fee (<span className="font-mono font-semibold">$0</span>)
                is accrued or deducted from your profit-share balance or prepaid
                credit buffer. Full recovery above the prior HWM is required
                before any new fee accrues.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
                <h3 className="font-semibold text-slate-900">
                  VPS Hosting Fee
                </h3>
                <p className="mt-1">
                  Dedicated MT5 terminal hosting is billed at{" "}
                  <span className="font-mono font-semibold">$8/month</span> per
                  connected MT5 terminal. This fee is billed separately from the
                  prepaid credit buffer and is non-refundable once the terminal
                  is provisioned and active.
                </p>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
                <h3 className="font-semibold text-slate-900">
                  Prepaid Credit Buffer Requirement
                </h3>
                <p className="mt-1">
                  Active copytrading subscriptions require a minimum prepaid
                  credit buffer of{" "}
                  <span className="font-mono font-semibold">$20 per $500</span>{" "}
                  of trading account balance tier (for example, $40 for a
                  $1,000 account, $80 for a $2,000 account) to settle end-of-day
                  HWM profit-share deductions. Verified Bank Transfer and USDT
                  top-ups are credited in USD once confirmed by Flagshiptrader.
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Review interactive examples and the daily settlement ledger on the{" "}
            <Link
              href="/execution-flow#pricing"
              className="font-medium text-[#181a4a] hover:underline"
            >
              Execution Flow &amp; Billing
            </Link>{" "}
            page.
          </p>
        </section>

        {/* 3. Pause, Hold & Safe-Pause Behavior */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <PauseCircle className="h-5 w-5 text-[#181a4a]" />
            <h2 className="text-lg font-semibold text-slate-900">
              3. Voluntary Pauses, Administrative Holds &amp; Safe-Pause Behavior
            </h2>
          </div>

          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600">
            <p>
              Flagshiptrader distinguishes between{" "}
              <strong className="text-slate-900">voluntary client pauses</strong>{" "}
              and{" "}
              <strong className="text-slate-900">
                administrative or billing holds
              </strong>
              :
            </p>

            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-slate-900">Voluntary Client Pause:</strong>{" "}
                You may pause your subscription at any time from the{" "}
                <Link
                  href="/member-area"
                  className="font-medium text-[#181a4a] hover:underline"
                >
                  Member Area
                </Link>{" "}
                and self-resume whenever your account meets the required credit
                buffer and has no active holds.
              </li>
              <li>
                <strong className="text-slate-900">
                  Billing Holds vs. Administrative Holds:
                </strong>{" "}
                Subscriptions paused under{" "}
                <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-900">
                  BILLING_HOLD
                </code>{" "}
                or{" "}
                <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-900">
                  BUFFER_DEPLETED
                </code>{" "}
                are locked from self-resume and{" "}
                <strong className="text-slate-900">
                  automatically clear once your verified credit buffer meets the
                  minimum tier requirement
                </strong>
                . An explicit{" "}
                <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-900">
                  ADMIN_HOLD
                </code>{" "}
                requires manual administrator clearance and{" "}
                <strong className="text-slate-900">
                  cannot be cleared by payment or buffer top-ups
                </strong>
                .
              </li>
              <li>
                <strong className="text-slate-900">
                  Open Position Sequence Safe-Pause:
                </strong>{" "}
                Whether triggered voluntarily or by a hold (including when the
                prepaid credit buffer reaches $0.00), pausing stops new trading
                cycles only once any currently active{" "}
                <strong className="text-slate-900">
                  open position sequence
                </strong>{" "}
                closes cleanly. This safe-pause behavior is designed to avoid
                abruptly abandoning managed positions mid-sequence.
              </li>
            </ul>
          </div>
        </section>

        {/* 4. Software & General */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-[#181a4a]" />
            <h2 className="text-lg font-semibold text-slate-900">
              4. Acceptance &amp; Updates
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            By connecting an MT4/MT5 terminal, subscribing to a copytrading
            system, or purchasing custom automation software, you acknowledge
            and agree to these terms. Flagshiptrader may update these terms to
            reflect operational or billing improvements; continued use of the
            platform constitutes acceptance of the updated terms.
          </p>
        </section>
      </div>
    </div>
  );
}
